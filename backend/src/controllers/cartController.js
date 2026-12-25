const service = require("../services/cartService");
const { getUserProfile } = require("../services/profileService");

function validCartId(cartId) {
    return typeof cartId === "string" &&
        cartId.trim().length > 0 &&
        cartId.length <= 50;
}

function validDishId(dishId) {
    return typeof dishId === "string" &&
        dishId.trim().length > 0 &&
        dishId.length <= 10;
}

function handleError(error, res) {
    if (error.message === "Cart access denied") {
        return res.status(403).json({
            error: error.message
        });
    }

    const validationErrors = [
        "Dish not found",
        "Restaurant is closed",
        "Invalid quantity",
        "Item not found in cart",
        "Valid user profile is required",
        "Invalid diet preference",
        "Only vegetarian food is allowed",
        "Dish is not Jain friendly",
        "Non-vegetarian food is not allowed",
        "Dish allergen information unavailable"
    ];

    if (
        validationErrors.includes(error.message) ||
        error.message.startsWith(
            "Dish contains restricted allergen:"
        )
    ) {
        return res.status(400).json({
            error: error.message
        });
    }

    console.error(error.message);

    return res.status(500).json({
        error: "Cart operation failed"
    });
}

async function addToCart(req, res) {
    try {
        const { cartId, dishId, quantity } = req.body;

        if (
            !validCartId(cartId) ||
            !validDishId(dishId) ||
            !Number.isInteger(quantity) ||
            quantity <= 0
        ) {
            return res.status(400).json({
                error: "Valid cartId, dishId and quantity are required"
            });
        }

        const profile = await getUserProfile(req.userId);

        const result = await service.addToCart(
            cartId, dishId, quantity, profile
        );

        res.json(result);

    } catch (error) {
        handleError(error, res);
    }
}

async function viewCart(req, res) {
    try {
        const { cartId } = req.params;

        if (!validCartId(cartId)) {
            return res.status(400).json({
                error: "Valid cartId is required"
            });
        }

        const result = await service.viewCart(
            cartId, req.userId
        );

        res.json(result);

    } catch (error) {
        handleError(error, res);
    }
}

async function updateCart(req, res) {
    try {
        const { cartId, dishId, quantity } = req.body;

        if (
            !validCartId(cartId) ||
            !validDishId(dishId) ||
            !Number.isInteger(quantity) ||
            quantity < 0
        ) {
            return res.status(400).json({
                error: "Valid cartId, dishId and quantity are required"
            });
        }

        const profile = await getUserProfile(req.userId);

        const result = await service.updateCart(
            cartId, dishId, quantity, profile
        );

        res.json(result);

    } catch (error) {
        handleError(error, res);
    }
}

async function clearCart(req, res) {
    try {
        const { cartId } = req.body;

        if (!validCartId(cartId)) {
            return res.status(400).json({
                error: "Valid cartId is required"
            });
        }

        const result = await service.clearCart(
            cartId, req.userId
        );

        res.json(result);

    } catch (error) {
        handleError(error, res);
    }
}

module.exports = {
    addToCart,
    viewCart,
    updateCart,
    clearCart
};