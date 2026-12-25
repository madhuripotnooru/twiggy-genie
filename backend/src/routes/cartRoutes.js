const express = require("express");
const controller = require("../controllers/cartController");
const { requireAuth } = require("../middleware/auth");

const router = express.Router();

router.post(
    "/add",
    requireAuth("mcp"),
    controller.addToCart
);

router.post(
    "/update",
    requireAuth("mcp"),
    controller.updateCart
);

router.post(
    "/clear",
    requireAuth("mcp"),
    controller.clearCart
);

router.get(
    "/:cartId",
    requireAuth("mcp"),
    controller.viewCart
);

module.exports = router;