const express = require("express");
const controller = require("../controllers/orderController");
const { requireAuth } = require("../middleware/auth");

const router = express.Router();

router.post(
    "/preview",
    requireAuth("mcp"),
    controller.previewOrder
);

router.post(
    "/approve",
    requireAuth("user"),
    controller.approveOrder
);

router.post(
    "/place",
    requireAuth("mcp"),
    controller.placeOrder
);

router.get(
    "/:orderId",
    requireAuth("mcp"),
    controller.trackOrder
);

router.post(
    "/:orderId/cancel",
    requireAuth("mcp"),
    controller.cancelOrder
);

module.exports = router;