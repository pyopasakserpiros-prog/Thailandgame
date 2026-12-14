// ============================================================================
// 08_external_world_climate.js — 6 Global Blocs (18 Diverse Geopolitical &
// Economic Events with Dynamic Bloc Relations) + Full-Basin Thai Climate &
// Governor Human-Core Disaster Relief Decisions
// ============================================================================
(function (root) {
  'use strict';

  const TH26 = (root.TH26 = root.TH26 || {});

  const GLOBAL_BLOCS_TEMPLATE = [
    { id: 'USA', name: 'สหรัฐอเมริกา', relation: 68, statusTh: 'คู่ค้าหลักและพันธมิตรความมั่นคง' },
    { id: 'CHN', name: 'สาธารณรัฐประชาชนจีน', relation: 74, statusTh: 'คู่ค้าอันดับหนึ่งและแหล่งทุน EV/ท่องเที่ยว' },
    { id: 'JPN_KOR', name: 'ญี่ปุ่นและเกาหลีใต้', relation: 82, statusTh: 'ฐานลงทุนอุตสาหกรรมยานยนต์และอิเล็กทรอนิกส์' },
    { id: 'EU', name: 'สหภาพยุโรป', relation: 66, statusTh: 'ตลาดส่งออกมาตรฐานสีเขียวและนักท่องเที่ยวคุณภาพ' },
    { id: 'ME', name: 'ตะวันออกกลาง', relation: 64, statusTh: 'แหล่งนำเข้าน้ำมันดิบและพลังงานหลัก' },
    { id: 'ASEAN', name: 'ประเทศเพื่อนบ้านอาเซียน', relation: 72, statusTh: 'การค้าชายแดน แรงงาน และความมั่นคงภูมิภาค' }
  ];

  const EXTERNAL_EVENTS = [
    { id: 'ME_WAR_OIL', bloc: 'ME', relDelta: -6, title: 'วิกฤตสงครามในตะวันออกกลางดันราคาน้ำมันโลกพุ่งแรง!', detail: 'การปะทะในเส้นทางขนส่งน้ำมันโลกดันราคาน้ำมันดิบพุ่ง กระทบค่าไฟและค่าขนส่งของไทย', effects: { oil: 18, inflation: 0.65, tourism: -5 } },
    { id: 'ME_OPEC_EASE', bloc: 'ME', relDelta: 5, title: 'กลุ่มผู้ผลิตน้ำมันเพิ่มกำลังผลิต — ราคาน้ำมันดิบโลกร่วงลง', detail: 'ต้นทุนพลังงานและค่าขนส่งไทยลดลง ช่วยชะลอเงินเฟ้อและหนุนกำลังซื้อในประเทศ', effects: { oil: -14, inflation: -0.45, gdp: 0.25 } },
    { id: 'US_CHINA_TARIFF', bloc: 'USA', relDelta: -5, title: 'สงครามการค้าสหรัฐ-จีนปะทุรอบใหม่ — ทุนย้ายฐานเข้าไทยแต่สินค้าราคาถูกทะลัก', detail: 'ทุนข้ามชาติย้ายฐานเข้า EEC (FDI พุ่ง) แต่สินค้าราคาถูกทะลักกดดัน SME ไทย', effects: { fdi: 14, cheapImport: 15, export: -3 } },
    { id: 'US_DATA_CENTER', bloc: 'USA', relDelta: 8, title: 'ยักษ์ใหญ่เทคโนโลยีสหรัฐประกาศลงทุน Data Center และ Cloud ในไทย', detail: 'เม็ดเงินลงทุนดิจิทัลมูลค่าสูงหนุนอุตสาหกรรมเทคและแรงงานทักษะสูง', effects: { fdi: 15, devIndustry: 1.6, gdp: 0.30 } },
    { id: 'US_FED_CUT', bloc: 'USA', relDelta: 4, title: 'ธนาคารกลางสหรัฐปรับลดดอกเบี้ย — เงินทุนต่างชาติไหลเข้าตลาดหุ้นเกิดใหม่', detail: 'ภาวะการเงินโลกผ่อนคลาย หนุนการส่งออกและเงินทุนไหลเข้าตลาดหุ้น SET', effects: { globalGrowth: 0.4, fdi: 8, export: 6, globalRateSpread: -0.22 } },
    { id: 'CHN_TOURISM_BOOM', bloc: 'CHN', relDelta: 7, title: 'คลื่นนักท่องเที่ยวเอเชียหลั่งไหลเข้าไทยทุบสถิติ', detail: 'มาตรการฟรีวีซ่าและเส้นทางบินใหม่หนุนภาคบริการ โรงแรม และการบิน', effects: { tourism: 16, gdp: 0.35 } },
    { id: 'CHN_ECOM_FLOOD', bloc: 'CHN', relDelta: -6, title: 'แพลตฟอร์มอีคอมเมิร์ซข้ามชาติเทขายสินค้าราคาถูกกดดัน SME ไทย', detail: 'ผู้ประกอบการรายย่อยและโรงงานในประเทศเผชิญศึกตัดราคาหนัก เรียกร้องรัฐบาลเก็บภาษีนำเข้า', effects: { cheapImport: 18, export: -2 } },
    { id: 'CHN_RAIL_LINK', bloc: 'CHN', relDelta: 6, title: 'เปิดเส้นทางขนส่งสินค้าทางรางเชื่อมอีสาน-ลาว-จีนตอนใต้เต็มระบบ', detail: 'การส่งออกผลไม้และสินค้าเกษตรไทยขยายตัวรวดเร็ว ลดเวลาขนส่ง', effects: { export: 11, gdp: 0.25 } },
    { id: 'JPN_EV_INVEST', bloc: 'JPN_KOR', relDelta: 8, title: 'กลุ่มทุนญี่ปุ่น-เกาหลีประกาศลงทุนศูนย์แบตเตอรี่และเซมิคอนดักเตอร์ในไทย', detail: 'เม็ดเงิน FDI ก้อนใหญ่ไหลเข้าพื้นที่ EEC ยกระดับโครงสร้างอุตสาหกรรม S-Curve', effects: { fdi: 16, gdp: 0.30, devIndustry: 1.8 } },
    { id: 'KOR_SOFT_POWER', bloc: 'JPN_KOR', relDelta: 6, title: 'ความร่วมมือคอนเทนต์และอาหารไทย-เกาหลีใต้จุดกระแส Soft Power เอเชีย', detail: 'การท่องเที่ยวเชิงวัฒนธรรมและส่งออกอาหารแปรรูปไทยเติบโตเด่น', effects: { tourism: 9, export: 7 } },
    { id: 'EU_FTA_DEAL', bloc: 'EU', relDelta: 10, title: 'ไทย-สหภาพยุโรปบรรลุข้อตกลงการค้าเสรี (FTA) ฉบับใหม่!', detail: 'เปิดประตูตลาดยุโรปให้สินค้าส่งออกไทยและดึงดูดนักท่องเที่ยวคุณภาพ', effects: { export: 14, tourism: 8, fdi: 8 } },
    { id: 'EU_CBAM_PRESSURE', bloc: 'EU', relDelta: -5, title: 'มาตรการภาษีคาร์บอนข้ามพรมแดน EU (CBAM) เริ่มเก็บจริง', detail: 'ผู้ส่งออกเหล็ก ปูน และอุตสาหกรรมหนักไทยต้องเร่งปรับตัวสู่พลังงานสะอาด', effects: { export: -8, devClimate: 1.0 } },
    { id: 'EU_RECESSION', bloc: 'EU', relDelta: -3, title: 'เศรษฐกิจยุโรปและโลกชะลอตัว คำสั่งซื้อส่งออกหดตัวทั่วภูมิภาค', detail: 'กำลังซื้อตลาดตะวันตกลดลง กระทบภาคการผลิตส่งออกและตลาดหุ้น SET', effects: { globalGrowth: -0.9, export: -12, oil: -7 } },
    { id: 'ASEAN_BORDER_TENSION', bloc: 'ASEAN', relDelta: -9, title: 'ความตึงเครียดชายแดนประเทศเพื่อนบ้านกระทบด่านการค้า', detail: 'การปะทะในประเทศเพื่อนบ้านทำให้การค้าชายแดนชะงักและเกิดปัญหาแรงงานข้ามชาติ', effects: { export: -6, cheapImport: 4 } },
    { id: 'ASEAN_GRID_LINK', bloc: 'ASEAN', relDelta: 7, title: 'อาเซียนลงนามเชื่อมโครงข่ายพลังงานสะอาดและระบบชำระเงินข้ามพรมแดน', detail: 'ช่วยลดต้นทุนธุรกรรมการค้าและหนุนท่องเที่ยวข้ามประเทศในอาเซียน', effects: { tourism: 8, export: 6, inflation: -0.2 } },
    { id: 'ASEAN_SCAM_CRACKDOWN', bloc: 'ASEAN', relDelta: 5, title: 'ปฏิบัติการร่วมอาเซียนทลายแก๊งคอลเซ็นเตอร์และทุนสีเทาชายแดน', detail: 'เพิ่มความเชื่อมั่นนักท่องเที่ยวต่างชาติและลดความสูญเสียของประชาชน', effects: { tourism: 7 } },
    { id: 'GLOBAL_FOOD_SURGE', bloc: 'ASEAN', relDelta: 4, title: 'ราคาสินค้าเกษตรโลกพุ่งสูง — ไทยได้อานิสงส์ส่งออกข้าว ยางพารา และอาหาร', detail: 'รายได้เกษตรกรไทยฟื้นตัวและยอดส่งออกเกษตรขยายตัวโดดเด่น', effects: { export: 10, gdp: 0.25, inflation: 0.25 } },
    { id: 'GLOBAL_SHIPPING_CRISIS', bloc: 'ME', relDelta: -5, title: 'ค่าระวางเรือและตู้คอนเทนเนอร์โลกพุ่งจากวิกฤตเส้นทางเดินเรือ', detail: 'ต้นทุนส่งออก-นำเข้าของไทยปรับตัวสูงขึ้น กระทบผู้ผลิตและเงินเฟ้อ', effects: { export: -7, inflation: 0.45, oil: 8 } },
    { id: 'US_FED_HIKE', bloc: 'USA', relDelta: -3, title: 'ธนาคารกลางสหรัฐขึ้นดอกเบี้ยแรง! ทุนต่างชาติไหลออกกดดันบาทและพันธบัตรไทย', detail: 'ภาวะการเงินโลกตึงตัว ดันบอนด์ยีลด์สหรัฐพุ่งและดึงเงินทุนต่างชาติออกจากตลาดเกิดใหม่รวมถึงไทย', effects: { globalGrowth: -0.45, fdi: -9, export: -5, globalRateSpread: 0.35 } }
  ];

  const FLOOD_BASINS_UPPER = new Set([
    'CHAOPHRAYA', 'PING', 'NAN', 'YOM', 'WANG', 'PASAK', 'THACHIN',
    'MUN', 'CHI', 'MEKONG', 'KOK_MEKONG', 'ING_MEKONG', 'SONGKHRAM', 'BANGPAKONG', 'MAEKLONG',
    'EAST_COAST', 'SAKAEKRANG', 'SALWEEN', 'PHETCHABURI', 'WEST_COAST'
  ]);

  function stepExternalAndClimateMonthly(world, rng) {
    const ext = world.external;
    const eco = world.economy;
    const dt = TH26.tickToDateObj(world.tick);

    // v0.5.2 Active 6-Bloc Geopolitical Linkage + Structural Offsets
    const relUSA = TH26.getBlocRelation(world, 'USA', 68);
    const relCHN = TH26.getBlocRelation(world, 'CHN', 74);
    const relJPN = TH26.getBlocRelation(world, 'JPN_KOR', 82);
    const relEU = TH26.getBlocRelation(world, 'EU', 66);
    const relME = TH26.getBlocRelation(world, 'ME', 64);
    const relASEAN = TH26.getBlocRelation(world, 'ASEAN', 72);

    const sovExt = TH26.Sovereign ? TH26.Sovereign.getEffects(world) : { fdiOffset: 0, exportOffset: 0 };
    const fdiTarget = 100 + (ext.structuralFdiOffset || 0) + sovExt.fdiOffset + (relJPN - 72) * 0.26 + (relUSA - 68) * 0.22 + (relCHN - 72) * 0.16;
    const exportTarget = 100 + (ext.structuralExportOffset || 0) + sovExt.exportOffset + (relUSA - 68) * 0.18 + (relEU - 66) * 0.20 + (relASEAN - 72) * 0.22 + (ext.globalGrowthPct - 2.7) * 5.0;
    const tourismTarget = 102 + (relCHN - 72) * 0.24 + (relEU - 66) * 0.16 + (relASEAN - 72) * 0.18;
    const oilTarget = 77 - (relME - 64) * 0.22;
    const tariffMode = (world.policyRegimes && world.policyRegimes.tradeTariffMode) || 'BALANCED';
    const tariffCheapOffset = tariffMode === 'PROTECTIVE' ? -12 : tariffMode === 'OPEN_FTA' ? 8 : 0;
    const cheapTarget = 44 + tariffCheapOffset + Math.max(0, relCHN - 70) * 0.18 - Math.max(0, 68 - relUSA) * 0.08;

    ext.oilPriceUsd = TH26.round1(TH26.clamp(ext.oilPriceUsd * 0.87 + oilTarget * 0.13 + rng.float(-3.5, 3.5), 48, 142));
    ext.globalGrowthPct = TH26.round2(TH26.clamp(ext.globalGrowthPct * 0.87 + 2.7 * 0.13 + rng.float(-0.22, 0.22), -1.5, 5.2));
    ext.tourismIndex = TH26.round1(TH26.clamp(ext.tourismIndex * 0.89 + tourismTarget * 0.11 + rng.float(-3, 3), 55, 155));
    ext.fdiIndex = TH26.round1(TH26.clamp(ext.fdiIndex * 0.89 + fdiTarget * 0.11 + rng.float(-3, 3), 55, 155));
    ext.exportDemandIndex = TH26.round1(TH26.clamp(ext.exportDemandIndex * 0.89 + exportTarget * 0.11 + rng.float(-3, 3), 60, 145));
    ext.cheapImportPressure = TH26.round1(TH26.clamp(ext.cheapImportPressure * 0.90 + cheapTarget * 0.10 + rng.float(-2.5, 2.5), 18, 90));
    if (ext.globalRateSpread) {
      ext.globalRateSpread = TH26.round2(Math.abs(ext.globalRateSpread) < 0.02 ? 0 : ext.globalRateSpread * 0.86);
    }

    // Balanced foreign bloc relation dynamics (mean-reverts around each bloc's baseline with symmetric MFA competence effect)
    const mfaCab = world.parliament.cabinet.find((c) => c.ministryId === 'MFA');
    const mfaDelta = mfaCab ? (mfaCab.performance - 66) * 0.014 : 0;
    for (let i = 0; i < ext.blocs.length; i++) {
      const b = ext.blocs[i];
      const baseRel = (GLOBAL_BLOCS_TEMPLATE[i] && GLOBAL_BLOCS_TEMPLATE[i].relation) || 68;
      b.relation = Math.round(TH26.clamp(b.relation + (baseRel - b.relation) * 0.06 + mfaDelta + rng.float(-1.6, 1.6), 20, 94));
    }

    // Autonomous Global Shock (~22% per month across 18 events)
    if (rng.chance(0.22)) {
      const ev = rng.pick(EXTERNAL_EVENTS);
      applyExternalEvent(world, ev);
    }

    // Seasonal Thai Climate across ALL major basins (fixes P2 unreachable floodIndex & missing basins!)
    const m = dt.month;
    let totalFlood = 0;
    let totalDrought = 0;
    let maxPm25 = 25;
    let worstFloodProv = null;

    // R2-08: Persistent PM2.5 structural reductions (Carbon Pricing + Clean Air Act + Sugarcane Burn Ban)
    const carbonMode = (world.policyRegimes && world.policyRegimes.carbonPricing) || 'NONE';
    const carbonPmMult = carbonMode === 'CARBON_TAX_BORDER' ? 0.86 : carbonMode === 'VOLUNTARY' ? 0.95 : 1.0;
    const hasCleanAir = Boolean(world.climate && world.climate.cleanAirActPassed) ||
      Boolean(world.parliament && Array.isArray(world.parliament.enactedOneTimeBills) && world.parliament.enactedOneTimeBills.includes('CLEAN_AIR_ACT'));
    const cleanAirCut = hasCleanAir ? TH26.finiteNum(world.climate && world.climate.structuralPm25Reduction, 10) : 0;
    const burnBanned = Boolean(world.clusters && world.clusters.sugarcaneBurningBanned);

    for (let i = 0; i < world.provinces.length; i++) {
      const pr = world.provinces[i];

      // PM2.5 season (months 1-4: Upper North lat>=17.2 severe, BKK/Central/Isan/West/East moderate)
      if (m >= 1 && m <= 4 && (pr.region === 'NORTH' || pr.id === 'BKK' || pr.region === 'CENTRAL' || pr.region === 'NORTHEAST' || pr.region === 'WEST' || pr.region === 'EAST')) {
        const isUpperNorth = pr.region === 'NORTH' && (pr.lat || 0) >= 17.2;
        const basePm = isUpperNorth ? 104 : pr.region === 'NORTH' ? 74 : pr.id === 'BKK' ? 76 : (pr.region === 'WEST' || pr.region === 'EAST') ? 54 : 58;
        const burnCut = (burnBanned && (pr.region === 'NORTH' || pr.region === 'NORTHEAST')) ? 8 : 0;
        const mitigated = Math.max(20, basePm - (eco.development.climate - 50) * 0.65 - cleanAirCut - burnCut + rng.float(-12, 28));
        pr.pm25 = Math.round(TH26.clamp(mitigated * carbonPmMult, 12, 220));
      } else {
        pr.pm25 = Math.round(TH26.clamp((22 + rng.float(-6, 12)) * carbonPmMult, 10, 48));
      }
      if (pr.pm25 > maxPm25) maxPm25 = pr.pm25;

      // R2-07: Apply basin-scoped Megaproject flood & drought mitigation BEFORE climate indices & crop damage!
      const mit = (TH26.Megaprojects && TH26.Megaprojects.getClimateMitigation)
        ? TH26.Megaprojects.getClimateMitigation(world, pr)
        : { floodCutPct: 0, droughtCutPct: 0 };

      // Drought season (months 3-5: Isan, North, West, East)
      if (m >= 3 && m <= 5 && (pr.region === 'NORTHEAST' || pr.region === 'NORTH' || pr.region === 'WEST' || pr.region === 'EAST')) {
        const baseDr = (pr.region === 'NORTHEAST' || pr.region === 'NORTH') ? 32 : 24;
        const rawDr = TH26.clamp(baseDr - (eco.development.climate - 50) * 0.4 + rng.float(-8, 28), 0, 92);
        pr.droughtSeverity = Math.round(rawDr * (1 - (mit.droughtCutPct || 0) / 100));
      } else {
        pr.droughtSeverity = Math.round(pr.droughtSeverity * 0.35);
      }

      // Flood season (months 8-10 all upper basins; months 11-12 South)
      const isFloodWindow = (m >= 8 && m <= 10 && FLOOD_BASINS_UPPER.has(pr.basin)) || (m >= 11 && pr.region === 'SOUTH');
      if (isFloodWindow && rng.chance(0.32)) {
        const rawFl = TH26.clamp(38 - (eco.development.climate - 50) * 0.42 + rng.float(-6, 36), 0, 95);
        pr.floodSeverity = Math.round(rawFl * (1 - (mit.floodCutPct || 0) / 100));
      } else {
        pr.floodSeverity = Math.round(pr.floodSeverity * 0.35);
      }

      if (pr.floodSeverity > 45 && (!worstFloodProv || pr.floodSeverity > worstFloodProv.floodSeverity)) {
        worstFloodProv = pr;
      }
      totalFlood += pr.floodSeverity;
      totalDrought += pr.droughtSeverity;
    }

    world.climate.floodIndex = TH26.round1(totalFlood / world.provinces.length);
    world.climate.droughtIndex = TH26.round1(totalDrought / world.provinces.length);
    world.climate.peakPm25 = maxPm25;

    // Governor Human Core Disaster Relief Decision when severe flooding hits (national or deep South seasonal)!
    const regionalSouthFlood = m >= 11 && worstFloodProv && worstFloodProv.region === 'SOUTH' && worstFloodProv.floodSeverity >= 55;
    if (m >= 8 && m <= 12 && worstFloodProv && (world.climate.floodIndex >= 5.5 || regionalSouthFlood)) {
      const gov = world.npcById[worstFloodProv.governorId];
      let reliefNote = '';
      if (gov && gov.alive && gov.mind) {
        const dec = TH26.Mind.evaluateOptions(world, gov, 'DISASTER_RELIEF', [
          { id: 'FULL_RELIEF', label: 'ประกาศเขตภัยพิบัติและระดมงบฉุกเฉินช่วยเหลือเต็มกำลัง', baseScore: 46, values: { justice: 1.0, kin: 0.9, legacy: 0.8 }, drives: { honor: 1.0 }, risk: 18 },
          { id: 'STANDARD', label: 'รอประสานงบส่วนกลางตามขั้นตอนปกติ', baseScore: 34, values: { order: 0.9 }, risk: 25, redLine: 'NEVER_ABANDON_PROVINCE' }
        ], rng);
        if (dec.chosen.id === 'FULL_RELIEF') {
          worstFloodProv.floodSeverity = Math.round(worstFloodProv.floodSeverity * 0.65);
          worstFloodProv.approval = TH26.round1(TH26.clamp(worstFloodProv.approval + 5, 10, 95));
          reliefNote = ` | ผู้ว่าฯ ${gov.name} อนุมัติงบฉุกเฉินช่วยพื้นที่ทันที`;
        } else {
          worstFloodProv.approval = TH26.round1(TH26.clamp(worstFloodProv.approval - 6, 10, 95));
          reliefNote = ` | ผู้ว่าฯ ${gov.name} รอคำสั่งส่วนกลางจนประชาชนวิจารณ์หนัก`;
        }
      }
      TH26.addChronicle(
        world, 'CLIMATE',
        `เตือนภัยน้ำท่วมใหญ่! มวลน้ำหลากท่วม จ.${worstFloodProv.name} และลุ่มน้ำหลัก`,
        `ดัชนีน้ำท่วมรวมแตะ ${world.climate.floodIndex} กระทบภาคเกษตรและคมนาคม${reliefNote}`,
        gov ? gov.id : null, 'major',
        `ฤดูมรสุมเดือน ${m} และระดับการจัดการน้ำ (${eco.development.climate}/100)`
      );
    } else if (m === 3 && maxPm25 >= 95) {
      TH26.addChronicle(
        world, 'CLIMATE',
        `วิกฤตฝุ่น PM2.5 ภาคเหนือและกรุงพุ่งแตะ ${maxPm25} มคก./ลบ.ม.`,
        'คุณภาพอากาศกระทบการท่องเที่ยวและสุขภาพประชาชน เกิดแรงกดดันต่อ พ.ร.บ. อากาศสะอาด',
        null, 'major',
        `ฤดูแล้งเดือนมีนาคมและจุดความร้อนสะสม`
      );
    }
  }

  function applyExternalEvent(world, ev) {
    const ext = world.external;
    const eco = world.economy;
    const ef = ev.effects || {};
    let exportDelta = ef.export || 0;
    let relDelta = ev.relDelta || 0;
    let cbamNote = '';
    // R2-08: Domestic carbon pricing shields Thai exports from EU CBAM border tariff!
    if (ev.id === 'EU_CBAM_PRESSURE') {
      const cMode = (world.policyRegimes && world.policyRegimes.carbonPricing) || 'NONE';
      if (cMode === 'CARBON_TAX_BORDER') {
        exportDelta = TH26.round1(exportDelta * 0.25);
        relDelta = -1;
        cbamNote = ' (ไทยเก็บภาษีคาร์บอนในประเทศแล้ว ช่วยลดแรงกระแทกส่งออกได้ถึง 75%)';
      } else if (cMode === 'VOLUNTARY') {
        exportDelta = TH26.round1(exportDelta * 0.65);
        relDelta = -3;
        cbamNote = ' (ตลาดคาร์บอนสมัครใจช่วยบรรเทาผลกระทบบางส่วน)';
      }
    }
    if (ef.oil) ext.oilPriceUsd = TH26.round1(TH26.clamp(ext.oilPriceUsd + ef.oil, 45, 150));
    if (ef.inflation) eco.inflationPct = TH26.round2(TH26.clamp(eco.inflationPct + ef.inflation, -1, 10.5));
    if (ef.tourism) ext.tourismIndex = TH26.round1(TH26.clamp(ext.tourismIndex + ef.tourism, 48, 160));
    if (ef.fdi) ext.fdiIndex = TH26.round1(TH26.clamp(ext.fdiIndex + ef.fdi, 50, 165));
    if (ef.cheapImport) ext.cheapImportPressure = TH26.round1(TH26.clamp(ext.cheapImportPressure + ef.cheapImport, 12, 94));
    if (exportDelta) ext.exportDemandIndex = TH26.round1(TH26.clamp(ext.exportDemandIndex + exportDelta, 55, 155));
    if (ef.globalGrowth) ext.globalGrowthPct = TH26.round2(TH26.clamp(ext.globalGrowthPct + ef.globalGrowth, -2, 5.5));
    if (ef.globalRateSpread) ext.globalRateSpread = TH26.round2(TH26.clamp(TH26.finiteNum(ext.globalRateSpread, 0) + ef.globalRateSpread, -0.50, 0.90));
    if (ef.gdp) eco.gdpGrowthPct = TH26.round2(TH26.clamp(eco.gdpGrowthPct + ef.gdp, -4.5, 7.2));
    if (ef.devIndustry) eco.development.industry = TH26.round1(TH26.clamp(eco.development.industry + ef.devIndustry, 15, 96));
    if (ef.devClimate) eco.development.climate = TH26.round1(TH26.clamp(eco.development.climate + ef.devClimate, 15, 96));

    // Update Foreign Bloc Relation dynamically!
    if (ev.bloc && relDelta) {
      const bObj = ext.blocs.find((b) => b.id === ev.bloc);
      if (bObj) bObj.relation = Math.round(TH26.clamp(bObj.relation + relDelta, 15, 98));
    }

    const evDetail = ev.detail + cbamNote;
    ext.recentEvents.unshift({
      tick: world.tick,
      dateTh: TH26.tickToDateObj(world.tick).th,
      bloc: ev.bloc,
      title: ev.title,
      detail: evDetail
    });
    if (ext.recentEvents.length > 16) ext.recentEvents.length = 16;
    const blocTh = (TH26.BLOC_LABELS_TH && TH26.BLOC_LABELS_TH[ev.bloc]) || ev.bloc;
    TH26.addChronicle(world, 'EXTERNAL', ev.title, evDetail, null, 'major', `แรงกระเพื่อมจากภูมิรัฐศาสตร์ขั้ว${blocTh}`);
  }

  TH26.GLOBAL_BLOCS_TEMPLATE = GLOBAL_BLOCS_TEMPLATE;
  TH26.EXTERNAL_EVENTS = EXTERNAL_EVENTS;
  TH26.stepExternalAndClimateMonthly = stepExternalAndClimateMonthly;
  TH26.applyExternalEvent = applyExternalEvent;
})(typeof window !== 'undefined' ? window : globalThis);
