# Doc Editor Backend

## Setup
1. `npm install`
2. Copy `.env.example` to `.env` and add your `GEMINI_API_KEY`
3. `npm install dotenv` and add `require('dotenv').config();` as the first line of `server.js` (or export the env vars manually in your shell)
4. `node server.js` — runs on port 5000 by default

## Routes
- `POST /api/document/upload` — multipart file upload (`file` field), returns `{ html, warnings }`
- `POST /api/document/generate` — body `{ topic, wordCount, extraInstructions }`, returns `{ content }`
- `POST /api/document/export` — body `{ html }`, returns a downloadable `.docx` file
