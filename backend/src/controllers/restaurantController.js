const service = require("../services/restaurantService");

function handleError(error, res) {
    if (error.message === "Restaurant not found") {
        return res.status(404).json({
            error: error.message
        });
    }

    if (
        error.message.startsWith("Invalid") ||
        error.message === "Restaurant is closed"
    ) {
        return res.status(400).json({
            error: error.message
        });
    }

    console.error(error.message);

    return res.status(500).json({
        error: "Restaurant operation failed"
    });
}

async function searchRestaurants(req, res) {
    try {
        const restaurants =
            await service.searchRestaurants(req.query);

        res.json(restaurants);

    } catch (error) {
        handleError(error, res);
    }
}

async function getMenu(req, res) {
    try {
        const menu = await service.getMenu(
            req.params.id,
            req.query
        );

        res.json(menu);

    } catch (error) {
        handleError(error, res);
    }
}

module.exports = {
    searchRestaurants,
    getMenu
};