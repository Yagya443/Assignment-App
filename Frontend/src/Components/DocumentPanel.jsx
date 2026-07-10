import { useEffect, useRef, useState } from "react";
import apiClient from "../api/apiClient";
import Toolbar from "./ToolBar";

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
    const fileInputRef = useRef(null);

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
            e.target.value = "";
        }
    };

    // ── Insert image from device ─────────────────────────────────────────
    const handleInsertImageClick = () => {
        fileInputRef.current?.click();
    };

    const insertImageAtCursor = (dataUrl) => {
        editorRef.current?.focus();

        const img = document.createElement("img");
        img.src = dataUrl;
        img.style.maxWidth = "100%";

        const selection = window.getSelection();
        const hasSelectionInEditor =
            selection &&
            selection.rangeCount > 0 &&
            editorRef.current?.contains(
                selection.getRangeAt(0).commonAncestorContainer,
            );

        if (hasSelectionInEditor) {
            const range = selection.getRangeAt(0);
            range.deleteContents();
            range.insertNode(img);
            range.collapse(false);
            selection.removeAllRanges();
            selection.addRange(range);
        } else if (editorRef.current) {
            // No active cursor in the editor (e.g. focus was elsewhere) —
            // just append the image at the end of the document.
            editorRef.current.appendChild(img);
        }
    };

    const handleImageSelected = (e) => {
        const file = e.target.files[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onload = () => {
            insertImageAtCursor(reader.result);
        };
        reader.readAsDataURL(file);

        e.target.value = "";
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
            <div className="flex flex-col gap-2 mb-4">
                <Toolbar editorRef={editorRef} />

                <div className="flex gap-2">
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
                        type="button"
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={handleInsertImageClick}
                        className="text-sm px-3 py-1.5 rounded-lg border hover:bg-gray-50"
                        title="Insert image from your device"
                    >
                        🖼️ Insert Image
                    </button>

                    <input
                        type="file"
                        accept="image/*"
                        ref={fileInputRef}
                        onChange={handleImageSelected}
                        className="hidden"
                    />

                    <button
                        onClick={onExport}
                        disabled={exporting}
                        className="text-sm px-4 py-1.5 rounded-lg flex-1 bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-50"
                    >
                        {exporting ? "Exporting..." : "Export"}
                    </button>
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
