import { useEffect, useRef, useState } from "react";

const FONT_SIZES = [12, 14, 16, 18, 20, 24, 28, 32];

const Toolbar = ({ editorRef }) => {
    const [fontSize, setFontSize] = useState("");
    const savedRangeRef = useRef(null);

    useEffect(() => {
        const handleSelectionChange = () => {
            const selection = window.getSelection();
            if (!selection || selection.rangeCount === 0) return;
            const range = selection.getRangeAt(0);
            if (
                editorRef.current &&
                editorRef.current.contains(range.commonAncestorContainer) &&
                !range.collapsed
            ) {
                savedRangeRef.current = range.cloneRange();
            }
        };
        document.addEventListener("selectionchange", handleSelectionChange);
        return () =>
            document.removeEventListener(
                "selectionchange",
                handleSelectionChange,
            );
    }, [editorRef]);

    const focusEditor = () => editorRef.current?.focus();

    const restoreSelection = () => {
        if (!savedRangeRef.current) return;
        const selection = window.getSelection();
        selection.removeAllRanges();
        selection.addRange(savedRangeRef.current.cloneRange());
    };

    const runCommand = (command, value = null) => {
        focusEditor();
        document.execCommand(command, false, value);
    };

    const applyInlineStyle = (styleObj) => {
        restoreSelection();
        const selection = window.getSelection();
        if (!selection || selection.rangeCount === 0) return;
        const range = selection.getRangeAt(0);
        if (range.collapsed) return;

        const span = document.createElement("span");
        Object.assign(span.style, styleObj);
        try {
            range.surroundContents(span);
        } catch {
            const content = range.extractContents();
            span.appendChild(content);
            range.insertNode(span);
        }
        selection.removeAllRanges();
    };

    const handleSemibold = () => applyInlineStyle({ fontWeight: "600" });

    const handleFontSize = (e) => {
        const size = e.target.value;
        setFontSize(size);
        if (size) applyInlineStyle({ fontSize: `${size}px` });
    };

    const btnClass =
        "px-2.5 py-1.5 text-sm rounded-md border hover:bg-gray-100 active:bg-gray-200";

    return (
        <div className="flex flex-wrap items-center gap-1.5 border rounded-lg p-1.5 mb-3 bg-gray-50">
            <button
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => runCommand("bold")}
                className={`${btnClass} font-bold`}
                title="Bold"
            >
                B
            </button>
            <button
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={handleSemibold}
                className={`${btnClass} font-semibold`}
                title="Semibold"
            >
                S
            </button>
            <button
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => runCommand("italic")}
                className={`${btnClass} italic`}
                title="Italic"
            >
                I
            </button>
            <button
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => runCommand("underline")}
                className={`${btnClass} underline`}
                title="Underline"
            >
                U
            </button>

            <div className="w-px h-6 bg-gray-300 mx-1" />

            <button
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => runCommand("justifyLeft")}
                className={btnClass}
                title="Align left"
            >
                ⯇
            </button>
            <button
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => runCommand("justifyCenter")}
                className={btnClass}
                title="Align center"
            >
                ▬
            </button>
            <button
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => runCommand("justifyRight")}
                className={btnClass}
                title="Align right"
            >
                ⯈
            </button>

            <div className="w-px h-6 bg-gray-300 mx-1" />

            <button
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => runCommand("formatBlock", "H1")}
                className={btnClass}
                title="Heading 1"
            >
                H1
            </button>
            <button
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => runCommand("formatBlock", "H2")}
                className={btnClass}
                title="Heading 2"
            >
                H2
            </button>
            <button
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => runCommand("formatBlock", "P")}
                className={btnClass}
                title="Normal paragraph"
            >
                P
            </button>

            <div className="w-px h-6 bg-gray-300 mx-1" />

            <select
                value={fontSize}
                onChange={handleFontSize}
                className="text-sm border rounded-md px-1 py-1.5 bg-white"
                title="Font size (select text first)"
            >
                <option value="">Size</option>
                {FONT_SIZES.map((size) => (
                    <option key={size} value={size}>
                        {size}px
                    </option>
                ))}
            </select>
        </div>
    );
};

export default Toolbar;
