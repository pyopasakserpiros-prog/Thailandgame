// ============================================================================
// 20_space_satellite_cyber.js — Milestone 7 (v1.0.0):
// National Spaceport (TH_SPACEPORT_SOUTH), Recon Satellite (ARM_SATELLITE_RECON),
// InfoWarfare Multiplier, Cyber Defense & PM Hall of Fame + Era Epithets
// ============================================================================
(function (root) {
  'use strict';

  const TH26 = (root.TH26 = root.TH26 || {});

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

    const actor = (actorId && world.npcById[actorId]) || (world.parliament && world.npcById[world.parliament.pmNpcId]) || null;
    TH26.addChronicle(
      world, 'SECURITY',
      `ปล่อยดาวเทียมสอดแนมและภูมิสารสนเทศแห่งชาติสำเร็จ! (ตัวคูณข่าวกรอง ${sc.infoWarfareMult.toFixed(2)}x)`,
      `${actor ? actor.name : 'รัฐบาล'} ส่งดาวเทียมลาดตระเวน (ARM_SATELLITE_RECON) ขึ้นสู่วงโคจร ยกระดับการป้องกันชายแดนและเตือนภัยพิบัติ`,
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
      sc.spaceportInitiatorPmId = (world.parliament && world.parliament.pmNpcId) || (actor ? actor.id : null);
      sc.spaceportInitiatedTick = world.tick;
      TH26.addChronicle(
        world, 'ECONOMY',
        `อนุมัติศึกษาโครงการ "ท่าอวกาศยานไทยภาคใต้" (TH_SPACEPORT_SOUTH)`,
        `${actor ? actor.name : 'รัฐบาล'} เปิดไฟเขียวศึกษาความเหมาะสมท่าอวกาศยานริมอ่าวไทย (${sc.spaceportProvId}) ปูทางสู่อุตสาหกรรม New S-Curve`,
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

    // 1. Progress TH_SPACEPORT_SOUTH if initiated
    if (sc.spaceportStatus === 'PLANNING' || sc.spaceportStatus === 'CONSTRUCTION') {
      sc.spaceportProgressPct = TH26.round1(Math.min(100, sc.spaceportProgressPct + 3.2));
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
        TH26.addChronicle(
          world, 'ECONOMY',
          `ประวัติศาสตร์ไทย! เปิดใช้งาน "ท่าอวกาศยานภาคใต้ (TH_SPACEPORT_SOUTH)" อย่างเป็นทางการ`,
          `โครงการท่าอวกาศยานไทยพร้อมปล่อยดาวเทียมเชิงพาณิชย์ สร้างรายได้อวกาศ ${sc.spaceRevenueB} พันล้าน/ปี และดึงดูด FDI เทคโนโลยีขั้นสูง`,
          null, 'headline', 'เปิดประตูสู่อุตสาหกรรมอวกาศอาเซียน'
        );
      }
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
          { id: 'BUILD', label: 'เดินหน้าโครงการท่าอวกาศยานภาคใต้ (TH_SPACEPORT_SOUTH)', baseScore: 48, values: { glory: 0.9, prosperity: 0.9 }, risk: 24 },
          { id: 'DEFER', label: 'ชะลอโครงการอวกาศขนาดใหญ่ไว้ก่อน', baseScore: 46, values: { order: 0.8 }, risk: 10 }
        ], rng);
        if (dec.chosen.id === 'BUILD') startOrAdvanceSpaceport(world, rng, pm ? pm.id : null);
      }
    }

    // 3. Monthly Cyber Defense & Ransomware Simulation
    if ((world.tick - sc.lastCyberTick) >= 120 && rng.chance(0.32)) {
      sc.lastCyberTick = world.tick;
      const inc = rng.pick(CYBER_INCIDENTS);
      const mdesCab = world.parliament && Array.isArray(world.parliament.cabinet)
        ? world.parliament.cabinet.find((c) => c.ministryId === 'MDES')
        : null;
      const mdesNpc = mdesCab ? world.npcById[mdesCab.ministerId] : null;

      const dec = TH26.Mind.evaluateOptions(world, mdesNpc, 'CYBER_RESPONSE', [
        { id: 'HARDEN', label: 'ระดมทีมไซเบอร์ สกมช. ป้องกันเชิงรุกและอัปเกรดไฟร์วอลล์ชาติ', baseScore: 52, values: { order: 0.9, prosperity: 0.7 }, risk: 12 },
        { id: 'PATCH_ONLY', label: 'แก้ไขเฉพาะจุดเพื่อลดผลกระทบต่อบริการประชาชนชั่วคราว', baseScore: 42, values: { stability: 0.7 }, risk: 28 }
      ], rng);

      if (dec.chosen.id === 'HARDEN') {
        sc.cyberShield = TH26.round1(TH26.clamp(sc.cyberShield + 3.2, 20, 96));
        sc.cyberLog.unshift({ dateTh: TH26.tickToDateObj(world.tick).th, title: inc.title, outcome: 'สกัดกั้นสำเร็จ (+เกราะไซเบอร์)' });
      } else {
        sc.cyberShield = TH26.round1(TH26.clamp(sc.cyberShield - 2.4, 20, 96));
        if (world.society && world.society.media) {
          world.society.media.mediaTrust = TH26.round1(Math.max(15, world.society.media.mediaTrust - inc.trustHit));
        }
        sc.cyberLog.unshift({ dateTh: TH26.tickToDateObj(world.tick).th, title: inc.title, outcome: 'ระบบสะดุดชั่วคราว' });
      }
      if (sc.cyberLog.length > 15) sc.cyberLog.length = 15;
    }

    recomputeInfoWarfareMult(sc);
  }

  TH26.SpaceCyber = {
    ensureState: ensureSpaceCyberState,
    getInfoWarfareMult,
    launchReconSatellite,
    startOrAdvanceSpaceport,
    recordPmTerm,
    stepMonthly: stepSpaceCyberMonthly
  };
})(typeof window !== 'undefined' ? window : globalThis);
