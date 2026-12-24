
const service = require("../services/restaurantService");

async function searchRestaurants(req, res) {
    try {
        const restaurants = await service.searchRestaurants(req.query);

        res.json(restaurants);

    } catch (error) {
        console.error(error.message);
        res.status(500).json({
            error: "Failed to search restaurants"
        });
    }
}

async function getMenu(req, res) {
    try {
        const menu = await service.getMenu(req.params.id);

        res.json(menu);

    } catch (error) {
        console.error(error.message);
        res.status(500).json({
            error: "Failed to get menu"
        });
    }
}

module.exports = {
    searchRestaurants,
    getMenu
};
