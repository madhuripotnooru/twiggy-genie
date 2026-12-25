const {
    connectMcpClient,
    callMcpTool
} = require("../mcp/mcpClient");

const {
    approveOrder
} = require("../services/orderService");

const {
    validateAddress
} = require("../services/addressService");

async function confirmOrder(session, input) {
    const pending = session.pendingConfirmation;

    if (!pending) {
        throw new Error("No pending order. Preview your cart first");
    }

    if (Date.now() >= pending.expiresAt) {
        session.pendingConfirmation = null;

        throw new Error("Confirmation expired. Preview again");
    }

    if (input.confirmationId !== pending.confirmationId) {
        throw new Error("Invalid confirmation ID");
    }

    if (input.confirmed !== true) {
        throw new Error("Explicit user confirmation is required");
    }

    if (
        pending.requiresBudgetConfirmation &&
        input.budgetConfirmed !== true
    ) {
        throw new Error("Additional budget confirmation is required");
    }

    const address = validateAddress(input.deliveryAddress);

    let client;

    const startTime = Date.now();

    try {
        client = await connectMcpClient();

        await approveOrder(
            session.cartId,
            pending.confirmationId,
            process.env.DEMO_USER_ID,
            true,
            input.budgetConfirmed === true,
            address
        );

        const order = await callMcpTool(
            client,
            "place_order",
            {
                cartId: session.cartId,
                confirmationId: pending.confirmationId,
                deliveryAddress: address
            }
        );

        session.lastOrderId = order.orderId;
        session.deliveryAddress = address;
        session.pendingConfirmation = null;

        const reply =
            `Your order has been placed successfully! ` +
            `Total: ₹${order.total}. ` +
            `Order ID: ${order.orderId}.`;

        session.history.push({
            role: "user",
            parts: [{
                text: "I confirm the order."
            }]
        });

        session.history.push({
            role: "model",
            parts: [{
                text: reply
            }]
        });

        return {
            reply,
            order,
            pendingConfirmation: null,
            toolCalls: [{
                name: "place_order",
                success: true,
                latencyMs: Date.now() - startTime
            }],
            usage: {
                inputTokens: 0,
                outputTokens: 0,
                totalTokens: 0
            },
            latencyMs: Date.now() - startTime
        };

    } finally {
        if (client) {
            await client.close();
        }
    }
}

function rejectConfirmation(session) {
    session.pendingConfirmation = null;

    return {
        reply: "Order not placed. You can continue editing your cart.",
        pendingConfirmation: null
    };
}

module.exports = {
    confirmOrder,
    rejectConfirmation
};