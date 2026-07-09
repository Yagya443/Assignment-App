const cheerio = require("cheerio");
const {
    Document,
    Packer,
    Paragraph,
    TextRun,
    HeadingLevel,
    AlignmentType,
} = require("docx");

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

const parseStyle = (styleAttr = "") => {
    const style = {};
    styleAttr
        .split(";")
        .map((r) => r.trim())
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

const extractRuns = ($, node, fmt = {}) => {
    let runs = [];
    $(node)
        .contents()
        .each((_, child) => {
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
                return;
            }
            if (child.type !== "tag") return;
            const tag = child.tagName || child.name;
            if (tag === "br") {
                runs.push(new TextRun({ text: "", break: 1 }));
                return;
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
            runs = runs.concat(extractRuns($, child, nextFmt));
        });
    return runs;
};

const convertHtmlToDocx = async (html) => {
    const $ = cheerio.load(`<div id="root">${html}</div>`, null, false);
    const root = $("#root")[0];
    const children = [];

    $(root)
        .children()
        .each((_, el) => {
            const tag = el.tagName || el.name;
            const blockStyle = parseStyle($(el).attr("style"));
            const alignment = ALIGN_MAP[blockStyle["text-align"]];

            if (HEADING_MAP[tag]) {
                const runs = extractRuns($, el);
                children.push(
                    new Paragraph({
                        heading: HEADING_MAP[tag],
                        alignment,
                        children: runs.length ? runs : [new TextRun("")],
                        spacing: { before: 240, after: 120 },
                    }),
                );
                return;
            }

            const runs = extractRuns($, el);
            children.push(
                new Paragraph({
                    alignment,
                    children: runs.length ? runs : [new TextRun("")],
                    spacing: { after: 160 },
                }),
            );
        });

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
