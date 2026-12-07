# Changelog

ทุกการเปลี่ยนแปลงที่สำคัญของ Steady จะถูกบันทึกไว้ที่นี่

ใช้ **Semantic Versioning** รูปแบบ `MAJOR.MINOR.PATCH`:
- **MAJOR** — เปลี่ยนใหญ่จนของเดิมใช้ต่อไม่ได้ (breaking)
- **MINOR** — เพิ่มฟีเจอร์ใหม่ แบบเข้ากันได้กับของเดิม
- **PATCH** — แก้บั๊ก/ปรับเล็กน้อย

> เวอร์ชันจริงกำหนดที่ `Steady.csproj` (`<Version>`) และแสดงในหน้า Settings + เมนู tray

---

## [Unreleased]

**เอกสารและความสะอาดของ repo**
- ทำ Feature Spec ใหม่เป็น `docs/STEADY-FSD-v1.0-APPROVED.docx` (ฉบับ 1.0 อนุมัติ) มีภาพปก ธีมสีจากโลโก้ และบรรทัดบอกที่อยู่ต้นฉบับ แทน `docs/Steady_SRS.docx` · ต่อมาเปลี่ยนชื่อเป็น `docs/steady-fsd-v1.0.docx`
- ต้นฉบับ FSD ย้ายจาก `build-fsd.js` มาเป็น `docs/src/fsd.md` และออกเป็น `docs/steady-fsd-v2.0.docx` (อนุมัติ 2026-12-07) จัด 12 บทตามโครง FSD และทุกค่าตรวจกับโค้ดแล้ว · เพิ่ม `docs/README.md`
- README แก้ path คำสั่ง build run publish ค่าเริ่มต้นของจุด และลำดับการเลือก sensor ให้ตรงโค้ด
- จัดโครงสร้างโฟลเดอร์ใหม่: โค้ดอยู่ใน `steady/` · README และ CHANGELOG ย้ายขึ้นมาอยู่ระดับเดียวกับ `Steady.sln` · mockup อยู่ใน `mockup/` · ต้นฉบับเอกสารอยู่ใน `docs/src/` · ชื่อไฟล์ใหม่เป็นตัวพิมพ์เล็กคั่นด้วย `-` (`build-fsd.js` `make-cover.py` `make-icons.py` `mockup/focal-point-layers.html`) · `Assets/source/` เปลี่ยนเป็น `Assets/src/`
- ลบ `Assets/active_256.png` (ซ้ำกับ `steady_logo.png` และโค้ดไม่ได้ใช้) · `make_icons.py` ไม่สร้างไฟล์นี้แล้ว
- ลบ `Assets/Package.appxmanifest` เพราะไม่มีโปรเจกต์แพ็ก MSIX ที่อ้างถึง

**Logo ใหม่ (แบบ "Layers")**
- เปลี่ยนจากกรอบจอ + จุดขอบ (ดูคล้ายลูกเต๋า) เป็นจุดนำสายตา 2 ชั้น: ชั้นนอก 6 จุดเรียงซ้าย-ขวา ชั้นใน 4 จุดเล็กและจางกว่า — สื่อฟีเจอร์ Layered dots
- ไล่เฉดใหม่ #3D6BFF → #6A3DF0; สถานะปิดเป็นไทล์เทา + จุดเทาอ่อน
- อัปเดต `steady.ico`, `steady_off.ico` (16–256px; ขนาด ≤24px ขยายจุดให้อ่านออกใน tray), `steady_logo.png`, `active_256.png` (ภายหลังลบ `active_256.png` ออก ดูหัวข้อเอกสารด้านบน)
- ไอคอนสำรองที่วาดด้วยโค้ดใน `TrayService` เปลี่ยนเป็นแบบเดียวกัน
- เพิ่ม `Assets/source/` (ต้นฉบับ SVG + `make_icons.py` สร้างไฟล์ไอคอนใหม่)

**Layered dots (จุดนำสายตาแบบหลายชั้น)**
- จุดไม่ได้อยู่แค่ขอบจอแล้ว — เรียงเป็นกรอบซ้อนกันหลายชั้นเข้าหากลางจอ (แบบ Vehicle Motion Cues ของ iPhone)
- ค่าเริ่มต้น: 5 ชั้น, ชั้นในสุดอยู่ 30% จากขอบ, ครึ่งในห่าง 2 เท่า, สลับฟันปลาระหว่างชั้น
- ชั้นในเล็กลง (ในสุด 30%) และจางลง (ในสุด 35%) ของชั้นนอก; ชั้นในโผล่เฉพาะตอนเคลื่อนที่แล้วค่อย ๆ จางหาย
- ทุกชั้นมีจุดที่มุมทั้ง 4 เสมอ ไม่ว่าระยะห่างเท่าไร
- ค่าเริ่มต้นใหม่ของจุด: spacing 210px, size 17px, opacity 70% — settings ที่บันทึกไว้ก่อนหน้าจะถูกย้ายมาใช้ค่าใหม่ครั้งเดียว
- หน้า Settings เพิ่มหมวด LAYERS ปรับจำนวนชั้น ความลึก ขนาด/ความทึบชั้นใน และตัวเลือกทั้ง 3
- edge fade คิดจากตำแหน่งตั้งต้นของจุด (เดิมจุดขอบล่างจางกว่าด้านอื่นเล็กน้อย) และใช้กับชั้นนอกสุดเท่านั้น

## [1.0.0] — 2026-06-09

เวอร์ชันแรก (initial release)

**Core**
- Motion cue dots overlay แบบ click-through ที่ขอบจอ — density-based layout (จำนวนจุดตามความยาวขอบ)
- Tier 1: gyro/accelerometer (`Windows.Devices.Sensors`)
- Tier 2: webcam head-tracking (OpenCV) + optical flow + mic เป็น context
- เปิด/ปิดด้วย Ctrl+Alt+M และ system tray; single-instance

**Comfort**
- ปรับ dot spacing (100–400px, default 300), size (default 10px), opacity (default 60%), intensity
- Adaptive contrast (สีจุดตัดกับพื้นหลังอัตโนมัติ), edge fade · (แก้ 2026-12-07: บันทึกเดิมเขียนว่ามี night mode ด้วย แต่โค้ด 1.0.0 ไม่มี)
- จุดขอบล่างเว้นระยะมากขึ้นเพื่อเลี่ยงทาสก์บาร์

**Battery / Privacy**
- กล้องเปิดเฉพาะตอน enable เท่านั้น
- ROI face detection, adaptive FPS, CLAHE เฉพาะตอนมืด
- Deep-idle: ปล่อย VideoCapture เมื่อหยุดนิ่งนาน แล้วปลุกเป็นช่วงๆ

**Branding**
- โลโก้/ไอคอน blue→purple (`steady.ico` / `steady_off.ico`)

---

<!--
รูปแบบสำหรับเวอร์ชันถัดไป:

## [1.0.1] — YYYY-MM-DD   (แก้บั๊ก)
### Fixed
- ...

## [1.1.0] — YYYY-MM-DD   (เพิ่มฟีเจอร์)
### Added
- ...
-->
