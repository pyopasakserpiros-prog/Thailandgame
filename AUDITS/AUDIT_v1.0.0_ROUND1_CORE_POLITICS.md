# THAILAND 2026 (`v1.0.0`) — Deep Expert Panel Audit Report: Round 1
## ขอบเขตการตรวจรอบที่ 1: Core Engine, Save/Load, Human Core v4.0, รัฐสภา-ครม., การเลือกตั้ง, รัฐธรรมนูญ & มุ้งการเมือง

- **วันที่ตรวจ:** 2026-12-14
- **เวอร์ชันที่ตรวจ:** `v1.0.0` (Read-Only Audit — ยังไม่มีการแก้ไขโค้ดเกม)
- **โมดูลที่ตรวจในรอบที่ 1 (9 โมดูล, ~5,432 บรรทัด):**
  - `src/engine/01_core_rng_bus.js`, `02_thailand_geo_77.js`, `09_world_gen_loop_save.js` *(Principal Simulation & Save/Load Engineer)*
  - `src/engine/03_human_core.js`, `12_political_drama_backroom.js` *(Cognitive AI & Human Core Systems Analyst)*
  - `src/engine/04_parliament_cabinet.js`, `05_elections_campaigns.js` *(Thai Constitutional & Parliamentary Political Scientist)*
  - `src/engine/16_constitutional_politics.js`, `17_party_factions_promises.js` *(Constitutional Reform & Party Factions Specialist)*
- **สถานะแผนตรวจ 4 รอบ:**
  - [x] **รอบที่ 1:** Core, Save/Load, Human Core, Parliament, Elections, Constitution, Factions (`01, 02, 03, 04, 05, 09, 12, 16, 17`)
  - [ ] **รอบที่ 2:** Macro Economy, Sovereign Bonds, 8 Policy Regimes, Megaprojects, Clusters & External World (`06, 08, 11, 15, 18`)
  - [ ] **รอบที่ 3:** Deep State, Judiciary, Watchdogs, Regulators, Welfare, Defense & Space/Cyber (`07, 10, 13, 14, 19, 20`)
  - [ ] **รอบที่ 4:** Observer UI (`src/ui.js`), Mobile `360px`, Thai Localization, XSS/Security, Power-Web SVG & Unified Fix Roadmap

---

## 1. ภาพรวมผลตรวจรอบที่ 1 (Executive Summary)

แกนกลางของ `THAILAND 2026 v1.0.0` มีเสถียรภาพเชิงโครงสร้างสูงมากในการจำลองระยะยาว 20–30 ปี (ไม่พบ `NaN`/`Infinity`, คงจำนวน **400+100=500 สส.** และ **77 จังหวัด** ได้ 100%, ไฟล์เซฟคุมขนาดได้ที่ `1.6–1.9 MB` ที่ปีที่ 30) แต่จากการตรวจระดับบรรทัดและรันโพรบจำลองเฉพาะจุดโดยทีมผู้เชี่ยวชาญ 4 สาย พบข้อบกพร่องที่ยืนยันด้วยหลักฐานโค้ดและผลรันจริงทั้งหมด **21 รายการ (หลังรวมรายการซ้ำซ้อนแล้ว)**:

| ระดับความรุนแรง | จำนวน | ประเด็นหลักที่พบ |
| :--- | :---: | :--- |
| **P0 (Critical)** | **2** | นายกฯ นอกหัวหน้าพรรคเกษียณ/เสียชีวิตแล้วกลายเป็น Zombie PM ค้างตำแหน่ง, วันเลือกตั้งไม่เปลี่ยน สส.เขต ที่เสียชีวิต/ถูกตัดสิทธิ์หากพรรคเดิมชนะ |
| **P1 (High)** | **10** | Day-0 Save/Load ทำ `rngState` โดน clamp พัง Determinism, ขาด `Megaprojects.ensureState` + Crash เมื่อไม่มี `society.media`, ดินเนอร์พรรคร่วมแบบตึงเครียดเป็น Dead Code 0/380 ไตรมาส, นายกฯ เกษียณหายจากทำเนียบนายกฯ, ประธานสภานั่ง รมต. ควบ (ขัด ม.116/118), นายกเมืองพัทยานั่ง รมว.มหาดไทย ควบ 247 สัปดาห์, `senateCanVotePm` ไม่ถูกตรวจวันเลือกตั้ง, นายกฯ ครบวาระ 8 ปี/รมต.ถูกแบน ม.151 ยังนั่งนายกฯ ได้, `ideology6.inst` ไม่มีอยู่จริงทำแกนปฏิรูป รธน. เป็นศูนย์, `MASS_DEFECT` ทิ้งหัวหน้ามุ้งไว้พรรคเดิม 100%, 4 แพตเทิร์น รธน. เป็นกระดาษเปล่า/ครึ่งเดียว, 3 ตัวแปรผี (`viralHeat`, `bondYield10Y`, `senateBlockedBills`) |
| **P2 (Medium)** | **7** | `reasonTh` อ้างปัจจัยลบ 147 ครั้ง + 2 กิ่งคำอธิบายตาย, 3/8 Drives แช่แข็งตลอดกาล, หัวหน้ามุ้งหลุดเป็น Zombie จากการเกษียณ/Prune, Field ชื่อผิดในตัวกรอง XSS ของ `deserializeWorld`, 8/12 EventBus topics ไม่มีผู้รับฟัง, รหัสจังหวัดผิดในโมดูล 19 (`MHS`/`SRI`), ยุบ สว. ไม่ปลดประธาน สว., งบเกรด A (`porkBudgetB`) สูงถึง 1.73 ล้านล้านแบบไร้ต้นทุนการคลัง, เลือกตั้งท้องถิ่นเปลี่ยนพรรคคนเดิมแทนเปลี่ยนตัวบุคคล & บ้านใหญ่ย้ายขั้วดึงหัวหน้าพรรคติดไปด้วย |
| **P3 (Low)** | **2** | ขอบเคสเล็กน้อย (`slot.partyId` ตอน fallback, ข้อความ `สว. 0/0` หลังยุบ สว., พรรคเล็กถูกยุบไม่โอน `clan`/`pao`), comment/regex Hygiene (`safeColor`, `PROVINCE_RAW` comments, duplicate `sanitizeStr`) |

> *(หมายเหตุ: รายการรวมด้านล่างได้ควบรวมข้อค้นพบที่ซ้อนทับกันระหว่าง 4 ผู้เชี่ยวชาญแล้วเป็นรหัส `R1-01` ถึง `R1-21` เพื่อให้ง่ายต่อการนำไปทำ Fix Wave ต่อไป)*

---

## 2. รายการข้อบกพร่องที่ยืนยันแล้ว (Confirmed Findings: P0 → P3)

### 🔴 ระดับ P0 — Critical (ต้องแก้เป็นอันดับแรก)

#### `[R1-01]` `[P0]` `[Layer 2: State Sync]` นายกฯ ที่ไม่ใช่หัวหน้าพรรคเกษียณ/เสียชีวิต ทำให้เกิด Zombie PM ค้างตำแหน่งถาวร
- **ผู้พบ:** Cognitive AI Analyst (`HC-01`)
- **ตำแหน่ง:** `src/engine/03_human_core.js:538-597` (`handleNpcRetirementOrPassing`), `src/engine/04_parliament_cabinet.js:265-285` (`allocateCabinet`)
- **ต้นเหตุ:** เมื่อหัวหน้าพรรคแกนนำครบวาระนายกฯ 8 ปี (`pmTermLimitReached = true`) ระบบจะตั้ง สส. อื่นในพรรคเป็นนายกฯ แทนโดยไม่เปลี่ยน `leadParty.leaderId` ต่อมาเมื่อนายกฯ คนนั้นเกษียณหรือเสียชีวิตใน `handleNpcRetirementOrPassing`:
  - บรรทัด 549 หา `ledParty` ไม่เจอ (เพราะไม่ใช่ `leaderId`) จึงข้ามบล็อกเปลี่ยนตัวนายกฯ (บรรทัด 580–584)
  - บรรทัด 594 เขียน `if (wasCabinetMinister && !wasPm && TH26.allocateCabinet)` จึงข้ามการตั้ง ครม. ใหม่เพราะ `wasPm === true`
- **หลักฐานรันจริง:** Unit Probe ทดสอบตั้ง `origLeader.pmTermLimitReached = true` แล้วทำให้นายกฯ สำรอง (`NPC_MP_NSN_6`) เกษียณ ผลคือ `nonLeaderPm.retired === true` แต่ `world.parliament.pmNpcId` และ รมต.สำนักนายกฯ (`PMO`) ยังชี้ที่ `NPC_MP_NSN_6` ค้างอยู่
- **ผลกระทบโดมิโน:** NPC ที่ตาย/เกษียณแล้วครองตำแหน่งนายกฯ ไปจนกว่าจะยุบสภาหรือซักฟอก ทำให้ระบบที่เช็ค `if (!pm || !pm.alive)` เช่น ดินเนอร์พรรคร่วม, การตัดสินใจออกกฎหมาย, และรับมือม็อบหยุดชะงัก
- **แนวทางแก้:** ย้ายบล็อกจัดการ `if (wasPm)` ออกนอก `if (ledParty)` (หลัง `runByElection`) แล้วสั่ง `TH26.allocateCabinet(world, rng)` + `TH26.syncSpeakersOnly(world)` ทุกกรณีที่นายกฯ เกษียณ/เสียชีวิต

---

#### `[R1-02]` `[P0]` `[Layer 1 & 2: Integrity & State Sync]` วันเลือกตั้งไม่เปลี่ยนตัว สส.เขต ที่เสียชีวิต/เกษียณ/ถูกตัดสิทธิ์ หากพรรคเดิมชนะเขตนั้นซ้ำ
- **ผู้พบ:** Parliamentary Political Scientist (`PARL-01`)
- **ตำแหน่ง:** `src/engine/05_elections_campaigns.js:353-379` (`resolveElectionDay`)
- **ต้นเหตุ:** บรรทัด 353 สร้าง สส. คนใหม่เฉพาะเมื่อ `seat.partyId !== bestP.id` เท่านั้น หาก สส.เขต เดิมเสียชีวิต เกษียณ หรือถูกศาลตัดสิทธิ์ระหว่างช่วงหาเสียง 45 วัน (ซึ่ง `stepParliamentWeekly` หยุดทำงานจึงไม่มีเลือกตั้งซ่อม) แล้วพรรคเดิมยังชนะเขตนั้น `seat.mpId` จะยังคงชี้ไปที่ NPC ที่ตายหรือถูกตัดสิทธิ์
- **หลักฐานรันจริง:** Probe C #6 ทดสอบให้ สส.เขต พรรคแกนนำ 15 คนตาย/ถูกตัดสิทธิ์ก่อนวันเลือกตั้ง หลังรัน `resolveElectionDay()` พบว่า **9 จาก 15 คน** ยังนั่งเป็น สส.เขต ใน `world.constituencies`
- **ผลกระทบโดมิโน:** คนตาย/คนถูกตัดสิทธิ์นั่งในสภาได้ยาวถึง 4 ปี, `pruneInactiveNpcs()` เก็บศพไว้ในรายชื่อ protected ตลอดกาล, และทำให้ `allocateCabinet()` ขาดแคนดิเดตที่ถูกต้อง
- **แนวทางแก้:** เปลี่ยนเงื่อนไขบรรทัด 353 เป็น `const needNewMp = seat.partyId !== bestP.id || !oldMp || !oldMp.alive || oldMp.retired || oldMp.disqualified;` พร้อมติด `TH26.assignNetworkTag` และ `civilGrade` ให้ สส. ใหม่เช่นเดียวกับ `runByElection`

---

### 🟠 ระดับ P1 — High (บั๊กตรรกะรุนแรง, พัง Determinism, หรือระบบหลักไม่ทำงาน)

#### `[R1-03]` `[P1]` `[Layer 1 & 2: RNG/Save-Load]` Day-0 Save→Load โดน clamp `rngState` เป็น `0xFFFFFFFF` ทำลาย Determinism ทุก Seed
- **ผู้พบ:** Principal Simulation Engineer (`SIM-01`)
- **ตำแหน่ง:** `src/engine/01_core_rng_bus.js:123-128` (`SeededRNG.prototype.next`), `src/engine/09_world_gen_loop_save.js:523` (`createWorld`), `09_world_gen_loop_save.js:688` (`deserializeWorld`)
- **ต้นเหตุ:** `SeededRNG.next()` บวก `this.state += 0x6d2b79f5` โดยไม่ wrap ด้วย `>>> 0` หลังสร้างโลก `rng.state` พุ่งเป็น `~7.93e13` แล้ว `createWorld()` เซฟค่าดิบนั้นลง `world.rngState` พอโหลดเซฟ Day 0 บรรทัด 688 ใช้ `sNum(w.rngState, ..., 0, 4294967295)` ซึ่ง **clamp** ค่าลงมาเป็น `4294967295` แทนที่จะ wrap modulo `2^32`
- **หลักฐานรันจริง:** Probe C: Seed `20260101` และ Seed `42` เมื่อเซฟ Day 0 แล้วโหลด ถูกบังคับให้ได้ `rngState = 4294967295` เหมือนกันเป๊ะ และหลังผ่านไป 30 วัน Seed `20260101` ให้ผล `SET=1457.5` แตกต่างจากรันสด `SET=1437.4`
- **แนวทางแก้:** Wrap `this.state = (this.state + 0x6d2b79f5) >>> 0` ใน `SeededRNG.next()`, ใช้ `rng.state >>> 0` ใน `createWorld()`, และใน `deserializeWorld()` ให้ใช้ `(rawRng >>> 0)` แทนการ clamp

---

#### `[R1-04]` `[P1]` `[Layer 2: Save/Load Integrity]` `deserializeWorld` ลืมเรียก `Megaprojects.ensureState`, แครชหากไม่มี `society.media`, และไม่ตรวจ `chronicleSeq`
- **ผู้พบ:** Principal Simulation Engineer (`SIM-02`)
- **ตำแหน่ง:** `src/engine/09_world_gen_loop_save.js:685-690, 846-882, 1232-1233` (`deserializeWorld`)
- **ต้นเหตุ:**
  1. เรียก `ensureState(w)` ให้ `Sovereign`, `Defense`, `SpaceCyber` แต่ลืมเรียก `TH26.Megaprojects.ensureState(w)` ทำให้เซฟเก่าก่อน v0.8 มี `w.megaprojects === undefined` จนกว่าจะข้ามเดือน
  2. บรรทัด 1232–1233 เขียนทับ `w.society.media.fakeNewsHeat` โดยไม่ตรวจ `if (!w.society.media)` → โยน `TypeError` ทันทีถ้าเซฟขาดฟิลด์นี้
  3. ไม่ validate `w.chronicleSeq` → หากเป็นค่าเสียหาย ทุกข่าวใหม่จะได้ `id: "CHR_7300_NaN"`
- **แนวทางแก้:** เพิ่ม `if (TH26.Megaprojects) TH26.Megaprojects.ensureState(w);`, สร้าง fallback `w.society.media = w.society.media || {};`, และ validate `w.chronicleSeq` เป็นจำนวนเต็มบวก

---

#### `[R1-05]` `[P1]` `[Layer 3 & 4: Dead Mechanic & Balance]` ดินเนอร์พรรคร่วมแบบตึงเครียด (`tenseQuarters`) เป็น Dead Code 0/380 ไตรมาส ทำให้พรรคร่วมแทบไม่เคยถอนตัว
- **ผู้พบ:** Cognitive AI Analyst (`HC-02`)
- **ตำแหน่ง:** `src/engine/12_political_drama_backroom.js:103-146` (`runCoalitionDinnerTalks`)
- **ต้นเหตุ:**
  1. สูตรโควตา `myMins < fairShare - 1` ไม่มีวันเป็นจริง เพราะ `allocateCabinet` ใช้ Hamilton Largest-Remainder ซึ่งรับประกัน `myMins >= fairShare - 1` เสมอ (แม้พรรคเล็กได้ 0 เก้าอี้จาก `fairShare=1` ก็ได้ `0 < 0` → `false`)
  2. เงื่อนไข `overallApproval < 45` ไม่เคยเกิดขึ้นเลยใน 5 seeds × 20 ปี (**0 / 380 ไตรมาส**, ค่าต่ำสุดคือ `46.0`)
  3. หากเกิดความตึงเครียด ตัวแปร `lowestTrustPartner` แค่เขียนทับตามลำดับ array ไม่ได้เทียบ `trust` จริง, ไม่ผ่าน Human Core, และอัปเดตความสัมพันธ์ทางเดียว (`ldr → pm`)
- **ผลกระทบโดมิโน:** พรรคร่วมทุกคนได้ฟรี `+4 trust, +3 warmth` ทุกไตรมาส (`+16 trust/ปี`) จน 6/18 พรรคติดเพดาน `trust 98–100` ส่งผลให้ `COALITION_LOYALTY` เอียงไปทาง **STAY 95.2% (`200 STAY` vs `10 PULL_OUT`)** ทำลายพลวัตวิกฤตรัฐบาลผสมกลางเทอม
- **แนวทางแก้:** ปรับเงื่อนไขเป็น composite (`myMins < fairShare` OR `overallApproval < 54` OR `rel.grudge >= 18` OR `govStability < 52`), หาพรรคที่ `rel.trust` ต่ำสุดจริง, กัน `!ldr.retired && !ldr.disqualified`, และอัปเดตความสัมพันธ์สมมาตร `pm ↔ ldr`

---

#### `[R1-06]` `[P1]` `[Layer 2: State Sync]` นายกฯ (ที่เป็นหัวหน้าพรรค) เกษียณ/เสียชีวิต หายจากทำเนียบนายกฯ (`world.pmHallOfFame`)
- **ผู้พบ:** Cognitive AI Analyst (`HC-03`)
- **ตำแหน่ง:** `src/engine/03_human_core.js:580-584` (`handleNpcRetirementOrPassing`), `src/engine/04_parliament_cabinet.js:275-282` (`allocateCabinet`)
- **ต้นเหตุ:** บรรทัด 581 เขียนทับ `world.parliament.pmNpcId = successor.id` **ก่อน** เรียก `TH26.allocateCabinet(world, rng)` ทำให้ `allocateCabinet` เห็น `prevPmId === nextPmId` จึงไม่เรียก `TH26.SpaceCyber.recordPmTerm()`
- **หลักฐานรันจริง:** นายกฯ ที่เกษียณในวาระทั้ง 2/2 รายใน 5 seeds × 20Y และ unit test (`pmTermsDays=1000`) ไม่ถูกบันทึกลง `world.pmHallOfFame` เลย (`0 → 0`)
- **แนวทางแก้:** เรียก `TH26.SpaceCyber.recordPmTerm` ก่อนเปลี่ยน `pmNpcId` หรือปล่อยให้ `allocateCabinet` เป็นผู้ตรวจพบและเปลี่ยนตัวนายกฯ หลัง `runByElection`

---

#### `[R1-07]` `[P1]` `[Layer 2 & 3: Constitutional Integrity]` ประธานสภาฯ นั่ง รมต. ควบ (ขัด รธน. ม.116/118) และผู้นำฝ่ายค้านหลุดซิงค์หลังเลือกตั้ง/ปรับ ครม.
- **ผู้พบ:** Parliamentary Political Scientist (`PARL-02`)
- **ตำแหน่ง:** `src/engine/04_parliament_cabinet.js:344-346, 408`, `05_elections_campaigns.js:549`
- **ต้นเหตุ:** `allocateCabinet()` ไม่ได้กรอง `world.pillars.speakers.houseSpeakerId` ออกจากรายชื่อผู้มีสิทธิ์เป็น รมต. และหลัง `resolveElectionDay()` / `runByElection()` / `runFloorCrossingAndNewParty()` ไม่ได้เรียก `TH26.syncSpeakersOnly(world)` ทันที
- **หลักฐานรันจริง:** 5 seeds × 20Y พบ `speakerInCabTicks = 5` (Seed 505: `NPC_MP_BKK_3` นั่งประธานสภาฯ ควบ รมว.ยุติธรรม) และ `oppLeaderMismatchTicks = 12` (ผู้นำฝ่ายค้านชี้ผิดพรรคยาวสูงสุด 30 วัน)
- **แนวทางแก้:** กรอง `houseSpeakerId` ออกจาก `allocateCabinet()` และเรียก `TH26.syncSpeakersOnly(world)` ท้าย `allocateCabinet()` และ `recountSeats()`

---

#### `[R1-08]` `[P1]` `[Layer 2 & 3: Role Collision]` ผู้บริหารท้องถิ่น (`LOCAL_EXEC` นายกเมืองพัทยา, `PAO`, `GOVERNOR`) นั่ง รมต./หัวหน้าพรรค/นายกฯ ควบตำแหน่งได้
- **ผู้พบ:** Parliamentary Political Scientist (`PARL-03`)
- **ตำแหน่ง:** `src/engine/04_parliament_cabinet.js:266-267, 344-346, 385, 1264-1267`
- **ต้นเหตุ:** `allocateCabinet` และ `electNewPmInSittingHouse` ขาดการกรอง `roleType === 'LOCAL_EXEC'` รวมถึงไม่เช็ค ID ผู้ดำรงตำแหน่งจริง (`world.clusters.pattayaMayorId`, `pr.paoId`, `pr.governorId`) เมื่อคนเหล่านั้นถูกดันขึ้นเป็นหัวหน้าพรรคก็เข้าไปนั่ง ครม. ทันทีโดยไม่พ้นตำแหน่งท้องถิ่น
- **หลักฐานรันจริง:** 5 seeds × 20Y พบ `localExecInCabTicks = 247`! ใน Seed 303 นายกเมืองพัทยา (`NPC_PATTAYA_2190_1711`) นั่งควบ **รมว.มหาดไทย (`MOI`)** นานเกือบ 4.75 ปี
- **แนวทางแก้:** สร้าง helper กลาง `isLocalOrNonParliamentaryExec(world, npc)` ตรวจทั้ง `roleType` (`PAO`, `GOVERNOR`, `LOCAL_EXEC`, `WATCHDOG`, `JUDGE`, `MILITARY`) และ active IDs แล้วบังคับใช้ใน `allocateCabinet()` และ `electNewPmInSittingHouse()`

---

#### `[R1-09]` `[P1]` `[Layer 1 & 2: Term Limit & M.151 Ban]` นายกฯ ครบวาระ 8 ปีค้างตำแหน่งตลอด 45 วันหาเสียง + รมต. ที่ถูกแบน 2 ปีจาก ม.151 ขึ้นเป็นนายกฯ ได้ทันที
- **ผู้พบ:** Parliamentary Political Scientist (`PARL-05`)
- **ตำแหน่ง:** `src/engine/04_parliament_cabinet.js:264-273`, `src/engine/09_world_gen_loop_save.js:547-561`
- **ต้นเหตุ:**
  1. เมื่อนายกฯ ครบ 8 ปี (`pmTermLimitReached = true`) แล้วโหวตนายกฯ ในสภา (`M.159`) ล้มเหลว ระบบเรียก `startElectionCampaign()` โดยไม่เรียก `allocateCabinet()` ให้นายกฯ รักษาการคนใหม่มารับช่วง → คนครบ 8 ปียังนั่งนายกฯ ต่ออีก 45 วัน (พบ `pmTermLimitStillPmTicks = 6` ใน Seed 303)
  2. `allocateCabinet()` บรรทัด 265 ไม่เช็ค `ministerBanUntilTick` สำหรับตำแหน่งนายกฯ → รมต. ที่เพิ่งถูกโหวตคว่ำ ม.151 ขึ้นเป็นนายกฯ ได้ทันที (ยืนยันใน Probe C #4)
- **แนวทางแก้:** เพิ่มเงื่อนไข `!(n.ministerBanUntilTick && world.tick < n.ministerBanUntilTick)` ในบรรทัด 265 และ 267 และเรียก `allocateCabinet` ก่อน `startElectionCampaign` เสมอเมื่อนายกฯ ครบวาระ 8 ปี

---

#### `[R1-10]` `[P1]` `[Layer 1 & 2: Math / Ideology Wiring]` `ideologyAffinity` อ่านคีย์ `party.ideology6.inst` ที่ไม่มีอยู่จริง ทำแกนปฏิรูปสถาบันของ รธน. ทั้ง 19 แพตเทิร์นเป็นศูนย์
- **ผู้พบ:** Constitutional & Factions Specialist (`CR-01`)
- **ตำแหน่ง:** `src/engine/16_constitutional_politics.js:319-335` (`ideologyAffinity`) และนิยามแพตเทิร์นบรรทัด 24–266
- **ต้นเหตุ:** ใน `03_human_core.js:25` มี 6 แกนคือ `['econ', 'social', 'national', 'authority', 'welfare', 'decentral']` **ไม่มี `inst`** แต่ทุกแพตเทิร์น รธน. ใช้ `axis.inst` เป็นน้ำหนักหลัก ทำให้ `id6['inst']` เป็น `undefined` (`0`) เสมอ แต่ยังบวกตัวหาร `cnt++` เป็น 4 ทำให้น้ำหนักแกนปฏิรูปหายไป 100% และเจือจางอีก 3 แกนลง 25%
- **ผลกระทบโดมิโน:** พรรคอนุรักษนิยมกับพรรคปฏิรูปสูญเสียความต่างทางอุดมการณ์ในการเสนอและโหวตแก้รัฐธรรมนูญ
- **แนวทางแก้:** ใน `ideologyAffinity` ให้ map `k === 'inst'` → `-(id6.authority || 0)` (เพราะ `inst > 0` คือปฏิรูปประชาธิปไตย ส่วน `authority > 0` คืออนุรักษนิยมเชิงสถาบัน)

---

#### `[R1-11]` `[P1]` `[Layer 2 & 3: State Sync & Dead Mechanic]` `MASS_DEFECT` (ยกมุ้งย้ายพรรค) ทิ้งหัวหน้ามุ้งไว้พรรคเดิม 100%, ทำ ครม. หลุดซิงค์ 20%, และไม่เกิดเองเลยใน 100 ปี
- **ผู้พบ:** Constitutional & Factions Specialist (`CR-02`)
- **ตำแหน่ง:** `src/engine/17_party_factions_promises.js:368-400, 432-473, 534-543` (`evaluateFactionRevolt`)
- **ต้นเหตุ:**
  1. **ทิ้งหัวหน้ามุ้งไว้พรรคเดิม (10/10 รอบใน Probe 2):** บรรทัด 436 ดึง สส.เขต ตามลำดับโดยไม่ย้าย `faction.leaderId` ทำให้ข่าวประกาศว่าหัวหน้ามุ้งแตกหักย้ายพรรค แต่ตัวจริงยังอยู่พรรคเดิมและมุ้งยังค้างในพรรคเดิม
  2. **ครม. หลุดซิงค์ (2/10 รอบใน Probe 2):** บรรทัด 436 ไม่กัน รมต. ใน ครม. และถ้าย้ายระหว่างพรรคร่วมด้วยกัน บรรทัด 468 ข้าม `allocateCabinet` ทำให้ `cab.partyId !== mpNpc.partyId`
  3. **ไม่เกิดเองเลย (`0` ครั้งใน 5 seeds × 20Y):** ตัวเลือก `NEGOTIATE_QUOTA` (`baseScore 46 + loyalty*0.25, risk 14`) ชนะขาด `MASS_DEFECT` (`baseScore 22, risk 44`) และรีเซ็ต `satisfaction += 12` ทุกครั้ง
- **แนวทางแก้:** ย้าย `faction.leaderId` ไปพรรคใหม่พร้อมลบ/ย้ายมุ้งออกจากพรรคเดิม, กรอง รมต. หรือเรียก `allocateCabinet` เสมอหากมี รมต. ย้ายพรรค, เลือกพรรคปลายทางด้วยอุดมการณ์+เงินทุน (ไม่ใช่แค่รวยสุด), และปรับสมดุลคะแนนให้เกิดการยกมุ้งย้ายพรรคได้จริงเมื่อ `quotaGap` สะสมหลายรอบ

---

#### `[R1-12]` `[P1]` `[Layer 2 & 3: Downstream Wiring & Phantom Keys]` แพตเทิร์น รธน. 4–5 ตัวเป็น "กระดาษเปล่า/ครึ่งเดียว" + ตัวแปรผี 3 ตัว (`viralHeat`, `bondYield10Y`, `senateBlockedBills`)
- **ผู้พบ:** Parliamentary Political Scientist (`PARL-04`, `PARL-07`) + Constitutional & Factions Specialist (`CR-03`, `CR-04`) *(รวมรายการซ้ำซ้อนแล้ว)*
- **ตำแหน่ง:** `16_constitutional_politics.js`, `05_elections_campaigns.js:477-527, 603-616`, `04_parliament_cabinet.js:630-632, 1243-1257`, `13_pillars_judiciary_bot.js:771`, `17_party_factions_promises.js:422, 512`
- **ต้นเหตุ:**
  1. **`CA_SEN_STRENGTHEN` (`senateCanVotePm`):** ถูกใช้เฉพาะโหวตนายกฯ กลางเทอม (`M.159`) แต่ **ไม่ถูกเช็คในวันเลือกตั้งใหญ่ (`05:477-527`)** แถมใน `electNewPmInSittingHouse` (`04:1252`) บวก `sg.seats || 10` คงที่ (=200) แทนที่จะ scale ตาม `senateSeats`
  2. **`CA_ELEC_GENDER_QUOTA` (`genderQuotaPct: 40`) & `CA_FISCAL_LOCAL` (`localFiscalSharePct: 50`):** เป็นกระดาษเปล่า 100% — ไม่มีโมดูลใดในเกมอ่านค่าทั้งสองไปคำนวณจริงหลังประกาศใช้
  3. **`CA_PM_DIRECT_ELECT` (`directPmElection`):** ให้แค่ `+0.6 govStability` รายสัปดาห์ แต่ระบบเลือกนายกฯ และ ม.151 ยังทำงานเหมือนระบบรัฐสภาเดิมทุกประการ
  4. **`CA_ELECTED_GOV_TIER1` / `ALL_76`:** ใน `05:603-616` บล็อก `if (hasElectedGov)` ซ้อนอยู่ใต้ `if (winnerP.id !== curPartyId)` ทำให้จังหวัดที่พรรคเดิมชนะซ้ำไม่เปลี่ยนเป็นผู้ว่าฯ เลือกตั้ง (Probe 3: แปลงได้แค่ **13/76 จังหวัด**) และ `13_pillars_judiciary_bot.js:771` ยังสั่งโยกย้ายแต่งตั้งข้าราชการ มท. ทับผู้ว่าฯ เลือกตั้งได้อีก
  5. **3 ตัวแปรผี:** เขียน `world.society.media.viralHeat` แทน **`socialViralTemp`** (3 จุด), เขียน `world.economy.bondYield10Y` แทน **`world.sovereign.bondYield10YPct`** (`16:671`), และอ่าน `world.parliament.senateBlockedBills` (`16:357`) ทั้งที่ `04:631` ไม่เคยนับเพิ่ม
- **แนวทางแก้:**
  - ดึง helper `computeSenatePmSupport` มาใช้ทั้งวันเลือกตั้งและ M.159 พร้อม scale ตาม `senateSeats`
  - ต่อสาย `genderQuotaPct` เข้าการสุ่มเพศ สส./ครม. ใน `05`/`04`, ต่อ `localFiscalSharePct` เข้าดุลงบ/GPP จังหวัดใน `06`, ย้าย `if (hasElectedGov)` ออกนอก `if (winnerP.id !== curPartyId)` และกัน `13:771` ไม่ให้ทับผู้ว่าฯ เลือกตั้ง
  - แก้ชื่อตัวแปรทั้ง 3 ให้ตรงกับ canonical key และนับ `senateBlockedBills++` ใน `04:631`

---

### 🟡 ระดับ P2 — Medium (ความสมเหตุสมผล, สมดุล, State Sync ย่อย, Defense-in-Depth)

#### `[R1-13]` `[P2]` `[Layer 2: Explainability]` `reasonTh` ของ Human Core อ้างปัจจัยที่เป็นค่าลบ 147 ครั้ง และ 2 กิ่งคำอธิบายตายสนิท (`0 / 9,477`)
- **ผู้พบ:** Cognitive AI Analyst (`HC-04`)
- **ตำแหน่ง:** `src/engine/03_human_core.js:423-435` (`evaluateOptions`)
- **ต้นเหตุ:** ใช้ `Math.abs(relBias) > 5.5` และ `Math.abs(ideoFit) > 4.5` จึงอ้างเหตุผลทั้งที่ปัจจัยนั้นติดลบ (ผลักออกไม่ใช่ผลักเข้า — พบ **147 ครั้ง** จาก 9,477 การตัดสินใจ) ส่วนกิ่ง `riskCost > 8 && c.risk <= 20` กับกิ่ง `memBias` ยิง **0 / 9,477 ครั้ง** (เพราะเพดานคณิตศาสตร์ไม่ถึง 8 และถูก `if/else if` บัง)
- **แนวทางแก้:** จัดอันดับเฉพาะปัจจัยที่ส่งแรงบวกต่อตัวเลือกที่ชนะ (ใช้ `argmax` แทน `if/else if` ตายตัว) และวัดความระวังตัวจาก `maxRejectedRiskCost - chosen.riskCost`

---

#### `[R1-14]` `[P2]` `[Layer 3 & 4: AI Realism]` 3 จาก 8 Drives (`belonging`, `autonomy`, `purpose`) แช่แข็ง 100% ตลอดเกม + `respect`/`fear`/`loyaltyToOffice` ไม่ถูกต่อสาย
- **ผู้พบ:** Cognitive AI Analyst (`HC-05`)
- **ตำแหน่ง:** `src/engine/03_human_core.js:267, 273-278, 361, 510-525`
- **ต้นเหตุ:** `tickMindMonthly` อัปเดตแค่ 5 drives ทำให้ `549/549` NPCs ที่อยู่ครบ 20 ปีมีค่า `belonging`/`autonomy`/`purpose` คงที่ 0.00 ตลอดชีวิตทั้งที่ `04`/`07`/`11`/`13` ส่งมาคำนวณจริง, `updateRelation` ไม่เคยใช้ `respect`/`fear` และคัดทิ้งความสัมพันธ์โดยไม่ดู `trust`, ส่วน `loyaltyToOffice` ไม่ได้ถูกใช้ใน `evaluateOptions`
- **แนวทางแก้:** เพิ่ม mean-reversion รายเดือนให้ครบ 8 drives, รวม `Math.abs(trust)` ในสูตรคัดทิ้งความสัมพันธ์ (บรรทัด 278), และต่อ `loyaltyToOffice` เข้ากับการคำนวณความเสี่ยงงูเห่า/การปะทะสถาบัน

---

#### `[R1-15]` `[P2]` `[Layer 2: State Sync]` หัวหน้ามุ้งกลายเป็น Zombie ชั่วคราวจาก 2 ทาง (`handleNpcRetirementOrPassing` + `pruneInactiveNpcs`)
- **ผู้พบ:** Cognitive AI Analyst (`HC-06`) + Constitutional & Factions Specialist (`CR-05`) *(รวมรายการซ้ำซ้อนแล้ว)*
- **ตำแหน่ง:** `src/engine/03_human_core.js:538-778`, `src/engine/05_elections_campaigns.js:222-257`
- **ต้นเหตุ:** (1) เมื่อหัวหน้ามุ้งเกษียณ/ตาย `handleNpcRetirementOrPassing` ไม่เปลี่ยน `f.leaderId` ทันที (**23 zombie leader-months** ใน 5 seeds × 20Y) และ (2) `pruneInactiveNpcs` ลืมใส่ `party.factions[].leaderId` ใน `protectedIds` ทำให้ลบหัวหน้ามุ้งบัญชีรายชื่อทิ้ง (**8 ราย** ใน 5 seeds × 20Y)
- **แนวทางแก้:** เพิ่ม `f.leaderId` เข้า `protectedIds` ใน `pruneInactiveNpcs` และเพิ่มการหมุนหัวหน้ามุ้งทันทีใน `handleNpcRetirementOrPassing`

---

#### `[R1-16]` `[P2]` `[Layer 2: Save/Load Sanitization]` `deserializeWorld` ใช้ชื่อฟิลด์ผิด (`cn.name`, `m.summary`/`actorId`/`intensity`) และยังไม่กรองฟิลด์ใหม่ v0.8–v1.0
- **ผู้พบ:** Principal Simulation Engineer (`SIM-03`) + Constitutional & Factions Specialist (`CR-08`) *(รวมรายการซ้ำซ้อนแล้ว)*
- **ตำแหน่ง:** `src/engine/09_world_gen_loop_save.js:685-690, 805-882`
- **ต้นเหตุ:** บรรทัด 829 กรอง `cn.name` แต่ของจริงชื่อ **`cn.charterName`**; บรรทัด 809–812 กรอง `m.summary`/`m.actorId`/`m.intensity` แต่ `addMemory` ใช้ **`m.summaryTh`/`m.targetId`/`m.weight`** และฟิลด์ใหม่ (`lastHeadlineTitle`, `pmHallOfFame`, `constitution.amendmentRules`/`activeAmendment`/`amendmentHistory`, `megaprojects.completed`/`cancelled`, `defense.procurementLog`/`frontiers`, `spaceCyber.cyberLog`, `sovereign.history`, `parliament.coalitionMou`/`activePledges`) ยังหลุดผ่าน fuzz test `<img src=x onerror=...>`
- **แนวทางแก้:** แก้ชื่อฟิลด์ให้ตรงและเพิ่มลูป sanitize ให้ครบทุกฟิลด์ใหม่ของ v0.8–v1.0

---

#### `[R1-17]` `[P2]` `[Layer 1 & 5: Architecture & Cross-Module]` 8 จาก 12 EventBus Topics เป็น Orphan ไร้ผู้รับฟัง + รหัสจังหวัดผิดในโมดูล 19 (`MHS`/`SRI`) + Orphans หลัง Prune
- **ผู้พบ:** Principal Simulation Engineer (`SIM-04`, `SIM-05`, `SIM-06`)
- **ตำแหน่ง:** `01_core_rng_bus.js:168-183`, `09_world_gen_loop_save.js:33-76, 591`, `19_defense_procurement_conflict.js:30-31`
- **ต้นเหตุ:**
  1. มี 8 EventBus topics (`GOVERNMENT_CHANGED`, `AMENDMENT_PROPOSED`, `CONSTITUTION_AMENDED`, `MEGAPROJECT_LAUNCHED`, `MEGAPROJECT_COMPLETED`, `POLICY_REGIME_CHANGED`, `SATELLITE_LAUNCHED`, `EMERGENCY_DECREE_PROCLAIMED`) ที่ emit แต่ไม่มี listener เลย
  2. `19_defense_procurement_conflict.js:30-31` ใช้รหัส `'MHS'` (ของจริงใน `02_thailand_geo_77.js` คือ **`'MSN'`** แม่ฮ่องสอน → lookup พลาดเป็น `undefined`) และใช้ `'SRI'` (**สระบุรี** ภาคกลาง!) แทนศรีสะเกษ (`'SSK'`) หรือสุรินทร์ (`'SRN'`) ในชายแดนตะวันออก
  3. `stepDay()` บรรทัด 591 เรียก prune รายปีด้วย `world.tick % 365 === 0` (คลาดเคลื่อนปีอธิกสุรทิน) และทิ้ง orphan ID ใน `pmTermsDays` (1–4 ราย/seed) กับ `appointment.appointerNpcId` (12–39 ราย/seed)
- **แนวทางแก้:** แก้ `'MHS'→'MSN'`, `'SRI'→'SSK'` ในโมดูล 19, ผูก listener หรือเก็บกวาด EventBus พร้อมเพิ่ม `off()`/dedupe, ใช้ `prevDt.year !== curDt.year` ในบรรทัด 591 และล้าง orphan keys ใน `pruneInactiveNpcs`

---

#### `[R1-18]` `[P2]` `[Layer 3: World Symmetry & Realism]` ยุบ สว. (`CA_SEN_ABOLISH`) ไม่ปลดประธาน สว. + งบเกรด A (`porkBudgetB`) สูงถึง 1.73 ล้านล้านแบบไร้ต้นทุนการคลัง
- **ผู้พบ:** Constitutional & Factions Specialist (`CR-06`, `CR-07`)
- **ตำแหน่ง:** `16_constitutional_politics.js:653-668`, `17_party_factions_promises.js:16, 313-353`
- **ต้นเหตุ:**
  1. `CA_SEN_ABOLISH` ปลดเฉพาะ `roleType === 'SENATOR'` แต่ประธาน สว. มี `roleType === 'SPEAKER'` จึงยังนั่งเป็นประธานวุฒิสภาทั้งที่ `senateSeats === 0`
  2. `distributePorkBudget` แจกงบสูงสุด 48 พันล้าน/จังหวัด รวมทั้งประเทศพุ่งถึง **1,735.4 พันล้านบาท/ปี** (~48% ของงบประมาณแผ่นดิน!) โดยไม่หักดุลงบประมาณและไม่มีโมดูลเศรษฐกิจใดนำ `pr.porkBudgetB` ไปใช้จริง
- **แนวทางแก้:** ปลด `senateSpeakerId` เมื่อยุบ สว., ปรับสเกล `porkB` ลงสู่ระดับสมจริง (`0.5–8B`/จังหวัด รวม ~150–350B) และเชื่อมผลกับความนิยม/GPP จังหวัดหรือดุลการคลัง

---

#### `[R1-19]` `[P2]` `[Layer 2 & 3: Local Elections & Clan Defection]` เลือกตั้งท้องถิ่นเปลี่ยนพรรคคนเดิมแทนเปลี่ยนตัวบุคคล + บ้านใหญ่ย้ายขั้วดึงหัวหน้าพรรคติดไปด้วยได้
- **ผู้พบ:** Parliamentary Political Scientist (`PARL-06`, `PARL-08`)
- **ตำแหน่ง:** `04_parliament_cabinet.js:1035, 1060-1075`, `05_elections_campaigns.js:608-636`
- **ต้นเหตุ:**
  1. `runLocalExecutiveElections` เมื่อพรรคอื่นชนะผู้ว่าฯ กทม./นายก อบจ./ผู้ว่าฯ เลือกตั้ง กลับไปเขียนทับ `gov.partyId = winnerP.id` บน NPC คนเดิม (ทำให้คนเดิมสลับพรรคทุก 4 ปี ต่างจากนายกพัทยาที่ปลดคนเก่าและสร้างคนใหม่) และเขียนทับ `clanHead.partyId` โดยไม่เช็คว่าเป็น สส./หัวหน้าพรรคหรือไม่
  2. `MOVE_CLAN` ใน `04:1067` ไม่ได้กัน `mp.id === oldParty.leaderId` และไม่ได้อัปเดต `clanHead.partyId = leadGovParty.id`
- **แนวทางแก้:** ให้เลือกตั้งท้องถิ่นใช้แพตเทิร์นปลดคนแพ้-สร้างคนใหม่เหมือนนายกพัทยา, กัน `oldParty.leaderId` ใน `MOVE_CLAN`, และซิงค์ `clanHead.partyId` ให้ตรงกัน

---

### 🟢 ระดับ P3 — Low (Polish & Code Hygiene)

#### `[R1-20]` `[P3]` `[Layer 2 & 3: Narrative & Edge Cases]` `#แบน` บอยคอตบริษัทไม่อัปเดตเคส ก.ล.ต./จิตใจ CEO + ขอบเคสเล็กน้อยในสภา/พรรคเล็ก
- **ผู้พบ:** Cognitive AI Analyst (`HC-07`) + Parliamentary Political Scientist (`PARL-09`)
- **ตำแหน่ง:** `12_political_drama_backroom.js:149-167`, `04_parliament_cabinet.js:400, 675, 686`, `05_elections_campaigns.js:432-460`
- **ต้นเหตุ:** (1) `#แบน` อ้าง ก.ล.ต. ตรวจสอบแต่ไม่สร้างผลต่อเคส ก.ล.ต. หรือ `stress`/`mood`/`memory` ของ CEO; (2) `allocateCabinet` fallback ใส่ `partyId: chosenParty.id` แทน `minister.partyId`; (3) หลังยุบ สว. ข่าวกฎหมายยังขึ้น `(สส. X-Y, สว. 0/0)`; (4) ยุบพรรคเล็กไม่โอน `clan.partyId`/`paoPartyId` ไปพรรคที่รับควบรวม
- **แนวทางแก้:** ใส่ผลจิตใจ CEO ใน `#แบน`, ใช้ `minister.partyId`, ซ่อน `สว. 0/0` เมื่อ `senCap <= 0`, และโอน reference พรรคเล็กตอนยุบพรรค

---

#### `[R1-21]` `[P3]` `[Layer 1: Hygiene]` Comment จำนวนจังหวัด/เขตใน `02_thailand_geo_77.js` ไม่ตรงข้อมูลจริง, `safeColor` รับ hex 5/7 หลัก, และ `sanitizeStr` ซ้ำซ้อน
- **ผู้พบ:** Principal Simulation Engineer (`SIM-07`)
- **ตำแหน่ง:** `02_thailand_geo_77.js:25, 49, 91, 98`, `01_core_rng_bus.js:62-65`, `09_world_gen_loop_save.js:616-618`
- **แนวทางแก้:** อัปเดต comment ให้ตรงยอดจริง (`CENTRAL 15/93`, `NORTH 17/70`, `WEST 4/16`, `SOUTH 14/59`), ล็อก regex `safeColor` เป็น `{3,4,6,8}` หลักเท่านั้น, และเรียกใช้ `TH26.sanitizeStr` ร่วมกัน

---

## 3. สิ่งที่ตรวจสอบแล้วว่าสะอาดสมบูรณ์ (Verified Clean in Round 1)
- **400+100 = 500 สส. & 77 จังหวัด:** 0 ความคลาดเคลื่อนตลอด 100 ปีจำลอง (5 seeds × 20Y), พิกัด 77 จังหวัดอยู่ใน polygon ประเทศไทยครบทุกจุด, งบ 20 กระทรวงรวมได้ `1.000000` เป๊ะ
- **Post-Day-1 Save→Load Determinism:** 100% bit-exact เมื่อเซฟตั้งแต่ Day 1 เป็นต้นไป และขนาดเซฟปีที่ 30 คุมอยู่ที่ `1.65–1.88 MB`
- **Human Core Math & Bounds:** 0 `NaN`/`Infinity`, `values` รวมได้ `100` ครบทุก NPC, ไม่มี `rel`/`mem`/`log` บวมเกินลิมิต, `CA_DIRECT_REF_CDA` คง `requireReferendumForCore: true` ถูกต้อง, `activePledges` ไม่มี orphan หลังเปลี่ยนรัฐบาล
