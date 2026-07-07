const cheerio = require("cheerio");
const {
    Document,
    Packer,
    Paragraph,
    TextRun,
    HeadingLevel,
} = require("docx");

const HEADING_MAP = {
    h1: HeadingLevel.HEADING_1,
    h2: HeadingLevel.HEADING_2,
    h3: HeadingLevel.HEADING_3,
    h4: HeadingLevel.HEADING_4,
};

/**
 * Recursively walks an inline node tree (text, <strong>/<b>, <em>/<i>,
 * <u>, <span>, <br>) and returns a flat array of docx TextRun objects,
 * carrying bold/italic/underline flags down through nesting.
 */
const extractRuns = ($, node, fmt = {}) => {
    let runs = [];

    $(node)
        .contents()
        .each((_, child) => {
            if (child.type === "text") {
                const text = child.data;
                if (text) {
                    runs.push(
                        new TextRun({
                            text,
                            bold: !!fmt.bold,
                            italics: !!fmt.italic,
                            underline: fmt.underline ? {} : undefined,
                        }),
                    );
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

            runs = runs.concat(extractRuns($, child, nextFmt));
        });

    return runs;
};

/**
 * Converts the HTML produced by the contentEditable document panel
 * into a downloadable .docx buffer. Maps h1-h4 to real Word heading
 * styles, <p>/<div> to paragraphs, and bold/italic/underline runs
 * within them. Anything unrecognized falls back to a plain paragraph.
 *
 * @param {string} html
 * @returns {Promise<Buffer>}
 */
const convertHtmlToDocx = async (html) => {
    const $ = cheerio.load(`<div id="root">${html}</div>`, null, false);
    const root = $("#root")[0];

    const children = [];

    $(root)
        .children()
        .each((_, el) => {
            const tag = el.tagName || el.name;

            if (HEADING_MAP[tag]) {
                const runs = extractRuns($, el);
                children.push(
                    new Paragraph({
                        heading: HEADING_MAP[tag],
                        children: runs.length ? runs : [new TextRun("")],
                        spacing: { before: 240, after: 120 },
                    }),
                );
                return;
            }

            // Treat <p>, <div>, <li>, or anything else block-level as
            // a plain paragraph — contentEditable commonly uses <div>
            // for line breaks depending on the browser.
            const runs = extractRuns($, el);
            children.push(
                new Paragraph({
                    children: runs.length ? runs : [new TextRun("")],
                    spacing: { after: 160 },
                }),
            );
        });

    const doc = new Document({
        styles: {
            default: {
                document: { run: { font: "Arial", size: 24 } },
            },
        },
        sections: [
            {
                properties: {
                    page: {
                        size: { width: 11906, height: 16838 }, // A4
                        margin: { top: 1440, right: 1440, bottom: 1440, left: 1440 },
                    },
                },
                children: children.length ? children : [new Paragraph("")],
            },
        ],
    });

    return Packer.toBuffer(doc);
};

module.exports = { convertHtmlToDocx };
