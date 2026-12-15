# THAILAND 2026 (`v0.5.0`) — รายงานตรวจสอบซ้ำรอบที่ 2 ระดับบรรทัดต่อบรรทัด & การเทียบความเข้ากันได้ข้ามพิมพ์เขียว (Second-Pass Master Audit & Cross-Blueprint Verification)

- **ฐานซอร์สโค้ดอ้างอิง:** `THAILAND 2026 v0.5.0` (`src/engine/01_core_rng_bus.js` – `14_regulators_welfare_lobby.js`, `src/ui.js`, `tools/*`, `tests/*`)
- **วันที่ตรวจสอบ:** `2026-12-14`
- **สถานะชุดทดสอบปัจจุบัน:** `npm run verify:full` ผ่าน **167/167 PASS, 0 FAIL** (`ESLint` 0 errors) — *แต่ตรวจพบ False-Pass และ Blind Spots สำคัญในชุดทดสอบ*
- **ขอบเขตเอกสารที่ตรวจสอบเทียบ:**
  1. ซอร์สโค้ดเกมจริงทั้ง 15 ไฟล์ (`src/engine/01..14`, `src/ui.js`) + `tools/*` (3 ไฟล์) + `tests/*` (8 ไฟล์) + `package.json`
  2. รายงาน Audit PDF เดิมทั้ง **6 ฉบับ** (`ideas/*Audit*.pdf`)
  3. เอกสารพิมพ์เขียวส่วนขยายทั้งหมด **13 ไฟล์** (`ideas/01..04.md`, `ideas/README.md`, `Master_Expansion`, `Creative_New_Systems`, `Defense`, `Global_Arms_Catalog Vol.1–4`, `Space_Satellite_and_Cyber`)

---

## ส่วนที่ 1: บทสรุปผู้บริหาร (Executive Summary & Audit Scorecard)

แม้ชุดทดสอบปัจจุบันจะผ่าน 167/167 รายการ แต่การตรวจสอบซ้ำระดับบรรทัดต่อบรรทัดและเทียบโครงสร้างข้อมูล (Schema Cross-Check) พบว่า **ซอร์สโค้ด `v0.5.0` มีบั๊กร้ายแรงที่หลุดรอดจากรายงาน Audit เดิม และเอกสารพิมพ์เขียว `v0.6.0–v1.0.0` มีความขัดแย้งเชิง Schema ข้ามโมดูลที่ต้องปรับให้ตรงกันก่อนลงมือเขียนโค้ด**

| หมวดหมู่การค้นพบ | จำนวน | ระดับความรุนแรง / ผลกระทบ |
| :--- | :---: | :--- |
| **1. บั๊กและช่องโหว่ใหม่ (`NEW-01`..`NEW-20`)** ที่ PDF เดิมทั้ง 6 ฉบับตรวจไม่เจอ | **20 รายการ** | **6× P0 Critical**, **8× P1 High**, **6× P2 Medium** |
| **2. การตรวจแก้คำกล่าวอ้างใน PDF เดิม (Fact-Check Corrections)** | **6 ประเด็น** | พบจุดที่ PDF วิเคราะห์ลำดับวงเล็บผิด, สถานะล้าสมัย, และประเมินความรุนแรงต่ำไป |
| **3. กับดักอันตรายจากการแก้ตาม PDF ตรงๆ (Hidden Fix Traps)** | **10 กับดัก** | หากแก้ตรงตามคำแนะนำ PDF จะทำ Test พังหรือเกิดบั๊กลูกโซ่ใหม่ทันที |
| **4. ความขัดแย้ง Schema & API ข้ามพิมพ์เขียว (`ideas/*` vs `v0.5.0`)** | **14 จุดหลัก** | มีจุดก่อ **`NaN`**, **`TypeError` Crash**, **`500-Seat Hard Lock Break`**, และ **Dead Code 100%** |
| **5. ความเสี่ยงสมดุลมหภาค & UI/Performance/Save-Load** | **2 กลุ่มใหญ่** | หนี้สาธารณะ Doom Loop, เมนู 15 แท็บล้นจอ, SVG ทับซ้อน, Autosave กระตุกที่ `15x` |

---

## ส่วนที่ 2: บั๊กและช่องโหว่ใหม่ที่ตรวจพบเพิ่มเติม (`NEW-01` – `NEW-20`)

> บั๊กทั้ง 20 ข้อด้านล่างนี้ **ไม่ปรากฏในรายงาน Audit PDF เดิมทั้ง 6 ฉบับ** และผ่านการยืนยันจากซอร์สโค้ดจริงใน `v0.5.0` แล้ว

### ตารางสรุปบั๊กใหม่ (`NEW-01` – `NEW-20`)

| รหัส | ระดับ | พิกัดซอร์สโค้ดจริง | สรุปอาการและผลกระทบเชิงระบบ |
| :--- | :---: | :--- | :--- |
| `NEW-01` | **P0** | `05_elections_campaigns.js:372-383`, `04:188-196` | **ระเบิดเวลา 500 ที่นั่งสภาหาย**: ยุบพรรค 1–3 ที่นั่งโดยไม่โอนที่นั่ง → `totalSeats < 500` |
| `NEW-02` | **P0** | `04_parliament_cabinet.js:339-341`, `07:333` | **คนถูกตัดสิทธิ์/คนตายหวนคืนเก้าอี้ ครม.**: Fallback ไม่ตรวจ `alive/retired/disqualified/usedIds` |
| `NEW-03` | **P0** | `04_parliament_cabinet.js:972-1068`, `v050_wave2.js:115-117` | **รัฐมนตรีเป็นงูเห่า/ตั้งพรรคฝ่ายค้านแล้วยังนั่ง ครม.**: สส.ที่เป็น รมว. ย้ายไปฝ่ายค้านโดยไม่หลุด ครม. |
| `NEW-04` | **P0** | `07_corruption_courts_media.js:172-173` | **แพะรับบาปคดีเก่า**: คดีเงินทอนรัฐมนตรีคนก่อนโผล่หลังเปลี่ยนรัฐบาล บวก `scandalHeat +45` ใส่รัฐมนตรีคนใหม่ |
| `NEW-05` | **P0** | `13_pillars_judiciary_bot.js:289-308` | **ประธานสภาฯ นั่งควบรัฐมนตรี/นายกฯ (ขัด รธน. ม.116/118)**: `syncSpeakersOnly` ไม่กันคนใน ครม. |
| `NEW-06` | **P0** | `tests/long_run.js:119-120` | **Test False-Pass ร้ายแรง**: `JSON.stringify(NaN)` กลายเป็น `"null"` ทำให้ `ser.includes('NaN')` ไม่เคยจับ `NaN` ได้เลย |
| `NEW-07` | **P1** | `09_world_gen_loop_save.js:550-968` | **ช่องโหว่ `deserializeWorld()` เพิ่มเติม**: ขาด Coerce `constitution`, `pillars`, `crops.priceIdx`, `fatigue`, `confidence`, `ideology6`, `region` ฯลฯ |
| `NEW-08` | **P1** | `08:184`, `04:401,410`, `13:889-891`, `14:194`, `ui.js` | **Raw English Enum IDs หลุดหน้าจอ**: ขัดกฎ `Thai-First UI` (`JPN_KOR`, `OCCUPATIONAL_20_GROUPS`, `SENATE_CONFIRM_AG`, `TCCT`) |
| `NEW-09` | **P1** | `13_pillars_judiciary_bot.js:928, 1022-1068` | **ศาลปกครองตัดสินคดีย้ายไม่ใช้ Human Core + ข่าวขัดแย้งตัวเอง**: ใช้ `rng.chance` ตรงๆ + `BLATANT_PURGE` ออกข่าวว่า "ย้ายเนียน" |
| `NEW-10` | **P1** | `05_elections_campaigns.js:502-516` | **เลือกตั้งท้องถิ่นเปลี่ยนแต่ป้ายพรรคบน NPC เดิม**: ไม่สร้างผู้ชนะคนใหม่ (คนเดิมอายุยืนเปลี่ยนพรรคไปเรื่อยๆ) |
| `NEW-11` | **P1** | `03_human_core.js:452,502-523`, `04:320,1106-1111` | **ชนตำแหน่งตอนสืบทอดหัวหน้าพรรค & `isInPower` พัง**: ดึงนายก อบจ./รมว.คนนอก เป็นหัวหน้าพรรคซ้อนตำแหน่ง |
| `NEW-12` | **P1** | `10_deep_institutions.js:312-329`, `07:170` | **ส่วยชายแดน `auditTrails` ไร้เพดาน & ส่ง กกต./ศาล รธน. สอบ**: ไม่คุม cap 35 รายการและตกเข้า `else` ผิดหน่วยงาน |
| `NEW-13` | **P1** | `13_pillars_judiciary_bot.js:709, 791-825` | **โผผู้ว่าฯ ก.ย. กิน RNG/เขียน Log เปล่า & `govPool` ไม่กรองคนตาย**: สั่งตัดสินใจแม้เกษียณ 0 คน |
| `NEW-14` | **P1** | `src/ui.js:228-237, 1066-1080, 1096, 1283` | **บั๊ก UI/Edit Hub**: Watchlist ไม่ autosave, `#edMemory` ปลูกความทรงจำหักหลังตัวเอง, ขาด `CLAN_HEAD` ในตัวกรอง |
| `NEW-15` | **P2** | `09_world_gen_loop_save.js:414, 426-432` | **`overallApproval` เริ่มเกม Hardcode `54`**: ไม่ตรงกับค่าเฉลี่ยถ่วงน้ำหนัก 8 กลุ่มในช่วง 6 วันแรก |
| `NEW-16` | **P2** | `03_human_core.js:98-108` | **`normalizeValues()` ผลรวมเกิน 100**: เมื่อ 7 ค่าแรกปัดขึ้นรวม >= 100 ค่าที่ 8 ถูกบังคับ `Math.max(1, ...)` |
| `NEW-17` | **P2** | `04:576,586`, `09:531-535` | **ข่าวสภา Hardcode `/200` & `stepDays()` บีบช่วงเงียบๆ**: `stepDays(w,0)` เดิน 1 วัน, `10950` หยุดที่ `7305` |
| `NEW-18` | **P2** | `14_regulators_welfare_lobby.js:264-287` | **แถลงการณ์ กกร. / กสม. เป็น Dead-End**: สร้างเฉพาะข่าวใน Chronicle ไม่มีผลต่อค่าใดๆ ในระบบ |
| `NEW-19` | **P2** | `tests/*.js` & `tools/*.js` | **False-Pass, Dead Code และ Version Timebombs ในสคริปต์ตรวจ/ทดสอบ** (รายละเอียดครบ 9 ไฟล์ในข้อ 2.19) |
| `NEW-20` | **P2** | `02_thailand_geo_77.js:25-96` | **โครงสร้าง `region` รับบทซ้ำซ้อน**: 8 จังหวัดภาคกลางบน/ตากติด `'NORTH'` จน `WEST` เหลือ 4 จังหวัด |

### รายละเอียดเชิงลึกของบั๊กใหม่ทั้ง 20 รายการ

1. **`NEW-01 [P0]` ระเบิดเวลา 500 ที่นั่งรัฐสภาหาย (`05_elections_campaigns.js:372-383`, `04_parliament_cabinet.js:188-196`)**
   - ใน `resolveElectionDay` บรรทัด `374-379` พรรคที่มี `p.totalSeats <= 3 && p.popularity < 4.5` ต่อเนื่อง `zeroSeatStreak >= 2` จะถูกยุบ (`p.active = false`) **โดยไม่โอนที่นั่ง สส.เขต/บัญชีรายชื่อ 1–3 ที่นั่งนั้นให้พรรคที่ยังอยู่**
   - เมื่อ `recountSeats` (`04:190`) ข้ามพรรคที่ `!p.active` ผลรวม `world.parliament.totalSeats` จะลดเหลือ `497–499` ที่นั่ง ทำลาย Hard Lock 500 สส. (`tests/run_tests.js:82`) ทันที ปัจจุบันรอดอยู่เพราะ 35% Poll Equalization Tax (`05:84`) ดัน `popularity` พรรคจิ๋วให้สูงเกิน 4.5%
2. **`NEW-02 [P0]` Fallback ตั้งหัวหน้าพรรคที่ถูกตัดสิทธิ์/เสียชีวิตแล้วกลับเข้านั่ง ครม. (`04_parliament_cabinet.js:339-341`, `07:333`)**
   - เมื่อ `eligible` ว่างเปล่า (และสร้าง `technocrat` ไม่ได้หรือเกิดกรณี fallback) บรรทัด `340` สั่ง `minister = world.npcById[chosenParty.leaderId] || pmNpc;` โดย **ไม่ตรวจ `alive`, `!retired`, `!disqualified`, และ `!usedIds.has(id)`** ทำให้หัวหน้าพรรคร่วมที่เพิ่งถูก ป.ป.ช./ศาล ตัดสิทธิ์ (`BUG-06`) หรือเสียชีวิต ถูกจับกลับเข้านั่งเก้าอี้รัฐมนตรีทันทีที่ปรับ ครม.
3. **`NEW-03 [P0]` รัฐมนตรีที่เป็น สส. ย้ายพรรคเป็นงูเห่าหรือตั้งพรรคฝ่ายค้านใหม่แล้วยังนั่ง ครม. (`04_parliament_cabinet.js:972-1068`)**
   - สส.เขตที่ได้รับแต่งตั้งเป็นรัฐมนตรียังคงมี `roleType === 'MP'` ทำให้เข้าข่ายสุ่มเลือกเป็นงูเห่า (`CROSS` ที่ `04:972-1033`) หรือแยกตัวไปตั้งพรรคฝ่ายค้านใหม่ (`inGovernment: false` ที่ `04:1036-1068`) โดยที่ **ไม่หลุดจาก `world.parliament.cabinet`**! ทั้งนี้ `tests/v050_wave2.js:116` ตรวจไม่เจอเพราะเช็กแค่ `c.partyId` บนออบเจกต์เก้าอี้ ครม. ไม่ได้เช็ก `w.npcById[c.ministerId].partyId`!
4. **`NEW-04 [P0]` รัฐมนตรีคนใหม่รับเคราะห์โดนแผลฉาวของรัฐบาลชุดก่อน (`07_corruption_courts_media.js:172-173`)**
   - `const cab = world.parliament.cabinet.find((c) => c.ministryId === trail.ministryId);` เมื่อ `auditTrail` ของรัฐมนตรีชุดเก่าเพิ่งถูกเปิดโปงหลังการเลือกตั้งหรือปรับ ครม. โค้ดบวก `cab.scandalHeat + 45` ใส่ **รัฐมนตรีคนปัจจุบันที่ไม่ใช่ `trail.ministerId`** ทำให้รัฐมนตรีผู้บริสุทธิ์ตกเป็นเป้าหมายอภิปรายไม่ไว้วางใจ ม.151 แทน!
5. **`NEW-05 [P0]` ประธานสภาผู้แทนราษฎรนั่งควบรัฐมนตรีหรือนายกรัฐมนตรี (`13_pillars_judiciary_bot.js:289-308`)**
   - `syncSpeakersOnly()` คัดเลือก สส. ในพรรคร่วมรัฐบาลขึ้นเป็น `houseSpeakerId` โดย **ไม่ได้กรอง `world.parliament.cabinet` หรือ `pmNpcId` ออก** ส่งผลให้มักหยิบรัฐมนตรีว่าการกระทรวง (หรือตัวนายกฯ เอง) มานั่งเป็นประธานสภาฯ พร้อมเขียนทับ `appointment` เดิมของบุคคลนั้น ซึ่งขัดต่อรัฐธรรมนูญ ม.116/ม.118 อย่างร้ายแรง
6. **`NEW-06 [P0]` บั๊ก False-Pass การตรวจ `NaN`/`Infinity` ใน `tests/long_run.js:119-120`**
   - `const ser = TH26.serializeWorld(w); if (ser.includes('NaN') || ser.includes('Infinity')) nanFound++;` — ตามมาตรฐาน JSON ของ JavaScript **`JSON.stringify(NaN)` และ `JSON.stringify(Infinity)` จะคืนสตริง `"null"` เสมอ** โค้ดบรรทัดนี้ไม่มีวันจับตัวเลข `NaN`/`Infinity` ใน `world` ได้เลย ต้องเขียนฟังก์ชันวนตรวจออบเจกต์ `hasNonFinite(w)` ก่อน `serializeWorld()`
7. **`NEW-07 [P1]` ช่องโหว่การ Coerce/Sanitize ใน `deserializeWorld()` (`09_world_gen_loop_save.js:550-968`)**
   - นอกจากจุดที่ PDF #1 ระบุ (`fatigue`, `confidence`, `values`, `drives`, `ideology6`, `droughtSeverity`, `pmPartyId`, `coalitionLeadPartyId`) ยังตรวจพบจุดที่ **เสี่ยง Crash / `NaN` / XSS เพิ่มเติม**:
     - `w.constitution`: ไม่มีการตรวจสอบเลย หากไฟล์เซฟใส่ `senateTermYears: "abc"` ใน `04:371` `Math.max(365, "abc" * 365)` จะกลายเป็น **`NaN`** และทำให้ `world.tick >= NaN` พังทันที
     - `pr.region`: ไม่ได้ตรวจสอบว่าอยู่ใน `TH26.REGIONS` ทำให้ `TH26.REGIONS[pr.region].name` (`src/ui.js:528`) **Throw `TypeError`** ทันทีเมื่อคลิกจังหวัด
     - `w.pillars` (`judiciary.*`, `bot.govId/chairId/independenceScore`, `brass.*`, `bureaucrats[*]`, `speakers.*`), `w.regulatorsState.welfare` (`nhsoChiefId/Name`, `ssoChiefId/Name`), `w.clusters.crops[*].priceIdx`, `w.election.debatesHeld`/`rallies`, `w.watchlist.partyIds`/`corpIds`, `w.external.cheapImportPressure`
     - `n.mind.relations[i]` (`debt`, `respect`, `fear`), `n.mind.memories[*]`, `n.mind.log[i].chosen` (ตัว `log.chosen` ถูกลืม Sanitize ทั้งที่มี `reasonTh`!)
     - `w.economy.corporations[i]` (`fairPrice`, `prevPrice`, `sharesM`, `govContractBoost`, `scandalPenalty`)
     - บรรทัด `552` เช็กโครงสร้างหลักไม่ครบ (`!Array.isArray(w.constituencies) || !w.society`)
8. **`NEW-08 [P1]` รหัสภาษาอังกฤษดิบหลุดสู่หน้าจอผู้เล่น (ละเมิด Hard Lock `Thai-First UI`)**
   - `08_external_world_climate.js:184` & `src/ui.js:1003`: แสดงรหัส `'JPN_KOR'`, `'ME'`, `'USA'`, `'CHN'`, `'EU'`, `'ASEAN'` ดิบๆ บนพงศาวดารและหน้าต่างโลกภายนอก
   - `04_parliament_cabinet.js:401, 410`: พิมพ์ `(${conNow.senateSelectionMode})` → `'OCCUPATIONAL_20_GROUPS'` ลงพงศาวดารและช่องที่มาตำแหน่ง
   - `13_pillars_judiciary_bot.js:889-891` vs `src/ui.js:49-87`: โดเมน `'SENATE_CONFIRM_AG'`, `'SENATE_CONFIRM_ADMIN'`, `'JUDICIAL_MERIT'` ไม่ได้ขึ้นต้นด้วย `'APPOINT_'` และไม่มีใน `DOMAIN_LABELS_TH` ทำให้บันทึกสมอง NPC โชว์รหัสอังกฤษดิบ
   - `14_regulators_welfare_lobby.js:194, 205` & `src/ui.js:881`: แสดงป้าย badge ดิบ `'TCCT'` / `'NBTC'` แทน `'กขค.'` / `'กสทช.'`
9. **`NEW-09 [P1]` ศาลปกครองตัดสินคดีย้ายไม่ผ่าน Human Core + ข่าวขัดแย้งตัวเอง (`13_pillars_judiciary_bot.js:928, 1022-1068`)**
   - บรรทัด `928` ดึงตัวแปร `adminPres` เตรียมไว้ แต่บรรทัด `1035` กลับตัดสินคดีด้วย `rng.chance(isNeat ? 0.22 : 0.68)` โดย **ไม่เรียก `TH26.Mind.evaluateOptions(world, adminPres, ...)`** (ขัด Hard Lock `Observer-First & Human Core`)
   - หากฝ่ายการเมืองเลือก `BLATANT_PURGE` ("ย้ายฟ้าผ่าเข้ากรุสำนักนายกฯ") แล้วผู้ว่าฯ เลือก `ACCEPT_SILENT` บรรทัด `1025` ออกข่าวหลอกว่า *"ย้ายแบบเนียนๆ ... นั่งผู้ตรวจราชการ (ซี 10 เท่าเดิม)"* ทั้งที่ย้ายไปสำนักนายกฯ!
10. **`NEW-10 [P1]` เลือกตั้งท้องถิ่นเปลี่ยนแต่ป้ายพรรคบน NPC ตัวเดิม (`05_elections_campaigns.js:502-516`)**
    - `runLocalExecutiveElections` เปลี่ยนเฉพาะ `gov.partyId` / `pao.partyId` ของผู้ว่าฯ กทม. และนายก อบจ. คนเดิม ทำให้นักการเมืองท้องถิ่นคนเดิมสลับย้ายพรรคไปเรื่อยๆ ทุก 4 ปีโดยไม่มีการเลือกตั้งผู้สมัครหน้าใหม่
11. **`NEW-11 [P1]` การสืบทอดหัวหน้าพรรคชนบทบาทอื่น & `isInPower` พลาด (`03_human_core.js:452, 502-523`, `04:320, 1106-1111`)**
    - การหาผู้สืบทอดหัวหน้าพรรคคัดจาก `n.partyId === ledParty.id` โดยไม่กัน `PAO`, `GOVERNOR` (กทม.), หรือ `TECHNOCRAT_MIN` ออก แล้วทับ `successor.roleType = 'LEADER'` ขณะที่บุคคลนั้นยังนั่งตำแหน่งอื่นอยู่
    - `03:452` เช็กคนในอำนาจด้วย `npc.roleTitle.startsWith('รมว.')` ซึ่งจะพลาดถ้าถูก `syncSpeakersOnly` หรือตำแหน่งอื่นเขียนทับ `roleTitle` (ควรเช็กจาก `world.parliament.cabinet` โดยตรง)
    - `04:320` ดึง `existingTech` มาใช้ซ้ำโดยลืมอัปเดต `existingTech.partyId = chosenParty.id`
12. **`NEW-12 [P1]` ส่วยชายแดน `auditTrails` ไร้ Cap & ส่ง กกต. ไต่สวน (`10_deep_institutions.js:312-329`, `07:170`)**
    - เมื่อ `runBorderAndGreyCapitalOp` เลือก `LOOK_AWAY` โค้ด `push` เข้า `auditTrails` โดยไม่มี `.shift()` คุมเพดาน 35 รายการ และเมื่อถูกเปิดโปงใน `07:170` คดี `scope: 'SECURITY'` ตกเข้า `else` ทำให้สุ่มส่ง กกต. (`ECT`) หรือ ศาล รธน. (`CC`) ไปสอบสวนส่วยชายแดน!
13. **`NEW-13 [P1]` โผผู้ว่าฯ เดือน ก.ย. เสีย RNG ฟรี & `govPool` ไม่กรองคนตาย (`13_pillars_judiciary_bot.js:709, 791-825`)**
    - บรรทัด `792` เรียก `decideAppointmentStyle(moiMin, 'APPOINT_GOVERNORS', ...)` **ก่อน** เช็กว่ามีผู้ว่าฯ เกษียณอายุ >= 60 หรือไม่ ทำให้ทุกเดือน ก.ย. ที่ไม่มีใครเกษียณ ระบบกิน RNG และบันทึก `mind.log` ปลอมลงตัว รมว.มท.
    - บรรทัด `709` คัดผู้ว่าฯ ขึ้นปลัด มท. โดยไม่เช็ก `alive && !retired && !disqualified`
14. **`NEW-14 [P1]` บั๊ก UI/Edit Hub (`src/ui.js:228-237, 1066-1080, 1096, 1283`)**
    - ปุ่มติดตามดาว `toggleWatch` (`228-237`) ไม่เรียก `saveAutosave()`
    - ปุ่ม `#edMemory` (`1283`) ใส่ `targetId = w.parliament.pmNpcId` เสมอ — เนื่องจากเป้าหมายเริ่มต้นของ Edit Hub คือตัวนายกฯ เอง จึงกลายเป็นการปลูกความทรงจำ **"นายกฯ ถูกนายกฯ หักหลังตัวเอง"** (`targetId === npc.id`)
    - `<select id="selNpcRole">` (`1066-1080`) ขาด `<option value="CLAN_HEAD">` (ถูกสร้างใน `07:302`)
    - บรรทัด `1096` เรียก `facets.archetypeLabel` โดยไม่ป้องกันกรณี `npc.mind` ขาดหาย, และ `buildNpcListHtml` (`1030`) ตัดผลลัพธ์เหลือ 70 รายการเงียบๆ โดยไม่แจ้งจำนวนที่ค้นพบทั้งหมด
15. **`NEW-15 [P2]` `overallApproval` เริ่มเกม Hardcode `54` (`09_world_gen_loop_save.js:414, 426-432`)**
    - ไม่ได้คำนวณจากค่าเฉลี่ยถ่วงน้ำหนักของ 8 กลุ่มประชาชนตอน `createWorld()` (ทำให้ตัวเลขบน Header วันแรกไม่ตรงกับผลรวมในหน้าสังคม จนกว่าจะถึงวันที่ 7)
16. **`NEW-16 [P2]` `normalizeValues()` ผลรวมอาจเกิน 100 (`03_human_core.js:98-108`)**
    - หาก 7 ค่านิยมแรกปัดเศษรวมได้ `>= 100` ค่านิยมที่ 8 (`legacy`) จะถูกบังคับเป็น `Math.max(1, 100 - acc) = 1` ทำให้ผลรวมกลายเป็น `101+`
17. **`NEW-17 [P2]` ข่าวสภา Hardcode `/200` (`04:576, 586`) & `stepDays()` Silent Clamping (`09:531-535`)**
    - ข้อความข่าวร่างกฎหมายยัง Hardcode `สว. ${senateYes}/200` แม้รัฐธรรมนูญแก้จำนวน สว. เปลี่ยนไปแล้ว; และ `TH26.stepDays(w, n)` บีบ `n` ให้อยู่ในช่วง `[1, 7305]` เงียบๆ โดยไม่เตือน
18. **`NEW-18 [P2]` แถลงการณ์ กกร. และ กสม. (`14_regulators_welfare_lobby.js:264-287`) เป็น Dead-End**
    - แสดงเฉพาะข้อความข่าวในพงศาวดาร แต่ไม่ส่งผลต่อค่าความนิยม ความน่าเชื่อถือ หรือแรงกดดันใดๆ
19. **`NEW-19 [P2]` ช่องโหว่และ False-Pass ในสคริปต์ `tests/*.js` และ `tools/*.js` (ครบทั้ง 11 ไฟล์)**
    - `tests/v040_pillars.js:155-168`: **False-Pass** ทดสอบ `Art of Transfer` โดยนับแค่ `chronicle.length > prevLen` ทั้งที่เมื่อ `forceTrigger=true` ถึงสมองเลือก `KEEP_MERIT` (ไม่มีย้าย/ไม่ฟ้องศาล) ก็เพิ่มข่าวลง `chronicle` อยู่ดี (`13:978-985`)
    - `tests/v030_deep.js:53-54, 133-134`: บั๊ก precedence `&&` vs `||` ทำให้ตรวจ UI แท็บ `clusters`/`security` ผ่านหลอก 100%, regex `/^0\.[3-9]\./` พังที่ `0.10.0`/`1.0.0`, และล็อก `BILL_CATALOG.length === 16` แทน `>= 16`
    - `tests/v040_pillars.js:54`: String compare `TH26.VERSION >= '0.4.0'` จะเป็น `false` ที่ `'0.10.0'`
    - `tests/v050_wave1.js:69, 97, 169-185`: มีตัวแปรตาย `preInf`/`wLiveClone`, จุดตรวจ Y5/Y15 เทียบแค่ loaded vs loaded, และ `checkSeat` ข้าม `pmNpcId`, `cabinet`, `parties.leaderId`, `constituencies`, `provinces`, `corporations`, `watchdogs`, `security`, และ `pillars.judiciary/bot/brass/bureaucrats`
    - `tests/v050_wave2.js:116, 148-158, 188-205`: `oppMinDays` ไม่เช็ก `npc.partyId`, วนสแกนข่าวแค่ 4 รายการ/วัน, `seatedDisqualified` ตรวจแค่ Y30 และข้าม `leaderId`/`ministerId`/`pmNpcId` และไม่มีเช็ก "1 คน 1 เก้าอี้รัฐมนตรี"
    - `tests/v050_wave3.js:29, 39-73, 108`: Hardcode `'0.5.0'` (พังทันทีเมื่อขึ้น `0.5.1`/`0.6.0`), ไม่ได้ทดสอบ `stepDays(cleaned, 30)` หลังโหลดไฟล์เซฟวางยา
    - `tests/ui_smoke.js:57, 99, 120, 146-148`: Hardcode `'v0.5.0'`, regex `/\bundefined\b|\bNaN\b/` จับ `vundefined` หรือ `100NaN` ไม่ได้, และคลิกปุ่ม Edit Hub แค่ 1 จาก 21 ปุ่ม
    - `tests/run_tests.js:57-59, 75-81`: ตรวจ Determinism แค่ 4 ฟิลด์ (ไม่เทียบ Full JSON) และตรวจ `Number.isFinite` แค่ 5 ตัวแปร
    - `tools/build.js:21, 111, 157` & `tools/check_invariants.js`: Hardcode `v0.5.0` ใน `<title>`/`#hdrVer`, ไม่ตรวจ `</script` escape, ไม่ตรวจ syntax ของ `index.html` ที่ build แล้ว, ไม่ตรวจ Version sync กับ `package.json`, และไม่ตรวจ `senateGroups` 20 กลุ่ม (200 คน)
20. **`NEW-20 [P2]` ฟิลด์ `region` ของ 77 จังหวัดรับบทบาทซ้อน (`02_thailand_geo_77.js:25-96`)**
    - 8 จังหวัดภาคกลางตอนบน/ตะวันตก (`NSN, PLK, PNB, KPT, PCT, STI, UTI, TAK`) ถูกติด `'NORTH'` เพื่อให้ครบ 17 จังหวัดภาคเหนือและเข้า `ARMY3` ทำให้ภาคตะวันตก (`WEST`) เหลือแค่ 4 จังหวัดและส่งผลให้สมการ PM2.5/ภัยแล้งใน `08` เพี้ยน

---

## ส่วนที่ 3: รายงาน Fact-Check เอกสาร Audit PDF เดิมทั้ง 6 ฉบับ

### 3.1 คำกล่าวอ้างใน PDF เดิมที่ **ผิด / ล้าสมัย / คลาดเคลื่อน**

1. **[ผิด/ล้าสมัย] `TST-01` (PDF #6 หน้า 4, 8):** อ้างว่า `package.json` ไม่มี `"check"` และระบบไม่มีเทสต์ UI — **ความจริงใน repo ปัจจุบัน:** `package.json:7` มี `"check": "node tools/check_invariants.js"` แล้ว และมี `tests/ui_smoke.js`, `tools/dev_server.js`, `eslint.config.mjs` อยู่แล้ว (เหลือเพียง `npm test` ยังรันไฟล์เดียว และ `npm run verify` ยังไม่รวม `ui-smoke`/`long-run`/`lint` ซึ่งแยกอยู่ใน `verify:full`)
2. **[อ่านลำดับวงเล็บผิด] `BUG-07` (PDF #1 หน้า 5–6, 10–11):** อ้างว่าพรรคปาร์ตี้ลิสต์ล้วนได้โควตา ครม. >1 กระทรวงที่ไม่ใช่ 5 กระทรวงเทคนิคจะทำให้หัวหน้าพรรคคนเดียวควบหลายกระทรวง — **ความจริง (`04:319`):** `if ((!minister || (techMinistries.has(...) && ...)))` เกิด short-circuit ทันทีเมื่อ `!minister` เป็นจริง ดังนั้นตราบที่ `world.npcs.length < 1650` โค้ดจะ **เสก `TECHNOCRAT_MIN` ("รมว.คนนอก") มานั่งทุกกระทรวง** (แม้แต่ มท./เกษตรฯ) จะหล่นไปซ้ำหัวหน้าพรรคเฉพาะกรณี `npcs >= 1650` และไม่มี `TECHNOCRAT_MIN` เหลือ
3. **[คลาดเคลื่อนบางส่วน] `ext.globalGrowthPct` (PDF #5 หน้า 5):** อ้างว่าไม่ถูกอ่านในโมดูล `06` เลย — **ความจริง (`06:106`):** มีการอ่านทุกวันใน `macroValMult` ของตลาดหุ้น SET (ขาดเฉพาะการอ่านในสมการ GDP `targetGrowth` บรรทัด `211-216`)
4. **[รุนแรงกว่าที่ PDF ระบุ] `BUG-02` (PDF #1 หน้า 3, 9–10):** อ้างว่าเกิดเฉพาะ สส.ธรรมดา และ `TECHNOCRAT_MIN` — **ความจริง (`03:531`):** เกิดกับ **หัวหน้าพรรคร่วมรัฐบาลใน ครม.** ด้วย เพราะ `03:531` เรียก `allocateCabinet` เฉพาะเมื่อ `pmNpcId === npc.id` เท่านั้น
5. **[ตัวเลข/ขอบเขตคลาดเคลื่อนเล็กน้อย] `BUG-04` & Edit Hub Autosave & Human Core Count:**
   - `BUG-04`: `NPC_SEN_SPEAKER` ใช้ `'LEADER'` จริงตอนเริ่มเกม (`13:224`) แต่หากอายุตั้งต้น 68 แล้ววางมือปีที่ 4 บรรทัด `03:656` จะสร้างคนใหม่เป็น `'SPEAKER'`
   - `evaluateOptions`: โค้ดจริงมี **22 Call Sites** (ครอบคลุม 36 Domain strings) ไม่ใช่ 21 (มี `axis` เฉพาะ `'LEGISLATION'` ตามที่ PDF ระบุจริง)
   - `saveAutosave()`: ปุ่ม `edUndo` เรียกแล้ว (`ui.js:1265`) แต่ปุ่ม Edit Hub อีก 21 ปุ่ม และปุ่ม Watchlist อีก 2 จุด (`228-237`) ยังไม่เรียก
6. **[คลาดเคลื่อน] `world.constitution` (PDF #1 หน้า 2):** ไม่ได้ตายทั้งก้อน — มี **7 ฟิลด์ทำงานจริงแล้ว** (`senateTermYears`, `senateSeats`, `senateSelectionMode`, `senateVetoPower`, `senateOverrideThreshold`, `m151DissolvesHouse`, `coalitionDefectorLosesCabinet`) เหลือ 4 ฟิลด์ที่ยังไม่เชื่อม (`houseTermYears`, `pmTermLimitYears`, `senateCanVotePm`, `constituencySeats/partyListSeats`)

### 3.2 พิกัดบรรทัดจริงของบั๊กหลักที่ยืนยันแล้ว (Verified Exact Line Map)

| รหัส PDF | ระดับ | พิกัดซอร์สโค้ดจริง (`v0.5.0`) | สถานะยืนยัน |
| :--- | :---: | :--- | :--- |
| `BUG-01` (SET Clamp `3200` vs `5200`) | **P0** | `06:146` (`5200`) vs `09:53, 63` & `13:511` (`3200`) | ยืนยัน 100% |
| `BUG-02` (Zombie Cabinet + ขาด `security`) | **P0** | `03:492-697` (ขาดเช็ก `cabinet` & `world.security`) | ยืนยัน 100% (+รุนแรงกว่าเดิม) |
| `BUG-03` (ป้าย `CRACKDOWN` กลับด้าน 100%) | **P1** | `10:299` (ขาด `type: 'CRACKDOWN'`) vs `ui.js:767` | ยืนยัน 100% |
| `BUG-04` (ตัวกรอง `SPEAKER` ว่าง) | **P1** | `13:224` (`'LEADER'`) vs `13:281-309` vs `ui.js:1027` | ยืนยัน 100% |
| `BUG-05` (NHSO `-12` แล้ว `+14` สุทธิ `+2%`) | **P1** | `14:222, 227` (ใน `triggerNhsoHospitalCrunch`) | ยืนยัน 100% |
| `BUG-06` (หัวหน้าพรรค/สส. ถูกตัดสิทธิ์ยังค้าง) | **P1** | `07:253-335` (ไม่เปลี่ยน `leaderId`), `04:848` (ม.151 ใส่ `disqualified` ไม่เลือกซ่อม) | ยืนยัน 100% |
| `BUG-08` (`deserializeWorld` ขาด Coerce) | **P1** | `09:560-968` | ยืนยัน 100% (+พบเพิ่มอีกหลายฟิลด์ใน `NEW-07`) |
| `BUG-09` / `UI-02` (Scroll ดีด + ขาด Autosave) | **P1** | `ui.js:320-337`, `ui.js:1268-1406` | ยืนยัน 100% |
| `BUG-10` (เลือกตั้งท้องถิ่นสุ่มมั่ว) | **P2** | `05:498-524` (`rng.pick(activeParties)`) | ยืนยัน 100% |
| `BUG-11` (ผิดเขตอำนาจ กกต./กสทช./ศาลปกครอง/ก.ล.ต.) | **P2** | `07:170`, `12:149-167`, `13:529`, `14:176-182` | ยืนยัน 100% |
| `BUG-12` (`tick % 30` & ลำดับฝุ่น `08`/`11`) | **P2** | `01:149-176`, `09:516-525`, `06:164`, `08:84-152`, `11:148` | ยืนยัน 100% |
| `INST-01`..`07` (วาระ 17 ตำแหน่ง, `scandalHeat`, `preset`, `recentOps`, `PS MOI` เข้ากรุโดนลบ) | **P1/P2** | `03:545-649`, `05:255-256`, `07:87,173,245`, `13:852,886-902,1010` | ยืนยัน 100% |
| `UI-01` (`edBotClash` บันทึกสมองขัดข่าว) | **P1** | `13:470-518` (เลือก `CUT_RATE` แต่ตก `else` คงดอกเบี้ย) | ยืนยัน 100% |

---

## ส่วนที่ 4: 10 กับดักอันตรายหากแก้ตามคำแนะนำใน Audit PDF แบบตรงๆ (Hidden Fix Traps)

> **คำเตือนสำคัญ:** ห้ามนำสูตรแก้จาก PDF ไปวางตรงๆ โดยไม่แก้จุดเชื่อมในรายการด้านล่าง เพราะจะทำชุดทดสอบพังหรือเกิดบั๊กลูกโซ่ทันที

1. **กับดักที่ 1 — เปลี่ยน `world.tick % 30 === 0` เป็นวันขึ้นเดือนใหม่ปฏิทินจริง (`prevDt.month !== curDt.month`):**
   - ทำ `tests/long_run.js:48` (`stepDays(w, 360)`) **FAIL ทันที** เพราะ 360 วันจาก 1 ม.ค. ผ่านวันขึ้นเดือนใหม่แค่ 11 ครั้ง (`delta = 0.917` ไม่ใช่ `1.00`)
   - ฆ่า `pruneInactiveNpcs` (`09:524` ที่ซ้อน `tick % 360 === 0` ไว้ในบล็อกรายเดือน) เพราะวันที่ 1 ของเดือนแทบไม่ตรง `tick % 360 === 0` → `v050_wave1.js` พัง
   - ฆ่า `runCoalitionDinnerTalks` (`12:170` ที่เช็ก `tick % 90 === 0` ในบล็อกรายเดือน) → `v030_deep.js` พัง
   - ลูปรายเดือนอยู่แยก 2 ไฟล์ (`06:164` และ `09:516`) และ กนง. (`13:568` เช็ก `>= 60`) จะข้ามเดือน มี.ค. ปีปกติ (`tick = 59 < 60`)
2. **กับดักที่ 2 — สลับให้โมดูล `11` รันก่อน `08` เพื่อแก้ลำดับฝุ่น PM2.5:**
   - ใน `08:87, 89` มีการเขียนทับ `pr.pm25 = ...` ใหม่ทั้งหมด ถ้าย้าย `11` ไปรันก่อน `08` **ฝุ่นเผาอ้อยจะถูกลบทิ้งหาย 100%** และ `11` จะอ่านค่าภัยแล้ง/น้ำท่วมของเดือนเก่าแทน! (วิธีที่ถูกคือคำนวณฝุ่นเผาอ้อยก่อนสรุป `peakPm25` และพาดหัวข่าว มี.ค. ภายใน `08` หรือแยกเฟส)
3. **กับดักที่ 3 — ขยายเพดาน `setIndex` ใน `09` และ `13` จาก `3200` เป็น `5200` / `8000`:**
   - จะทำให้ `tests/long_run.js:104, 129` (`setIndex >= 3199`, `edgePct < 1.0%`) **FAIL ทันที** หากไม่อัปเดต `long_run.js:104` ให้ตรงเพดานใหม่ และต้องขยาย `fairPrice` cap (`320` ใน `06:267`) + `targetPrice` cap (`480` ใน `06:126`) คู่กันไม่ให้ `capMult / setMult` ใน `v050_wave2.js:218` หลุด `< 0.60`
4. **กับดักที่ 4 — ตัด `+14` ออกจาก `triggerNhsoHospitalCrunch` (`14:227`) ดื้อๆ:**
   - จะทำให้งบ รพ. ติด Death Spiral ปลายเกม (ช่วง `agingWorkforceStrain > 75%`) และเสี่ยงชนเพดาน `maxNhsoCrunches <= 18` ใน `tests/v050_wave2.js:222` (ควรลดสุทธิเช่น `-14` + งบฉุกเฉิน `+6` = `-8` พร้อมเช็กยอด crunch)
5. **กับดักที่ 5 — ย้าย `NSN, UTI, PCT` ออกจาก `region: 'NORTH'` ใน `02_thailand_geo_77.js`:**
   - ทำ `tests/long_run.js:34-35` (`northCount === 17`) **FAIL ทันที!** ต้องคง 17 จังหวัดใน `02` แล้วใช้ `pr.lat >= 17.2` / `basin` + เพิ่ม `WEST`/`EAST` ใน `08_external_world_climate.js` แทน
6. **กับดักที่ 6 — เติม `TH26.safeId()` และ `sPct()` ใน `deserializeWorld()` (`09`) แบบไม่ระวัง `null` และค่าลบ:**
   - `TH26.safeId(null)` (`01:44`) คืน `""` ไม่ใช่ `null` หากใส่ตรงๆ จะเปลี่ยน `null` เป็น `""` และทำให้ `tests/v050_wave1.js:100` (`exactJson: json === json2`) **FAIL ทันที!**
   - ห้ามใช้ `sPct` (`0..100`) กับค่าที่ติดลบได้ (`ideology6`, `affect.mood`, `respect`) และห้ามเปลี่ยน `safeId('')` ให้คืนสตริงที่ไม่ว่าง
7. **กับดักที่ 7 — ขยายเพดานหนี้สาธารณะเฉพาะใน `06` (`25..135`) โดยไม่แก้โมดูลอื่น:**
   - `11:212`, `11:257`, `14:228` ยัง `clamp(..., 42, 86)` และ `04:608`, `13:546` ยัง `clamp(..., 35, 98)` หาก `06` ปล่อยหนี้ขึ้นเกิน 86% พอเข้าโมดูล `11` หนี้จะถูกตัดฮวบกลับมา `86` ทันที! และต้องคุมให้อยู่ในกรอบ `avgDebt 45..95%` ของ `long_run.js:130`
8. **กับดักที่ 8 — แก้สมดุลเลือกตั้งลด 35% Equalization Tax โดยไม่แก้ `05:374`:**
   - จะไปจุดชนวน `NEW-01` ทำให้พรรคที่ได้ 1–3 ที่นั่งถูกยุบโดยไม่คืนที่นั่งและทำลาย **Hard Lock สส. 500 คน** (`run_tests.js:82`)
9. **กับดักที่ 9 — คืนค่า `scrollTop` เฉพาะ `.table-wrap` ตามลำดับ Index (`src/ui.js`):**
   - พลาดกล่องเลื่อนหลัก 6 จุดที่ใช้ inline `overflow-y:auto` (`ui.js:790, 850, 900, 1017, 1106, 1160`) และเกิด **Scroll Leak ข้ามแท็บ** หากไม่รีเซ็ตเมื่อ `lastRenderedTab !== state.activeTab`
10. **กับดักที่ 10 — เรียก `allocateCabinet` ใน `handleNpcRetirementOrPassing` (`03`):**
    - ต้องเรียก **หลัง** `runByElection` (`03:542`), ข้ามถ้าเป็น `pmNpcId` (เรียกไปแล้วที่ `534`), และต้องอนุรักษ์ค่า `scandalHeat` ของรัฐมนตรีเดิมใน `allocateCabinet` (`04:299, 359`) ไม่ให้รีเซ็ตเป็น 0 ยกคณะ

---

## ส่วนที่ 5: ความขัดแย้งเชิงโครงสร้างข้อมูลและสมดุลข้ามพิมพ์เขียว (`v0.5.0` vs 13 Blueprint Files in `ideas/`)

### 5.1 ตาราง Schema, Field-Name & Helper Mismatches (14 รายการ)

1. **`[P0 — NaN]` `ideology6.market` / `liberty` (`Vol1` p.1, `Vol3` p.13 `computeVendorAffinity`):**
   - **โค้ดจริง (`03:25`):** `['econ', 'social', 'national', 'authority', 'welfare', 'decentral']` — ไม่มี `market`/`liberty` (คูณแล้วได้ **`NaN`** ทันที; ต้องแปลงเป็น `econ` และ `social`)
2. **`[P1 — DEAD CODE]` `npc.networkTag === 'NET_*'` (`Vol3` p.13):**
   - **โค้ดจริง (`13:27-38`):** เก็บเป็นข้อความภาษาไทยใน `NETWORK_POOLS` (เช่น `'สายปกครอง-คลองหลอด รุ่นอาวุโส'`, `'สาย ตท. รุ่น 54 (สายคุมกำลัง)'`) และ `MIND_PRESETS` (`03:36-86`) มี 7 ค่า (ไม่มี `'BUSINESS'` หรือ `'CONSERVATIVE'`)
3. **`[P1]` `boldness`, `competence`, `integrity` และ `roleType`:**
   - `boldness` (`Creative` p.2) เป็นพร็อพเพอร์ตี้ของตัวเลือก (`opt.boldness`) ไม่ใช่ trait ของ NPC; `competence` (`Creative` p.7) และ `effectiveIntegrity` (`Vol4` p.12) ต้องเรียกผ่าน `TH26.Mind.deriveFacets(npc)` เพื่อไม่ให้ข้าม `locks.integrity` (`long_run.js:78-88`)
   - `roleType` จริงในโค้ด: `'LEADER'`, `'MP'`, `'TECHNOCRAT_MIN'`, `'SPEAKER'`, `'GOVERNOR'`, `'PAO'`, `'TYCOON'`, `'WATCHDOG'`, `'SECURITY'`, `'JUDICIARY'`, `'BOT_REG'`, `'BUREAUCRAT'`, `'CLAN_HEAD'`
4. **`[P0 — TEST BREAK]` ขั้วมหาอำนาจ `'RUS'`, `'JPN'`, `'KOR'` ไม่มีอยู่จริง (`Vol1..4`):**
   - **โค้ดจริง (`08:11-18`) + `tests/run_tests.js:44`:** ล็อกไว้ **6 ขั้วเท่านั้น** (`USA`, `CHN`, `JPN_KOR`, `EU`, `ME`, `ASEAN`) ห้ามเพิ่ม `'RUS'` เป็นขั้วที่ 7 ใน `external.blocs` (ต้องแยกเป็น `nonAlignedVendors.RUS` หรือผูกขั้วอื่น) และต้องเปลี่ยน `JPN`/`KOR` เป็น `'JPN_KOR'`
5. **`[P0 — TYPEERROR]` `world.external.blocs` เป็น `Array` และไม่มี `TH26.getBlocRelation`:**
   - โค้ดใน `19` (`blocs[id].relation`), `Vol1/20` (`USA.relation`), `Vol2` (`EU.relation`) จะ **Crash ทันที** ต้องสร้าง Helper `TH26.getBlocRelation(world, id)` ที่ใช้ `.find()`
6. **`[P1]` รหัสจังหวัด 77 จังหวัด (`02_thailand_geo_77.js`):**
   - รหัส 3 ตัวอักษรที่อ้างถึงใน Blueprint (`SPK, SKN, SKM, PBI, CBI, LEI, UDN, KKN, NMA, RET, UBN, CCO, RYG, PRI, TAK, CRI, NKI, MDH, SKW, SKA, BKK, NBI, PTE, NPT, LPG, KRI, SNI, NYK, SRI, PKT, KBI, PNA, TRG, PTN, YLA, NWT, STN, CMI, AYA, SRN`) **ถูกต้องทุกตัว** ยกเว้นกับดัก `TAK` ที่ติด `region: 'NORTH'` (อยู่ใต้ `ARMY3`) ทำให้ `pr.region === 'WEST'` ขาด จ.ตาก
7. **`[P1]` รหัสกระทรวง 20 กระทรวง (`01_core_rng_bus.js:179-200`):**
   - รหัสเดี่ยวถูกต้องครบ แต่ `Master_Expansion` ใช้สตริงคู่ `'MOT + MNRE'` ซึ่งต้องแยกเป็น `leadMinistryId` + `coMinistryIds[]` และกระทรวงเกรด A ใน `01` มี **8 กระทรวง** (`PMO, MOF, MOI, MOT, MOEN, MOC, MOAC, MOD`) ไม่ใช่แค่ 3 กระทรวง
8. **`[P0/P1]` `world.clusters` Traps (`11_living_economy_clusters.js`):**
   - `soes` เป็น **Array** (ไม่ใช่ `clusters.SOE_GRID`) + `efficiency` ถูก Mean-revert 8%/เดือน
   - `fairFt` เป็นตัวแปรโลคัลใน `11:225` (ไม่มีบน state — ต้องเพิ่ม `structuralFtOffset`)
   - `tourismHubs[k].idx` (`11:164-168`) **ถูกเขียนทับใหม่ 100% ทุกเดือน**
   - `crops[k]` มี `{ name, priceIdx, health }` ซึ่ง `priceIdx` แปรผกผันกับ `health` (`11:143`) และ `health` ถูก Mean-revert 20%/เดือน
9. **`[P1]` `06:293-297` บังคับ Zero-Sum `Sum(77 GPP) === National GDP`:** การเพิ่ม `gppB` เฉพาะจังหวัดโดยไม่เพิ่ม `gdpGrowthPct` ระดับชาติจะไปดึง GPP จังหวัดอื่นลดลงแทน
10. **`[P1]` `world.economy.corporations` (`06`):** มี 8 หมวด (`ENERGY, BANK, RETAIL, TECH, PROP, FOOD, TOURISM, AUTO_EV`) **ไม่มี `HEALTH`/`MEDICAL`**, Ticker สุ่มตาม Seed (ห้าม hardcode `'SGP'`), ต้องคงจำนวน `22` บริษัท (`run_tests.js:42`), และหากมี Delisting/IPO ต้องอัปเดต `prevCapB` ไม่ให้ SET กระโดด
11. **`[P0/P1]` Wrong Paths ใน `security`, `pillars`, `regulatorsState`, `society`, `watchdogs`:**
    - `armyAreas` เป็น Array (ไม่ใช่ `ARMY4.borderAlert`); `armyChiefId` อยู่ใน `world.security` ขณะที่ `cdfId/navyId/airId/nscId` อยู่ใน `world.pillars.brass`
    - ตัวแปร Stat อาวุธ 17+ ตัวใน `Vol1..4` ยังไม่มีใน Schema (`ammoStockDays` vs `ammoAndFuelStockDays`) และ `scandalHeat` อยู่บน `cabinet[i]` ไม่ใช่ `npc`
    - `overallApproval` (`07:375`) ถูกเขียนทับทุกสัปดาห์จาก 8 กลุ่ม; `termAchievementScore` ไม่มีอยู่จริง; `polls` ใช้เฉพาะฤดูเลือกตั้ง (นอกฤดูใช้ `party.popularity`)
    - **`NPC_WD_CC` Hardcoded Zombie ID (`Master_Expansion` p.9):** ประธานศาล รธน. เกษียณ/เปลี่ยน ID เป็น `NPC_WD_<tick>_<seq>` ต้องอ่านผ่าน `world.corruption.watchdogs.find(w => w.id === 'CC').chiefId` เสมอ!
12. **`[P0 — HARD LOCK]` `02.md` สัดส่วน สส. (`350+150`, `0+500`, `450+50`) ชน 500-Seat Invariant:**
    - ต้องใช้แนวทางใน `Master_Expansion` (p.9) ที่คง 400 เขต + 100 บัญชีรายชื่อไว้ แล้วปรับสูตร MMP top-up เฉพาะ 100 ที่นั่งบัญชีรายชื่อ และห้ามแก้ `PROVINCE_CATALOG[i].seats` (`long_run.js:33`)
13. **`[P1]` `TH26.Constitution.applyAmendment` (`04:44-48`) เป็น Shallow Assign:** ทำลาย Nested Keys ของ `amendmentRules` และฟิลด์เดิมอย่าง `houseTermYears`, `pmTermLimitYears`, `senateCanVotePm` ยังไม่ได้ผูกเข้า `04`/`05`
14. **`[P1]` EventBus & Private Function Gaps:**
    - `ANNUAL_BUDGET_BILL` มี `id: 'ANNUAL_BUDGET'` (ไม่ใช่ `'ANNUAL_BUDGET_BILL'`)
    - `electNewPmInSittingHouse()` (`04:1072`) เปลี่ยนรัฐบาลกลางสภาโดยไม่ยิง `'ELECTION_COMPLETED'` → ต้องเพิ่ม Event `'GOVERNMENT_CHANGED'`
    - `sanitizeStr` (`09:546`), `runLocalExecutiveElections` (`05:498`), `runFloorCrossingAndNewParty` (`04:904`), `resolveElectionDay` (`05:283`) ยังไม่ได้ Export บน `TH26.*`

### 5.2 ความขัดแย้งระหว่างพิมพ์เขียวและชื่อจริงผิดกฎ (`AGENTS.md` Strict Fictional Identity)

- **Build Order vs Roadmap Order:** `tools/build.js` โหลดเรียง `15→16→17→18→19→20` แต่ Roadmap สั่งสร้าง `16→17→15→18` (ทำให้ `v0.7.0` `17` อ้าง `megaprojectId` ก่อนสร้าง `15`) และโมดูล `19`, `20`, `Vol1..4`, `Creative` ยังไม่อยู่ใน Master Checklist
- **Catalog ซ้ำซ้อน 4 ทาง:**
  - 7 เมกะโปรเจกต์ใน `01.md` ซ้ำกับ `15` ใน `Master_Expansion` (คนละ ID/งบ/ปี) และ `MP_SPACEPORT` (`01.md`) ซ้ำกับ `TH_SPACEPORT_SOUTH` (`20`)
  - `02.md` vs `Master_Expansion`: `CA_CONSTRUCTIVE_*` ซ้ำ, `electedGovernors` (bool) ชนกับ `TIER1_15` (enum), เพดานหนี้ `65`/`68`/`70` ชนกันเอง
  - `19` (`ARMS_CATALOG` 12 รุ่น รวม `ARM_SATELLITE_RECON`) ซ้ำกับ `Vol1..4` (~75+24 รุ่น) และ `20` (ดาวเทียม)
  - `03.md` vs `12` (`oneTime` bills) ซ้ำกัน และโทษ `BLOCKED_EXTERNALLY` ขัดกัน (`40%` vs `30%`); `04.md` 24 กฎหมายซ้ำซ้อนกับ `18` 8 คันโยก
- **ละเมิดกฎ Fictional Identity (`AGENTS.md` §1.2):** `Vol2/3/4` และ `20` มีชื่อจริงปะปน (`Chaiseri`, `Marsun`, `ร.ล. ภูมิพลอดุลยเดช`, `THEOS-2/3`, `GISTDA`, `EGAT`, `AOT`) ต้องแปลงเป็นชื่อสมมติไทยแท้ 100% ก่อนนำเข้าโค้ด

### 5.3 อันตรายจากการซ้อนทับสมดุลมหภาค & ความเสี่ยง UI / Performance / Save-Load

- **Public Debt Doom Loop:** หากเปิด `15 + 17 + 18 (bondYield) + 19 + 20` พร้อมกันโดยไม่ปรับสมการ `06`, หนี้สาธารณะจะพุ่งชนเพดาน `86%` ถาวรและดึง `govStability < 45` จน `long_run.js:132` FAIL
- **SET `3199` & `transparencyIndex < 85` Traps:** โบนัสซ้อนจะดัน SET ทะลุ `3199` (`long_run.js:104`) และ `transparencyIndex` เฉลี่ยทะลุ `85` (`long_run.js:131`); ขณะที่โบนัส `fdiIndex`/`exportDemandIndex` แบบ One-shot จะถูก `08:54-57` ดูดกลับ `100` ภายใน 1 ปี
- **UI Saturation (360px) & SVG Overlap:** แถบหลักมี 15 แท็บแล้ว — ห้ามเพิ่มแท็บระดับบนอีก ต้องใช้ **Sub-tabs** ภายในแท็บเดิม; กรอบ BMR Inset บนแผนที่ (`x:268..428, y:10..166`) ทับเส้นทางอีสานบน; Edit Hub ควรพับเก็บด้วย `<details>`
- **Save/Load, Performance & Zombie Risks:** `saveAutosave()` รันทุก 0.7 วินาทีที่ `15x` → ต้อง debounce/throttle และจำกัดขนาด array ประวัติ; ต้องอัปเดต `faction.leaderNpcId` เมื่อ สส. ตาย/ย้าย/สอบตก; หลอดพลังใหม่ทุกอันต้องใช้ `pct(...)` เพื่อผ่าน `v050_wave3.js:96`; โดเมน/หมวดข่าวใหม่ต้องแปลไทยใน `DOMAIN_LABELS_TH`/`catMap`; และต้องสงวน `'headline'` ไม่ให้รัวจน `autoPauseHeadline` ค้าง

---

## ส่วนที่ 6: แผนเฟสการแก้ไขที่แนะนำ & ประเด็นรอตัดสินใจก่อนลงมือ (Roadmap & Open Decisions)

> *เอกสารนี้จัดทำเพื่อใช้ประกอบการวางแผนร่วมกันในรอบถัดไป — ยังไม่มีการแก้ไขซอร์สโค้ดเกมแต่อย่างใด*

### ข้อเสนอลำดับเฟสการพัฒนา (Recommended Phased Execution)

1. **Phase 0 (`v0.5.1` — Critical Bug Sweep, Test Integrity & UI Polish):**
   - กวาดล้างบั๊ก P0/P1 ที่ยืนยันแล้ว (`BUG-01..09`, `NEW-01..14`) โดยออกแบบให้หลบกับดักทั้ง 10 ข้อครบถ้วน
   - ซ่อม False-Pass ใน `long_run.js`, `v030_deep.js`, `v040_pillars.js`, `v050_wave1..3.js`, `ui_smoke.js` และทำให้ `tools/build.js` + `check_invariants.js` อ่านเวอร์ชันอัตโนมัติ (SemVer-safe)
   - ปรับ `ui.js` (คง Scrollbar ทั้ง `.table-wrap` และ 6 กล่อง `overflow-y:auto`, เติม `saveAutosave()` ครบทุกปุ่ม, แก้ Raw Enum Leaks, แก้ `#edMemory` & `CLAN_HEAD` filter)
2. **Phase 1 (`v0.5.2` — Core Simulation Realism & Balance Upgrade):**
   - อัปเกรด **Human Core v4.0** (`03`: ปลุก traits/drives ที่ตาย, แก้ Cardinality & Softmax, เติม `opt.axis` ครบ 22 จุด)
   - ปรับสมการมหภาค (`06`: Market Cap SET, Fisher-Domar debt, GPP regional convergence, SSO, เชื่อม `crops.priceIdx` & `tourismHubs` & `5 Global Blocs`)
   - ปรับเลือกตั้ง 77 จังหวัด (`05` แยกเขตเมือง-ชนบท, เลือกตั้งผู้บริหารท้องถิ่นจริง, 8 กลุ่มประชาชน) และ **Unified Institutional Term-Rotation Engine** (`07/10/13/14`) + รอบเดือนปฏิทินจริง (พร้อมเกราะกันกับดัก #1/#2)
3. **Phase 2 (`v0.6.0`+ — Harmonized Single-Source-of-Truth Expansion):**
   - รวมศูนย์ Schema ให้เป็นชุดเดียวก่อนเขียนโค้ด (แก้ `ideology6.econ/social`, แยก `nonAlignedVendors.RUS`, เพิ่ม `TH26.getBlocRelation`, เพิ่ม `GOVERNMENT_CHANGED` event, แปลงชื่อสมมติไทย 100%, ออกแบบ Sub-tab UI)
   - พัฒนาทีละแพตช์: `v0.6.0` (`16` รธน.+ประชามติ) → `v0.7.0` (`17` มุ้ง+MOU+สัญญา) → `v0.8.0` (`15` เมกะโปรเจกต์) → `v0.9.0` (`18` พันธบัตร/เครดิตเรตติ้ง/8 คันโยก) → `19` (กลาโหม/อาวุธ) → `20` (อวกาศ/ไซเบอร์) + ฟีเจอร์ `Creative` ที่เลือก

### 4 ประเด็นที่ต้องตัดสินใจร่วมกันก่อนเริ่มลงมือ

1. **ลำดับการซ่อม `v0.5.x`:** ต้องการทำ **`v0.5.1` (อุดบั๊ก P0/P1 + ซ่อมเทสต์ + UI) แยกก่อน 1 แพตช์** แล้วค่อยทำ `v0.5.2` (สมการเศรษฐกิจ/Human Core v4.0/วาระสถาบัน) หรือรวมทำเป็นชุดเดียว?
2. **ขั้วรัสเซีย (`RUS`) ในระบบจัดซื้ออาวุธ:** ต้องการ **คงกฎ 6 ขั้วเดิม** (`USA, CHN, JPN_KOR, EU, ME, ASEAN`) แล้วแยกตัวแปร `world.defense.nonAlignedVendors.RUS` ออกมาต่างหาก หรือปรับอาวุธรัสเซียไปผูกกับเงื่อนไขอื่น?
3. **ลำดับความสำคัญของโมดูลใหม่ (`15–20` + `Creative`):** จะเดินตามลำดับ `16 → 17 → 15 → 18` แล้วค่อยต่อ `19` (กลาโหม) + `20` (อวกาศ/ไซเบอร์) หรืออยากหยิบฟีเจอร์เด่นจาก `Creative` (เช่น ผังใยอำนาจ SVG / ทำเนียบนายกฯ / พ.ร.ก.ฉุกเฉิน 14 วัน) มาแทรกด้วย?
4. **การเก็บเอกสารนี้บน GitHub:** ต้องการให้ **commit & push** รายงาน Audit รอบที่ 2 นี้ขึ้นสาขา `main` เลยหรือไม่?
