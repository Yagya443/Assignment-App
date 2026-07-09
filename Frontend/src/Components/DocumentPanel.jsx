import { useEffect, useState } from "react";
import apiClient from "../api/apiClient";
import Toolbar from "./ToolBar";

/**
 * Left panel. Before a file is uploaded, shows a drag & drop dropzone.
 * The moment upload succeeds, it flips into a plain contentEditable
 * view of the document — no separate "duplicate" step, no toolbar.
 *
 * `editorRef` is attached to the contentEditable div so the parent
 * (DocumentEditorPage) can read its current innerHTML on export.
 */
const DocumentPanel = ({
    docHtml,
    setDocHtml,
    fileName,
    setFileName,
    editorRef,
    onExport,
    exporting,
}) => {
    const [uploading, setUploading] = useState(false);
    const [error, setError] = useState("");

    // Only push new HTML into the editable div when the document
    // actually changes (i.e. on a fresh upload) — never on every
    // keystroke, or the user's cursor/edits would get wiped out.
    useEffect(() => {
        if (editorRef.current && docHtml) {
            editorRef.current.innerHTML = docHtml;
        }
    }, [docHtml, editorRef]);

    const handleFileUpload = async (e) => {
        const file = e.target.files[0];
        if (!file) return;

        setError("");
        setUploading(true);

        const formData = new FormData();
        formData.append("file", file);

        try {
            const response = await apiClient.post("/document/upload", formData);
            setDocHtml(response.data.html);
            setFileName(file.name);
        } catch (err) {
            console.error(err);
            setError(
                err.response?.data?.error ||
                    "Failed to upload and parse the document.",
            );
        } finally {
            setUploading(false);
            // Allow re-uploading the same filename later
            e.target.value = "";
        }
    };

    // ── Empty state: dropzone ────────────────────────────────────────────
    if (!docHtml) {
        return (
            <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-200">
                <h2 className="text-xl font-semibold mb-4">Your Document</h2>

                <label className="border-2 border-dashed rounded-xl h-64 flex flex-col justify-center items-center cursor-pointer hover:border-blue-500 transition">
                    <input
                        type="file"
                        accept=".doc,.docx"
                        className="hidden"
                        onChange={handleFileUpload}
                        disabled={uploading}
                    />
                    <p className="text-lg font-medium">
                        {uploading ? "Parsing document..." : "Drag & Drop File"}
                    </p>
                    <p className="text-gray-500 text-sm mt-1">
                        .doc / .docx supported
                    </p>
                </label>

                {error && <p className="text-red-500 text-sm mt-3">{error}</p>}
            </div>
        );
    }

    // ── Populated state: live editable document ──────────────────────────
    return (
        <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-200">
            <div className="flex justify-between items-center mb-4">
                <div className="flex items-center gap-2 min-w-0">
                    <span className="font-medium truncate">{fileName}</span>
                </div>

                <div className="flex flex-col gap-2 shrink-0">
                    <Toolbar editorRef={editorRef} />

                    <div className="flex gap-4">
                        <label className="text-sm text-center px-3 py-1.5 rounded-lg border cursor-pointer hover:bg-gray-50 flex-1">
                            Replace File
                            <input
                                type="file"
                                accept=".doc,.docx"
                                className="hidden"
                                onChange={handleFileUpload}
                                disabled={uploading}
                            />
                        </label>

                        <button
                            onClick={onExport}
                            disabled={exporting}
                            className="text-sm px-4 py-1.5 rounded-lg flex-1 bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-50"
                        >
                            {exporting ? "Exporting..." : "Export"}
                        </button>
                    </div>
                </div>
            </div>

            {error && <p className="text-red-500 text-sm mb-3">{error}</p>}

            <div
                ref={editorRef}
                contentEditable
                suppressContentEditableWarning
                className="min-h-[420px] border rounded-lg p-4 text-sm leading-relaxed outline-none focus:ring-2 focus:ring-blue-200 [&_h1]:text-2xl [&_h1]:font-bold [&_h1]:my-3 [&_h2]:text-xl [&_h2]:font-bold [&_h2]:my-2 [&_h3]:text-lg [&_h3]:font-bold [&_h3]:my-2 [&_p]:my-2"
            />
        </div>
    );
};

export default DocumentPanel;
