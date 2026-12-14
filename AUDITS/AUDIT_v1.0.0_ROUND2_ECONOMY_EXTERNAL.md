# THAILAND 2026 (`v1.0.0`) — Deep Expert Panel Audit Report: Round 2
## ขอบเขตการตรวจรอบที่ 2: เศรษฐกิจมหภาค, หุ้น SET, ตลาดพันธบัตร, 8 นโยบายโครงสร้าง, เมกะโปรเจกต์ 12 เส้นทาง, คลัสเตอร์เศรษฐกิจ & โลกภายนอก

- **วันที่ตรวจ:** 2026-12-14
- **เวอร์ชันที่ตรวจ:** `v1.0.0` (Read-Only Audit — ยังไม่มีการแก้ไขโค้ดเกม)
- **โมดูลที่ตรวจในรอบที่ 2 (5 โมดูลเศรษฐกิจ-ภูมิรัฐศาสตร์ + โพรบจำลอง 30 ปี โดยผู้เชี่ยวชาญ 7 สายพร้อมกัน):**
  - `src/engine/06_economy_set_sme.js` *(Macroeconomist & SET Market Analyst)*
  - `src/engine/18_sovereign_markets_reforms.js` *(Sovereign Bond & Credit Rating Analyst + Structural Tax & Policy Regimes Economist — แยกตรวจ 2 ทีม)*
  - `src/engine/15_megaprojects_spatial_engine.js` *(Spatial Infrastructure & Megaprojects Engineer)*
  - `src/engine/11_living_economy_clusters.js` *(Energy, Agriculture, Tourism & SOE Clusters Analyst)*
  - `src/engine/08_external_world_climate.js` *(Geopolitics, Trade Blocs & Climate Risk Specialist)*
  - Cross-Module 30Y Soak & Adversarial Scenarios *(Long-Horizon Economic Soak & Exploit Red-Teamer)*
- **สถานะแผนตรวจ 4 รอบ:**
  - [x] **รอบที่ 1:** Core, Save/Load, Human Core, Parliament, Elections, Constitution, Factions (`01, 02, 03, 04, 05, 09, 12, 16, 17`) — *21 รายการ*
  - [x] **รอบที่ 2:** Macro Economy, Sovereign Bonds, 8 Policy Regimes, Megaprojects, Clusters & External World (`06, 08, 11, 15, 18`) — *20 รายการ (ใหม่หลังตัดซ้ำกับรอบ 1)*
  - [ ] **รอบที่ 3:** Deep State, Judiciary, Watchdogs, Regulators, Welfare, Defense & Space/Cyber (`07, 10, 13, 14, 19, 20`)
  - [ ] **รอบที่ 4:** Observer UI (`src/ui.js`), Mobile `360px`, Thai Localization, XSS/Security, Power-Web SVG & Unified Fix Roadmap

---

## 1. ภาพรวมผลตรวจรอบที่ 2 (Executive Summary)

จากการรันโพรบจำลอง 5 Seeds × 30 ปี (`54,750` วันจำลอง) และสถานการณ์สุดขั้ว (หนี้ `92%` + `GOV_SUBORDINATE`, เมกะโปรเจกต์ 12 โครงการพร้อม `CA_DEBT_BRAKE`, นโยบายสุดขั้ว) ตัวเอนจินเศรษฐกิจมหภาคไม่เกิด `NaN`/`Infinity`, หุ้น SET 22 บริษัทไม่ตายหรือพุ่งทะลุเพดาน, และ `sum(prov.gppB)` ตรงกับ GDP ประเทศหลังเดือนแรก แต่ผู้เชี่ยวชาญทั้ง 7 สายตรวจพบ **ข้อบกพร่องเชิงโครงสร้างและการส่งผ่านที่สำคัญ 20 รายการ (หลังรวมรายการซ้ำซ้อนและตัดรายการที่บันทึกแล้วในรอบ 1)**:

| ระดับความรุนแรง | จำนวน | ประเด็นหลักที่พบ |
| :--- | :---: | :--- |
| **P0 (Critical)** | **2** | เมกะโปรเจกต์ 12 โครงการและจัดซื้ออาวุธ 12 ระบบ **ฟรี 100% บนหนี้สาธารณะ** (เพราะ `gdpBillionThb` ไม่มีอยู่จริง + `round1` ปัดทิ้งเป็น `0.0`), และ Clamp หนี้สาธารณะ `[42, 86]` ในโมดูล `11_` ทับ `[38, 92]` ลบวิกฤตหนี้ `92% → 86%` ในวันเดียว |
| **P1 (High)** | **10** | `botMandate` (`GOV_SUBORDINATE`) ไม่เชื่อม กนง. (`13_`) ทำให้ขึ้นดอกเบี้ยสวนทาง, `agingRelief` เป็นโค้ดตาย + ช่องโหว่กดสลับนโยบายปั๊มค่าฟรี, ผู้รับเหมา SET ที่ชนะเมกะโปรเจกต์เขียนลง `corp.stockPrice` ที่ไม่มีอยู่จริง (`→ 0`), `world.society.unrest` เป็น `undefined` ทำ EIA `PUSH_THROUGH` ปัดความไม่สงบเป็น `0` + `POLICY_REGIME_CHANGED` ไร้ผลกระทบสังคม, เมกะโปรเจกต์กันน้ำท่วม/แล้งรันทีหลัง `08_`/`11_` แถมรั่วไปภาคใต้, `CARBON_TAX_BORDER` โดนลบผล PM2.5 เดือนถัดไป, สงกรานต์ฝั่งบวกตายสนิท `0/125` ปี, 5 ฮับท่องเที่ยวเป็นตัวเลขประดับ 100%, `avgDebtCouponPct` ติด deadband `±24 bps` + `lastRatingTick` แช่แข็งเรตติ้ง, `POLICY_REGIME_SHIFT` ไร้อุดมการณ์ & ปล่อย 5 ตัวเลือกตาย `0%` |
| **P2 (Medium)** | **7** | Yield Curve กลับหัวเรื้อรังที่ `A+`/`AA` + `AAA`/`AA+` ไม่มีวันถึง + `bidToCover`/`foreignHoldingPct` ประดับ, SOE ตัดหนี้เป็นหน้าผา `round1`, `profitMarginPct` ไม่ถูกอ่าน, ช่องว่าง GPP เดือนแรก `7.66%` + `avgDebtCouponPct` `undefined` 30 วันแรก, พืชพังแต่ชาวนาดีใจ (ราคาแพงขึ้น), บัญชีเมกะโปรเจกต์ `spentB < budgetB` + ไร้ Kickback Audit, 8 จังหวัด (รวมจันทบุรี/ตราด) น้ำไม่เคยท่วม + 6 ขั้วโลกถูกดึงเข้า `68` เท่ากันหมด |
| **P3 (Low)** | **1** | กลุ่มงาน Polish/Hygiene (`"70%"` hardcode ในข่าวเพดานหนี้, ขาด `fiscalDeficitPct`, `setChangePct` ค้าง 1 วันหลัง EventBus shock, fallback BoT `tick % 60`, `structuralFtOffset` ไม่ถูก sanitize, VAT เงินเฟ้อถาวร & UI ซ่อน 3 ช่อง, PM2.5 อ้อยรันหลังข่าวมีนาคม) |

> *(หมายเหตุ: ประเด็น `world.economy.bondYield10Y` ของ `CA_DEBT_BRAKE` และรหัสจังหวัด `'MHS'` ในโมดูล `19_` ที่ผู้เชี่ยวชาญรอบ 2 ตรวจพบตรงกัน ถูกบันทึกไว้แล้วในรอบที่ 1 ภายใต้ `[R1-12]` และ `[R1-17]` จึงไม่นับซ้ำ)*

---

## 2. รายการข้อบกพร่องที่ยืนยันแล้ว (Confirmed Findings: P0 → P3)

### 🔴 ระดับ P0 — Critical

#### `[R2-01]` `[P0]` `[Fiscal / Precision]` เมกะโปรเจกต์ 12 โครงการและจัดซื้ออาวุธ 12 ระบบ "ฟรี 100%" บนหนี้สาธารณะ (อ่าน `gdpBillionThb` ที่ไม่มีอยู่จริง + `round1` ปัดทิ้งเป็น `0.0`)
- **ผู้พบ:** Macroeconomist (`ECO-01`) + Megaprojects Engineer (`MP-01`) + Red-Teamer (`ECON-03`) *(ยืนยันตรงกัน 3 ทีม)*
- **ตำแหน่ง:** `src/engine/15_megaprojects_spatial_engine.js:405-409`, `src/engine/19_defense_procurement_conflict.js:105-106`
- **ต้นเหตุ + หลักฐานรันจริง:**
  1. ทั้งสองโมดูลอ่าน `world.economy.gdpBillionThb` ซึ่ง **ไม่มีอยู่จริง** (ฟิลด์จริงคือ `gdpTrillionThb`) ทำให้ตัวหารค้างที่ `18500` ตลอดเกมแม้ GDP โตถึง `50.6T`
  2. ทั้งสองจุดเอาเศษหนี้รายเดือน/รายรายการ (`0.0038–0.0068 pp` สำหรับเมกะโปรเจกต์ทุกโครงการ, `0.0057–0.0297 pp` สำหรับอาวุธทั้ง 12 ระบบ) ไปครอบ `TH26.round1(publicDebtPct + debtBump)` ทันที เนื่องจากทุกตัว `< 0.05 pp` จึงโดนปัดทิ้งเป็น **`0.0 pp` ทุกเดือน**
  3. **ผลทดสอบจริง:** เปิด 3 เมกะโปรเจกต์ใหญ่สุดพร้อมกัน (`1,140` พันล้านบาท) แล้วเดินเครื่อง `stepMonthly`: `publicDebtPct` ขยับ `63.6 → 63.6 (delta = 0)`
- **ผลกระทบโดมิโน:** ลงทุนเมกะโปรเจกต์ `2.7 ล้านล้านบาท` และซื้ออาวุธได้ฟรีโดยไม่เสียดุลการคลัง ทำลาย trade-off ของเพดานหนี้ `70%/65%` และเครดิตเรตติ้งประเทศ
- **แนวทางแก้:** ใช้ `(world.economy.gdpTrillionThb || 18.5) * 1000` และสะสมเศษหนี้ลงตัวสะสมความละเอียดสูง (`pendingDebtDelta`) เพื่อนำไปบวกใน `stepEconomyMonthly` ก่อนปัดทศนิยม

---

#### `[R2-02]` `[P0]` `[Macro / Fiscal]` Clamp หนี้สาธารณะ `[42, 86]` ในโมดูล `11_` ทับ `[38, 92]` ทุกเดือน — ลบวิกฤตหนี้ `92% → 86%` หายไปในวันเดียว
- **ผู้พบ:** Economic Soak Red-Teamer (`ECON-01`) + Macroeconomist (`ECO-02`) + Energy/Clusters (`CLU-06`) *(ยืนยันตรงกัน 3 ทีม)*
- **ตำแหน่ง:** `src/engine/11_living_economy_clusters.js:225, 286` (ขัดกับ `06_economy_set_sme.js:253`, `15_:408`, และ `01_core_rng_bus.js:13-14` `TH26.LIMITS` ที่ไม่ถูกใช้)
- **ต้นเหตุ + หลักฐานรันจริง:** `stepLivingClustersMonthly` รันถัดจาก `stepEconomyMonthly` ทุกวันที่ 1 ของเดือน แล้ว clamp `eco.publicDebtPct` ด้วย `[42, 86]` ทันที ใน Scenario A (ตั้งหนี้ `92.0%` + `GOV_SUBORDINATE` + `VAT 7%`):
  - Tick `30 → 31`: หนี้สาธารณะถูกตัดดื้อๆ จาก **`92.0% → 86.0%` (`-6.0%` ในวันเดียว)** และเมื่อรวมกับ `fiscalAnchor` ที่ `06_:250` หนี้จึงไหลลงเองเหลือ `79.3%` และถูกอัปเกรดกลับเป็น `BBB` ทั้งที่นโยบายการคลังพังพินาศ
  - ฝั่งต่ำก็เหมือนกัน: หนี้ `39.0%` ถูกดีดกลับขึ้นมา `42.0%` ทันที
- **ผลกระทบโดมิโน:** วิกฤตหนี้สาธารณะระดับรุนแรง (`> 86%`) และการลดหนี้ต่ำกว่า `42%` ไม่มีวันเกิดขึ้นได้จริงในเกม
- **แนวทางแก้:** รวมศูนย์ clamp ทุกโมดูลให้ใช้ `TH26.LIMITS.DEBT_MIN / DEBT_MAX` ค่าเดียวกัน (เช่น `[38, 95]`) และปรับ `fiscalAnchor` (`06_:250`) ให้อ่อนลง/มีเงื่อนไขเมื่อหนี้สูงเกิน `75%`

---

### 🟠 ระดับ P1 — High

#### `[R2-03]` `[P1]` `[Monetary / Sign Inversion]` `botMandate = 'GOV_SUBORDINATE'` ไม่เชื่อม กนง. (`13_`) → เกิด Sign Inversion ขึ้นดอกเบี้ยสวนทาง + ความเป็นอิสระ ธปท. สูงขึ้น
- **ผู้พบ:** Structural Policy Economist (`TAX-01`) + Sovereign Analyst (`SOV-07`) + Red-Teamer (`ECON-04`) *(ยืนยันตรงกัน 3 ทีม)*
- **ตำแหน่ง:** `src/engine/18_sovereign_markets_reforms.js:210-216`, `src/engine/13_pillars_judiciary_bot.js:451-533`
- **ต้นเหตุ + หลักฐานรันจริง:** `runBotMpcDecision` ในโมดูล `13_` ไม่เคยอ่าน `world.policyRegimes.botMandate` (`0/20` seeds มีผลโหวตต่างกัน) แต่โมดูล `18_` ใส่ `inflationOffset +0.45` เข้าไป ทำให้ กนง. ที่ยังเป็นอิสระเต็มร้อยตอบโต้ด้วยการ **ขึ้นดอกเบี้ย `+1.00%`** และเพิ่ม `bot.independenceScore` ขึ้นเป็น **`96.0`** — ตรงข้ามกับการแทรกแซง ธปท. เพื่อกดดอกเบี้ยลงอย่างสิ้นเชิง
- **แนวทางแก้:** ต่อสาย `world.policyRegimes.botMandate` เข้า `runBotMpcDecision` (`13_:465-532`) ให้ `GOV_SUBORDINATE` กดคะแนน `HIKE_RATE`/หนุน `CUT_RATE` และจำกัดเพดาน `bot.independenceScore <= 45`

---

#### `[R2-04]` `[P1]` `[Paper Effect & Exploit]` `sovEff.agingRelief` เป็นโค้ดตาย 100% + ช่องโหว่กดสลับนโยบายปั๊มค่าฟรีไม่จำกัด (`retirementAge`, `gridAccessMode`, `carbonPricing`)
- **ผู้พบ:** `ECO-03`, `SOV-08`, `TAX-02`, `TAX-06`, `CLU-01`, `ECON-05` *(ยืนยันตรงกัน 5 ทีม!)*
- **ตำแหน่ง:** `18_sovereign_markets_reforms.js:144, 185-191, 232, 256-271`; `06_:196`; `11_:211, 222`; `13_:820-1016`; `14_:249, 260`
- **ต้นเหตุ + หลักฐานรันจริง:**
  1. `agingRelief` (`4.5` ที่อายุ 63, `9.0` ที่อายุ 65) ไม่มีไฟล์ใดใน `src/` อ่านไปใช้เลย และข้าราชการใน `13_` ยังเกษียณที่ `age >= 60` เหมือนเดิม
  2. `setPolicyRegime` ทำ mutation ครั้งเดียวแบบไม่สมมาตร:
     - กดสลับ `retirementAge` `60 ↔ 63` 10 รอบ → ลด `agingWorkforceStrain` ฟรี `-1.0`/รอบ (`42.7 → 32.7`)
     - กดสลับ `gridAccessMode` `FULL_DEREGULATED ↔ SINGLE_BUYER` 10 รอบ → หักกำไร `SOE_GRID` `-6.5B` ทุกรอบจนเจ๊งติดลบ (`+35.5B → -29.5B`) แถมโค้ดบรรทัด 267 อ้าง ID ผิดเป็น `'SOE_EGAT'` (ของจริงคือ `'SOE_GRID'`)
     - กดสลับ `carbonPricing` `CARBON_TAX_BORDER ↔ NONE` 10 รอบ → คูณ `pm25` ด้วย `0.90` ทุกรอบจนฝุ่นหายเกลี้ยง (`44 → 15.3`)
- **แนวทางแก้:** ลบ one-shot mutation ทั้ง 3 จุดใน `setPolicyRegime`, ใช้ `effectiveAging = Math.max(15, agingStrain - sovEff.agingRelief)` ใน `06_`/`11_`/`14_`, อ่าน `retirementAge` ใน `13_`, และใช้ structural offset ต่อเนื่องใน `11_:222` สำหรับ `SOE_GRID`

---

#### `[R2-05]` `[P1]` `[Markets / SET]` ผู้รับเหมา SET ที่ชนะเมกะโปรเจกต์เขียนลง `corp.stockPrice` ที่ไม่มีอยู่จริง (`NaN → 0`)
- **ผู้พบ:** Megaprojects Engineer (`MP-02`) + Red-Teamer (`ECON-02`)
- **ตำแหน่ง:** `src/engine/15_megaprojects_spatial_engine.js:290-297` (เทียบ `06_economy_set_sme.js:82, 132`)
- **ต้นเหตุ + หลักฐานรันจริง:** หุ้น SET ใช้ฟิลด์ `corp.price` ไม่ใช่ `corp.stockPrice` บรรทัด 294 ทำ `undefined * 1.045 = NaN → 0` สร้างฟิลด์ขยะ `stockPrice: 0` ส่วน `marketCapB` ที่บวกไว้ถูก `stepEconomyDaily` คำนวณทับทิ้งในวันถัดไป และไม่เพิ่ม `corp.govContractBoost`
- **แนวทางแก้:** ลบ `corp.stockPrice` แล้วเพิ่ม `corp.govContractBoost += 0.025` (และ/หรือดัน `corp.fairPrice *= 1.025`) ให้ระบบตลาดหุ้น `06_` ส่งผ่านราคาหุ้นจริง

---

#### `[R2-06]` `[P1]` `[Society / EventBus]` `world.society.unrest` เป็น `undefined` ทำ EIA `PUSH_THROUGH` ปัดความไม่สงบเป็น `0` + `POLICY_REGIME_CHANGED` ไร้ผลกระทบสังคม
- **ผู้พบ:** Megaprojects Engineer (`MP-03`) + Structural Policy Economist (`TAX-04`)
- **ตำแหน่ง:** `15_:434-443`, `18_:249-255, 281`, `09_:34-76, 425-441`, `07_:419-506`
- **ต้นเหตุ + หลักฐานรันจริง:** `createWorld()` ไม่เคยกำหนด `world.society.unrest` ทำให้ `clamp(undefined + 3.5, 0, 100)` ใน EIA `PUSH_THROUGH` กลายเป็น **`0`** และ `POLICY_REGIME_CHANGED` ไม่มี EventBus listener เลย ทำให้ขึ้น VAT 10% / เช่าที่ดิน 99 ปี / เกษียณ 65 ไม่กระทบความนิยม 8 กลุ่มประชาชน, ม็อบ, สื่อ, หรือหุ้น SET
- **แนวทางแก้:** กำหนดค่าเริ่มต้น `world.society.unrest = 18` ใน `createWorld()` + decay ใน `07_`, เพิ่มผลลบ `pr.approval`/`pr.unrest` บน `routeProvs` ตอน `PUSH_THROUGH`, และเพิ่ม listener `POLICY_REGIME_CHANGED` ใน `registerBusHandlers()`

---

#### `[R2-07]` `[P1]` `[Climate / Loop Order]` เมกะโปรเจกต์กันน้ำท่วม/ภัยแล้งรันทีหลัง `08_`/`11_` แถมรั่วไปปกป้องทั้ง 77 จังหวัด
- **ผู้พบ:** `MP-04`, `CLU-04`, `GTC-01`, `ECON-08` *(ยืนยันตรงกัน 4 ทีม)*
- **ตำแหน่ง:** `09_:575-584`, `08_:109-146`, `11_:130-137`, `15_:334-335, 376-387`
- **ต้นเหตุ + หลักฐานรันจริง:** `Megaprojects.stepMonthly` (`09_:584`) รัน **หลัง** `08_` คำนวณ `floodIndex`/`droughtIndex` และ **หลัง** `11_` หักความเสียหายพืช/ท่องเที่ยว ทำให้เดือนที่เกิดภัยพิบัติจริง `floodIndex` และ `riceHealth` ไม่ได้รับผลช่วยเลย อีกทั้ง `15_:381` ใช้ตัวหาร `140` (18% เหลือ 12.86%) และหักลดให้ทั้ง 77 จังหวัดจนเขื่อนเจ้าพระยากันน้ำท่วมปัตตานี-นราธิวาสในเดือนธันวาคมได้
- **แนวทางแก้:** ย้ายการหักลดน้ำท่วม/แล้งจากเมกะโปรเจกต์เข้าไปคำนวณ **ภายใน** `08_external_world_climate.js:111, 119` ก่อนสรุป `floodIndex`/`droughtIndex` และจำกัดขอบเขตตามลุ่มน้ำ/`routeProvs` ของแต่ละโครงการ

---

#### `[R2-08]` `[P1]` `[Climate / Policy]` `CARBON_TAX_BORDER` โดนลบผลลด PM2.5 เดือนถัดไป & `CLEAN_AIR_ACT` `pm25Reduction`/`agriCost` เป็นฟิลด์ตาย
- **ผู้พบ:** Structural Policy Economist (`TAX-05`) + Geopolitics & Climate (`GTC-02`)
- **ตำแหน่ง:** `18_:256-260`, `08_:32, 98-105`, `04_:104-111, 699-733`
- **ต้นเหตุ + หลักฐานรันจริง:** `08_:98-105` คำนวณ `pr.pm25` ใหม่จากศูนย์ทุกวันที่ 1 ของเดือนโดยไม่เคยอ่าน `carbonPricing` หรือ `CLEAN_AIR_ACT.pm25Reduction` (Probe B: เดือนกุมภาพันธ์ `CMI.pm25 = 93` และ `peakPm25 = 123` เท่ากันเป๊ะทั้งโลกที่มีและไม่มี `CARBON_TAX_BORDER`) และเหตุการณ์ `EU_CBAM_PRESSURE` ยังหักส่งออก `-8` เต็มจำนวนแม้ใช้ `CARBON_TAX_BORDER` แล้ว
- **แนวทางแก้:** ผูกตัวคูณลด PM2.5 ถาวรจาก `carbonPricing` และ flag `cleanAirActPassed` ใน `08_:101` และลดความเสียหาย `EU_CBAM_PRESSURE` ลง 75% เมื่อใช้ `CARBON_TAX_BORDER`

---

#### `[R2-09]` `[P1]` `[Climate / Soft Power]` กิ่งบวก "สงกรานต์บูม Soft Power + GDP" ตายสนิท (`0 / 125` ปี) จากอคติค่าสูงสุด 9 จังหวัดของ `peakPm25`
- **ผู้พบ:** Energy & Clusters Analyst (`CLU-02`)
- **ตำแหน่ง:** `11_living_economy_clusters.js:190-201`, `08_external_world_climate.js:97-106`
- **ต้นเหตุ + หลักฐานรันจริง:** `11_:192` เช็ค `world.climate.peakPm25 > 105` ซึ่งเป็นค่า **max ของ 9 จังหวัดภาคเหนือตอนบน** ทำให้โอกาสทะลุ 105 สูงกว่า 98% ทุกปี (5 seeds × 25 ปี = **125/125 ปีติดฝุ่น, 0/125 ปีสงกรานต์ปัง**) ทำให้ `CMI` โดนทุบ `-12` ทุกเมษายนและกิ่ง `else` (`+1.5 softPower`, `+0.12 GDP`) ไม่เคยทำงานเลย
- **แนวทางแก้:** ใช้ `provinceById.CMI.pm25` หรือค่าเฉลี่ยภาคเหนือตอนบนแทน `peakPm25` พร้อมปรับเกณฑ์ให้สมจริงและให้ `sugarcaneBurningBanned` ช่วยลดฝุ่นเมษายนด้วย

---

#### `[R2-10]` `[P1]` `[Spatial Economy]` 5 ฮับท่องเที่ยว (`tourismHubs`) เป็นตัวเลขประดับ 100% + ภูเก็ต (`PKT`) ไม่รับผลน้ำท่วมภาคใต้
- **ผู้พบ:** Energy & Clusters Analyst (`CLU-03`) + Geopolitics & Climate (`GTC-05`)
- **ตำแหน่ง:** `11_living_economy_clusters.js:169-181`, `06_economy_set_sme.js:118, 214, 291, 325-336`
- **ต้นเหตุ:** ไม่มีการอ่าน `world.clusters.tourismHubs` ใน GDP (`06_`), GPP รายจังหวัด (`06_`), หุ้นกลุ่ม `TOURISM` (`06_`), หรือกำไร `SOE_AERO` (`11_`) เลย (ทุกจุดไปอ่านแค่ `ext.tourismIndex` ภาพรวม) และ `PKT` บรรทัด 178 ลืมใส่ `pktFlood` ทั้งที่คอมเมนต์ระบุว่าน้ำท่วมใต้กระทบสมุย/ภูเก็ต
- **แนวทางแก้:** ส่งค่าเฉลี่ย/ส่วนต่าง `tourismHubs` เข้า `06_:214`, `SOE_AERO`, และ GPP ของ 5 จังหวัดฮับท่องเที่ยว พร้อมเพิ่ม `pktFlood` ใน `11_:178`

---

#### `[R2-11]` `[P1]` `[Fiscal / Save Integrity]` `avgDebtCouponPct` ติด Deadband `±24 bps` จาก `round2` + `sovereign.lastRatingTick` ที่ไม่ถูก sanitize แช่แข็งเครดิตเรตติ้งถาวรได้
- **ผู้พบ:** Macroeconomist (`ECO-04`) + Sovereign Bond Analyst (`SOV-02`, `SOV-03`)
- **ตำแหน่ง:** `06_economy_set_sme.js:245-246`, `09_world_gen_loop_save.js:863-870`, `18_:108-121, 319`
- **ต้นเหตุ + หลักฐานรันจริง:**
  1. สูตร `avgDebtCouponPct * 0.98 + newIssueYield * 0.02` มี step `0.02 × gap` → หาก `|gap| < 0.25%` (`25 bps`) จะขยับ `< 0.005` แล้วโดน `TH26.round2` ปัดกลับที่เดิมตลอดกาล (ทดสอบ 60 เดือนที่ `2.65%` vs `2.89%`: ค้างที่ `2.65%` ไม่ขยับเลย)
  2. `deserializeWorld` ไม่ sanitize `sv.lastRatingTick` และ `sv.history` → หากค่าเป็น string หรือตัวเลขอนาคต `world.tick - lastRatingTick >= 90` จะเป็น `false` ถาวร (Probe 6: ผ่านไป +500 วัน เรตติ้งไม่ประเมินอีกเลย)
- **แนวทางแก้:** เก็บ `avgDebtCouponPct` เป็น `round4` ภายในเอนจิน (แสดง 2 ตำแหน่งเฉพาะใน `ui.js`), และ clamp/sanitize `lastRatingTick` (`0..w.tick`) กับ `sv.history`/`yieldHistory` ใน `deserializeWorld`

---

#### `[R2-12]` `[P1]` `[Autonomy & Global Link]` `POLICY_REGIME_SHIFT` ไร้น้ำหนักอุดมการณ์ (5 ตัวเลือกตาย 0% ใน 100 ปี + นายกฯ คนเดิมกลับลำเอง) & ช็อกโลกไม่ส่งถึงตลาดพันธบัตร (`18_`)
- **ผู้พบ:** Structural Policy Economist (`TAX-03`) + Geopolitics & Climate (`GTC-04`)
- **ตำแหน่ง:** `18_sovereign_markets_reforms.js:286-378, 380-419`, `08_external_world_climate.js:20-39`
- **ต้นเหตุ + หลักฐานรันจริง:**
  1. ใน 5 seeds × 20 ปี (`120` การประเมิน, `32` ครั้งผ่าน) 5 ตัวเลือก (`vatRatePct=10`, `CARBON_TAX_BORDER`, `STRICT_7`, `foreignLeaseYears=99`, `GROWTH_DUAL`) เกิด **0%**, `evaluateOptions` ไม่ส่ง `axis` อุดมการณ์เลย ทำให้นายกฯ สายปฏิรูปคนเดิมขึ้นอายุเกษียณ `63→65` แล้วปีถัดมากดลดกลับ `65→63` เอง หรือไปสั่ง `GOV_SUBORDINATE`
  2. `stepSovereignMonthly` ไม่เคยอ่าน `world.external` (`globalGrowthPct`, `oilPriceUsd`) ทำให้วิกฤตเศรษฐกิจโลก `-1.5%` / น้ำมัน `$142` ไม่ขยับ Yield 10Y หรือเงินทุนต่างชาติเลยแม้แต่ `0.01%` (และ `EXTERNAL_EVENTS` มี `US_FED_CUT` แต่ไม่มี `US_FED_HIKE`)
- **แนวทางแก้:** เปลี่ยน cascade ใน `18_:391-407` เป็น candidate pool ที่ให้คะแนนตามแรงกดดัน + `axis` อุดมการณ์ 6 แกนของนายกฯ; เพิ่มตัวแปร Global Risk/Fed Rate เข้า `18_:300-313` และเพิ่ม `US_FED_HIKE` ใน `08_`

---

### 🟡 ระดับ P2 — Medium

#### `[R2-13]` `[P2]` `[Bond Pricing & Rating]` Yield Curve กลับหัวเรื้อรังที่ `A+`/`AA`, `AAA`/`AA+` ไม่มีวันถึง (`min=2`), ลำดับคำนวณ Yield ก่อน Upgrade, และ `bidToCover`/`foreignHoldingPct` เป็นตัวเลขประดับ
- **ผู้พบ:** Sovereign Bond Analyst (`SOV-04`, `SOV-05`, `SOV-06`)
- **ตำแหน่ง:** `18_sovereign_markets_reforms.js:11, 291-313, 335, 341-368`
- **ต้นเหตุ:** (1) สูตร `(rIdx - 7) * 0.34` เชิงเส้นทำให้ที่ `AA` Yield 10Y ต่ำกว่าดอกเบี้ยนโยบาย `-111 bps` และขาดเทอมเงินเฟ้อ + พ.ร.ก. ฉุกเฉิน; (2) บรรทัด 335 clamp `desiredIdx` ต่ำสุดที่ `2` (`AA`) ทำให้ `AAA`/`AA+` ตาย; (3) คำนวณ Yield ก่อนประเมิน Rating ทำให้เดือนที่อัปเกรดบันทึก Yield เก่าลงข่าว; (4) `bidToCover` (floor `1.10x` ไม่เคยประมูลล่ม `< 1.0x`) และ `foreignHoldingPct` ไม่ป้อนกลับเข้า Yield/FDI/SET เลย
- **แนวทางแก้:** ใช้ตาราง spread แบบไม่สมมาตร (ให้ `BB+` กระโดดแรงและ `A+`/`AA` ยังมี term premium บวก), ย้ายประเมิน Rating ขึ้นก่อนคำนวณ Yield, เปิดทาง `AAA`/`AA+`, และเชื่อม `bidToCover < 1.50` / `foreignHoldingPct` เข้า Yield/FDI

---

#### `[R2-14]` `[P2]` `[Fiscal / SOE]` SOE ตัดหนี้สาธารณะเป็นหน้าผา `round1` (`128B → 0.00` vs `129B → -0.10%/ด.`) & 6 รัฐวิสาหกิจไม่เชื่อมข้อมูลสายงานจริง
- **ผู้พบ:** Macroeconomist (`ECO-05`) + Energy & Clusters (`CLU-06`)
- **ตำแหน่ง:** `11_living_economy_clusters.js:214-225`
- **ต้นเหตุ:** สูตร `round1(debt - (totalSoeProfitB - 45) * 0.0006)` เกิด cliff ที่ `128B` (`0.00`) → `129B` (`-0.10%/เดือน = -1.2%/ปี` ใหญ่กว่าสูตรจริง +63%), และกำไร 6 รัฐวิสาหกิจไม่รับผลน้ำมัน (`SOE_OIL`), ค่าไฟ/เปิดเสรีสายส่ง (`SOE_GRID`), ท่องเที่ยว (`SOE_AERO`), หรือดอกเบี้ย (`SOE_BANK`)
- **แนวทางแก้:** ย้ายเงินนำส่งรัฐวิสาหกิจไปรวมใน `primaryBalanceDelta` ของ `06_:249` ก่อนปัดทศนิยม และเพิ่มตัวขับเคลื่อนเฉพาะกลุ่มให้แต่ละ SOE

---

#### `[R2-15]` `[P2]` `[SET Market]` `c.profitMarginPct` ของหุ้น SET ทั้ง 22 บริษัทถูกคำนวณทุกเดือนแต่ไม่เคยถูกอ่านไปใช้ที่ไหนเลย
- **ผู้พบ:** Macroeconomist (`ECO-06`)
- **ตำแหน่ง:** `src/engine/06_economy_set_sme.js:89, 282-295`
- **ต้นเหตุ:** คำนวณ `marginTarget` ที่รับผลค่าไฟ Ft ทุกเดือน แต่ไม่มีการส่งเข้า `fairPrice`, `targetPrice`, หรือแสดงในตารางหุ้นของ `src/ui.js`
- **แนวทางแก้:** ผูก `(c.profitMarginPct - 12.5) * 0.004` เข้า `fairPrice`/`secMult` และแสดงคอลัมน์อัตรากำไรในหน้าตลาดหุ้น

---

#### `[R2-16]` `[P2]` `[Accounting / Init]` เดือนแรก (Ticks 0–30) ยอดรวม GPP 77 จังหวัดเพี้ยนจาก GDP ประเทศสูงสุด `-7.66%` (`-1,492B`) และ `avgDebtCouponPct`/`baseGppShare` เป็น `undefined`
- **ผู้พบ:** Macroeconomist (`ECO-07`) + Red-Teamer (`ECON-07`)
- **ตำแหน่ง:** `09_world_gen_loop_save.js:232, 400`, `06_economy_set_sme.js:242-244, 309-343`
- **แนวทางแก้:** กำหนด `eco.avgDebtCouponPct = 2.65`, คำนวณ `baseGppShare`, และ normalize `provinces[i].gppB` ให้ตรง `gdpTrillionThb * 1000` ตั้งแต่ใน `createWorld()`

---

#### `[R2-17]` `[P2]` `[Agriculture]` ภัยพิบัติเกษตรทำให้ชาวนา "พอใจขึ้น" (`+1.50` ในเดือนเดียว) & ผลไม้ภาคตะวันออกไม่รับผลภัยแล้ง/น้ำท่วม
- **ผู้พบ:** Energy & Clusters (`CLU-05`)
- **ตำแหน่ง:** `11_living_economy_clusters.js:134-154`
- **ต้นเหตุ:** เมื่อภัยแล้ง/น้ำท่วมทำลายผลผลิต (`health` เหลือ `22`) ของขาดตลาดทำให้ `priceIdx` พุ่งเป็น `135` แล้วบรรทัด 152 เอาแค่ `avgCropPrice - 100` ไปบวกความนิยมชาวนา (`48.3 → 49.8`) โดยไม่คูณปริมาณผลผลิต ส่วน `crops.fruit.health` ไม่มีเทอมน้ำท่วม/ภัยแล้งเลย
- **แนวทางแก้:** ใช้ดัชนีรายได้เกษตรกร `(cr.health / 65) * (cr.priceIdx / 100) - 1` แทนราคาอย่างเดียว และเชื่อม `droughtSeverity`/`floodSeverity` ของ `FRUIT_EAST` เข้า `crops.fruit.health`

---

#### `[R2-18]` `[P2]` `[Megaprojects Governance]` บัญชี Overrun ทำ `spentB < budgetB`, `mp.cancelled` ตาย 0%, ละเลย `CA_DEBT_BRAKE`, และไม่มี Hook ตรวจสินบนจัดซื้อจัดจ้าง
- **ผู้พบ:** Megaprojects Engineer (`MP-05`, `MP-06`, `MP-07`) + Red-Teamer (`ECON-06`)
- **ตำแหน่ง:** `15_megaprojects_spatial_engine.js:208, 308, 333, 401-402, 469`, `09_:34-76`
- **ต้นเหตุ:** (1) `monthlyBudget` ไม่เฉลี่ยงบที่บานปลายลงเดือนที่เหลือ ทำให้ 7/12 โครงการจบโดย `spentB < budgetB`; (2) `mp.cancelled` ไม่มีโค้ดเขียน; (3) `MEGAPROJECT_LAUNCHED` ไม่มี listener ตรวจสินบน (`checkProjectKickback`) ทำให้ overruns จากคดีทุจริตเกิด `0` ครั้ง; (4) autonomous launch เช็ค `debt >= 75` แทน `constitutionalDebtCeilingPct`; (5) `structuralGdpBoost` ตัดเพดานที่ `0.85%` จากผลรวม `1.58%` (ตัดโครงการ 7–12 ทิ้งเกือบครึ่ง)
- **แนวทางแก้:** เฉลี่ยงบคงเหลือ `(budgetB - spentB) / remainingMonths`, ผูก `MEGAPROJECT_LAUNCHED` เข้า `checkProjectKickback`, ใช้ `debtCeiling` ใน launch guard, และปรับเพดาน/เงื่อนไขยกเลิกให้สมจริง

---

#### `[R2-19]` `[P2]` `[Climate & Geopolitics]` 8 จังหวัด (รวมจันทบุรี/ตราด) น้ำไม่เคยท่วม, 6 ขั้วโลกถูกดึงเข้า `68` เท่ากัน, `PROTECTIVE` ไม่ลดสินค้าราคาถูกจีน, และ `softPowerIndex` ติดเพดาน `94.0`
- **ผู้พบ:** Geopolitics & Climate (`GTC-05`, `GTC-06`) + Structural Policy (`TAX-07`) + Red-Teamer (`ECON-08`)
- **ตำแหน่ง:** `08_:11-44, 64, 78, 108-136`, `12_:95`, `19_:95-101`
- **ต้นเหตุ:** (1) `FLOOD_BASINS_UPPER` ตกหล่น 5 ลุ่มน้ำ (`EAST_COAST`, `SAKAEKRANG`, `SALWEEN`, `PHETCHABURI`, `WEST_COAST` = 8 จังหวัด รวมจันทบุรี-ตราด) และมรสุมใต้โดนหาร `/ 77` จนต่ำกว่าเกณฑ์แจ้งเตือน `5.5`; (2) `08_:78` ดึงทุกขั้วเข้า `68` แทน `baseRelation` ของแต่ละขั้ว และ `EXTERNAL_EVENTS` เอียงบวก FDI/ท่องเที่ยว (`+61`/`+43`) โดย `nonAlignedVendors.RUS` มีแต่ขึ้นไม่มีลง; (3) `tradeTariffMode = 'PROTECTIVE'` ไม่ลด `cheapImportPressure`; (4) พ.ร.บ. Soft Power ออกซ้ำได้บวก `+8.0` ถึง 15 รอบจน `softPowerIndex` ติดเพดาน `94.0`
- **แนวทางแก้:** เพิ่ม 5 ลุ่มน้ำที่ตกหล่น + เกณฑ์น้ำท่วมภาคใต้แยกภูมิภาค, ดึงขั้วโลกเข้า `baseRelation` ของตัวเอง + เพิ่มช็อกลบ/สมดุลอาวุธ, เชื่อม `cheapImportOffset` เข้า `08_:64`, และจำกัดการออกซ้ำของ พ.ร.บ. Soft Power

---

### 🟢 ระดับ P3 — Low

#### `[R2-20]` `[P3]` `[Polish & Hygiene]` กลุ่มงานปรับความเรียบร้อยรอบที่ 2
- **ตำแหน่ง & ประเด็น:**
  1. `06_:278`: Hardcode `"ศึกเพดานหนี้ 70%!"` ในกิ่ง `EXPAND` แม้ `CA_DEBT_BRAKE` ลดเพดานเป็น `65%` (แก้เป็น `${debtCeiling}%`)
  2. `06_:249`: ไม่มีฟิลด์ `eco.fiscalDeficitPct` สำหรับ UI/Telemetry, และ EventBus shocks ต่อ `setIndex` ไม่ได้อัปเดต `setChangePct`
  3. `06_:300`: Fallback BoT `world.tick % 60 === 0` ใน monthly hook ทำงานแค่ 1 ครั้งใน 4 ปี (เปลี่ยนเป็น `dt.month % 2 === 0`)
  4. `11_:91` & `09_:1116`: `clusters.structuralFtOffset` เริ่มเป็น `undefined` และไม่ถูก sanitize ใน `deserializeWorld`
  5. `18_:146-154` & `ui.js:1145-1151`: VAT ขึ้นเงินเฟ้อถาวรตลอดกาล (ควรเป็น shock 12 เดือน) และหน้า Sovereign UI ซ่อน 3 ช่อง (`inflationOffset`, `smeOffset`, `agingRelief`)
  6. `11_:159-167` & `08_:160`: ฝุ่นเผาอ้อยรันหลังข่าว PM2.5 เดือนมีนาคม และ `STOP_CANE_BURNING` ไม่ช่วยลดฝุ่นเผาข้าวโพดภาคเหนือตอนบน

---

## 3. สิ่งที่ตรวจสอบแล้วว่าสะอาดสมบูรณ์ (Verified Clean in Round 2)
- **30Y Economic Soak Telemetry (5 Seeds × 30Y = 1,825 เดือน):** `0` `NaN`/`Infinity` หลัง tick 31, หุ้น SET 22 บริษัทไม่มีบริษัทราคาตาย (`min 11.79`) หรือทะลุเพดาน (`max 524.82`), `SET / TotalCap` คุมใน `0.90x–0.99x`, ว่างงานเคารพพื้น `>= 0.85%`
- **Single-Spot Debt Interest Transmission (`06_:241-254`):** ยืนยันว่า `world.sovereign.bondYield10YPct` เข้าสู่สูตรหนี้สาธารณะเพียงจุดเดียว ไม่มีการนับดอกเบี้ยซ้ำซ้อน
- **Catalog & Province ID Integrity:** `CLUSTER_PROVINCES` ทั้ง 32 รหัส และ `MEGAPROJECT_CATALOG` ทั้ง 12 เส้นทาง ใช้รหัสจังหวัดถูกต้อง 100%, `sum(baseGppShare) === 1.000000000000`, `0/750` SOE CEO zombies, และ Ft 4 เดือนทำงานครบทั้ง 3 กิ่ง (`RAISE 20 / SUBSIDIZE 79 / SYMMETRIC_RELIEF 22`)
