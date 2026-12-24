
function validateDish(dish, profile) {

    if (!profile || !profile.diet ||
        !Array.isArray(profile.allergens)) {
        throw new Error("Valid user profile is required");
    }

    const diet = profile.diet.toLowerCase();

    if (!["veg", "jain", "nonveg", "egg"].includes(diet)) {
        throw new Error("Invalid diet preference");
    }

    // Vegetarian restriction
    if (diet === "veg" && dish.veg_type !== "veg") {
        throw new Error("Only vegetarian food is allowed");
    }

    // Jain restriction
    if (diet === "jain" &&
        (dish.veg_type !== "veg" || !dish.jain_friendly)) {
        throw new Error("Dish is not Jain friendly");
    }

    // Egg diet restriction
    if (diet === "egg" && dish.veg_type === "nonveg") {
        throw new Error("Non-vegetarian food is not allowed");
    }

    // Allergen restriction
    const allergens = typeof dish.allergens === "string"
        ? JSON.parse(dish.allergens)
        : dish.allergens;

    if (!Array.isArray(allergens)) {
        throw new Error("Dish allergen information unavailable");
    }

    const dishAllergens = allergens.map(
        a => a.trim().toLowerCase()
    );

    for (const allergen of profile.allergens) {
        if (dishAllergens.includes(
            allergen.trim().toLowerCase()
        )) {
            throw new Error(
                `Dish contains restricted allergen: ${allergen}`
            );
        }
    }

    return true;
}

function validateBudget(total, profile, budgetConfirmed = false) {

    if (!Number.isFinite(total) || total < 0) {
        throw new Error("Invalid order total");
    }

    if (profile.budget != null) {

        const budget = Number(profile.budget);

        if (!Number.isFinite(budget) || budget < 0) {
            throw new Error("Invalid budget");
        }

        if (total > budget && budgetConfirmed !== true) {
            throw new Error("Order exceeds user budget");
        }
    }

    if (total > 2000 && budgetConfirmed !== true) {
        throw new Error("Additional budget confirmation required");
    }

    return true;
}

function safeRestaurantData(restaurant) {

    return {
        id: restaurant.id,
        name: restaurant.name,
        city: restaurant.city,
        cuisine: restaurant.cuisine,
        rating: restaurant.rating,
        lat: restaurant.lat,
        lng: restaurant.lng,
        open_hours: restaurant.open_hours,
        is_open: restaurant.is_open,
        price_band: restaurant.price_band
    };
}

module.exports = {
    validateDish,
    validateBudget,
    safeRestaurantData
};
