const { GoogleGenerativeAI } = require("@google/generative-ai");

class KeyManager {
    constructor() {
        this.keys = [
            process.env.GEMINI_API_KEY_1,
            process.env.GEMINI_API_KEY_2,
            process.env.GEMINI_API_KEY_3,
        ]
            .filter(Boolean)
            .map((key) => ({
                key,
                client: new GoogleGenerativeAI(key),
                cooldownUntil: 0,
            }));

        if (this.keys.length === 0) {
            throw new Error("No Gemini API Keys Found.");
        }

        this.currentIndex = 0;
    }

    getNextModel() {
        
        const now = Date.now();

        for (let i = 0; i < this.keys.length; i++) {
            const index = (this.currentIndex + i) % this.keys.length;

            const api = this.keys[index];

            if (api.cooldownUntil <= now) {
                this.currentIndex = (index + 1) % this.keys.length;

                
                console.log(`[KeyManager] Using API key #${index}`);
                
                return {
                    model: api.client.getGenerativeModel({
                        model: "gemini-2.5-flash",
                    }),
                    api,
                };


            }
        }

        throw new Error("All API keys are currently on cooldown.");
    }

    markCooldown(api, minutes = 5) {
        api.cooldownUntil = Date.now() + minutes * 60 * 1000;
    }
}

module.exports = new KeyManager();
