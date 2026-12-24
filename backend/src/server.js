const express = require("express");
const cors = require("cors");

require("dotenv").config();

const db = require("./config/db");

const restaurantRoutes = require("./routes/restaurantRoutes");
const cartRoutes = require("./routes/cartRoutes");
const orderRoutes = require("./routes/orderRoutes");

const {
    startOrderLifecycle
} = require("./services/orderLifecycleService");

const app = express();

app.use(cors());
app.use(express.json());

app.use("/api/restaurants", restaurantRoutes);
app.use("/api/cart", cartRoutes);
app.use("/api/orders", orderRoutes);

app.get("/", (req, res) => {
    res.json({
        message: "Welcome to Twiggy Genie API"
    });
});

async function startServer() {
    try {
        await db.query("SELECT 1");

        console.log("MySQL connected successfully");

        const PORT = process.env.PORT || 5000;

        app.listen(PORT, () => {
            console.log(`Server running on port ${PORT}`);

            startOrderLifecycle();
        });

    } catch (error) {
        console.error(
            "Database connection failed:",
            error.message
        );
    }
}

startServer();