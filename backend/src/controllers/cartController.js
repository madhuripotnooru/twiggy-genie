const service = require("../services/cartService");
const { getUserProfile } = require("../services/profileService");

async function addToCart(req, res) {
    try {
        const { cartId, dishId, quantity } = req.body;

        if (
            typeof cartId !== "string" ||
            !cartId.trim() ||
            cartId.length > 50 ||
            typeof dishId !== "string" ||
            !dishId.trim() ||
            dishId.length > 10 ||
            !Number.isInteger(quantity) ||
            quantity <= 0
        ) {
            return res.status(400).json({
                error: "Valid cartId, dishId and quantity are required"
            });
        }

        const profile = await getUserProfile(req.userId);

        const result = await service.addToCart(
            cartId,
            dishId,
            quantity,
            profile
        );

        res.json(result);

    } catch (error) {

        if (error.message === "Cart access denied") {
            return res.status(403).json({
                error: error.message
            });
        }

        const validationErrors = [
            "Dish not found",
            "Restaurant is closed",
            "Invalid quantity",
            "Valid user profile is required",
            "Invalid diet preference",
            "Only vegetarian food is allowed",
            "Dish is not Jain friendly",
            "Non-vegetarian food is not allowed",
            "Dish allergen information unavailable"
        ];

        if (
            validationErrors.includes(error.message) ||
            error.message.startsWith("Dish contains restricted allergen:")
        ) {
            return res.status(400).json({
                error: error.message
            });
        }

        console.error(error.message);

        res.status(500).json({
            error: "Failed to add item"
        });
    }
}

async function viewCart(req, res) {
    try {
        const cart = await service.viewCart(
            req.params.cartId,
            req.userId
        );

        res.json(cart);

    } catch (error) {

        if (error.message === "Cart access denied") {
            return res.status(403).json({
                error: error.message
            });
        }

        console.error(error.message);

        res.status(500).json({
            error: "Failed to view cart"
        });
    }
}

module.exports = {
    addToCart,
    viewCart
};