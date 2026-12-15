# THAILAND 2026 — คู่มือจุดเสี่ยงและสัญญาปรับจูนก่อนเขียนโค้ด (`v1.2.0` → `v1.5.0`)

> **ฐานโค้ดอ้างอิง:** `THAILAND 2026 v1.1.0` (`index.html` = `1067.7 KB`, 20 โมดูลเอนจิน `01_..20_` + `src/ui.js`, ผ่าน **`465 / 465 PASS, 0 FAIL, ESLint 0 errors`**, Y30 Save สูงสุด `2.37 MB`)  
> **เอกสารสเปกเป้าหมาย:** `ideas/Thailand2026_All_Design_Specs_Master_Pack/` (โมดูล `21_`–`26_` + คลัง Archive 7 เล่ม)  
> **วัตถุประสงค์:** ป้องกันไม่ให้การพัฒนาโมดูลใหม่ `21_`–`26_` ไปชน **Hard Locks (`AGENTS.md`)**, **ระบบที่เพิ่งสร้างเสร็จใน `v1.0.1–v1.1.0`** (เช่น `TH26.MediaEngine`), หรือ **ชุดทดสอบ 465 ข้อ**

---

## 1. จุดเสี่ยงระดับระบบกลาง (Global Hard Locks & Regression Traps)

ข้อเหล่านี้ **ต้องยึดทุกแพตช์** ไม่ว่าจะเริ่มทำโมดูลใดก่อน:

1. **Ver-Lock ใน `tests/v110_wave5_polish.js:37` (จะพังทันทีที่ขยับเป็น `1.2.0`):**
   - บรรทัด 37 เช็ก `TH26.VERSION === '1.1.0' && pkg.version === '1.1.0'` แบบเท่ากับเป๊ะ (ต่างจาก `v070..v104` ที่ใช้ `>=`)
   - **ต้องแก้:** เปลี่ยนเป็นเช็ก SemVer `>= 1.1.0 && TH26.VERSION === pkg.version` ทันทีที่ขึ้น `v1.2.0`
2. **ห้ามใช้ `Math.random()` และห้ามกิน `world.rngState` หลัก:**
   - โมดูลใหม่ `21_`–`26_` ต้องสร้าง Forked RNG ด้วย `new TH26.SeededRNG(((world.seed >>> 0) ^ SALT ^ Math.imul(world.tick | 0, 2654435761)) >>> 0)` (หมายเหตุ: **ไม่มีฟังก์ชัน `TH26.createRng()`** ในโค้ดจริง)
   - ทุกครั้งที่โมดูลใหม่เรียก `TH26.Mind.evaluateOptions(...)` หรือ `runFloorCrossingAndNewParty(...)` ให้ส่ง `forkedRng` เข้าไป เพื่อไม่ให้กวน trajectory ของระบบเดิม
3. **100% Bit-Exact `exactJson` & XSS Sanitization (`09_world_gen_loop_save.js`):**
   - ทุกฟิลด์ใหม่ใน `world` ต้องถูก initialize ตั้งแต่ Day 0 (`createWorld`) และถูก sanitize ใน `deserializeWorld()` โดย **ไม่เปลี่ยนชนิดข้อมูล/ลำดับคีย์** ในเซฟปกติ (`serialize(deserialize(serialize(w))) === serialize(w)`)
   - **กับดักคลาสสิก:** ห้ามเรียก `TH26.safeId(null)` ตรงๆ (จะกลายเป็น `""` ทำให้ `exactJson` พัง — ต้องเช็ก `if (v) v = TH26.safeId(v)`), ห้ามใช้ `sPct` กับค่าที่ติดลบได้, และใช้ลูกศร Unicode `→` แทน `->` ในข้อความ (เพราะ `sanitizeStr` ตัด `<` และ `>`)
4. **เพดานขนาดไฟล์เซฟ Y30 (`< 3.0 MB`, ปัจจุบัน `2.37 MB` เหลือพื้นที่ ~`630 KB`):**
   - `tests/v050_wave1.js:231` ล็อก `maxSaveBytes < 3.0 MB`
   - **ห้าม** pin อดีต NPC (`leaderId`, `signedById`, `accusedId` ที่จบคดีแล้ว) ไว้ใน `pruneInactiveNpcs` ให้เก็บเป็น Snapshot String (`name`, `partyName`) และจำกัดขนาดทุก Array (`ventures<=4`, `residues<=48`, `scars<=32`, `contracts<=6`, `shadowNodes<=6`, `traumas<=4`, ล้าง `formation` & `pollsByOutlet` เป็น `null` หลังตั้งรัฐบาลเสร็จ)
5. **ห้ามมี Raw English Enum หลุดหน้าจอ & ห้ามใช้คำต้องห้าม `ผบ.สส.`:**
   - ทุก `domain` ใหม่ที่ส่งเข้า `Mind.evaluateOptions` ต้องลงทะเบียนใน `DOMAIN_LABELS_TH` (`src/ui.js:49-96`)
   - ทุก `redLine` ใหม่ (เช่น `NEVER_JOIN_FOREIGN_WAR` ของ `23_`) ต้องลงทะเบียนใน `RED_LINE_LABELS` (`src/engine/03_human_core.js:27-34`)
   - ห้ามพิมพ์รหัสตัวแปรดิบ (`tfp`, `twoSpeed`, `trust`, `TH_SPACEPORT_SOUTH`) ลง UI/Chronicle
   - `tests/v110_wave5_polish.js:178` ตรวจ `!html.includes('ผบ.สส.')` → ต้องใช้ **`ผบ.ทสส.`** เท่านั้น
6. **15 Top-Level `.nav-btn` Tabs Lock + Strict SHA-256 Offline CSP:**
   - `tests/ui_smoke.js`, `v060`, `v080`, `v090`, `v100`, `v104` ล็อกจำนวนแท็บหลักบนสุดไว้ที่ **`15` แท็บเป๊ะ** ทุกหน้าจอใหม่ต้องใส่เป็น **Sub-Tab** ภายในแท็บเดิม
   - ทุกครั้งที่แก้ `src/*` ต้องรัน `npm run build` เพื่อให้ `tools/build.js` อัปเดต SHA-256 CSP ใน `index.html` ตรงกัน
7. **EventBus Zero-Orphan Rule (`R1-17` ใน `tests/v104_wave4_ux_mobile.js`):**
   - ทุก EventBus topic ใหม่ที่ `world.bus.emit(...)` ต้องมี listener 0-RNG จดทะเบียนไว้ใน `registerBusHandlers` (`09_world_gen_loop_save.js`) ไม่งั้นเทสต์ `zero orphan topics` จะพัง
8. **การแก้หนี้สาธารณะต้องผ่าน `TH26.addPublicDebtDelta(world, deltaPct)` เสมอ:**
   - ห้ามบวก/ลบ `world.economy.publicDebtPct` ตรงๆ เพื่อให้ `pendingDebtDelta` และ `TH26.LIMITS.DEBT_MIN..DEBT_MAX` (`38..95`) ทำงานสมมาตร

---

## 2. จุดเสี่ยง & การปรับจูนสำหรับชุด `24_` + `25_` (Living Election, Social Warfare & Coalition Drama)

> **สถานะ:** พร้อมทำสูง (แนะนำเริ่มเป็น **เฟส 1 / `v1.2.0`**) แต่ **ห้ามเขียนตามสเปก `world.mediaFeed` ตรงๆ**

| # | จุดเสี่ยง / ความขัดแย้งกับ `v1.1.0` | ผลกระทบถ้าไม่แก้ | วิธีแก้ที่ถูกต้อง (Reconciliation Contract) |
| :-: | :--- | :--- | :--- |
| **1** | **ชนกับ `TH26.MediaEngine` ที่สร้างไว้แล้วใน `v1.0.4`** (`07_corruption_courts_media.js:725-1746`) — สเปก `24_`/`25_` ขอสร้าง `world.mediaFeed.{trending,posts,news,pollsByOutlet}` ใหม่ | ซ้ำซ้อน 2 ระบบ, กินเซฟบวม, ขัดกับ UI โซเชียล/ห้องข่าวใน `src/ui.js:1755-1972` และ `tests/v104_wave4_ux_mobile.js` | **ห้ามสร้าง `world.mediaFeed`** ให้ Export `TH26.MediaEngine.pushSocialPost()` / `pushNewsArticle()` ใส่ฟิลด์เสริม `channel: 'OPEN'|'CLOSED'`, `isDisinfo`, `factChecked`, `partyId` ลง `world.society.media` เดิม (ต้องกรอก `sourceTh`, `impactTh`, `netizenVoices` ครบตาม `v104`), เติมสำนักข่าว `TV_DEBATE`/`POLLSTER`/`ECT_OFFICIAL` และเก็บโพล 4 สำนักที่ `world.election.pollsByOutlet` (ล้างเป็น `null` หลังตั้งรัฐบาล) |
| **2** | **`oppMinDays === 0` พังช่วงต่อรองตั้งรัฐบาล 10–30 วัน** (`tests/v050_wave2.js:116-129`) | ถ้า `resolveElectionDay` ตั้ง `el.active = false` หรือล้าง `p.inGovernment` ก่อนโหวตนายกฯ ผ่าน จะมีรัฐมนตรีพรรคฝ่ายค้านค้างใน ครม. ทันที | คง **`world.election.active = true`** ตลอดทั้ง 2 ช่วงโดยเพิ่ม `el.phase = 'CAMPAIGN' | 'FORMATION'`, คง `p.inGovernment` รัฐบาลรักษาการไว้จนกว่าโหวตนายกฯ ผ่าน แล้วค่อยสลับ `inGovernment` + เรียก `allocateCabinet` + ตั้ง `el.active = false` + ยิง `ELECTION_COMPLETED` & `GOVERNMENT_CHANGED` |
| **3** | **Direct `resolveElectionDay` & 10Y Election Count** (`v101:103`, `run_tests:83`, `v052:178`) | `v101` เรียก `resolveElectionDay` ตรงแล้วเช็กว่า สส.ถูกตัดสิทธิ์ถูกแทนที่ทันที; `run_tests` บังคับมีเลือกตั้ง `>= 2` ครั้งใน 10 ปี | นับคะแนน + จัดที่นั่ง `400+100=500` + แทนที่ สส.ถูกตัดสิทธิ์ **แบบ Synchronous ใน `resolveElectionDay` ตามเดิม** แล้วส่งไม้ต่อเฉพาะ "จัดตั้งรัฐบาล" ให้ `25_` (คุมเวลาต่อรอง `10–28` วัน และคุมโอกาสยุบสภาซ้ำหลังโหวตรอบ 3 ให้ `< 5–8%`) |
| **4** | **กกต. ใบส้ม/เหลือง/แดง & ยุบพรรค ทำ 500 สส. หาย หรือเกิด Zombie** (`v050:w1`, `v050:w2`, `v051`) | ลบ `seat.mpId`/`seat.partyId` จะทำ `totalSeats < 500`; ทิ้ง สส./หัวหน้าพรรคถูกตัดสิทธิ์จะทำ `seatedDisqualified > 0` | **ใบส้ม:** ใช้ธง `seat.ectSuspended = true` (ห้าม null `mpId`/`partyId`) จนกว่า `runByElection` จะทำงาน; **ใบเหลือง/แดง/ยุบพรรค:** โอน สส.เขต + บัญชีรายชื่อ + `paoPartyId` + `clan.partyId` ให้พรรคที่เหลือครบ `500` ทันที (เคารพ `partyDissolutionRestricted`, คงพรรค active `>= 5`) และอ่านประธาน กกต. แบบ dynamic (`watchdogs.find(w => w.id === 'ECT')`) |
| **5** | **`negotiatedMinistryLocks` ใน `allocateCabinet` & `pmHallOfFame`** (`04_`, `v051`, `v102:275`) | ล็อกกระทรวง `PMO` ทำนายกฯ หลุด; บันทึกนายกฯ รักษาการ `< 15` วันทำให้ `v102` (`daysServed >= 15`) พัง | เพิ่มพารามิเตอร์ที่ 4 `ministryLocks` ใน `allocateCabinet` โดย **ห้ามล็อก `PMO`**, ตรวจว่าพรรคที่ล็อกยัง `active && inGovernment`, หักโควตา Hamilton อย่างถูกต้อง, ซิงก์ `c.partyId === minister.partyId`, และกันไม่ให้บันทึกนายกฯ รักษาการ `< 15` วันลง `pmHallOfFame` |
| **6** | **กติการัฐธรรมนูญ `senateCanVotePm` & `directPmElection`** (`05_`, `16_`, `v103`) | โหวตนายกฯ ใน `25_` อาจข้ามเงื่อนไข สว. ร่วมโหวต หรือเลือกนายกฯ โดยตรง | รอบโหวตนายกฯ ใน `25_` ต้องเรียก `TH26.computeSenatePmSupport(world, leadParty)` เมื่อ `senateCanVotePm` เปิดอยู่ และลัดข้ามด่านตีตกสภาเมื่อ `directPmElection === true` |
| **7** | **Caretaker Lock ระหว่างหาเสียง** (`13_`, `15_`, `v080`) | สั่งบล็อกทุกการเรียกอาจทำเทสต์ที่ยิง `forceTrigger` พัง | บล็อกเฉพาะรอบอัตโนมัติ (autonomous) เมื่อ `world.election.active === true` แต่ยังอนุญาต `forceTrigger` / God-Sandbox |

---

## 3. จุดเสี่ยง & การปรับจูนสำหรับชุด `21_` + `22_` + `23_` (Strata Trilogy)

> **สถานะ:** พร้อมทำสูง (แนะนำทำเป็น **เฟส 2 / `v1.3.0`–`v1.4.0`** หรือจะสลับขึ้นก่อนเฟส 1 ก็ได้)

| # | จุดเสี่ยง / ความขัดแย้งกับ `v1.1.0` | ผลกระทบถ้าไม่แก้ | วิธีแก้ที่ถูกต้อง (Reconciliation Contract) |
| :-: | :--- | :--- | :--- |
| **1** | **Baseline ขั้วโลกใน `08_external_world_climate.js:85-86`** | สเปก `22_` สมมติทุกขั้วคืนค่าเข้า `68` แต่ `v1.1.0` คืนค่าเข้าฐานรายขั้ว (`USA:68, CHN:74, JPN_KOR:82, EU:66, ME:64, ASEAN:72`) จะทำให้ความสัมพันธ์ญี่ปุ่น/จีนเพี้ยน | `relationTarget(world, blocId)` ต้องอิง **`baseRel` จาก `GLOBAL_BLOCS_TEMPLATE`** (`clamp(baseRel + bias * 0.55, 20, 94)`) ไม่ใช่เลข `68` คงที่; ห้ามเพิ่มขั้วที่ 7 (`RUS` อยู่ที่ `world.defense.nonAlignedVendors.RUS`) |
| **2** | **กับดัก Aging Ratchet พัง `v050:w2` (`agingRoseSeeds === 5/5`)** | `11_` `techMitigation` (`<=0.11/m`) + `21_` cohort (`-0.05/m`) + `23_` `SH_MUTUAL_CARE_NETWORK` (`-0.03/m`) รวม `-0.19/m` แซงอัตราเพิ่ม `+0.17/m` จน aging ติดลบ | **ล็อกเพดานลด aging รวมทุกแหล่ง `<= 0.12/เดือน`** (สุทธิยังโตอย่างน้อย `+0.05/เดือน` ทุก seed) |
| **3** | **รหัสจังหวัดผิด `MHS` vs `MSN`** (`21_` §7.2) | `02_thailand_geo_77.js:58` และ `19_:31` ใช้ **`MSN`** (แม่ฮ่องสอน) ถ้า hardcode `MHS` จะหาจังหวัดไม่เจอ (`undefined`) | อ่านรายชื่อจังหวัดชายแดนจาก `TH26.Defense.FRONTIER_ZONES` แบบ dynamic |
| **4** | **Megaproject Cancel Array ใน `15_megaprojects_spatial_engine.js:451-462`** | `v1.1.0` ตั้ง `proj.cancelled = true` และตัดจาก `mp.active` แต่ยังไม่ได้ `push` เข้า `mp.cancelled[]` (ทั้งที่ `09_:1166` รองรับการ sanitize แล้ว) และ cap `structuralGdpBoost` อยู่ที่ `1.15` | เพิ่ม `mp.cancelled.push({...})` ใน `15_` พร้อมเรียก hook `TH26.Evolution.onMegaproject(...)` |
| **5** | **`18_sovereign_markets_reforms.js:430-520` มี Ranking 2 ชั้น** | ถ้าฉีด `regimeBias` (`±12`) เฉพาะตอน `evaluateOptions` ตัวเลือกที่ถูกล็อบบี้อาจตกรอบ `rankScore` ไปก่อน | ฉีด `regimeBias` ทั้งใน `addCand(..., rankScore)` และใน `mindOpts.baseScore` (คง `no-op` เมื่อ bias เป็น `0`) |
| **6** | **ฟิลด์ที่ไม่มีหรือโครงสร้างต่างใน `v1.1.0`** | อ่านผิดโครงสร้างจะเกิด `NaN` หรือ `undefined` | (a) `world.parliament.pmTermsDays` เป็น **Object map `[pmNpcId]`** ไม่ใช่เลขเดี่ยว; (b) อ่านกฎหมาย `oneTime` จาก `world.parliament.enactedOneTimeBills`; (c) ไม่มี `promiseGrade` — คำนวณจาก `activePledges`/`pledgeHistory`/`coalitionMou.cohesion`; (d) ผบ.ทบ. อยู่ที่ `world.security.armyChiefId` (ไม่ใช่ใน `pillars.brass`); (e) เพิ่ม `runnerUp` ใน `03_` `evaluateOptions` (ไม่ persist) |
| **7** | **`createMind` ไม่รับ `world` + คุมขนาด `corporations` / `groups`** | `run_tests.js:42-43` เช็ก Day-0 `corporations.length === 22` และ `groups.length === 8`; `src/ui.js:1946` เขียน `8 กลุ่ม` แข็งไว้ | (a) ใช้ `TH26.ShadowMemory.applyTraumaToNpc(world, npc)` หลังสร้าง NPC (0 main-RNG); (b) คง `corporations.length === 22` เสมอ (เก็บบริษัทเกิดใหม่ใน side-ledger `firms[]`); (c) กลุ่มเกิดใหม่ (`<= 2`) เกิดเฉพาะหลัง Day 0 และแก้ UI เป็น `${w.society.groups.length} กลุ่ม`; (d) แยก `softPowerStock` ออกจาก `clusters.softPowerIndex` (`v050:w2` เช็ก `< 95`) |
| **8** | **Dual-Narrative UI & `RED_LINE_LABELS`** (`23_`) | `23_` §5 มีตัวอย่างพิมพ์คำดิบ `tfp`, `twoSpeed`, `trust` และเพิ่ม `NEVER_JOIN_FOREIGN_WAR` | แปลงชื่อ Stock/Overlay/Scar/Posture ทุกตัวเป็นภาษาไทยในตาราง label และเพิ่ม `NEVER_JOIN_FOREIGN_WAR` ใน `03_human_core.js` `RED_LINE_LABELS` |

---

## 4. จุดเสี่ยงสูงสุดสำหรับชุด `26_` (Civil-Military Rupture & Transition)

> **สถานะ:** **NO-GO หากเขียนตามสเปกดิบ — ทำได้หลังใส่ 8 Design Locks และควรทำเป็นเฟส 3 (`v1.5.0`) หลัง `22_`–`25_` พร้อมแล้ว**

| # | จุดชน Hard Lock / ชุดทดสอบ | รายละเอียดความเสี่ยง | Design Lock บังคับก่อนลงโค้ด |
| :-: | :--- | :--- | :--- |
| **1** | **ความเป็นกลาง & ชื่อสมมติ (`AGENTS.md` §1.2)** | สเปกยกตัวอย่างชื่อ `"ประชารัฐพัฒนา"`, `สว. 250`, `#ปิดสวิตช์สว`, `ยุทธศาสตร์ชาติ 20 ปี` ซึ่งใกล้ประวัติศาสตร์จริงเกินไป | พรรคเฉพาะกิจ **ต้องสุ่มชื่อผ่าน `TH26.genPartyName(rng, usedNames)` 100%** และเปลี่ยนคำ/แฮชแท็กเป็นคำสมมติไทยที่เป็นกลาง (เช่น `#ปฏิรูปอำนาจสภาสูง`, `แผนยุทธศาสตร์ระยะยาว`) |
| **2** | **คำต้องห้าม `ผบ.สส.` (`v110:178`)** | สเปกเขียน `ผบ.สส.` หลายจุด แต่ `v110` บล็อก `!html.includes('ผบ.สส.')` | ใช้ **`ผบ.ทสส.`** ทุกที่ในโค้ด/Chronicle/UI |
| **3** | **สว. 250 vs Hard Lock สว. 200 (`AGENTS.md` & `check_invariants.js:67`) + `05_` บล็อก `R9`** | Hard Lock กำหนด สว. `200` คน (`20` กลุ่มอาชีพ); และ `05_elections_campaigns.js:572` มี `if (houseSeats < 251) return false;` ทำให้พรรคเสียงข้างน้อยบวก สว. โหวตนายกฯ ตาม `R9` เกิดไม่ได้ | คง สว. **200 ที่นั่ง** (เกณฑ์ร่วม 351 เสียง = 200 สว. + 151 สส. ให้พลวัตเดียวกันโดยไม่แก้ Hard Lock) และแก้ `meetsPmThreshold` ใน `05_` ให้รองรับ `houseSeats + senYes >= jointThreshold` เฉพาะช่วง `HYBRID_POST_COUP` (`senatePmVote === true`) |
| **4** | **`totalSeats === 500`, `oppMinDays === 0` & `isNonParliamentaryRole`** (`04_`, `v050:w2`) | ช่วง `MILITARY_TRANSITION` ถ้าตั้ง `p.active = false` จะทำ 500 สส. หาย; รมต.ทหาร/เทคโนแครตไม่มี `partyId` จะชน `oppMinDays === 0` และถูก `04_` `allocateCabinet` เตะออกจาก ครม. | พักสภาด้วยธง **`world.parliament.suspended = true`** โดยคง `p.active = true` (`500` สส. คงเดิม), เพิ่มโหมดจัด ครม. ทหาร 20 กระทรวงใน `04_`, พักลูปสภา/เลือกตั้ง/8Y-PM/แก้ รธน. ใน `04_`/`05_`/`09_`/`16_` ระหว่าง `MILITARY_TRANSITION`, และเพิ่ม guard `world.regime.type !== 'MILITARY_TRANSITION'` ใน `v050:w1`/`w2` (พร้อมคงเงื่อนไข `R1`: ซีดปกติ `coupCount === 0`) |
| **5** | **Zero-Zombie Check (`v050:w1`) & เพศทหาร (`v110:138`)** | ถ้าเกษียณ ผบ.ทบ./ผบ.ทสส. ตอนขึ้นเป็นนายกฯ คณะปฏิวัติ หรือ null `HouseSpeaker`/`OppLeader` จะพัง `checkSeat`; ทหารเกิดใหม่ต้องเป็นชาย (`femaleProb = 0`) | ห้ามตั้ง `retired = true` บนผู้นำยึดอำนาจ, แต่งตั้ง ผบ.ทบ./ผบ.ทสส. คนใหม่ (`femaleProb = 0`) ทันที, ป้องกัน `junta.leaderNpcId` ใน `pruneInactiveNpcs`, และคงตำแหน่งสภาผู้แทนฯ ไว้ในโหมดพักงาน (ไม่ null NPC) |
| **6** | **Sanctions ถูกล้างใน `08_` & ขาด Embargo ใน `19_`** | `08_:86` ดึงความสัมพันธ์กลับฐาน `6%/เดือน` จนมาตรการคว่ำบาตร USA/EU จางหายเร็วเกินไป; `19_` `canProcureSystem()` ยังไม่มีเช็ก embargo สำหรับ `R6` | เพิ่มเพดาน/แรงกดคว่ำบาตรระหว่าง `MILITARY_TRANSITION` ใน `08_` และเพิ่ม western-bloc embargo guard ใน `19_` `canProcureSystem()` |
| **7** | **เงื่อนไขม็อบจุดชนวนเกิดแทบไม่ได้จริง + `run_tests` 10Y (`>=2` เลือกตั้ง)** | `07_` สลายม็อบที่ `daysActive > 49` ทำให้เงื่อนไข `>=2 ม็อบ & unrest >= 68 นาน 45 วัน` แทบไม่เคยครบ; คณะรัฐประหารอยู่ยาว 5 ปีอาจทำเลือกตั้งใน 10 ปีเหลือแค่ 1 ครั้ง | ปรับเกณฑ์สะสมความตึงเครียดให้สอดคล้องสถิติจริงของ `07_` + ทดสอบ Soak 20 Seeds × 30Y ให้มั่นใจว่า `R1` (`0` coup ในโลกปกติ), `R12` (`>= 10Y` ห่างกัน), `run_tests` (`>= 2` เลือกตั้ง/10Y), และ `long-run` ผ่านครบทุกข้อ |
| **8** | **เส้นทางฟิลด์ผิด & พึ่งพา `22_`–`25_`** | สเปกอ้าง `overallUnrest` (จริงคือ `world.society.unrest`), `world.mediaFeed`, `quotaHunger` (ยังไม่มีใน `17_`), `TRM_COUP_SCAR` (`23_`), Hung Parliament deadlock (`25_`) | แมป path ให้ตรง `v1.1.0`, เพิ่ม `party.quotaHunger` ใน `17_`, และ **ควรสร้าง `26_` หลัง `21_`–`25_`** (หรือครอบทุก hook ข้ามโมดูลด้วย optional feature check) |

---

## 5. กฎการจัดการโฟลเดอร์ `04_Broad_Evolution_Universe_Design_Archive_7Docs/`

- **เล่ม 1–4 (`IRREVERSIBLE_NATIONAL_EVOLUTION`, `EXPERT_PANEL`, `UNIFIED_MASTER_SPEC`, `ULTIMATE_MASTER_SPEC_v4.0`):** เก็บเป็น **Archive อ้างอิงเท่านั้น — ห้ามนำไปเขียนเอนจิน `world.evo` หรือ `ch[12]` ซ้อนกับ `21_`–`26_`** เพราะชื่อไฟล์ (`21_national_evolution_engine.js`..`24_fork_trees_runtime.js`) ชนกันตรงๆ และโครงสร้างหนักเกินเพดานเซฟ
- **เล่ม 5–7 (External Forks, Great Power Alignment delta, Out-of-the-Box Shocks):** เก็บไว้หยิบเฉพาะไอเดียเด่น (เช่น 7 Out-of-the-Box Shocks ในเล่ม 7, Tax-Exile/AI/Robotics/Longevity Forks ในเล่ม 5, Currency Split & Coalition-Split-over-Alignment ในเล่ม 6) มาใส่เป็น **Data Entries เพิ่มเติมใน `21_`/`22_`/`25_` ช่วง `v1.6.0+`**

---

## 6. ลำดับการพัฒนาที่แนะนำ (`v1.2.0` → `v1.6.0`)

1. **`v1.2.0` — `24_living_election_social.js` + `25_coalition_bargaining_drama.js`** (รวมร่างเข้า `TH26.MediaEngine` + ปลดล็อก `v110:37` เป็น `>= 1.1.0` + ชุดเทสต์ `E1–E12`, `C1–C10`)
2. **`v1.3.0` — `21_evolution_strata.js` (P1 + P2)** + แก้ `15_` `mp.cancelled[]` + แท็บย่อย `เทียบปี 2569` + ชุดเทสต์ `S1–S7, S15–S22`
3. **`v1.4.0` — `22_great_power_pressure.js` + `23_shadow_society_and_memory.js` + `21_` P3** (ปรับ `08_` per-bloc `baseRel`, ล็อก aging `<= 0.12/m`, Dual-Narrative ไทย 100% + ชุดเทสต์ `G1–G14`, `M1–M12`, `S8–S14`)
4. **`v1.5.0` — `26_civil_military_rupture_and_transition.js`** (ใช้ครบ 8 Design Locks + ชุดเทสต์ `R1–R14`)
5. **`v1.6.0+` — Data Expansion Pack** (หยิบ 7 Out-of-the-Box Shocks & Destiny Forks จากโฟลเดอร์ `04_` + คลังส่วนขยายใน `ideas/partially_implemented/` และ `Vol4`)

### เช็กลิสต์ปิดงานบังคับทุกแพตช์
- [ ] `npm run verify:full` ผ่าน **0 FAIL** และ `npm run lint` ได้ **0 errors**
- [ ] `v050:w1` Determinism **`15/15`** และขนาดไฟล์เซฟ Y30 **`< 3.0 MB`**
- [ ] จำนวนแท็บหลักบนสุด **`.nav-btn === 15`** และ Mobile `360px+` ไม่ล้น
- [ ] อัปเดต `CHECKPOINT.md` และเขียน `PATCH_REPORTS/vX.Y.Z_PATCH_REPORT.md`
