# THAILAND 2026 (`v1.0.0`) — Deep Game Audit: Round 4 (Final) & Unified Master Fix Roadmap
**ขอบเขตการตรวจสอบรอบที่ 4 (Scope):** Observer UI (`src/ui.js`, 2,124 บรรทัด), ระบบ Build/Bundle (`tools/build.js`, `tools/check_invariants.js`, `tools/dev_server.js`, `index.html`, `package.json`), ความปลอดภัย XSS & Save Hardening, Responsive มือถือ `360px`, ภาษาไทย/คำศัพท์, และทดสอบเปิดหน้าเกมจริงบน Headless Chromium `156` ทั้ง Desktop (`1280×800`) และ Mobile (`360×800`)  
**สถานะการตรวจ:** **READ-ONLY** (ไม่มีการแก้ไขไฟล์เกมใน `src/`, `tests/`, หรือ `index.html` ตลอดทั้ง 4 รอบ)  
**ทีมผู้เชี่ยวชาญรอบที่ 4 (7 Specialist Subagents):**
1. UI Core & Controls Architect (`src/ui.js:1-695`)
2. Politics, Economy & Clusters UI Critic (`src/ui.js:696-1282`)
3. Institutions, NPCs & Sandbox UI Critic (`src/ui.js:1283-2124`)
4. Security & Build Integrity Engineer (`tools/*`, `index.html`, `package.json`, `src/ui.js`, `09_`)
5. Mobile 360px & CSS UX Critic (`tools/build.js` CSS + `src/ui.js` markup)
6. Thai Localization & Terminology Scholar (`src/ui.js`, `tools/build.js`, engine labels)
7. Live Browser & DOM QA Engineer (Headless Chromium `156.0.8078.114` via Selenium — Day 0 & Day +395 across 22 tabs/sub-tabs)

---

## สรุปภาพรวมรอบที่ 4 (Round 4 Executive Summary)

รอบที่ 4 พบข้อบกพร่องใหม่ทั้งหมด **20 รายการ (Deduplicated)** แบ่งเป็น:
- **🔴 P0 (Critical — เกมเปิดหน้าแรกว่างเปล่า / ฟีเจอร์หลักตาย 100%):** **2 รายการ** (`R4-01` → `R4-02`)
- **🟠 P1 (High — จังหวัดถูกบัง, มือถือล้น 448px, Security/Save, State Desync, Enum หลุด):** **10 รายการ** (`R4-03` → `R4-12`)
- **🟡 P2 (Medium — Undo/Scroll/UX, localStorage Quota, WCAG Contrast, คำศัพท์ไทย):** **6 รายการ** (`R4-13` → `R4-18`)
- **🟢 P3 (Low — Sparkline Day 0, Copy/Chrome/Dev Tooling):** **2 รายการ** (`R4-19` → `R4-20`)

> **หมายเหตุการอ้างอิงข้ามรอบ (ไม่นับซ้ำ):** `UII-04` (คลังอาวุธ `.slice(0, 8)` ซ่อน 4/12 รายการใน `src/ui.js:1345`) บันทึกไว้แล้วใน `R3-12` จึงอ้างอิงร่วมโดยไม่นับซ้ำ

### ผลทดสอบจริงบน Headless Chromium (`1280×800` และ `360×800` — Unmodified `index.html`)

| มิติการตรวจ (Live Browser Check) | ผลลัพธ์จริง (Observed) | หมายเหตุสำคัญ |
| :--- | :--- | :--- |
| Uncaught `pageerror` | **1 P0 Crash** (`ReferenceError: econSubBar is not defined`) | เกิดทันทีตอนเปิดหน้าเว็บ (`index.html:12077`) ทำ `#mainView` ว่าง `0` bytes |
| `console.error` / `NaN` / `undefined` / `[object Object]` ใน DOM | **0 รายการ** (ทุกแท็บที่เข้าถึงได้ ทั้ง Day 0 และ Day +395) | ยกเว้นเคส legacy save บน Sovereign sub-tab (`R4-15`) |
| แท็บที่เข้าถึงไม่ได้ 100% | **1 ซับแท็บ** (`Economy → Sovereign/Regimes`) | เพราะ `econSubBar` ถูกย้ายผิดที่ไปอยู่ `renderMapTab` |
| ปุ่มที่กดแล้วไม่ทำงาน (Dead Buttons) | **14 ปุ่ม** (ตัวกรอง Chronicle 11 หมวด + 3 ระดับ) | Event binding วางผิดฟังก์ชันไปอยู่ใต้ `renderPowerWebAndHallTab` |
| Horizontal Overflow บน Desktop (`1280px`) | **0 / 22 แท็บ** | ผ่านหมดทุกแท็บ |
| Horizontal Overflow บน Mobile (`360px`) | **5 / 22 แท็บ** (ล้นสูงสุด **+88px**, กว้าง `448px`) | Factions `448px`, Constitution `442px`, Elections `389px`, Economy `371–388px`, Clusters `364px` |
| ความสูง Sticky `<header>` บนมือถือ `360×800` | **`226px` (`28.3%` ของหน้าจอ)** | กินพื้นที่เกือบ 1 ใน 3 ของหน้าจอมือถือตลอดเวลา |
| Offline-Only Compliance & Bundle Sync | **ผ่าน 100%** (0 External URLs/CDNs, `index.html` ตรงกับ `src/` 100%) | แต่ยังขาด `<meta Content-Security-Policy>` |

---

## 🔴 ระดับ P0 — Critical (หน้าแรกพัง / ฟีเจอร์หลักตายสนิท)

### `[R4-01]` Boot Crash `ReferenceError: econSubBar is not defined` ใน `renderMapTab` + ซับแท็บ `Economy → Sovereign/Regimes` เข้าถึงไม่ได้ 100%
- **ตำแหน่งโค้ด:** `src/ui.js:757` (`renderMapTab`), `src/ui.js:1050, 1078` (`renderEconomyTab`), `index.html:12077, 12370`
- **ผู้ตรวจพบ:** `UIPE-01`, `SECUI-01`, `MOB-01`, `QA-01`, `QA-02` (ยืนยันพร้อมกัน 5 สาย + Chromium)
- **สาเหตุและผลกระทบ:** บรรทัด `757` ใน `renderMapTab` แทรก `${econSubBar}` ทั้งที่ตัวแปร `econSubBar` ถูกประกาศไว้เฉพาะใน `renderEconomyTab` (บรรทัด `1050`) ขณะที่ `renderEconomyTab` บรรทัด `1078` กลับลืมใส่ `${econSubBar}` ผลคือทันทีที่เปิด `index.html` (แท็บเริ่มต้นคือ `'map'`) เกิด `Uncaught ReferenceError` ทำให้ `#mainView` ว่างเปล่า `0` bytes ทั้งบน Desktop และ Mobile และเมื่อกดไปแท็บเศรษฐกิจก็ไม่มีปุ่มสลับเข้าซับแท็บ **พันธบัตร & 8 ระบอบนโยบาย** ทำให้ฟีเจอร์ทั้งชุดของ Milestone 6 เข้าใช้งานไม่ได้เลย
- **แนวทางแก้ไข:** ลบ `${econSubBar}` ออกจาก `src/ui.js:757`, เติม `${econSubBar}` หน้า `el.innerHTML` ที่ `src/ui.js:1078`, แล้วรัน `npm run build`

---

### `[R4-02]` ปุ่มตัวกรองพงศาวดาร (Chronicle) ทั้ง 14 ปุ่มตายสนิท 100% (Event Binding วางผิดฟังก์ชัน)
- **ตำแหน่งโค้ด:** `src/ui.js:1756-1798` (`renderChronicleTab`) vs `src/ui.js:1851-1852` (`renderPowerWebAndHallTab`)
- **ผู้ตรวจพบ:** `UII-01`, `QA-04`
- **สาเหตุและผลกระทบ:** โค้ดผูก `.onclick` ของปุ่มกรองหมวด (`[data-cflt]` 11 ปุ่ม) และระดับข่าว (`[data-ctier]` 3 ปุ่ม) ถูกวางผิดที่ไปอยู่ท้ายฟังก์ชัน `renderPowerWebAndHallTab` (`1851-1852`) ซึ่งไม่มีปุ่มเหล่านั้นอยู่เลย ส่งผลให้หน้าฟีดพงศาวดารไม่สามารถกดกรองข่าวได้เลยแม้แต่ปุ่มเดียว
- **แนวทางแก้ไข:** ย้ายบรรทัด `1851-1852` ขึ้นไปไว้ท้าย `renderChronicleTab` (ก่อนบรรทัด `1798`) หรือย้ายไปผูกแบบ Event Delegation ใน `bindGlobalControls`

---

## 🟠 ระดับ P1 — High (แผนที่บังจังหวัด, มือถือล้นจอ, Security/Save, State Desync)

### `[R4-03]` กล่องซูม กทม. (BMR Inset) บัง 5 จังหวัดอีสานตอนบน (27 เขต) มิดจนกดไม่ได้ทั้ง 10 เลเยอร์
- **ตำแหน่งโค้ด:** `src/ui.js:688-692` (`buildThailandSvg`)
- **ผู้ตรวจพบ:** `UIC-01`
- **รายละเอียด:** กล่องทึบ `<rect x="268" y="10" width="160" height="156" fill="#14100a" />` ถูกวาดทับด้านบนขวาหลัง `${nodes}` ส่งผลให้ **บึงกาฬ (`BKN`), หนองคาย (`NKI`), อุดรธานี (`UDN`), นครพนม (`NPM`), สกลนคร (`SNK`)** ถูกทับมิด 100% (รวม 27 เขตเลือกตั้ง) และวงกลมกดของ `NBP`/`MDH` ถูกตัดแหว่ง
- **แนวทางแก้ไข:** ย้ายกล่อง BMR Inset + `bmrCoords` ลงไปพื้นที่ทะเลว่างด้านล่างขวา (`x="268" y="420"`, บวก `y` ทุกจุดอีก `+410`) ซึ่งไม่มีจังหวัดหรือเส้นขอบทับเลย

---

### `[R4-04]` มือถือ `360px` ล้นจอแนวนอน 5 แท็บ (สูงสุด `448px` / `+88px`) + คลาส CSS `.kpi-grid`/`.inp` ไม่มีอยู่จริง + `@media` `.bar-row` ถูกเขียนทับ
- **ตำแหน่งโค้ด:** `tools/build.js:54-57, 62, 69, 81, 95`, `src/ui.js:884, 893, 1185`
- **ผู้ตรวจพบ:** `MOB-02`, `MOB-04`, `MOB-05`, `QA-03`, `QA-06`
- **รายละเอียด:**
  1. `.grid-2` / `.grid-map` ใช้ `1fr` (ค่าเริ่มต้น `minmax(auto, 1fr)`) และ `.card` ไม่มี `min-width: 0` ทำให้ตารางกว้างดัน `.card` ขยายเกิน 360px แทนที่จะให้ `.table-wrap` เลื่อนในตัว — ล้นจริง 5 แท็บ: Factions (`448px`), Constitution (`442px`), Elections (`389px`), Economy (`371–388px`), Clusters (`364px`)
  2. `@media (max-width: 600px)` บรรทัด `69` ถูก `.bar-row` บรรทัด `95` เขียนทับ (อยู่ด้านล่างกว่า) แถมคอลัมน์ 3 กว้างคงที่ `44px` ทำข้อความราคาพืชผลใน `cropList` (`1185`) หัก 3 บรรทัด
  3. หน้าแก้ไขรัฐธรรมนูญ (`884`, `893`) ใช้คลาส `.inp` และ `.kpi-grid` ที่ไม่มีใน CSS ทำให้ `<select>` เป็นสีขาวตัดกับธีมมืดและดันการ์ดล้นจอ `442px`
- **แนวทางแก้ไข:** เพิ่ม `min-width: 0; max-width: 100%;` ให้ `.card`, เปลี่ยน Grid เป็น `minmax(0, 1fr)`, ย้าย `@media (max-width: 600px)` ไปไว้ท้ายสุดของ `<style>`, และเปลี่ยน `.inp` → `.input-sm`, `.kpi-grid` → `.kpi-row`

---

### `[R4-05]` Sticky `<header>` บนมือถือกินจอ `226px` (`28.3%–35%`) + ปุ่มสัมผัสเล็กกว่าเกณฑ์ (`16px–30px`)
- **ตำแหน่งโค้ด:** `tools/build.js:42-51, 93, 103`, `src/ui.js:655, 677, 943, 1063, 1828`
- **ผู้ตรวจพบ:** `MOB-03`, `MOB-06`, `QA-05`
- **รายละเอียด:** `<header>` ติดหนึบ (`sticky`) สูงถึง `226px` บน `360px`; ปุ่มใน Header/Nav ทั้ง 26/26 ปุ่มสูงเพียง `24–30px`; ปุ่มดาว Watchlist ในตาราง (`943`, `1063`) เล็กแค่ `23×18px`; และโหนด SVG ของ Power-Web กับแผนที่ย่อลงเหลือ `16×16px`
- **แนวทางแก้ไข:** ปลด `sticky` หรือยุบคอนโทรลรองบน `<=600px` ให้หัวบาร์สูง `<=96px`, ตั้ง `min-height: 36px` ให้ปุ่มบนมือถือ, เพิ่มขนาดปุ่มดาวอย่างน้อย `32×32px`, และใส่ hit circle ใส (`r="22"`) ให้โหนด Power-Web SVG

---

### `[R4-06]` Power-Web SVG ดึงผู้ว่าการ ธปท. ผิดฟิลด์, ตัดชื่อองค์กรอิสระกลางคำ (`คณะกรรมก` ×2), คลิกโหนดว่างพาหลง NPC และข้อความทับเส้น
- **ตำแหน่งโค้ด:** `src/ui.js:1800-1849, 231-239`, `09_:317`
- **ผู้ตรวจพบ:** `UII-03`, `THAI-02`
- **รายละเอียด:**
  1. อ่าน `w.pillars.economic.botGovId` (`undefined` เสมอ) แทนที่จะเป็น `w.pillars.bot.govId`
  2. `wd.short` ไม่มีในข้อมูล ทำให้ `.slice(0, 8)` ตัดชื่อ กกต. และ ป.ป.ช. กลายเป็น **`คณะกรรมก`** เหมือนกัน 2 โหนด และ สตง. เป็น **`สำนักงาน`**
  3. โหนดที่ `id` ว่างยังใส่ `data-npc=""` พอกดแล้วพาไป NPC ตัวแรกของลิสต์, และข้อความใต้โหนดนายกฯ (`y=175`) ทับเส้นแนวตั้งชนวงกลมองค์กรอิสระ
- **แนวทางแก้ไข:** เปลี่ยนเป็น `w.pillars.bot.govId`, เพิ่มชื่อย่อ `short` (`กกต.`, `ป.ป.ช.`, `สตง.`, `ศาล รธน.`, ฯลฯ), ใส่ `data-npc` เฉพาะเมื่อมี `n.id`, และขยับ `y` โหนดองค์กรอิสระลงเป็น `205` (ขยาย `viewBox` เป็น `440 310`)

---

### `[R4-07]` Autosave ตายถาวรในโหมด Play (`5x`/`15x`), `stepSafe` เขียนเซฟทับหลัง Crash, และกรอก Seed ตัวเลขถูกแฮชเป็นคนละโลก
- **ตำแหน่งโค้ด:** `src/ui.js:165-166, 177-179, 429-440, 461-469`
- **ผู้ตรวจพบ:** `UIC-02`, `UIC-03`, `UIC-04`
- **รายละเอียด:**
  1. `if (state.world.tick % 30 === 0)` ใน `startPlay` ไม่มีวันเป็นจริงอีกเลยถ้ากด `+1Y` (`365`) แล้วเปิด `15x` (หรือเดิน `1x` 1 วันแล้วเปิด `5x`)
  2. `stepSafe(days)` ไม่คืนค่า `false` เมื่อเกิด Error ทำให้ caller ยังเรียก `saveAutosave()` เขียนสถานะพังทับ Autosave เดิม
  3. `#inpSeed` ส่ง string `"12345"` เข้า `createWorld` โดยตรง ถูก FNV-1a แฮชเป็น `3621258145` แทนเลข `12345` ทำให้แชร์/สร้างโลกซ้ำด้วย Seed ตัวเลขไม่ได้
- **แนวทางแก้ไข:** ใช้ `state.world.tick - state.lastAutosaveTick >= 30`, ให้ `stepSafe` return `true`/`false` และตรวจก่อนเซฟ/เรนเดอร์, แปลง `/^\d+$/` เป็น `Number(rawSeed)` ก่อนเรียก `createWorld`

---

### `[R4-08]` ปุ่ม God-Sandbox ละเมิด Invariant: ยื่นซักฟอกซ้ำทับของเดิม, แก้นิสัยคนตาย, ลดดอกเบี้ยทะลุพื้น `0.75%`, และตั้ง `floodIndex` ผิดสูตร
- **ตำแหน่งโค้ด:** `src/ui.js:1971-2049` (`renderEditTab`)
- **ผู้ตรวจพบ:** `UII-07`
- **รายละเอียด:** `edM151` ไม่ตรวจว่ามีญัตติซักฟอกค้างอยู่หรือฝ่ายค้านว่าง; `edClean`/`edCorrupt`/`edMemory`/`edUnlock` แก้ข้อมูล NPC ที่ตายแล้วได้และพังถ้า `npc.mind.locks` ว่าง; `edRateCut` กดลดดอกเบี้ยลงถึง `0.50%` (ต่ำกว่าพื้น กนง. `0.75%`); และ `edFlood` ฮาร์ดโค้ด `floodIndex = 14.5` (สูตรจริงใน `08_` ของ 17 จังหวัด × 78 / 77 = `17.2`)
- **แนวทางแก้ไข:** ใส่ guard ครบทุกปุ่ม, ล็อกพื้น `edRateCut` ที่ `0.75%`, และคำนวณ `floodIndex` จากค่าเฉลี่ยจริงของ 77 จังหวัด

---

### `[R4-09]` ช่องโหว่ Prototype Pollution, Import ไฟล์เซฟไม่จำกัดขนาด, และ Crash เมื่อเซฟไม่มี `w.watchlist`
- **ตำแหน่งโค้ด:** `src/engine/09_world_gen_loop_save.js:608, 621, 739, 882, 1221-1226`, `src/ui.js:198-219, 704, 1661, 1860, 1871`
- **ผู้ตรวจพบ:** `SECUI-02`, `SECUI-03`, `UIPE-08`
- **รายละเอียด:**
  1. `JSON.parse(jsonStr)` ไม่มี reviver กรอง `__proto__`/`constructor`/`prototype` และ `TH26.REGIONS[pr.region]` ไม่ใช้ `hasOwnProperty`
  2. `inpLoadFile.onchange` ไม่จำกัด `f.size` และไม่มี `reader.onerror`; `deserializeWorld` ไม่ sanitize subtrees ใหม่ของ v0.6–v1.0 (`pmHallOfFame`, `cyberLog`, `coalitionMou`, ฯลฯ)
  3. หากเซฟไม่มี `w.watchlist` จะแครช `TypeError` ที่ `src/ui.js:704, 1661, 1860, 1871`
- **แนวทางแก้ไข:** ใส่ reviver กรอง prototype keys, ใช้ `Object.prototype.hasOwnProperty.call`, จำกัดขนาดไฟล์นำเข้า `<= 10 MB` + `reader.onerror`, และบังคับ normalize `w.watchlist` เสมอใน `deserializeWorld` + guard ใน UI

---

### `[R4-10]` ช่องโหว่ระบบทดสอบอัตโนมัติ: `npm run verify` ข้าม `lint` & `ui-smoke`, และ `ui_smoke.js` ไม่เคยกด 7 ซับแท็บ/ตัวกรอง/Undo
- **ตำแหน่งโค้ด:** `tools/check_invariants.js:29-88`, `package.json:19`, `tests/ui_smoke.js:81-121`
- **ผู้ตรวจพบ:** `SECUI-04`, Live Browser QA (`QA-Coverage`)
- **รายละเอียด:** `npm run verify` ไม่ได้รัน `npm run lint` (`no-undef`) และ `npm run ui-smoke` ส่วน `tests/ui_smoke.js` กดเฉพาะ 15 แท็บหลัก ไม่เคยกดซับแท็บทั้ง 7, ปุ่มกรอง Chronicle, หรือ `#edUndo` และไม่ตรวจ `[object Object]` — ซึ่งเป็นสาเหตุตรงที่ทำให้ `R4-01` และ `R4-02` หลุดรอดเข้า `v1.0.0`
- **แนวทางแก้ไข:** เพิ่ม `ui-smoke` และ build-sync/offline-URL/dangerous-sink checks เข้าใน `check_invariants.js` + `verify`, และขยาย `ui_smoke.js` ให้คลิกครบทั้ง 7 ซับแท็บ + ตัวกรอง + Undo (เสริมด้วยสคริปต์ตรวจ Chromium 360px)

---

### `[R4-11]` อนุมัติเมกะโปรเจกต์เขียนราคาหุ้นผู้รับเหมาผิดฟิลด์ (`corp.stockPrice` = `NaN` แทน `corp.price`)
- **ตำแหน่งโค้ด:** `src/engine/15_megaprojects_spatial_engine.js:290-291`, `src/ui.js:1066-1068`
- **ผู้ตรวจพบ:** `UIPE-02`
- **รายละเอียด:** `launchMegaproject` แก้ `corp.stockPrice * 1.045` (สร้างฟิลด์ `NaN` เพราะฟิลด์จริงคือ `corp.price`) แล้วคูณ `marketCapB * 1.045` ทำให้ตารางหุ้นโชว์ `marketCapB` เด้งขึ้นวันเดียวแล้วถูกลบทิ้งในวันถัดไปเมื่อ `06_` คำนวณใหม่จาก `c.price * c.sharesM`
- **แนวทางแก้ไข:** เปลี่ยนเป็นอัปเดต `corp.price` (พร้อม clamp) แล้วคำนวณ `changePct` และ `marketCapB` ใหม่จาก `corp.price`

---

### `[R4-12]` Enum/ID ภาษาอังกฤษหลุดเข้า UI ไทย (Chronicle `LAW`/`SECURITY`/`PROTEST`, `vendorBloc`/`RUS`, `TH_SPACEPORT_SOUTH`, รหัสจังหวัด, ราคาน้ำมันขาด `$`)
- **ตำแหน่งโค้ด:** `src/ui.js:1238, 1339, 1343, 1346, 1387-1388, 1615, 1766-1771, 1945`, `01_core_rng_bus.js:20-27`
- **ผู้ตรวจพบ:** `UII-02`, `THAI-01`, `THAI-03`, `THAI-04`
- **รายละเอียด:**
  - `catMap` ใน Chronicle ขาด 3 หมวดที่เอนจินยิงจริง (`LAW`, `SECURITY`, `PROTEST`) ทำให้ขึ้นป้ายอังกฤษดิบและกรองไม่ได้
  - แสดงรหัสดิบ `USA`/`JPN_KOR`/`RUS`, `TH_SPACEPORT_SOUTH`, `CPN`, `BKK → NMA → KKN` และ ID ดิบใน `editLog`
  - ราคาน้ำมันโลกแสดง `78/bbl` ไม่มี `$` และปุ่ม Edit Hub เขียน `+18$/bbl` (วาง `$` หลังตัวเลข)
- **แนวทางแก้ไข:** เพิ่ม `LAW`/`SECURITY`/`PROTEST` ใน `catMap`, เพิ่ม `RUS: 'รัสเซีย'` ใน `BLOC_LABELS_TH`, แปลงรหัสจังหวัด/โครงการเป็นชื่อไทยผ่าน helper `provLabel()`, และแก้เป็น `$78.0/bbl` / `+$18/bbl`

---

## 🟡 ระดับ P2 — Medium (UX, Persistence, Accessibility และความถูกต้องภาษาไทย)

### `[R4-13]` Undo Stack & `editLog` ปนเปื้อน: แถวว่าง `undefined`, เก็บ Snapshot เปล่าเมื่อกดไม่ติด, และ `edUndo` ไม่หยุด Play/ไม่ล้าง `selectedNpcId` ค้าง (~10–12 MB RAM)
- **ตำแหน่งโค้ด:** `src/ui.js:298, 321, 352, 361, 370, 379, 415, 1911-1917, 1964-1970, 2008` (`UIC-05`, `UIPE-09`, `UII-08`)
- **แนวทางแก้ไข:** ส่งป้ายชื่อไทยทุกจุด, บันทึก `undoStack`/`editLog` เฉพาะเมื่อคำสั่งเอนจินคืนค่าสำเร็จ, สั่ง `stopPlay()` + ตรวจ `selectedNpcId` หลัง Undo, และลดขนาด stack เหลือ 5 snapshots

### `[R4-14]` ซับแท็บแย่ง Scroll กัน, โหมด Play รีเซ็ต Dropdown `#selAmendPattern`, `setInterval` เสี่ยงซ้อนทับ และ `autoPauseHeadline` เลยวันข่าวสูงสุด 14 วัน
- **ตำแหน่งโค้ด:** `src/ui.js:429-435, 457-470, 511-547, 587-595, 884-885` (`UIC-06`, `UIPE-07`, `MOB-10`)
- **แนวทางแก้ไข:** แยกคีย์ `scrollMemory` เป็น `${tab}:${subTab}` และใช้ `window.scrollY`, เก็บค่า `state.selectedAmendPatternId`, เปลี่ยน `setInterval` เป็น self-scheduling `setTimeout`, แคช `constituencies` ตามจังหวัดใน `buildThailandSvg`, และเดินทีละ 1 วันเมื่อเปิด `autoPauseHeadline`

### `[R4-15]` ข้อมูลและป้ายสถานะไม่ตรงเอนจินในแท็บการเมือง, พันธบัตร, NPCs และ Watchlist
- **ตำแหน่งโค้ด:** `src/ui.js:782, 816, 1109-1126, 1146, 1630-1697, 1858-1906` (`UIPE-03`, `UIPE-04`, `UIPE-05`, `UIPE-06`, `UII-05`, `UII-06`)
- **รายละเอียด:** แผนที่ยังติดป้ายผู้ว่าฯ เลือกตั้งเป็น ขรก.ซี 10; กฎหมายหลังยุบ สว. โชว์ `X/0`; Sovereign sub-tab โชว์ `"undefined"` บนเซฟเก่าเพราะเรียก `getEffects(w)` ทีหลัง; นโยบายกลาง `0.000%` ขึ้นสีเขียว `"ช่วยลดหนี้"`; ลิสต์ NPC ตัดแค่ `70/627` คน (ขาดตัวกรอง `LOCAL_EXEC` และ `CLAN_HEAD` คืน 0 คนในวันแรก); Watchlist ไม่ล้าง stale IDs และติดป้ายพรรคถูกยุบเป็น `"ฝ่ายค้าน"`

### `[R4-16]` `localStorage` เต็มเงียบ (~3.05 MB UTF-16 @ 5Y), การดาวน์โหลดเซฟเปราะบาง และยังไม่มี Offline CSP
- **ตำแหน่งโค้ด:** `src/ui.js:136-158, 188-196, 676`, `tools/build.js:13-30` (`UIC-07`, `SECUI-05`, `SECUI-06`)
- **แนวทางแก้ไข:** เตือนผู้ใช้ครั้งเดียวเมื่อเกิด `QuotaExceededError`, ล้างคีย์เสียใน `init()`, แนบ `<a>` เข้า DOM + เพิ่มเวลา `revokeObjectURL` เป็น 15 วินาที, ใส่ `<meta http-equiv="Content-Security-Policy">` แบบ offline-only และ escape `<!--` ใน `escapeInlineScript`

### `[R4-17]` ตัวอักษร SVG เล็กมาก (`6.2–6.9px`) + คอนทราสต์ต่ำกว่า WCAG AA (`1.90:1`), ขาดสไตล์ `:disabled`, และ `.nav-bar` (`1818px`) ไม่มีสัญญาณให้เลื่อนขวา
- **ตำแหน่งโค้ด:** `tools/build.js:47-50, 65-67`, `src/ui.js:678, 690, 1345, 1829` (`MOB-07`, `MOB-08`, `MOB-09`, `MOB-10`)
- **แนวทางแก้ไข:** ใส่ `paint-order="stroke"` / สีขาวบนวงกลมสีเข้มใน BMR SVG, เพิ่มขนาดฟอนต์ SVG เป็น `10.5–11.5`, เพิ่ม CSS `:disabled { opacity: 0.45; cursor: not-allowed; }`, ใส่ `flex-shrink: 0` ให้ปุ่มซื้ออาวุธ, และใส่ fade-mask ด้านขวาของ `.nav-bar` บนมือถือ

### `[R4-18]` ความถูกต้องของคำศัพท์ราชการไทย, ปี พ.ศ./ค.ศ. และหน่วยเงิน
- **ตำแหน่งโค้ด:** `tools/build.js:120, 131`, `src/ui.js:77, 175, 498, 771, 789, 1066, 1080, 1433, 1585-1586`, `09_:309`, `13_:153` (`THAI-05`–`THAI-09`)
- **รายละเอียด:** ผสม `ปี 2026` กับ `พ.ศ. 2569`; หน่วย `พันล.`/`พันล้าน` และราคาหุ้น/ประชากรขาดหน่วย `บ.`/`คน`; คำนำหน้า `ประธาน สำนักงาน สตง./ก.ล.ต./ปปง.` (ที่ถูกคือ ผู้ว่าการ สตง. / เลขาธิการ ก.ล.ต. / เลขาธิการ ปปง.); ใช้ตัวย่อเก่า `ผบ.สส.` แทน `ผบ.ทสส.`; และแสดง `จ.กรุงเทพมหานคร` แทน `กรุงเทพมหานคร`

---

## 🟢 ระดับ P3 — Low (Polish & Dev Tooling)

### `[R4-19]` ความเรียบร้อยการเรนเดอร์และ Edge-Case ย่อย
- Sparkline 4 กล่องบน Day 0 ว่างเปล่าไร้เส้น (`551-566`, `QA-07`) และไม่กรอง `NaN`/จัดกึ่งกลางเส้นแบน (`UIC-08`)
- แถบหุ้นเด่น (`1093-1096`) ไม่เรียงตาม Market Cap และแสดง `+-0.0%`; `.slice()` ตัดตารางเงียบๆ ที่ `714, 1007, 1128` (`UIPE-10`)
- `c.verdictTh.includes` ไม่ guard null (`1580`), `cLogs` ไม่มี scroll box (`1396`), คลาส/ตัวแปรตาย `.sparkline`, `state.mapZoom`, `bmrSet` (`MOB-11`, `UIC-09`, `UII-09`)

### `[R4-20]` Dev Tooling และความสม่ำเสมอของภาษา UI
- `tools/dev_server.js` ไม่ตรวจ mtime ของ `package.json`, รับทุก HTTP Method และโชว์ raw `err.message` (`SECUI-07`); `build.js`/`check_invariants.js` ใช้ `.sort()` แทน numeric sort (`SECUI-08`)
- สลับใช้ `สส.`/`ส.ส.`, `สว.`/`ส.ว.`, `ผู้ว่าฯ`/`ผู้ว่าการ ธปท.` (`THAI-10`) และปุ่ม Chrome ภาษาอังกฤษ (`+30D`, `+1Y`, `Save`, `Load`, `Watchlist`, `Edit Hub`, `Undo`, `CEO:`) (`THAI-11`)

---

## ยอดรวมการตรวจสอบครบทั้ง 4 รอบ (100% Full Codebase Audit Summary)

| รอบ (Round) | ขอบเขตที่ตรวจสอบ | 🔴 P0 | 🟠 P1 | 🟡 P2 | 🟢 P3 | รวม (New) |
| :--- | :--- | :---: | :---: | :---: | :---: | :---: |
| **Round 1** | Core, Save/Load, Human Core, Parliament, Elections, Constitution, Factions (`01–05, 09, 12, 16, 17`) | 2 | 10 | 7 | 2 | **21** |
| **Round 2** | Macro Economy, Sovereign Bonds, 8 Regimes, Megaprojects, Clusters, External (`06, 08, 11, 15, 18`) | 2 | 10 | 7 | 1 | **20** |
| **Round 3** | Deep State, Judiciary, Watchdogs, Bureaucracy, Welfare, Defense, Space/Cyber (`07, 10, 13, 14, 19, 20`) | 2 | 10 | 6 | 2 | **20** |
| **Round 4** | Observer UI (`src/ui.js`), Build/Security, Mobile 360px, Thai Localization, Live Chromium QA | 2 | 10 | 6 | 2 | **20** |
| **รวมทั้งหมด** | **ทั้งโปรเจกต์ 100% (`20 Engine Modules + UI + Build + Tests`)** | **8** | **40** | **26** | **7** | **81** |

---

## แผนการซ่อมบำรุงรวม (Unified Master Fix Roadmap — v1.0.1 → v1.1.0)

จัดกลุ่มข้อบกพร่องทั้ง **81 รายการ** ออกเป็น **5 Wave** เรียงตามความเร่งด่วนและความเสี่ยงการเกิด Regression น้อยที่สุด เพื่อให้พร้อมส่งต่อเข้าสู่กระบวนการ `deep-game-update` ทีละ Wave พร้อมทดสอบ Regression ทุกครั้ง:

### 🚨 Wave 1 — Emergency Hotfix & Core Stability (All 8 P0s + Crash/Security P1s)
**เป้าหมาย:** แก้เกมเปิดหน้าแรกพัง, ระบบตายถาวร, Save/Load Crash และช่องโหว่ Prototype Pollution ทั้งหมด
- **UI & Boot Blockers:** `R4-01` (`econSubBar` boot crash + Sovereign sub-tab), `R4-02` (14 dead Chronicle filters), `R4-07` (`stepSafe` guard, Play autosave, numeric seed), `R4-10` (เปิด `lint` + `ui-smoke` เต็มรูปแบบใน `verify`)
- **Engine P0 Dead Loops & Crashes:** `R1-01` & `R1-02` (Round 1 P0s), `R2-01` & `R2-02` (หนี้อาวุธ `0.0%` + เพดานหนี้/macro P0s), `R3-01` (`pushAuditTrailCapped` 35-case clog), `R3-02` (Frontier skirmish/Emergency decree unreachable)
- **Save/Load & Security Hardening:** `R3-03` (4 `TypeError` sub-object crashes + `lastMpcMonth`), `R4-09` (Prototype Pollution reviver, `f.size` limit, `watchlist` backfill), `R4-16` (Offline CSP + `QuotaExceededError` notice)

### 🏛️ Wave 2 — Politics, Human Core & Institutional Integrity (Round 1 & Round 3 P1s)
**เป้าหมาย:** ปิดรูรั่วระบบการเมือง, หอเกียรติยศนายกฯ, ระบบราชการ, องค์กรอิสระ และ KPI ที่ค้างเพดาน
- **Politics & Lifecycle:** Round 1 P1s (รวม `R1-06`, `R1-12`, `R1-17`, `R1-19` กทม./อบจ. สลับพรรคบนตัวคนเดิม 428 ครั้ง), `R3-09` (`pmHallOfFame` นับวันซ้ำ/ตกหล่นตอนศาลตัดสิทธิ์/ฉายาอวกาศ 75.9%)
- **Institutions, Bureaucracy & Watchdogs:** `R3-04` (watchdog `.trust` 6/7 แห่ง), `R3-05` (`mofTension`/`independenceScore`/`judicialTrust` decay), `R3-06` (เชื่อม DSI/อัยการ/อาวุธมีพิรุธเข้า `07_`), `R3-07` (`inspectorPool` ค้างผู้ว่าฯ 117 slot-months), `R3-08` (`psMoi` เกินวาระ + ซ่อมสล็อตคนตาย/ID ผีอัตโนมัติ)

### 📈 Wave 3 — Macro Economy, Sovereign, Megaprojects, Defense & Space/Cyber Loop Wiring (Round 2 & Round 3 P1s)
**เป้าหมาย:** เชื่อมตัวเลขลอยให้ส่งผลจริงต่อเศรษฐกิจ, หยุดการปั๊ม/ซื้อซ้ำ และแก้ Sign Inversion
- **Macro & Clusters:** Round 2 P1s (รวม `botMandate`, `agingRelief`, `world.society.unrest`, sovereign/climate/cluster loops), `R4-11` (`corp.stockPrice` → `corp.price`)
- **Defense, Space & Cyber:** `R3-10` (ต้นทุนและรายได้ท่าอวกาศยาน `24.5B/ปี` เข้า GDP/หนี้/GPP ชุมพร), `R3-11` (`cyberShield` decay + `CYBER_INCIDENTS.smeHit`), `R3-12` (กันซื้ออาวุธซ้ำ 37% + โชว์ครบ 12 รุ่น)
- **God-Sandbox Invariants:** `R4-08` (`edM151`, dead-NPC guard, `0.75%` rate floor, `floodIndex` sync)

### 📱 Wave 4 — Mobile 360px, Map/Power-Web SVG & Observer UX Overhaul (Round 4 P1s + P2s)
**เป้าหมาย:** ทำให้หน้าจอ `360px` ล้น `0px` ทุกแท็บ, แผนที่กดครบ 77 จังหวัด, Power-Web ถูกต้องคมชัด และแก้ State Desync ใน UI
- **Map & Power-Web SVG:** `R4-03` (ย้าย BMR Inset พ้น 5 จังหวัดอีสาน), `R4-06` (แก้ `w.pillars.bot.govId`, ชื่อย่อองค์กรอิสระ, โหนดว่าง, จัดระยะทับเส้น)
- **Mobile 360px & CSS:** `R4-04` (`min-width: 0` แก้ล้น 5 แท็บ, `@media` cascade, `.kpi-row`/`.input-sm`), `R4-05` (ย่อ Sticky header `226px → <=96px`, ปุ่มสัมผัส `>=36px`), `R4-17` (WCAG contrast, `:disabled`, `.nav-bar` scroll hint)
- **UX & State Sync:** `R4-13` (Undo/EditLog สะอาด), `R4-14` (แยก Scroll ซับแท็บ, `#selAmendPattern`, `setTimeout` loop, `autoPauseHeadline`), `R4-15` (ป้ายผู้ว่าฯ เลือกตั้ง, สภาเดี่ยว, Sovereign init-order, NPC pagination/filters, Watchlist cleanup)

### 🇹🇭 Wave 5 — Realism Balancing, Thai Localization & Final Polish (All Remaining P2s & P3s)
**เป้าหมาย:** ขัดเกลาความสมจริงระยะยาว, ภาษาไทยราชการสมบูรณ์ 100%, และปิดงาน P3 ทั้งหมด
- **Simulation Realism (P2s):** `R3-13` (ก.คลัง vs ธปท. ที่พื้น `0.75%`), `R3-14` (ศาล/กกต./ยุบพรรค), `R3-15` (`fakeNewsHeat`, เจ้าสัว/เยาวชน, `CRACKDOWN`), `R3-16` (`10_` vs `19_`, เพศ-ชื่อ 20.7%), `R3-17` (เกรด สปสช./สปส., `NETWORK_POOLS`, `oppLeaderId`), `R3-18` (สปสช. Sign Inversion `<36%`, กกร./กสม., สปส. `1.60T`) + Round 1–2 P2s
- **Thai Localization & Polish:** `R4-12` (Enum `LAW`/`SECURITY`/`PROTEST`, `vendorBloc`, รหัสจังหวัด, `$` น้ำมัน), `R4-18` (`พ.ศ. 2569`, หน่วยเงิน, `ผู้ว่าการ สตง./เลขาธิการ ก.ล.ต./ปปง.`, `ผบ.ทสส.`, `กรุงเทพมหานคร`), `R4-19` & `R4-20` + Round 1–3 P3s
- **Final Release Gate:** รัน `npm run verify` (`lint` + `invariants` + `tests` + `ui-smoke` ครบ 22 แท็บ/ซับแท็บ) + `npm run long-run` (5 Seeds × 25Y) + Headless Chromium `360px`/`1280px` 0-overflow / 0-error check แล้วแพ็ก Release ZIP ใหม่
