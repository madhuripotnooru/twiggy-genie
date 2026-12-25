require("dotenv").config();

const { randomUUID } = require("crypto");
const { runGenie } = require("../src/agent/genieAgent");

async function testAgent() {
    const session = {
        cartId: randomUUID(),
        history: [],
        pendingConfirmation: null,
        lastOrderId: null
    };

    try {
        const message =
            "Find spicy vegetarian food under 300 rupees without peanuts.";

        console.log("USER:", message);

        const result = await runGenie(message, session);

        console.log("\nGENIE:", result.reply);

        console.log("\nTOOL CALLS:");
        console.table(result.toolCalls);

        console.log("\nTOKEN USAGE:", result.usage);

        console.log("\nLATENCY:", result.latencyMs, "ms");

        const searched = result.toolCalls.some(
            tool => tool.name === "search_restaurants" &&
                tool.success
        );

        if (!searched) {
            throw new Error("Search tool was not executed");
        }

        console.log("\nGENIE AGENT TEST PASSED");

    } catch (error) {
        console.error("Agent test failed:", error.message);
        process.exitCode = 1;
    }
}

testAgent();