const mammoth = require("mammoth");

/**
 * Style map tells mammoth how to map Word paragraph/character styles
 * to HTML tags. Defaults already handle Heading 1-6, Bold, Italic —
 * this just makes a couple of common cases explicit/robust.
 */
const styleMap = [
    "p[style-name='Heading 1'] => h1:fresh",
    "p[style-name='Heading 2'] => h2:fresh",
    "p[style-name='Heading 3'] => h3:fresh",
    "p[style-name='Title'] => h1:fresh",
    "b => strong",
    "i => em",
    "u => u",
];

/**
 * Parses a DOCX file and returns clean HTML preserving
 * headings, bold/italic/underline, and paragraph structure.
 * Images and tables are intentionally stripped (out of scope).
 *
 * @param {string} filePath - absolute path to the uploaded file
 * @returns {Promise<{ html: string, warnings: string[] }>}
 */
const parseDocumentToHtml = async (filePath) => {
    const result = await mammoth.convertToHtml(
        { path: filePath },
        {
            styleMap,
            // Skip images entirely — we only care about text formatting
            convertImage: mammoth.images.imgElement(() => ({ src: "" })),
        },
    );

    // Strip any <img> tags that slipped through, and empty <table> wrappers
    const cleanedHtml = result.value
        .replace(/<img[^>]*>/g, "")
        .replace(/<table[\s\S]*?<\/table>/g, "");

    const warnings = (result.messages || [])
        .filter((m) => m.type === "warning")
        .map((m) => m.message);

    return { html: cleanedHtml, warnings };
};

module.exports = { parseDocumentToHtml };
