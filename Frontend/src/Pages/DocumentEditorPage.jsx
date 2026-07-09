import { useRef, useState } from "react";
import apiClient from "../api/apiClient";
import DocumentPanel from "../Components/DocumentPanel";
import ContentGenerator from "../Components/ContentGenerator";

const DocumentEditorPage = () => {
    const [docHtml, setDocHtml] = useState("");
    const [fileName, setFileName] = useState("");
    const [exporting, setExporting] = useState(false);

    // Attached to the contentEditable div in DocumentPanel so we can
    // read its live innerHTML here at export time.
    const editorRef = useRef(null);

    const handleExport = async () => {
        if (!editorRef.current) return;

        setExporting(true);
        try {
            const html = editorRef.current.innerHTML;

            const response = await apiClient.post(
                "/document/export",
                { html },
                { responseType: "blob" },
            );

            const url = window.URL.createObjectURL(new Blob([response.data]));
            const link = document.createElement("a");
            link.href = url;
            link.setAttribute(
                "download",
                `${(fileName || "document").replace(/\.(docx?|)$/i, "")}.docx`,
            );
            document.body.appendChild(link);
            link.click();
            link.remove();
            window.URL.revokeObjectURL(url);
        } catch (err) {
            console.error(err);
            alert("Failed to export the document. Please try again.");
        } finally {
            setExporting(false);
        }
    };

    return (
        <div className="min-h-screen bg-slate-50">
            <div className="w-screen mx-auto p-6">
                <h1 className="text-3xl font-bold text-center mb-8">
                    Document Editor
                </h1>

                <div className="grid lg:grid-cols-2 gap-6 items-start ">
                    <DocumentPanel
                        docHtml={docHtml}
                        setDocHtml={setDocHtml}
                        fileName={fileName}
                        setFileName={setFileName}
                        editorRef={editorRef}
                        onExport={handleExport}
                        exporting={exporting}
                    />

                    <ContentGenerator />
                </div>
            </div>
        </div>
    );
};

export default DocumentEditorPage;
