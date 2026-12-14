// ============================================================================
// 10_deep_institutions.js — 4 Army Areas (ทภ.1-4), Royal Thai Armed Forces
// (Institutional), Royal Thai Police (ตร. under PMO), ISOC (กอ.รมน.),
// Annual Sep-Oct Reshuffle Drama (โผโยกย้าย), April Conscription, and
// Grey Capital / Border Scam Crackdown vs Collusion Loop
// ============================================================================
(function (root) {
  'use strict';

  const TH26 = (root.TH26 = root.TH26 || {});

  const ARMY_AREAS_TEMPLATE = [
    { id: 'ARMY1', name: 'กองทัพภาคที่ 1', regions: ['CENTRAL', 'EAST', 'WEST'], hq: 'กรุงเทพมหานคร', focus: 'ความมั่นคงเมืองหลวง ภาคกลาง และชายแดนตะวันตก-ตะวันออก' },
    { id: 'ARMY2', name: 'กองทัพภาคที่ 2', regions: ['NORTHEAST'], hq: 'นครราชสีมา', focus: 'ความมั่นคงภาคอีสานและแนวชายแดนลุ่มน้ำโขง' },
    { id: 'ARMY3', name: 'กองทัพภาคที่ 3', regions: ['NORTH'], hq: 'พิษณุโลก', focus: 'ความมั่นคงภาคเหนือ ยาเสพติด และชายแดนเมียนมา-ลาว' },
    { id: 'ARMY4', name: 'กองทัพภาคที่ 4', regions: ['SOUTH'], hq: 'นครศรีธรรมราช', focus: 'ความมั่นคงภาคใต้ ชายแดนใต้ และทางทะเลอ่าวไทย-อันดามัน' }
  ];

  function getProvinceArmyArea(regionId) {
    for (let i = 0; i < ARMY_AREAS_TEMPLATE.length; i++) {
      if (ARMY_AREAS_TEMPLATE[i].regions.includes(regionId)) return ARMY_AREAS_TEMPLATE[i].id;
    }
    return 'ARMY1';
  }

  function initDeepInstitutions(rng, npcs, npcById, usedNames) {
    // 1. Army Chief (ผบ.ทบ. — under MOD) & Police Chief (ผบ.ตร. — directly under PMO!)
    const armyChiefNm = TH26.genThaiName(rng, null, usedNames, 0);
    const armyChief = {
      id: 'NPC_MIL_ARMY_CHIEF',
      name: armyChiefNm.name,
      gender: armyChiefNm.gender,
      age: rng.int(55, 59),
      alive: true,
      roleType: 'SECURITY',
      roleTitle: 'ผู้บัญชาการทหารบก (ผบ.ทบ.)',
      partyId: null,
      provinceId: 'BKK',
      mind: TH26.Mind.createMind(rng, rng.pick(['BUREAUCRAT', 'TECHNOCRAT', 'WATCHDOG'])),
      humanThought: 'ดูแลความมั่นคงแนวชายแดนและเสถียรภาพโครงสร้างกองทัพ'
    };
    npcs.push(armyChief);
    npcById[armyChief.id] = armyChief;

    const policeChiefNm = TH26.genThaiName(rng, null, usedNames, 0.15);
    const policeChief = {
      id: 'NPC_POL_CHIEF',
      name: policeChiefNm.name,
      gender: policeChiefNm.gender,
      age: rng.int(55, 59),
      alive: true,
      roleType: 'SECURITY',
      roleTitle: 'ผู้บัญชาการตำรวจแห่งชาติ (ผบ.ตร. — ขึ้นตรงสำนักนายกฯ)',
      partyId: null,
      provinceId: 'BKK',
      mind: TH26.Mind.createMind(rng, rng.pick(['BUREAUCRAT', 'BAAN_YAI', 'WATCHDOG'])),
      humanThought: 'กำกับดูแลงานสอบสวน ปราบปรามอาชญากรรมไซเบอร์และทุนสีเทา'
    };
    npcs.push(policeChief);
    npcById[policeChief.id] = policeChief;

    // 2. 4 Regional Army Area Commanders (แม่ทัพภาค 1-4)
    const armyAreas = ARMY_AREAS_TEMPLATE.map((a) => {
      const nm = TH26.genThaiName(rng, null, usedNames, 0);
      const id = 'NPC_CMD_' + a.id;
      const npc = {
        id,
        name: nm.name,
        gender: nm.gender,
        age: rng.int(53, 58),
        alive: true,
        roleType: 'SECURITY',
        roleTitle: `แม่ทัพ${a.name}`,
        partyId: null,
        provinceId: a.id === 'ARMY1' ? 'BKK' : a.id === 'ARMY2' ? 'NMA' : a.id === 'ARMY3' ? 'PLK' : 'NRT',
        mind: TH26.Mind.createMind(rng, rng.pick(['BUREAUCRAT', 'TECHNOCRAT', 'BAAN_YAI'])),
        humanThought: `รับผิดชอบ${a.focus}`
      };
      npcs.push(npc);
      npcById[npc.id] = npc;
      return {
        id: a.id,
        name: a.name,
        regions: a.regions.slice(),
        hq: a.hq,
        focus: a.focus,
        commanderId: id,
        commanderName: nm.name,
        securityScore: rng.int(62, 84),
        borderAlert: rng.int(15, 42)
      };
    });

    return {
      armyChiefId: armyChief.id,
      armyChiefName: armyChief.name,
      policeChiefId: policeChief.id,
      policeChiefName: policeChief.name,
      armyAreas,
      civilMilitaryTrust: TH26.round1(rng.float(56, 76)),
      policeTrust: TH26.round1(rng.float(44, 66)),
      greyCapitalIndex: TH26.round1(rng.float(36, 56)), // 0=clean, 100=rampant scam/grey money
      voluntaryConscriptionPassed: false,
      lastReshuffleYear: 2025,
      lastConscriptionYear: 2025,
      recentOps: []
    };
  }

  function isNpcUnhealthy(npc) {
    return !npc || !npc.alive || npc.retired || npc.disqualified;
  }

  function setFormerTitle(npc, formerTitle) {
    if (!npc) return;
    if (!String(npc.roleTitle || '').includes('อดีต')) {
      npc.roleTitle = formerTitle;
    }
  }

  function areaFallbackProvince(areaId) {
    return areaId === 'ARMY1' ? 'BKK' : areaId === 'ARMY2' ? 'NMA' : areaId === 'ARMY3' ? 'PLK' : 'NRT';
  }

  // R3-08: Self-heal any dead/retired/disqualified/missing security slot (0 RNG calls when all healthy!)
  function healSecuritySlots(world, rng, dt) {
    const sec = world.security;
    if (!sec) return;
    const polChief = world.npcById[sec.policeChiefId];
    const armyChief = world.npcById[sec.armyChiefId];
    const areas = Array.isArray(sec.armyAreas) ? sec.armyAreas : [];
    const needPol = isNpcUnhealthy(polChief);
    const needArmy = isNpcUnhealthy(armyChief);
    const badAreas = areas.filter((a) => a && isNpcUnhealthy(world.npcById[a.commanderId]));
    if (!needPol && !needArmy && badAreas.length === 0) return;

    const usedNames = new Set(world.npcs.map((n) => n.name));
    const pm = world.npcById[world.parliament.pmNpcId];
    const modCab = (world.parliament.cabinet || []).find((c) => c.ministryId === 'MOD');
    const modNpc = (modCab && world.npcById[modCab.ministerId]) || pm;

    if (needPol) {
      if (polChief) {
        polChief.retired = true;
        setFormerTitle(polChief, 'อดีต ผบ.ตร.');
      }
      const nm = TH26.genThaiName(rng, null, usedNames, 0.15);
      const newPol = {
        id: TH26.nextNpcId ? TH26.nextNpcId(world, 'NPC_POL') : ('NPC_POL_' + dt.year + '_' + world.tick),
        name: nm.name, gender: nm.gender, age: rng.int(55, 58),
        alive: true, roleType: 'SECURITY', roleTitle: 'ผู้บัญชาการตำรวจแห่งชาติ (ผบ.ตร. — ขึ้นตรงสำนักนายกฯ)',
        partyId: null, provinceId: 'BKK',
        mind: TH26.Mind.createMind(rng, rng.pick(['BUREAUCRAT', 'WATCHDOG'])),
        humanThought: `เข้ารับตำแหน่ง ผบ.ตร. คนใหม่แทนตำแหน่งว่าง ปี ${dt.beYear}`
      };
      if (TH26.CIVIL_SERVICE_GRADES) newPol.civilGrade = Object.assign({ key: 'MILITARY' }, TH26.CIVIL_SERVICE_GRADES.MILITARY);
      if (TH26.assignNetworkTag) TH26.assignNetworkTag(newPol, rng);
      if (TH26.makeAppMeta) newPol.appointment = TH26.makeAppMeta('นายกรัฐมนตรีเสนอชื่อ + ก.ตร. เห็นชอบ', 'แต่งตั้งทดแทนตำแหน่งว่างเร่งด่วน', 2, world.tick, pm, 'ระบบคุณธรรม/อาวุโส');
      world.npcs.push(newPol);
      world.npcById[newPol.id] = newPol;
      sec.policeChiefId = newPol.id;
      sec.policeChiefName = newPol.name;
    }

    if (needArmy) {
      if (armyChief) {
        armyChief.retired = true;
        setFormerTitle(armyChief, 'อดีต ผบ.ทบ.');
      }
      const nm = TH26.genThaiName(rng, null, usedNames, 0);
      const newArmy = {
        id: TH26.nextNpcId ? TH26.nextNpcId(world, 'NPC_ARMY') : ('NPC_ARMY_' + dt.year + '_' + world.tick),
        name: nm.name, gender: nm.gender, age: rng.int(56, 58),
        alive: true, roleType: 'SECURITY', roleTitle: 'ผู้บัญชาการทหารบก (ผบ.ทบ.)',
        partyId: null, provinceId: 'BKK',
        mind: TH26.Mind.createMind(rng, rng.pick(['BUREAUCRAT', 'TECHNOCRAT', 'WATCHDOG'])),
        humanThought: `รับตำแหน่ง ผบ.ทบ. คนใหม่แทนตำแหน่งว่าง ปี ${dt.beYear}`
      };
      if (TH26.CIVIL_SERVICE_GRADES) newArmy.civilGrade = Object.assign({ key: 'MILITARY' }, TH26.CIVIL_SERVICE_GRADES.MILITARY);
      if (TH26.assignNetworkTag) TH26.assignNetworkTag(newArmy, rng);
      if (TH26.makeAppMeta) newArmy.appointment = TH26.makeAppMeta('สภากลาโหม (รมว.กลาโหม + ผบ.เหล่าทัพ)', 'แต่งตั้งทดแทนตำแหน่งว่างตามสายบังคับบัญชา', 2, world.tick, modNpc, 'สายบังคับบัญชา/อาวุโส');
      world.npcs.push(newArmy);
      world.npcById[newArmy.id] = newArmy;
      sec.armyChiefId = newArmy.id;
      sec.armyChiefName = newArmy.name;
    }

    for (let i = 0; i < badAreas.length; i++) {
      const a = badAreas[i];
      const cmd = world.npcById[a.commanderId];
      if (cmd) {
        cmd.retired = true;
        setFormerTitle(cmd, `อดีตแม่ทัพ${a.name}`);
      }
      const nm = TH26.genThaiName(rng, null, usedNames, 0);
      const rep = {
        id: TH26.nextNpcId ? TH26.nextNpcId(world, `NPC_CMD_${a.id}`) : `NPC_CMD_${a.id}_${dt.year}_${world.tick}`,
        name: nm.name, gender: nm.gender, age: rng.int(54, 58),
        alive: true, roleType: 'SECURITY', roleTitle: `แม่ทัพ${a.name}`,
        partyId: null, provinceId: (cmd && cmd.provinceId) || areaFallbackProvince(a.id),
        mind: TH26.Mind.createMind(rng, rng.pick(['BUREAUCRAT', 'TECHNOCRAT', 'BAAN_YAI'])),
        humanThought: `รับหน้าที่ดูแล${a.focus}`
      };
      if (TH26.CIVIL_SERVICE_GRADES) rep.civilGrade = Object.assign({ key: 'MILITARY' }, TH26.CIVIL_SERVICE_GRADES.MILITARY);
      if (TH26.assignNetworkTag) TH26.assignNetworkTag(rep, rng);
      if (TH26.makeAppMeta) rep.appointment = TH26.makeAppMeta('ผบ.ทบ. เสนอ + สภากลาโหมอนุมัติ', 'แต่งตั้งทดแทนตำแหน่งว่างตามสายบังคับบัญชา', 2, world.tick, modNpc);
      world.npcs.push(rep);
      world.npcById[rep.id] = rep;
      a.commanderId = rep.id;
      a.commanderName = rep.name;
    }
  }

  function stepDeepInstitutionsMonthly(world, rng) {
    const sec = world.security;
    if (!sec) return;
    const dt = TH26.tickToDateObj(world.tick);

    // 0. R3-08: Self-heal any dead/retired/DQ security commanders immediately
    healSecuritySlots(world, rng, dt);

    // 1. Update regional border alert & grey capital drift
    const aseanBloc = world.external.blocs.find((b) => b.id === 'ASEAN');
    const borderPressure = aseanBloc ? Math.max(0, (75 - aseanBloc.relation) * 0.45) : 10;
    const greyTarget = TH26.clamp(
      48 + borderPressure * 0.6 - (world.corruption.transparencyIndex - 50) * 0.45 - (sec.policeTrust - 50) * 0.3,
      15, 90
    );
    sec.greyCapitalIndex = TH26.round1(TH26.clamp(sec.greyCapitalIndex * 0.86 + greyTarget * 0.14 + rng.float(-2.0, 2.5), 12, 94));
    const polTarget = TH26.clamp(48 + (world.corruption.transparencyIndex - 50) * 0.45 - (sec.greyCapitalIndex - 45) * 0.25, 24, 82);
    sec.policeTrust = TH26.round1(TH26.clamp(sec.policeTrust * 0.94 + polTarget * 0.06, 20, 92));

    if (Array.isArray(sec.armyAreas)) {
      for (let i = 0; i < sec.armyAreas.length; i++) {
        const a = sec.armyAreas[i];
        if (!a) continue;
        a.borderAlert = Math.round(TH26.clamp(a.borderAlert * 0.85 + (borderPressure + (a.id === 'ARMY4' ? 14 : 6)) * 0.15 + rng.float(-3, 4), 8, 92));
        a.securityScore = Math.round(TH26.clamp(a.securityScore * 0.90 + (85 - a.borderAlert * 0.35) * 0.10 + rng.float(-1.5, 1.5), 35, 95));
      }
    }

    // 2. APRIL CONSCRIPTION SEASON (ฤดูเกณฑ์ทหาร เม.ย. ทุกปี — impacts Youth approval!)
    if (dt.month === 4 && sec.lastConscriptionYear < dt.year && !sec.voluntaryConscriptionPassed) {
      sec.lastConscriptionYear = dt.year;
      const youth = world.society.groups.find((g) => g.id === 'youth');
      if (youth) youth.approval = TH26.round1(TH26.clamp(youth.approval - rng.float(2.0, 4.5), 10, 95));
      TH26.addChronicle(
        world, 'SOCIETY',
        `ฤดูตรวจเลือกทหารกองเกิน (เกณฑ์ทหาร) ประจำปี ${dt.beYear} — กระแสคนรุ่นใหม่ถกเดือด`,
        `ประเด็นระบบเกณฑ์ทหารกลับมาเป็นหัวข้อร้อนในโซเชียล กดดันความพอใจกลุ่มคนรุ่นใหม่และจุดกระแสผลักดันระบบสมัครใจ`,
        sec.armyChiefId, 'minor', 'วาระตรวจเลือกทหารประจำเดือนเมษายน'
      );
    }

    // 3. SEPTEMBER ANNUAL RESHUFFLE SEASON (ฤดูโผโยกย้ายทหาร-ตำรวจ ก.ย. ทุกปี!)
    if (dt.month === 9 && sec.lastReshuffleYear < dt.year) {
      sec.lastReshuffleYear = dt.year;
      runAnnualReshuffleSeason(world, rng, dt);
    }

    // 4. ANTI-SCAM & GREY CAPITAL OPERATION (ตร. + ปปง. + กอ.รมน. + แม่ทัพภาค)
    if (sec.greyCapitalIndex >= 34 && rng.chance(0.24)) {
      runBorderAndGreyCapitalOp(world, rng);
    }
  }

  function runAnnualReshuffleSeason(world, rng, dt) {
    const sec = world.security;
    const pm = world.npcById[world.parliament.pmNpcId];
    const modCab = world.parliament.cabinet.find((c) => c.ministryId === 'MOD');
    const modNpc = modCab ? world.npcById[modCab.ministerId] : pm;
    const polChief = world.npcById[sec.policeChiefId];
    const usedNames = new Set(world.npcs.map((n) => n.name));
    const isTermExpired = (npc) => !!(npc && npc.appointment && npc.appointment.termEndTick > 0 && world.tick >= npc.appointment.termEndTick);

    // Police Chief Retirement (mandatory civil/police/military retirement at age 60 or term expiry!)
    if (isNpcUnhealthy(polChief) || polChief.age >= 60 || isTermExpired(polChief)) {
      // Evaluate PM's Human Core decision FIRST so new chief's preset & selectionStyle match!
      const dec = TH26.Mind.evaluateOptions(world, pm, 'POLICE_RESHUFFLE', [
        { id: 'MERIT', label: 'เสนอแต่งตั้ง ผบ.ตร. ตามอาวุโสและผลงานสอบสวน', baseScore: 44, values: { justice: 1.2, order: 1.0 }, risk: 15 },
        { id: 'LOYALIST', label: 'ผลักดันสายใกล้ชิดฝ่ายการเมืองข้ามอาวุโส', baseScore: 34, values: { kin: 1.0 }, drives: { power: 1.3 }, risk: 45, corrupt: 55 }
      ], rng);
      const isPolMerit = dec.chosen.id === 'MERIT';
      if (polChief) {
        polChief.retired = true;
        setFormerTitle(polChief, 'อดีต ผบ.ตร. (เกษียณอายุราชการ)');
      }
      const nm = TH26.genThaiName(rng, null, usedNames, 0.15);
      const newPol = {
        id: TH26.nextNpcId ? TH26.nextNpcId(world, 'NPC_POL') : ('NPC_POL_' + dt.year + '_' + world.tick),
        name: nm.name, gender: nm.gender, age: rng.int(55, 58),
        alive: true, roleType: 'SECURITY', roleTitle: 'ผู้บัญชาการตำรวจแห่งชาติ (ผบ.ตร. — ขึ้นตรงสำนักนายกฯ)',
        partyId: null, provinceId: 'BKK',
        mind: TH26.Mind.createMind(rng, isPolMerit ? rng.pick(['BUREAUCRAT', 'WATCHDOG']) : rng.pick(['BAAN_YAI', 'BUREAUCRAT'])),
        humanThought: `เข้ารับตำแหน่ง ผบ.ตร. คนใหม่ตามมติ ก.ตร. ปี ${dt.beYear}`
      };
      if (TH26.CIVIL_SERVICE_GRADES) newPol.civilGrade = Object.assign({ key: 'MILITARY' }, TH26.CIVIL_SERVICE_GRADES.MILITARY);
      if (TH26.assignNetworkTag) TH26.assignNetworkTag(newPol, rng);
      if (TH26.makeAppMeta) newPol.appointment = TH26.makeAppMeta('นายกรัฐมนตรีเสนอชื่อ + ก.ตร. เห็นชอบ', 'โผ ก.ตร. ประจำปี (เกษียณอายุ 60 ปี)', 2, world.tick, pm, isPolMerit ? 'ระบบคุณธรรม/อาวุโส' : 'สายตรงการเมือง/ข้ามอาวุโส');
      world.npcs.push(newPol);
      world.npcById[newPol.id] = newPol;
      sec.policeChiefId = newPol.id;
      sec.policeChiefName = newPol.name;

      if (dec.chosen.id === 'MERIT') {
        sec.policeTrust = TH26.round1(TH26.clamp(sec.policeTrust + 5, 20, 92));
        TH26.addChronicle(world, 'POLITICS', `โผ ก.ตร. ปี ${dt.beYear}: แต่งตั้ง ${newPol.name} เป็น ผบ.ตร. คนใหม่ตามระบบอาวุโส`, `${pm ? pm.name : 'นายกฯ'} หนุนระบบคุณธรรม (${dec.reasonTh}) ช่วยยกระดับความเชื่อมั่นสำนักงานตำรวจแห่งชาติ`, newPol.id, 'major', 'วาระเกษียณอายุราชการ 60 ปี เดือนกันยายน');
      } else {
        sec.policeTrust = TH26.round1(TH26.clamp(sec.policeTrust - 6, 20, 92));
        world.parliament.govStability = TH26.round1(TH26.clamp(world.parliament.govStability - 3, 8, 96));
        TH26.addChronicle(world, 'POLITICS', `ดราม่าโผ ก.ตร. ปี ${dt.beYear}! แต่งตั้ง ${newPol.name} ข้ามอาวุโสขึ้นเป็น ผบ.ตร.`, `ฝ่ายการเมืองแทรกแซงโผตำรวจ (${dec.reasonTh}) เกิดแรงกระเพื่อมในวงการสีกากีและสังคม`, newPol.id, 'major', 'การแทรกแซงโผแต่งตั้ง ผบ.ตร. ประจำปี');
      }
    }

    // Army Chief & Regional Commanders Retirement at age 60 or term expiry
    const armyChief = world.npcById[sec.armyChiefId];
    if (isNpcUnhealthy(armyChief) || armyChief.age >= 60 || isTermExpired(armyChief)) {
      const dec = TH26.Mind.evaluateOptions(world, modNpc, 'MILITARY_RESHUFFLE', [
        { id: 'CONSENSUS', label: 'เห็นชอบโผสภากลาโหมตามสายบังคับบัญชาอย่างลงตัว', baseScore: 46, values: { order: 1.3 }, risk: 12 },
        { id: 'CLASH', label: 'พยายามปรับเปลี่ยนชื่อในโผกลาโหมให้สอดคล้องนโยบายรัฐบาล', baseScore: 34, values: { ideology: 1.0, autonomy: 1.0 }, drives: { power: 1.1 }, reform: 0.9, boldness: 0.9, risk: 36 }
      ], rng);
      const isConsensus = dec.chosen.id === 'CONSENSUS';
      if (armyChief) {
        armyChief.retired = true;
        setFormerTitle(armyChief, 'อดีต ผบ.ทบ. (เกษียณอายุราชการ)');
      }
      const nm = TH26.genThaiName(rng, null, usedNames, 0);
      const newArmy = {
        id: TH26.nextNpcId ? TH26.nextNpcId(world, 'NPC_ARMY') : ('NPC_ARMY_' + dt.year + '_' + world.tick),
        name: nm.name, gender: nm.gender, age: rng.int(56, 58),
        alive: true, roleType: 'SECURITY', roleTitle: 'ผู้บัญชาการทหารบก (ผบ.ทบ.)',
        partyId: null, provinceId: 'BKK',
        mind: TH26.Mind.createMind(rng, isConsensus ? rng.pick(['BUREAUCRAT', 'TECHNOCRAT', 'WATCHDOG']) : rng.pick(['BUREAUCRAT', 'REFORMER', 'TECHNOCRAT'])),
        humanThought: `รับตำแหน่ง ผบ.ทบ. คนใหม่ตามโผกลาโหมปี ${dt.beYear}`
      };
      if (TH26.CIVIL_SERVICE_GRADES) newArmy.civilGrade = Object.assign({ key: 'MILITARY' }, TH26.CIVIL_SERVICE_GRADES.MILITARY);
      if (TH26.assignNetworkTag) TH26.assignNetworkTag(newArmy, rng);
      if (TH26.makeAppMeta) newArmy.appointment = TH26.makeAppMeta('สภากลาโหม (รมว.กลาโหม + ผบ.เหล่าทัพ)', 'โผแต่งตั้งโยกย้ายประจำปีเดือนกันยายน (เกษียณอายุ 60 ปี)', 2, world.tick, modNpc, isConsensus ? 'สายบังคับบัญชา/อาวุโส' : 'สายตรง/ปรับโผกลาโหม');
      world.npcs.push(newArmy);
      world.npcById[newArmy.id] = newArmy;
      sec.armyChiefId = newArmy.id;
      sec.armyChiefName = newArmy.name;

      if (dec.chosen.id === 'CLASH') {
        sec.civilMilitaryTrust = TH26.round1(TH26.clamp(sec.civilMilitaryTrust - 8, 25, 95));
        world.parliament.govStability = TH26.round1(TH26.clamp(world.parliament.govStability - 4, 8, 96));
        TH26.addChronicle(world, 'POLITICS', `โผทหารปี ${dt.beYear} ตึงเครียด! รมว.กลาโหมงัดข้อสภากลาโหมก่อนเคาะชื่อ ${newArmy.name}`, `เกิดแรงเสียดทานในการจัดโผ ผบ.ทบ. (${dec.reasonTh}) กดดันความเชื่อใจระหว่างรัฐบาลพลเรือนกับกองทัพ`, newArmy.id, 'major', 'ความขัดแย้งในโผโยกย้ายประจำปี');
      } else {
        sec.civilMilitaryTrust = TH26.round1(TH26.clamp(sec.civilMilitaryTrust + 3, 25, 95));
        TH26.addChronicle(world, 'POLITICS', `โผกลาโหมปี ${dt.beYear} ราบรื่น: ${newArmy.name} ขึ้นดำรงตำแหน่ง ผบ.ทบ. คนใหม่`, `สภากลาโหมและรัฐบาลเห็นพ้องจัดโผตามวาระเกษียณอายุราชการ (${dec.reasonTh})`, newArmy.id, 'minor', 'วาระเกษียณอายุราชการ 60 ปี');
      }
    }

    // Rotate any Army Area Commander aged >= 60
    if (Array.isArray(sec.armyAreas)) {
      for (let i = 0; i < sec.armyAreas.length; i++) {
        const a = sec.armyAreas[i];
        if (!a) continue;
        const cmd = world.npcById[a.commanderId];
        if (isNpcUnhealthy(cmd) || cmd.age >= 60 || isTermExpired(cmd)) {
          if (cmd) {
            cmd.retired = true;
            setFormerTitle(cmd, `อดีตแม่ทัพ${a.name} (เกษียณ)`);
          }
          const nm = TH26.genThaiName(rng, null, usedNames, 0);
          const rep = {
            id: TH26.nextNpcId ? TH26.nextNpcId(world, `NPC_CMD_${a.id}`) : `NPC_CMD_${a.id}_${dt.year}_${world.tick}`,
            name: nm.name, gender: nm.gender, age: rng.int(54, 58),
            alive: true, roleType: 'SECURITY', roleTitle: `แม่ทัพ${a.name}`,
            partyId: null, provinceId: (cmd && cmd.provinceId) || areaFallbackProvince(a.id),
            mind: TH26.Mind.createMind(rng, rng.pick(['BUREAUCRAT', 'TECHNOCRAT', 'BAAN_YAI'])),
            humanThought: `รับหน้าที่ดูแล${a.focus}`
          };
          if (TH26.CIVIL_SERVICE_GRADES) rep.civilGrade = Object.assign({ key: 'MILITARY' }, TH26.CIVIL_SERVICE_GRADES.MILITARY);
          if (TH26.assignNetworkTag) TH26.assignNetworkTag(rep, rng);
          if (TH26.makeAppMeta) rep.appointment = TH26.makeAppMeta('ผบ.ทบ. เสนอ + สภากลาโหมอนุมัติ', 'โผแต่งตั้งโยกย้ายกองทัพบกประจำปีเดือนกันยายน (เกษียณอายุ 60 ปี)', 2, world.tick, modNpc);
          world.npcs.push(rep);
          world.npcById[rep.id] = rep;
          a.commanderId = rep.id;
          a.commanderName = rep.name;
        }
      }
    }
  }

  function runBorderAndGreyCapitalOp(world, rng) {
    const sec = world.security;
    if (!sec || !Array.isArray(sec.armyAreas) || !sec.armyAreas.length) return;
    const area = rng.pick(sec.armyAreas);
    if (!area) return;
    const polChief = world.npcById[sec.policeChiefId];
    const cmd = world.npcById[area.commanderId];
    const actor = rng.chance(0.55) ? polChief : cmd;
    if (!actor || !actor.alive || !actor.mind) return;

    const dec = TH26.Mind.evaluateOptions(world, actor, 'GREY_CAPITAL_OP', [
      {
        id: 'CRACKDOWN_SCAM',
        label: `สนธิกำลัง กอ.รมน.-ตร.-ปปง. ทลายเครือข่ายสแกมเมอร์และทุนสีเทาพื้นที่${area.name}`,
        baseScore: 46 + world.corruption.transparencyIndex * 0.2,
        values: { justice: 1.3, order: 1.1, legacy: 0.9 },
        drives: { honor: 1.1 },
        risk: 22
      },
      {
        id: 'LOOK_AWAY',
        label: 'หลับตาข้างหนึ่งรับส่วยชายแดนและบัญชีม้า',
        baseScore: 22 + sec.greyCapitalIndex * 0.25,
        values: { prosperity: 0.8, kin: 0.7 },
        drives: { wealth: 1.5 },
        risk: 55,
        corrupt: 80,
        redLine: 'NEVER_TAKE_KICKBACK'
      }
    ], rng);

    const dt = TH26.tickToDateObj(world.tick);
    if (dec.chosen.id === 'CRACKDOWN_SCAM') {
      const seizedM = rng.int(80, 650);
      sec.greyCapitalIndex = TH26.round1(TH26.clamp(sec.greyCapitalIndex - rng.float(4, 9), 12, 94));
      sec.policeTrust = TH26.round1(TH26.clamp(sec.policeTrust + 3, 20, 92));
      world.external.tourismIndex = TH26.round1(TH26.clamp(world.external.tourismIndex + 2.5, 48, 160));
      if (!Array.isArray(sec.recentOps)) sec.recentOps = [];
      sec.recentOps.unshift({ type: 'CRACKDOWN', dateTh: dt.th, area: area.name, actorName: actor.name, summary: `ทลายทุนสีเทา/สแกมเมอร์ ยึดทรัพย์ ${seizedM} ล้านบาท` });
      if (sec.recentOps.length > 12) sec.recentOps.length = 12;
      TH26.addChronicle(
        world, 'SOCIETY',
        `ปฏิบัติการทลายทุนสีเทา! ${actor.name} สนธิกำลัง ปปง. ยึดทรัพย์แก๊งสแกมเมอร์ ${seizedM} ล้าน`,
        `ปฏิบัติการในพื้นที่${area.name} (${dec.reasonTh}) ลดดัชนีทุนสีเทาลงเหลือ ${sec.greyCapitalIndex} และหนุนความเชื่อมั่นนักท่องเที่ยว`,
        actor.id, 'major', `ดัชนีทุนสีเทาพุ่งสูง (${sec.greyCapitalIndex}/100)`
      );
    } else {
      // Leaves an Audit Trail for AMLO (ปปง.) / NACC (ป.ป.ช.)!
      const bribeM = rng.int(25, 140);
      sec.greyCapitalIndex = TH26.round1(TH26.clamp(sec.greyCapitalIndex + 4, 12, 94));
      TH26.Mind.injectAffect(actor, { integrityScar: 8, paranoia: 7 });
      const pushTrail = TH26.pushAuditTrailCapped || ((w, t) => { w.corruption.auditTrails.push(t); if (w.corruption.auditTrails.length > 35) w.corruption.auditTrails.shift(); });
      pushTrail(world, {
        id: 'TRL_GREY_' + world.tick + '_' + rng.int(10, 99),
        tick: world.tick,
        dateTh: dt.th,
        scope: 'SECURITY',
        ministryId: 'PMO',
        ministryShort: 'ส่วยชายแดน/ทุนสีเทา',
        ministerId: actor.id,
        ministerName: actor.name,
        partyId: null,
        corpId: null,
        corpTicker: null,
        projectTitle: `ขบวนการส่วยทุนสีเทาและบัญชีม้าพื้นที่${area.name}`,
        amountM: bribeM,
        evidenceStrength: rng.int(50, 90),
        exposed: false
      });
    }
  }

  TH26.ARMY_AREAS_TEMPLATE = ARMY_AREAS_TEMPLATE;
  TH26.getProvinceArmyArea = getProvinceArmyArea;
  TH26.initDeepInstitutions = initDeepInstitutions;
  TH26.stepDeepInstitutionsMonthly = stepDeepInstitutionsMonthly;
  TH26.runBorderAndGreyCapitalOp = runBorderAndGreyCapitalOp;
})(typeof window !== 'undefined' ? window : globalThis);
