const express = require("express");
const router = express.Router();
const { upload } = require("../middleware/upload.middleware");
const {
    uploadDocument,
    generateSection,
    exportDocument,
} = require("../controllers/document.controller");

// POST /api/document/upload → parse doc, return editable HTML
router.post("/upload", upload.single("file"), uploadDocument);

// POST /api/document/generate → Gemini generates content for a topic
router.post("/generate", generateSection);

// POST /api/document/export → convert edited HTML into a downloadable .docx
router.post("/export", exportDocument);

module.exports = router;
