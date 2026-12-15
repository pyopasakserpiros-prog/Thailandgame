# THAILAND 2026 — แผนแม่บทการพัฒนาและยกระดับระบบฉบับสมบูรณ์ (`v0.5.1` → `v1.0.0`)

- **อ้างอิงฐานซอร์สโค้ด:** `THAILAND 2026 v0.5.0` (`src/engine/01_core_rng_bus.js` – `14_regulators_welfare_lobby.js`, `src/ui.js`, `tools/*`, `tests/*`)
- **เอกสารฐานข้อมูล:** [THAILAND_2026_v0.5.0_Second_Pass_Master_Audit_and_Blueprint_CrossCheck.md](file:///data/data/com.termux/files/home/AGY/workspaces/Thailandgame/ideas/THAILAND_2026_v0.5.0_Second_Pass_Master_Audit_and_Blueprint_CrossCheck.md), รายงาน Audit PDF 6 ฉบับ, และเอกสารพิมพ์เขียว 13 ไฟล์ใน `ideas/`
- **สถานะปัจจุบัน:** `167/167 PASS, 0 FAIL` (`ESLint 0 errors`) — **ตรวจพบ False-Pass และบั๊ก P0/P1/P2 ที่ต้องเก็บกวาดก่อนขยายระบบ**
- **สถานะเอกสารนี้:** แผนแม่บทสำหรับอนุมัติก่อนลงมือพัฒนา Milestone 1 (`v0.5.1`) — ยังไม่มีการแก้ไขโค้ดเกม

---

## ส่วนที่ 1: เป้าหมายเชิงวิศวกรรมและกฎเหล็กที่ไม่ยอมผ่อนปรน (Engineering North Star & 7 Architecture Locks)

ตลอดการพัฒนาทั้ง 7 Milestones (`v0.5.1` → `v1.0.0`) ทุกแพตช์ต้องผ่านกฎเหล็ก 7 ข้อนี้ 100% โดยไม่มีข้อยกเว้น:

1. **Zero `Math.random()` & 100% Bit-Exact Save/Load Determinism:**
   - ห้ามใช้ `Math.random()` ใน `src/*` และ `index.html` โดยเด็ดขาด ทุกการสุ่มต้องเรียก `TH26.SeededRNG`
   - `serializeWorld(deserializeWorld(serializeWorld(w)))` ต้องตรงกันทุกตัวอักษร (`exactJson: json === json2`) และการรัน `+1,000 วัน` หลัง Load ต้องตรงกับ Live World แบบ Bit-Exact
   - เมื่อโหลดไฟล์เซฟเก่า (`v0.5.0`) ใน `deserializeWorld()` ห้ามใช้ `w.rngState` เดิมไปสุ่มค่า Migration (ให้ใช้ค่า Default คงที่หรือ `tmpRng` แยกต่างหาก)
2. **Canonical Limits & Schema (`TH26.LIMITS`):**
   - รวมศูนย์เพดานตัวเลขทั้งหมดไว้ที่ `TH26.LIMITS` ใน `01_core_rng_bus.js` (`SET_MIN`, `SET_MAX`, `DEBT_MIN`, `DEBT_MAX`, `FAIR_PRICE_MAX`, `TARGET_PRICE_MAX`) ห้าม Hardcode ตัวเลข Clamp ต่างกันข้ามโมดูลอีกเด็ดขาด (ปิดต้นตอ `BUG-01` และ Trap #7)
3. **Immutable Structural Invariants:**
   - ครบ `77` จังหวัดจริง, `400` สส.เขต (`TH26.PROVINCE_CATALOG[i].seats` ห้ามแก้ไขเด็ดขาด!), สส. รวม `500` ที่นั่งเป๊ะเสมอ, สว. `200` คน (`20` กลุ่มอาชีพ), ครม. `20` กระทรวง, `22` บริษัทในตลาดหุ้น SET, `8` กลุ่มประชาชน, **6 ขั้วมหาอำนาจโลก** (`USA, CHN, JPN_KOR, EU, ME, ASEAN`), และ build เป็น `index.html` ไฟล์เดียวทำงานแบบ Offline 100%
4. **100% Human Core & Thai-First UI:**
   - ตัวละครสำคัญทุกตำแหน่ง (นายกฯ, รัฐมนตรี, ผบ.เหล่าทัพ, ตุลาการ, องค์กรอิสระ, หัวหน้ามุ้ง) ต้องตัดสินใจผ่าน `TH26.Mind.evaluateOptions()` พร้อมเหตุผล `reasonTh` เสมอ ห้ามใช้ Flat Probability
   - ข้อความบนหน้าจอต้องเป็นภาษาไทย 100% ห้ามมี Raw English Enum ID (`JPN_KOR`, `OCCUPATIONAL_20_GROUPS`, `TCCT`, `SENATE_CONFIRM_AG` ฯลฯ) หลุดหน้าจอ
   - ห้ามมี `style="width:..."` ที่ไม่ครอบด้วย `pct(...)`, และทุกฟิลด์ใน `deserializeWorld()` ต้องผ่าน `sanitizeStr`, `safeId`, `safeNum`, `safePct`
5. **Strict Fictional Identity (`AGENTS.md` §1.2):**
   - ห้ามนำชื่อจริงของบริษัทอาวุธไทย เรือรบ ดาวเทียม หรือหน่วยงานรัฐ/รัฐวิสาหกิจจริงจากพิมพ์เขียวลงซอร์สโค้ดโดยตรง ต้องใช้ตารางแปลงชื่อสมมติไทยแท้ 100% ดังนี้:

| ชื่อจริงในพิมพ์เขียว (`ideas/*`) | ชื่อสมมติมาตรฐานสำหรับเขียนโค้ด (`src/*`) |
| :--- | :--- |
| `Chaiseri` (AWAV / First Win) | `ชัยสิทธิ์ดีเฟนส์ (Chaisit Defense)` — ยานเกราะล้อยาง `CST-AW8` |
| `Marsun` (OPV / อู่เรือไทย) | `อู่ต่อเรือมหรรณพ (Mahanop Shipyard)` — เรือตรวจการณ์ `MNP-OPV` |
| `ร.ล. ภูมิพลอดุลยเดช` | `เรือหลวงสุวรรณภูมิ (เรือฟริเกตชั้นบูรพา)` / เรือธงฟริเกตสยาม |
| `THEOS-2 / THEOS-3` | `ดาวเทียมสุวรรณภูมิ (SVB-2 / SVB-3)` |
| `GISTDA` | `สำนักงานเทคโนโลยีอวกาศแห่งชาติ (สทอ. / NSTA)` |
| `EGAT` | `SOE_GRID` (`การไฟฟ้าฝ่ายผลิตสยาม — กฟส.`) ตาม `11_living_economy_clusters.js` |
| `AOT` | `SOE_AERO` (`ท่าอากาศยานสยาม`) ตาม `11_living_economy_clusters.js` |
| `DTI` (สถาบันเทคโนโลยีป้องกันประเทศ) | `สถาบันวิจัยยุทธศาสตร์และอาวุธแห่งชาติ (สวอ.)` |

6. **Sub-Tab UI & Mobile `360px+` Discipline:**
   - คงแถบเมนูหลักบนสุดไว้ที่ **15 แท็บเท่าเดิม** (ไม่เพิ่มแท็บระดับบนให้ล้นจอมือถือ 360px) โดยจัดระบบใหม่ทั้งหมด (`v0.6.0–v1.0.0`) เป็น **Sub-Tabs (แท็บย่อย)** ภายในแท็บหลักที่เกี่ยวข้อง
   - ปุ่มทดลองใน `Edit Hub` จัดหมวดหมู่พับเก็บได้ด้วย `<details>/<summary>`, หน่วงเวลา `saveAutosave()` ด้วย throttle, และวาดเส้น SVG บนแผนที่ให้อยู่ใต้กรอบขยาย กทม.-ปริมณฑล (`BMR Inset`) เสมอ
7. **Standard Per-Patch Verification Protocol:**
   - ทุก Milestone ต้องผ่าน `npm run verify:full` (`build` + `check` + ทุก test suites + `ui-smoke` + `long-run` + `lint`) โดย `0 FAIL, 0 ESLint errors`, มีชุดทดสอบเฉพาะของแพตช์ใหม่, อัปเดต `CHECKPOINT.md`, สร้าง `PATCH_REPORTS/vX.Y.Z_PATCH_REPORT.md` และ commit/push สะอาดบน `main`

---

## ส่วนที่ 2: แผนผังภาพรวม 7 Milestones (`v0.5.1` → `v1.0.0`) และ Dependency Graph

```mermaid
flowchart TD
  M1["v0.5.1: Critical Bug Sweep, Test Integrity & UX Polish"] --> M2["v0.5.2: Human Core v4.0, Quantitative Realism, Term Rotation & Calendar Engine"]
  M2 --> M3["v0.6.0: Constitutional Politics & 77-Province Referendum (16)"]
  M3 --> M4["v0.7.0: Party Factions, Coalition MOU & Promise Tracker (17)"]
  M4 --> M5["v0.8.0: Multi-Year Spatial Megaprojects Engine (15)"]
  M5 --> M6["v0.9.0: Sovereign Bond Yield, Credit Rating & 8 Policy Regimes (18)"]
  M6 --> M7["v1.0.0: Defense & 99 Arms (19) + Space & Cyber (20) + Creative Observer UX"]
```

| Milestone | เวอร์ชัน | ธีมหลัก (Theme) | ไฟล์เป้าหมายหลัก | บั๊ก/พิมพ์เขียวที่ปิดงาน | ชุดทดสอบใหม่ | ความเสี่ยง |
| :---: | :---: | :--- | :--- | :--- | :--- | :---: |
| **M1** | `v0.5.1` | กวาดล้างบั๊ก P0/P1, อุดช่องโหว่ Save, ซ่อม False-Pass Tests & UX | `01,03,04,05,06,07,08,09,10,13,14`, `ui.js`, `tools/*`, `tests/*` | `BUG-01..09`, `UI-01/02`, `INST-02/04/05`, `NEW-01..19` | `tests/v051_hardening.js` | **ต่ำ-กลาง** |
| **M2** | `v0.5.2` | Human Core v4.0, สมการมหภาค/เลือกตั้ง, วาระสถาบัน & ปฏิทินจริง | `01,03,04,05,06,07,08,09,10,11,12,13,14`, `ui.js`, `tests/*` | Audit PDFs #2–#6 + `BUG-10..12`, `INST-01/03/06/07`, `EXT-01`, `CLU-01/02`, `NEW-20` + Pre-Expansion Hooks | `tests/v052_realism.js` | **กลาง-สูง** |
| **M3** | `v0.6.0` | แก้ รธน. 3 ด่าน, ศาล รธน., ประชามติ 77 จังหวัด & MMP/ผู้ว่าฯ 15 จว. | `16_constitutional_politics.js`, `04,05,09`, `ui.js` | `Master_Expansion` §3 + `02.md` | `tests/v060_constitution.js` | **กลาง** |
| **M4** | `v0.7.0` | มุ้งการเมืองในพรรค, สัตยาบัน MOU, จับผิดสัญญา 1.6x & งบพื้นที่ | `17_party_factions_promises.js`, `03,04,05,07,09`, `ui.js` | `Master_Expansion` §4 + `03.md` | `tests/v070_factions_promises.js` | **กลาง** |
| **M5** | `v0.8.0` | เมกะโปรเจกต์หลายปี (EIA→ประมูล→ก่อสร้าง→ศาลปกครอง/ตอม่อร้าง) | `15_megaprojects_spatial_engine.js`, `06,07,09,13`, `ui.js` | `Master_Expansion` §2 + `01.md` | `tests/v080_megaprojects.js` | **กลาง** |
| **M6** | `v0.9.0` | เครดิตเรตติ้งประเทศ, ยีลด์พันธบัตร 10 ปี & 8 คันโยกนโยบายพลิกขั้ว | `18_sovereign_markets_reforms.js`, `06,08,09,11,13,14`, `ui.js` | `Master_Expansion` §5 + `04.md` | `tests/v090_sovereign_regimes.js` | **กลาง-สูง** |
| **M7** | `v1.0.0` | กลาโหม-อาวุธ 99 รุ่น (`19`), อวกาศ-ไซเบอร์ (`20`) & Observer UX (`Creative`) | `19_defense_...js`, `20_space_...js`, `06,08,09,10,13`, `ui.js` | `Defense` + `Vol1..4` + `Space/Cyber` + `Creative` (ทำเนียบนายกฯ/ผังใยอำนาจ SVG/พ.ร.ก. 14 วัน) | `tests/v100_defense_space_full.js` | **สูง** |

---

## ส่วนที่ 3: รายละเอียดเชิงวิศวกรรม Milestone 1 — `v0.5.1` (*พร้อมเริ่มทำเป็นแพตช์แรกทันทีหลังอนุมัติ*)

**เป้าหมาย:** แก้ไขบั๊ก P0/P1, ปิดช่องโหว่ `deserializeWorld()`, ล้าง False-Pass ในชุดทดสอบ และยกระดับ UX ให้ฐาน `v0.5.x` ไร้รอยรั่ว 100% โดย **ยังไม่เปลี่ยนสมการสมดุลมหภาคหรือระบบรอบเวลา `tick % 30`**

### Track 1A — การแก้ไขเอนจินหลัก (`01`, `03`, `04`, `05`, `06`, `07`, `08`, `09`, `10`, `13`, `14`)

1. **`src/engine/01_core_rng_bus.js`**
   - เพิ่ม `TH26.LIMITS`: `{ SET_MIN: 650, SET_MAX: 5200, DEBT_MIN: 40, DEBT_MAX: 95, FAIR_PRICE_MIN: 10, FAIR_PRICE_MAX: 550, TARGET_PRICE_MIN: 6, TARGET_PRICE_MAX: 750 }`
   - เพิ่ม `TH26.sanitizeStr(s, maxLen = 200)` เพื่อใช้งานร่วมกันทั้ง `09` และโมดูลอนาคต
   - เพิ่ม Helper สำหรับ `world.external.blocs` (ซึ่งเป็น Array): `TH26.getBlocObj(world, id)`, `TH26.getBlocRelation(world, id, fallback = 65)`, `TH26.adjustBlocRelation(world, id, delta)`
2. **`src/engine/03_human_core.js`**
   - แก้ `normalizeValues()` (`90-109`): หาก 7 ค่าแรกปัดเศษรวม `>= 100` ให้หักลบออกจากค่านิยมที่มากที่สุดจนผลรวมเท่ากับ `100` เป๊ะ (`NEW-16`)
   - แก้ `isInPower` (`452`): ตรวจสมาชิก ครม. จริงจาก `world.parliament.cabinet` แทนการเดาจาก `roleTitle.startsWith('รมว.')` (`NEW-11`)
   - แก้ `handleNpcRetirementOrPassing` (`492-697`):
     - บรรทัด `503` (Party Leader Succession): กันผู้ดำรงตำแหน่ง `PAO`, `GOVERNOR`, `TECHNOCRAT_MIN`, `WATCHDOG`, `JUDICIARY`, `SECURITY`, `BOT_REG`, `BUREAUCRAT` ออกจากการถูกดึงเป็นหัวหน้าพรรคซ้อนตำแหน่ง (`NEW-11`)
     - เพิ่มบล็อกแทนที่ตำแหน่งความมั่นคงใน `world.security` (`armyChiefId`, `policeChiefId`, `armyAreas[i].commanderId`) เพื่อป้องกัน Security Zombie (`BUG-02`)
     - เติมเงื่อนไขเรียก `TH26.allocateCabinet(world, rng)` เมื่อรัฐมนตรีใน `world.parliament.cabinet` (ทั้ง สส.ธรรมดา, `TECHNOCRAT_MIN` และ **หัวหน้าพรรคร่วมรัฐบาล**) วางมือ/เสียชีวิต โดยต้องเรียก **หลัง** `runByElection` (`542`) และไม่เรียกซ้ำถ้าเป็น `pmNpcId` (`BUG-02`, **Trap #10**)
3. **`src/engine/04_parliament_cabinet.js`**
   - ใน `allocateCabinet` (`222-363`):
     - เก็บ `prevScandalByMinistry` (เฉพาะเมื่อรัฐมนตรีคนเดิมยังครองกระทรวงเดิม) เพื่อไม่ให้การปรับ ครม. ล้าง `scandalHeat` ของคนที่อยู่ต่อเป็น 0 (**Trap #10**)
     - บรรทัด `320`: เมื่อดึง `existingTech` มาใช้ ให้อัปเดต `existingTech.partyId = chosenParty.id` และ `existingTech.provinceId = 'BKK'` (`NEW-11`)
     - บรรทัด `339-341` (Fallback): ห้ามใช้คนตาย, คนวางมือ, คนถูก `disqualified`, หรือคนที่อยู่ใน `usedIds` แล้วเด็ดขาด หากไม่มี สส. หรือคนนอกเหลือให้สร้าง `TECHNOCRAT_MIN` ใหม่ผ่าน `TH26.nextNpcId` — รับประกัน **"1 คน 1 เก้าอี้รัฐมนตรี"** 100% (`NEW-02`, `BUG-07`)
     - บรรทัด `326` & `884`: เปลี่ยนการต่อ ID แบบเก่ามาใช้ `TH26.nextNpcId(world, ...)` พร้อมใส่ `civilGrade` และ `networkTag` ให้ครบ
   - แก้ `resolveNoConfidenceVote` (`848`): เมื่อรัฐมนตรีรายบุคคลแพ้มติ ม.151 ให้พ้นจากตำแหน่งรัฐมนตรี (ตั้ง `mNpc.ministerBanUntilTick = world.tick + 730` และเรียก `restoreBaseRoleTitle` + `allocateCabinet`) แทนการตั้ง `mNpc.disqualified = true` ตลอดชีวิตที่ทิ้ง สส.ถูกตัดสิทธิ์ค้างในสภา (`BUG-06`)
   - แก้ `runFloorCrossingAndNewParty` (`972-1068`): หาก สส. ที่ย้ายขั้ว (`CROSS`) หรือแยกไปตั้งพรรคใหม่ (`inGovernment: false`) มีชื่อนั่งเป็นรัฐมนตรีใน `world.parliament.cabinet` ให้เรียก `allocateCabinet(world, rng)` ปลดจากเก้าอี้รัฐมนตรีทันที (`NEW-03`)
   - แก้ข่าวสภา (`401, 410, 576, 586`): แปลง `conNow.senateSelectionMode` เป็นภาษาไทย และอ่าน `conNow.senateSeats` แทน `/200` (`NEW-08`, `NEW-17`)
4. **`src/engine/05_elections_campaigns.js`**
   - แก้ `resolveElectionDay` (`372-383`): ยุบพรรคเฉพาะเมื่อ `p.totalSeats === 0` (หรือหากยุบพรรคที่มี สส. ค้าง 1–3 ที่นั่ง ต้องโอน/จัดสรรที่นั่งให้พรรคที่ยัง `active` จน `totalSeats === 500` เป๊ะเสมอ — ปิดระเบิดเวลา `NEW-01`)
5. **`src/engine/06_economy_set_sme.js` + `09` + `13`**
   - รวมศูนย์เพดาน `setIndex` ใน `06:146`, `09:53,63`, `13:511` มาใช้ `TH26.LIMITS.SET_MIN..SET_MAX` (`650..5200`) (`BUG-01`)
   - ปรับเพดาน `targetPrice` (`06:126` → `750`) และ `fairPrice` (`06:267` → `550`) คู่กันเพื่อไม่ให้หุ้นตัวใหญ่ชนเพดาน 320 แล้ว `capMult / setMult` หลุดกรอบ (**Trap #3**)
6. **`src/engine/07_corruption_courts_media.js`**
   - แก้ `NEW-04` (`172-173`): บวก `cab.scandalHeat + 45` เฉพาะเมื่อ `cab && trail.scope === 'MINISTRY' && cab.ministerId === trail.ministerId` เท่านั้น
   - เพิ่ม `scandalHeat` decay รายสัปดาห์ (`-1.5/สัปดาห์`) และลด `-35` ทันทีเมื่อ `DISMISS` ยกคำร้อง (`INST-02`)
   - แก้ `BUG-06` (`253-335`): เมื่อ `mNpc.disqualified = true` ถ้าเป็น `party.leaderId` ของพรรคใด (ไม่ใช่แค่พรรคนายกฯ) ให้คัดเลือกหัวหน้าพรรคคนใหม่ทันที (ไม่ซ้ำตำแหน่งบริหารอื่น) และกรณี PM ถูกตัดสิทธิ์ระหว่างเลือกตั้งให้แต่งตั้งรอง/แกนนำพรรคร่วมเป็นรักษาการแทนไม่ให้คนถูกตัดสิทธิ์สั่งสลายม็อบ
   - แก้เขตอำนาจองค์กรอิสระ (`162-171` — `BUG-11`, `NEW-12`):
     - `MINISTRY` → `NACC`, `SAO`, `AMLO`, `SEC` (เฉพาะมี `corpId`) — **ห้ามส่ง `ECT` หรือ `CC`**
     - `LOCAL` → `NACC`, `SAO`, `OMB`, `AMLO`
     - `SECURITY` (จากโมดูล `10`) → `NACC`, `AMLO`
   - ปรับ `auditTrails` cap 35 รายการ (`87, 125`): หากเกิน 35 รายการให้คัดเฉพาะคดีที่ยังไม่ `exposed` ที่ `amountM` น้อยที่สุดออกก่อน (`INST-04`)
7. **`src/engine/08_external_world_climate.js`**
   - บรรทัด `184`: แสดงชื่อขั้วมหาอำนาจเป็นภาษาไทย (`TH26.BLOC_LABELS_TH[ev.bloc]`) ใน `causeTh` ของ Chronicle (`NEW-08`)
8. **`src/engine/09_world_gen_loop_save.js`**
   - บรรทัด `414, 426`: คำนวณ `overallApproval` เริ่มเกมจากผลรวมถ่วงน้ำหนักจริงของ 8 กลุ่มประชาชน (`NEW-15`)
   - บรรทัด `531-535`: หาก `n <= 0` ให้ return `world` โดยไม่เดิน 1 วันฟรี (`NEW-17`)
9. **`src/engine/10_deep_institutions.js`**
   - บรรทัด `299`: เติม `type: 'CRACKDOWN'` ใน `sec.recentOps.unshift(...)` (`BUG-03`)
   - บรรทัด `312-329`: คุมเพดาน `auditTrails` ไม่เกิน 35 รายการแบบเก็บเคสวงเงินสูง (`NEW-12`)
   - บรรทัด `164-235`: เรียก `TH26.Mind.evaluateOptions` (`POLICE_RESHUFFLE`, `MILITARY_RESHUFFLE`) **ก่อน** สร้าง `newPol`/`newArmy` เพื่อให้ `preset` และ `selectionStyle` สอดคล้องกับการตัดสินใจจริง (สาย `MERIT` vs `LOYALIST`)
10. **`src/engine/13_pillars_judiciary_bot.js`**
    - บรรทัด `224`: แก้ `NPC_SEN_SPEAKER` ให้สร้างด้วย `roleType: 'SPEAKER'` ตั้งแต่เริ่มเกม (`BUG-04`)
    - บรรทัด `289-308`: ใน `syncSpeakersOnly` ให้กัน สส. ที่เป็น `pmNpcId` หรือมีชื่ออยู่ใน `world.parliament.cabinet` ออกก่อนเลือกเป็นประธานสภาฯ (`NEW-05`)
    - บรรทัด `470-518` (`runBotMpcDecision`): เมื่อ `inflationHot === true` ห้ามเพิ่มช้อยส์ `'CUT_RATE'` แม้ `forceClash === true` (เพื่อไม่ให้ `mind.log` ขัดแย้งกับข่าวคงดอกเบี้ย — `UI-01`)
    - บรรทัด `529` (`runAdminCourtRuling`): กรอง `corporations` เฉพาะหมวดสัมปทาน/โครงสร้างพื้นฐาน (`PROP`, `ENERGY`, `TECH`, `TOURISM`) (`BUG-11`)
    - บรรทัด `651, 709, 792`: เพิ่ม `lastAppointmentYear` guard (`INST-05`), กรอง `alive && !retired && !disqualified` ใน `govPool`, และตรวจว่ามีผู้ว่าฯ เกษียณ `>= 1` คนก่อนเรียก `decideAppointmentStyle(..., 'APPOINT_GOVERNORS', ...)` (`NEW-13`)
    - บรรทัด `928, 1022-1068`: ส่งคำตัดสินศาลปกครองคดีย้ายผู้ว่าฯ เข้า `TH26.Mind.evaluateOptions(world, adminPres, 'ADMIN_COURT_TRANSFER', ...)` แทน `rng.chance` และแก้ข้อความข่าวเมื่อ `BLATANT_PURGE` + `ACCEPT_SILENT` ไม่ให้เขียนว่า "ย้ายเนียน ซี 10" (`NEW-09`)
11. **`src/engine/14_regulators_welfare_lobby.js`**
    - บรรทัด `176-182` (`runMergerAntitrustReview`): ให้ `NBTC` (กสทช.) พิจารณาเฉพาะบริษัท `sectorId === 'TECH'` และ `TCCT` (กขค.) พิจารณาหมวดอื่น (`BUG-11`)
    - บรรทัด `222-227` (`triggerNhsoHospitalCrunch`): ปรับให้ลดลงสุทธิในระดับวิกฤตจริง (เช่น `-14` แล้วงบกลางอุ้ม `+6` เหลือสุทธิ `-8`, `Math.max(30, ...)` — แก้ `BUG-05` โดยไม่ทำให้จำนวน crunch 30 ปีทะลุเกณฑ์ `<= 18` ตาม **Trap #4**)

### Track 1B — การปิดช่องโหว่ `deserializeWorld()` (`09_world_gen_loop_save.js:550-968`)

- ตรวจโครงสร้างหลักให้ครบ (`!Array.isArray(w.constituencies) || !w.society`)
- Coerce/Sanitize ให้ครบทุกฟิลด์ที่ขาดจาก `BUG-08` & `NEW-07`:
  - `w.constitution` (ทุกฟิลด์ตัวเลขและข้อความ ป้องกัน `senateTermYears: "abc"` → `NaN`)
  - `pr.droughtSeverity`, `pr.unrest`, `pr.paoPartyId`, `pr.region` (fallback `'CENTRAL'` ถ้า invalid เพื่อไม่ให้ `ui.js:528` crash), `pr.clan.loyalty`
  - `w.parliament.pmPartyId`, `w.parliament.coalitionLeadPartyId`, `w.parliament.senateGroups[*]`
  - `w.election.debatesHeld[*]`, `w.election.rallies[*]`, `w.watchlist.partyIds`, `w.watchlist.corpIds`, `w.external.cheapImportPressure`
  - `w.economy.corporations[*]` (`fairPrice`, `prevPrice`, `sharesM`, `govContractBoost`, `scandalPenalty`), `w.clusters.crops[*].priceIdx`
  - `w.pillars` (ตรวจ ID/Name/Score ของ `judiciary`, `bot`, `brass`, `bureaucrats`, `speakers`) และ `w.regulatorsState.welfare` (`nhsoChiefId/Name`, `ssoChiefId/Name`)
  - `n.mind`: `affect.fatigue`, `affect.confidence`, `values[*]`, `drives[*].weight/deficit`, `ideology6[*]` (`sNum(..., -100, 100)`), `relations[*]` (`debt`, `respect`, `fear`), `memories[*]`, `log[*].chosen`
- **Trap #6 Guardrail:** ห้ามเรียก `TH26.safeId(null)` ตรงๆ (ให้เขียน `if (v) v = TH26.safeId(v)`) และห้ามใช้ `sPct` กับค่าที่ติดลบได้ เพื่อรักษา `exactJson: json === json2` 100%

### Track 1C — Frontend UX, Localization & Build Sync (`src/ui.js`, `tools/build.js`)

- **Scroll Preservation ไร้ Cross-Tab Leak (`BUG-09`, Trap #9):** เก็บ `scrollTop` ของทั้ง `.table-wrap` และกล่อง `overflow-y:auto` ทั้ง 6 จุด (`ui.js:790,850,900,1017,1106,1160`) ใส่ `state.scrollMemory[state.activeTab]` แล้วคืนค่าเฉพาะเมื่อ `lastRenderedTab === state.activeTab`
- **Autosave & Memory Leak (`BUG-09`, `NEW-14`):** เติม `saveAutosave()` ในปุ่ม Edit Hub ทั้ง 21 ปุ่มและ `toggleWatch()` (2 จุด) พร้อม `setTimeout(() => URL.revokeObjectURL(url), 1000)` ใน `btnSave`
- **แก้บั๊ก Edit Hub & Localize 100% (`NEW-08`, `NEW-14`):**
  - ล็อก `#edM151` ระหว่าง `w.election.active` พร้อมแจ้งเตือน
  - `#edMemory`: หาก NPC เป้าหมายเป็นนายกฯ เอง ให้ผูก `targetId` เป็นหัวหน้าพรรคฝ่ายค้านอันดับ 1 แทนตัวเอง (`targetId !== npc.id`)
  - เติมคำแปลไทยทั้งหมด: `BLOC_LABELS_TH`, `REG_SHORT_TH` (`TCCT`/`NBTC`), `SENATE_CONFIRM_AG`, `SENATE_CONFIRM_ADMIN`, `JUDICIAL_MERIT`, `ADMIN_COURT_TRANSFER`
  - แก้ตัวกรอง `'SPEAKER'` (`ui.js:1027`) ให้รวม `houseSpeakerId` และ `senateSpeakerId`, เพิ่ม `<option value="CLAN_HEAD">`, ป้องกัน `facets` เป็น `null` (`1096`), และโชว์จำนวนที่ค้นพบทั้งหมดใต้ตาราง NPC
  - แสดงข้อมูลที่ค้างไว้บน UI: `crops.priceIdx` (ราคาพืชผล), ปุ่มเลเยอร์แผนที่ `drought` (ภัยแล้ง), และ `watchlist.partyIds` + `watchlist.corpIds`
- **`tools/build.js`:** อ่าน `version` จาก `package.json` อัตโนมัติใส่ `<title>` และ `#hdrVer` + ป้องกัน `</script` ใน JS bundle

### Track 1D — ปฏิรูปชุดทดสอบ & สคริปต์ตรวจ Invariants (`tools/check_invariants.js`, `tests/*`)

- `tools/check_invariants.js`: เพิ่มตรวจ Syntax ของ `<script>` ที่ build ลง `index.html`, ตรวจ `package.json.version === TH26.VERSION` และ `index.html` title sync, ตรวจ `senateGroups.length === 20` (200 ที่นั่ง)
- `tests/long_run.js`: แก้ **`NEW-06`** (ใช้ `hasNonFinite(w)` แทน `ser.includes('NaN')`), อัปเดตเพดาน SET เป็น `TH26.LIMITS.SET_MAX - 1` (`5199`), ลบตัวแปรตาย `dupWord` (**Trap #3**)
- `tests/v030_deep.js` & `tests/v040_pillars.js`: ใช้ `parseSemVer()` เทียบเวอร์ชันแทน regex/string compare (กันระเบิด `0.10.0`), แก้ `&&/||` ใน `v030_deep.js:134`, ใช้ `BILL_CATALOG.length >= 16`, และแก้ `Art of Transfer` ใน `v040_pillars.js:155-168` ให้ตรวจว่าเกิดการย้ายหรือคำสั่งศาลจริง (ไม่ใช่แค่ `chronicle.length` เพิ่มจาก `KEEP_MERIT`)
- `tests/v050_wave1.js` & `tests/v050_wave2.js`: ลบตัวแปรตาย, ขยาย `checkSeat` ตรวจครบ `pmNpcId`, `cabinet`, `parties.leaderId`, `constituencies`, `provinces`, `corporations`, `watchdogs`, `security`, `pillars`, ตรวจ `w.npcById[c.ministerId].partyId` ใน `oppMinDays`, สแกนข่าวไม่จำกัดแค่ 4 รายการ/วัน, และเพิ่ม Invariant **"1 คน 1 เก้าอี้รัฐมนตรี" (`Unique ministerId`)**
- `tests/v050_wave3.js` & `tests/ui_smoke.js`: ใช้ SemVer check แทน hardcode `'0.5.0'`, เพิ่มเทสต์วางยาฟิลด์ใหม่ใน `v050_wave3` + รัน `stepDays(cleaned, 30)` หลังโหลด, แก้ regex `/undefined|NaN/` ใน `ui_smoke.js` (ตัด `\b`), และเทสต์ตัวกรอง `SPEAKER` + ปุ่ม Edit Hub สำคัญ
- **สร้างชุดทดสอบใหม่ `tests/v051_hardening.js`:** ล็อกอาการ `NEW-01..16` และ `BUG-01..09` ทั้งหมด (รวมถึงเทสต์ยุบพรรค 1–3 ที่นั่งคง 500 สส., รมว.งูเห่าหลุด ครม., คดีเก่าไม่โดน รมว.ใหม่, ประธานสภาไม่ควบ ครม., และ ป.ป.ช./ก.ล.ต./กสทช. ลงถูกเขตอำนาจ) และเพิ่มเข้า `package.json` (`verify` / `verify:full`)

---

## ส่วนที่ 4: รายละเอียด Milestone 2 — `v0.5.2` ("Human Core v4.0, Quantitative Realism, Term-Rotation & Calendar Engine")

**เป้าหมาย:** แก้จุดอ่อนสมการจำลองและตรรกะเชิงลึกตามรายงาน Audit PDFs #2–#6 ให้โลกมีชีวิตสมจริง และวาง Hook กลางไว้รองรับโมดูล `15–20` อย่างสะอาด

1. **Human Core v4.0 (`03_human_core.js` + 22 Call Sites across `04–14`):**
   - ปลุกชีพ `empathy`, `aggression`, `reformDrive`, `cunning`, `vengeance`, `affect.confidence` และเส้นแดง `NEVER_BETRAY_KIN` เชื่อมเหตุการณ์จริง
   - แก้ Cardinality Bias (`valueFit` / `drivePull` เป็น Normalized Weighted Mean), แก้ Softmax กลับหัว (`caution <= 75`) เป็น Dynamic-Temperature Softmax ทุกคน, เติม `opt.axis` ให้ครบทั้ง 22 จุดเรียก `evaluateOptions`, แก้ความทรงจำ `BETRAYAL` (`04:389` บันทึกใส่หัวนายกฯ ไม่ใช่คนหักหลัง และไม่บวกแต้มโกงงบ), และขยาย `reasonTh` ให้หลากหลายตาม 7 สาเหตุจริง
2. **Quantitative Macro, SET, Crops & 5 Global Blocs (`06`, `08`, `11`, `14`):**
   - `06`: ให้ `fairPrice` โตสอดคล้อง Nominal GDP (`/ 1200`), ผูก `setIndex` กับ Market Cap 22 บริษัท + อัปเดต `profitMarginPct`; แทน `fiscalPull` สปริงหนี้ 65% ด้วยสมการ Fisher-Domar + `avgDebtCouponPct` (Rollover 2%/เดือน) และ `debtDelta = costB / GDP`; ลดโทษเสกหนี้หายฟรีใน `FISCAL_CEILING_70` (`-2.4%` → ปรับลดงบจริงแบบค่อยเป็นค่อยไปพร้อมผลคะแนนนิยม); เติม `convergencePull` (1.5%/เดือน เข้าหา `baseGppShare`) ปิดการไหลทางเดียวของ GPP 77 จังหวัด; เชื่อม `ext.globalGrowthPct` เข้าสมการ GDP
   - `08`: ปลุก **5 ขั้วโลกที่ตาย 100%** (`USA, CHN, JPN_KOR, EU, ME`) เข้าสู่ `fdiIndex`, `exportDemandIndex`, `tourismIndex`, `oilPriceUsd`; แก้ PM2.5/ภัยแล้งโดยคง 17 จังหวัดเหนือใน `02` (**Trap #5**) แล้วใช้ละติจูด `pr.lat >= 17.2` + เพิ่ม `WEST`/`EAST`; ให้ผู้ว่าฯ ตัดสินใจช่วยน้ำท่วมทุกจังหวัดที่วิกฤตในเดือน 8–12
   - `11`: เปลี่ยน `tourismHubs.idx` เป็น AR(1) ไม่ให้เขียนทับค่า Soft Power/สงกรานต์หายทุกเดือน; เชื่อม `crops.priceIdx` เข้า `farmer` approval, เงินเฟ้อ, และ GPP จังหวัดเกษตร; ทำสมการค่าไฟ Ft สมมาตรเมื่อราคาน้ำมันลง; ปรับสมการกองทุน สปส. (`14`) ให้สะท้อนแรงกดดันสังคมสูงวัยจริง
3. **Provincial Elections & 8 Citizen Groups (`05`, `07`, `11`):**
   - `05`: แยกเขตเมือง-ชนบท (`isUrbanDistrict`), ลด 35% Equalization Tax อย่างปลอดภัย (มี `NEW-01` ป้องกันครบ 500 ที่นั่งแล้ว — **Trap #8**), หักคะแนนทุจริตแยกตาม `caseObj.partyId` (พรรคก่อเหตุ 100%, พรรคร่วม 25%), อัปเกรด `runLocalExecutiveElections` คำนวณคะแนนนิยมพรรค + อิทธิพลบ้านใหญ่ + ส่งคนใหม่ลงชิง (รวมนายกเมืองพัทยา `CLU-02`) แทน `rng.pick(activeParties)`
   - `07`: เพิ่ม `party.termAchievementScore` (แก้ Legislative Amnesia ที่กฎหมายถูกลืมใน 1 เดือน), ลดโทษดอกเบี้ยซ้ำใน `sme` + เชื่อม Ft, ปรับ `tycoon` เทียบค่าเฉลี่ย SET 1 ปี, กระจายพื้นที่ม็อบ 7 กลุ่มตามจังหวัดที่เดือดร้อนจริง
4. **Unified Institutional Term-Rotation Engine (`07`, `10`, `13`, `14`):**
   - สร้างตัวจัดการหมุนเวียนวาระครบ 17 ตำแหน่งองค์กรอิสระ/กำกับดูแล/กกร./สปสช.-สปส. + วาระเกษียณ 60 ของ ผบ.เหล่าทัพ (`INST-01/07`), แยก `MIND_PRESETS` ตามสายวิชาชีพ (กันตุลาการ/ผบ. เป็นสาย `TYCOON`/`BAAN_YAI` — `INST-03`), และสร้าง Inspector Pool เก็บข้าราชการที่ถูกย้ายเข้ากรุสูงสุด 8 คนไม่ให้โดน `pruneInactiveNpcs` ลบทิ้งก่อนอายุ 60 ปี
5. **True Calendar-Month Engine & Pre-Expansion Canonical Hooks (`01`, `04`, `05`, `08`, `09`, `11`, `12`, `13`):**
   - **Calendar Engine (หลบ Trap #1 & #2):** แยกจังหวะใน `stepDay` เป็น 4 รอบชัดเจน: (1) Daily, (2) Weekly (`tick % 7 === 0`), (3) Calendar Monthly (`prevDt.month !== curDt.month` รวม `stepEconomyMonthly` เข้าที่เดียวและตรวจ `lastMpcMonth` ใน `13` แทน `>= 60`), และ (4) Fixed-Cycle Housekeeping (`pruneInactiveNpcs` ทุก 365 วัน, `runCoalitionDinnerTalks` ทุกไตรมาสปฏิทิน ม.ค./เม.ย./ก.ค./ต.ค.); คำนวณฝุ่นเผาอ้อยก่อนสรุป `peakPm25`; อัปเดต `long_run.js:48` (`365` วัน)
   - **Pre-Expansion Hooks:**
     - เปลี่ยน `TH26.Constitution.applyAmendment()` ให้รองรับ Deep Merge (`amendmentRules.*`) และผูก `houseTermYears`, `pmTermLimitYears` (เช็กวาระนายกฯ 8 ปี), `senateCanVotePm` เข้า `04`/`05`
     - เพิ่ม EventBus `'GOVERNMENT_CHANGED'` (ยิงทั้งใน `resolveElectionDay` และ `electNewPmInSittingHouse`)
     - Export `TH26.runLocalExecutiveElections`, `TH26.runFloorCrossingAndNewParty`, `TH26.resolveElectionDay`
     - เพิ่ม `structuralFdiOffset`, `structuralExportOffset`, `structuralFtOffset` ใน `08`/`11` เพื่อไม่ให้ Mean-Reversion ลบผลถาวรของเมกะโปรเจกต์
   - **ชุดทดสอบใหม่:** `tests/v052_realism.js`

---

## ส่วนที่ 5: รายละเอียด Milestones 3–7 (`v0.6.0` → `v1.0.0` — Harmonized Expansion Spec)

### Milestone 3 (`v0.6.0`): ระบบแก้รัฐธรรมนูญ 3 ด่าน & ประชามติ 77 จังหวัด
- **โมดูลใหม่:** `src/engine/16_constitutional_politics.js`
- **Canonical Schema & Reconciliation:**
  - ใช้แพทเทิร์นจาก `Master_Expansion` §3 + `02.md` โดยตัดแพทเทิร์นที่ละเมิด 500 สส. (`CA_ELEC_MMP` 350+150, `0+500`, `450+50`) ออก และ **คง `400` เขต + `100` บัญชีรายชื่อ** เสมอ (ใช้ `electoralFormula: 'PARALLEL' | 'MMP'` คำนวณ Top-up ใน 100 ที่นั่งบัญชีรายชื่อ + `partyListThresholdPct`)
  - ใช้ `electedGovernorMode: 'NONE' | 'TIER1_15' | 'ALL_76'` รวมศูนย์แทน boolean vs enum และล็อกเพดานหนี้ รธน. เป็นสเปกเดียว (`constitutionalDebtCeilingPct: 65`)
  - อ่านประธานศาล รธน. ผ่าน `world.corruption.watchdogs.find(w => w.id === 'CC').chiefId` เสมอ (**ห้าม Hardcode `'NPC_WD_CC'`**)
- **UI Placement:** Sub-tab **"📜 รัฐธรรมนูญ & ประชามติ"** ในแท็บ `🏛️ สภา & ครม.` + เพิ่มเลเยอร์ **"🗳️ ผลประชามติ"** บนแผนที่ 77 จังหวัด
- **Test Gate:** `tests/v060_constitution.js` (ทดสอบ 3 ด่าน, ประชามติ 77 จังหวัด, สูตร MMP คง 500 ที่นั่ง, Save/Load +1,000d Bit-Exact)

### Milestone 4 (`v0.7.0`): มุ้งการเมือง, สัตยาบัน MOU, จับผิดสัญญา 1.6x & งบลงพื้นที่
- **โมดูลใหม่:** `src/engine/17_party_factions_promises.js`
- **Canonical Schema & Reconciliation:**
  - `party.factions[]` (2–4 มุ้งสำหรับพรรค >= 35 สส.) ผูกกับ `allocateCabinet` และ Hook สืบทอด/ล้าง ID ใน `03`, `04`, `05`, `07` เพื่อกันหัวหน้ามุ้งซอมบี้เมื่อ สส. ตาย/ย้าย/สอบตก
  - รวมศูนย์ `MANIFESTO_POOL` (`05` + `03.md`), กรองนโยบายที่ผูกกับกฎหมาย `oneTime` ที่ผ่านไปแล้วออกไม่ให้หาเสียงซ้ำ, ใช้โทษ `BLOCKED_EXTERNALLY = 0.30` (30%) เป็นมาตรฐานเดียว, และสร้าง `world.parliament.activePledges` ใหม่ทั้งใน `ELECTION_COMPLETED` และ `GOVERNMENT_CHANGED`
  - ระบบงบพัฒนาจังหวัด (`ANNUAL_BUDGET` ใน `04`) เชื่อม `MINISTRIES` เกรด A ตาม `01_core_rng_bus.js`
- **UI Placement:** Sub-tab **"🧩 มุ้งในพรรค & สัญญา"** ในแท็บ `🗳️ เลือกตั้ง & พรรค`
- **Test Gate:** `tests/v070_factions_promises.js`

### Milestone 5 (`v0.8.0`): เมกะโปรเจกต์เชิงพื้นที่หลายปี (Multi-Year Spatial Engine)
- **โมดูลใหม่:** `src/engine/15_megaprojects_spatial_engine.js`
- **Canonical Schema & Reconciliation:**
  - รวมศูนย์ Catalog จาก `01.md` + `Master_Expansion` §2 ให้เป็นชุดเดียว (ไม่ซ้ำซ้อน `templateId` โดยคง 10 โครงการขั้นสูงเป็นแกนหลัก + คัดเฉพาะโครงการจาก `01.md` ที่ไม่ซ้ำ) และกัน `MP_SPACEPORT` ไว้ให้ Milestone 7 (`TH_SPACEPORT_SOUTH`)
  - ใช้ `leadMinistryId` + `coMinistryIds[]` แทน `'MOT + MNRE'`, ผูกบริษัทรับเหมาแบบสุ่มตาม `sectorId === 'PROP' || 'ENERGY' || 'TECH'` (ไม่ Hardcode Ticker), เชื่อม `structuralFdiOffset`/`structuralExportOffset`/`structuralFtOffset`, และส่งผลกระตุ้นเศรษฐกิจระดับชาติ `gdpGrowthPct` ควบคู่ GPP จังหวัดเป้าหมาย (กัน Zero-Sum Normalization กดจังหวัดอื่น)
- **UI Placement:** Sub-tab **"🏗️ เมกะโปรเจกต์ชาติ"** ในแท็บ `🏭 คลัสเตอร์ & พลังงาน` + วาดเส้นทางก่อสร้างบนแผนที่ SVG ใต้กรอบ BMR Inset
- **Test Gate:** `tests/v080_megaprojects.js`

### Milestone 6 (`v0.9.0`): ตลาดพันธบัตร, เครดิตเรตติ้งประเทศ & 8 คันโยกนโยบายพลิกขั้ว
- **โมดูลใหม่:** `src/engine/18_sovereign_markets_reforms.js`
- **Canonical Schema & Reconciliation:**
  - ปรับสมการดอกเบี้ยหนี้ใน `06` ให้ใช้ `bondYield10YPct` แทน `policyRatePct` **จุดเดียว** (ห้ามคิดซ้ำซ้อน!) พร้อมปรับจูนสมดุล `vatRatePct` / `taxRevRelief` เพื่อไม่ให้เกิด **Public Debt Doom Loop** ชนเพดานใน 20 ปี (`avgDebt` ต้องอยู่ `45..95%`)
  - เชื่อม `world.policyRegimes` 8 คันโยก (`vatRatePct`, `carbonPricing`, `tradeTariffMode`, `gridAccessMode`, `retirementAge`, `digitalPlatformTax`, `foreignLeaseYears`, `botMandate`) แทน `04.md` แบบรวมศูนย์
- **UI Placement:** Sub-tab **"📊 พันธบัตร & นโยบายโครงสร้าง"** ในแท็บ `📈 เศรษฐกิจ & หุ้น`
- **Test Gate:** `tests/v090_sovereign_regimes.js`

### Milestone 7 (`v1.0.0`): กลาโหม-อาวุธ (`19`), อวกาศ-ไซเบอร์ (`20`) & Creative Observer UX
- **โมดูลใหม่:** `src/engine/19_defense_procurement_conflict.js`, `src/engine/20_space_satellite_cyber.js`
- **Canonical Schema & Reconciliation:**
  - **แก้จุดพังของพิมพ์เขียวทั้งหมด:** ใช้ `ideology6.econ/social` (ห้ามใช้ `market`/`liberty`), ใช้ `TH26.getBlocRelation(world, id)`, แปลงชื่อไทยสมมติ 100% ตามตาราง §1.5, คง **6 ขั้วเดิม** ใน `external.blocs` แล้วเพิ่ม `world.defense.nonAlignedVendors.RUS` สำหรับอาวุธสายรัสเซีย, แมพ `FRONTIER_NORTH_WEST` ด้วย `id` จังหวัด (รวม `TAK` เข้าด้วยแม้ `region === 'NORTH'`), และเชื่อมต่อ `world.security.armyAreas` กับ `world.pillars.brass` (`navyId`/`airId`/`cdfId`) ให้ถูกต้อง
  - รวม `ARMS_CATALOG` จาก `19` + `Vol1..4` เป็นฐานข้อมูลเดียวที่ไม่มีรหัสซ้ำ (ตัด `ARM_SATELLITE_RECON` ไปอยู่ `20`), เชื่อม `infoWarfareMult` (`20`) เข้าสมการรบ (`19`), และทำลายข้อมูลเก่าที่เกินขนาดด้วย Array Caps
  - หยิบฟีเจอร์ UX มูลค่าสูงจาก `Creative` ที่ไม่ทำบวม `localStorage`: **ทำเนียบนายกฯ & ฉายาประจำยุค**, **ผังใยอำนาจ SVG (~25 โหนด)**, และ **พ.ร.ก. ฉุกเฉิน 14 วัน**
- **UI Placement:** Sub-tabs **"⚔️ จัดซื้ออาวุธ & ชายแดน"** และ **"🛰️ อวกาศ & ไซเบอร์"** ในแท็บ `🛡️ ความมั่นคง & 4 ภาค` + Sub-tab **"🕸️ ผังใยอำนาจ & ทำเนียบนายกฯ"** ในแท็บ `📜 พงศาวดาร`
- **Test Gate:** `tests/v100_defense_space_full.js` (รวม 30Y×5 Seeds + 20Y×12 Seeds + UI Smoke + Save/Load Bit-Exact)

---

## ส่วนที่ 6: ตารางควบคุมความเสี่ยงและแผนกันพัง (Risk Register & Trap-Prevention Matrix)

| ความเสี่ยง / กับดัก | ต้นตอจาก Audit | Milestone ที่ปิดงาน | ชุดทดสอบที่ล็อกกันพังถาวร |
| :--- | :--- | :---: | :--- |
| **500 สส. หายเมื่อยุบพรรคจิ๋ว** | `NEW-01` + Trap #8 | M1 (`v0.5.1`) & M2 (`v0.5.2`) | `v051_hardening.js` + `run_tests.js` |
| **`JSON.stringify(NaN)` False-Pass** | `NEW-06` | M1 (`v0.5.1`) | `long_run.js` ใช้ `hasNonFinite(w)` จริง |
| **SET `3200`/`3199` & `capMult` พัง** | `BUG-01` + Trap #3 | M1 (`v0.5.1`) | `TH26.LIMITS` + `long_run.js` + `v050_wave2.js` |
| **Save Load พัง `exactJson` จาก `safeId(null)` / ค่าลบ** | `BUG-08` + `NEW-07` + Trap #6 | M1 (`v0.5.1`) | `v050_wave1.js` + `v050_wave3.js` |
| **สลับลำดับ `11` ก่อน `08` ลบฝุ่นอ้อย / ปฏิทินฆ่า `%360`** | `BUG-12` + Traps #1, #2, #5 | M2 (`v0.5.2`) | `v052_realism.js` + `v030_deep.js` + `v050_wave1.js` |
| **`ideology6.market` (`NaN`) / `blocs['USA']` (`TypeError`)** | Blueprint Audit §5.1 | M7 (`v1.0.0`) + Helper ใน M1 | `v100_defense_space_full.js` + `hasNonFinite(w)` |
| **Public Debt Doom Loop เมื่อเปิด `15+17+18+19+20`** | Stacking Audit §5.3 | M5–M7 (`v0.8.0`–`v1.0.0`) | `long_run.js` (`avgDebt 45..95%`, `avgStab >= 45`) |
| **`localStorage` กระตุกที่ `15x` / แท็บล้นมือถือ 360px** | UI/Perf Audit §5.3 | M1 (`v0.5.1`) & M3–M7 | `ui_smoke.js` + Throttle + Sub-Tab layout |

---

## ส่วนที่ 7: กติกาการทำงานต่อแพตช์ (Per-Patch Execution Protocol)

1. ดำเนินการทีละ **1 Milestone** ตามลำดับ Dependency (`v0.5.1` → `v0.5.2` → `v0.6.0` → ... → `v1.0.0`)
2. รันคำสั่งผ่าน Termux Agent Runner เท่านั้น: `npm run verify:full` (ต้องได้ `0 FAIL` และ `0 ESLint errors`) และลองเปิด `npm run serve` เช็กความเรียบร้อยหากมีการแก้ UI ใหญ่
3. อัปเดต [CHECKPOINT.md](file:///data/data/com.termux/files/home/AGY/workspaces/Thailandgame/CHECKPOINT.md) และสร้างรายงานใน `PATCH_REPORTS/vX.Y.Z_PATCH_REPORT.md`
4. ตรวจ `git status` ไม่ให้มี `.agent_*` หรือไฟล์ชั่วคราวหลงเหลือ แล้ว `git commit` + `git push origin main`

---

## ส่วนที่ 8: จุดยืนยันก่อนเริ่มลงมือ Milestone 1 (`v0.5.1`)

แผนนี้ตั้งค่าเริ่มต้นที่สมเหตุสมผลที่สุดไว้ให้แล้ว:
1. **เริ่มจาก Milestone 1 (`v0.5.1`)** กวาดล้างบั๊ก P0/P1 + ปิดช่องโหว่ Save + ซ่อม False-Pass Tests + ยกระดับ UX ให้เสร็จสมบูรณ์ก่อน แล้วจึงต่อ `v0.5.2`
2. **คงกฎ 6 ขั้วมหาอำนาจเดิม** (`USA, CHN, JPN_KOR, EU, ME, ASEAN`) แล้วแยกตัวแปร `nonAlignedVendors.RUS` สำหรับอาวุธสายรัสเซียใน `v1.0.0`
3. **ใช้ระบบ Sub-Tabs** ภายใน 15 แท็บเดิมเพื่อรักษาความลื่นไหลบนจอมือถือ 360px+
4. **หลังอนุมัติแผนนี้** จะ commit & push เอกสาร Audit + Plan ขึ้นสาขา `main` พร้อมเริ่มลงมือพัฒนา **`v0.5.1`** ทันทีครับ
