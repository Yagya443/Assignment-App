import { useState } from "react";
import apiClient from "../api/apiClient";

/**
 * Right panel. Fully independent from the document editor — user
 * types a topic, picks a word count, generates text via Gemini,
 * and copies it manually into the document panel themselves.
 */
const ContentGenerator = () => {
    const [topic, setTopic] = useState("");
    const [wordCount, setWordCount] = useState(200);
    const [extraInstructions, setExtraInstructions] = useState("");
    const [content, setContent] = useState("");
    const [loading, setLoading] = useState(false);
    const [copied, setCopied] = useState(false);
    const [error, setError] = useState("");

    const handleGenerate = async () => {
        if (!topic.trim()) {
            setError("Please enter a topic.");
            return;
        }

        setError("");
        setCopied(false);
        setLoading(true);

        try {
            const response = await apiClient.post("/document/generate", {
                topic,
                wordCount,
                extraInstructions,
            });
            setContent(response.data.content);
        } catch (err) {
            console.error(err);
            setError(
                err.response?.data?.error || "Failed to generate content.",
            );
        } finally {
            setLoading(false);
        }
    };

    const handleCopy = async () => {
        if (!content) return;
        try {
            await navigator.clipboard.writeText(content);
            setCopied(true);
            setTimeout(() => setCopied(false), 1500);
        } catch (err) {
            console.error("Copy failed", err);
        }
    };

    return (
        <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-200 sticky top-6">
            <h2 className="text-xl font-semibold mb-1">Generate Content</h2>
            <p className="text-sm text-gray-500 mb-4">
                Give a topic, then copy the result into your document.
            </p>

            <div className="space-y-4">
                <div>
                    <label className="block mb-1 text-sm font-medium">
                        Topic
                    </label>
                    <input
                        type="text"
                        value={topic}
                        onChange={(e) => setTopic(e.target.value)}
                        placeholder="e.g. CPU scheduling algorithms"
                        className="w-full border rounded-lg p-2.5 text-sm"
                    />
                </div>

                <div className="flex gap-4">
                    <div className="flex-1">
                        <label className="block mb-1 text-sm font-medium">
                            Word Count
                        </label>
                        <select
                            value={wordCount}
                            onChange={(e) =>
                                setWordCount(Number(e.target.value))
                            }
                            className="w-full border rounded-lg p-2.5 text-sm"
                        >
                            <option value={100}>100</option>
                            <option value={150}>150</option>
                            <option value={200}>200</option>
                            <option value={300}>300</option>
                            <option value={400}>400</option>
                        </select>
                    </div>
                </div>

                <div>
                    <label className="block mb-1 text-sm font-medium">
                        Extra instructions{" "}
                        <span className="text-gray-400 font-normal">
                            (optional)
                        </span>
                    </label>
                    <input
                        type="text"
                        value={extraInstructions}
                        onChange={(e) => setExtraInstructions(e.target.value)}
                        placeholder="e.g. keep it beginner-friendly"
                        className="w-full border rounded-lg p-2.5 text-sm"
                    />
                </div>

                <button
                    onClick={handleGenerate}
                    disabled={loading}
                    className="w-full bg-blue-600 hover:bg-blue-700 text-white font-medium py-2.5 rounded-lg disabled:opacity-50 transition"
                >
                    {loading ? "Generating..." : "Generate"}
                </button>

                {error && <p className="text-red-500 text-sm">{error}</p>}

                {content && (
                    <div className="relative bg-gray-50 border rounded-lg p-3 pr-10">
                        <p className="text-sm whitespace-pre-wrap">
                            {content}
                        </p>
                        <button
                            onClick={handleCopy}
                            className="absolute top-2 right-2 text-xs px-2 py-1 rounded-md border bg-white hover:bg-gray-100"
                        >
                            {copied ? "Copied!" : "Copy"}
                        </button>
                    </div>
                )}
            </div>
        </div>
    );
};

export default ContentGenerator;
