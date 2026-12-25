const db = require("../config/db");
const {
    safeRestaurantData,
    validateDish
} = require("../utils/guardrails");

function normalizeFilters(filters = {}) {
    const result = { ...filters };

    result.allergens = Array.isArray(filters.allergens)
        ? filters.allergens
        : String(filters.allergens || "")
            .split(",")
            .map(a => a.trim())
            .filter(Boolean);

    if (filters.diet) {
        result.diet = String(filters.diet).toLowerCase();

        if (!["veg", "nonveg", "egg", "jain"].includes(result.diet)) {
            throw new Error("Invalid diet preference");
        }
    }

    for (const key of ["budget", "minSpice", "maxSpice", "maxEta"]) {
        if (filters[key] !== undefined && filters[key] !== "") {
            result[key] = Number(filters[key]);

            if (!Number.isFinite(result[key]) || result[key] < 0) {
                throw new Error(`Invalid ${key}`);
            }
        } else {
            delete result[key];
        }
    }

    for (const key of ["minSpice", "maxSpice"]) {
        if (result[key] !== undefined &&
            (!Number.isInteger(result[key]) ||
             result[key] < 1 || result[key] > 5)) {
            throw new Error(`Invalid ${key}`);
        }
    }

    if (result.minSpice !== undefined &&
        result.maxSpice !== undefined &&
        result.minSpice > result.maxSpice) {
        throw new Error("Invalid spice range");
    }

    return result;
}

function calculateEta(dish) {
    const travelMinutes = 15;

    return Number(dish.prep_minutes) + travelMinutes;
}

function matchesDish(dish, filters) {
    const profile = {
        diet: filters.diet || "nonveg",
        allergens: filters.allergens
    };

    try {
        validateDish(dish, profile);
    } catch (error) {
        return false;
    }

    if (filters.budget !== undefined &&
        Number(dish.price) > filters.budget) {
        return false;
    }

    if (filters.minSpice !== undefined &&
        dish.spice_level < filters.minSpice) {
        return false;
    }

    if (filters.maxSpice !== undefined &&
        dish.spice_level > filters.maxSpice) {
        return false;
    }

    if (filters.maxEta !== undefined &&
        calculateEta(dish) > filters.maxEta) {
        return false;
    }

    if (filters.dishName &&
        !dish.name.toLowerCase().includes(
            String(filters.dishName).toLowerCase()
        )) {
        return false;
    }

    return true;
}

function safeDishData(dish) {
    return {
        id: dish.id,
        restaurant_id: dish.restaurant_id,
        name: dish.name,
        veg_type: dish.veg_type,
        jain_friendly: Boolean(dish.jain_friendly),
        spice_level: dish.spice_level,
        allergens: typeof dish.allergens === "string"
            ? JSON.parse(dish.allergens)
            : dish.allergens,
        price: Number(dish.price),
        prep_minutes: dish.prep_minutes,
        estimated_delivery_minutes: calculateEta(dish),
        rating: Number(dish.rating)
    };
}

async function searchRestaurants(rawFilters = {}) {
    const filters = normalizeFilters(rawFilters);

    const { city, cuisine, name } = filters;

    let sql = `
        SELECT * FROM restaurants
        WHERE is_open = TRUE
    `;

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

    const [restaurants] = await db.execute(sql, params);

    if (!restaurants.length) {
        return [];
    }

    const ids = restaurants.map(r => r.id);
    const placeholders = ids.map(() => "?").join(",");

    const [dishes] = await db.execute(
        `SELECT * FROM dishes
         WHERE restaurant_id IN (${placeholders})
         ORDER BY rating DESC`,
        ids
    );

    const dishMap = new Map();

    for (const dish of dishes) {
        if (!matchesDish(dish, filters)) {
            continue;
        }

        if (!dishMap.has(dish.restaurant_id)) {
            dishMap.set(dish.restaurant_id, []);
        }

        dishMap.get(dish.restaurant_id)
            .push(safeDishData(dish));
    }

    return restaurants
        .filter(r => dishMap.has(r.id))
        .map(r => {
            const matchingDishes = dishMap.get(r.id);

            return {
                ...safeRestaurantData(r),
                matchingDishCount: matchingDishes.length,
                matchingDishes: matchingDishes.slice(0, 5)
            };
        });
}

async function getMenu(restaurantId, rawFilters = {}) {
    const filters = normalizeFilters(rawFilters);

    const [restaurants] = await db.execute(
        `SELECT id, is_open FROM restaurants
         WHERE id = ?`,
        [restaurantId]
    );

    if (!restaurants.length) {
        throw new Error("Restaurant not found");
    }

    if (!restaurants[0].is_open) {
        throw new Error("Restaurant is closed");
    }

    const [rows] = await db.execute(
        `SELECT * FROM dishes
         WHERE restaurant_id = ?
         ORDER BY rating DESC`,
        [restaurantId]
    );

    return rows
        .filter(dish => matchesDish(dish, filters))
        .map(safeDishData);
}

module.exports = {
    searchRestaurants,
    getMenu
};