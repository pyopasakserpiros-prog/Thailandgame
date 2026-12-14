// ============================================================================
// 20_space_satellite_cyber.js — Milestone 7 (v1.0.0):
// National Spaceport (TH_SPACEPORT_SOUTH), Recon Satellite (ARM_SATELLITE_RECON),
// InfoWarfare Multiplier, Cyber Defense & PM Hall of Fame + Era Epithets
// ============================================================================
(function (root) {
  'use strict';

  const TH26 = (root.TH26 = root.TH26 || {});

  const RECON_SATELLITE_COST_B = 9.5;
  const SPACEPORT_INIT_COST_B = 15.0;
  const SPACEPORT_MONTHLY_COST_B = 2.1;
  const SPACEPORT_TOTAL_COST_B = 75.0;

  const CYBER_INCIDENTS = [
    { id: 'HOSPITAL_RANSOMWARE', title: 'แรนซัมแวร์โจมตีระบบโรงพยาบาลรัฐ', trustHit: 2.5, smeHit: 1.5 },
    { id: 'BANK_DDOS', title: 'กลุ่มแฮกเกอร์ถล่ม DDoS ระบบชำระเงินธนาคาร', trustHit: 2.0, smeHit: 2.5 },
    { id: 'SCAM_DATA_LEAK', title: 'ข้อมูลส่วนบุคคลรั่วไหลเชื่อมเครือข่ายสแกมเมอร์', trustHit: 3.0, smeHit: 1.8 }
  ];

  function ensureSpaceCyberState(world) {
    if (!world) return null;
    if (!world.spaceCyber || typeof world.spaceCyber !== 'object') {
      world.spaceCyber = {
        satellitesActive: 1, // THEOS baseline
        reconSatelliteLaunched: false, // ARM_SATELLITE_RECON
        spaceportStatus: 'NOT_STARTED', // NOT_STARTED | PLANNING | CONSTRUCTION | OPERATIONAL
        spaceportProgressPct: 0,
        spaceportProvId: 'CPN',
        spaceRevenueB: 0,
        spaceportSpentB: 0,
        cyberShield: 58,
        infoWarfareMult: 1.04,
        cyberLog: [],
        lastCyberTick: -999,
        spaceportInitiatorPmId: null,
        spaceportOpenedPmId: null,
        spaceportInitiatedTick: -1,
        spaceportOpenedTick: -1
      };
    }
    const sc = world.spaceCyber;
    if (typeof sc.satellitesActive !== 'number' || !Number.isFinite(sc.satellitesActive)) sc.satellitesActive = 1;
    else sc.satellitesActive = Math.round(TH26.clamp(sc.satellitesActive, 0, 10));
    sc.reconSatelliteLaunched = !!sc.reconSatelliteLaunched;
    if (!['NOT_STARTED', 'PLANNING', 'CONSTRUCTION', 'OPERATIONAL'].includes(sc.spaceportStatus)) sc.spaceportStatus = 'NOT_STARTED';
    if (typeof sc.spaceportProgressPct !== 'number' || !Number.isFinite(sc.spaceportProgressPct)) sc.spaceportProgressPct = 0;
    if (!sc.spaceportProvId) sc.spaceportProvId = 'CPN';
    if (typeof sc.spaceRevenueB !== 'number' || !Number.isFinite(sc.spaceRevenueB)) sc.spaceRevenueB = 0;
    else sc.spaceRevenueB = TH26.clamp(sc.spaceRevenueB, 0, 500);
    if (typeof sc.spaceportSpentB !== 'number' || !Number.isFinite(sc.spaceportSpentB)) sc.spaceportSpentB = 0;
    else sc.spaceportSpentB = TH26.clamp(sc.spaceportSpentB, 0, 1000);
    if (typeof sc.cyberShield !== 'number' || !Number.isFinite(sc.cyberShield)) sc.cyberShield = 58;
    if (typeof sc.infoWarfareMult !== 'number' || !Number.isFinite(sc.infoWarfareMult)) sc.infoWarfareMult = 1.04;
    else sc.infoWarfareMult = TH26.clamp(sc.infoWarfareMult, 0.95, 1.38);
    if (!Array.isArray(sc.cyberLog)) sc.cyberLog = [];
    else if (sc.cyberLog.some((x) => !x || typeof x !== 'object')) sc.cyberLog = sc.cyberLog.filter((x) => x && typeof x === 'object');
    if (typeof sc.lastCyberTick !== 'number' || !Number.isFinite(sc.lastCyberTick)) sc.lastCyberTick = -999;
    if (sc.spaceportInitiatorPmId === undefined) sc.spaceportInitiatorPmId = null;
    if (sc.spaceportOpenedPmId === undefined) sc.spaceportOpenedPmId = null;
    if (typeof sc.spaceportInitiatedTick !== 'number' || !Number.isFinite(sc.spaceportInitiatedTick)) sc.spaceportInitiatedTick = -1;
    if (typeof sc.spaceportOpenedTick !== 'number' || !Number.isFinite(sc.spaceportOpenedTick)) sc.spaceportOpenedTick = -1;

    if (!Array.isArray(world.pmHallOfFame)) world.pmHallOfFame = [];
    else if (world.pmHallOfFame.some((x) => !x || typeof x !== 'object')) world.pmHallOfFame = world.pmHallOfFame.filter((x) => x && typeof x === 'object');
    return sc;
  }

  function recomputeInfoWarfareMult(sc) {
    const base = 1.0 + Math.min(4, sc.satellitesActive) * 0.03 + (sc.reconSatelliteLaunched ? 0.12 : 0) + (sc.cyberShield - 50) * 0.0025;
    sc.infoWarfareMult = TH26.round2(TH26.clamp(base, 0.95, 1.38));
    return sc.infoWarfareMult;
  }

  function getInfoWarfareMult(world) {
    const sc = ensureSpaceCyberState(world);
    return recomputeInfoWarfareMult(sc);
  }

  function launchReconSatellite(world, rng, actorId) {
    const sc = ensureSpaceCyberState(world);
    if (sc.reconSatelliteLaunched) return false;
    sc.reconSatelliteLaunched = true;
    sc.satellitesActive = Math.min(6, sc.satellitesActive + 1);
    recomputeInfoWarfareMult(sc);
    // R3-10: Real fiscal cost for recon satellite launch via unified debt accumulator
    if (world.economy && TH26.addPublicDebtDelta) {
      const gdpB = Math.max(12000, (world.economy.gdpTrillionThb || 18.5) * 1000);
      TH26.addPublicDebtDelta(world, (RECON_SATELLITE_COST_B * 0.30 / gdpB) * 100);
    }

    const actor = (actorId && world.npcById[actorId]) || (world.parliament && world.npcById[world.parliament.pmNpcId]) || null;
    TH26.addChronicle(
      world, 'SECURITY',
      `ปล่อยดาวเทียมสอดแนมและภูมิสารสนเทศแห่งชาติสำเร็จ! (ตัวคูณข่าวกรอง ${sc.infoWarfareMult.toFixed(2)}x)`,
      `${actor ? actor.name : 'รัฐบาล'} ส่งดาวเทียมลาดตระเวน (งบ ${RECON_SATELLITE_COST_B} พันล.) ขึ้นสู่วงโคจร ยกระดับการป้องกันชายแดนและเตือนภัยพิบัติ`,
      actor ? actor.id : null, 'headline', 'เทคโนโลยีอวกาศเพื่อความมั่นคง'
    );
    if (world.bus && rng) world.bus.emit('SATELLITE_LAUNCHED', world, { infoWarfareMult: sc.infoWarfareMult }, rng);
    return true;
  }

  function startOrAdvanceSpaceport(world, rng, actorId) {
    const sc = ensureSpaceCyberState(world);
    if (sc.spaceportStatus === 'OPERATIONAL') return false;
    const actor = (actorId && world.npcById[actorId]) || (world.parliament && world.npcById[world.parliament.pmNpcId]) || null;

    if (sc.spaceportStatus === 'NOT_STARTED') {
      sc.spaceportStatus = 'PLANNING';
      sc.spaceportProgressPct = 10;
      sc.spaceportSpentB = TH26.round1(TH26.clamp((sc.spaceportSpentB || 0) + SPACEPORT_INIT_COST_B, 0, 1000));
      sc.spaceportInitiatorPmId = (world.parliament && world.parliament.pmNpcId) || (actor ? actor.id : null);
      sc.spaceportInitiatedTick = world.tick;
      if (world.economy && TH26.addPublicDebtDelta) {
        const gdpB = Math.max(12000, (world.economy.gdpTrillionThb || 18.5) * 1000);
        TH26.addPublicDebtDelta(world, (SPACEPORT_INIT_COST_B * 0.30 / gdpB) * 100);
      }
      const spProvName = (world.provinceById && world.provinceById[sc.spaceportProvId] && world.provinceById[sc.spaceportProvId].name) || 'ชุมพร';
      TH26.addChronicle(
        world, 'ECONOMY',
        `อนุมัติศึกษาโครงการ "ท่าอวกาศยานไทยภาคใต้" (กรอบงบ ${SPACEPORT_TOTAL_COST_B} พันล.)`,
        `${actor ? actor.name : 'รัฐบาล'} เปิดไฟเขียวศึกษาความเหมาะสมท่าอวกาศยานริมอ่าวไทย จ.${spProvName} (เบิกงบเริ่มต้น ${SPACEPORT_INIT_COST_B} พันล.) ปูทางสู่อุตสาหกรรม New S-Curve`,
        actor ? actor.id : null, 'headline', 'ยุทธศาสตร์อวกาศแห่งชาติ'
      );
      return true;
    }
    return false;
  }

  function recordPmTerm(world, pmNpc, party, daysServed) {
    ensureSpaceCyberState(world);
    if (!pmNpc || daysServed < 15) return;
    // R3-09: Stint-scoped dynamic Thai epithets
    let epithet = 'นายกฯ รักษาสมดุลบ้านเมือง';
    const sc = world.spaceCyber;
    const stintStart = (world.parliament && typeof world.parliament.pmStintStartTick === 'number') ? world.parliament.pmStintStartTick : 0;
    const mpDone = (world.megaprojects && Array.isArray(world.megaprojects.completed)) ? world.megaprojects.completed.length : 0;
    const mpStart = (world.parliament && typeof world.parliament.pmStintMpStart === 'number') ? world.parliament.pmStintMpStart : 0;
    const mpDoneInStint = Math.max(0, mpDone - mpStart);
    const didSpaceport = !!(sc && (
      (sc.spaceportOpenedPmId === pmNpc.id && sc.spaceportOpenedTick >= stintStart) ||
      (sc.spaceportInitiatorPmId === pmNpc.id && sc.spaceportInitiatedTick >= stintStart)
    ));
    const facedM151 = !!(world.parliament && (world.parliament.activeNoConfidence || world.parliament.pmStintNoConfidence));
    if (didSpaceport) epithet = 'นายกฯ ยุคอวกาศและท่าอวกาศยาน';
    else if (pmNpc.disqualified) epithet = 'นายกฯ พ้นเก้าอี้ด้วยคำวินิจฉัยศาล';
    else if (facedM151) epithet = 'นายกฯ ยุคฝ่าศึกซักฟอกเดือด';
    else if (mpDoneInStint >= 1) epithet = 'นายกฯ นักพัฒนาเมกะโปรเจกต์';
    else if (world.sovereign && ['A-', 'A', 'A+', 'AA-', 'AA', 'AA+', 'AAA'].includes(world.sovereign.creditRating)) epithet = 'นายกฯ พยุงเครดิตเรตติ้งทองคำ';
    else if (world.economy && world.economy.publicDebtPct >= 75) epithet = 'นายกฯ ฝ่ามรสุมหนี้สาธารณะ';
    else if (daysServed >= 1460) epithet = 'นายกฯ อยู่ครบวาระมั่นคง';

    world.pmHallOfFame.unshift({
      npcId: pmNpc.id,
      name: pmNpc.name,
      partyName: party ? party.name : '-',
      endDateTh: TH26.tickToDateObj(world.tick).th,
      daysServed: Math.round(daysServed),
      epithetTh: epithet
    });
    if (world.pmHallOfFame.length > 25) world.pmHallOfFame.length = 25;
  }

  function stepSpaceCyberMonthly(world, rng) {
    const sc = ensureSpaceCyberState(world);

    // 1. Progress TH_SPACEPORT_SOUTH if initiated (R3-10: real construction tranches, host province uplift, dynamic revenue!)
    if (sc.spaceportStatus === 'PLANNING' || sc.spaceportStatus === 'CONSTRUCTION') {
      sc.spaceportProgressPct = TH26.round1(Math.min(100, sc.spaceportProgressPct + 3.2));
      sc.spaceportSpentB = TH26.round1(TH26.clamp((sc.spaceportSpentB || 0) + SPACEPORT_MONTHLY_COST_B, 0, 1000));
      if (world.economy && TH26.addPublicDebtDelta) {
        const gdpB = Math.max(12000, (world.economy.gdpTrillionThb || 18.5) * 1000);
        TH26.addPublicDebtDelta(world, (SPACEPORT_MONTHLY_COST_B * 0.25 / gdpB) * 100);
      }
      if (sc.spaceportStatus === 'PLANNING' && sc.spaceportProgressPct >= 30) {
        sc.spaceportStatus = 'CONSTRUCTION';
      }
      if (sc.spaceportProgressPct >= 100 && sc.spaceportStatus !== 'OPERATIONAL') {
        sc.spaceportStatus = 'OPERATIONAL';
        sc.spaceRevenueB = 24.5;
        sc.spaceportOpenedPmId = (world.parliament && world.parliament.pmNpcId) || null;
        sc.spaceportOpenedTick = world.tick;
        if (world.external) {
          world.external.structuralFdiOffset = TH26.round2(TH26.clamp((world.external.structuralFdiOffset || 0) + 5.0, -15, 45));
        }
        if (world.economy && world.economy.development) {
          world.economy.development.industry = TH26.round1(TH26.clamp(world.economy.development.industry + 4.0, 10, 98));
        }
        // Host province (CPN) permanent uplift + renormalized baseGppShare + TECH contractor boost
        const spProvId = sc.spaceportProvId || 'CPN';
        const spProv = world.provinceById ? world.provinceById[spProvId] : (Array.isArray(world.provinces) && world.provinces.find((p) => p && p.id === spProvId));
        if (spProv) {
          spProv.approval = TH26.round1(TH26.clamp((spProv.approval || 50) + 6.0, 8, 96));
          spProv.smeHealth = TH26.round1(TH26.clamp((spProv.smeHealth || 55) + 4.5, 15, 94));
        }
        if (Array.isArray(world.provinces) && world.provinces.length > 0 && world.provinces.every((p) => p && typeof p.baseGppShare === 'number' && p.baseGppShare > 0)) {
          let sumShare = 0;
          for (let i = 0; i < world.provinces.length; i++) {
            if (world.provinces[i].id === spProvId) world.provinces[i].baseGppShare *= 1.14;
            sumShare += world.provinces[i].baseGppShare;
          }
          if (sumShare > 0) {
            for (let i = 0; i < world.provinces.length; i++) {
              world.provinces[i].baseGppShare = world.provinces[i].baseGppShare / sumShare;
            }
          }
        }
        if (world.economy && Array.isArray(world.economy.corporations)) {
          for (let i = 0; i < world.economy.corporations.length; i++) {
            const c = world.economy.corporations[i];
            if (c && c.sectorId === 'TECH') c.govContractBoost = TH26.round4(Math.min(0.06, (c.govContractBoost || 0) + 0.012));
          }
        }
        TH26.addChronicle(
          world, 'ECONOMY',
          `ประวัติศาสตร์ไทย! เปิดใช้งาน "ท่าอวกาศยานไทยภาคใต้" อย่างเป็นทางการ`,
          `โครงการท่าอวกาศยานไทย (ใช้งบสะสม ${sc.spaceportSpentB} พันล.) พร้อมปล่อยดาวเทียมเชิงพาณิชย์ สร้างรายได้อวกาศ ${sc.spaceRevenueB} พันล้าน/ปี และดึงดูด FDI เทคโนโลยีขั้นสูง`,
          null, 'headline', 'เปิดประตูสู่อุตสาหกรรมอวกาศอาเซียน'
        );
      }
    } else if (sc.spaceportStatus === 'OPERATIONAL') {
      // 0-RNG dynamic spaceport revenue anchored by satellites, industry & FDI
      const ind = (world.economy && world.economy.development) ? TH26.finiteNum(world.economy.development.industry, 55) : 55;
      const fdi = world.external ? TH26.finiteNum(world.external.fdiIndex, 100) : 100;
      const revTarget = TH26.clamp(24.5 + Math.max(0, sc.satellitesActive - 1) * 1.5 + (ind - 55) * 0.12 + (fdi - 100) * 0.08, 18.0, 42.0);
      sc.spaceRevenueB = TH26.round1(TH26.clamp(TH26.finiteNum(sc.spaceRevenueB, 24.5) * 0.92 + revTarget * 0.08, 18.0, 42.0));
    }

    // 2. Autonomous Spaceport / Recon Sat Proposal via Human Core
    if (!world.election || !world.election.active) {
      const pm = world.parliament && world.parliament.pmNpcId ? world.npcById[world.parliament.pmNpcId] : null;
      if (!sc.reconSatelliteLaunched && world.tick >= 360 && rng.chance(0.08)) {
        const dec = TH26.Mind.evaluateOptions(world, pm, 'SPACE_PROGRAM', [
          { id: 'LAUNCH', label: 'อนุมัติโครงการดาวเทียมสอดแนมและภูมิสารสนเทศแห่งชาติ', baseScore: 50, values: { prosperity: 0.85, order: 0.8 }, risk: 18 },
          { id: 'WAIT', label: 'รอความพร้อมงบประมาณกระทรวงกลาโหม/ดีอี', baseScore: 44, values: { order: 0.6 }, risk: 8 }
        ], rng);
        if (dec.chosen.id === 'LAUNCH') launchReconSatellite(world, rng, pm ? pm.id : null);
      } else if (sc.spaceportStatus === 'NOT_STARTED' && world.tick >= 720 && world.economy && world.economy.publicDebtPct < 74 && rng.chance(0.07)) {
        const dec = TH26.Mind.evaluateOptions(world, pm, 'SPACE_PROGRAM', [
          { id: 'BUILD', label: 'เดินหน้าโครงการท่าอวกาศยานไทยภาคใต้', baseScore: 48, values: { glory: 0.9, prosperity: 0.9 }, risk: 24 },
          { id: 'DEFER', label: 'ชะลอโครงการอวกาศขนาดใหญ่ไว้ก่อน', baseScore: 46, values: { order: 0.8 }, risk: 10 }
        ], rng);
        if (dec.chosen.id === 'BUILD') startOrAdvanceSpaceport(world, rng, pm ? pm.id : null);
      }
    }

    // 3. R3-11: Monthly Cyber Shield Threat Decay (0 RNG) + Balanced CYBER_RESPONSE + Wired smeHit & Sector Damage
    const mdesCab = world.parliament && Array.isArray(world.parliament.cabinet)
      ? world.parliament.cabinet.find((c) => c && c.ministryId === 'MDES')
      : null;
    const mdesNpc = mdesCab ? world.npcById[mdesCab.ministerId] : null;
    const greyPressure = world.security ? Math.max(0, TH26.finiteNum(world.security.greyCapitalIndex, 45) - 42) * 0.018 : 0;
    const mdesPerf = mdesCab ? TH26.finiteNum(mdesCab.performance, 55) : 55;
    const shieldTarget = TH26.clamp(54 + (mdesPerf - 55) * 0.25 - greyPressure * 10, 38, 72);
    const highDecay = Math.max(0, sc.cyberShield - 62) * 0.025;
    sc.cyberShield = TH26.round1(TH26.clamp(
      sc.cyberShield - (0.35 + greyPressure + highDecay) + (shieldTarget - sc.cyberShield) * 0.02,
      20, 96
    ));

    if ((world.tick - sc.lastCyberTick) >= 120 && rng.chance(0.32)) {
      sc.lastCyberTick = world.tick;
      const inc = rng.pick(CYBER_INCIDENTS);
      const highDebt = !!(world.economy && world.economy.publicDebtPct > 70);

      const dec = TH26.Mind.evaluateOptions(world, mdesNpc, 'CYBER_RESPONSE', [
        {
          id: 'HARDEN',
          label: 'ระดมทีมไซเบอร์ สกมช. ป้องกันเชิงรุกและอัปเกรดไฟร์วอลล์ชาติ',
          baseScore: 44 + Math.max(0, 62 - sc.cyberShield) * 0.35 - (highDebt ? 6 : 0),
          values: { order: 0.9, legacy: 0.7 },
          drives: { security: 0.8, honor: 0.6 },
          reform: 0.5,
          risk: 20
        },
        {
          id: 'PATCH_ONLY',
          label: 'แก้ไขเฉพาะจุดเพื่อคุมงบและลดผลกระทบต่อบริการประชาชนชั่วคราว',
          baseScore: 44 + Math.max(0, sc.cyberShield - 60) * 0.25 + (highDebt ? 5 : 0),
          values: { prosperity: 0.85, autonomy: 0.6 },
          drives: { power: 0.5, wealth: 0.5 },
          risk: 18
        }
      ], rng);

      if (dec.chosen.id === 'HARDEN') {
        sc.cyberShield = TH26.round1(TH26.clamp(sc.cyberShield + 4.5, 20, 96));
        if (world.economy && TH26.addPublicDebtDelta) {
          const gdpB = Math.max(12000, (world.economy.gdpTrillionThb || 18.5) * 1000);
          TH26.addPublicDebtDelta(world, (0.8 * 0.30 / gdpB) * 100);
        }
        if (mdesCab) mdesCab.performance = TH26.round1(TH26.clamp((mdesCab.performance || 55) + 2.5, 10, 95));
        sc.cyberLog.unshift({ dateTh: TH26.tickToDateObj(world.tick).th, title: inc.title, outcome: 'สกัดกั้นสำเร็จ (+เกราะไซเบอร์)' });
        TH26.addChronicle(
          world, 'SECURITY',
          `สกมช. สกัดภัยไซเบอร์สำเร็จ! ${inc.title}`,
          `${mdesNpc ? mdesNpc.name : 'กระทรวงดีอี'} เสริมไฟร์วอลล์สกัดเหตุทันท่วงที (${dec.reasonTh}) เกราะไซเบอร์อยู่ที่ ${sc.cyberShield}/100`,
          mdesNpc ? mdesNpc.id : null, 'minor', 'การป้องกันภัยคุกคามไซเบอร์เชิงรุก'
        );
      } else {
        sc.cyberShield = TH26.round1(TH26.clamp(sc.cyberShield - 3.2, 20, 96));
        const shieldDamp = TH26.clamp(1.25 - sc.cyberShield / 140, 0.55, 1.15);
        const actualSmeHit = TH26.round1(inc.smeHit * shieldDamp);
        if (world.economy) {
          world.economy.smeHealth = TH26.round1(TH26.clamp(TH26.finiteNum(world.economy.smeHealth, 55) - actualSmeHit, 15, 92));
        }
        if (world.society && world.society.media) {
          world.society.media.mediaTrust = TH26.round1(Math.max(15, TH26.finiteNum(world.society.media.mediaTrust, 62) - inc.trustHit));
        }
        if (mdesCab) {
          mdesCab.performance = TH26.round1(TH26.clamp((mdesCab.performance || 55) - 3.5, 10, 95));
          mdesCab.scandalHeat = TH26.round1(TH26.clamp((mdesCab.scandalHeat || 0) + 5.0, 0, 100));
        }
        if (inc.id === 'HOSPITAL_RANSOMWARE') {
          if (world.regulatorsState && world.regulatorsState.welfare) {
            world.regulatorsState.welfare.nhsoHospitalLiquidity = TH26.round1(TH26.clamp(TH26.finiteNum(world.regulatorsState.welfare.nhsoHospitalLiquidity, 62) - 2.8, 25, 95));
          }
          if (world.economy && world.economy.development) {
            world.economy.development.health = TH26.round1(TH26.clamp(TH26.finiteNum(world.economy.development.health, 60) - 0.8, 20, 94));
          }
        } else if (inc.id === 'BANK_DDOS') {
          if (world.economy && Array.isArray(world.economy.corporations)) {
            for (let ci = 0; ci < world.economy.corporations.length; ci++) {
              const c = world.economy.corporations[ci];
              if (c && c.sectorId === 'BANK') c.scandalPenalty = TH26.round4(Math.min(0.08, (c.scandalPenalty || 0) + 0.012));
            }
          }
          if (world.economy) {
            world.economy.setIndex = TH26.round1(TH26.clamp(world.economy.setIndex * 0.995, TH26.LIMITS.SET_MIN, TH26.LIMITS.SET_MAX));
          }
        } else if (inc.id === 'SCAM_DATA_LEAK') {
          if (world.security) {
            world.security.greyCapitalIndex = TH26.round1(TH26.clamp(TH26.finiteNum(world.security.greyCapitalIndex, 45) + 2.4, 10, 95));
          }
          if (world.society && world.society.media) {
            world.society.media.fakeNewsHeat = TH26.round1(TH26.clamp(TH26.finiteNum(world.society.media.fakeNewsHeat, 25) + 4.5, 5, 95));
          }
          if (world.society && Array.isArray(world.society.groups)) {
            for (let gi = 0; gi < world.society.groups.length; gi++) {
              const g = world.society.groups[gi];
              if (g && (g.id === 'middle' || g.id === 'youth')) g.approval = TH26.round1(TH26.clamp(g.approval - 1.5, 10, 95));
            }
          }
        }
        sc.cyberLog.unshift({ dateTh: TH26.tickToDateObj(world.tick).th, title: inc.title, outcome: `ระบบสะดุด (SME -${actualSmeHit})` });
        TH26.addChronicle(
          world, 'SECURITY',
          `ภัยไซเบอร์เจาะระบบ! ${inc.title}`,
          `${mdesNpc ? mdesNpc.name : 'กระทรวงดีอี'} เลือกแก้เฉพาะจุด (${dec.reasonTh}) กระทบความเชื่อมั่นสื่อและภาค SME (-${actualSmeHit} จุด)`,
          mdesNpc ? mdesNpc.id : null, 'major', `SME -${actualSmeHit} จุด • เกราะไซเบอร์ ${sc.cyberShield}/100`
        );
      }
      if (sc.cyberLog.length > 15) sc.cyberLog.length = 15;
    }

    recomputeInfoWarfareMult(sc);
  }

  TH26.SpaceCyber = {
    RECON_SATELLITE_COST_B,
    SPACEPORT_INIT_COST_B,
    SPACEPORT_MONTHLY_COST_B,
    SPACEPORT_TOTAL_COST_B,
    CYBER_INCIDENTS,
    ensureState: ensureSpaceCyberState,
    getInfoWarfareMult,
    launchReconSatellite,
    startOrAdvanceSpaceport,
    recordPmTerm,
    stepMonthly: stepSpaceCyberMonthly
  };
})(typeof window !== 'undefined' ? window : globalThis);
