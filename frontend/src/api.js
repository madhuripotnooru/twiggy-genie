import axios from "axios";

const api = axios.create({
    baseURL: import.meta.env.VITE_API_URL ||
        "http://localhost:5000",
    timeout: 120000,
    headers: {
        "Content-Type": "application/json"
    }
});

export async function startSession() {
    const response = await api.post("/api/chat/session", {});
    return response.data;
}

export async function sendMessage(sessionId, message) {
    const response = await api.post("/api/chat/message", {
        sessionId,
        message
    });

    return response.data;
}

export async function confirmOrder(
    sessionId,
    confirmationId,
    deliveryAddress,
    budgetConfirmed
) {
    const response = await api.post("/api/chat/confirm", {
        sessionId,
        confirmationId,
        confirmed: true,
        budgetConfirmed,
        deliveryAddress
    });

    return response.data;
}

export async function rejectOrder(sessionId) {
    const response = await api.post("/api/chat/reject", {
        sessionId
    });

    return response.data;
}

export async function checkHealth() {
    const response = await api.get("/health");
    return response.data;
}