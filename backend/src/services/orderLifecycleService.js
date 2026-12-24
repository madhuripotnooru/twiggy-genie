const db = require("../config/db");

async function updateOrderStatuses() {
    try {
        await db.execute(`
            UPDATE orders
            SET status = CASE

                WHEN TIMESTAMPDIFF(
                    SECOND, created_at, NOW()
                ) >= 60
                THEN 'delivered'

                WHEN TIMESTAMPDIFF(
                    SECOND, created_at, NOW()
                ) >= 30
                AND status IN ('placed', 'preparing')
                THEN 'out_for_delivery'

                WHEN TIMESTAMPDIFF(
                    SECOND, created_at, NOW()
                ) >= 15
                AND status = 'placed'
                THEN 'preparing'

                ELSE status

            END

            WHERE status IN (
                'placed',
                'preparing',
                'out_for_delivery'
            )
        `);

    } catch (error) {
        console.error(
            "Order lifecycle error:",
            error.message
        );
    }
}

function startOrderLifecycle() {
    console.log("Order lifecycle service started");

    let running = false;

    async function run() {
        if (running) return;

        running = true;

        try {
            await updateOrderStatuses();
        } finally {
            running = false;
        }
    }

    run();
    setInterval(run, 1000);
}

module.exports = {
    startOrderLifecycle,
    updateOrderStatuses
};