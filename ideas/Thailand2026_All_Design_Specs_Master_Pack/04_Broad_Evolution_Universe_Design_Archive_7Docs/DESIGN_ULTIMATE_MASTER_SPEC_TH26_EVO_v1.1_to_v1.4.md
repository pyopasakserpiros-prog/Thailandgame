# THAILAND 2026 (`v1.1.0 → v1.5.0`) — ULTIMATE MASTER EVOLUTION BLUEPRINT (v4.0 FINAL)
## ผสานรวมสมบูรณ์ครบทุกแหล่ง: Gemini (Vol.1–2 + Doc 5–6) × Claude × Qwen (`EVO-001/002/003`) × DeepSeek (Core + External + Decision Trees) — ปรับเทียบ 100% เข้ากับโค้ดจริง `v1.0.0` (`01_`–`20_`)

> **สถานะเอกสาร:** Final Grand Unified Master Architecture v4.0 (Ready for Codegen / Implementation หลังจบการซ่อม Audit `v1.0.0`)  
> **กติกาเหล็กที่ยึดถือ 100%:** `AGENTS.md` Hard Locks (77 จังหวัด, 400 เขต สส., 100 บัญชีรายชื่อ, 20 กระทรวง, 20 กลุ่ม สว., 8 กลุ่มประชาชน, **15 แท็บหลัก**, Zero `Math.random()`, Offline Single-File HTML, Strict World Symmetry)

---

## 1. การปรับเทียบข้อเสนอทั้งหมดกับโค้ดจริง `v1.0.0` (Reconciliation Guard)

เพื่อป้องกัน **Duplicate Engine / Double-Loop** หรือการละเมิด Hard Locks (Qwen เห็น `01_`–`14_` และ DeepSeek เห็น `01_`–`04_`):

| สิ่งที่ Qwen / Claude / DeepSeek เสนอ | สถานะจริงใน `v1.0.0` (`01_`–`20_`) | แนวทางปฏิบัติใน Master Spec v4.0 |
| :--- | :--- | :--- |
| ตั้งชื่อไฟล์ใหม่ `15_`–`20_` (Qwen) หรือ `21_`–`30_` (DeepSeek) | `15_`–`20_` ถูกใช้ครบแล้ว (`15_megaprojects`, `16_constitutional`, `17_`, `18_`, `19_defense`, `20_space_cyber`) | ใช้โครงสร้าง **4 โมดูลใหม่ต่อท้าย `20_`**: **`21_national_evolution_engine.js`** (Core Stock/Project/Regime/Annal), **`22_shock_channels_scheduler.js`** (12 Channels + Drivers + Correlated Scheduler + Bridge `08_/19_/20_`), **`23_shock_catalog.js`** (~330 Shocks + `SHOCK_EFFECTS` Registry), **`24_fork_trees_runtime.js`** (3-Layer Fork Trees + Escalation Ladders + 20 Destination Attractors + Great Power Alignments) |
| สร้างระบบเมกะโปรเจกต์ / รัฐธรรมนูญ / โลกภายนอกใหม่ทับของเดิม | มีแล้วใน `08_`, `15_`, `16_`, `19_`, `20_` | **ห้ามสร้างซ้ำ!** ต่อยอด `15_` (`ADOPT/REBRAND/SCRAP` + `ruins[]`), ต่อยอด `16_` (Triggers), แทนที่จุดยึดค่าคงที่ใน `08_` (`77/2.7/102/100/100/44/68`) ด้วย `evo.ext.ch[12]` + `blocAnchor`, และเชื่อม `19_/20_` เข้า Bridge |
| Whitelist Trap ใน `08.applyExternalEvent` (Qwen P0) | รองรับแค่ 10 effect keys นอกนั้นเงียบหาย | เพิ่ม **`SHOCK_EFFECTS` Effect-Key Registry** + **Boot Assertion (`INV-16`)** ตรวจทุก template ตอนบูต |
| เพิ่มแท็บหลักที่ 16 หรือเพิ่มกลุ่มประชาชนเป็น 9–24 กลุ่ม | ล็อก **15 แท็บหลัก** และ **8 กลุ่มประชาชน** | วาง **Sub-Tab `🌱 วิวัฒนาการชาติ`** ใต้ `📜 พงศาวดาร` + ขยาย World State Panel ใน `renderExternalTab`; คง 8 กลุ่มหลัก (`Σ sharePct === 100`) + ซ้อนชั้น **`emergentBlocs` (≤ 3)** + `cleavages` |
| เซฟบวม 100–190 KB / Shadow Branch คู่ขนานทุกปี / `NPM` ติดเมียนมา | กิน CPU + เซฟบวม; `NPM` ติดลาว | เก็บ Int-Only (`EVO-001 ≤ 22 KB` + `EVO-002 ≤ 6 KB` + `EVO-003 ≤ 4 KB` รวม **`< 34 KB @ 100 ปี`**), ใช้ Pre-Shock Snapshot ใน UI + A/B Same-Seed ใน God-Sandbox, ใช้ `ECON_EXPOSURE[pr.econType]` และ `border_mm: TAK/MSN/CRI/KRI/RNG` |

---

## 2. ห้ากฎเหล็กและสถาปัตยกรรม 5 ชั้น (Core Design Laws & State Shape)

1. **LAW-1 (Move the Anchor, Not Just the Flow):** เก็บความย้อนกลับไม่ได้ไว้ใน **STOCK**, **12 CHANNEL BASES**, **REGIME BITS**, และ **20 DESTINATION ATTRACTORS** ให้สมการเดิม (`06_/08_/11_`) อ่านผ่าน `Evo.anchor()` + Dynamic `frontierCap`
2. **LAW-2 (Non-Exclusive Co-Evolution & No Free Lunch):** แนวรบอิสระเกิดพร้อมกันได้ภายใต้ `State Bandwidth Friction`; ทุกความสำเร็จและทุก **Windfall (≥30% ของอีเวนต์ภายนอก)** มีด้านมืด (2nd/3rd-order domino)
3. **LAW-3 (3-Layer Fork Trees & Reachable Traps):** แรงกระแทกภายนอกไม่แก้ตัวเลขตรงๆ แต่เดินผ่าน **3 ชั้น: `NODE A Framing` (มองปัญหาแบบไหน) → `NODE B Instrument` (ใช้เครื่องมืออะไร) → `NODE C Execution` (6 ผลลัพธ์จากสถานะจริง)** พร้อม **Escalation Ladders** ที่เปิดซ้ำได้ ≤ 3 รอบใน ~6 ปี และ **15% One-Way Doors (`DOOR`)** ที่เข้าถึงได้จากตัวเลือกที่ดูง่ายและสมเหตุสมผลที่สุด (เช่น กับดักรายได้ปานกลางต้องเป็นค่าตั้งต้นใน 45–70% ของ Seeds)
4. **LAW-4 (Combinatorial Variety & Zero Hardcoded Bias):** 14 Major Shocks + 44 Light Shocks = **~2,424 Authored Terminals** (× Actor Gating 7 Presets + Red Lines + `effectiveIntegrity` + `bot.independenceScore` + `civilMilitaryTrust`) + 32 แนวรบภายใน + 8 มหาเหตุการณ์นอกกรอบ + 7 มหาสถานการณ์มหาอำนาจเลือกข้าง — ใช้ `TH26.Mind.evaluateOptions` เดิม 100%
5. **LAW-5 (Zero Drift on Main RNG & Tiny Save):** แยก Isolated `evoRng`, ห้าม `Math.random()`, ห้ามเก็บข้อความไทยใน `world.evo`, ขนาดรวม **`< 34 KB` ที่ 100 ปี**, CPU **`< 0.5 ms/เดือน`**

### โครงสร้าง State (`world.evo`)
- **STOCK:** `cap[10]` + `capLock[10]`, `sectorMix[10]`, `provStruct[77×5]`, `provLatent[77×3]`, `demo` (`cohorts[5]`, `lifeExp`, `healthyLifeExp`, `tfr`, `netMigK`, `informalityPct`, `fiscalDependencyPct`), `lagRing[18×4]`, `climateTrend`, `coastalLoss`, `fin` (`contingentLiabilityB`, `fragility`, `reerIdx`, `zombieFirmPct`)
- **EXTERNAL CHANNELS (`world.evo.ext` — `~400 B`):** `ch[12]` (`tradeAccess`, `fdiPipeline`, `techAccess`, `energyImport`, `capitalFlow`, `tourismSource`, `laborExport`, `borderState`, `climateExternal`, `regulatoryExport`, `healthBorder`, `reputation` — แต่ละช่องมี `{v:0..1000, base:200..800, since}`), `blocAnchor[6]`, `worldStress`, `ensoPhase`, `globalCycle`, `shockLog[≤40]`
- **FORK TREES & DESTINATIONS (`~3.6 KB`):**
  - **`destPressure[20]` (`0..1000`, เสื่อม `0.006/เดือน`):** 10 คู่ตรงข้าม (`D01 INDUSTRIAL_UPGRADER ↔ D02 ENCLAVE_ASSEMBLY`, `D03 TECH_SOVEREIGN ↔ D04 CLIENT_PLATFORM`, `D05 GREEN_TRANSITION ↔ D06 FOSSIL_LOCKED`, `D07 OPEN_STATE ↔ D08 SURVEILLANCE_STATE`, `D09 POLYCITY_NATION ↔ D10 PRIMATE_LOCKED`, `D11 AGING_BURDENED ↔ D12 DIVIDEND_HARVESTED`, `D13 PRECARIAT_VOLATILE ↔ D14 INFORMAL_TRAP`, `D15 CLIMATE_ADAPTED ↔ D16 CLIMATE_RETREATING`, `D17 FORTRESS_NATION ↔ D18 HEDGED_TRADER`, `D19 RESOURCE_RENTIER ↔ D01`, `D20 AUSTERITY_SPIRAL ↔ D12`) — กดขั้วตรงข้าม `×0.6` และต้องยืน `> 620` ติดกัน 3 ปีเพื่อล็อกยุค
  - **`forkLog[≤48]`** (Int-Only: `{root, tick, deciderIdx, aIdx, bIdx, execClass, destDelta, ladderStep}`), **`forkLadders[≤6]`** (`{root, step, nextTick, lockedFraming}`), **`alignmentDoctrine`** (`ALIGN_FREE_WORLD / EASTERN_BLOC / BAMBOO_NEUTRAL / ASEAN_GLOBAL_SOUTH / OPPORTUNIST_BROKER / SOVEREIGN_AUTARKY`)
- **PROJECT, REGIME & ANNAL:** `tracks` (32 แนวรบ), `projects[≤16]` (อินทรีย์ + `forced:true` + `ADOPT/REBRAND/SCRAP`), `corpBets[≤8]`, `ruins[≤36]`, `emergentBlocs[≤3]` (พร้อม `consciousness`), `cleavages[≤4]`, `regimeBits` + `extBits` (`int32 × 2`), `annals` (`baseline`, `yearly[≤120]`, `milestones[≤96]`, `eras`, `corpGrave[≤28]`, `seatHistory[≤12]`)

---

## 3. กลไกเชื่อมโค้ดเดิม, Escalation Ladders & Cross-Shock Interactions

1. **ชุบชีวิตข้อมูลตาย & แก้ต้นตอโลกนิ่ง (`03_`–`20_`):**
   - `pr.econType` → `ECON_EXPOSURE[pr.econType]` (น้ำหนักความอ่อนไหว 12 Channels แบบสมมาตร 100%); `MINISTRIES[].budgetShare` → Funding Gate; `c.sensitivity` + `fxExposure` → Selective Bankruptcy
   - `03_`: Era Cohort `spawnReplacement` + Strided Generational Drift (`i % 12 === (tick/30) % 12`)
   - `04_`: **Schumpeterian Bill Combinator**, **Malapportionment `bill.sidePayments`** (ปรับ 400 เขต), **Occupational Senate Feedback**, **Tsebelis Veto Players** & `crowdingOutPenalty` (`fiscalDependencyPct > 25%`)
   - `06_/07_/08_/11_/13_/14_/19_/20_`: แทนที่จุดยึดค่าคงที่ทั้งหมดด้วย `Evo.anchor()` + `evo.ext.ch[12]` + `blocAnchor`, ต่อ `SHOCK_EFFECTS` Dispatcher ใน `08_`, ปลด Aging Doom Clock + `GRID_INVEST` ลดสัมประสิทธิ์น้ำมันใน `fairFt` (`11_`), ศาลปกครองระงับโครงการจริง (`13_`), ควบรวม/ลบบริษัทจริง (`14_`)
2. **Escalation Ladders (บันไดบานปลาย ≤ 3 รอบต่อ 1 Root Shock):**
   - `STALL_RUIN` (เปิด Node A ซ้ำใน 18 เดือน, หักคะแนน framing ที่พัง `-18`), `BACKLASH` (เปิดซ้ำใน 6 เดือน, บวกคะแนน framing ตรงข้าม `+20`), `SUCCESS_CAPTURED` (เปิด `Node A'` ใน 36 เดือน: `REDISTRIBUTE / ACCEPT / PURGE`), `MUTATION` (เปิด Node B ซ้ำใน 24 เดือน), `LOCK_IN_NEGATIVE` (ปิดต้นไม้ถาวร)
3. **Cross-Shock Interaction Matrix (คู่ช็อกปะทะกัน):**
   - *Energy (Subsidy Trap) + Tariff (Hold-Out)* → หนี้ทะลุ 70% ปลุก `EXT_IMF_SHADOW` ตัดสิทธิลงทุนโครงสร้างทุกทาง
   - *Aging (Do Nothing) + El Niño (Relief Only)* → หนี้ครัวเรือน >95% การเลือกตั้งกลายเป็นตลาดประมูลยกหนี้
   - *Cyber (Surveillance) + Border (Militarized Victory)* → งบความมั่นคงกลืนงบวิจัย-การศึกษาถาวร
   - *China Dump (Pass-Through) + US Deal (Concede)* → ไทยกลายเป็นจุดสวมสิทธิ์ถูกกฎหมายที่โดนทั้งสองมหาอำนาจกุมชะตา
4. **Multi-Actor Decision Chains & Coalition Split:**
   - ช็อกใหญ่ใช้สายโซ่ผู้ตัดสินใจตามตำแหน่งจริง (เช่น `ผบ.ทบ. → นายกฯ → ผู้นำฝ่ายค้าน`, หรือ `รมว.กต. → นายกฯ → กองทัพ`) และในสถานการณ์มหาอำนาจบีบเลือกข้าง หากคะแนน 2 สายยุทธศาสตร์สูสี (`Δ < 8`) จะเกิด **Coalition Split** ยุบสภาเลือกตั้งชี้ชะตาเลือกข้าง!

---

## 4. คลังเนื้อหาทั้งหมดในชุดเอกสาร 6 ฉบับ (Complete Content Map)

| เอกสารใน ZIP | เนื้อหาหลักที่นำไป Implement |
| :--- | :--- |
| **Doc 1 (`Vol.1`)** | 7 แนวรบแกน + Institutional Momentum + Corporate R&D Bets |
| **Doc 2 (`Vol.2`)** | 25 แนวรบจากผู้เชี่ยวชาญ 6 สาขา (รวม 32 แนวรบครบ 6 มิติ) + Data-Driven `EVOLUTION_CATALOG` |
| **Doc 3 (`Gemini × Claude`)** | `Evo.anchor()`, Seed/Gestation/`ADOPT/REBRAND/SCRAP`, Hard-Lock Analysis |
| **Doc 4 (`Master Spec v4.0`)** | สถาปัตยกรรมกลางฉบับสมบูรณ์ (ไฟล์นี้) — 4 โมดูล `21_`–`24_`, 12 Channels, ~330 Shocks, 3-Layer Fork Trees, 20 Destinations, `INV-01..35`, `CAL-01..37` |
| **Doc 5 (`External Destiny Forks`)** | 8 มหาเหตุการณ์ภายนอกนอกกรอบ × 33 ทางแยก NPC (อพยพคนรวย, ประมูลคาบสมุทร, โรงงานไร้คน, แม่น้ำโขง, โลกการเงิน/FATF, AI ล้างงานออฟฟิศ, สงครามข้อมูล, ปฏิวัติอายุยืน) |
| **Doc 6 (`Great Power Coercion`)** | 7 มหาสถานการณ์มหาอำนาจบีบเลือกข้าง × 6 สายยุทธศาสตร์ (โลกเสรี / ตะวันออก-สังคมนิยม / สายกลางติดอาวุธ / อาเซียน-โลกใต้ / พ่อค้าสงคราม / ป้อมปราการพึ่งพาตนเอง) |

---

## 5. Observer UI — "เห็นทั้งประเทศที่เปลี่ยนไป และถนนที่ไม่ได้เดิน"

- **Sub-Tab `🌱 วิวัฒนาการชาติ` ใต้ `📜 พงศาวดาร` (คง 15 แท็บหลัก, Mobile `360px`):**
  1. **ตัวเทียบ `2569 ↔ ปัจจุบัน` + Rising & Falling Powers + Alignment Compass** (ประวัติการเปลี่ยนสายยุทธศาสตร์มหาอำนาจ)
  2. **Destination Compass (20 แกน / 10 คู่ตรงข้ามซ้อนเส้นฐานปี 2569)** + **ริบบิ้นยุคสมัย + Time-Lapse Scrubber**
  3. **Fork Inspector ("The Road Not Taken"):** เปิดดูทุกการตัดสินใจย้อนหลัง — ชื่อ NPC/Preset, **U-Score ของตัวเลือกที่เลือกและที่ไม่ได้เลือก (สีเทา)**, **Red Line ที่สั่ง Veto**, ผล Execution 6 แบบ, และสายบันได Escalation Ladder 6 ปี
  4. **7-Step Transmission Tracer:** `ORIGIN → CHANNEL (v/base) → SECTOR → PLACE (ECON_EXPOSURE) → PEOPLE → NPC DECISION → TRACE`
  5. **กระดาน 10 ขีดความสามารถพร้อม 🔒 `capLock` + กราฟ `sectorMix` + พีระมิด 5 รุ่น + สมุดปรับ 400 เขต + สุสานโครงการ/บริษัท**
- **แผนที่ 77 จังหวัด (Map Layers ใหม่):** `evo_seats`, `evo_pop`, `evo_identity`, `evo_ruins`, **`evo_exposure`** (dropdown 12 Channels), **`evo_fork_impact`** (คลิกจังหวัดดูทุก Fork + ชื่อ NPC ที่แตะจังหวัดนั้น), พร้อม **Ghost Overlay 2569/ปัจจุบัน**
- **God-Sandbox (ผ่าน `pushUndo` — จุดชนวนเท่านั้น ห้ามบังคับผล):** `edShockChannel`, `edEnsoPhase`, `edWorldStress`, `edCompound`, `edWindfall`, `edTail`, `edForkInject`, `edForkReplay`, `edForkForceActor`, **`edForkDoorPreview`** (ไฮไลต์ตัวเลือกประตูทางเดียว), `edDestPressure`, และ **A/B Same-Seed**

---

## 6. Phased Roadmap (`v1.1.0` → `v1.5.0`) & เกณฑ์วัดผล 37 ข้อ (`CAL-01..37`)

- **`v1.1.0` — "Structure Starts Moving":** `21_national_evolution_engine.js`, ย้ายถิ่น + ปรับ 400 เขตพร้อม `sidePayments`, `ADOPT/REBRAND/SCRAP` + `ruins[]` (`15_`), ชุบชีวิต `pr.econType` & `budgetShare`, เปิด **8 แนวรบแรก**, Sub-Tab `🌱 วิวัฒนาการชาติ` + Map `evo_seats`/`evo_pop` + Header Era Chip
- **`v1.2.0` — "Channels, Capital, Generations & Energy":** **`22_shock_channels_scheduler.js`** (`ch[12]` + แทนจุดยึด `08_` + `SHOCK_EFFECTS` + `INV-16`), `23_shock_catalog.js` เฟสแรก (`X1/X2/X4` + Bridge `08_/19_`), Corporate R&D/IPO/`corpGrave`, Cohort 5 รุ่น + `lagRing` 18 ปี + `sharePct` ไหลจริง, แก้ `spawnReplacement` + Strided Drift, `GRID_INVEST` + ปลด Aging Doom Clock, Occupational Senate, เปิดเพิ่ม **12 แนวรบ**, World State Panel + Time-Lapse Scrubber
- **`v1.3.0` — "32 Tracks, 3-Layer Fork Runtime & Transmission Tracer":** `23_shock_catalog.js` เต็มชุด (`X3/X5–X13` + `D1–D7` เชื่อม `20_`), **`24_fork_trees_runtime.js`** (เฟสแรก: `F-03/F-04/F-12` + `destPressure[20]` + Destination Compass + Fork Inspector), `ECON_EXPOSURE` + `evo_exposure` + 7-Step Transmission Tracer, `regimeBits`/`extBits` + Critical Juncture + Tsebelis Veto Players + Bill Combinator + `emergentBlocs`/`cleavages`, เปิด **12 แนวรบสุดท้ายครบ 32 แนวรบ**
- **`v1.4.0` — "Full 14 Major Fork Trees, Escalation Ladders, Great Power Scenarios & Cascades":** Major Trees ครบ 14 ต้น + Escalation Ladders + 8 External Destiny Forks (Doc 5) + 7 Great Power Alignment Scenarios (Doc 6) + 24 Compound Cascades (`C-*`) + 30 Windfalls (`P-*`) + 20 Tails (`T-*`) + Light Registry `L-01..22` + `evo_fork_impact` + `edForkDoorPreview` + Macro-Financial (`fin.fragility`/`fxExposure`/Mergers) + A/B Same-Seed
- **`v1.5.0` — "Complete 58-Shock Fork Universe & Grand Calibration":** Light Registry `L-23..44` (ครบ ~2,424 Authored Terminals), Antagonist Tuning + Cross-Shock Interaction Matrix + Full `CAL-01..37` Verification Pass

### เกณฑ์ผ่านการทดสอบ 50 ปี × 20 Seeds (`CAL-01..37` + `INV-01..35`)
- `CAL-01..16` (**Evolution & Non-Stationarity**): ≥ 3 จังหวัดได้อัตลักษณ์ใหม่ (`Jaccard < 0.6`), ย้าย ≥ 15 เขต สส. (`Σ=400, min>=1`), ≥ 4 บริษัทล้ม + ≥ 3 เกิดใหม่, ≥ 8 `ruins`, 30–45% ไม่จบ `SUCCESS_CLEAN`, เปลี่ยนยุค 2–8 ครั้ง (`eraSet.size >= 4`), `σ(gdpGrowthPct)` ปี 30–50 > ปี 0–10, 0 `NaN`/Exception, Bit-Exact Save/Load +1,000 วัน
- `CAL-20..28` (**External Shocks & Symmetry**): ≥ 25 External Majors (≥ 30% Windfalls), ≥ 3 Channels จบห่าง 500 เกิน 150 จุด, ≥ 1 Bloc Anchor ห่างฐานเกิน 200 จุด, ≥ 2 Compound `C-*` จบครบ 3 ชั้น, A/B Same-Seed เปลี่ยนยุค/อัตลักษณ์ได้ ≥ 60% ของ Seeds, ไม่มีขั้วใดเป็นต้นตอ > 40%
- `CAL-30..37` (**Fork Trees, Ladders & Traps**): ≥ 30 Root Shocks walked, ≥ 8 Ladders แตะขั้น 2, ≥ 3 `DOOR` ถูกปิด, ≥ 5 Destinations ทะลุ 620, Top-3 Destination Mixture `Jaccard < 0.55` ข้าม 20 Seeds, **`F-07` ตกหลุม `D02 ENCLAVE_ASSEMBLY` ใน 45–70% ของ Seeds** (พิสูจน์ว่ากับดักรายได้ปานกลางเป็นค่าตั้งต้นจริง), ≥ 30% ของการตัดสินใจไม่ใช่ตัวเลือก `baseScore` สูงสุด (พิสูจน์ว่าจิตใจ NPC ตัดสินใจจริง), `CAPTURE` ถูกเลือก 8–25% ของกรณีที่เข้าเกณฑ์, ขนาดเซฟรวม `world.evo < 34 KB` ที่ 100 ปี
