const db = require("../config/db");
const { validateDish } = require("../utils/guardrails");

async function checkCartOwner(connection, cartId, userId) {
    const [carts] = await connection.execute(
        `SELECT user_id FROM carts
         WHERE id = ? FOR UPDATE`,
        [cartId]
    );

    if (!carts.length || carts[0].user_id !== userId) {
        throw new Error("Cart access denied");
    }
}

async function invalidateConfirmations(connection, cartId) {
    await connection.execute(
        `UPDATE order_confirmations
         SET used = TRUE
         WHERE cart_id = ? AND used = FALSE`,
        [cartId]
    );
}

async function checkDish(connection, dishId, profile) {
    const [dishes] = await connection.execute(
        `SELECT d.*, r.is_open
         FROM dishes d
         JOIN restaurants r ON d.restaurant_id = r.id
         WHERE d.id = ?`,
        [dishId]
    );

    if (!dishes.length) {
        throw new Error("Dish not found");
    }

    if (!dishes[0].is_open) {
        throw new Error("Restaurant is closed");
    }

    validateDish(dishes[0], profile);
}

async function addToCart(cartId, dishId, quantity, profile) {
    if (!Number.isInteger(quantity) || quantity <= 0) {
        throw new Error("Invalid quantity");
    }

    const connection = await db.getConnection();

    try {
        await connection.beginTransaction();

        await connection.execute(
            `INSERT INTO carts (id, user_id)
             VALUES (?, ?)
             ON DUPLICATE KEY UPDATE id = id`,
            [cartId, profile.userId]
        );

        await checkCartOwner(
            connection, cartId, profile.userId
        );

        await checkDish(connection, dishId, profile);

        await connection.execute(
            `INSERT INTO cart_items
             (cart_id, dish_id, quantity)
             VALUES (?, ?, ?)
             ON DUPLICATE KEY UPDATE quantity = quantity + ?`,
            [cartId, dishId, quantity, quantity]
        );

        await invalidateConfirmations(connection, cartId);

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

    if (!carts.length || carts[0].user_id !== userId) {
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
         WHERE c.cart_id = ?
         ORDER BY d.id`,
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

async function updateCart(cartId, dishId, quantity, profile) {
    if (!Number.isInteger(quantity) || quantity < 0) {
        throw new Error("Invalid quantity");
    }

    const connection = await db.getConnection();

    try {
        await connection.beginTransaction();

        await checkCartOwner(
            connection, cartId, profile.userId
        );

        const [items] = await connection.execute(
            `SELECT quantity FROM cart_items
             WHERE cart_id = ? AND dish_id = ?`,
            [cartId, dishId]
        );

        if (!items.length) {
            throw new Error("Item not found in cart");
        }

        if (quantity === 0) {
            await connection.execute(
                `DELETE FROM cart_items
                 WHERE cart_id = ? AND dish_id = ?`,
                [cartId, dishId]
            );
        } else {
            await checkDish(connection, dishId, profile);

            await connection.execute(
                `UPDATE cart_items
                 SET quantity = ?
                 WHERE cart_id = ? AND dish_id = ?`,
                [quantity, cartId, dishId]
            );
        }

        await invalidateConfirmations(connection, cartId);

        await connection.commit();

        return {
            message: quantity === 0
                ? "Item removed successfully"
                : "Quantity updated successfully",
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

async function clearCart(cartId, userId) {
    const connection = await db.getConnection();

    try {
        await connection.beginTransaction();

        await checkCartOwner(connection, cartId, userId);

        await connection.execute(
            "DELETE FROM cart_items WHERE cart_id = ?",
            [cartId]
        );

        await invalidateConfirmations(connection, cartId);

        await connection.commit();

        return {
            message: "Cart cleared successfully",
            cartId,
            total: 0,
            currency: "INR"
        };

    } catch (error) {
        await connection.rollback();
        throw error;
    } finally {
        connection.release();
    }
}

module.exports = {
    addToCart,
    viewCart,
    updateCart,
    clearCart
};