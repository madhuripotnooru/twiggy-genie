const service = require("../services/orderService");

async function previewOrder(req, res) {
    try {
        const { cartId } = req.body;

        if (typeof cartId !== "string" || !cartId.trim()) {
            throw new Error("cartId is required");
        }

        const result = await service.previewOrder(
            cartId,
            req.userId
        );

        res.json(result);

    } catch (error) {
        res.status(400).json({
            error: error.message
        });
    }
}

async function approveOrder(req, res) {
    try {
        const {
            cartId,
            confirmationId,
            confirmed,
            budgetConfirmed
        } = req.body;

        if (typeof cartId !== "string" ||
            typeof confirmationId !== "string" ||
            !cartId.trim() ||
            !confirmationId.trim()) {
            throw new Error(
                "cartId and confirmationId are required"
            );
        }

        const result = await service.approveOrder(
            cartId,
            confirmationId,
            req.userId,
            confirmed,
            budgetConfirmed
        );

        res.json(result);

    } catch (error) {
        res.status(400).json({
            error: error.message
        });
    }
}

async function placeOrder(req, res) {
    try {
        const {
            cartId,
            confirmationId,
            deliveryAddress
        } = req.body;

        if (typeof cartId !== "string" ||
            typeof confirmationId !== "string" ||
            !cartId.trim() ||
            !confirmationId.trim()) {
            throw new Error(
                "cartId and confirmationId are required"
            );
        }

        const result = await service.placeOrder(
            cartId,
            confirmationId,
            deliveryAddress,
            req.userId
        );

        res.json(result);

    } catch (error) {
        res.status(400).json({
            error: error.message
        });
    }
}

async function trackOrder(req, res) {
    try {
        const result = await service.trackOrder(
            req.params.orderId,
            req.userId
        );

        res.json(result);

    } catch (error) {
        res.status(400).json({
            error: error.message
        });
    }
}

async function cancelOrder(req, res) {
    try {
        const result = await service.cancelOrder(
            req.params.orderId,
            req.userId
        );

        res.json(result);

    } catch (error) {
        res.status(400).json({
            error: error.message
        });
    }
}

module.exports = {
    previewOrder,
    approveOrder,
    placeOrder,
    trackOrder,
    cancelOrder
};