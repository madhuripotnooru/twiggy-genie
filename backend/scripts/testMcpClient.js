require("dotenv").config();

const {
    connectMcpClient,
    listMcpTools,
    callMcpTool
} = require("../src/mcp/mcpClient");

async function testClient() {
    let client;

    try {
        client = await connectMcpClient();

        console.log("MCP client connected successfully");

        const tools = await listMcpTools(client);

        console.log("Available tools:", tools.length);

        tools.forEach(tool => {
            console.log("-", tool.name);
        });

        const restaurants = await callMcpTool(
            client,
            "search_restaurants",
            {
                budget: 300
            }
        );

        console.log(
            "Matching restaurants:",
            restaurants.length
        );

        if (!Array.isArray(restaurants) ||
            restaurants.length === 0) {
            throw new Error("No matching restaurants");
        }

        console.log("MCP CLIENT TEST PASSED");

    } catch (error) {
        console.error("MCP client test failed:", error.message);
        process.exitCode = 1;

    } finally {
        if (client) {
            await client.close();
        }
    }
}

testClient();