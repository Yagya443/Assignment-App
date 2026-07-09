const keyManager = require("./keyManager");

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

            If the topic involves code or something where we are force to go on next line then , preserve proper line breaks and indentation
            exactly as code should be formatted — do not collapse it into a single
            line or a paragraph. Otherwise, write in plain prose.

            Return ONLY the final content — no titles, no headings, no markdown
            code fences (no \`\`\`), no explanations, no chain of thought.

            ${extraInstructions ? `Additional instructions: ${extraInstructions}` : ""}
            `.trim();

    const maxAttempts = 5;
    let lastError;

    for (let attempt = 0; attempt < maxAttempts; attempt++) {
        let picked;
        try {
            picked = keyManager.getNextModel();
        } catch (err) {
            // all keys on cooldown — nothing left to try
            throw lastError || err;
        }

        const { model, api } = picked;

        try {
            const result = await model.generateContent(prompt);
            const response = await result.response;
            return response.text().trim();
        } catch (error) {
            lastError = error;
            console.error("[Gemini] generateContent error:", error?.status || error);

            if (error?.status === 429 || error?.status === 403) {
                keyManager.markCooldown(api);
                continue; // try the next key
            }
            throw error; // real error, not quota-related — don't retry
        }
    }

    throw lastError;
};

module.exports = { generateContent };