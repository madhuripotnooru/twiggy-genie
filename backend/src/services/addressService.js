function validateAddress(address) {
    if (
        typeof address !== "string" ||
        !address.trim() ||
        address.trim().length > 500
    ) {
        throw new Error("Valid delivery address is required");
    }

    return address.trim();
}

module.exports = { validateAddress };