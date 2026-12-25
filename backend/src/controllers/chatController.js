const {
    createSession,
    getSession
} = require("../agent/sessionManager");

const { runGenie } = require("../agent/genieAgent");

const {
    confirmOrder,
    rejectConfirmation
} = require("../agent/confirmationService");

function startSession(req, res) {
    const session = createSession();

    res.json({
        sessionId: session.sessionId,
        message: "Hi! I'm Genie. What would you like to eat today?"
    });
}

async function withSession(req, res, handler) {
    let session;
    let locked = false;

    try {
        const { sessionId } = req.body;

        if (typeof sessionId !== "string" || !sessionId.trim()) {
            return res.status(400).json({
                error: "Valid session ID is required"
            });
        }

        session = getSession(sessionId);

        if (session.busy) {
            return res.status(409).json({
                error: "Please wait for the previous request"
            });
        }

        session.busy = true;
        locked = true;

        const result = await handler(session);

        res.json(result);

    } catch (error) {
        console.error("Chat error:", error.message);

        if (/503|UNAVAILABLE|429|RESOURCE_EXHAUSTED/i.test(error.message)) {
            return res.status(503).json({
                error: "Genie is temporarily busy. Please try again shortly."
            });
        }

        const safeErrors = [
            "Session not found",
            "Session expired",
            "No pending order. Preview your cart first",
            "Confirmation expired. Preview again",
            "Invalid confirmation ID",
            "Explicit user confirmation is required",
            "Additional budget confirmation is required",
            "Valid delivery address is required",
            "Cart changed. Preview again",
            "Confirmation ID already used",
            "Confirmation ID expired"
        ];

        if (safeErrors.includes(error.message)) {
            return res.status(400).json({
                error: error.message
            });
        }

        res.status(500).json({
            error: "Unable to complete the request. Please check your cart or order status before retrying."
        });

    } finally {
        if (locked && session) {
            session.busy = false;
            session.lastActivity = Date.now();
        }
    }
}

async function sendMessage(req, res) {
    const { message } = req.body;

    if (
        typeof message !== "string" ||
        !message.trim() ||
        message.length > 2000
    ) {
        return res.status(400).json({
            error: "Valid message is required (maximum 2000 characters)"
        });
    }

    return withSession(req, res, async session => {
        return runGenie(message.trim(), session);
    });
}

async function confirm(req, res) {
    return withSession(req, res, async session => {
        return confirmOrder(session, req.body);
    });
}

async function reject(req, res) {
    return withSession(req, res, async session => {
        return rejectConfirmation(session);
    });
}

module.exports = {
    startSession,
    sendMessage,
    confirm,
    reject
};