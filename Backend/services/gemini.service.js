const { GoogleGenerativeAI } = require("@google/generative-ai");

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

const model = genAI.getGenerativeModel({
    model: "gemini-2.5-flash",
});


/**
 * Generates plain-text content for a given topic, to be manually
 * copy-pasted into the document editor by the user.
 *
 * @param {string} topic
 * @param {number} wordCount
 * @param {string} [extraInstructions]
 * @returns {Promise<string>}
 */
const generateContent = async (topic, wordCount, extraInstructions) => {
    const prompt = `
You are writing content for an academic/technical document.

Topic: ${topic}
Target length: approximately ${wordCount} words

Return ONLY the final written content — no titles, no headings,
no markdown formatting, no explanations, no chain of thought.
Do not describe what you are doing. Output plain prose only.

${extraInstructions ? `Additional instructions: ${extraInstructions}` : ""}
`.trim();

    try {
        const result = await model.generateContent(prompt);
        const response = await result.response;
        return response.text().trim();
    } catch (error) {
        console.error("[Gemini] generateContent error:", error);
        throw error;
    }
};

module.exports = { generateContent };
