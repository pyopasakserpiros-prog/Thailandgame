# เอกสารส่งต่องานพัฒนา (Gemini Handoff Guide) — THAILAND 2026 (`v1.1.0`)

> เอกสารฉบับนี้ออกแบบมาเพื่อส่งต่อบริบทงานพัฒนาเกม **THAILAND 2026 (Living Nation Sandbox)** จาก Antigravity มายัง **แอพ Gemini** (หรือเอเจนต์/ผู้พัฒนาคนถัดไป) หลังดาวน์โหลด ZIP สาขา `main` เพื่อให้เริ่มพัฒนาต่อในเฟสถัดไป (`v1.2.0` → `v1.5.0` โมดูล `21_`–`26_`) ได้ทันทีโดยไม่ชน Hard Locks หรือทำชุดทดสอบ 465 ข้อพัง

---

## 1. สถานะปัจจุบันของโปรเจกต์ (Verified `v1.1.0` Baseline Snapshot)

- **เวอร์ชันปัจจุบัน:** **`THAILAND 2026 v1.1.0`** (ปิดครบ **81 / 81** ประเด็น Audit รอบ 1–4 ผ่าน Waves 1–5 `v1.0.1`–`v1.1.0` + ระบบโซเชียล `#เทรนด์` & ห้องข่าวหลายหมวด `TH26.MediaEngine` ใน `v1.0.4`)
- **สถานะการทดสอบล่าสุด:** `npm run verify:full` ผ่าน **`465 / 465 PASS, 0 FAIL, ESLint 0 errors`**
  - 21 ชุดทดสอบ: `invariants` (`10/10`), `test` (`25/25`, 10Y soak `3.001 ms/day`), `v030` (`18/18`), `v040` (`22/22`), `v050:w1` (`15/15`, Determinism `+1,000d` **`15/15`**, Y30 Save สูงสุด **`2.37 MB`**), `v050:w2` (`24/24`), `v050:w3` (`30/30`), `v051` (`20/20`), `v052` (`24/24`), `v060` (`18/18`), `v070` (`17/17`), `v080` (`30/30`), `v090` (`23/23`), `v100` (`22/22`), `v101` (`24/24`), `v102` (`30/30`), `v103` (`34/34`), `v104` (`25/25`), `v110` (`19/19` รวมเช็ก `dev_server.js` `GET=200 / HEAD=200 / POST=405`), `ui-smoke` (`18/18` JSDOM), `long-run` (`17/17` 12 Seeds × 20Y, `0.145 ms/day`, `avgDebt=60.1%`, `0.000%` SET clamp, `0 NaN/Infinity`)
- **โครงสร้างซอร์สโค้ด:**
  - **Engine 20 โมดูล:** `src/engine/01_core_rng_bus.js` ถึง `src/engine/20_space_satellite_cyber.js` (เรียงอัตโนมัติตามเลขนำหน้าใน `tools/build.js` และ `tools/check_invariants.js`)
  - **UI & Build:** `src/ui.js` (15 Top-Level Tabs + Sub-Tabs, Mobile `360px+`), คอมไพล์เป็น `index.html` (`1067.7 KB`) ไฟล์เดียวทำงานแบบ Offline 100% พร้อม Strict SHA-256 CSP
  - **คลังเอกสารจัดระเบียบชัดเจนแล้ว:**
    - `ideas/Thailand2026_All_Design_Specs_Master_Pack/` — **สเปกใหม่ล่าสุด (โมดูล `21_`–`26_` + Archive 7 เล่ม)**
    - `ideas/partially_implemented/` — 7 แคตตาล็อกที่ทำแกนหลักแล้ว (มีเนื้อหาเสริมต่อยอดได้)
    - `ideas/` — เหลือ `Vol4` (ทหารราบ/ตำรวจ) ที่ยังไม่ได้ทำ + พร้อมรับไอเดียใหม่
    - `archive_ideas/` — 13 เอกสารแผนแม่บท/Audit เก่าที่ปิดงานครบ 100% แล้ว
    - `AUDITS/` — รายงาน Audit v1.0.0 รอบ 1–4 (81/81 ปิดครบใน `v1.1.0`)
    - `PATCH_REPORTS/` — ประวัติแพตช์ครบตั้งแต่ `v0.1.0` ถึง `v1.1.0`
- **คำสั่งใน `package.json`:**
  - **Zero-dependency (ไม่ต้อง `npm install`):** `npm run build`, `npm run check`, `npm test`, `npm run v030`..`npm run v110`, `npm run long-run`, `npm run serve`
  - **ต้องมี `node_modules` (`jsdom`, `eslint`, `globals`):** `npm run ui-smoke`, `npm run lint`, `npm run verify`, `npm run verify:full`

---

## 2. ลำดับการอ่านเอกสารบังคับก่อนเริ่มเขียนโค้ด (Mandatory Reading Order)

1. **`AGENTS.md`** — รัฐธรรมนูญและกฎเหล็กทางวิศวกรรม (Hard Locks) ที่ห้ามฝ่าฝืน
2. **`CHECKPOINT.md`** — สถานะล่าสุดของ `v1.1.0` และระบบทั้งหมดที่มีอยู่แล้ว
3. **`RISKS_AND_RECONCILIATION_v1.2_to_v1.5.md`** — **สำคัญมาก!** รายการจุดเสี่ยง จุดชนกับ `v1.1.0` และสัญญาปรับจูนครบทุกโมดูล `21_`–`26_` + กฎโฟลเดอร์ `04_`
4. **`ideas/Thailand2026_All_Design_Specs_Master_Pack/README.md`** — สารบัญสเปกใหม่ 13 ฉบับ และเปิดอ่านเฉพาะสเปกของเฟสที่กำลังจะทำ

---

## 3. สรุปจุดเสี่ยงสำคัญที่สุด 10 ข้อที่ต้องบอก Gemini ไว้ล่วงหน้า (Top 10 Critical Guardrails)

1. **อย่าสร้าง `world.mediaFeed` ซ้อน (สำคัญมากสำหรับ `24_`–`25_`):** `v1.0.4` สร้าง `TH26.MediaEngine` ไว้ใน `src/engine/07_corruption_courts_media.js` (`world.society.media.{trends,socialFeed,newsroom,sportsLog}`) พร้อม UI โซเชียลและห้องข่าวแล้ว → ให้รวมร่าง `24_`–`25_` เข้า `TH26.MediaEngine` โดยเพิ่ม `channel: 'OPEN'|'CLOSED'`, `isDisinfo`, `factChecked` และเก็บโพล 4 สำนักไว้ที่ `world.election.pollsByOutlet` (ล้างเป็น `null` หลังตั้งรัฐบาล)
2. **คลายเช็กเวอร์ชันใน `tests/v110_wave5_polish.js:37`:** บรรทัด 37 เช็ก `=== '1.1.0'` แข็งไว้ → เปลี่ยนเป็น `>= 1.1.0 && TH26.VERSION === pkg.version` ทันทีเมื่อเริ่ม `v1.2.0`
3. **ช่วงต่อรองตั้งรัฐบาล 10–30 วัน (`25_`) ต้องคง `world.election.active = true`:** แยก `el.phase = 'CAMPAIGN' | 'FORMATION'` และคง `p.inGovernment` รัฐบาลรักษาการจนกว่าโหวตนายกฯ ผ่าน เพื่อไม่ให้ `oppMinDays === 0` (`v050:w2`) พัง
4. **คง `500` สส. (`400+100`), `200` สว., `20` กระทรวง, `22` SET, `6` ขั้วโลก และ `15` แท็บหลัก:**
   - ใบส้ม กกต. ใช้ธง `seat.ectSuspended = true` (ห้าม null `mpId`/`partyId`)
   - ยุบพรรคต้องโอน สส.+บัญชีรายชื่อ+`paoPartyId`+`clan.partyId` ครบ `500` ที่นั่งทันที
   - โมดูล `26_` คง **สว. 200 คน** (ไม่ใช้ 250) และพักสภาด้วย `world.parliament.suspended = true` (ไม่ตั้ง `p.active = false`)
   - โมดูล `21_` คง `corporations.length === 22` (เก็บบริษัทใหม่ใน side-ledger `firms[]`) และกลุ่มเกิดใหม่เกิดเฉพาะหลัง Day 0
5. **Zero `Math.random()` + Forked `SeededRNG` + 100% `exactJson`:**
   - ไม่มี `TH26.createRng()` ในโค้ด ให้ใช้ `new TH26.SeededRNG(((world.seed >>> 0) ^ SALT ^ Math.imul(world.tick | 0, 2654435761)) >>> 0)` และห้ามแตะ `world.rngState` หลัก
   - ห้ามส่ง `null` เข้า `TH26.safeId(null)`, ห้ามใช้ `sPct` กับค่าติดลบ, และใช้ `→` แทน `->` ในข้อความ
6. **Baseline ขั้วโลกใน `08_` & รหัสแม่ฮ่องสอน `MSN` (`21_`–`22_`):**
   - `08_` คืนค่าความสัมพันธ์เข้าฐานรายขั้ว (`USA:68, CHN:74, JPN_KOR:82, EU:66, ME:64, ASEAN:72`) ไม่ใช่ `68` หมด
   - รหัสแม่ฮ่องสอนในเกมคือ **`MSN`** (ไม่ใช่ `MHS`) — ให้อ่านจาก `TH26.Defense.FRONTIER_ZONES`
7. **เพดานลด Aging รวม `<= 0.12/เดือน` (`21_` + `23_`):** ห้ามปล่อยให้ `11_` + `21_` + `23_` ลด `agingWorkforceStrain` เกิน `+0.17/เดือน` ไม่งั้น `v050:w2` (`agingRoseSeeds === 5/5`) จะพัง
8. **เพดานไฟล์เซฟ Y30 `< 3.0 MB` (ปัจจุบัน `2.37 MB`):** ห้าม pin อดีต NPC ไว้ใน `pruneInactiveNpcs`; เก็บประวัติเป็น Snapshot String และคุม Array Caps ทุกตัว
9. **ภาษาไทย 100%, ไม่มี `ผบ.สส.`, และ Strict Fictional Identity (`AGENTS.md` §1.2):**
   - ใช้ **`ผบ.ทสส.`** เสมอ (`v110` บล็อก `!html.includes('ผบ.สส.')`)
   - ลงทะเบียนทุก `domain` ใน `DOMAIN_LABELS_TH` (`src/ui.js`) และ `redLine` ใหม่ (`NEVER_JOIN_FOREIGN_WAR`) ใน `RED_LINE_LABELS` (`03_`)
   - ใน `26_` ห้ามใช้ชื่อพรรคใกล้ของจริง (เช่น `"ประชารัฐ"`) ต้องสุ่มผ่าน `TH26.genPartyName()` เสมอ
10. **โฟลเดอร์ `04_Broad_Evolution_Universe_Design_Archive_7Docs/` คือ Archive:** ห้ามสร้างเอนจิน `world.evo` / `ch[12]` ซ้อนกับ `21_`–`26_`; ใช้เฉพาะเล่ม 5–7 เป็นคลังไอเดีย Data Pack สำหรับ `v1.6+` เท่านั้น

---

## 4. แผนพัฒนาแนะนำ (`v1.2.0` → `v1.6.0`)

| เฟส | เวอร์ชัน | โมดูลเป้าหมาย | สิ่งที่ส่งมอบ & หมายเหตุ |
| :---: | :---: | :--- | :--- |
| **Phase 1** | `v1.2.0` | `24_living_election_social.js` + `25_coalition_bargaining_drama.js` | เลือกตั้งมีชีวิต 45 วัน + โซเชียล 2 จักรวาล (รวมร่างใน `TH26.MediaEngine`) + โพล 4 สำนัก + กกต. + ดราม่าตั้งรัฐบาล 10–30 วัน + คลาย `v110:37` |
| **Phase 2A** | `v1.3.0` | `21_evolution_strata.js` (P1 + P2) | `FLOW/STOCK/RESIDUE`, Ventures, `15_` `mp.cancelled[]`, Spatial/Census 400 เขต (`MSN`), แท็บย่อย `เทียบปี 2569` |
| **Phase 2B** | `v1.4.0` | `22_great_power_pressure.js` + `23_shadow_society_and_memory.js` + `21_` P3 | Birth Deck 5 ใบ + 7 Postures (`08_` per-bloc `baseRel`), Ghost Contracts, Shadow Nodes, Traumas (aging cap `<=0.12/m`), Dual-Narrative ไทย 100% |
| **Phase 3** | `v1.5.0` | `26_civil_military_rupture_and_transition.js` | บันไดวิกฤต 5 ขั้น, 3 ผลลัพธ์, โหมดเปลี่ยนผ่าน, พรรคเฉพาะกิจ + Sunset 5 ปี (ยึด 8 Design Locks, สว. 200, `ผบ.ทสส.`, ชื่อสมมติ 100%) |
| **Phase 4** | `v1.6.0+` | Data Expansion Pack | หยิบ 7 Out-of-the-Box Shocks & Destiny Forks จากโฟลเดอร์ `04_` + คลังส่วนขยายใน `ideas/partially_implemented/` และ `Vol4` |

---

## 5. Prompt สำหรับ Copy-Paste ไปวางในแอพ Gemini หลังอัปโหลด ZIP สาขา `main`

คัดลอกข้อความในกล่องด้านล่างไปวางให้ Gemini ได้เลยครับ:

```markdown
คุณคือวิศวกรผู้พัฒนาหลักของโปรเจกต์ **THAILAND 2026 (Living Nation Sandbox)** ที่ต่อยอดจาก Baseline **`v1.1.0`** (`465/465 PASS, 0 FAIL, ESLint 0 errors`, 20 โมดูลเอนจิน `01_..20_`, `index.html` 1067.7 KB) ในไฟล์ ZIP สาขา `main` นี้

### ขั้นตอนแรก (บังคับอ่านให้ครบก่อนเสนอหรือเขียนโค้ดใด ๆ)
1. `AGENTS.md` — กฎเหล็กและหลักความเป็นกลาง/ชื่อสมมติ 100%
2. `CHECKPOINT.md` — สถานะปัจจุบันของ `v1.1.0` และระบบที่มีอยู่แล้วทั้งหมด
3. `RISKS_AND_RECONCILIATION_v1.2_to_v1.5.md` — คู่มือจุดเสี่ยงและสัญญาปรับจูนสำหรับโมดูลใหม่ `21_`–`26_` + กฎห้ามสร้าง `world.evo` ซ้อน
4. `HANDOFF_GEMINI.md` — Top 10 Guardrails และแผนพัฒนา `v1.2.0` → `v1.6.0`
5. `ideas/Thailand2026_All_Design_Specs_Master_Pack/README.md` — สารบัญสเปกใหม่ 13 ฉบับ

### กฎเหล็กและจุดเสี่ยงที่ห้ามละเมิดเด็ดขาด
- **Zero `Math.random()`** ใน `src/*` และ `index.html`; โมดูลใหม่ทุกตัวใช้ Forked `new TH26.SeededRNG(...)` เท่านั้น (ไม่มี `TH26.createRng` และห้ามกิน `world.rngState` หลัก)
- **Zero `NaN`/`Infinity`**, **100% Bit-Exact Save/Load (`exactJson`)**, และคุมขนาดไฟล์เซฟ Y30 **`< 3.0 MB`** (ปัจจุบัน `2.37 MB` — ห้าม pin อดีต NPC ใน `pruneInactiveNpcs`)
- **ห้ามสร้าง `world.mediaFeed` ซ้อน:** ระบบโซเชียล `#เทรนด์` + ห้องข่าวหลายหมวดมีอยู่แล้วใน `TH26.MediaEngine` (`src/engine/07_corruption_courts_media.js`, `world.society.media`) — โมดูล `24_`–`25_` ต้องต่อยอดบน `world.society.media` เดิม
- **ห้ามสร้าง `world.evo` จากโฟลเดอร์ `04_` ซ้อนกับ `21_`–`26_`:** โฟลเดอร์ `04_` เป็น Archive อ้างอิงเท่านั้น
- คง Hard Locks เป๊ะ: **77 จังหวัด (`MSN` ไม่ใช่ `MHS`) / 400+100 = 500 สส. / 200 สว. / 20 กระทรวง / 22 SET / 6 ขั้วโลก / 15 Top-Level `.nav-btn` Tabs / Mobile `360px+` / Strict SHA-256 CSP**
- **Thai-First UI & Strict Fictional Identity:** ลงทะเบียนทุก `domain` ใน `DOMAIN_LABELS_TH`, ทุก `redLine` ใหม่ใน `RED_LINE_LABELS`, ใช้ **`ผบ.ทสส.`** (ห้ามมีคำว่า `ผบ.สส.`), ห้ามใช้ชื่อพรรคใกล้ของจริง (ใช้ `TH26.genPartyName()` เสมอ), และทุก EventBus topic ใหม่ต้องมี listener ใน `09_`
- แก้ `tests/v110_wave5_polish.js:37` จาก `=== '1.1.0'` เป็น `>= 1.1.0` เมื่อขึ้น `v1.2.0`
- ทุกแพตช์ต้องผ่านการ Build + Verification Suite (`npm run verify:full` หรือ zero-dep scripts ครบทุกตัว + `long-run`) อัปเดต `CHECKPOINT.md` และเขียน `PATCH_REPORTS/vX.Y.Z_PATCH_REPORT.md`

### เริ่มต้นงาน
หลังอ่านเอกสาร 5 ฉบับข้างต้นครบแล้ว ให้ยืนยันความเข้าใจจุดเสี่ยงสำคัญและเริ่มวางแผนพัฒนา **Phase 1 (`v1.2.0`: `24_living_election_social.js` + `25_coalition_bargaining_drama.js`)** (หรือถามยืนยันก่อนหากจะสลับเริ่มจาก Phase 2 `21_`–`23_` Strata Trilogy)
```
