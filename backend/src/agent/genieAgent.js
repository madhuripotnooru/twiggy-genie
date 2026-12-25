const { GoogleGenAI } = require("@google/genai");

const { SYSTEM_PROMPT } = require("./systemPrompt");

const {
    connectMcpClient,
    listMcpTools,
    callMcpTool
} = require("../mcp/mcpClient");

const {
    getUserProfile
} = require("../services/profileService");

const {
    generateWithRetry
} = require("./rateLimiter");

const ai = new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY
});

const MODEL =
    process.env.GEMINI_MODEL ||
    "gemini-3.5-flash-lite";

const MAX_TOOL_ROUNDS = 8;

const ALLOWED_TOOLS = new Set([
    "search_restaurants",
    "get_menu",
    "add_to_cart",
    "view_cart",
    "preview_order",
    "track_order",
    "cancel_order",
    "update_cart",
    "clear_cart"
]);

function convertTools(tools) {
    return tools
        .filter(tool => ALLOWED_TOOLS.has(tool.name))
        .map(tool => ({
            name: tool.name,
            description: tool.description,
            parametersJsonSchema: tool.inputSchema
        }));
}

async function runGenie(message, session) {

    const startTime = Date.now();

    let client;

    const toolCalls = [];

    const usage = {
        inputTokens: 0,
        outputTokens: 0,
        totalTokens: 0
    };

    try {

        const profile = await getUserProfile(
            process.env.DEMO_USER_ID
        );

        client = await connectMcpClient();

        const mcpTools = await listMcpTools(client);

        const functionDeclarations =
            convertTools(mcpTools);

        const systemInstruction = `
${SYSTEM_PROMPT}

CURRENT SESSION:

Cart ID: ${session.cartId}
User city: ${profile.city}
Diet: ${profile.diet}
Restricted allergens: ${profile.allergens.join(", ")}
Budget: ${profile.budget ?? "Not specified"}
Latest order ID: ${session.lastOrderId || "None"}

Always use the current session cart ID.
Never create or select a different cart ID.
`;

        const contents = [
            ...(session.history || []),
            {
                role: "user",
                parts: [{ text: message }]
            }
        ];

        for (
            let round = 0;
            round < MAX_TOOL_ROUNDS;
            round++
        ) {

            const response = await generateWithRetry(
                () => ai.models.generateContent({
                    model: MODEL,
                    contents,
                    config: {
                        systemInstruction,
                        temperature: 0.2,
                        tools: [
                            { functionDeclarations }
                        ]
                    }
                })
            );

            const metadata =
                response.usageMetadata || {};

            usage.inputTokens +=
                metadata.promptTokenCount || 0;

            usage.outputTokens +=
                metadata.candidatesTokenCount || 0;

            usage.totalTokens +=
                metadata.totalTokenCount || 0;

            const candidate =
                response.candidates?.[0];

            if (!candidate?.content) {
                throw new Error(
                    "Gemini returned no response"
                );
            }

            contents.push(candidate.content);

            const calls =
                response.functionCalls || [];

            if (calls.length === 0) {

                session.history = contents;

                return {
                    reply:
                        response.text ||
                        "Could you please clarify your request?",

                    toolCalls,
                    usage,

                    latencyMs:
                        Date.now() - startTime,

                    pendingConfirmation:
                        session.pendingConfirmation || null
                };
            }

            const functionResponses = [];

            for (const call of calls) {

                const name = call.name;

                const args = {
                    ...(call.args || {})
                };

                const toolStart = Date.now();

                let result;
                let success = false;

                try {

                    if (!ALLOWED_TOOLS.has(name)) {
                        throw new Error(
                            "Tool is not permitted"
                        );
                    }

                    if ([
                        "add_to_cart",
                        "view_cart",
                        "preview_order",
                        "update_cart",
                        "clear_cart"
                    ].includes(name)) {

                        args.cartId = session.cartId;
                    }

                    result = await callMcpTool(
                        client,
                        name,
                        args
                    );

                    success = true;

                    if ([
                        "add_to_cart",
                        "update_cart",
                        "clear_cart"
                    ].includes(name)) {

                        session.pendingConfirmation = null;
                    }

                    if (name === "preview_order") {

                        session.pendingConfirmation = {
                            confirmationId:
                                result.confirmationId,

                            cartId:
                                session.cartId,

                            items:
                                result.items,

                            total:
                                result.total,

                            requiresBudgetConfirmation:
                                result.requiresBudgetConfirmation,

                            expiresAt:
                                Date.now() +
                                result.expiresInSeconds * 1000
                        };
                    }

                } catch (error) {

                    result = {
                        error: error.message
                    };
                }

                toolCalls.push({
                    name,
                    success,
                    latencyMs:
                        Date.now() - toolStart
                });

                functionResponses.push({
                    functionResponse: {
                        ...(call.id
                            ? { id: call.id }
                            : {}),

                        name,

                        response: {
                            result
                        }
                    }
                });
            }

            contents.push({
                role: "user",
                parts: functionResponses
            });
        }

        return {
            reply:
                "I could not complete that request. Please try again.",

            toolCalls,
            usage,

            latencyMs:
                Date.now() - startTime,

            pendingConfirmation:
                session.pendingConfirmation || null
        };

    } finally {

        if (client) {
            await client.close();
        }
    }
}

module.exports = {
    runGenie
};