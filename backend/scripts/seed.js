
const fs = require("fs");
const path = require("path");
const db = require("../src/config/db");

const datasetPath = path.join(
    __dirname, "../../dataset/twiggy_genie_v1"
);

const restaurants = JSON.parse(
    fs.readFileSync(
        path.join(datasetPath, "restaurants.json"), "utf8"
    )
);

const dishes = JSON.parse(
    fs.readFileSync(
        path.join(datasetPath, "dishes.json"), "utf8"
    )
);

async function seedDatabase() {
    let connection;

    try {
        connection = await db.getConnection();
        await connection.beginTransaction();

        console.log("Importing restaurants...");

        for (const r of restaurants) {
            await connection.execute(
                `INSERT INTO restaurants
                (id, name, city, cuisine, description,
                lat, lng, rating, open_hours, is_open, price_band)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                ON DUPLICATE KEY UPDATE id = id`,
                [
                    r.id,
                    r.name,
                    r.city,
                    r.cuisine,
                    r.description,
                    r.lat,
                    r.lng,
                    r.rating,
                    r.open_hours,
                    r.is_open,
                    r.price_band
                ]
            );
        }

        console.log("Importing dishes...");

        for (const d of dishes) {
            await connection.execute(
                `INSERT INTO dishes
                (id, restaurant_id, name, veg_type,
                jain_friendly, spice_level, allergens,
                price, prep_minutes, rating)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                ON DUPLICATE KEY UPDATE id = id`,
                [
                    d.id,
                    d.restaurant_id,
                    d.name,
                    d.veg_type,
                    d.jain_friendly,
                    d.spice_level,
                    JSON.stringify(d.allergens),
                    d.price,
                    d.prep_minutes,
                    d.rating
                ]
            );
        }

        await connection.commit();

        console.log("Dataset imported successfully!");
        console.log("Restaurants processed:", restaurants.length);
        console.log("Dishes processed:", dishes.length);

    } catch (error) {
        if (connection) {
            await connection.rollback();
        }

        console.error("Import failed:", error.message);
        process.exitCode = 1;

    } finally {
        if (connection) {
            connection.release();
        }

        await db.end();
    }
}

seedDatabase();
