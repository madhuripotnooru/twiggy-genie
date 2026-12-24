const db = require("../config/db");

async function getUserProfile(userId, connection = db) {
    if (typeof userId !== "string" || !userId.trim()) {
        throw new Error("Valid user ID is required");
    }

    const [rows] = await connection.execute(
        `SELECT id, diet, allergens, city, budget
         FROM user_profiles
         WHERE id = ?`,
        [userId]
    );

    if (rows.length === 0) {
        throw new Error("User profile not found");
    }

    const user = rows[0];

    const allergens =
        typeof user.allergens === "string"
            ? JSON.parse(user.allergens)
            : user.allergens;

    if (!Array.isArray(allergens) ||
        !allergens.every(a => typeof a === "string")) {
        throw new Error("Invalid stored allergens");
    }

    return {
        userId: user.id,
        diet: user.diet,
        allergens,
        city: user.city,
        budget: user.budget === null
            ? null
            : Number(user.budget)
    };
}

module.exports = {
    getUserProfile
};