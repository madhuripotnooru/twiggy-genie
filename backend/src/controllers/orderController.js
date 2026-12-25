const service = require("../services/orderService");
const { validateAddress } = require("../services/addressService");

async function previewOrder(req, res) {
    try {
        const { cartId } = req.body;

        if (typeof cartId !== "string" || !cartId.trim()) {
            throw new Error("cartId is required");
        }

        res.json(await service.previewOrder(cartId, req.userId));
    } catch (error) {
        res.status(400).json({ error: error.message });
    }
}

async function approveOrder(req, res) {
    try {
        const {
            cartId,
            confirmationId,
            confirmed,
            budgetConfirmed,
            deliveryAddress
        } = req.body;

        if (
            typeof cartId !== "string" ||
            typeof confirmationId !== "string" ||
            !cartId.trim() ||
            !confirmationId.trim()
        ) {
            throw new Error("cartId and confirmationId are required");
        }

        const address = validateAddress(deliveryAddress);

        res.json(await service.approveOrder(
            cartId,
            confirmationId,
            req.userId,
            confirmed,
            budgetConfirmed,
            address
        ));
    } catch (error) {
        res.status(400).json({ error: error.message });
    }
}

async function placeOrder(req, res) {
    try {
        const { cartId, confirmationId, deliveryAddress } = req.body;

        if (
            typeof cartId !== "string" ||
            typeof confirmationId !== "string" ||
            !cartId.trim() ||
            !confirmationId.trim()
        ) {
            throw new Error("cartId and confirmationId are required");
        }

        const address = validateAddress(deliveryAddress);

        res.json(await service.placeOrder(
            cartId,
            confirmationId,
            address,
            req.userId
        ));
    } catch (error) {
        res.status(400).json({ error: error.message });
    }
}

async function trackOrder(req, res) {
    try {
        res.json(await service.trackOrder(
            req.params.orderId,
            req.userId
        ));
    } catch (error) {
        res.status(400).json({ error: error.message });
    }
}

async function cancelOrder(req, res) {
    try {
        res.json(await service.cancelOrder(
            req.params.orderId,
            req.userId
        ));
    } catch (error) {
        res.status(400).json({ error: error.message });
    }
}

module.exports = {
    previewOrder,
    approveOrder,
    placeOrder,
    trackOrder,
    cancelOrder
};