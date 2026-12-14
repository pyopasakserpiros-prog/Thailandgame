// ============================================================================
// 15_megaprojects_spatial_engine.js — Milestone 5 (v0.8.0):
// Multi-Year Spatial Megaprojects Engine (12 Reconciled National Corridors)
// Dynamic SET Contractor Binding, EIA/Expropriation Human Core Clash,
// Structural FDI / Export / Ft / GDP Boosts & SVG Corridor Data
// ============================================================================
(function (root) {
  'use strict';

  const TH26 = (root.TH26 = root.TH26 || {});

  // 12 Reconciled National Megaprojects (MP_SPACEPORT reserved for Milestone 7 v1.0.0!)
  // Uses leadMinistryId + coMinistryIds[] and dynamic SET sectorId ('PROP' | 'ENERGY' | 'TECH')
  const MEGAPROJECT_CATALOG = [
    {
      id: 'MP_HSR_3AIRPORTS',
      name: 'รถไฟความเร็วสูงเชื่อม 3 สนามบิน (EEC)',
      shortName: 'ไฮสปีด 3 สนามบิน',
      category: 'RAIL',
      color: '#f59e0b',
      leadMinistryId: 'MOT',
      coMinistryIds: ['MOF'],
      contractorSector: 'PROP',
      costB: 224,
      durationMonths: 42,
      eiaRisk: 0.25,
      routeProvs: ['BKK', 'SPK', 'CBI', 'RYG'],
      effects: { fdiOffset: 4.5, exportOffset: 3.0, ftOffset: 0, gdpBoost: 0.14, floodCut: 0, droughtCut: 0 }
    },
    {
      id: 'MP_HSR_NONGKHAI',
      name: 'รถไฟความเร็วสูงไทย–ลาว–จีน (กทม.–หนองคาย)',
      shortName: 'ไฮสปีดอีสาน–หนองคาย',
      category: 'RAIL',
      color: '#f97316',
      leadMinistryId: 'MOT',
      coMinistryIds: ['MOC'],
      contractorSector: 'PROP',
      costB: 340,
      durationMonths: 54,
      eiaRisk: 0.30,
      routeProvs: ['BKK', 'AYA', 'SRI', 'NMA', 'KKN', 'UDN', 'NKI'],
      effects: { fdiOffset: 3.5, exportOffset: 5.5, ftOffset: 0, gdpBoost: 0.16, floodCut: 0, droughtCut: 0 }
    },
    {
      id: 'MP_HSR_NORTH',
      name: 'รถไฟความเร็วสูงสายเหนือ (กทม.–เชียงใหม่)',
      shortName: 'ไฮสปีดสายเหนือ',
      category: 'RAIL',
      color: '#eab308',
      leadMinistryId: 'MOT',
      coMinistryIds: ['MOTS'],
      contractorSector: 'PROP',
      costB: 380,
      durationMonths: 60,
      eiaRisk: 0.35,
      routeProvs: ['BKK', 'AYA', 'PLK', 'LPG', 'LPN', 'CMI'],
      effects: { fdiOffset: 3.0, exportOffset: 2.5, ftOffset: 0, gdpBoost: 0.15, floodCut: 0, droughtCut: 0 }
    },
    {
      id: 'MP_LANDBRIDGE_SOUTH',
      name: 'แลนด์บริดจ์ชุมพร–ระนอง เชื่อมอ่าวไทย–อันดามัน',
      shortName: 'แลนด์บริดจ์ใต้',
      category: 'PORT',
      color: '#ec4899',
      leadMinistryId: 'MOT',
      coMinistryIds: ['MNRE', 'MOC'],
      contractorSector: 'PROP',
      costB: 420,
      durationMonths: 60,
      eiaRisk: 0.62,
      routeProvs: ['CPN', 'RNG'],
      effects: { fdiOffset: 6.5, exportOffset: 7.0, ftOffset: 0, gdpBoost: 0.20, floodCut: 0, droughtCut: 0 }
    },
    {
      id: 'MP_LAEM_CHABANG_P3',
      name: 'ท่าเรือน้ำลึกแหลมฉบัง เฟส 3 & อู่ตะเภา',
      shortName: 'แหลมฉบัง เฟส 3',
      category: 'PORT',
      color: '#38bdf8',
      leadMinistryId: 'MOT',
      coMinistryIds: ['MOIND'],
      contractorSector: 'PROP',
      costB: 185,
      durationMonths: 36,
      eiaRisk: 0.28,
      routeProvs: ['CBI', 'RYG'],
      effects: { fdiOffset: 4.0, exportOffset: 5.0, ftOffset: 0, gdpBoost: 0.12, floodCut: 0, droughtCut: 0 }
    },
    {
      id: 'MP_CHAOPHRAYA_FLOODWALL',
      name: 'คลองระบายน้ำหลากและเขื่อนป้องกันน้ำท่วมเจ้าพระยา',
      shortName: 'เขื่อนเจ้าพระยา',
      category: 'WATER',
      color: '#2563eb',
      leadMinistryId: 'MOAC',
      coMinistryIds: ['MOI', 'MNRE'],
      contractorSector: 'PROP',
      costB: 160,
      durationMonths: 40,
      eiaRisk: 0.42,
      routeProvs: ['AYA', 'PTE', 'NBI', 'BKK', 'SPK'],
      effects: { fdiOffset: 2.0, exportOffset: 1.0, ftOffset: 0, gdpBoost: 0.10, floodCut: 18, droughtCut: 0 }
    },
    {
      id: 'MP_SMART_GRID_SOLAR',
      name: 'โครงข่ายไฟฟ้าอัจฉริยะและโซลาร์ฟาร์มภูมิภาค',
      shortName: 'สมาร์ทกริดโซลาร์',
      category: 'ENERGY',
      color: '#10b981',
      leadMinistryId: 'MOEN',
      coMinistryIds: ['MOIND'],
      contractorSector: 'ENERGY',
      costB: 145,
      durationMonths: 32,
      eiaRisk: 0.18,
      routeProvs: ['NMA', 'KKN', 'UBN', 'CMI'],
      effects: { fdiOffset: 3.0, exportOffset: 1.5, ftOffset: -0.22, gdpBoost: 0.10, floodCut: 0, droughtCut: 0 }
    },
    {
      id: 'MP_ANDAMAN_RAIL_HUB',
      name: 'รถไฟรางคู่และศูนย์กลางการบินอันดามัน',
      shortName: 'ฮับอันดามัน',
      category: 'RAIL',
      color: '#a855f7',
      leadMinistryId: 'MOT',
      coMinistryIds: ['MOTS'],
      contractorSector: 'PROP',
      costB: 195,
      durationMonths: 42,
      eiaRisk: 0.34,
      routeProvs: ['PKT', 'KBI', 'SNI', 'SKA'],
      effects: { fdiOffset: 3.8, exportOffset: 2.2, ftOffset: 0, gdpBoost: 0.12, floodCut: 0, droughtCut: 0 }
    },
    {
      id: 'MP_SEMICONDUCTOR_PARK',
      name: 'นิคมอุตสาหกรรมเซมิคอนดักเตอร์และศูนย์ข้อมูล AI',
      shortName: 'นิคมเซมิคอนดักเตอร์',
      category: 'TECH',
      color: '#06b6d4',
      leadMinistryId: 'MOIND',
      coMinistryIds: ['MDES'],
      contractorSector: 'TECH',
      costB: 175,
      durationMonths: 36,
      eiaRisk: 0.22,
      routeProvs: ['CBI', 'RYG', 'PTE'],
      effects: { fdiOffset: 6.0, exportOffset: 5.5, ftOffset: 0, gdpBoost: 0.16, floodCut: 0, droughtCut: 0 }
    },
    {
      id: 'MP_GREEN_HYDROGEN_EAST',
      name: 'โรงผลิตไฮโดรเจนสีเขียวและกักเก็บคาร์บอน (CCUS)',
      shortName: 'ไฮโดรเจนสีเขียว',
      category: 'ENERGY',
      color: '#22c55e',
      leadMinistryId: 'MOEN',
      coMinistryIds: ['MNRE'],
      contractorSector: 'ENERGY',
      costB: 155,
      durationMonths: 38,
      eiaRisk: 0.26,
      routeProvs: ['RYG', 'CBI', 'TRT'],
      effects: { fdiOffset: 3.5, exportOffset: 4.0, ftOffset: -0.16, gdpBoost: 0.10, floodCut: 0, droughtCut: 0 }
    },
    {
      id: 'MP_MEKONG_WATER_GRID',
      name: 'โครงข่ายผันน้ำโขง–เลย–ชี–มูล แก้ภัยแล้งอีสานถาวร',
      shortName: 'ผันน้ำอีสานถาวร',
      category: 'WATER',
      color: '#0ea5e9',
      leadMinistryId: 'MOAC',
      coMinistryIds: ['MNRE'],
      contractorSector: 'PROP',
      costB: 210,
      durationMonths: 48,
      eiaRisk: 0.45,
      routeProvs: ['NKI', 'UDN', 'KKN', 'UBN'],
      effects: { fdiOffset: 1.5, exportOffset: 2.5, ftOffset: 0, gdpBoost: 0.11, floodCut: 0, droughtCut: 20 }
    },
    {
      id: 'MP_NATIONAL_CLOUD_6G',
      name: 'โครงสร้างพื้นฐานคลาวด์แห่งชาติและไฟเบอร์ 6G',
      shortName: 'คลาวด์แห่งชาติ 6G',
      category: 'TECH',
      color: '#8b5cf6',
      leadMinistryId: 'MDES',
      coMinistryIds: ['MOF'],
      contractorSector: 'TECH',
      costB: 110,
      durationMonths: 28,
      eiaRisk: 0.10,
      routeProvs: ['BKK', 'CMI', 'KKN', 'SKA'],
      effects: { fdiOffset: 4.2, exportOffset: 2.0, ftOffset: 0, gdpBoost: 0.12, floodCut: 0, droughtCut: 0 }
    }
  ];

  const TEMPLATE_BY_ID = Object.create(null);
  for (let i = 0; i < MEGAPROJECT_CATALOG.length; i++) {
    TEMPLATE_BY_ID[MEGAPROJECT_CATALOG[i].id] = MEGAPROJECT_CATALOG[i];
  }

  function ensureMegaprojectsState(world) {
    if (!world) return null;
    if (!world.megaprojects || typeof world.megaprojects !== 'object') {
      world.megaprojects = {
        active: [],
        completed: [],
        cancelled: [],
        structuralGdpBoost: 0,
        floodMitigationPct: 0,
        droughtMitigationPct: 0,
        lastLaunchTick: -999
      };
    }
    const mp = world.megaprojects;
    if (!Array.isArray(mp.active)) mp.active = [];
    if (!Array.isArray(mp.completed)) mp.completed = [];
    if (!Array.isArray(mp.cancelled)) mp.cancelled = [];
    if (typeof mp.structuralGdpBoost !== 'number') mp.structuralGdpBoost = 0;
    if (typeof mp.floodMitigationPct !== 'number') mp.floodMitigationPct = 0;
    if (typeof mp.droughtMitigationPct !== 'number') mp.droughtMitigationPct = 0;
    return mp;
  }

  // Dynamic SET contractor binding by sectorId ('PROP' | 'ENERGY' | 'TECH') — NEVER hardcoded ticker!
  function pickDynamicContractor(world, sectorId, rng) {
    const corps = (world.economy && world.economy.corporations) || [];
    const matching = corps.filter((c) => c && c.sectorId === sectorId);
    const pool = matching.length ? matching : corps.filter((c) => c && (c.sectorId === 'PROP' || c.sectorId === 'ENERGY' || c.sectorId === 'TECH'));
    if (!pool.length) return { id: null, ticker: 'SET', name: 'กลุ่มผู้รับเหมาไทย' };
    const picked = rng ? rng.pick(pool) : pool[0];
    return { id: picked.id, ticker: picked.ticker, name: picked.name };
  }

  function getLeadMinister(world, leadMinistryId) {
    const cab = (world.parliament && world.parliament.cabinet) || [];
    const entry = cab.find((c) => c && c.ministryId === leadMinistryId);
    if (entry && entry.ministerId && world.npcById[entry.ministerId]) {
      return { npc: world.npcById[entry.ministerId], cabEntry: entry };
    }
    const pm = world.parliament && world.parliament.pmNpcId ? world.npcById[world.parliament.pmNpcId] : null;
    return { npc: pm, cabEntry: null };
  }

  function launchMegaproject(world, templateId, rng, initiatorId) {
    const mp = ensureMegaprojectsState(world);
    if (!mp) return null;
    const tpl = TEMPLATE_BY_ID[templateId];
    if (!tpl) return null;
    if (mp.active.some((p) => p.templateId === templateId) || mp.completed.some((p) => p.templateId === templateId)) {
      return null;
    }

    const contractor = pickDynamicContractor(world, tpl.contractorSector, rng);
    const { npc: minNpc } = getLeadMinister(world, tpl.leadMinistryId);
    const initiator = (initiatorId && world.npcById[initiatorId]) || minNpc || (world.parliament && world.npcById[world.parliament.pmNpcId]);

    const proj = {
      id: `PROJ_${world.tick}_${tpl.id}`,
      templateId: tpl.id,
      name: tpl.name,
      shortName: tpl.shortName,
      category: tpl.category,
      color: tpl.color,
      leadMinistryId: tpl.leadMinistryId,
      coMinistryIds: tpl.coMinistryIds.slice(),
      contractorId: contractor.id,
      contractorTicker: contractor.ticker,
      contractorName: contractor.name,
      initiatorId: initiator ? initiator.id : null,
      initiatorName: initiator ? initiator.name : 'คณะรัฐมนตรี',
      phase: 'BIDDING', // BIDDING -> EXPROPRIATION_EIA -> CONSTRUCTION -> COMPLETED
      phaseLabelTh: 'เปิดประมูลและคัดเลือกผู้รับเหมา',
      progressPct: 0,
      monthsElapsed: 0,
      durationMonths: tpl.durationMonths,
      budgetB: tpl.costB,
      spentB: 0,
      overrunPct: 0,
      eiaResolved: false,
      delayMonths: 0,
      routeProvs: tpl.routeProvs.slice(),
      startedDateTh: TH26.tickToDateObj(world.tick).th,
      completedDateTh: null
    };

    mp.active.push(proj);
    mp.lastLaunchTick = world.tick;

    // R2-05 / R4-11: Real SET contractor transmission (corp.price + fairPrice + govContractBoost — zero phantom corp.stockPrice!)
    if (contractor.id && world.economy && Array.isArray(world.economy.corporations)) {
      const corp = world.economy.corporations.find((c) => c.id === contractor.id);
      if (corp) {
        const fairMin = TH26.LIMITS ? TH26.LIMITS.FAIR_PRICE_MIN : 10;
        const fairMax = TH26.LIMITS ? TH26.LIMITS.FAIR_PRICE_MAX : 550;
        corp.prevPrice = corp.price;
        corp.price = TH26.round2(TH26.clamp((corp.price || corp.openPrice || 50) * 1.025, 3.0, 900));
        corp.changePct = TH26.round2(((corp.price - corp.prevPrice) / Math.max(0.01, corp.prevPrice)) * 100);
        corp.marketCapB = TH26.round1((corp.price * (corp.sharesM || 1000)) / 1000);
        corp.govContractBoost = TH26.round4(TH26.clamp(TH26.finiteNum(corp.govContractBoost, 0) + 0.025, -0.15, 0.15));
        corp.fairPrice = TH26.round2(TH26.clamp((corp.fairPrice || corp.price || corp.openPrice || 50) * 1.025, fairMin, fairMax));
      }
    }

    TH26.addChronicle(
      world, 'ECONOMY',
      `เคาะเมกะโปรเจกต์ชาติ! "${tpl.shortName}" วงเงิน ${tpl.costB} พันล้าน (ผู้รับเหมา ${contractor.ticker})`,
      `${proj.initiatorName} อนุมัติโครงการ ${tpl.name} ครอบคลุม ${tpl.routeProvs.length} จังหวัด โดย ${contractor.name} (${contractor.ticker}) คว้าสัญญาหลัก`,
      proj.initiatorId, 'headline',
      `ระยะเวลาก่อสร้างประมาณ ${Math.round(tpl.durationMonths / 12)} ปี`
    );

    if (rng && TH26.checkProjectKickback) {
      TH26.checkProjectKickback(world, {
        title: tpl.name,
        ministry: tpl.leadMinistryId,
        costB: Math.round(tpl.costB * 0.25),
        effects: { corruptionSurface: 0.55 }
      }, rng);
    }

    if (world.bus) {
      world.bus.emit('MEGAPROJECT_LAUNCHED', world, proj, rng);
    }
    return proj;
  }

  function completeMegaproject(world, proj, tpl, rng) {
    const mp = ensureMegaprojectsState(world);
    proj.phase = 'COMPLETED';
    proj.phaseLabelTh = 'เปิดใช้งานจริงแล้ว';
    proj.progressPct = 100;
    proj.completedDateTh = TH26.tickToDateObj(world.tick).th;

    mp.active = mp.active.filter((p) => p.id !== proj.id);
    mp.completed.unshift(proj);
    if (mp.completed.length > 20) mp.completed.length = 20;

    // Permanent structural macro & spatial upgrades (anti-zero-sum: national GDP boost + corridor GPP uplift!)
    const ef = tpl.effects || {};
    if (world.external) {
      world.external.structuralFdiOffset = TH26.round2(TH26.clamp((world.external.structuralFdiOffset || 0) + (ef.fdiOffset || 0), -15, 45));
      world.external.structuralExportOffset = TH26.round2(TH26.clamp((world.external.structuralExportOffset || 0) + (ef.exportOffset || 0), -15, 45));
    }
    if (world.clusters && ef.ftOffset) {
      world.clusters.structuralFtOffset = TH26.round2(TH26.clamp((world.clusters.structuralFtOffset || 0) + ef.ftOffset, -1.2, 1.2));
    }
    mp.structuralGdpBoost = TH26.round2(TH26.clamp((mp.structuralGdpBoost || 0) + (ef.gdpBoost || 0), 0, 1.15));
    mp.floodMitigationPct = TH26.round1(TH26.clamp((mp.floodMitigationPct || 0) + (ef.floodCut || 0), 0, 45));
    mp.droughtMitigationPct = TH26.round1(TH26.clamp((mp.droughtMitigationPct || 0) + (ef.droughtCut || 0), 0, 45));

    // Boost corridor provinces' approval, infra & relative GPP share (re-normalized cleanly)
    let sumShare = 0;
    for (let i = 0; i < world.provinces.length; i++) {
      const pr = world.provinces[i];
      if (proj.routeProvs.includes(pr.id)) {
        pr.approval = TH26.round1(TH26.clamp((pr.approval || 50) + 4.5, 8, 96));
        if (typeof pr.baseGppShare === 'number') pr.baseGppShare *= 1.035;
      }
      if (typeof pr.baseGppShare === 'number') sumShare += pr.baseGppShare;
    }
    if (sumShare > 0) {
      for (let i = 0; i < world.provinces.length; i++) {
        if (typeof world.provinces[i].baseGppShare === 'number') {
          world.provinces[i].baseGppShare = world.provinces[i].baseGppShare / sumShare;
        }
      }
    }

    if (world.economy && world.economy.development) {
      world.economy.development.infra = TH26.round1(TH26.clamp((world.economy.development.infra || 55) + 3.2, 10, 98));
    }

    TH26.addChronicle(
      world, 'ECONOMY',
      `เปิดใช้งานเมกะโปรเจกต์ชาติ! "${tpl.shortName}" เสร็จสมบูรณ์ยกระดับเศรษฐกิจไทย`,
      `โครงการ ${tpl.name} เปิดให้บริการอย่างเป็นทางการ ช่วยดันศักยภาพ GDP ถาวร +${ef.gdpBoost || 0}%${ef.fdiOffset ? `, FDI +${ef.fdiOffset}` : ''}${ef.ftOffset ? `, ลดค่าไฟ Ft ${ef.ftOffset} บ.` : ''}`,
      proj.initiatorId, 'headline',
      `งบที่ใช้จริง ${TH26.round1(proj.spentB)} พันล้านบาท (บานปลาย ${proj.overrunPct}%)`
    );

    if (world.bus) {
      world.bus.emit('MEGAPROJECT_COMPLETED', world, proj, rng);
    }
  }

  // R2-07: Basin-scoped climate mitigation helper invoked BEFORE climate/crop calculation in 08_external_world_climate.js!
  function getClimateMitigation(world, pr) {
    const mp = world && world.megaprojects;
    if (!mp || !pr) return { floodCutPct: 0, droughtCutPct: 0 };
    const done = Array.isArray(mp.completed) ? mp.completed : [];
    let fl = 0;
    let dr = 0;
    let hasWaterDone = false;
    for (let i = 0; i < done.length; i++) {
      const p = done[i];
      if (!p) continue;
      const tpl = TEMPLATE_BY_ID[p.templateId];
      const ef = tpl && tpl.effects;
      if (!ef) continue;
      const routes = Array.isArray(p.routeProvs) ? p.routeProvs : (tpl.routeProvs || []);
      if (ef.floodCut) {
        hasWaterDone = true;
        if (tpl.id === 'MP_CHAOPHRAYA_FLOODWALL') {
          if (pr.basin === 'CHAOPHRAYA' || routes.includes(pr.id)) fl += ef.floodCut;
          else if (pr.basin === 'THACHIN' || pr.basin === 'PASAK') fl += ef.floodCut * 0.5;
        } else if (routes.includes(pr.id)) {
          fl += ef.floodCut;
        }
      }
      if (ef.droughtCut) {
        hasWaterDone = true;
        if (tpl.id === 'MP_MEKONG_WATER_GRID') {
          if (pr.region === 'NORTHEAST' || routes.includes(pr.id)) dr += ef.droughtCut;
        } else if (routes.includes(pr.id)) {
          dr += ef.droughtCut;
        }
      }
    }
    if (!hasWaterDone) {
      if ((mp.floodMitigationPct || 0) > 0 && (pr.basin === 'CHAOPHRAYA' || pr.basin === 'THACHIN' || pr.basin === 'PASAK')) {
        fl += mp.floodMitigationPct * (pr.basin === 'CHAOPHRAYA' ? 1 : 0.5);
      }
      if ((mp.droughtMitigationPct || 0) > 0 && pr.region === 'NORTHEAST') {
        dr += mp.droughtMitigationPct;
      }
    }
    return {
      floodCutPct: TH26.round1(TH26.clamp(fl, 0, 45)),
      droughtCutPct: TH26.round1(TH26.clamp(dr, 0, 45))
    };
  }

  function stepMegaprojectsMonthly(world, rng) {
    const mp = ensureMegaprojectsState(world);
    if (!mp) return;

    // 1. Progress all active megaprojects (water mitigation now runs pre-calculation in 08_external_world_climate.js!)
    const debtCeil = (world.constitution && typeof world.constitution.constitutionalDebtCeilingPct === 'number')
      ? world.constitution.constitutionalDebtCeilingPct : 70;
    for (let i = mp.active.length - 1; i >= 0; i--) {
      const proj = mp.active[i];
      const tpl = TEMPLATE_BY_ID[proj.templateId];
      if (!tpl) continue;

      if (proj.delayMonths > 0) {
        proj.delayMonths--;
        continue;
      }

      // Cancel stalled extreme-overrun projects under severe fiscal distress (R2-18)
      if ((proj.overrunPct || 0) >= 22 && world.economy && world.economy.publicDebtPct >= debtCeil + 10) {
        mp.active.splice(i, 1);
        proj.cancelled = true;
        TH26.addChronicle(
          world, 'ECONOMY',
          `ชะลอ/ยกเลิกเมกะโปรเจกต์ "${tpl.shortName}"! งบบานปลาย +${proj.overrunPct}% ท่ามกลางวิกฤตหนี้ ${world.economy.publicDebtPct}%`,
          `กระทรวงเจ้าภาพระงับการเบิกจ่ายโครงการหลังต้นทุนบานปลายเกินกรอบวินัยการคลัง`,
          proj.initiatorId, 'headline', `งบบานปลาย +${proj.overrunPct}% และหนี้สาธารณะเกินเพดาน`
        );
        continue;
      }

      proj.monthsElapsed++;
      const remMonths = Math.max(1, proj.durationMonths - proj.monthsElapsed + 1);
      const monthlyBudget = Math.max(0.5, (proj.budgetB - proj.spentB) / remMonths);
      proj.spentB = TH26.round1(proj.spentB + monthlyBudget);

      // Gentle bounded fiscal impact via unified debt accumulator (R2-01)
      if (world.economy) {
        const gdpB = Math.max(12000, (world.economy.gdpTrillionThb || 18.5) * 1000);
        const debtBump = (monthlyBudget * 0.18 / gdpB) * 100;
        TH26.addPublicDebtDelta(world, debtBump);
      }

      // Phase transitions
      if (proj.phase === 'BIDDING' && proj.monthsElapsed >= 3) {
        proj.phase = 'EXPROPRIATION_EIA';
        proj.phaseLabelTh = 'เวนคืนที่ดินและประเมินผลกระทบสิ่งแวดล้อม (EIA)';
      } else if (proj.phase === 'EXPROPRIATION_EIA') {
        if (!proj.eiaResolved && proj.monthsElapsed >= 6) {
          proj.eiaResolved = true;
          if (rng.chance(tpl.eiaRisk)) {
            const { npc: minNpc } = getLeadMinister(world, proj.leadMinistryId);
            const dec = TH26.Mind.evaluateOptions(world, minNpc, 'MEGAPROJECT_EIA', [
              { id: 'COMPENSATE', label: 'เพิ่มค่าชดเชยเวนคืนและปรับแบบตามข้อเสนอ EIA (+10% งบ)', baseScore: 50, values: { justice: 0.9, order: 0.8 }, risk: 12 },
              { id: 'PUSH_THROUGH', label: 'เดินหน้าก่อสร้างต่อทันทีเพื่อคุมงบและกรอบเวลา', baseScore: 42, values: { prosperity: 0.85 }, drives: { power: 0.9 }, risk: 38 }
            ], rng);
            if (dec.chosen.id === 'COMPENSATE') {
              proj.overrunPct = TH26.round1(proj.overrunPct + 10);
              proj.budgetB = TH26.round1(proj.budgetB * 1.10);
              proj.delayMonths += 2;
              TH26.addChronicle(
                world, 'ECONOMY',
                `ศึกเวนคืน & EIA "${tpl.shortName}": รัฐบาลยอมเพิ่มค่าชดเชย (+10% งบ) ยุติข้อพิพาท`,
                `${minNpc ? minNpc.name : 'กระทรวงเจ้าภาพ'} เลือกเยียวยาชุมชนตามเกณฑ์ EIA (${dec.reasonTh}) ขยายเวลาโครงการเล็กน้อย`,
                minNpc ? minNpc.id : null, 'minor', 'ผ่านด่าน EIA โดยสงบ'
              );
            } else {
              world.society.unrest = TH26.round1(TH26.clamp(TH26.finiteNum(world.society.unrest, 18) + 3.5, 0, 100));
              // R2-06: Local EIA backlash hits corridor provinces directly
              for (let ri = 0; ri < (proj.routeProvs || []).length; ri++) {
                const rPr = world.provinceById && world.provinceById[proj.routeProvs[ri]];
                if (rPr) {
                  rPr.approval = TH26.round1(TH26.clamp((rPr.approval || 50) - 4.0, 10, 95));
                  rPr.unrest = TH26.round1(TH26.clamp((rPr.unrest || 18) + 6.5, 2, 95));
                }
              }
              proj.delayMonths += 3;
              if (world.pillars && world.pillars.judiciary) {
                world.pillars.judiciary.adminCasesPending = Math.min(12, (world.pillars.judiciary.adminCasesPending || 0) + 1);
              }
              TH26.addChronicle(
                world, 'PROTEST',
                `ม็อบต้านเวนคืน & EIA "${tpl.shortName}"! ชุมชนยื่นศาลปกครองชะลอโครงการ`,
                `การเดินหน้าโครงการโดยไม่เพิ่มค่าชดเชย (${dec.reasonTh}) จุดชนวนแรงต้านในพื้นที่ ${proj.routeProvs.length} จังหวัด`,
                minNpc ? minNpc.id : null, 'major', 'ข้อพิพาท EIA / เวนคืนที่ดิน'
              );
            }
          }
        }
        if (proj.monthsElapsed >= 9) {
          proj.phase = 'CONSTRUCTION';
          proj.phaseLabelTh = 'กำลังก่อสร้างตามแนวเส้นทาง';
        }
      } else if (proj.phase === 'CONSTRUCTION') {
        // Scandal / Cost overrun check if lead ministry has high scandalHeat
        const { cabEntry } = getLeadMinister(world, proj.leadMinistryId);
        if (cabEntry && (cabEntry.scandalHeat || 0) > 38 && rng.chance(0.08)) {
          proj.overrunPct = TH26.round1(proj.overrunPct + 6);
          proj.budgetB = TH26.round1(proj.budgetB * 1.06);
          proj.delayMonths += 2;
        }
      }

      proj.progressPct = TH26.round1(TH26.clamp((proj.monthsElapsed / Math.max(1, proj.durationMonths)) * 100, 0, 99.5));
      if (proj.monthsElapsed >= proj.durationMonths) {
        completeMegaproject(world, proj, tpl, rng);
      }
    }

    // 3. Autonomous Government Launch Check (max 3 concurrent projects, constitutional fiscal guard)
    if (world.election && world.election.active) return;
    if (mp.active.length >= 3) return;
    if (world.economy && world.economy.publicDebtPct >= debtCeil + 8) return;
    if ((world.tick - (mp.lastLaunchTick || -999)) < 180) return;

    const doneOrActive = new Set([
      ...mp.active.map((p) => p.templateId),
      ...mp.completed.map((p) => p.templateId)
    ]);
    const avail = MEGAPROJECT_CATALOG.filter((t) => !doneOrActive.has(t.id));
    if (!avail.length || !rng.chance(0.24)) return;

    const pm = world.parliament && world.parliament.pmNpcId ? world.npcById[world.parliament.pmNpcId] : null;
    const cand = rng.pick(avail);
    const dec = TH26.Mind.evaluateOptions(world, pm, 'PROPOSE_MEGAPROJECT', [
      { id: 'APPROVE', label: `อนุมัติเมกะโปรเจกต์ "${cand.shortName}" (${cand.costB} พันล้าน)`, baseScore: 56, values: { prosperity: 0.95, glory: 0.8 }, drives: { power: 0.7, legacy: 0.9 }, risk: 18 },
      { id: 'DEFER', label: 'ชะลอการลงทุนขนาดใหญ่ รักษาวินัยการคลังก่อน', baseScore: 42 + Math.max(0, (world.economy.publicDebtPct - (debtCeil - 4)) * 1.6), values: { order: 0.9 }, drives: { security: 0.8 }, risk: 10 }
    ], rng);

    if (dec.chosen.id === 'APPROVE') {
      launchMegaproject(world, cand.id, rng, pm ? pm.id : null);
    }
  }

  TH26.Megaprojects = {
    CATALOG: MEGAPROJECT_CATALOG,
    TEMPLATE_BY_ID,
    ensureState: ensureMegaprojectsState,
    getClimateMitigation,
    launch: launchMegaproject,
    stepMonthly: stepMegaprojectsMonthly
  };
})(typeof window !== 'undefined' ? window : globalThis);
