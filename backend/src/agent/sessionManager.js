const { randomUUID } = require("crypto");

const sessions = new Map();

const SESSION_TIMEOUT = 60 * 60 * 1000;

function createSession() {
    const sessionId = randomUUID();

    const session = {
        sessionId,
        cartId: randomUUID(),
        history: [],
        pendingConfirmation: null,
        lastOrderId: null,
        deliveryAddress: null,
        busy: false,
        createdAt: Date.now(),
        lastActivity: Date.now()
    };

    sessions.set(sessionId, session);

    return session;
}

function getSession(sessionId) {
    const session = sessions.get(sessionId);

    if (!session) {
        throw new Error("Session not found");
    }

    if (Date.now() - session.lastActivity > SESSION_TIMEOUT) {
        sessions.delete(sessionId);

        throw new Error("Session expired");
    }

    session.lastActivity = Date.now();

    return session;
}

function deleteSession(sessionId) {
    return sessions.delete(sessionId);
}

function cleanupSessions() {
    const now = Date.now();

    for (const [sessionId, session] of sessions) {
        if (
            !session.busy &&
            now - session.lastActivity > SESSION_TIMEOUT
        ) {
            sessions.delete(sessionId);
        }
    }
}

setInterval(cleanupSessions, 60000).unref();

module.exports = {
    createSession,
    getSession,
    deleteSession
};