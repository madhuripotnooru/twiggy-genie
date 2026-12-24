
const db = require("../config/db");
const { safeRestaurantData } = require("../utils/guardrails");

async function searchRestaurants(filters = {}) {
    const { city, cuisine, name } = filters;

    let sql = "SELECT * FROM restaurants WHERE is_open = TRUE";
    const params = [];

    if (city) {
        sql += " AND city = ?";
        params.push(city);
    }

    if (cuisine) {
        sql += " AND cuisine LIKE ?";
        params.push(`%${cuisine}%`);
    }

    if (name) {
        sql += " AND name LIKE ?";
        params.push(`%${name}%`);
    }

    sql += " ORDER BY rating DESC";

    const [rows] = await db.execute(sql, params);

    return rows.map(safeRestaurantData);
}

async function getMenu(restaurantId) {
    const [rows] = await db.execute(
        "SELECT * FROM dishes WHERE restaurant_id = ?",
        [restaurantId]
    );

    return rows;
}

module.exports = {
    searchRestaurants,
    getMenu
};
