# Doc Editor Frontend

## Setup
1. `npm install`
2. Make sure the backend is running on `http://localhost:5000` (see backend README)
3. `npm run dev`

## Structure
- `src/Components/DocumentPanel.jsx` — left panel: upload dropzone that flips into a live editable document view
- `src/Components/ContentGenerator.jsx` — right panel: topic + word count → Gemini → copyable result
- `src/Pages/DocumentEditorPage.jsx` — ties both panels together, holds export logic
- `src/api/apiClient.js` — axios instance pointed at the backend
