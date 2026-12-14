# เอกสารส่งต่องานพัฒนา (Gemini Handoff Guide) — THAILAND 2026

> เอกสารฉบับนี้ออกแบบมาเพื่อส่งต่อบริบทงานพัฒนาเกม **THAILAND 2026 (Living Nation Sandbox)** จาก Antigravity มายัง **Gemini** (หรือเอเจนต์/ผู้พัฒนาคนถัดไป) หลังดาวน์โหลด ZIP สาขา `main` เพื่อให้เริ่มลงมือพัฒนาต่อใน Milestone ถัดไปได้ทันทีโดยไม่หลุดกฎเหล็กหรือกับดักในเอนจิน

---

## 1. สถานะปัจจุบันของโปรเจกต์ (Current Baseline Snapshot)

- **เวอร์ชันปัจจุบัน:** `THAILAND 2026 v0.5.0` (ไม่มีการแก้ไขซอร์สโค้ดเกมตั้งแต่แตก ZIP release v0.5.0)
- **สถานะการทดสอบล่าสุด:** `npm run verify:full` ผ่าน **167/167 PASS, 0 FAIL, ESLint 0 errors** และ `tools/dev_server.js` ตอบ HTTP 200
- **โครงสร้างซอร์สโค้ด:**
  - `src/engine/01_core_rng_bus.js` ถึง `src/engine/14_regulators_welfare_lobby.js` (14 โมดูลเอนจิน)
  - `src/ui.js` (15-Tab UI)
  - `index.html` (`514.9 KB` standalone single-file portable build คอมไพล์ผ่าน `tools/build.js`)
  - เครื่องมือตรวจและเซิร์ฟเวอร์: `tools/build.js`, `tools/check_invariants.js`, `tools/dev_server.js`, `eslint.config.mjs`, `package.json`
  - ชุดทดสอบ 8 ไฟล์: `tests/run_tests.js`, `tests/long_run.js`, `tests/v030_deep.js`, `tests/v040_pillars.js`, `tests/v050_wave1.js`, `tests/v050_wave2.js`, `tests/v050_wave3.js`, `tests/ui_smoke.js`
- **คำสั่งใน `package.json`:**
  - **Zero-dependency (ไม่ต้องรัน `npm install`):** `npm run build`, `npm run check`, `npm run invariants`, `npm test`, `npm run long-run`, `npm run v030`, `npm run v040`, `npm run v050:w1`, `npm run v050:w2`, `npm run v050:w3`, `npm run verify`, `npm run serve`
  - **ต้องรัน `npm install` ก่อน (`devDependencies`: `jsdom`, `eslint`, `globals`):** `npm run ui-smoke`, `npm run lint`, `npm run verify:full`

---

## 2. ลำดับการอ่านเอกสารบังคับก่อนเริ่มงาน (Mandatory Reading Order)

ก่อนแก้ไขโค้ดใด ๆ ให้เปิดอ่านเอกสารตามลำดับนี้:

1. `AGENTS.md` — รัฐธรรมนูญและกฎเหล็กทางวิศวกรรม (Hard Locks) ที่ห้ามฝ่าฝืน
2. `CHECKPOINT.md` — สแนปช็อตสถาปัตยกรรมและสถานะล่าสุดของ v0.5.0
3. `ideas/THAILAND_2026_v0.5.0_Second_Pass_Master_Audit_and_Blueprint_CrossCheck.md` — รายงานตรวจซ้ำรอบสอง (Second-Pass Audit) ของ v0.5.0 เทียบกับเอกสาร Audit 6 ฉบับ + Blueprint 13 ฉบับใน `ideas/`
4. `ideas/THAILAND_2026_Master_Development_Plan_v0.5.1_to_v1.0.0.md` — แผนแม่บทพัฒนาเกมระยะยาว 7 Milestones (`v0.5.1` ถึง `v1.0.0`) พร้อม Track งาน, ข้อจำกัด, และ Acceptance Gate

---

## 3. สรุปกฎเหล็ก 7 ข้อ และกับดักสำคัญที่ห้ามพลาด (Hard Locks & Top Traps Quick-Reference)

### กฎเหล็กทั้ง 7 ข้อ (จาก `AGENTS.md` และแผนแม่บท)
1. **Zero `Math.random()`:** ห้ามใช้ `Math.random()` ใน `src/*` และ `index.html` โดยเด็ดขาด ต้องใช้ `SeededRNG` เท่านั้น เพื่อรับประกัน 100% Determinism
2. **Zero `NaN` / `Infinity`:** ค่าตัวเลขเศรษฐกิจ หุ้น ประชากร และจิตใจ NPC ทุกตัวต้องผ่าน guard และผ่าน Soak Test 10 ปี (3,650 วัน) โดยไม่เกิด Exception หรือ `NaN`
3. **100% Bit-Exact Save/Load:** การเซฟและโหลดต้องได้ JSON ตรงกันทุกบิต (`exactJson: json === json2`) และรันต่อ `+1,000d` ได้ผลตรงกับต้นฉบับ
4. **โครงสร้างประเทศไทยสมมาตรและแม่นยำ:** ครบ `77 จังหวัด`, `400 เขตเลือกตั้ง สส.เขต` (+ บัญชีรายชื่อ `100` = `500 สส.`), `200 สว.`, `20 กระทรวง`, `22 บริษัท SET`, `8 กลุ่มประชาชน`, และ `6 ขั้วโลก` (`USA`, `CHN`, `JPN_KOR`, `EU`, `ME`, `ASEAN`)
5. **100% Human Core & Organic Emergence:** ห้ามใช้ flat RNG ล็อกผลหรือใส่บัฟลับ ทุกเหตุการณ์ต้องเกิดจากแรงขับและเหตุปัจจัยจริงในเอนจิน
6. **Thai-First UI & Mobile Ready (`360px+`):** ข้อความที่ผู้เล่นเห็นต้องเป็นภาษาไทยธรรมชาติ **0 raw enum IDs** และ **0 unguarded `style="width:..."`** บนจอมือถือ
7. **Strict Fictional Identity (สมมติชื่อจริงทั้งหมดใน `ideas/*`):** ห้ามใช้ชื่อองค์กร/อาวุธ/โครงการจริง ให้แปลงเป็นชื่อสมมติไทยตามนี้:
   - `Chaiseri` -> `ชัยสิทธิ์ดีเฟนส์ (Chaisit Defense)`
   - `Marsun` -> `อู่ต่อเรือมหรรณพ (Mahanop Shipyard)`
   - `ร.ล. ภูมิพลอดุลยเดช` -> `เรือหลวงสุวรรณภูมิ / เรือธงฟริเกตสยาม`
   - `THEOS-2/3` -> `ดาวเทียมสุวรรณภูมิ (SVB-2/3)`
   - `GISTDA` -> `สำนักงานเทคโนโลยีอวกาศแห่งชาติ (สทอ.)`
   - `EGAT` -> `SOE_GRID`
   - `AOT` -> `SOE_AERO`
   - `DTI` -> `สถาบันวิจัยยุทธศาสตร์และอาวุธแห่งชาติ (สวอ.)`

### กับดักสำคัญในเอนจิน (Critical Traps Cheat-Sheet)
- **Trap #1 — ค่าเพดานเศรษฐกิจ/SET และ Test:** ให้รวมศูนย์ค่าเพดานไว้ใน `TH26.LIMITS` (`SET 650..5200`, `DEBT 40..95`, `FAIR_PRICE_MAX 550`, `TARGET_PRICE_MAX 750`) และ**ต้องอัปเดต `tests/long_run.js:104` (`3199 -> 5199`) พร้อมกัน** ไม่งั้น test จะพัง
- **Trap #2 — `TH26.safeId(null)` และ `sPct`:**
  - **ห้ามส่ง `null` เข้า `TH26.safeId(null)`** เพราะจะคืนค่า `""` แทน `null` และทำให้ `exactJson: json === json2` ใน `tests/v050_wave1.js:100` พัง
  - **ห้ามใช้ `sPct` (`0..100`) กับฟิลด์ที่มีค่าติดลบได้ (signed fields)** เช่น `ideology6`, `affect.mood`, `relations.respect`
- **Trap #3 — ลำดับไฟล์และข้อมูลจังหวัดห้ามแตะผิดจุด:**
  - **ห้ามสลับโมดูล `11` มาก่อน `08`** เพราะ `08:87,89` มีการเขียนทับ `pr.pm25 = ...`
  - **ห้ามเปลี่ยน `region: 'NORTH'`** บน 17 จังหวัดภาคเหนือ (ถูกตรวจสอบโดย `tests/long_run.js:35`)
- **Trap #4 — การย้ายรอบ `tick % 30` เป็นปฏิทินจริง (วางแผนสำหรับ v0.5.2):** เมื่อเปลี่ยน `tick % 30` เป็นเดือนปฏิทินจริง ต้องย้าย `pruneInactiveNpcs` (`% 360`), `runCoalitionDinnerTalks` (`% 90`), `stepEconomyMonthly` (`06:164`), และ BOT MPC (`>= 60`) ให้สอดคล้องกัน รวมถึงอัปเดต `tests/long_run.js:48` ด้วย
- **Trap #5 — การยุบพรรคเล็กและผลตรวจ `NaN` ปลอม:**
  - ใน `v0.5.1` ต้องแก้ `05:374` (micro-party dissolution) ให้มั่นใจว่า **`totalSeats === 500` ตลอดเวลา** (`NEW-01`)
  - ใน `tests/long_run.js:119` ต้องแก้ `JSON.stringify(NaN)` false-pass (`NEW-06`) ด้วย `hasNonFinite(w)` ก่อน serialize เพราะ `JSON.stringify` แปลง `NaN` เป็น `null` ทำให้ตรวจไม่เจอ
- **Trap #6 — สัญญาข้อมูลสำหรับฟีเจอร์ระยะยาว (`v0.6.0–v1.0.0`):**
  - ใช้ `ideology6.econ` / `ideology6.social` (ห้ามใช้ `market` / `liberty` เพราะจะได้ `NaN`)
  - ใช้ `TH26.getBlocRelation(w, id)` เพราะ `external.blocs` เก็บเป็น **Array** ไม่ใช่ Object map
  - คงโครงสร้าง 6 ขั้วโลกหลักไว้ และเก็บผู้ขายอาวุธไม่ฝักใฝ่ฝ่ายใดไว้ที่ `world.defense.nonAlignedVendors.RUS`
  - อ่านหัวหน้าศาลรัฐธรรมนูญแบบ dynamic (ห้าม hardcode `NPC_WD_CC`)
  - คงระดับบนสุดไว้ที่ **15 Top-Level Tabs** และซ้อน UI ใหม่ทั้งหมดเป็น **Sub-tabs**

---

## 4. งานถัดไปที่ต้องทำทันที: Milestone 1 — `v0.5.1` (Bug Sweep, Test Integrity & UX Hardening)

เป้าหมายของ **M1 (`v0.5.1`)** คือเก็บกวาดบั๊ก P0/P1 ปิดจุดบอด `deserializeWorld()` ยกระดับความซื่อสัตย์ของชุดทดสอบ และปรับปรุง UX โดยยังไม่เพิ่มระบบใหญ่ใหม่ แบ่งเป็น 4 Tracks:

- **Track 1A — Engine P0/P1 Fixes** (โมดูล `01, 03, 04, 05, 06, 07, 08, 09, 10, 13, 14`):
  - จัดทำ `TH26.LIMITS`, แก้บั๊ก `NEW-01..05`, `NEW-08..13`, `BUG-01..07`, `UI-01` (ดูรายละเอียดจุดแก้และหมายเลขบรรทัดในรายงาน Second-Pass Audit และ Master Dev Plan)
- **Track 1B — `deserializeWorld()` Full Hardening:**
  - แก้ `BUG-08` และ `NEW-07` ให้ตรวจสอบ/ซ่อมแซมโครงสร้างเซฟครบทุกฟิลด์ โดยคำนึงถึง **Trap #2 (`exactJson`)** อย่างเคร่งครัด
- **Track 1C — UI & Build Tooling Hardening:**
  - รักษาตำแหน่ง Scrollbar Across `.table-wrap` และคอนเทนเนอร์ `overflow-y:auto` 6 จุดใน `src/ui.js` (พร้อม reset เมื่อสลับแท็บ)
  - ผูก `saveAutosave()` กับปุ่ม Edit Hub 21 ปุ่ม + ปุ่ม Watchlist 2 ปุ่ม
  - เรียก `URL.revokeObjectURL` หลังดาวน์โหลด, แปล raw English enums ให้เป็นภาษาไทย, แก้ `#edMemory`
  - อัปเดต `tools/build.js` ให้อ่านเวอร์ชันแบบ dynamic และเพิ่มการตรวจ `</script` ในเอาต์พุต
- **Track 1D — Anti-False-Pass Test Upgrade:**
  - ปรับปรุงชุดทดสอบใน `tests/*.js` และ `tools/check_invariants.js` เพื่อกำจัด false-pass (เช่น `NEW-06` `hasNonFinite(w)` และตรวจ `totalSeats === 500`)
  - สร้างชุดทดสอบใหม่ `tests/v051_hardening.js`
- **Acceptance Gate ของ `v0.5.1`:**
  1. รัน `npm run verify:full` (หรือ `npm run build && npm run check && npm run verify && npm run long-run` หากสภาพแวดล้อมไม่มีเน็ต/`node_modules`) ให้ผ่านทั้งหมด 0 FAIL / 0 ESLint errors
  2. อัปเดต `CHECKPOINT.md` เป็นสถานะ `v0.5.1`
  3. สร้างรายงานแพตช์ `PATCH_REPORTS/v0.5.1_PATCH_REPORT.md`

---

## 5. Prompt สำหรับ Copy-Paste ไปวางให้ Gemini เริ่มงานทันที

คัดลอกข้อความในกล่องด้านล่างทั้งหมดไปวางในแชท Gemini หลังจากอัปโหลด ZIP สาขา `main` แล้ว:

```markdown
คุณคือวิศวกรผู้พัฒนาหลักของโปรเจกต์ **THAILAND 2026 (Living Nation Sandbox)** ที่ต่อยอดจาก Baseline `v0.5.0` ในไฟล์ ZIP สาขา `main` นี้

### ขั้นตอนแรก (ห้ามข้าม)
ก่อนแก้โค้ดหรือเสนอแก้ไขใด ๆ ให้อ่านเอกสาร 4 ไฟล์นี้ให้ครบก่อน:
1. `AGENTS.md` (กฎเหล็กทางวิศวกรรมและ Identity)
2. `CHECKPOINT.md` (สถานะปัจจุบัน v0.5.0)
3. `ideas/THAILAND_2026_v0.5.0_Second_Pass_Master_Audit_and_Blueprint_CrossCheck.md` (รายการบั๊กและกับดักทั้งหมด)
4. `ideas/THAILAND_2026_Master_Development_Plan_v0.5.1_to_v1.0.0.md` (แผนแม่บท 7 Milestones)
5. `HANDOFF_GEMINI.md` (สรุปคำสั่ง, Hard Locks และ Trap Cheat-Sheet)

### กฎเหล็กที่ต้องยึดถือตลอดการทำงาน
- **Zero `Math.random()`** ใน `src/*` และ `index.html` (ใช้ `SeededRNG` เท่านั้น)
- **Zero `NaN` / `Infinity`** และ **100% Bit-Exact Save/Load** (`exactJson: json === json2` ห้ามส่ง `null` เข้า `TH26.safeId(null)`, ห้ามใช้ `sPct` กับ signed fields อย่าง `ideology6`/`affect.mood`/`relations.respect`)
- คงสัดส่วนโครงสร้างไทยเป๊ะ: **77 จังหวัด / 400 เขต / 500 สส. / 200 สว. / 20 กระทรวง / 22 SET / 8 กลุ่ม / 6 ขั้วโลก**
- **Strict Fictional Identity**: ห้ามใช้ชื่อองค์กร/อาวุธ/ดาวเทียมจริงจาก `ideas/*` ให้ใช้ชื่อสมมติที่กำหนดใน `HANDOFF_GEMINI.md`
- **Thai-First UI & Mobile `360px+`**, คง **15 Top-Level Tabs** และเพิ่มหน้าใหม่เป็น Sub-tabs
- ทุกแพตช์ต้องผ่าน Build + Tests + อัปเดต `CHECKPOINT.md` + เขียน `PATCH_REPORTS/v0.x.x_PATCH_REPORT.md`

### ภารกิจแรกที่ต้องทำตอนนี้
เริ่มดำเนินการ **Milestone 1: `v0.5.1` (Bug Sweep, Test Integrity & UX Hardening)** ตาม Track **1A, 1B, 1C, 1D** ที่ระบุไว้ใน `ideas/THAILAND_2026_Master_Development_Plan_v0.5.1_to_v1.0.0.md`:
1. วางแผนการแก้ไฟล์อย่างเป็นระบบ (Track 1A Engine P0/P1, Track 1B `deserializeWorld()`, Track 1C UI Scroll/Autosave/Enum/Build, Track 1D Anti-False-Pass Tests + `tests/v051_hardening.js`) พร้อมระวัง Trap #1 (`TH26.LIMITS` + `tests/long_run.js:104`) และ Trap #5 (`NEW-01`, `NEW-06`)
2. ลงมือแก้ไขทีละ Track แล้วรันคำสั่งตรวจสอบ (`npm run verify:full` หากมี `node_modules` หรือ `npm run build && npm run check && npm run verify && npm run long-run` หากเป็นโหมด zero-dependency)
3. อัปเดต `CHECKPOINT.md` และสร้าง `PATCH_REPORTS/v0.5.1_PATCH_REPORT.md`

เมื่ออ่านเอกสารครบทั้ง 5 ไฟล์แล้ว ให้สรุปแผนลงมือทำ Track 1A-1D สั้น ๆ และเริ่มดำเนินการ Milestone `v0.5.1` ได้เลย
```

---

## 6. แผนแม่บท 7 Milestones (`v0.5.1` -> `v1.0.0`)

| Milestone | เวอร์ชัน | ชื่อและขอบเขตหลัก | เอกสาร/ระบบเป้าหมาย |
| :--- | :--- | :--- | :--- |
| **M1** *(ถัดไป)* | `v0.5.1` | Bug Sweep, Test Integrity & UX Hardening | Engine `01,03-10,13,14`, `deserializeWorld`, Scrollbar/Autosave/`build.js`, `tests/v051_hardening.js` |
| **M2** | `v0.5.2` | Human Core v4.0, Quantitative Realism, Term-Rotation & Calendar Engine | Real Calendar (`tick % 30` migration), BOT MPC, Term-Rotation, Human Core v4.0 |
| **M3** | `v0.6.0` | Constitution & Referendum Engine | โมดูล `16` (ใช้ `ideology6.econ/social`, Dynamic CC Chief) |
| **M4** | `v0.7.0` | Factions, MOU & Coalition Promises (`1.6x`) | โมดูล `17` (การต่อรองโควตา, พันธสัญญา, วิกฤตพรรคร่วม) |
| **M5** | `v0.8.0` | Spatial Megaprojects & Infrastructure | โมดูล `15` (โครงสร้างพื้นฐานระดับจังหวัด/ภูมิภาค, `SOE_GRID`/`SOE_AERO`) |
| **M6** | `v0.9.0` | Sovereign Bond Market & 8 Policy Regimes | โมดูล `18` (ตลาดพันธบัตรรัฐ, หนี้สาธารณะ, กรอบนโยบาย 8 แบบ) |
| **M7** | `v1.0.0` | Defense/Arms, Space/Cyber & Creative Observer UX | โมดูล `19` + โมดูล `20` (ชื่อสมมติ 100%, Non-Aligned RUS vendor) + Sub-tabs UX |
