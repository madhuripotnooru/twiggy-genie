const MIN_INTERVAL_MS = 5000;
const MAX_ATTEMPTS = 3;

let lastRequestTime = 0;
let queue = Promise.resolve();

function sleep(ms) {
    return new Promise(resolve =>
        setTimeout(resolve, ms)
    );
}

function getRetryDelay(error) {
    const message = error.message || "";

    const match = message.match(
        /Please retry in\s+([\d.]+)s/i
    );

    return match
        ? Math.ceil(Number(match[1]) * 1000) + 2000
        : 60000;
}

async function executeRequest(request) {
    for (
        let attempt = 1;
        attempt <= MAX_ATTEMPTS;
        attempt++
    ) {
        const elapsed = Date.now() - lastRequestTime;

        if (elapsed < MIN_INTERVAL_MS) {
            await sleep(MIN_INTERVAL_MS - elapsed);
        }

        lastRequestTime = Date.now();

        try {
            return await request();

        } catch (error) {
            const message = error.message || "";

            const isRateLimit =
                /429|RESOURCE_EXHAUSTED/i.test(message);

            const isMinuteLimit =
                /per minute|RequestsPerMinute/i.test(message);

            const isTemporary =
                /503|UNAVAILABLE/i.test(message);

            if (
                (!(isRateLimit && isMinuteLimit) &&
                    !isTemporary) ||
                attempt === MAX_ATTEMPTS
            ) {
                throw error;
            }

            const delay = isRateLimit
                ? getRetryDelay(error)
                : 2000 * Math.pow(2, attempt - 1);

            console.log(
                `Gemini retry ${attempt}: waiting ${delay} ms`
            );

            await sleep(delay);
        }
    }
}

function generateWithRetry(request) {
    const task = queue.then(
        () => executeRequest(request)
    );

    queue = task.catch(() => {});

    return task;
}

module.exports = {
    generateWithRetry
};