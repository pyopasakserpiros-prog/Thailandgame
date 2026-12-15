# THAILAND 2026 (`v1.1.0+`) — Unified Master Design Specification
## สรุปข้อเสนอของ Claude + แผนผสานรวมกับ Gemini (Vol.1 & Vol.2) สู่สถาปัตยกรรมเดียว
**เอกสารในชุดเดียวกัน (3 ฉบับ):**
1. `DESIGN_v1.1.0_IRREVERSIBLE_NATIONAL_EVOLUTION.md` — **Gemini Vol.1:** 7 แนวรบหลัก + แกน Institutional Momentum & Corporate R&D
2. `DESIGN_v1.2.0_EXPERT_PANEL_EVOLUTION_UNIVERSE.md` — **Gemini Vol.2:** 25 แนวรบใหม่จากทีมผู้เชี่ยวชาญ 6 สาขา + Data-Driven Registry รองรับ 32+ แนวรบพร้อมกัน
3. `DESIGN_v1.1.0_UNIFIED_MASTER_SPEC_GEMINI_X_CLAUDE.md` *(ฉบับนี้)* — **สรุปวิเคราะห์ของ Claude + ตารางเทียบจุดเด่น + Master Spec ฉบับผสานรวมพร้อมส่งลงมือสร้าง**

---

## ส่วนที่ 1: สรุปข้อค้นพบและข้อเสนอของ Claude (อ้างอิงโค้ดจริง)

### 1.1 วินิจฉัย 5 ต้นตอของ "Static World Syndrome" จากโค้ดจริง
Claude ชี้ให้เห็นว่าความนิ่งของโลกใน `v1.0.0` ไม่ใช่บั๊ก แต่เกิดจาก **"สมดุลที่ถูกตรึง (Pinned Equilibria)"**:
1. **ทุกสมการเศรษฐกิจดึงกลับค่าคงที่:** ใน `06_economy_set_sme.js` (`GDP 2.1`, `เงินเฟ้อ 1.7`, `SME 56`, `ว่างงาน 1.7`, `หนี้ครัวเรือน 84`), `11_` (`eecIndex 52`, `crop 68/66`), และ `08_` (`cheapImport`, ความสัมพันธ์โลก `~68`) ต่างถูกผสมกลับเข้าหาค่าคงที่เดิมทุกเดือน
2. **ความก้าวหน้าถูกกัดกร่อนเร็วกว่าที่สร้าง:** `dev.infra/industry/education/health/climate` ถูกหักคงที่ `-0.24` ถึง `-0.26/เดือน` (~3 แต้ม/ปี) ทำให้โบนัสเมกะโปรเจกต์ `+3.2` หายหมดใน 1 ปี
3. **ภูมิศาสตร์และประชากรถูกแช่แข็ง:** `popK`, `seats`, `baseGppShare`, `sharePct` ของ 8 กลุ่มประชาชน ถูกเขียนครั้งเดียวตอน `createWorld()` และไม่เคยเปลี่ยนอีกเลย (`pickRegionalParty` ใช้แค่ตอนเริ่มเกม)
4. **ภาคเอกชนเป็นฉากหลัง:** 22 บริษัทไม่มี `hqProvId` (ซีอีโอทุกคนอยู่ `BKK`), ไม่มี IPO/ล้มละลาย/ควบรวม/เปลี่ยนสายธุรกิจ (`sectorId` ตายตัว)
5. **เมกะโปรเจกต์เป็นรางเดียวที่ไม่มีทางล่ม:** มีแต่ยืดเวลา (`delayMonths`) ไม่เคยถูกยกเลิก (`SCRAP`), ไม่มีตึกร้าง/โครงการค้างท่อ, ไม่สนการเปลี่ยนรัฐบาล (`GOVERNMENT_CHANGED`), และไม่มีค่าบำรุงรักษาหลังเสร็จ

### 1.2 แนวคิดแกนกลางของ Claude ("ขยับสมดุล ไม่ใช่ขยับค่า")
- **Anchor Shifting (`Evo.anchor(world, key, base)`):** คงสมการ Mean-Reversion เดิมไว้เพื่อเสถียรภาพ แต่ให้จุดยึด (`2.1`, `56`, `84`, `baseGppShare[77]`, `fairFt`) อ่านจาก `base + Σ(Structural Marks)` แทนค่าคงที่ และเปลี่ยนการเสื่อม `dev.*` ให้ขึ้นกับงบบำรุงรักษาจริง
- **Seed → Gestation (3–12 ปี) → Stage-Gate (3 ทาง):**
  - คำนวณ **Pressure Field** 7 ตัวจากแรงกดดันจริงในโลก → สุ่มผู้สนับสนุน (`pmNpcId`, รมต., ผู้ว่าฯ/อบจ., ซีอีโอ) ตัดสินใจผ่าน `Mind.evaluateOptions` (`LAUNCH / WAIT / PASS`)
  - ระหว่างฟักตัว 3–12 ปี หากเกิด `GOVERNMENT_CHANGED` รัฐบาลใหม่จะตัดสินใจ `ADOPT / REBRAND / SCRAP` ผ่าน `evaluateOptions`
  - จบด้วย 3 ทาง: **`SUCCESS`** (ฝัง Mark ถาวร), **`MUTATION`** (กลายพันธุ์ตามค่านิยมผู้ถือบังเหียนขณะนั้น), หรือ **`RUIN`** (ย้ายเข้า `ruins[]` พร้อมฝังแผลความจำถาวร `addMemory(... permanent)` ให้ผู้สนับสนุน)
- **เคารพ Hard-Lock ของโปรเจกต์ 100%:**
  - คง **15 แท็บหลัก** (เพิ่ม `🌱 วิวัฒนาการชาติ` เป็น **Sub-Tab ในแท็บพงศาวดาร** เท่านั้น)
  - คง **8 กลุ่มประชาชน** (ให้ `sharePct` ไหลระหว่างกลุ่ม + ซ้อน `emergentBlocs` ได้สูงสุด 3 ขั้ว)
  - คง **77 จังหวัด & 400 เขต สส.** (ใช้สูตร Largest-Remainder ขั้นต่ำ 1 ที่นั่ง/จังหวัด)
  - **ห้ามฮาร์ดโค้ด `partyId`/`provinceId`** ใน `21_national_evolution.js` เพื่อคง World Symmetry 100%
- **เกณฑ์ทดสอบใหม่ระดับวิศวกรรม:** `Structural Distance` จากปี 2569 ต้องโตตามเวลา, `No-Rail Test` (12+ Seeds ต้องได้ลายเซ็นประเทศต่างกัน), `Symmetry Test` (สลับป้ายพรรค/จังหวัดผลลัพธ์ทางสถิติต้องเท่าเดิม), และ Bit-Exact Save/Load +1,000 วัน

---

## ส่วนที่ 2: ตารางเทียบจุดเด่น (Gemini Vol.1–2 vs. Claude) — เสริมกันลงตัว 100%

| มิติการออกแบบ | จุดแข็งของ Gemini (Vol.1 + Vol.2) | จุดแข็งของ Claude | ข้อสรุปที่เลือกใช้ใน Unified Master Spec |
| :--- | :--- | :--- | :--- |
| **สมการยึดฐาน (Math Core)** | Modifier Bus `TH26.getEvoMod` + `MOD_BOUNDS` กันเลขระเบิด | **`Evo.anchor(w, key, base)`** ขยับจุดยึด Mean-Reversion + Maintenance-aware `dev.*` decay | **ผสานทั้งสอง:** ใช้ `Evo.anchor()` ขยับจุดสมดุลของ `06_`/`08_`/`11_` โดยดึงค่าจาก Transient Cache `_evoCache` (`O(1)`) ที่มี `MOD_BOUNDS` คุมเพดาน |
| **ความหลากหลายของแนวรบ** | **32 แนวรบไทยเชิงลึก** จากผู้เชี่ยวชาญ 6 สาขา (เศรษฐกิจ, การเมือง, ภูมิรัฐศาสตร์, กทม.จมน้ำ/นิเวศ, สังคม/สื่อ) + **Synergy Matrix** | 7 แนวรบโครงสร้าง + โครงการสุ่มนอกแคตตาล็อก (`seeds[]`) + ห้ามฮาร์ดโค้ดจังหวัด/พรรค | **ใช้ 32 แนวรบแบบ Data-Driven Catalog** โดยไม่ฮาร์ดโค้ดจังหวัด/พรรค (ใช้คุณสมบัติเช่น `elevationTier`, `basin`, `dev`, `gppB` แทนชื่อจังหวัด) |
| **การเกิดและล่มของโครงการ** | `State Bandwidth Friction` + `conflictGroup` แข่งขัน/ล้มล้าง (`OVERTHROWN`) | **`Seed → Gestation → ADOPT/REBRAND/SCRAP`** ผ่าน `Mind.evaluateOptions` + `ruins[]` ฝังแผลถาวรใน `addMemory` | **ผสานทั้งหมด:** ใช้ `Seed/Gestation` + `ADOPT/REBRAND/SCRAP` + `Bandwidth Friction` + `conflictGroup Overthrow` |
| **PRNG & Save Size** | **Isolated Sub-Stream PRNG (`rngState`)** ไม่กระทบ Seed เดิม + Sparse Save **`~6–14 KB`** | Bit-exact determinism + บังคับเรียงลำดับตาม `id` + ตรวจ Symmetry | **ใช้ Isolated Sub-Stream PRNG + Sparse State (`< 25 KB`)** เพื่อให้ Seed เก่าไม่เพี้ยนและ Save/Load Bit-Exact 100% |
| **Observer UI & Hard Locks** | หน้าเทียบ `2569 vs ปัจจุบัน` + Multi-Tag Era Banner + หอเกียรติยศนวัตกรรม | ยึด **15 แท็บหลัก** (ใส่เป็น Sub-tab ใต้พงศาวดาร) + Radar 7 แกน + Map Overlay ลูกศรย้ายเขต สส. + **God-Sandbox A/B Same-Seed** | **ใช้ครบทุกจุด:** Sub-tab `🌱 วิวัฒนาการชาติ` ใต้พงศาวดาร + เทียบ `2569 ↔ ตอนนี้` + Map Overlay + God-Sandbox A/B |

---

## ส่วนที่ 3: สถาปัตยกรรม Unified Master Spec (`21_national_evolution_engine.js`)

### 3.1 หลักการสูงสุด: Non-Exclusive Co-Evolution + Zero-Rail Anchor Shifting
1. **เกิดพร้อมกันได้หลายอย่าง:** แนวรบที่ `conflictGroup === null` สามารถเกิดขึ้นและทำงานพร้อมกันได้ทุกแนวรบภายใต้เพดานขีดความสามารถ ครม. (`State Bandwidth Friction`)
2. **คู่ขัดแย้งแข่งขันและล้มล้างกันได้:** แนวรบใน `conflictGroup` เดียวกัน (เช่น `ENERGY_ORDER`, `DELTA_FATE`, `STATE_DIGITAL`, `COALITION_NORM`, `GEO_ALIGNMENT`) จะแข่งขันกัน และเมื่อขั้วอำนาจเปลี่ยน คู่แข่งสามารถล้มล้างระบอบเดิม (`OVERTHROWN`) พร้อมทิ้งรอยแผลเชิงสถาบัน
3. **ทุกอย่างขยับ "จุดยึด (Anchor)" ไม่ใช่แค่บัฟชั่วคราว:**
   - เศรษฐกิจ (`06_`): `growth`, `sme`, `unemp`, `hhDebt`, `inflation`, `baseGppShare[77]`
   - คลัสเตอร์/ภูมิอากาศ (`08_`, `11_`): `eecTarget`, `fairFt`, `cropHealth`, `basePm`, `floodDamageMul`, `marineHealth`
   - สังคม/การเมือง (`03_`, `04_`, `05_`, `07_`): `sharePct` 8 กลุ่ม + `emergentBlocs` (≤3), `leanDrift`, `lifespanAddYr`, `cohortCompetenceAdd`, โควตา **400 เขต สส.** ทุก 10 ปี

### 3.2 จุดตรวจสอบก่อนลงมือโค้ด (Pre-Flight Checks ที่ Claude ทำเครื่องหมาย ⚠️ ไว้)
ก่อนเขียนโค้ด `v1.1.0` ให้ตรวจสอบ 4 จุดนี้ในโค้ดหลัง AGY ซ่อม Audit `v1.0.0` เสร็จ:
1. ตรวจว่า `deriveFacets` และ `evaluateOptions` ใน `03_human_core.js` รองรับ Domain `'EVO_SPONSOR'` และ `'EVO_GOV_HANDOFF'` (`ADOPT`/`REBRAND`/`SCRAP`)
2. ตรวจ `05_elections_campaigns.js` เรื่องวิธีสร้าง/ยุบ สส. เขต เมื่อโควตา `seats` ของจังหวัดเปลี่ยนในการปรับเขตทุก 10 ปี (ให้ผลรวมคงที่ `400` และทุกจังหวัด `>= 1`)
3. ตรวจ Test Suite ว่ามี assertion ล็อก `corporations.length === 22` หรือไม่ (ปรับเป็นเริ่มที่ `22` และช่วงปกติ `14–36` เมื่อเปิด IPO/ล้มละลาย)
4. ตรวจ EventBus listeners (`GOVERNMENT_CHANGED`, `MEGAPROJECT_COMPLETED`, `POLICY_REGIME_CHANGED`) ให้ `21_` ดักฟังอย่างเป็นระเบียบโดยไม่ใช้ RNG ภายใน listener

---

## ส่วนที่ 4: Master Phased Roadmap (ผสานสมบูรณ์ `v1.1.0` → `v1.3.0`)

### 🚀 Patch `v1.1.0` — "Living Ledger & Anchor Core" (เริ่มง่าย เห็นผลชัดใน 10 ปี)
- สร้าง `src/engine/21_national_evolution_engine.js` (Universal Data-Driven `EVOLUTION_CATALOG`, `Evo.anchor()`, `TH26.getEvoMod()`, Isolated PRNG, Sparse Save + `deserializeWorld` sanitize, `baseline2569`)
- ผูก Anchor หลัก 6 จุดใน `06_` (`growth`, `sme`, `unemp`, `hhDebt`, `inflation`, `baseGppShare`) + Maintenance-aware `dev.*` decay
- เพิ่ม `hqProvId` ให้ 22 บริษัท + ระบบเมกะโปรเจกต์ `ADOPT / REBRAND / SCRAP` และ `ruins[]` (สุสานโครงการค้างท่อ)
- เปิด **8 แนวรบแรก** (ไม่ทับซ้อนกันได้): `MICROGRID_ENERGY`, `SECONDARY_METROPOLIS`, `STATE_TECH_REGIME`, `DEBT_CLEANSING`, `BKK_DELTA_DESTINY`, `COALITION_CONTRACT_ORDER`, `GRAND_ALIGNMENT_DOCTRINE`, `CREATOR_MEDIA_COUP`
- UI: เพิ่ม Sub-tab **`🌱 วิวัฒนาการชาติ`** ใต้แท็บพงศาวดาร (คง 15 แท็บหลัก) พร้อมตารางเทียบ **`2569 ↔ ปัจจุบัน`**, ป้าย Multi-Tag Era, และสุสานโครงการ

### 🌱 Patch `v1.2.0` — "Seeds, Corporate Disruption & Climate-Urban Expansion" (+12 แนวรบ)
- เปิดระบบ **Pressure Field + Seed/Gestation (3–12 ปี)** ผ่าน `Mind.evaluateOptions` + แผลความจำถาวรเมื่อโครงการล่ม
- เปิดระบบ **Corporate R&D Bets, IPO, Delist & Sector Mutation** (ช่วง 14–36 บริษัท) + `cohortPipeline` 15 ปีหน่วงเวลาการศึกษา/สาธารณสุข
- เปิดเพิ่ม 12 แนวรบ: `BIO_LONGEVITY`, `CLIMATE_AGRI`, `CORP_DISRUPTION`, `SIAM_SWF_ENGINE`, `BAHT_CLEARING_HUB`, `SUPPLY_CHAIN_REWIRE`, `INFORMAL_FORMALIZATION`, `MARITIME_CHOKEPOINT_HUB`, `MEKONG_HYDROPOLITICS_COMPACT`, `DEMOGRAPHIC_OPENING`, `CARBON_FOREST_ECONOMY`, `HEAT_SPONGE_URBANISM`
- UI: Radar 7 แกน (2569 vs ปัจจุบัน), ตลาด SET "ผู้ขึ้นใหม่/ผู้ล่มสลาย", และประวัติเดิมพันในโปรไฟล์ NPC

### 🌏 Patch `v1.3.0` — "Reapportionment, Full 32-Track Universe & Synergy Matrix" (+12 แนวรบ + 20+ คอมโบ)
- เปิด **การย้ายถิ่นฐานจริง + ปรับโควตา 400 เขต สส. ทุก 10 ปี** (Largest-Remainder + สร้าง/ลบ สส. เขตอัตโนมัติ) + `leanDrift` รายจังหวัด + `sharePct` 8 กลุ่มไหลตามโครงสร้าง + `emergentBlocs` (≤3)
- เปิด 12 แนวรบที่เหลือครบ 32 แนวรบ (`TALENT_SOFTPOWER`, `BLUE_CARBON_MARINE`, `FISCAL_GUARDIAN_DUEL`, `PARLIAMENTARY_COMMITTEE_STATE`, `MULTI_TIER_INTERPROVINCIAL_BLOCS`, `SECURITY_CIVIL_COVENANT`, `SOVEREIGN_DEFENSE_EXPORT_BASE`, `BORDER_ECONOMIC_RECKONING`, `PRECARIAT_UNION`, `LAND_RENTIER_RECKONING`, `GREY_CAPITAL_RECKONING`, `COSMOPOLITAN_VS_NEO_TRAD`) + **Synergy/Collision Matrix**
- UI: Map Overlay (ลูกศรย้ายที่นั่ง สส. +/- & อัตลักษณ์เมืองรอง), Timeline ยุคสมัยคลิกย้อนข่าวได้, และ God-Sandbox A/B Same-Seed
- Test Gate: เพิ่ม `Structural Distance`, `No-Rail (12+ Seeds)`, `Symmetry Flip`, `Save < 40 KB`, `< 0.12 ms/day`, Bit-Exact +1,000 วัน
