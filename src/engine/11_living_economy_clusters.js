// ============================================================================
// 11_living_economy_clusters.js — Regional Economic Clusters (EEC + Pattaya,
// 4 Regional Crops incl. Sugarcane-PM2.5 link, 5 Tourism Hubs), 6 Giant SOEs,
// 4-Month Ft Electricity Tariff Crisis, Soft Power Festivals & Aging Crunch
// ============================================================================
(function (root) {
  'use strict';

  const TH26 = (root.TH26 = root.TH26 || {});

  const SOE_TEMPLATE = [
    { id: 'SOE_GRID', name: 'การไฟฟ้าฝ่ายผลิตสยาม (กฟส.)', sector: 'พลังงานไฟฟ้า', baseProfitB: 32 },
    { id: 'SOE_OIL', name: 'บริษัทพลังงานแห่งชาติสยาม', sector: 'น้ำมันและก๊าซ', baseProfitB: 68 },
    { id: 'SOE_RAIL', name: 'การรถไฟแห่งสยาม (รฟส.)', sector: 'ระบบรางและโลจิสติกส์', baseProfitB: -14 },
    { id: 'SOE_AERO', name: 'ท่าอากาศยานสยาม', sector: 'การบินและสนามบิน', baseProfitB: 24 },
    { id: 'SOE_BANK', name: 'ธนาคารออมสินและพัฒนาสยาม', sector: 'การเงินภาครัฐ', baseProfitB: 28 },
    { id: 'SOE_WATER', name: 'การประปาและบริหารน้ำแห่งชาติ', sector: 'สาธารณูปโภค', baseProfitB: 9 }
  ];

  const CLUSTER_PROVINCES = {
    EEC: ['CBI', 'RYG', 'CCO'],
    TOURISM_HUB: ['BKK', 'PKT', 'CMI', 'CBI', 'SNI'],
    RUBBER_PALM: ['NRT', 'SKA', 'SNI', 'TRG', 'KBI', 'NWT', 'YLA', 'PTN', 'PNA', 'STN'],
    SUGARCANE_BELT: ['NMA', 'KKN', 'UDN', 'CPM', 'NBP', 'KPT', 'NSN', 'LRI', 'SPB', 'KRI'],
    FRUIT_EAST: ['CTI', 'TRT', 'RYG', 'CPN']
  };

  function getProvinceCluster(provId) {
    if (CLUSTER_PROVINCES.EEC.includes(provId)) return 'EEC';
    if (CLUSTER_PROVINCES.TOURISM_HUB.includes(provId)) return 'TOURISM_HUB';
    if (CLUSTER_PROVINCES.FRUIT_EAST.includes(provId)) return 'FRUIT_EAST';
    if (CLUSTER_PROVINCES.RUBBER_PALM.includes(provId)) return 'RUBBER_PALM';
    if (CLUSTER_PROVINCES.SUGARCANE_BELT.includes(provId)) return 'SUGARCANE_BELT';
    return 'RICE_GENERAL';
  }

  function initLivingClusters(rng, npcs, npcById, usedNames) {
    // 1. 6 Major State-Owned Enterprises (SOEs) with real inspectable CEOs!
    const soes = SOE_TEMPLATE.map((s) => {
      const nm = TH26.genThaiName(rng, null, usedNames);
      const ceoId = 'NPC_' + s.id;
      const ceo = {
        id: ceoId,
        name: nm.name,
        gender: nm.gender,
        age: rng.int(48, 59),
        alive: true,
        roleType: 'TYCOON',
        roleTitle: `ผู้ว่าการ/ซีอีโอ ${s.name}`,
        partyId: null,
        provinceId: 'BKK',
        mind: TH26.Mind.createMind(rng, rng.pick(['TECHNOCRAT', 'BUREAUCRAT', 'TYCOON'])),
        humanThought: `บริหาร${s.name} สมดุลระหว่างบริการประชาชนและผลประกอบการ`
      };
      npcs.push(ceo);
      npcById[ceo.id] = ceo;
      return {
        id: s.id,
        name: s.name,
        sector: s.sector,
        ceoId,
        ceoName: nm.name,
        profitB: TH26.round1(s.baseProfitB + rng.float(-4, 5)),
        efficiency: rng.int(48, 78)
      };
    });

    // 2. Pattaya City Special Mayor (คู่กับ EEC ชลบุรี!)
    const patNm = TH26.genThaiName(rng, null, usedNames);
    const patMayor = {
      id: 'NPC_MAYOR_PATTAYA',
      name: patNm.name,
      gender: patNm.gender,
      age: rng.int(40, 62),
      alive: true,
      roleType: 'PAO',
      roleTitle: 'นายกเมืองพัทยา (องค์กรปกครองรูปแบบพิเศษ)',
      partyId: null,
      provinceId: 'CBI',
      mind: TH26.Mind.createMind(rng, rng.pick(['BAAN_YAI', 'TYCOON', 'POPULIST'])),
      humanThought: 'ผลักดันท่องเที่ยวและเศรษฐกิจเมืองพัทยาเชื่อมเขต EEC'
    };
    npcs.push(patMayor);
    npcById[patMayor.id] = patMayor;

    return {
      eecIndex: TH26.round1(rng.float(56, 72)),
      pattayaMayorId: patMayor.id,
      pattayaMayorName: patMayor.name,
      softPowerIndex: TH26.round1(rng.float(52, 68)),
      ftRateBaht: 4.18, // Real Thailand electricity tariff anchor (THB/unit)
      structuralFtOffset: 0,
      energyFundDebtB: TH26.round1(rng.float(85, 115)), // กองทุนน้ำมัน/ไฟฟ้า (พันล้านบาท)
      agingWorkforceStrain: TH26.round1(rng.float(34, 46)), // Rises gradually each year!
      sugarcaneBurningBanned: false,
      crops: {
        rice: { name: 'ข้าว (เจ้าพระยา-อีสาน)', priceIdx: 100, health: 62 },
        rubberPalm: { name: 'ยางพารา & ปาล์ม (ภาคใต้)', priceIdx: 100, health: 64 },
        sugarcane: { name: 'อ้อย & มันสำปะหลัง (อีสาน-กลางบน)', priceIdx: 100, health: 60 },
        fruit: { name: 'ผลไม้ส่งออก (ตะวันออก-ชุมพร)', priceIdx: 100, health: 68 }
      },
      tourismHubs: {
        BKK: { name: 'กรุงเทพฯ', idx: 102 },
        PKT: { name: 'ภูเก็ต-อันดามัน', idx: 105 },
        CMI: { name: 'เชียงใหม่-ล้านนา', idx: 96 },
        CBI: { name: 'ชลบุรี-พัทยา', idx: 101 },
        SNI: { name: 'สุราษฎร์-สมุย', idx: 99 }
      },
      soes,
      lastFtMonth: -1,
      lastSongkranYear: 2025,
      lastLoyKrathongYear: 2025
    };
  }

  function stepLivingClustersMonthly(world, rng) {
    const cl = world.clusters;
    if (!cl) return;
    const eco = world.economy;
    const ext = world.external;
    const dt = TH26.tickToDateObj(world.tick);

    // 1. EEC Cluster (driven by FDI + industry dev - cheap import pressure)
    const eecTarget = TH26.clamp(
      52 + (ext.fdiIndex - 100) * 0.45 + (eco.development.industry - 50) * 0.45 + (eco.development.infra - 50) * 0.3 - (ext.cheapImportPressure - 45) * 0.25,
      25, 96
    );
    cl.eecIndex = TH26.round1(cl.eecIndex * 0.82 + eecTarget * 0.18 + rng.float(-1.2, 1.2));

    // 2. 4 Regional Crops (directly hit by regional flood/drought — R2-17 includes FRUIT_EAST + Farm Revenue Index!)
    const southFloodAvg = avgProp(world, CLUSTER_PROVINCES.RUBBER_PALM, 'floodSeverity');
    const isanDroughtAvg = avgProp(world, CLUSTER_PROVINCES.SUGARCANE_BELT, 'droughtSeverity');
    const chaoFloodAvg = avgProp(world, ['AYA', 'NSN', 'CNT', 'ATG', 'SPB'], 'floodSeverity');
    const fruitFloodAvg = avgProp(world, CLUSTER_PROVINCES.FRUIT_EAST, 'floodSeverity');
    const fruitDroughtAvg = avgProp(world, CLUSTER_PROVINCES.FRUIT_EAST, 'droughtSeverity');

    cl.crops.rice.health = Math.round(TH26.clamp(cl.crops.rice.health * 0.8 + (68 - chaoFloodAvg * 0.5 - isanDroughtAvg * 0.4) * 0.2 + rng.float(-2, 2), 20, 95));
    cl.crops.rubberPalm.health = Math.round(TH26.clamp(cl.crops.rubberPalm.health * 0.8 + (66 - southFloodAvg * 0.55 + (ext.exportDemandIndex - 100) * 0.3) * 0.2 + rng.float(-2, 2), 20, 95));
    cl.crops.sugarcane.health = Math.round(TH26.clamp(cl.crops.sugarcane.health * 0.8 + (65 - isanDroughtAvg * 0.5) * 0.2 + rng.float(-2, 2), 20, 95));
    cl.crops.fruit.health = Math.round(TH26.clamp(cl.crops.fruit.health * 0.8 + (70 - fruitFloodAvg * 0.40 - fruitDroughtAvg * 0.35 + (ext.exportDemandIndex - 100) * 0.45) * 0.2 + rng.float(-2, 2), 22, 96));

    // Dynamic crop priceIdx (scarcity + export demand) -> Farm Revenue Index (yield*price) drives Farmer approval & Food Inflation
    const expBoost = (ext.exportDemandIndex - 100) * 0.35;
    let avgCropPrice = 0;
    let revDeltaSum = 0;
    const cropKeys = ['rice', 'rubberPalm', 'sugarcane', 'fruit'];
    for (let ci = 0; ci < cropKeys.length; ci++) {
      const cr = cl.crops[cropKeys[ci]];
      const targetPx = TH26.clamp(102 + (65 - cr.health) * 0.85 + expBoost * 1.2, 62, 165);
      cr.priceIdx = TH26.round1(cr.priceIdx * 0.78 + targetPx * 0.22 + rng.float(-2.8, 2.8));
      avgCropPrice += cr.priceIdx;
      revDeltaSum += ((cr.health / 65) * (cr.priceIdx / 100)) - 1;
    }
    avgCropPrice /= cropKeys.length;
    const avgRevDelta = revDeltaSum / cropKeys.length;
    const farmerG = world.society && world.society.groups ? world.society.groups.find((g) => g.id === 'farmer') : null;
    if (farmerG) {
      const cropMoodDelta = TH26.clamp(avgRevDelta * 4.5, -1.8, 1.8);
      farmerG.approval = TH26.round1(TH26.clamp(farmerG.approval + cropMoodDelta, 10, 95));
    }
    const foodInfDelta = TH26.clamp((avgCropPrice - 104) * 0.004, -0.10, 0.14);
    eco.inflationPct = TH26.round2(TH26.clamp(eco.inflationPct + foodInfDelta, -1.0, 10.5));

    // Sugarcane burning -> PM2.5 domino in Jan-Mar unless burning-control bill passed!
    if (dt.month >= 1 && dt.month <= 3 && !cl.sugarcaneBurningBanned) {
      for (let i = 0; i < CLUSTER_PROVINCES.SUGARCANE_BELT.length; i++) {
        const pr = world.provinceById[CLUSTER_PROVINCES.SUGARCANE_BELT[i]];
        if (pr) {
          pr.pm25 = Math.min(220, pr.pm25 + rng.int(12, 26));
          if (pr.pm25 > world.climate.peakPm25) world.climate.peakPm25 = pr.pm25;
        }
      }
    }

    // 3. 5 Distinct Tourism Hubs (PM2.5 hits Chiang Mai, Protests hit BKK, South Floods hit Samui/Phuket, Grey Capital hits all — R2-10)
    const greyPenalty = world.security ? Math.max(0, (world.security.greyCapitalIndex - 45) * 0.35) : 0;
    const bkkProtests = world.society.activeProtests.filter((p) => p.provinceId === 'BKK').length * 10;
    const cmiPm = world.provinceById.CMI ? Math.max(0, (world.provinceById.CMI.pm25 - 65) * 0.45) : 0;
    const sniFlood = world.provinceById.SNI ? world.provinceById.SNI.floodSeverity * 0.4 : 0;
    const pktFlood = world.provinceById.PKT ? world.provinceById.PKT.floodSeverity * 0.4 : 0;

    // AR(1) Tourism Hub persistence (prevents Songkran/local shocks from vanishing next month)
    const smoothHub = (cur, tgt, lo, hi) => TH26.round1(TH26.clamp((cur || 100) * 0.65 + tgt * 0.35, lo, hi));
    cl.tourismHubs.BKK.idx = smoothHub(cl.tourismHubs.BKK.idx, ext.tourismIndex - bkkProtests - greyPenalty * 0.8 + (cl.softPowerIndex - 55) * 0.25, 45, 165);
    cl.tourismHubs.PKT.idx = smoothHub(cl.tourismHubs.PKT.idx, ext.tourismIndex * 1.04 - pktFlood - greyPenalty * 0.5, 50, 170);
    cl.tourismHubs.CMI.idx = smoothHub(cl.tourismHubs.CMI.idx, ext.tourismIndex - cmiPm + (cl.softPowerIndex - 55) * 0.35, 38, 165);
    cl.tourismHubs.CBI.idx = smoothHub(cl.tourismHubs.CBI.idx, ext.tourismIndex + (cl.eecIndex - 60) * 0.25 - greyPenalty * 0.6, 48, 165);
    cl.tourismHubs.SNI.idx = smoothHub(cl.tourismHubs.SNI.idx, ext.tourismIndex - sniFlood, 45, 165);

    // 4. 4-Month Electricity Ft Tariff Cycle (Jan, May, Sep — Classic Thai Cost-of-Living Drama!)
    if ((dt.month === 1 || dt.month === 5 || dt.month === 9) && cl.lastFtMonth !== (dt.year * 12 + dt.month)) {
      cl.lastFtMonth = dt.year * 12 + dt.month;
      runFtElectricityDecision(world, rng);
    }

    // 5. Annual Cultural Soft Power Festivals (Songkran April & Loy Krathong November — R2-09 uses CMI PM2.5!)
    if (dt.month === 4 && cl.lastSongkranYear < dt.year) {
      cl.lastSongkranYear = dt.year;
      const cmiPmVal = (world.provinceById && world.provinceById.CMI && typeof world.provinceById.CMI.pm25 === 'number')
        ? world.provinceById.CMI.pm25
        : world.climate.peakPm25;
      const pmHit = cmiPmVal > 105;
      if (pmHit) {
        cl.tourismHubs.CMI.idx = TH26.round1(Math.max(40, cl.tourismHubs.CMI.idx - 12));
        TH26.addChronicle(world, 'CLIMATE', `สงกรานต์ปี ${dt.beYear} ภาคเหนือซบเซาจากวิกฤตฝุ่น PM2.5 (${cmiPmVal} มคก.)`, `นักท่องเที่ยวเลี่ยงภาคเหนือหันไปเที่ยวทะเลและ กทม. แทน กดดันรายได้ผู้ประกอบการล้านนา`, null, 'major', 'ฝุ่น PM2.5 เชียงใหม่ฤดูแล้งพุ่งเกินเกณฑ์ปลอดภัยช่วงเทศกาลสงกรานต์');
      } else {
        cl.softPowerIndex = TH26.round1(TH26.clamp(cl.softPowerIndex + 1.5, 25, 94));
        eco.gdpGrowthPct = TH26.round2(TH26.clamp(eco.gdpGrowthPct + 0.12, -4.5, 6.2));
        cl.tourismHubs.BKK.idx = TH26.round1(TH26.clamp(cl.tourismHubs.BKK.idx + 3.0, 45, 165));
        cl.tourismHubs.CMI.idx = TH26.round1(TH26.clamp(cl.tourismHubs.CMI.idx + 3.0, 38, 165));
        cl.tourismHubs.CBI.idx = TH26.round1(TH26.clamp(cl.tourismHubs.CBI.idx + 3.0, 48, 165));
        cl.tourismHubs.PKT.idx = TH26.round1(TH26.clamp(cl.tourismHubs.PKT.idx + 3.0, 50, 170));
        TH26.addChronicle(world, 'ECONOMY', `มหาสงกรานต์ปี ${dt.beYear} คึกคัก! ดัน Soft Power ไทยแตะ ${cl.softPowerIndex}/100`, `เม็ดเงินสะพัดทั่ว กทม. เชียงใหม่ พัทยา ภูเก็ต หนุนผู้ประกอบการ SME และภาคบริการ`, null, 'minor', 'เทศกาลสงกรานต์และกระแสท่องเที่ยววัฒนธรรม');
      }
    }
    if (dt.month === 11 && cl.lastLoyKrathongYear < dt.year) {
      cl.lastLoyKrathongYear = dt.year;
      cl.softPowerIndex = TH26.round1(TH26.clamp(cl.softPowerIndex + 0.8, 25, 94));
    }
    // Gentle Soft Power decay/competition so it doesn't freeze permanently at 96
    cl.softPowerIndex = TH26.round1(TH26.clamp(cl.softPowerIndex - Math.max(0, cl.softPowerIndex - 58) * 0.032 + rng.float(-0.4, 0.4), 25, 94));

    // 6. Aging Workforce Crunch (structural demographic pressure — always net positive, partially softened by AI/Edu)
    const techMitigation = Math.min(0.11, Math.max(0, (eco.development.industry + eco.development.education - 110) * 0.0022));
    cl.agingWorkforceStrain = TH26.round1(TH26.clamp(cl.agingWorkforceStrain + 0.17 - techMitigation, 22, 90));

    // 7. Update 6 SOE efficiency & profits (R2-04: SOE_GRID structural deregulation; R2-10: SOE_AERO linked to 5 tourism hubs!)
    const gridMode = (world.policyRegimes && world.policyRegimes.gridAccessMode) || 'SINGLE_BUYER';
    const tourHubAvg = (
      TH26.finiteNum(cl.tourismHubs.BKK.idx, 100) +
      TH26.finiteNum(cl.tourismHubs.PKT.idx, 100) +
      TH26.finiteNum(cl.tourismHubs.CMI.idx, 100) +
      TH26.finiteNum(cl.tourismHubs.CBI.idx, 100) +
      TH26.finiteNum(cl.tourismHubs.SNI.idx, 100)
    ) / 5;
    let totalSoeProfitB = 0;
    for (let i = 0; i < cl.soes.length; i++) {
      const s = cl.soes[i];
      const ceo = world.npcById[s.ceoId];
      const ceoComp = ceo && ceo.mind ? TH26.Mind.deriveFacets(ceo).competence : 60;
      const effTarget = TH26.clamp(45 + ceoComp * 0.35 + (world.corruption.transparencyIndex - 50) * 0.25, 32, 92);
      s.efficiency = TH26.round1(s.efficiency * 0.92 + effTarget * 0.08);
      const macroFactor = (eco.gdpGrowthPct - 2.0) * 0.9 + (s.efficiency - 60) * 0.14;
      let soeSectorOffset = 0;
      if (s.id === 'SOE_GRID') {
        soeSectorOffset = gridMode === 'FULL_DEREGULATED' ? -8.5 : gridMode === 'TPA_PILOT' ? -3.5 : 0;
      } else if (s.id === 'SOE_AERO') {
        soeSectorOffset = (tourHubAvg - 100) * 0.30;
      } else if (s.id === 'SOE_OIL') {
        soeSectorOffset = (TH26.finiteNum(ext.oilPriceUsd, 76) - 76) * 0.42;
      } else if (s.id === 'SOE_BANK') {
        soeSectorOffset = (TH26.finiteNum(eco.policyRatePct, 1.75) - 1.75) * 4.2 - Math.max(0, 52 - TH26.finiteNum(eco.smeHealth, 55)) * 0.18;
      } else if (s.id === 'SOE_RAIL') {
        soeSectorOffset = (TH26.finiteNum(eco.development && eco.development.infra, 55) - 55) * 0.24;
      } else if (s.id === 'SOE_WATER') {
        const climDev = TH26.finiteNum(eco.development && eco.development.climate, 50);
        const drIdx = world.climate ? TH26.finiteNum(world.climate.droughtIndex, 0) : 0;
        soeSectorOffset = (climDev - 50) * 0.16 - drIdx * 0.12;
      }
      s.profitB = TH26.round1(TH26.clamp(s.profitB * 0.88 + (SOE_TEMPLATE[i].baseProfitB + macroFactor + soeSectorOffset) * 0.12 + rng.float(-1.5, 1.5), -35, 120));
      totalSoeProfitB += s.profitB;
    }
    TH26.addPublicDebtDelta(world, -((totalSoeProfitB - 45) * 0.0006));
  }

  function runFtElectricityDecision(world, rng) {
    const cl = world.clusters;
    const ext = world.external;
    const eco = world.economy;
    // ERC (กกพ.) computes fair Ft from global fuel cost + energy fund debt recovery
    const ercObj = world.regulatorsState && world.regulatorsState.regulators
      ? world.regulatorsState.regulators.find((r) => r.id === 'ERC')
      : null;
    const ercChief = ercObj ? world.npcById[ercObj.chiefId] : null;
    const debtSurcharge = Math.max(0, cl.energyFundDebtB - 90) * 0.0032;
    const structFt = (cl.structuralFtOffset || 0) + (TH26.Sovereign ? TH26.Sovereign.getEffects(world).ftOffset : 0);
    const fairFt = TH26.round2(TH26.clamp(3.88 + structFt + (ext.oilPriceUsd - 70) * 0.032 + debtSurcharge - (eco.development.climate - 55) * 0.005, 3.20, 5.80));
    if (fairFt <= cl.ftRateBaht + 0.15) {
      const prevFt = cl.ftRateBaht;
      cl.ftRateBaht = TH26.round2(cl.ftRateBaht * 0.55 + fairFt * 0.45);
      cl.energyFundDebtB = TH26.round1(Math.max(20, cl.energyFundDebtB - 6));
      // Symmetric Ft Relief when global oil drops noticeably
      if (prevFt - cl.ftRateBaht >= 0.12) {
        eco.inflationPct = TH26.round2(TH26.clamp(eco.inflationPct - 0.18, -1.0, 10.5));
        const smeG = world.society.groups.find((g) => g.id === 'sme');
        const midG = world.society.groups.find((g) => g.id === 'middle');
        if (smeG) smeG.approval = TH26.round1(TH26.clamp(smeG.approval + 3, 10, 95));
        if (midG) midG.approval = TH26.round1(TH26.clamp(midG.approval + 2.5, 10, 95));
        TH26.addChronicle(
          world, 'ECONOMY',
          `ลดค่าไฟ Ft ลงเหลือ ${cl.ftRateBaht.toFixed(2)} บาท/หน่วย! ช่วยลดต้นทุน SME และค่าครองชีพ`,
          `ราคาน้ำมันดิบโลกอ่อนตัว (${ext.oilPriceUsd} ดอลลาร์/บาร์เรล) เปิดช่องให้ กกพ. ปรับลดค่าไฟฟ้าผันแปร`,
          ercChief ? ercChief.id : null, 'minor', `ต้นทุนเชื้อเพลิงโลกลดลง ดันค่าไฟเหมาะสมลงมาที่ ${fairFt.toFixed(2)} บ.`
        );
      }
      return;
    }

    // Energy cost spike! ERC (กกพ.) + Energy Minister decide via Human Core: Pass Cost vs Subsidize!
    const enCab = world.parliament.cabinet.find((c) => c.ministryId === 'MOEN') || world.parliament.cabinet[0];
    const actor = (ercChief && ercChief.alive && ercChief.mind && rng.chance(0.45))
      ? ercChief
      : (enCab ? world.npcById[enCab.ministerId] : world.npcById[world.parliament.pmNpcId]);
    const dec = TH26.Mind.evaluateOptions(world, actor, 'FT_ELECTRICITY', [
      {
        id: 'SUBSIDIZE',
        label: `ตรึงค่าไฟ Ft ไว้ที่ ${cl.ftRateBaht.toFixed(2)} บ./หน่วย (แบกหนี้กองทุนพลังงานเพิ่ม)`,
        baseScore: 44 + Math.max(0, 55 - world.society.overallApproval) * 0.4,
        values: { prosperity: 0.9, glory: 0.8 },
        drives: { belonging: 1.0 },
        risk: 28
      },
      {
        id: 'RAISE_FT',
        label: `ปรับขึ้นค่าไฟ Ft เป็น ${fairFt.toFixed(2)} บ./หน่วย ตามต้นทุนพลังงานโลก`,
        baseScore: 34 + (cl.energyFundDebtB > 130 ? 16 : 0),
        values: { order: 1.2, legacy: 0.8 },
        risk: 42
      }
    ], rng);

    if (dec.chosen.id === 'SUBSIDIZE') {
      cl.energyFundDebtB = TH26.round1(TH26.clamp(cl.energyFundDebtB + rng.float(14, 28), 20, 260));
      TH26.addPublicDebtDelta(world, 0.35);
      TH26.addChronicle(
        world, 'ECONOMY',
        `มติตรึงค่าไฟ Ft ที่ ${cl.ftRateBaht.toFixed(2)} บาท/หน่วย — หนี้กองทุนพลังงานพุ่งแตะ ${cl.energyFundDebtB} พันล้าน!`,
        `${actor ? actor.name : 'รมว.พลังงาน'} เลือกอุ้มค่าครองชีพ (${dec.reasonTh}) ลดแรงกระแทก SME แต่สะสมภาระการคลังระยะยาว`,
        actor ? actor.id : null, 'major', `ราคาน้ำมันโลก $${ext.oilPriceUsd}/bbl ดันต้นทุนไฟฟ้าจริงไปที่ ${fairFt} บ.`
      );
    } else {
      cl.ftRateBaht = fairFt;
      cl.energyFundDebtB = TH26.round1(Math.max(20, cl.energyFundDebtB - 10));
      eco.inflationPct = TH26.round2(TH26.clamp(eco.inflationPct + 0.25, -1, 10));
      const smeG = world.society.groups.find((g) => g.id === 'sme');
      const midG = world.society.groups.find((g) => g.id === 'middle');
      if (smeG) smeG.approval = TH26.round1(TH26.clamp(smeG.approval - 5, 10, 95));
      if (midG) midG.approval = TH26.round1(TH26.clamp(midG.approval - 4, 10, 95));
      TH26.addChronicle(
        world, 'ECONOMY',
        `ปรับขึ้นค่าไฟ Ft เป็น ${fairFt.toFixed(2)} บาท/หน่วย! กระทบมนุษย์เงินเดือนและ SME`,
        `${actor ? actor.name : 'รมว.พลังงาน'} ปล่อยค่าไฟสะท้อนต้นทุนจริง (${dec.reasonTh}) ช่วยชะลอหนี้กองทุนพลังงานแต่กดดันความพอใจประชาชน`,
        actor ? actor.id : null, 'major', `ต้นทุนพลังงานโลกสูงและหนี้กองทุนพลังงานสะสม ${cl.energyFundDebtB} พันล้าน`
      );
    }
  }

  function avgProp(world, ids, prop) {
    let sum = 0, cnt = 0;
    for (let i = 0; i < ids.length; i++) {
      const pr = world.provinceById[ids[i]];
      if (pr) { sum += (pr[prop] || 0); cnt++; }
    }
    return cnt ? sum / cnt : 0;
  }

  TH26.SOE_TEMPLATE = SOE_TEMPLATE;
  TH26.CLUSTER_PROVINCES = CLUSTER_PROVINCES;
  TH26.getProvinceCluster = getProvinceCluster;
  TH26.initLivingClusters = initLivingClusters;
  TH26.stepLivingClustersMonthly = stepLivingClustersMonthly;
  TH26.runFtElectricityDecision = runFtElectricityDecision;
})(typeof window !== 'undefined' ? window : globalThis);
