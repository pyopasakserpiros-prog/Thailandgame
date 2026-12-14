// ============================================================================
// 19_defense_procurement_conflict.js — Milestone 7 (v1.0.0):
// Defense Procurement (12 Systems, 6 Blocs + nonAlignedVendors.RUS),
// Frontier Flashpoints (incl. TAK in FRONTIER_NORTH_WEST),
// Brass Integration & 14-Day Emergency Decree
// ============================================================================
(function (root) {
  'use strict';

  const TH26 = (root.TH26 = root.TH26 || {});

  // 12 Reconciled Arms Systems (ARM_SATELLITE_RECON moved to 20_space_satellite_cyber.js) — R3-12: maxQty=2 & 730d per-model cooldown
  const ARM_COOLDOWN_DAYS = 730;
  const ARMS_CATALOG = [
    { id: 'ARM_GRIPEN_E', name: 'เครื่องบินขับไล่ Gripen E/F (สวีเดน)', branch: 'AIR', vendorBloc: 'EU', costB: 19.5, readinessBoost: 6.5, maxQty: 2 },
    { id: 'ARM_F16_BLOCK70', name: 'เครื่องบินขับไล่ F-16 Block 70', branch: 'AIR', vendorBloc: 'USA', costB: 22.0, readinessBoost: 7.0, maxQty: 2 },
    { id: 'ARM_FA50_FIGHTER', name: 'เครื่องบินโจมตีเบา FA-50', branch: 'AIR', vendorBloc: 'JPN_KOR', costB: 11.5, readinessBoost: 4.2, maxQty: 2 },
    { id: 'ARM_FRIGATE_DW3000', name: 'เรือฟริเกตสมรรถนะสูง DW-3000F', branch: 'NAVY', vendorBloc: 'JPN_KOR', costB: 15.0, readinessBoost: 5.5, maxQty: 2 },
    { id: 'ARM_SUBMARINE_S26T', name: 'เรือดำน้ำ S26T (เครื่องยนต์ดีเซล-ไฟฟ้า)', branch: 'NAVY', vendorBloc: 'CHN', costB: 13.5, readinessBoost: 5.0, maxQty: 2 },
    { id: 'ARM_COASTAL_MISSILE', name: 'ระบบขีปนาวุธป้องกันฝั่งอาเซียน-ร่วมผลิต', branch: 'NAVY', vendorBloc: 'ASEAN', costB: 6.8, readinessBoost: 3.4, maxQty: 2 },
    { id: 'ARM_T84_OPLOT', name: 'รถถังหลัก Oplot / ยานเกราะสายนอกขั้ว', branch: 'ARMY', vendorBloc: 'RUS', costB: 7.5, readinessBoost: 4.0, maxQty: 2 },
    { id: 'ARM_VT4_TANK', name: 'รถถังหลัก VT-4', branch: 'ARMY', vendorBloc: 'CHN', costB: 6.2, readinessBoost: 3.6, maxQty: 2 },
    { id: 'ARM_BLACK_HAWK', name: 'เฮลิคอปเตอร์ลำเลียงทางยุทธวิธี', branch: 'ARMY', vendorBloc: 'USA', costB: 5.8, readinessBoost: 3.2, maxQty: 2 },
    { id: 'ARM_AIR_DEFENSE_SHIELD', name: 'ระบบป้องกันภัยทางอากาศพิสัยกลาง', branch: 'AIR', vendorBloc: 'EU', costB: 9.2, readinessBoost: 4.8, maxQty: 2 },
    { id: 'ARM_UAV_MARITIME', name: 'อากาศยานไร้คนขับลาดตระเวนทางทะเล', branch: 'NAVY', vendorBloc: 'USA', costB: 4.5, readinessBoost: 3.0, maxQty: 2 },
    { id: 'ARM_EW_POD', name: 'ระบบสงครามอิเล็กทรอนิกส์และเรดาร์ชายแดน', branch: 'ARMY', vendorBloc: 'EU', costB: 4.2, readinessBoost: 3.1, maxQty: 2 }
  ];

  // Reconciled Frontier Zones by exact province ID (explicitly includes TAK even though region === 'NORTH')
  const FRONTIER_ZONES = [
    { id: 'FRONTIER_NORTH_WEST', name: 'แนวชายแดนตะวันตก-เหนือ (เมียนมา)', provIds: ['CMI', 'CRI', 'MSN', 'TAK', 'KRI'], baseTension: 44 },
    { id: 'BORDER_EAST', name: 'แนวชายแดนบูรพา (กัมพูชา-ลาว)', provIds: ['SKW', 'TRT', 'SSK', 'UBN', 'NKI'], baseTension: 34 },
    { id: 'DEEP_SOUTH_MARITIME', name: 'ชายแดนใต้และน่านน้ำอันดามัน-อ่าวไทย', provIds: ['PTN', 'YLA', 'NWT', 'SKA', 'RNG'], baseTension: 52 }
  ];

  function ensureDefenseState(world) {
    if (!world) return null;
    if (!world.defense || typeof world.defense !== 'object') {
      world.defense = {
        readiness: 62,
        budgetSharePct: 1.25,
        nonAlignedVendors: { RUS: 62 },
        arsenal: ['ARM_VT4_TANK', 'ARM_FRIGATE_DW3000'],
        armCounts: { ARM_VT4_TANK: 1, ARM_FRIGATE_DW3000: 1 },
        armLastTick: {},
        procurementLog: [],
        frontiers: FRONTIER_ZONES.map((z) => ({ id: z.id, name: z.name, provIds: z.provIds.slice(), tension: z.baseTension })),
        emergencyDecreeDaysLeft: 0,
        lastEmergencyDecreeTick: -999,
        lastProcureTick: -999,
        lastSkirmishTick: -999
      };
    }
    const df = world.defense;
    if (typeof df.readiness !== 'number' || !Number.isFinite(df.readiness)) df.readiness = 62;
    if (!df.nonAlignedVendors || typeof df.nonAlignedVendors !== 'object') df.nonAlignedVendors = { RUS: 62 };
    if (typeof df.nonAlignedVendors.RUS !== 'number' || !Number.isFinite(df.nonAlignedVendors.RUS)) df.nonAlignedVendors.RUS = 62;
    if (!Array.isArray(df.arsenal)) df.arsenal = [];
    else if (df.arsenal.some((x) => typeof x !== 'string')) df.arsenal = df.arsenal.filter((x) => typeof x === 'string');
    if (!df.armCounts || typeof df.armCounts !== 'object' || Array.isArray(df.armCounts)) {
      df.armCounts = {};
      for (let i = 0; i < df.arsenal.length; i++) {
        const aid = df.arsenal[i];
        if (typeof aid === 'string' && aid) df.armCounts[aid] = Math.max(1, df.armCounts[aid] || 0);
      }
    } else {
      const cKeys = Object.keys(df.armCounts);
      for (let i = 0; i < cKeys.length; i++) {
        const k = cKeys[i];
        const v = df.armCounts[k];
        df.armCounts[k] = (typeof v === 'number' && Number.isFinite(v) && v >= 0) ? Math.min(20, Math.round(v)) : 0;
      }
      for (let i = 0; i < df.arsenal.length; i++) {
        const aid = df.arsenal[i];
        if (typeof aid === 'string' && aid && !df.armCounts[aid]) df.armCounts[aid] = 1;
      }
    }
    if (!df.armLastTick || typeof df.armLastTick !== 'object' || Array.isArray(df.armLastTick)) {
      df.armLastTick = {};
    } else {
      const tKeys = Object.keys(df.armLastTick);
      for (let i = 0; i < tKeys.length; i++) {
        const k = tKeys[i];
        const v = df.armLastTick[k];
        if (typeof v !== 'number' || !Number.isFinite(v)) df.armLastTick[k] = -999;
      }
    }
    if (!Array.isArray(df.procurementLog)) df.procurementLog = [];
    else if (df.procurementLog.some((x) => !x || typeof x !== 'object')) df.procurementLog = df.procurementLog.filter((x) => x && typeof x === 'object');
    if (!Array.isArray(df.frontiers) || df.frontiers.length !== 3) {
      df.frontiers = FRONTIER_ZONES.map((z) => ({ id: z.id, name: z.name, provIds: z.provIds.slice(), tension: z.baseTension }));
    } else {
      for (let i = 0; i < 3; i++) {
        const z = FRONTIER_ZONES[i];
        const fr = df.frontiers[i];
        if (!fr || typeof fr !== 'object') {
          df.frontiers[i] = { id: z.id, name: z.name, provIds: z.provIds.slice(), tension: z.baseTension };
        } else {
          if (typeof fr.id !== 'string' || !fr.id) fr.id = z.id;
          if (typeof fr.name !== 'string' || !fr.name) fr.name = z.name;
          if (!Array.isArray(fr.provIds)) fr.provIds = z.provIds.slice();
          if (typeof fr.tension !== 'number' || !Number.isFinite(fr.tension)) fr.tension = z.baseTension;
        }
      }
    }
    if (typeof df.emergencyDecreeDaysLeft !== 'number' || !Number.isFinite(df.emergencyDecreeDaysLeft)) df.emergencyDecreeDaysLeft = 0;
    if (typeof df.lastEmergencyDecreeTick !== 'number' || !Number.isFinite(df.lastEmergencyDecreeTick)) df.lastEmergencyDecreeTick = -999;
    if (typeof df.lastProcureTick !== 'number' || !Number.isFinite(df.lastProcureTick)) df.lastProcureTick = -999;
    if (typeof df.lastSkirmishTick !== 'number' || !Number.isFinite(df.lastSkirmishTick)) df.lastSkirmishTick = -999;
    return df;
  }

  function getVendorRelation(world, vendorBloc) {
    const df = ensureDefenseState(world);
    if (vendorBloc === 'RUS') return df.nonAlignedVendors.RUS;
    return TH26.getBlocRelation ? TH26.getBlocRelation(world, vendorBloc, 65) : 65;
  }

  function getBranchCommander(world, branch) {
    const br = world.pillars && world.pillars.brass;
    if (branch === 'ARMY' && world.security && world.security.armyChiefId && world.npcById[world.security.armyChiefId]) {
      return world.npcById[world.security.armyChiefId];
    }
    if (!br) return null;
    if (branch === 'NAVY') return world.npcById[br.navyId] || null;
    if (branch === 'AIR') return world.npcById[br.airId] || null;
    return world.npcById[br.cdfId] || null;
  }

  // R3-12: Per-model procurement quota (maxQty=2) & cooldown (730d) guard
  function canProcureSystem(world, armId) {
    const df = ensureDefenseState(world);
    const arm = ARMS_CATALOG.find((a) => a.id === armId);
    if (!df || !arm) return { ok: false, reason: 'INVALID', owned: 0, maxQty: 0, cooldownDaysLeft: 0 };
    const owned = df.armCounts[arm.id] || 0;
    const maxQty = arm.maxQty || 2;
    if (owned >= maxQty) return { ok: false, reason: 'MAX_QUOTA', owned, maxQty, cooldownDaysLeft: 0 };
    const lastTick = typeof df.armLastTick[arm.id] === 'number' ? df.armLastTick[arm.id] : -9999;
    const elapsed = (world.tick || 0) - lastTick;
    if (elapsed < ARM_COOLDOWN_DAYS) {
      return { ok: false, reason: 'COOLDOWN', owned, maxQty, cooldownDaysLeft: Math.max(1, ARM_COOLDOWN_DAYS - elapsed) };
    }
    return { ok: true, reason: 'OK', owned, maxQty, cooldownDaysLeft: 0 };
  }

  function procureSystem(world, armId, rng, actorId) {
    const df = ensureDefenseState(world);
    const arm = ARMS_CATALOG.find((a) => a.id === armId);
    if (!arm) return null;
    const check = canProcureSystem(world, arm.id);
    if (!check.ok) return null;
    const ownedBefore = check.owned;

    const cmd = (actorId && world.npcById[actorId]) || getBranchCommander(world, arm.branch);
    const modCab = world.parliament && Array.isArray(world.parliament.cabinet)
      ? world.parliament.cabinet.find((c) => c.ministryId === 'MOD')
      : null;
    const modNpc = modCab ? world.npcById[modCab.ministerId] : null;
    const decider = modNpc || cmd;

    if (!df.arsenal.includes(arm.id)) df.arsenal.push(arm.id);
    df.armCounts[arm.id] = ownedBefore + 1;
    df.armLastTick[arm.id] = world.tick;
    const effBoost = ownedBefore > 0 ? TH26.round1(arm.readinessBoost * 0.65) : arm.readinessBoost;
    df.readiness = TH26.round1(TH26.clamp(df.readiness + effBoost, 25, 98));
    df.lastProcureTick = world.tick;

    // Symmetrical diplomatic ripple (Lot-2 diminishing returns)
    if (arm.vendorBloc === 'RUS') {
      df.nonAlignedVendors.RUS = TH26.round1(TH26.clamp(df.nonAlignedVendors.RUS + (ownedBefore > 0 ? 2.7 : 4.5), 15, 95));
    } else if (world.external && Array.isArray(world.external.blocs)) {
      const b = world.external.blocs.find((x) => x.id === arm.vendorBloc);
      if (b) b.relation = TH26.round1(TH26.clamp(b.relation + (ownedBefore > 0 ? 2.0 : 3.2), 10, 96));
    }

    // Gentle fiscal bump via unified debt accumulator (R2-01)
    if (world.economy) {
      const gdpB = Math.max(12000, (world.economy.gdpTrillionThb || 18.5) * 1000);
      TH26.addPublicDebtDelta(world, (arm.costB * 0.25 / gdpB) * 100);
    }

    // R3-06 + R4-12: Watchdog commission check + real auditTrail creation for flagged arms procurement
    const vendorLabel = (TH26.BLOC_LABELS_TH && TH26.BLOC_LABELS_TH[arm.vendorBloc]) || arm.vendorBloc;
    const effInt = decider && TH26.Mind ? TH26.Mind.deriveFacets(decider).effectiveIntegrity : 65;
    const flagChance = effInt < 45 ? 0.50 : effInt < 58 ? 0.24 : effInt < 68 ? 0.08 : 0;
    const flagged = !!(rng && flagChance > 0 && rng.chance(flagChance));
    if (flagged && world.corruption) {
      world.corruption.transparencyIndex = TH26.round1(TH26.clamp(world.corruption.transparencyIndex - 1.5, 15, 88));
      if (decider && TH26.pushAuditTrailCapped) {
        const skimM = Math.max(40, Math.round(arm.costB * 1000 * rng.float(0.015, 0.045)));
        const isModMin = !!(modNpc && decider.id === modNpc.id);
        TH26.pushAuditTrailCapped(world, {
          id: 'TRL_ARM_' + world.tick + '_' + rng.int(10, 99),
          tick: world.tick,
          dateTh: TH26.tickToDateObj(world.tick).th,
          scope: isModMin ? 'MINISTRY' : 'SECURITY',
          ministryId: 'MOD',
          ministryShort: isModMin ? 'กลาโหม' : 'จัดซื้ออาวุธ (กห.)',
          ministerId: decider.id,
          ministerName: decider.name,
          partyId: decider.partyId || null,
          corpId: null,
          corpTicker: null,
          projectTitle: `สัญญาจัดหา${arm.name} (${vendorLabel})`,
          amountM: skimM,
          evidenceStrength: Math.round(TH26.clamp(52 + (65 - effInt) * 0.45 + rng.int(0, 20), 42, 92)),
          exposed: false
        });
      }
    }

    df.procurementLog.unshift({
      dateTh: TH26.tickToDateObj(world.tick).th,
      armId: arm.id,
      name: arm.name,
      branch: arm.branch,
      vendorBloc: arm.vendorBloc,
      costB: arm.costB,
      buyerName: decider ? decider.name : 'กห.',
      flagged
    });
    if (df.procurementLog.length > 20) df.procurementLog.length = 20;

    TH26.addChronicle(
      world, 'SECURITY',
      `จัดหาอาวุธยุทโธปกรณ์! "${arm.name}" (${arm.costB} พันล.)`,
      `${decider ? decider.name : 'กระทรวงกลาโหม'} อนุมัติจัดซื้อจากสาย${vendorLabel} ดันความพร้อมรบสู่ ${df.readiness}/100${flagged ? ' (องค์กรอิสระจับตาส่วนต่างสัญญา!)' : ''}`,
      decider ? decider.id : null, 'major', `ความพร้อมรบ ${df.readiness}/100`
    );
    return arm;
  }

  function proclaimEmergencyDecree(world, rng, reasonTh) {
    const df = ensureDefenseState(world);
    if (df.emergencyDecreeDaysLeft > 0) return false;
    if ((world.tick - df.lastEmergencyDecreeTick) < 90) return false;
    const pm = world.parliament && world.parliament.pmNpcId ? world.npcById[world.parliament.pmNpcId] : null;
    df.emergencyDecreeDaysLeft = 14;
    df.lastEmergencyDecreeTick = world.tick;

    if (world.society) {
      const baseUnrest = TH26.finiteNum(world.society.unrest, 18);
      world.society.unrest = TH26.round1(TH26.clamp(baseUnrest - 8.5, 0, 100));
      const youth = Array.isArray(world.society.groups) && world.society.groups.find((g) => g && g.id === 'youth');
      if (youth) youth.approval = TH26.round1(TH26.clamp(youth.approval - 3.0, 10, 95));
    }
    if (world.economy) {
      world.economy.setIndex = TH26.round1(TH26.clamp(world.economy.setIndex * 0.992, TH26.LIMITS.SET_MIN, TH26.LIMITS.SET_MAX));
    }
    if (world.sovereign && typeof world.sovereign.bondYield10YPct === 'number') {
      world.sovereign.bondYield10YPct = TH26.round2(TH26.clamp(world.sovereign.bondYield10YPct + 0.10, 1.10, 8.20));
    }
    TH26.addChronicle(
      world, 'SECURITY',
      `ประกาศ พ.ร.ก. ฉุกเฉิน 14 วัน! (${reasonTh || 'ควบคุมสถานการณ์ความมั่นคง'})`,
      `${pm ? pm.name : 'นายกรัฐมนตรี'} ร่วมกับ สมช. บังคับใช้ พ.ร.ก. ฉุกเฉินระยะสั้น 14 วัน ลดแรงปะทะฉับพลันท่ามกลางการจับตาจากตลาดทุนและภาคประชาสังคม`,
      pm ? pm.id : null, 'headline', 'พ.ร.ก. ฉุกเฉิน 14 วัน'
    );
    if (world.bus && rng) world.bus.emit('EMERGENCY_DECREE_PROCLAIMED', world, { days: 14 }, rng);
    return true;
  }

  function stepDefenseDaily(world) {
    const df = ensureDefenseState(world);
    if (df.emergencyDecreeDaysLeft > 0) df.emergencyDecreeDaysLeft--;
  }

  function stepDefenseMonthly(world, rng) {
    const df = ensureDefenseState(world);
    // Natural readiness & RUS non-aligned vendor relation mean-reversion (R2-19, R3-20 unified bound 25..98)
    df.readiness = TH26.round1(TH26.clamp(df.readiness * 0.994 + 58 * 0.006, 25, 98));
    df.nonAlignedVendors.RUS = TH26.round1(TH26.clamp(df.nonAlignedVendors.RUS + (62 - df.nonAlignedVendors.RUS) * 0.03, 15, 95));

    // Update 3 Frontier tensions with cross-system drivers + episodic flashpoints (R3-02)
    const infoMult = (TH26.SpaceCyber && TH26.SpaceCyber.getInfoWarfareMult) ? TH26.SpaceCyber.getInfoWarfareMult(world) : 1.0;
    const aseanRel = getVendorRelation(world, 'ASEAN');
    const chnRel = getVendorRelation(world, 'CHN');
    const dipPressure = Math.max(0, 68 - aseanRel) * 0.45 + Math.max(0, 62 - chnRel) * 0.15;
    const greyBoost = world.security ? Math.max(0, TH26.finiteNum(world.security.greyCapitalIndex, 45) - 45) * 0.22 : 0;
    const stabSpill = (world.parliament && world.parliament.govStability < 45) ? (45 - world.parliament.govStability) * 0.15 : 0;
    const areaMap = { FRONTIER_NORTH_WEST: 'ARMY3', BORDER_EAST: 'ARMY2', DEEP_SOUTH_MARITIME: 'ARMY4' };
    const areas = (world.security && Array.isArray(world.security.armyAreas)) ? world.security.armyAreas : [];
    for (let i = 0; i < df.frontiers.length; i++) {
      const fr = df.frontiers[i];
      if (!fr) continue;
      const base = FRONTIER_ZONES[i] ? FRONTIER_ZONES[i].baseTension : 35;
      const area = areas.find((a) => a && a.id === areaMap[fr.id]);
      const areaBoost = area ? Math.max(0, TH26.finiteNum(area.borderAlert, 30) - 30) * 0.25 : 0;
      const damp = TH26.clamp((df.readiness - 62) * 0.08 + (infoMult - 1.0) * 10, -4, 8);
      const targetT = TH26.clamp(base + dipPressure + greyBoost + areaBoost + stabSpill - damp, 18, 88);
      const spikeMag = rng.float(11, 20);
      const flashSpike = rng.chance(aseanRel < 58 ? 0.11 : 0.07) ? spikeMag : 0;
      fr.tension = TH26.round1(TH26.clamp(fr.tension * 0.80 + targetT * 0.20 + rng.float(-4.5, 5.2) + flashSpike, 10, 95));
      if (flashSpike > 0 && area) {
        area.borderAlert = Math.round(TH26.clamp(TH26.finiteNum(area.borderAlert, 30) + 4, 8, 92));
      }

      if (fr.tension >= 68 && (world.tick - df.lastSkirmishTick) >= 180 && rng.chance(0.45)) {
        df.lastSkirmishTick = world.tick;
        const nsc = world.pillars && world.pillars.brass ? world.npcById[world.pillars.brass.nscId] : null;
        const dec = TH26.Mind.evaluateOptions(world, nsc, 'BORDER_CRISIS', [
          { id: 'INTEL_SURGE', label: 'ใช้ดาวเทียม/ข่าวกรองและกำลังพลตรึงพื้นที่จำกัดวง', baseScore: 50, values: { order: 1.0 }, risk: 16 },
          { id: 'ESCALATE', label: 'ยกระดับตอบโต้เข้มข้นและเสนอประกาศ พ.ร.ก. ฉุกเฉิน 14 วัน', baseScore: 38 + Math.max(0, fr.tension - 68) * 0.9, values: { glory: 0.7, order: 0.6 }, drives: { power: 0.9 }, boldness: 0.8, harsh: 0.7, risk: 30 }
        ], rng);
        if (dec.chosen.id === 'ESCALATE') {
          const decreed = proclaimEmergencyDecree(world, rng, fr.name);
          fr.tension = TH26.round1(Math.max(35, fr.tension - (decreed ? 15 : 8)));
          if (!decreed) {
            TH26.addChronicle(
              world, 'SECURITY',
              `ยกระดับคุมเข้มชายแดน "${fr.name}"`,
              `${nsc ? nsc.name : 'สมช.'} เสริมกำลังตอบโต้เหตุตึงเครียด (${dec.reasonTh})`,
              nsc ? nsc.id : null, 'major', `ความตึงเครียดลดเหลือ ${fr.tension}%`
            );
          }
        } else {
          fr.tension = TH26.round1(Math.max(30, fr.tension - 12 * infoMult));
          TH26.addChronicle(
            world, 'SECURITY',
            `ตรึงกำลังชายแดน "${fr.name}" สำเร็จ (ตัวคูณข่าวกรอง ${infoMult.toFixed(2)}x)`,
            `${nsc ? nsc.name : 'สมช.'} ประสานกองทัพภาคควบคุมความตึงเครียด (${dec.reasonTh}) ลดความเสี่ยงบานปลาย`,
            nsc ? nsc.id : null, 'minor', `ความตึงเครียดลดเหลือ ${fr.tension}%`
          );
        }
      }
    }

    // Autonomous Defense Procurement Check (Human Core)
    if (world.election && world.election.active) return;
    if ((world.tick - df.lastProcureTick) < 360) return;
    if (world.economy && world.economy.publicDebtPct >= 78) return;
    if (!rng.chance(0.22)) return;

    // R3-12: Prefer unowned systems first, strictly respecting per-model quota & cooldown
    const unownedEligible = ARMS_CATALOG.filter((a) => (df.armCounts[a.id] || 0) === 0 && canProcureSystem(world, a.id).ok);
    const eligibleArms = unownedEligible.length ? unownedEligible : ARMS_CATALOG.filter((a) => canProcureSystem(world, a.id).ok);
    if (!eligibleArms.length) return;
    const cand = rng.pick(eligibleArms);
    const modCab = world.parliament && Array.isArray(world.parliament.cabinet)
      ? world.parliament.cabinet.find((c) => c.ministryId === 'MOD')
      : null;
    const modNpc = modCab ? world.npcById[modCab.ministerId] : null;
    const rel = getVendorRelation(world, cand.vendorBloc);

    const dec = TH26.Mind.evaluateOptions(world, modNpc, 'DEFENSE_PROCUREMENT', [
      { id: 'PROCURE', label: `อนุมัติจัดซื้อ ${cand.name} (${cand.costB} พันล.)`, baseScore: 44 + (rel - 60) * 0.25 + (65 - df.readiness) * 0.4, values: { order: 0.9 }, drives: { power: 0.7 }, risk: 24 },
      { id: 'DEFER', label: 'ชะลอการจัดซื้อยุทโธปกรณ์ รักษางบประมาณแผ่นดิน', baseScore: 46 + Math.max(0, world.economy.publicDebtPct - 66) * 1.4, values: { prosperity: 0.8 }, risk: 8 }
    ], rng);

    if (dec.chosen.id === 'PROCURE') {
      procureSystem(world, cand.id, rng, modNpc ? modNpc.id : null);
    }
  }

  TH26.Defense = {
    ARM_COOLDOWN_DAYS,
    ARMS_CATALOG,
    FRONTIER_ZONES,
    ensureState: ensureDefenseState,
    getVendorRelation,
    canProcureSystem,
    procureSystem,
    proclaimEmergencyDecree,
    stepDaily: stepDefenseDaily,
    stepMonthly: stepDefenseMonthly
  };
})(typeof window !== 'undefined' ? window : globalThis);
