const { Client } = require(
    "@modelcontextprotocol/sdk/client/index.js"
);

const { StreamableHTTPClientTransport } = require(
    "@modelcontextprotocol/sdk/client/streamableHttp.js"
);

async function connectMcpClient() {
    const token = process.env.MCP_API_TOKEN;

    if (!token) {
        throw new Error("MCP API token is missing");
    }

    const url = process.env.MCP_URL ||
        "http://localhost:5000/mcp";

    const client = new Client({
        name: "twiggy-genie-agent",
        version: "1.0.0"
    });

    const transport = new StreamableHTTPClientTransport(
        new URL(url),
        {
            requestInit: {
                headers: {
                    Authorization: `Bearer ${token}`
                }
            }
        }
    );

    await client.connect(transport);

    return client;
}

async function listMcpTools(client) {
    const result = await client.listTools();

    return result.tools;
}

async function callMcpTool(client, name, args) {
    const result = await client.callTool({
        name,
        arguments: args
    });

    const text = result.content
        ?.filter(item => item.type === "text")
        .map(item => item.text)
        .join("\n");

    if (result.isError) {
        throw new Error(text || "MCP tool execution failed");
    }

    if (!text) {
        return result.structuredContent || {};
    }

    try {
        return JSON.parse(text);
    } catch {
        return { message: text };
    }
}

module.exports = {
    connectMcpClient,
    listMcpTools,
    callMcpTool
};