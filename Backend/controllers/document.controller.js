const { parseDocumentToHtml } = require("../services/docParser.service");
const { generateContent } = require("../services/gemini.service");
const { convertHtmlToDocx } = require("../services/htmlToDocx.service");
const { deleteFile } = require("../middleware/cleanup.middleware");

// ─────────────────────────────────────────────────────────────────────────
// POST /api/document/upload
// Accepts a DOCX/DOC file, returns clean HTML preserving formatting.
// ─────────────────────────────────────────────────────────────────────────
const uploadDocument = async (req, res) => {
    const filePath = req.file?.path;

    try {
        if (!req.file) {
            return res.status(400).json({ error: "No file uploaded." });
        }

        const { html, warnings } = await parseDocumentToHtml(filePath);

        if (!html || html.trim().length === 0) {
            return res.status(422).json({
                error: "Could not extract any content from the document.",
            });
        }

        return res.status(200).json({ html, warnings });
    } catch (err) {
        console.error("[uploadDocument]", err);
        return res.status(500).json({ error: "Failed to parse the document." });
    } finally {
        // Always delete uploaded file after processing — we only needed
        // it long enough to extract the HTML.
        deleteFile(filePath);
    }
};

// ─────────────────────────────────────────────────────────────────────────
// POST /api/document/generate
// Body: { topic, wordCount, extraInstructions }
// Returns: { content: "..." } — plain text for the user to copy-paste.
// ─────────────────────────────────────────────────────────────────────────
const generateSection = async (req, res) => {
    const { topic, wordCount, extraInstructions } = req.body;

    if (!topic || !topic.trim()) {
        return res.status(400).json({ error: "topic is required." });
    }

    try {
        const content = await generateContent(
            topic,
            wordCount || 200,
            extraInstructions || "",
        );

        return res.status(200).json({ content });
    } catch (err) {
        console.error("[generateSection]", err);
        return res.status(500).json({ error: "Failed to generate content." });
    }
};

// ─────────────────────────────────────────────────────────────────────────
// POST /api/document/export
// Body: { html }  — current contents of the contentEditable panel
// Returns: .docx file as a download
// ─────────────────────────────────────────────────────────────────────────
const exportDocument = async (req, res) => {
    const { html } = req.body;

    if (!html || !html.trim()) {
        return res.status(400).json({ error: "html is required." });
    }

    try {
        const buffer = await convertHtmlToDocx(html);
        const filename = `document_${Date.now()}.docx`;

        res.setHeader(
            "Content-Disposition",
            `attachment; filename="${filename}"`,
        );
        res.setHeader(
            "Content-Type",
            "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        );

        return res.status(200).send(buffer);
    } catch (err) {
        console.error("[exportDocument]", err);
        return res.status(500).json({ error: "Failed to export the document." });
    }
};

module.exports = { uploadDocument, generateSection, exportDocument };
