const db = require("../config/db");
const { validateDish } = require("../utils/guardrails");

async function addToCart(cartId, dishId, quantity, profile) {

    if (!Number.isInteger(quantity) || quantity <= 0) {
        throw new Error("Invalid quantity");
    }

    const connection = await db.getConnection();

    try {
        await connection.beginTransaction();

        const [dishes] = await connection.execute(
            `SELECT d.*, r.is_open
             FROM dishes d
             JOIN restaurants r ON d.restaurant_id = r.id
             WHERE d.id = ?`,
            [dishId]
        );

        if (dishes.length === 0) {
            throw new Error("Dish not found");
        }

        if (!dishes[0].is_open) {
            throw new Error("Restaurant is closed");
        }

        validateDish(dishes[0], profile);

        await connection.execute(
            `INSERT INTO carts (id, user_id)
             VALUES (?, ?)
             ON DUPLICATE KEY UPDATE id = id`,
            [cartId, profile.userId]
        );

        const [carts] = await connection.execute(
            `SELECT user_id FROM carts
             WHERE id = ? FOR UPDATE`,
            [cartId]
        );

        if (carts[0].user_id !== profile.userId) {
            throw new Error("Cart access denied");
        }

        await connection.execute(
            `INSERT INTO cart_items
             (cart_id, dish_id, quantity)
             VALUES (?, ?, ?)
             ON DUPLICATE KEY UPDATE quantity = quantity + ?`,
            [cartId, dishId, quantity, quantity]
        );

        await connection.commit();

        return {
            message: "Item added to cart successfully",
            cartId,
            dishId,
            quantity
        };

    } catch (error) {
        await connection.rollback();
        throw error;

    } finally {
        connection.release();
    }
}

async function viewCart(cartId, userId) {

    const [carts] = await db.execute(
        "SELECT user_id FROM carts WHERE id = ?",
        [cartId]
    );

    if (carts.length === 0 ||
        carts[0].user_id !== userId) {
        throw new Error("Cart access denied");
    }

    const [items] = await db.execute(
        `SELECT
            d.id AS dish_id,
            d.name,
            d.restaurant_id,
            d.price,
            c.quantity,
            (d.price * c.quantity) AS subtotal
         FROM cart_items c
         JOIN dishes d ON c.dish_id = d.id
         WHERE c.cart_id = ?`,
        [cartId]
    );

    const total = items.reduce(
        (sum, item) => sum + Number(item.subtotal), 0
    );

    return {
        cartId,
        items,
        total: Number(total.toFixed(2)),
        currency: "INR"
    };
}

module.exports = {
    addToCart,
    viewCart
};