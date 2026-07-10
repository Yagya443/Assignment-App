const cheerio = require("cheerio");
const {
    Document,
    Packer,
    Paragraph,
    TextRun,
    ImageRun,
    HeadingLevel,
    AlignmentType,
} = require("docx");
const { imageSize } = require("image-size");

const HEADING_MAP = {
    h1: HeadingLevel.HEADING_1,
    h2: HeadingLevel.HEADING_2,
    h3: HeadingLevel.HEADING_3,
    h4: HeadingLevel.HEADING_4,
};

const ALIGN_MAP = {
    left: AlignmentType.LEFT,
    center: AlignmentType.CENTER,
    right: AlignmentType.RIGHT,
    justify: AlignmentType.JUSTIFIED,
};

const MAX_IMAGE_WIDTH_PX = 500;

const MIME_TO_DOCX_TYPE = {
    jpeg: "jpg",
    jpg: "jpg",
    png: "png",
    gif: "gif",
    bmp: "bmp",
};

const FETCH_TIMEOUT_MS = 8000;

const buildImageRun = async (src) => {
    if (!src) return null;
    const trimmedSrc = src.trim();

    let buffer;
    let rawType;

    const dataMatch = trimmedSrc.match(
        /^data:image\/([a-zA-Z0-9.+-]+);base64,([\s\S]+)$/,
    );

    if (dataMatch) {
        rawType = dataMatch[1];
        const base64Data = dataMatch[2].replace(/\s/g, "");
        try {
            buffer = Buffer.from(base64Data, "base64");
        } catch (err) {
            console.log(
                "[buildImageRun] failed to decode base64:",
                err.message,
            );
            return null;
        }
    } else if (/^https?:\/\//i.test(trimmedSrc)) {
        try {
            const response = await fetch(trimmedSrc, {
                signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
            });
            if (!response.ok) {
                console.log(
                    "[buildImageRun] remote image fetch failed, status:",
                    response.status,
                    trimmedSrc,
                );
                return null;
            }
            const contentType = response.headers.get("content-type") || "";
            rawType = contentType.split("/")[1]?.split(";")[0];
            const arrayBuffer = await response.arrayBuffer();
            buffer = Buffer.from(arrayBuffer);
        } catch (err) {
            console.log(
                "[buildImageRun] error fetching remote image:",
                err.message,
                trimmedSrc,
            );
            return null;
        }
    } else {
        console.log(
            "[buildImageRun] src is neither a data URI nor an http(s) URL — skipping:",
            trimmedSrc.slice(0, 60),
        );
        return null;
    }

    const docxType = MIME_TO_DOCX_TYPE[(rawType || "").toLowerCase()];
    if (!docxType) {
        console.log(
            "[buildImageRun] unsupported/undetected image type:",
            rawType,
        );
        return null;
    }

    let width;
    let height;
    try {
        const dims = imageSize(buffer);
        width = dims.width;
        height = dims.height;
    } catch (err) {
        console.log("[buildImageRun] imageSize failed:", err.message);
        return null;
    }

    if (width > MAX_IMAGE_WIDTH_PX) {
        const scale = MAX_IMAGE_WIDTH_PX / width;
        width = Math.round(width * scale);
        height = Math.round(height * scale);
    }

    return new ImageRun({
        data: buffer,
        type: docxType,
        transformation: { width, height },
    });
};

const parseStyle = (styleAttr = "") => {
    const style = {};
    styleAttr
        .split(";")
        .map((rule) => rule.trim())
        .filter(Boolean)
        .forEach((rule) => {
            const [key, value] = rule.split(":").map((s) => s && s.trim());
            if (key && value) style[key.toLowerCase()] = value.toLowerCase();
        });
    return style;
};

const pxToHalfPoints = (pxValue) => {
    const px = parseFloat(pxValue);
    if (Number.isNaN(px)) return undefined;
    return Math.round(px * 1.5);
};

const extractRuns = async ($, node, fmt = {}) => {
    let runs = [];
    const contents = $(node).contents().toArray();

    for (const child of contents) {
        if (child.type === "text") {
            const text = child.data;
            if (text) {
                const lines = text.split("\n");
                lines.forEach((line, i) => {
                    if (line) {
                        runs.push(
                            new TextRun({
                                text: line,
                                bold: !!fmt.bold,
                                italics: !!fmt.italic,
                                underline: fmt.underline ? {} : undefined,
                                size: fmt.size,
                            }),
                        );
                    }
                    if (i < lines.length - 1) {
                        runs.push(new TextRun({ text: "", break: 1 }));
                    }
                });
            }
            continue;
        }

        if (child.type !== "tag") continue;
        const tag = child.tagName || child.name;

        if (tag === "br") {
            runs.push(new TextRun({ text: "", break: 1 }));
            continue;
        }

        if (tag === "img") {
            const imageRun = await buildImageRun($(child).attr("src"));
            if (imageRun) runs.push(imageRun);
            continue;
        }

        const nextFmt = { ...fmt };
        if (tag === "strong" || tag === "b") nextFmt.bold = true;
        if (tag === "em" || tag === "i") nextFmt.italic = true;
        if (tag === "u") nextFmt.underline = true;

        const style = parseStyle($(child).attr("style"));
        const fontWeight = style["font-weight"];
        if (
            fontWeight === "bold" ||
            fontWeight === "semibold" ||
            (Number(fontWeight) >= 600 && !Number.isNaN(Number(fontWeight)))
        ) {
            nextFmt.bold = true;
        }
        if (style["font-size"]) {
            const halfPoints = pxToHalfPoints(style["font-size"]);
            if (halfPoints) nextFmt.size = halfPoints;
        }

        const childRuns = await extractRuns($, child, nextFmt);
        runs = runs.concat(childRuns);
    }

    return runs;
};

const convertHtmlToDocx = async (html) => {
    const $ = cheerio.load(`<div id="root">${html}</div>`, null, false);
    const root = $("#root")[0];

    const children = [];
    const topLevelEls = $(root).children().toArray();

    for (const el of topLevelEls) {
        const tag = el.tagName || el.name;
        const blockStyle = parseStyle($(el).attr("style"));
        const alignment = ALIGN_MAP[blockStyle["text-align"]];

        if (tag === "img") {
            const imageRun = await buildImageRun($(el).attr("src"));
            if (imageRun) {
                children.push(
                    new Paragraph({
                        alignment: alignment || AlignmentType.CENTER,
                        children: [imageRun],
                        spacing: { after: 160 },
                    }),
                );
            }
            continue;
        }

        if (HEADING_MAP[tag]) {
            const runs = await extractRuns($, el);
            children.push(
                new Paragraph({
                    heading: HEADING_MAP[tag],
                    alignment,
                    children: runs.length ? runs : [new TextRun("")],
                    spacing: { before: 240, after: 120 },
                }),
            );
            continue;
        }

        const runs = await extractRuns($, el);
        children.push(
            new Paragraph({
                alignment,
                children: runs.length ? runs : [new TextRun("")],
                spacing: { after: 160 },
            }),
        );
    }

    const doc = new Document({
        styles: { default: { document: { run: { font: "Arial", size: 24 } } } },
        sections: [
            {
                properties: {
                    page: {
                        size: { width: 11906, height: 16838 },
                        margin: {
                            top: 1440,
                            right: 1440,
                            bottom: 1440,
                            left: 1440,
                        },
                    },
                },
                children: children.length ? children : [new Paragraph("")],
            },
        ],
    });

    return Packer.toBuffer(doc);
};

module.exports = { convertHtmlToDocx };
