require("dotenv").config();

const { GoogleGenAI } = require("@google/genai");

const ai = new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY
});

async function testGemini() {
    try {
        const response = await ai.models.generateContent({
            model: "gemini-3.5-flash-lite",
            contents: "Reply only with: Gemini connected successfully"
        });

        console.log(response.text);

        console.log("Token usage:", response.usageMetadata);

    } catch (error) {
        console.error("Gemini test failed:", error.message);
        process.exitCode = 1;
    }
}

testGemini();