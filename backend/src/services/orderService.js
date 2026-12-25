const db = require("../config/db");
const { randomUUID } = require("crypto");
const { validateDish, validateBudget } = require("../utils/guardrails");
const { getUserProfile } = require("./profileService");
const { validateAddress } = require("./addressService");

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

async function getCartItems(connection, cartId) {
    const [items] = await connection.execute(
        `SELECT d.id AS dish_id, d.name, d.price,
                d.veg_type, d.jain_friendly, d.allergens,
                c.quantity, r.is_open
         FROM cart_items c
         JOIN dishes d ON c.dish_id = d.id
         JOIN restaurants r ON d.restaurant_id = r.id
         WHERE c.cart_id = ?
         ORDER BY d.id`,
        [cartId]
    );

    return items;
}

function calculateTotal(items) {
    return Number(items.reduce(
        (sum, item) =>
            sum + Number(item.price) * item.quantity, 0
    ).toFixed(2));
}

function createSnapshot(items) {
    return items.map(item => ({
        dish_id: item.dish_id,
        price: Number(item.price),
        quantity: item.quantity
    }));
}

function parseJSON(value) {
    return typeof value === "string"
        ? JSON.parse(value)
        : value;
}

function profileSnapshot(profile) {
    return {
        userId: profile.userId,
        diet: profile.diet,
        allergens: [...profile.allergens].sort(),
        city: profile.city,
        budget: profile.budget
    };
}

function checkProfile(saved, profile) {
    const previous = parseJSON(saved);

    if (!previous ||
        previous.userId !== profile.userId ||
        previous.diet !== profile.diet ||
        previous.city !== profile.city ||
        previous.budget !== profile.budget ||
        JSON.stringify(previous.allergens) !==
        JSON.stringify([...profile.allergens].sort())) {

        throw new Error("User profile changed. Preview again");
    }
}

function checkItems(items, profile) {
    if (!items.length) {
        throw new Error("Cart is empty");
    }

    for (const item of items) {
        if (!item.is_open) {
            throw new Error("Restaurant is closed");
        }

        validateDish(item, profile);
    }
}

function requiresBudgetApproval(total, profile) {
    return total > 2000 ||
        (profile.budget != null &&
         total > profile.budget);
}

async function getConfirmation(
    connection, confirmationId, cartId, userId
) {
    const [rows] = await connection.execute(
        `SELECT *, expires_at <= NOW() AS expired
         FROM order_confirmations
         WHERE confirmation_id = ?
         AND cart_id = ?
         AND user_id = ?
         FOR UPDATE`,
        [confirmationId, cartId, userId]
    );

    if (!rows.length) {
        throw new Error("Invalid confirmation ID");
    }

    const confirmation = rows[0];

    if (confirmation.used) {
        throw new Error("Confirmation ID already used");
    }

    if (confirmation.expired) {
        throw new Error("Confirmation ID expired");
    }

    return confirmation;
}

function checkSnapshot(confirmation, items, total) {
    const saved = parseJSON(confirmation.cart_snapshot);
    const current = createSnapshot(items);

    const sameCart =
        Array.isArray(saved) &&
        saved.length === current.length &&
        saved.every((item, i) =>
            item.dish_id === current[i].dish_id &&
            Number(item.price) === current[i].price &&
            item.quantity === current[i].quantity
        );

    if (!sameCart ||
        total !== Number(confirmation.total)) {
        throw new Error("Cart changed. Preview again");
    }
}

async function previewOrder(cartId, userId) {
    const connection = await db.getConnection();

    try {
        await connection.beginTransaction();

        await checkCartOwner(connection, cartId, userId);

        const profile = await getUserProfile(
            userId, connection
        );

        const items = await getCartItems(
            connection, cartId
        );

        checkItems(items, profile);

        const total = calculateTotal(items);
        const confirmationId = randomUUID();

        await connection.execute(
            `UPDATE order_confirmations
             SET used = TRUE
             WHERE cart_id = ? AND used = FALSE`,
            [cartId]
        );

        await connection.execute(
            `INSERT INTO order_confirmations
             (confirmation_id, cart_id, user_id,
              total, cart_snapshot, profile_snapshot,
              expires_at)
             VALUES (?, ?, ?, ?, ?, ?,
                     DATE_ADD(NOW(), INTERVAL 5 MINUTE))`,
            [
                confirmationId,
                cartId,
                userId,
                total,
                JSON.stringify(createSnapshot(items)),
                JSON.stringify(profileSnapshot(profile))
            ]
        );

        await connection.commit();

        return {
            confirmationId,
            cartId,
            items,
            total,
            currency: "INR",
            expiresInSeconds: 300,
            requiresBudgetConfirmation:
                requiresBudgetApproval(total, profile),
            message: "Waiting for user approval"
        };

    } catch (error) {
        await connection.rollback();
        throw error;
    } finally {
        connection.release();
    }
}

async function approveOrder(
    cartId, confirmationId, userId,
    confirmed, budgetConfirmed, deliveryAddress
) {
    if (confirmed !== true) {
        throw new Error("User confirmation is required");
    }

    const address = validateAddress(deliveryAddress);

    const connection = await db.getConnection();

    try {
        await connection.beginTransaction();

        await checkCartOwner(connection, cartId, userId);

        const confirmation = await getConfirmation(
            connection, confirmationId, cartId, userId
        );

        const profile = await getUserProfile(
            userId, connection
        );

        checkProfile(
            confirmation.profile_snapshot, profile
        );

        const items = await getCartItems(
            connection, cartId
        );

        checkItems(items, profile);

        const total = calculateTotal(items);

        checkSnapshot(confirmation, items, total);

        if (confirmation.approved) {
            throw new Error(
                "Order already approved. Preview again to make changes"
            );
        }

        validateBudget(total, profile, budgetConfirmed);

        await connection.execute(
            `UPDATE order_confirmations
             SET approved = TRUE,
                 budget_approved = ?,
                 approved_at = NOW(),
                 approved_address = ?
             WHERE confirmation_id = ?`,
            [budgetConfirmed === true, address, confirmationId]
        );

        await connection.commit();

        return {
            message: "Order approved by user",
            confirmationId,
            approved: true,
            budgetApproved: budgetConfirmed === true,
            deliveryAddress: address
        };

    } catch (error) {
        await connection.rollback();
        throw error;
    } finally {
        connection.release();
    }
}

async function placeOrder(
    cartId, confirmationId, deliveryAddress, userId
) {
    const address = validateAddress(deliveryAddress);

    const connection = await db.getConnection();

    try {
        await connection.beginTransaction();

        await checkCartOwner(connection, cartId, userId);

        const confirmation = await getConfirmation(
            connection, confirmationId, cartId, userId
        );

        if (!confirmation.approved) {
            throw new Error("User approval is required");
        }

        if (!confirmation.approved_address ||
            confirmation.approved_address !== address) {
            throw new Error(
                "Delivery address differs from approved address. Preview again"
            );
        }

        const profile = await getUserProfile(
            userId, connection
        );

        checkProfile(
            confirmation.profile_snapshot, profile
        );

        const items = await getCartItems(
            connection, cartId
        );

        checkItems(items, profile);

        const total = calculateTotal(items);

        checkSnapshot(confirmation, items, total);

        validateBudget(
            total,
            profile,
            Boolean(confirmation.budget_approved)
        );

        const orderId = randomUUID();

        await connection.execute(
            `INSERT INTO orders
             (id, cart_id, user_id, confirmation_id,
              total, delivery_address, status)
             VALUES (?, ?, ?, ?, ?, ?, 'placed')`,
            [
                orderId,
                cartId,
                userId,
                confirmationId,
                total,
                confirmation.approved_address
            ]
        );

        for (const item of items) {
            await connection.execute(
                `INSERT INTO order_items
                 (order_id, dish_id, quantity, price)
                 VALUES (?, ?, ?, ?)`,
                [
                    orderId,
                    item.dish_id,
                    item.quantity,
                    item.price
                ]
            );
        }

        await connection.execute(
            `UPDATE order_confirmations
             SET used = TRUE
             WHERE confirmation_id = ?`,
            [confirmationId]
        );

        await connection.execute(
            "DELETE FROM cart_items WHERE cart_id = ?",
            [cartId]
        );

        await connection.commit();

        return {
            message: "Order placed successfully",
            orderId,
            total,
            currency: "INR",
            status: "placed"
        };

    } catch (error) {
        await connection.rollback();
        throw error;
    } finally {
        connection.release();
    }
}

async function trackOrder(orderId, userId) {
    const [orders] = await db.execute(
        `SELECT * FROM orders
         WHERE id = ? AND user_id = ?`,
        [orderId, userId]
    );

    if (!orders.length) {
        throw new Error("Order not found or access denied");
    }

    const [items] = await db.execute(
        `SELECT oi.dish_id, d.name,
                oi.quantity, oi.price
         FROM order_items oi
         JOIN dishes d ON oi.dish_id = d.id
         WHERE oi.order_id = ?`,
        [orderId]
    );

    return {
        ...orders[0],
        items,
        currency: "INR"
    };
}

async function cancelOrder(orderId, userId) {
    const [result] = await db.execute(
        `UPDATE orders
         SET status = 'cancelled'
         WHERE id = ?
         AND user_id = ?
         AND status IN ('placed', 'preparing')`,
        [orderId, userId]
    );

    if (!result.affectedRows) {
        throw new Error(
            "Order not found or cannot be cancelled"
        );
    }

    return {
        message: "Order cancelled successfully",
        orderId,
        status: "cancelled"
    };
}

module.exports = {
    previewOrder,
    approveOrder,
    placeOrder,
    trackOrder,
    cancelOrder
};