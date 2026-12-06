// Build docs/STEADY-FSD-v1.0-APPROVED.docx from this source.
// Edit the text here and run again; never edit the .docx by hand.
// Setup once: cd docs/src && npm install   (installs the docx package)
// Run:  node docs/src/build-fsd.js   (cover art: python docs/src/make-cover.py)
const fs = require("fs");
const path = require("path");
const {
  Document, Packer, Paragraph, TextRun, ImageRun, Table, TableRow, TableCell,
  HeadingLevel, AlignmentType, WidthType, ShadingType, BorderStyle, LevelFormat,
  Header, Footer, PageNumber, TableOfContents, ExternalHyperlink, PageBreak,
  HorizontalPositionRelativeFrom, VerticalPositionRelativeFrom, TextWrappingType,
} = require("docx");

const ROOT = path.resolve(__dirname, "..", "..");
const OUT = path.join(ROOT, "docs", "STEADY-FSD-v1.0-APPROVED.docx");
const COVER = fs.readFileSync(path.join(__dirname, "cover.jpg"));
const LOGO = fs.readFileSync(path.join(ROOT, "steady", "Steady", "Assets", "steady_logo.png"));

// Theme: colours from the logo tile (#3D6BFF -> #6A3DF0), navy for text weight
const C = { navy: "1B2366", blue: "2F55E6", violet: "6A3DF0", ink: "1F2433", muted: "6B7290",
  line: "D5DBF5", soft: "F4F6FF", callout: "EEF1FF", white: "FFFFFF", cyan: "7FD8FF" };
const FONT = "Leelawadee UI"; // ships with Windows 10/11, so the file looks the same on readers' PCs
const PAGE_W = 11906, PAGE_H = 16838, MARGIN = 1300;
const CONTENT_W = PAGE_W - MARGIN * 2;

// ---- small helpers -------------------------------------------------------
// "**bold** rest" -> runs
function runs(text, opts = {}) {
  return text.split(/(\*\*[^*]+\*\*)/).filter(Boolean).map((part) =>
    part.startsWith("**")
      ? new TextRun({ text: part.slice(2, -2), bold: true, color: opts.boldColor || C.navy, ...opts.run })
      : new TextRun({ text: part, ...opts.run }));
}
const p = (text, extra = {}) => new Paragraph({ children: runs(text), spacing: { after: 140 }, ...extra });
const bullet = (text) => new Paragraph({ numbering: { reference: "dots", level: 0 }, children: runs(text), spacing: { after: 80 } });
const code = (text) => new TextRun({ text, font: "Consolas", size: 19, color: C.navy });

function h1(num, title) {
  return new Paragraph({
    heading: HeadingLevel.HEADING_1,
    children: [new TextRun({ text: `${num}.  `, color: C.violet }), new TextRun({ text: title })],
    border: { bottom: { style: BorderStyle.SINGLE, size: 6, color: C.line, space: 6 } },
  });
}
const h2 = (title) => new Paragraph({ heading: HeadingLevel.HEADING_2, children: [new TextRun(title)] });

const border = (color = C.line) => ({ style: BorderStyle.SINGLE, size: 4, color });
const cellBorders = { top: border(), bottom: border(), left: border(), right: border() };

function table(headers, rows, ratios) {
  const total = ratios.reduce((a, b) => a + b, 0);
  const widths = ratios.map((r) => Math.floor((CONTENT_W * r) / total));
  widths[widths.length - 1] += CONTENT_W - widths.reduce((a, b) => a + b, 0);
  const cell = (text, i, head, zebra) => new TableCell({
    width: { size: widths[i], type: WidthType.DXA },
    borders: cellBorders,
    shading: { type: ShadingType.CLEAR, color: "auto", fill: head ? C.navy : zebra ? C.soft : C.white },
    margins: { top: 90, bottom: 90, left: 130, right: 130 },
    children: [new Paragraph({ children: head
      ? [new TextRun({ text, bold: true, color: C.white })]
      : runs(text) })],
  });
  return new Table({
    width: { size: CONTENT_W, type: WidthType.DXA },
    columnWidths: widths,
    rows: [
      new TableRow({ tableHeader: true, children: headers.map((t, i) => cell(t, i, true)) }),
      ...rows.map((r, ri) => new TableRow({ cantSplit: true, children: r.map((t, i) => cell(t, i, false, ri % 2 === 1)) })),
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
const gap = () => new Paragraph({ spacing: { after: 120 }, children: [] });

// ---- cover ---------------------------------------------------------------
const white = (text, size, extra = {}) => new TextRun({ text, size, color: C.white, ...extra });
const cover = [
  new Paragraph({ children: [new ImageRun({
    type: "jpg", data: COVER, transformation: { width: 794, height: 1123 },
    floating: {
      horizontalPosition: { relative: HorizontalPositionRelativeFrom.PAGE, offset: 0 },
      verticalPosition: { relative: VerticalPositionRelativeFrom.PAGE, offset: 0 },
      behindDocument: true, allowOverlap: true, wrap: { type: TextWrappingType.NONE },
    },
  }), new ImageRun({ type: "png", data: LOGO, transformation: { width: 64, height: 64 } })],
  spacing: { after: 360 } }),
  new Paragraph({ spacing: { after: 120 }, children: [white("FEATURE SPECIFICATION", 20, { bold: true, color: C.cyan, characterSpacing: 60 })] }),
  new Paragraph({ spacing: { after: 0, line: 240 }, children: [white("Steady", 120, { bold: true })] }),
  new Paragraph({ spacing: { after: 200 }, children: [white("โหมดกันเมารถสำหรับ Windows", 44, { bold: true })] }),
  new Paragraph({
    spacing: { after: 280 },
    border: { bottom: { style: BorderStyle.SINGLE, size: 18, color: C.cyan, space: 10 } },
    children: [white("Focal Point for Windows · จุดนำสายตาลดอาการเมารถ", 26, { color: "C9D3FF" })],
  }),
  new Paragraph({ spacing: { after: 80 }, children: [white("ทำงานด้วยอุปกรณ์บนเครื่องเท่านั้น ไม่ต้องเชื่อมมือถือหรือ GPS", 24, { color: "C9D3FF" })] }),
  new Paragraph({ spacing: { after: 0 }, children: [white("เวอร์ชัน 1.0 · อนุมัติ · 6 ธันวาคม 2026 · ผู้จัดทำ Sansern", 20, { color: "9FAAE0" })] }),
];

// ---- document info + revision history ------------------------------------
const info = [
  new Paragraph({ heading: HeadingLevel.TITLE, children: [new TextRun("Steady · เอกสารสรุปฟีเจอร์")] }),
  callout("ข้อมูลเอกสาร", [
    "**เวอร์ชัน** 1.0 · **วันที่** 6 ธันวาคม 2026 · **สถานะ** อนุมัติ (Approved) · **ผู้จัดทำ** Sansern",
    "**ต้นฉบับ** docs/src/build-fsd.js (แก้ที่ไฟล์นี้แล้วสร้างใหม่ ห้ามแก้ไฟล์ Word โดยตรง)",
    "**ขอบเขต** แนวคิด ฟีเจอร์ และแนวทางเทคนิคของ Steady v1.0.0 สำหรับทีมพัฒนาและผู้ตรวจ",
  ]),
  gap(),
  h2("ประวัติการแก้ไข"),
  table(["เวอร์ชัน", "วันที่", "ผู้แก้", "แก้อะไร", "เหตุผล"], [
    ["1.0", "6 ธันวาคม 2026", "Sansern", "อนุมัติเป็นฉบับ 1.0 · ปกเปลี่ยนเส้นแสงเป็นเส้นโค้งทางขวา และย้ายจอลงมากึ่งกลางด้านล่าง ในจอเป็นหน้าจอ Windows (หน้าต่างเบราว์เซอร์ ไอคอน แถบงาน) · เพิ่มบรรทัดต้นฉบับ · ชื่อไฟล์เป็น STEADY-FSD-v1.0-APPROVED.docx · ที่อยู่ต้นฉบับโลโก้เป็น Assets/src/ · ตัด MSIX manifest ออกจากตาราง tech stack", "เจ้าของให้ตั้งเป็น v1 · ชื่อไฟล์ตามรูปแบบเอกสาร"],
    ["0.7", "6 ธันวาคม 2026", "Sansern", "ทำรูปเล่มใหม่: เพิ่มภาพปก ธีมสีจากโลโก้ หัวตาราง กล่องเน้น และประวัติการแก้ไข · เนื้อหาเท่าเดิม", "เอกสารเดิมไม่มีปกและธีม"],
    ["0.6", "มิถุนายน 2026", "Sansern", "ฉบับแนวคิด (Concept) ชื่อไฟล์เดิม Steady_SRS.docx", "—"],
  ], [10, 17, 13, 38, 22]),
  new Paragraph({ children: [new PageBreak()] }),
  new Paragraph({ heading: HeadingLevel.TITLE, children: [new TextRun("สารบัญ")] }),
  new TableOfContents("สารบัญ", { hyperlink: true, headingStyleRange: "1-2" }),
  new Paragraph({ children: [new PageBreak()] }),
];

// ---- body ----------------------------------------------------------------
const link = (text, url) => new Paragraph({ numbering: { reference: "dots", level: 0 }, spacing: { after: 80 },
  children: [new ExternalHyperlink({ link: url, children: [new TextRun({ text, style: "Hyperlink" })] })] });

const body = [
  h1(1, "ภาพรวมแนวคิด"),
  p("Steady คือแอปสำหรับ Windows ที่ช่วยลดอาการเมารถขณะใช้แล็ปท็อปหรือแท็บเล็ตในยานพาหนะที่กำลังเคลื่อนที่ โดยแสดง \"จุดนำสายตา\" (motion cue dots) ที่ขอบจอ ซึ่งขยับสอดคล้องกับการเคลื่อนไหวจริงของรถ ได้แรงบันดาลใจจาก Vehicle Motion Cues ของ iPhone (iOS 18) แต่ออกแบบใหม่ให้ทำงานด้วยอุปกรณ์ที่มีอยู่บนเครื่องเท่านั้น ไม่พึ่งมือถือหรือ GPS ภายนอก"),
  p("**หลักการ:** อาการเมารถเกิดจากความขัดแย้งทางประสาทสัมผัส (sensory conflict) หูชั้นในรู้ว่าร่างกายเคลื่อนที่ แต่สายตาที่จ้องจอนิ่งบอกสมองว่าอยู่กับที่ Steady จึงเติม \"สัญญาณการเคลื่อนไหวที่มองเห็นได้\" ที่ขอบสายตาให้ตรงกับสิ่งที่ร่างกายรู้สึก โดยไม่รบกวนเนื้อหาหลักบนจอ"),
  callout("ประโยคขายหลัก", ["\"มองจอบนรถได้นานขึ้นโดยไม่เมา Steady ใช้เซนเซอร์บนเครื่องคุณเอง เติมการเคลื่อนไหวที่ขอบจอให้ตรงกับที่ร่างกายรู้สึก\""]),
  gap(),

  h1(2, "ปัญหาและกลุ่มเป้าหมาย"),
  bullet("ผู้โดยสารบนรถหรือรถไฟมักทำงานหรือดูคอนเทนต์บนแล็ปท็อปไม่ได้เพราะเมา และ Windows ยังไม่มีโซลูชันระดับ OS เหมือน iOS"),
  bullet("โน้ตบุ๊กส่วนใหญ่ไม่มี accelerometer หรือ GPS ในตัว โซลูชันจึงต้องใช้อุปกรณ์อื่นบนเครื่องให้เป็น"),
  bullet("**กลุ่มเป้าหมาย:** คนเดินทางบ่อยหรือทำงานบนรถ นักเรียนที่นั่งรถประจำ และผู้ที่ไวต่ออาการเมารถทั่วไป"),

  h1(3, "สรุปฟีเจอร์"),
  h2("3.1  Core · ฟีเจอร์หลัก (MVP)"),
  table(["ฟีเจอร์", "รายละเอียด", "หมายเหตุ"], [
    ["Motion Cue Dots", "จุดหรือแถบที่ขอบจอขยับตามการเคลื่อนไหวจริง หน้าและหลังเมื่อเร่งหรือเบรก ซ้ายและขวาเมื่อเลี้ยว", "หัวใจของแอป (พฤติกรรมจุด ดู 4.3)"],
    ["Overlay ไม่รบกวน", "ชั้นโปร่งใส click-through ทับทุกแอป ไม่ขวางการคลิกหรือพิมพ์", "topmost, transparent to input"],
    ["เปิดปิดเร็ว", "ปุ่มลัดและไอคอน System Tray สลับได้ทันที", "ค่าเริ่มต้น Ctrl+Alt+M"],
    ["ตรวจจับการเคลื่อนไหวบนเครื่อง", "เลือกแหล่งที่ดีที่สุดที่เครื่องมี ใช้ gyro ถ้ามี ไม่อย่างนั้นใช้กล้อง ไมค์ และ Wi‑Fi", "ดูหัวข้อ 4"],
  ], [24, 50, 26]),
  h2("3.2  Comfort · ปรับความสบายตา"),
  table(["ฟีเจอร์", "รายละเอียด"], [
    ["ปรับรูปแบบจุด", "ขนาด สี ความทึบ และให้จุดจางเข้าหากลางจอ (edge fade) ค่าเริ่มต้นแบบ subtle"],
    ["ความหนาแน่นจุด (density)", "ปรับระยะห่างระหว่างจุด (เริ่มต้นราว 95px) โดยคำนวณจำนวนจุดต่อขอบจากความยาวจริง จึงสม่ำเสมอทุกขนาดจอ (ดู 4.3)"],
    ["สีปรับตามพื้นหลัง (adaptive contrast)", "ตรวจสีพื้นหลังบริเวณที่จุดแสดง แล้วเลือกสีจุดให้ตัดกันอัตโนมัติ พื้นมืดใช้จุดสว่าง พื้นสว่างใช้จุดเข้ม (ดู 4.3)"],
    ["ความเข้ม (Intensity)", "สไลเดอร์ปรับความแรงของการตอบสนอง คนไวมากตั้งให้เบา คนไวน้อยตั้งให้ชัด"],
    ["โหมดกลางคืน", "ลดความสว่างหรือเปลี่ยนเป็นโทนอุ่นอัตโนมัติตามแสงหรือเวลา"],
  ], [30, 70]),
  h2("3.3  Smart · อัตโนมัติ"),
  table(["ฟีเจอร์", "รายละเอียด"], [
    ["เปิดอัตโนมัติ", "ตรวจบริบทจาก Wi‑Fi/Bluetooth churn และเสียงว่ากำลังอยู่บนรถ แล้วเปิดจุดเอง ซ่อนเมื่อหยุดนิ่ง"],
    ["เลือกแหล่งข้อมูลอัตโนมัติ", "สลับใช้ gyro หรือกล้องและไมค์ตามที่เครื่องรองรับ ผู้ใช้ไม่ต้องตั้งเอง"],
    ["ปรับตามอาการ", "ปุ่ม \"ยังเมาอยู่\" ให้ระบบค่อย ๆ เพิ่มความเข้มและเรียนรู้ค่าที่เหมาะกับผู้ใช้"],
  ], [30, 70]),
  h2("3.4  Platform · ผสานกับ Windows"),
  table(["ฟีเจอร์", "รายละเอียด"], [
    ["System Tray และเริ่มพร้อม Windows", "ควบคุมจากถาดระบบ และตั้งให้รันพื้นหลังตอนเปิดเครื่องได้"],
    ["ประหยัดแบตเตอรี่", "ทำเป็นชั้น: ลด FPS เมื่อนิ่ง ROI detection ปรับภาพเฉพาะตอนมืด และปล่อยกล้อง (deep idle) เมื่อหยุดนานเพื่อปิดเซนเซอร์กล้องจริง (ดู 4.5)"],
    ["ความเป็นส่วนตัว", "ประมวลผลภาพ เสียง และเซนเซอร์ในเครื่องทั้งหมด ไม่บันทึก ไม่ส่งออก พร้อมสวิตช์ปิดกล้องและไมค์"],
  ], [30, 70]),

  h1(4, "แนวทางเทคนิค (ใช้อุปกรณ์บนเครื่องเท่านั้น)"),
  p("แบ่งอุปกรณ์เป็น 2 ระดับ (tiers) แล้วเลือกแหล่งข้อมูลที่ดีที่สุดที่เครื่องนั้นมีโดยอัตโนมัติ ระบบตรวจ Tier 1 ก่อนเสมอ ถ้าไม่มีจึงตกมาใช้ Tier 2"),
  h2("4.1  Tier 1 · เครื่องมี gyro หรือ accelerometer (แท็บเล็ต 2-in-1 Surface)"),
  p("อ่าน IMU โดยตรงผ่าน Windows.Devices.Sensors (Accelerometer และ Gyrometer) คุณภาพสูง latency ต่ำ ใกล้เคียง iPhone ถ้าเครื่องมีให้ใช้ก่อนเสมอ"),
  h2("4.2  Tier 2 · โน้ตบุ๊กทั่วไป (ไม่มี gyro)"),
  p("ผสานอุปกรณ์บนเครื่อง โดยให้กล้องเป็นตัวขับจุดหลัก ส่วน Wi‑Fi ไมค์ และแสงเป็นตัวยืนยันบริบท"),
  table(["แหล่งข้อมูล", "ใช้ทำอะไร", "บทบาท"], [
    ["Webcam + head tracking", "วัดการขยับศีรษะ (เบรกหัวพุ่งหน้า เร่งหัวถอยหลัง เลี้ยวหัวเอียงข้าง) ซึ่งคือแรง G ที่ร่างกายรู้สึกจริง", "ขับจุดหลัก (vestibular proxy ตรงต้นเหตุ)"],
    ["Webcam + optical flow", "ถ้ากล้องเห็นวิวนอกหน้าต่าง การไหลของภาพบอกความเร็วและทิศ", "ขับจุดเสริม"],
    ["Microphone", "ประเมินความเร็วหยาบจากเสียงยาง ลม และเครื่องยนต์", "บริบท (ช้า เร็ว หยุด)"],
    ["Wi‑Fi / Bluetooth churn", "จำนวน AP และอุปกรณ์รอบตัวเปลี่ยนเร็วเมื่อเคลื่อนที่", "บริบทและเปิดอัตโนมัติ"],
    ["Windows Hello IR camera", "มองในที่มืดได้ ใช้แทนกล้องปกติตอนกลางคืน", "สำรองตอนกลางคืน"],
  ], [24, 50, 26]),
  h2("4.3  พฤติกรรมของจุดนำสายตา (Dot behavior)"),
  p("จุดไม่ได้สุ่ม แต่เป็นระบบที่กำหนดด้วยการเคลื่อนไหวจริง ความ \"ไม่สุ่ม\" นี้เองที่ลดอาการเมาได้"),
  bullet("**ตำแหน่ง:** เรียงเป็นกริดสม่ำเสมอที่ขอบจอทั้ง 4 ด้าน เว้นกลางจอไว้ให้เนื้อหา ไม่มีจุดบังกลางจอ"),
  bullet("**ความหนาแน่น (density-based):** จำนวนจุดต่อขอบคำนวณจากความยาวจริงของขอบหารด้วยระยะห่างที่ตั้งไว้ (เริ่มต้นราว 95px) จึงสม่ำเสมอทุกขนาดจอและทุกอัตราส่วน"),
  bullet("**ขนาด:** ใหญ่ที่ขอบนอก แล้วจางและเล็กลงเข้าหากลาง (edge fade) สม่ำเสมอตามตำแหน่ง ไม่สุ่ม"),
  bullet("**การเคลื่อนไหว:** จุดทุกจุดเลื่อนพร้อมกันเป็นสนามเดียว (coherent field) ระยะเลื่อนแปรผันตามขนาดเวกเตอร์ความเร่งจริง"),
  bullet("**การแมปทิศ:** เร่งแล้วจุดไหลลง เบรกแล้วจุดไหลขึ้น เลี้ยวซ้ายจุดไปขวา เลี้ยวขวาจุดไปซ้าย (กลับทิศได้ ให้ตรงกับ optic flow ที่ตาเห็นนอกหน้าต่าง)"),
  bullet("**ความนุ่มนวล (ออปชัน):** ใส่ damping หรือ spring ให้จุดไหลนุ่มไม่กระตุก และ parallax (ขอบนอกเลื่อนมากกว่าขอบใน) เพิ่มความสมจริง แต่การเลื่อนหลักต้อง coherent ตามความเร่งเสมอ"),
  gap(),
  callout("Spec: สีจุดปรับตัดกับพื้นหลัง (adaptive contrast)", [
    "จุดต้องอ่านออกบนทุกพื้นหลัง ระบบสุ่มสีไม่ได้ ต้อง sample สีพื้นหลังบริเวณขอบจอที่จุดแสดง แล้วเลือกความสว่างของจุดให้ตัดกันพอ พื้นหลังมืดใช้จุดสีขาวหรือสว่าง พื้นหลังสว่างใช้จุดสีเข้ม โดยคุมค่า contrast ratio ขั้นต่ำ และอัปเดตเป็นช่วง ๆ เมื่อเนื้อหาใต้จุดเปลี่ยน",
  ]),
  gap(),
  h2("4.4  สถาปัตยกรรมแบบย่อ"),
  bullet("**Sensor/Vision → Motion model:** อ่าน gyro หรือประมวลผลภาพ เสียง และ Wi‑Fi แล้วรวมและกรองสัญญาณ (fusion) ได้เป็นเวกเตอร์การเคลื่อนไหว"),
  bullet("**Render:** overlay โปร่งใส click-through เป็น layered window ของ WPF (WS_EX_TRANSPARENT) และ sample สีพื้นหลังเพื่อปรับ contrast"),
  bullet("**แพลตฟอร์ม:** .NET 8 + WPF (C#) บน Windows x64 ส่วน tray ใช้ WinForms NotifyIcon และ CV ใช้โมเดลเบาราว 15–20 FPS เพื่อคุม CPU และแบต (รายละเอียดครบใน 4.6)"),
  h2("4.5  การประหยัดพลังงานของกล้อง (Tier 2)"),
  p("กล้องเป็นตัวกินไฟหลักของ Tier 2 จึงออกแบบให้ประหยัดเป็นชั้น ๆ"),
  bullet("**ROI detection:** เมื่อเจอใบหน้าแล้ว ค้นเฉพาะบริเวณรอบหน้าเดิมซึ่งเล็กกว่ามาก แทนการสแกนทั้งเฟรมทุกเฟรม และสแกนเต็มเฉพาะตอนหลุด"),
  bullet("**Adaptive FPS:** รัน 15fps เฉพาะตอนมีการเคลื่อนไหว เมื่อนิ่งราว 2.5 วินาทีลดเหลือ 4fps (2fps ตอน battery saver)"),
  bullet("**ปรับภาพเฉพาะตอนมืด:** วัดความสว่างเฟรมก่อน ทำ CLAHE เฉพาะเมื่อมืดจริง กลางวันข้ามไป"),
  bullet("**Deep idle (ปล่อยกล้อง):** เมื่อหยุดนิ่งนานราว 8 วินาที ปล่อย VideoCapture เพื่อปิดเซนเซอร์กล้องจริง แล้วปลุกเป็นช่วง ๆ (ทุกราว 4–6 วินาที) มาเช็กการเคลื่อนไหว ถ้าขยับจึงเปิดกลับ กินไฟน้อยที่สุด แลกกับ latency ตอนปลุกราวครึ่งวินาที"),
  h2("4.6  Tech stack (ที่ใช้จริงใน v1.0.0)"),
  p("สรุปเทคโนโลยีที่ใช้จริงในโค้ดเวอร์ชัน 1.0.0 โดยแหล่งความจริงคือ Steady.csproj"),
  table(["ส่วนประกอบ", "เทคโนโลยีที่ใช้", "อ้างอิงในโค้ด / หมายเหตุ"], [
    ["Runtime / Target framework", ".NET 8 · TFM net8.0-windows10.0.22621.0 · แพลตฟอร์ม x64", "ต้องใช้ Windows 10 22H2 (build 22621) ขึ้นไป"],
    ["ภาษา", "C# (nullable enable, implicit usings, AllowUnsafeBlocks)", "Steady.csproj"],
    ["UI + Overlay", "WPF (UseWPF) หน้าต่างโปร่งใส topmost click-through วาดจุดด้วย WPF shapes", "Views/OverlayWindow.xaml, Views/SettingsWindow.xaml"],
    ["System tray", "Windows Forms NotifyIcon (UseWindowsForms) ไอคอน active/disabled และเมนูคลิกขวา", "Services/TrayService.cs"],
    ["Win32 interop", "P/Invoke: WS_EX_TRANSPARENT (click-through) และ RegisterHotKey (Ctrl+Alt+M)", "Helpers/Win32Helper.cs, Services/HotkeyService.cs"],
    ["เซนเซอร์ Tier 1", "WinRT Windows.Devices.Sensors (Accelerometer / Gyrometer)", "มากับ TFM net8.0-windows10.x ไม่ต้องลงแพ็กเกจเพิ่ม"],
    ["เซนเซอร์ Tier 2 (กล้อง)", "OpenCvSharp4.Windows + OpenCvSharp4.Extensions 4.9.0 · head-tracking ด้วย Haar cascade และ optical flow", "Services/CameraHeadTrackingService.cs, OpticalFlowService.cs (native DLL เป็น x64 จึงล็อก x64)"],
    ["เซนเซอร์บริบท (ไมค์)", "NAudio 2.2.1 ประเมินความเร็วหยาบจากเสียง", "Services/MicSensorService.cs"],
    ["สถานะพลังงาน", "Microsoft.Win32 SystemEvents + SystemInformation.PowerStatus → battery saver", "Services/PowerMonitorService.cs"],
    ["การเก็บค่าตั้งค่า", "System.Text.Json → %AppData%\\Steady\\settings.json", "Services/SettingsService.cs"],
    ["การแจกจ่าย", "Portable self-contained win-x64 (zip อัตโนมัติหลัง publish) · MSIX ยังไม่ทำ", "MSBuild target ZipPublish ใน Steady.csproj"],
    ["เครื่องมือพัฒนา", "Visual Studio 2022 17.x หรือ dotnet CLI, Git", "Steady.sln"],
  ], [22, 42, 36]),
  gap(),
  new Paragraph({ numbering: { reference: "dots", level: 0 }, spacing: { after: 80 }, children: [
    new TextRun({ text: "Build / Run: ", bold: true, color: C.navy }), code("dotnet build \"Steady\\Steady.sln\" -c Release"),
    new TextRun(" แล้ว "), code("dotnet run --project \"Steady\\Steady\\Steady.csproj\""),
    new TextRun(" (ไม่มีหน้าต่างหลัก แอปไปอยู่ที่ system tray)")] }),
  new Paragraph({ numbering: { reference: "dots", level: 0 }, spacing: { after: 80 }, children: [
    new TextRun({ text: "Publish: ", bold: true, color: C.navy }), code("dotnet publish -c Release -r win-x64 --self-contained true"),
    new TextRun(" ได้โฟลเดอร์ Steady-v{version}-win-x64 พร้อมไฟล์ zip แจกได้ทันที ผู้ใช้ไม่ต้องลง .NET runtime")] }),
  bullet("**ไม่มีส่วนที่ทำงานบนเซิร์ฟเวอร์:** ไม่มี backend ไม่เรียก API ภายนอก ไม่มี telemetry ประมวลผลภาพ เสียง และเซนเซอร์ในเครื่องทั้งหมด สอดคล้องกับข้อกำหนดความเป็นส่วนตัวในข้อ 3.4"),
  bullet("**Versioning:** ใช้ Semantic Versioning โดยมีแหล่งความจริงเดียวที่ <Version> ใน Steady.csproj อ่านผ่าน Helpers/AppInfo.cs ไปแสดงในหน้า Settings และเมนู tray บันทึกการเปลี่ยนแปลงที่ CHANGELOG.md"),

  h1(5, "การใช้งาน (UX)"),
  bullet("**เปิดครั้งแรก:** ตรวจว่าเครื่องมีอะไร (gyro กล้อง IR) แล้วเลือก Tier ให้อัตโนมัติ"),
  bullet("**ขออนุญาตกล้องและไมค์:** อธิบายชัดว่าประมวลผลในเครื่อง ไม่บันทึก และมีสวิตช์ปิดได้ทุกเมื่อ"),
  bullet("**โหมด:** Automatic (เปิดเองบนรถ) หรือ Manual และมีปุ่ม Preview จำลองการขับให้ปรับความเข้มก่อนใช้จริง"),

  h1(6, "ข้อจำกัดและความเสี่ยง"),
  table(["ประเด็น", "แนวทางรับมือ"], [
    ["โน้ตบุ๊กไม่มี gyro", "ตกมาใช้ Tier 2 (กล้อง ไมค์ Wi‑Fi) อัตโนมัติ และบอกผู้ใช้ว่าความแม่นอยู่ระดับไหน"],
    ["ความเป็นส่วนตัวของกล้องและไมค์", "ประมวลผลในเครื่องล้วน ไม่บันทึก มีไฟแสดงสถานะและสวิตช์ปิด"],
    ["กล้องถูกบังหรือมืดเกินไป", "ใช้ IR camera ถ้ามี ไม่อย่างนั้นตกไปใช้บริบท (Wi‑Fi ไมค์) หรือโหมด manual"],
    ["จุดอ่านไม่ออกบนบางพื้นหลัง", "ปรับสีจุดตัดกับพื้นหลังอัตโนมัติ (ดู 4.3) และคุม contrast ratio ขั้นต่ำ"],
    ["ภาระ CPU และแบตจากกล้อง", "ROI, adaptive FPS, ปรับภาพเฉพาะตอนมืด และ deep idle ปล่อยกล้องเมื่อหยุดนาน (ดู 4.5)"],
    ["Latency ตอนปลุกจาก deep idle", "กล้องเปิดใหม่ใช้ราวครึ่งวินาทีบวกรอบ poll ยอมรับได้เมื่อเทียบกับแบตที่ประหยัด และปรับรอบ poll ได้"],
    ["ผลลัพธ์แตกต่างรายบุคคล", "ไม่เคลมเป็นอุปกรณ์การแพทย์ ใช้คำว่า \"ช่วยลดอาการ\" และให้ผู้ใช้ปรับจูนเองได้"],
  ], [32, 68]),

  h1(7, "ชื่อแอปและแบรนด์"),
  callout("ชื่อที่เลือก: Steady", [
    "**แท็กไลน์** \"Focal Point for Windows\" · **สโลแกน** \"Steady, your focal point on the road\" · **ไทย** \"โฟกัสไว้ ไม่เมารถ\"",
    "**ชื่อสำรองเผื่อชนเครื่องหมายการค้า** Focal, Anchor, Keel",
  ]),
  gap(),
  h2("7.1  โลโก้และไอคอน"),
  new Paragraph({ spacing: { after: 160 }, children: [new ImageRun({ type: "png", data: LOGO, transformation: { width: 80, height: 80 } })] }),
  p("ไอคอนหลัก (แบบ \"Layers\") เป็นไทล์มุมโค้งไล่เฉดน้ำเงินไปม่วง (#3D6BFF → #6A3DF0) มี \"จุดนำสายตา\" สีขาว 2 ชั้น ชั้นนอก 6 จุดเรียงสองแถวซ้ายขวา (ไม่มีแถวกลางแนวตั้ง) ชั้นใน 4 จุดเล็กและจางกว่า สื่อฟีเจอร์ Layered dots ที่จุดซ้อนเป็นชั้นเข้าหากลางจอ"),
  bullet("**สถานะเปิด (active):** ไทล์ไล่เฉดน้ำเงินม่วงเต็มสี จุดสีขาว"),
  bullet("**สถานะปิด (disabled):** ไทล์สีเทา จุดสีเทาอ่อน ใช้ใน system tray เพื่อบอกว่าแอปพักอยู่"),
  bullet("**ไฟล์:** steady.ico และ steady_off.ico (16–256px) สำหรับ tray และไอคอนโปรแกรม · steady_logo.png (256px) · ต้นฉบับเวกเตอร์อยู่ที่ Assets/src/steady_logo.svg และสร้างไฟล์ทั้งหมดใหม่ได้ด้วย Assets/src/make-icons.py"),

  h1(8, "โรดแมป"),
  table(["เฟส", "ขอบเขต"], [
    ["MVP", "Motion Cue Dots, overlay, เปิดปิดด้วยมือ และรองรับ gyro (Tier 1)"],
    ["v1.0", "Webcam head-tracking ขับจุด (Tier 2), ขออนุญาตและสวิตช์ความเป็นส่วนตัว, ปรับแต่งจุด density และ adaptive contrast, System Tray"],
    ["v1.5", "Sensor fusion เต็มรูป (optical flow ไมค์ Wi‑Fi), เปิดอัตโนมัติ, ประหยัดแบตกล้อง (ROI, adaptive FPS, deep idle)"],
    ["v2.0", "IR กลางคืน, accessibility, จูนด้วย ML"],
  ], [16, 84]),

  h1(9, "แหล่งอ้างอิง"),
  p("อ้างอิงหลักการจาก Apple Vehicle Motion Cues (iOS 18)"),
  link("Apple Support · Use iPhone more comfortably while riding in a vehicle", "https://support.apple.com/en-mt/guide/iphone/iph55564cb22/ios"),
  link("Macworld · How Vehicle Motion Cues can reduce motion sickness", "https://www.macworld.com/article/2405722/ios-18-how-to-vehicle-motion-cues-reduce-motion-sickness.html"),
];

// ---- assemble ------------------------------------------------------------
const doc = new Document({
  creator: "Sansern",
  title: "Steady · Feature Specification",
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
    { properties: { page: { size: { width: PAGE_W, height: PAGE_H }, margin: { top: 1500, bottom: 900, left: 1100, right: 1100 } } }, children: cover },
    {
      properties: { page: { size: { width: PAGE_W, height: PAGE_H }, margin: { top: 1300, bottom: 1200, left: MARGIN, right: MARGIN }, pageNumbers: { start: 1 } } },
      headers: { default: new Header({ children: [new Paragraph({ alignment: AlignmentType.RIGHT,
        border: { bottom: { style: BorderStyle.SINGLE, size: 4, color: C.line, space: 4 } },
        children: [new TextRun({ text: "Steady", bold: true, size: 17, color: C.blue }), new TextRun({ text: "  ·  เอกสารสรุปฟีเจอร์ v1.0", size: 17, color: C.muted })] })] }) },
      footers: { default: new Footer({ children: [new Paragraph({ alignment: AlignmentType.RIGHT,
        children: [new TextRun({ children: [PageNumber.CURRENT], size: 18, color: C.muted })] })] }) },
      children: [...info, ...body],
    },
  ],
});

Packer.toBuffer(doc).then((buf) => { fs.writeFileSync(OUT, buf); console.log("wrote", OUT); });
