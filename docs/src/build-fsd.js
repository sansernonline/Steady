// Render the Steady FSD from docs/src/fsd.md into a Word file.
// Edit fsd.md and run again; never edit the .docx by hand.
// Setup once: cd docs/src && npm install   (installs the docx package)
// Run:  node docs/src/build-fsd.js --out <file.docx> [--src <file.md>]
// Cover art: python docs/src/make-cover.py
const fs = require("fs");
const path = require("path");
const {
  Document, Packer, Paragraph, TextRun, ImageRun, Table, TableRow, TableCell,
  HeadingLevel, AlignmentType, WidthType, ShadingType, BorderStyle, LevelFormat,
  Header, Footer, PageNumber, TableOfContents, ExternalHyperlink, PageBreak,
  HorizontalPositionRelativeFrom, VerticalPositionRelativeFrom, TextWrappingType,
} = require("docx");

const ROOT = path.resolve(__dirname, "..", "..");
const COVER = fs.readFileSync(path.join(__dirname, "cover.jpg"));
const LOGO = fs.readFileSync(path.join(ROOT, "steady", "Steady", "Assets", "steady_logo.png"));

// Theme: colours from the logo tile (#3D6BFF -> #6A3DF0), navy for text weight
const C = { navy: "1B2366", blue: "2F55E6", violet: "6A3DF0", ink: "1F2433", muted: "6B7290",
  line: "D5DBF5", soft: "F4F6FF", callout: "EEF1FF", white: "FFFFFF", cyan: "7FD8FF" };
const FONT = "Leelawadee UI"; // ships with Windows 10/11, so the file looks the same on readers' PCs
const PAGE_W = 11906, PAGE_H = 16838, MARGIN = 1300;
const CONTENT_W = PAGE_W - MARGIN * 2;

// ---- inline text ------------------------------------------------------------
// **bold** · `code` · [text](url)
const INLINE = /(\*\*[^*]+\*\*|`[^`]+`|\[[^\]]+\]\([^)]+\))/;

function runs(text, base = {}) {
  return text.split(INLINE).filter(Boolean).map((part) => {
    if (part.startsWith("**")) return new TextRun({ text: part.slice(2, -2), bold: true, color: C.navy, ...base });
    if (part.startsWith("`")) return new TextRun({ text: part.slice(1, -1), font: "Consolas", size: 19, color: C.navy });
    const link = part.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
    if (link) return new ExternalHyperlink({ link: link[2], children: [new TextRun({ text: link[1], style: "Hyperlink" })] });
    return new TextRun({ text: part, ...base });
  });
}

const para = (text) => new Paragraph({ children: runs(text), spacing: { after: 140 } });
const bullet = (text) => new Paragraph({ numbering: { reference: "dots", level: 0 }, children: runs(text), spacing: { after: 80 } });
const gap = () => new Paragraph({ spacing: { after: 120 }, children: [] });

// "# 4 · Use case" -> violet "4." + title · "# ภาคผนวก ก · ..." -> violet "ภาคผนวก ก" + title
function h1(text) {
  const [label, ...rest] = text.split(" · ");
  const title = rest.join(" · ");
  const lead = /^\d+$/.test(label) ? `${label}.  ` : `${label}  `;
  return new Paragraph({
    heading: HeadingLevel.HEADING_1,
    children: title ? [new TextRun({ text: lead, color: C.violet }), new TextRun({ text: title })] : [new TextRun({ text: label })],
    border: { bottom: { style: BorderStyle.SINGLE, size: 6, color: C.line, space: 6 } },
  });
}
const h2 = (text) => new Paragraph({ heading: HeadingLevel.HEADING_2, children: runs(text) });

// ---- blocks -----------------------------------------------------------------
const border = (color = C.line) => ({ style: BorderStyle.SINGLE, size: 4, color });
const cellBorders = { top: border(), bottom: border(), left: border(), right: border() };

const splitRow = (line) => line.trim().replace(/^\||\|$/g, "").split("|").map((c) => c.trim());
const plain = (text) => text.replace(/\*\*|`/g, "");

// Column share from the longest text in each column, so short code columns stay narrow
function columnRatios(header, rows) {
  return header.map((h, i) => {
    const longest = Math.max(plain(h).length, ...rows.map((r) => plain(r[i] || "").length));
    return Math.min(Math.max(longest, 4), 48);
  });
}

// header null = key/value card: no header row, first column shaded as the label
function table(header, rows, centred) {
  const ratios = header ? columnRatios(header, rows) : [22, 78];
  const total = ratios.reduce((a, b) => a + b, 0);
  const widths = ratios.map((r) => Math.floor((CONTENT_W * r) / total));
  widths[widths.length - 1] += CONTENT_W - widths.reduce((a, b) => a + b, 0);
  const cell = (text, i, head, zebra) => new TableCell({
    width: { size: widths[i], type: WidthType.DXA },
    borders: cellBorders,
    shading: { type: ShadingType.CLEAR, color: "auto", fill: head ? C.navy : zebra || (!header && i === 0) ? C.soft : C.white },
    margins: { top: 90, bottom: 90, left: 130, right: 130 },
    children: [new Paragraph({
      alignment: centred[i] ? AlignmentType.CENTER : AlignmentType.LEFT,
      children: head ? [new TextRun({ text: plain(text), bold: true, color: C.white })] : runs(text),
    })],
  });
  return new Table({
    width: { size: CONTENT_W, type: WidthType.DXA },
    columnWidths: widths,
    rows: [
      ...(header ? [new TableRow({ tableHeader: true, children: header.map((t, i) => cell(t, i, true)) })] : []),
      ...rows.map((r, ri) => new TableRow({ cantSplit: true,
        children: widths.map((_, i) => cell(r[i] || "", i, false, header && ri % 2 === 1)) })),
    ],
  });
}

function callout(title, lines) {
  const none = { style: BorderStyle.NONE, size: 0, color: "FFFFFF" };
  return new Table({
    width: { size: CONTENT_W, type: WidthType.DXA },
    columnWidths: [CONTENT_W],
    rows: [new TableRow({ children: [new TableCell({
      width: { size: CONTENT_W, type: WidthType.DXA },
      borders: { top: none, bottom: none, right: none, left: { style: BorderStyle.SINGLE, size: 36, color: C.violet } },
      shading: { type: ShadingType.CLEAR, color: "auto", fill: C.callout },
      margins: { top: 160, bottom: 160, left: 260, right: 220 },
      children: [
        new Paragraph({ spacing: { after: 80 }, children: [new TextRun({ text: title, bold: true, color: C.violet })] }),
        ...lines.map((l) => new Paragraph({ spacing: { after: 40 }, children: runs(l) })),
      ],
    })] })],
  });
}

const codeLine = (text) => new Paragraph({
  spacing: { after: 0 },
  shading: { type: ShadingType.CLEAR, color: "auto", fill: C.soft },
  children: [new TextRun({ text, font: "Consolas", size: 18, color: C.navy })],
});

function image(target, mdDir) {
  const data = fs.readFileSync(path.resolve(mdDir, target));
  return new Paragraph({ spacing: { after: 160 }, children: [new ImageRun({ type: "png", data, transformation: { width: 80, height: 80 } })] });
}

// ---- Markdown -> blocks -------------------------------------------------------
function splitSource(text) {
  const m = text.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n([\s\S]*)$/);
  if (!m) throw new Error("fsd.md must start with a --- front matter block");
  const meta = {};
  for (const line of m[1].split(/\r?\n/)) {
    const at = line.indexOf(":");
    if (at > 0) meta[line.slice(0, at).trim()] = line.slice(at + 1).trim();
  }
  return { meta, body: m[2] };
}

function bodyBlocks(body, mdDir) {
  const lines = body.split(/\r?\n/);
  const out = [];
  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    if (!line.trim()) { i += 1; continue; }
    if (line.startsWith("# ")) { out.push(h1(line.slice(2).trim())); i += 1; continue; }
    if (line.startsWith("## ")) { out.push(h2(line.slice(3).trim())); i += 1; continue; }
    if (line.startsWith("```")) {
      i += 1;
      while (i < lines.length && !lines[i].startsWith("```")) { out.push(codeLine(lines[i])); i += 1; }
      out.push(gap());
      i += 1;
      continue;
    }
    if (line.startsWith("|")) {
      const block = [];
      while (i < lines.length && lines[i].startsWith("|")) { block.push(lines[i]); i += 1; }
      const header = splitRow(block[0]);
      const align = splitRow(block[1]);
      const centred = align.map((a) => a.startsWith(":") && a.endsWith(":"));
      // A table with an empty header row is a key/value card: keep its rows, drop the blank header
      const rows = block.slice(2).map(splitRow);
      out.push(table(header.every((h) => !h) ? null : header, rows, centred));
      out.push(gap());
      continue;
    }
    if (line.startsWith(">")) {
      const block = [];
      while (i < lines.length && lines[i].startsWith(">")) { block.push(lines[i].replace(/^>\s?/, "")); i += 1; }
      out.push(callout(plain(block[0]), block.slice(1)));
      out.push(gap());
      continue;
    }
    const img = line.match(/^!\[[^\]]*\]\(([^)]+)\)$/);
    if (img) { out.push(image(img[1], mdDir)); i += 1; continue; }
    if (line.startsWith("- ")) { out.push(bullet(line.slice(2))); i += 1; continue; }
    out.push(para(line));
    i += 1;
  }
  return out;
}

// ---- cover + document info ----------------------------------------------------
const white = (text, size, extra = {}) => new TextRun({ text, size, color: C.white, ...extra });

function coverBlocks(meta) {
  return [
    new Paragraph({ children: [new ImageRun({
      type: "jpg", data: COVER, transformation: { width: 794, height: 1123 },
      floating: {
        horizontalPosition: { relative: HorizontalPositionRelativeFrom.PAGE, offset: 0 },
        verticalPosition: { relative: VerticalPositionRelativeFrom.PAGE, offset: 0 },
        behindDocument: true, allowOverlap: true, wrap: { type: TextWrappingType.NONE },
      },
    }), new ImageRun({ type: "png", data: LOGO, transformation: { width: 64, height: 64 } })],
    spacing: { after: 360 } }),
    new Paragraph({ spacing: { after: 120 }, children: [white("FUNCTIONAL SPECIFICATION", 20, { bold: true, color: C.cyan, characterSpacing: 60 })] }),
    new Paragraph({ spacing: { after: 0, line: 240 }, children: [white("Steady", 120, { bold: true })] }),
    new Paragraph({ spacing: { after: 200 }, children: [white(meta.title_th, 44, { bold: true })] }),
    new Paragraph({
      spacing: { after: 280 },
      border: { bottom: { style: BorderStyle.SINGLE, size: 18, color: C.cyan, space: 10 } },
      children: [white(meta.tagline, 26, { color: "C9D3FF" })],
    }),
    new Paragraph({ spacing: { after: 80 }, children: [white(meta.subtitle, 24, { color: "C9D3FF" })] }),
    new Paragraph({ spacing: { after: 0 }, children: [white(
      `เวอร์ชัน ${meta.version} · ${meta.status || "อนุมัติ"} · ${meta.date_th} · ผู้จัดทำ ${meta.author}`, 20, { color: "9FAAE0" })] }),
  ];
}

function infoBlocks(meta) {
  return [
    new Paragraph({ heading: HeadingLevel.TITLE, children: [new TextRun("Steady · ข้อกำหนดการทำงาน")] }),
    callout("ข้อมูลเอกสาร", [
      `**รหัสเอกสาร** ${meta.doc_id} · **เวอร์ชัน** ${meta.version} · **สถานะ** ${meta.status || "อนุมัติ"} · **วันที่** ${meta.date_th}`,
      `**ผู้จัดทำ** ${meta.author} · **ใช้กับแอป** Steady ${meta.app_version}`,
      `**ต้นฉบับ** \`${meta.source}\` (แก้ที่ไฟล์นี้แล้ว render ใหม่ ห้ามแก้ไฟล์ Word โดยตรง)`,
    ]),
    new Paragraph({ children: [new PageBreak()] }),
    new Paragraph({ heading: HeadingLevel.TITLE, children: [new TextRun("สารบัญ")] }),
    new TableOfContents("สารบัญ", { hyperlink: true, headingStyleRange: "1-2" }),
    new Paragraph({ children: [new PageBreak()] }),
  ];
}

// ---- assemble -------------------------------------------------------------------
function buildDocument(meta, body) {
  return new Document({
    creator: meta.author,
    title: "Steady · Functional Specification",
    styles: {
      default: { document: { run: { font: FONT, size: 21, color: C.ink }, paragraph: { spacing: { line: 300 } } } },
      paragraphStyles: [
        { id: "Title", name: "Title", basedOn: "Normal", next: "Normal", run: { font: FONT, size: 40, bold: true, color: C.navy }, paragraph: { spacing: { before: 0, after: 240 }, keepNext: true } },
        { id: "Heading1", name: "Heading 1", basedOn: "Normal", next: "Normal", quickFormat: true, run: { font: FONT, size: 32, bold: true, color: C.navy }, paragraph: { spacing: { before: 420, after: 200 }, keepNext: true, outlineLevel: 0 } },
        { id: "Heading2", name: "Heading 2", basedOn: "Normal", next: "Normal", quickFormat: true, run: { font: FONT, size: 25, bold: true, color: C.blue }, paragraph: { spacing: { before: 300, after: 140 }, keepNext: true, outlineLevel: 1 } },
      ],
      characterStyles: [{ id: "Hyperlink", name: "Hyperlink", run: { color: C.blue, underline: {} } }],
    },
    numbering: { config: [{ reference: "dots", levels: [{ level: 0, format: LevelFormat.BULLET, text: "•", alignment: AlignmentType.LEFT,
      style: { run: { color: C.violet }, paragraph: { indent: { left: 460, hanging: 260 } } } }] }] },
    features: { updateFields: true }, // Word fills the table of contents when the file opens
    sections: [
      { properties: { page: { size: { width: PAGE_W, height: PAGE_H }, margin: { top: 1500, bottom: 900, left: 1100, right: 1100 } } }, children: coverBlocks(meta) },
      {
        properties: { page: { size: { width: PAGE_W, height: PAGE_H }, margin: { top: 1300, bottom: 1200, left: MARGIN, right: MARGIN }, pageNumbers: { start: 1 } } },
        headers: { default: new Header({ children: [new Paragraph({ alignment: AlignmentType.RIGHT,
          border: { bottom: { style: BorderStyle.SINGLE, size: 4, color: C.line, space: 4 } },
          children: [new TextRun({ text: "Steady", bold: true, size: 17, color: C.blue }),
            new TextRun({ text: `  ·  ${meta.doc_id} v${meta.version}${meta.status ? ` ${meta.status}` : ""}`, size: 17, color: C.muted })] })] }) },
        footers: { default: new Footer({ children: [new Paragraph({ alignment: AlignmentType.RIGHT,
          children: [new TextRun({ children: [PageNumber.CURRENT], size: 18, color: C.muted })] })] }) },
        children: [...infoBlocks(meta), ...body],
      },
    ],
  });
}

function arg(name, fallback) {
  const at = process.argv.indexOf(name);
  return at > 0 && process.argv[at + 1] ? process.argv[at + 1] : fallback;
}

async function main() {
  const out = arg("--out");
  if (!out) {
    console.error("usage: node build-fsd.js --out <file.docx> [--src <file.md>]");
    return 2;
  }
  const src = path.resolve(arg("--src", path.join(__dirname, "fsd.md")));
  const { meta, body } = splitSource(fs.readFileSync(src, "utf8"));
  const doc = buildDocument(meta, bodyBlocks(body, path.dirname(src)));
  fs.writeFileSync(path.resolve(out), await Packer.toBuffer(doc));
  console.log("wrote", path.resolve(out));
  return 0;
}

main().then((code) => { process.exitCode = code; });
