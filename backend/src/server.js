const express = require("express");
const cors = require("cors");

require("dotenv").config();

const db = require("./config/db");

const restaurantRoutes = require("./routes/restaurantRoutes");
const cartRoutes = require("./routes/cartRoutes");
const orderRoutes = require("./routes/orderRoutes");
const chatRoutes = require("./routes/chatRoutes");

const { requireAuth } = require("./middleware/auth");

const {
    startOrderLifecycle
} = require("./services/orderLifecycleService");

const {
    handleMcpRequest,
    unsupportedMethod
} = require("./mcp/mcpTransport");

const app = express();

app.use(cors());
app.use(express.json());

// Commerce API routes

app.use("/api/restaurants", restaurantRoutes);
app.use("/api/cart", cartRoutes);
app.use("/api/orders", orderRoutes);

// Genie Chat API

app.use("/api/chat", chatRoutes);

// MCP endpoint

app.post(
    "/mcp",
    requireAuth("mcp"),
    handleMcpRequest
);

app.get(
    "/mcp",
    requireAuth("mcp"),
    unsupportedMethod
);

app.delete(
    "/mcp",
    requireAuth("mcp"),
    unsupportedMethod
);

// Home endpoint

app.get("/", (req, res) => {
    res.json({
        message: "Welcome to Twiggy Genie API",
        mcpEndpoint: "/mcp",
        chatEndpoint: "/api/chat",
        transport: "Streamable HTTP"
    });
});

// Health check

app.get("/health", async (req, res) => {
    try {
        await db.query("SELECT 1");

        res.json({
            status: "healthy",
            database: "connected"
        });

    } catch (error) {
        res.status(503).json({
            status: "unhealthy",
            database: "disconnected"
        });
    }
});

async function startServer() {
    try {
        await db.query("SELECT 1");

        console.log("MySQL connected successfully");

        const PORT = process.env.PORT || 5000;

        app.listen(PORT, () => {
            console.log(`Server running on port ${PORT}`);

            console.log(
                `MCP endpoint: http://localhost:${PORT}/mcp`
            );

            console.log(
                `Chat API: http://localhost:${PORT}/api/chat`
            );

            startOrderLifecycle();
        });

    } catch (error) {
        console.error(
            "Server startup failed:",
            error.message
        );
    }
}

startServer();