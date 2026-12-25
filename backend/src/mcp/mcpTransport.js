const {
    StreamableHTTPServerTransport
} = require(
    "@modelcontextprotocol/sdk/server/streamableHttp.js"
);

const { createMcpServer } = require("./mcpServer");

async function handleMcpRequest(req, res) {
    let server;
    let transport;

    try {
        server = createMcpServer(req.userId);

        transport = new StreamableHTTPServerTransport({
            sessionIdGenerator: undefined,
            enableJsonResponse: true
        });

        res.on("close", async () => {
            await transport.close();
            await server.close();
        });

        await server.connect(transport);

        await transport.handleRequest(
            req,
            res,
            req.body
        );

    } catch (error) {
        console.error("MCP error:", error.message);

        if (!res.headersSent) {
            res.status(500).json({
                jsonrpc: "2.0",
                error: {
                    code: -32603,
                    message: "Internal MCP server error"
                },
                id: req.body?.id ?? null
            });
        }
    }
}

function unsupportedMethod(req, res) {
    res.set("Allow", "POST");

    res.status(405).json({
        jsonrpc: "2.0",
        error: {
            code: -32000,
            message: "Method not allowed"
        },
        id: null
    });
}

module.exports = {
    handleMcpRequest,
    unsupportedMethod
};