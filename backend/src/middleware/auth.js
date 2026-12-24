const { timingSafeEqual } = require("crypto");

function requireAuth(role) {
    return (req, res, next) => {
        const header = req.headers.authorization || "";

        const expectedToken = role === "user"
            ? process.env.USER_API_TOKEN
            : process.env.MCP_API_TOKEN;

        if (!expectedToken) {
            return res.status(503).json({
                error: "Authentication not configured"
            });
        }

        if (!header.startsWith("Bearer ")) {
            return res.status(401).json({
                error: "Authorization token required"
            });
        }

        const token = Buffer.from(header.slice(7));
        const expected = Buffer.from(expectedToken);

        if (
            token.length !== expected.length ||
            !timingSafeEqual(token, expected)
        ) {
            return res.status(403).json({
                error: "Invalid authorization token"
            });
        }

        req.userId = process.env.DEMO_USER_ID;
        req.role = role;

        next();
    };
}

module.exports = { requireAuth };