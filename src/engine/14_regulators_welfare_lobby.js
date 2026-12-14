// ============================================================================
// 14_regulators_welfare_lobby.js — Economic Regulators (NBTC, ERC, TCCT) +
// NHRC, JSCCIB Private Lobby (กกร. 3 สถาบัน), Public Welfare Funds
// (NHSO บัตรทอง 30 บาท & SSO ประกันสังคม) & Consumer Council (TCC)
// Every single chief carries full Appointment Provenance ("ใครแต่งตั้ง / ที่มา")!
// ============================================================================
(function (root) {
  'use strict';

  const TH26 = (root.TH26 = root.TH26 || {});

  const REG_SPECS = [
    {
      id: 'NBTC', name: 'กสทช. (กิจการกระจายเสียง โทรทัศน์ และโทรคมนาคม)',
      roleTitle: 'ประธาน กสทช.',
      appointedBy: 'คณะกรรมการสรรหา + วุฒิสภา (สว.) เห็นชอบ',
      processTh: 'สรรหาผู้เชี่ยวชาญ 7 ด้านและให้วุฒิสภาลงมติเห็นชอบ (วาระ 6 ปี)',
      termYears: 6, focus: 'คลื่นความถี่ 5G ค่าบริการมือถือ และดีลควบรวมโทรคมนาคม'
    },
    {
      id: 'ERC', name: 'กกพ. (คณะกรรมการกำกับกิจการพลังงาน)',
      roleTitle: 'ประธาน กกพ.',
      appointedBy: 'คณะกรรมการสรรหา (ก.พลังงาน) + ครม. เห็นชอบ',
      processTh: 'สรรหาผู้ทรงคุณวุฒิด้านพลังงานเสนอ รมว.พลังงาน และ ครม. อนุมัติ (วาระ 6 ปี)',
      termYears: 6, focus: 'กำหนดอัตราค่าไฟฟ้า Ft ทุก 4 เดือน และโควตาโรงไฟฟ้าพลังงานสะอาด'
    },
    {
      id: 'TCCT', name: 'กขค. (คณะกรรมการการแข่งขันทางการค้า)',
      roleTitle: 'ประธาน กขค.',
      appointedBy: 'คณะกรรมการสรรหา + ครม. เห็นชอบ',
      processTh: 'สรรหาโดยปลัดกระทรวงหลักและภาคเอกชน เสนอ ครม. อนุมัติ (วาระ 4 ปี)',
      termYears: 4, focus: 'กำกับการผูกขาดทางธุรกิจและพิจารณาดีลควบรวมทุนใหญ่'
    },
    {
      id: 'NHRC', name: 'กสม. (คณะกรรมการสิทธิมนุษยชนแห่งชาติ)',
      roleTitle: 'ประธาน กสม.',
      appointedBy: 'คณะกรรมการสรรหา + วุฒิสภา (สว.) เห็นชอบ',
      processTh: 'องค์กรอิสระตามรัฐธรรมนูญ สรรหาและให้วุฒิสภาลงมติเห็นชอบ (วาระ 7 ปี)',
      termYears: 7, focus: 'ตรวจสอบสิทธิพลเมือง สิทธิชุมนุม และผลกระทบสิ่งแวดล้อมชุมชน'
    }
  ];

  const LOBBY_SPECS = [
    { id: 'TCC_CHAMBER', name: 'สภาหอการค้าแห่งประเทศไทย', roleTitle: 'ประธานสภาหอการค้าไทย', appointedBy: 'สมาชิกหอการค้าทั่วประเทศเลือกตั้ง', processTh: 'เลือกตั้งโดยสมาชิกภาคธุรกิจและการค้าทั่วประเทศ (วาระ 2 ปี อิสระจากรัฐ)' },
    { id: 'FTI', name: 'สภาอุตสาหกรรมแห่งประเทศไทย (ส.อ.ท.)', roleTitle: 'ประธาน ส.อ.ท.', appointedBy: 'สมาชิกผู้ประกอบการอุตสาหกรรมเลือกตั้ง', processTh: 'เลือกตั้งโดยกลุ่มอุตสาหกรรมและสภาอุตสาหกรรมจังหวัดทั่วประเทศ (วาระ 2 ปี)' },
    { id: 'TBA', name: 'สมาคมธนาคารไทย', roleTitle: 'ประธานสมาคมธนาคารไทย', appointedBy: 'ที่ประชุมธนาคารพาณิชย์สมาชิกลงมติเลือก', processTh: 'คัดเลือกจากผู้บริหารสูงสุดธนาคารพาณิชย์ไทย (วาระ 2 ปี)' },
    { id: 'CONSUMER_COUNCIL', name: 'สภาองค์กรของผู้บริโภค', roleTitle: 'ประธานสภาองค์กรของผู้บริโภค', appointedBy: 'เครือข่ายองค์กรผู้บริโภคทั่วประเทศเลือกตั้ง', processTh: 'เลือกตั้งโดยองค์กรผู้บริโภคระดับจังหวัดตาม พ.ร.บ. จัดตั้งสภาองค์กรของผู้บริโภค' }
  ];

  function initRegulatorsAndWelfare(rng, npcs, npcById, usedNames) {
    // 1. 4 Regulators & NHRC
    const regulators = REG_SPECS.map((r) => {
      const nm = TH26.genThaiName(rng, null, usedNames);
      const id = 'NPC_REG_' + r.id;
      const npc = {
        id,
        name: nm.name,
        gender: nm.gender,
        age: rng.int(50, 62),
        alive: true,
        roleType: 'BOT_REG',
        roleTitle: r.roleTitle,
        partyId: null,
        provinceId: 'BKK',
        civilGrade: TH26.CIVIL_SERVICE_GRADES ? Object.assign({ key: 'INDEPENDENT' }, TH26.CIVIL_SERVICE_GRADES.INDEPENDENT) : null,
        appointment: TH26.makeAppMeta(r.appointedBy, r.processTh, r.termYears, 0),
        mind: TH26.Mind.createMind(rng, rng.pick(['TECHNOCRAT', 'WATCHDOG', 'BUREAUCRAT'])),
        humanThought: `กำกับดูแล${r.focus}ให้เป็นธรรมและโปร่งใส`
      };
      if (TH26.assignNetworkTag) TH26.assignNetworkTag(npc, rng);
      npcs.push(npc);
      npcById[npc.id] = npc;
      return {
        id: r.id,
        name: r.name,
        chiefId: id,
        chiefName: nm.name,
        appointedBy: r.appointedBy,
        focus: r.focus,
        credibility: rng.int(52, 76)
      };
    });

    // 2. JSCCIB (กกร.) + Consumer Council
    const lobbies = LOBBY_SPECS.map((lb) => {
      const nm = TH26.genThaiName(rng, null, usedNames);
      const id = 'NPC_LBY_' + lb.id;
      const npc = {
        id,
        name: nm.name,
        gender: nm.gender,
        age: rng.int(48, 64),
        alive: true,
        roleType: 'TYCOON',
        roleTitle: lb.roleTitle,
        partyId: null,
        provinceId: 'BKK',
        appointment: TH26.makeAppMeta(lb.appointedBy, lb.processTh, 2, 0),
        mind: TH26.Mind.createMind(rng, lb.id === 'CONSUMER_COUNCIL' ? 'REFORMER' : rng.pick(['TYCOON', 'TECHNOCRAT'])),
        humanThought: `ผลักดันข้อเสนอของ${lb.name}ต่อรัฐบาลและสาธารณชน`
      };
      npcs.push(npc);
      npcById[npc.id] = npc;
      return {
        id: lb.id,
        name: lb.name,
        chiefId: id,
        chiefName: nm.name,
        appointedBy: lb.appointedBy
      };
    });

    // 3. Public Welfare Giants: NHSO (บัตรทอง 30 บาท) & SSO (ประกันสังคม 2.5 ล้านล้าน)
    const nhsoNm = TH26.genThaiName(rng, null, usedNames);
    const nhsoNpc = {
      id: 'NPC_WEL_NHSO',
      name: nhsoNm.name,
      gender: nhsoNm.gender,
      age: rng.int(48, 58),
      alive: true,
      roleType: 'BUREAUCRAT',
      roleTitle: 'เลขาธิการ สปสช. (กองทุนบัตรทอง 30 บาท)',
      partyId: null,
      provinceId: 'BKK',
      civilGrade: TH26.CIVIL_SERVICE_GRADES ? Object.assign({ key: 'S2_C10' }, TH26.CIVIL_SERVICE_GRADES.S2_C10) : null,
      appointment: TH26.makeAppMeta(
        'บอร์ด สปสช. (รมว.สาธารณสุขเป็นประธาน) คัดเลือก',
        'คัดเลือกโดยคณะกรรมการหลักประกันสุขภาพแห่งชาติ (วาระ 4 ปี)',
        4, 0
      ),
      mind: TH26.Mind.createMind(rng, rng.pick(['TECHNOCRAT', 'REFORMER', 'BUREAUCRAT'])),
      humanThought: 'ดูแลงบเหมาจ่ายรายหัวบัตรทอง 30 บาทและสภาพคล่องโรงพยาบาลรัฐทั่วประเทศ'
    };
    if (TH26.assignNetworkTag) TH26.assignNetworkTag(nhsoNpc, rng);
    npcs.push(nhsoNpc);
    npcById[nhsoNpc.id] = nhsoNpc;

    const ssoNm = TH26.genThaiName(rng, null, usedNames);
    const ssoNpc = {
      id: 'NPC_WEL_SSO',
      name: ssoNm.name,
      gender: ssoNm.gender,
      age: rng.int(50, 58),
      alive: true,
      roleType: 'BUREAUCRAT',
      roleTitle: 'เลขาธิการสำนักงานประกันสังคม (สปส.)',
      partyId: null,
      provinceId: 'BKK',
      civilGrade: TH26.CIVIL_SERVICE_GRADES ? Object.assign({ key: 'S2_C10' }, TH26.CIVIL_SERVICE_GRADES.S2_C10) : null,
      appointment: TH26.makeAppMeta(
        'รมว.แรงงานเสนอ ครม. + ทำงานร่วมบอร์ด 3 ฝ่าย (รัฐ-นายจ้าง-ผู้ประกันตนเลือกตั้ง)',
        'หัวหน้าส่วนราชการสังกัด ก.แรงงาน บริหารกองทุนภายใต้บอร์ดประกันสังคมที่มาจากการเลือกตั้งผู้ประกันตน',
        4, 0
      ),
      mind: TH26.Mind.createMind(rng, rng.pick(['BUREAUCRAT', 'TECHNOCRAT', 'WATCHDOG'])),
      humanThought: 'บริหารกองทุนประกันสังคม 2.5 ล้านล้านบาทให้มั่นคงรับสังคมสูงวัย'
    };
    if (TH26.assignNetworkTag) TH26.assignNetworkTag(ssoNpc, rng);
    npcs.push(ssoNpc);
    npcById[ssoNpc.id] = ssoNpc;

    return {
      regulators,
      lobbies,
      welfare: {
        nhsoChiefId: nhsoNpc.id,
        nhsoChiefName: nhsoNpc.name,
        nhsoHospitalLiquidity: TH26.round1(rng.float(58, 76)), // < 42 = Hospital Cash Crunch!
        ssoChiefId: ssoNpc.id,
        ssoChiefName: ssoNpc.name,
        ssoFundTrillionThb: TH26.round2(rng.float(2.45, 2.65)),
        ssoReturnPct: TH26.round2(rng.float(2.4, 3.8))
      },
      recentMergerRulings: []
    };
  }

  // Big Corp Merger Antitrust Review (กขค. / กสทช. vs สภาผู้บริโภค!)
  function runMergerAntitrustReview(world, rng) {
    const rw = world.regulatorsState;
    if (!rw || !Array.isArray(rw.regulators)) return;
    if (!Array.isArray(rw.recentMergerRulings)) rw.recentMergerRulings = [];
    const tcct = rw.regulators.find((r) => r && r.id === 'TCCT');
    const nbtc = rw.regulators.find((r) => r && r.id === 'NBTC');
    const reg = rng.chance(0.82) ? tcct : nbtc;
    const chief = reg ? world.npcById[reg.chiefId] : null;
    if (!chief || !chief.mind) return;

    // BUG-11: NBTC (กสทช.) regulates TECH/telecom; TCCT (กขค.) regulates all other sectors
    const sectorCorps = reg.id === 'NBTC'
      ? world.economy.corporations.filter((c) => c.sectorId === 'TECH')
      : world.economy.corporations.filter((c) => c.sectorId !== 'TECH');
    const corp = rng.pick(sectorCorps.length ? sectorCorps : world.economy.corporations);
    const dt = TH26.tickToDateObj(world.tick);
    const dec = TH26.Mind.evaluateOptions(world, chief, 'ANTITRUST_MERGER', [
      { id: 'BLOCK', label: 'สั่งเบรกดีลควบรวม ป้องกันการผูกขาดตลาดและคุ้มครองผู้บริโภค', baseScore: 42, values: { justice: 1.4, autonomy: 0.9, legacy: 0.7 }, drives: { honor: 0.9 }, risk: 24 },
      { id: 'APPROVE_COND', label: 'อนุมัติควบรวมแบบมีเงื่อนไข หนุนทุนไทยแข่งขันระดับภูมิภาค', baseScore: 34, values: { prosperity: 1.2, order: 0.7 }, drives: { wealth: 0.8 }, risk: 30, corrupt: 46, redLine: 'NEVER_SELL_PUBLIC_ASSET' }
    ], rng);

    if (dec.chosen.id === 'BLOCK') {
      reg.credibility = Math.min(95, reg.credibility + 4);
      if (corp) corp.scandalPenalty += 0.015;
      const midG = world.society.groups.find((g) => g.id === 'middle');
      if (midG) midG.approval = TH26.round1(TH26.clamp(midG.approval + 2, 10, 95));
      rw.recentMergerRulings.unshift({ dateTh: dt.th, agency: reg.id, summary: `สั่งเบรกดีลควบรวมของ ${corp ? corp.name : 'ทุนใหญ่'} ป้องกันผูกขาด` });
      TH26.addChronicle(
        world, 'ECONOMY',
        `${reg.id === 'NBTC' ? 'กสทช.' : 'กขค.'} สั่งเบรกดีลควบรวมยักษ์ของ ${corp ? corp.name : 'กลุ่มทุนใหญ่'}!`,
        `${chief.name} ชี้เสี่ยงเกิดอำนาจเหนือตลาดและกระทบค่าครองชีพประชาชน (${dec.reasonTh}) สภาผู้บริโภคชื่นชมเต็มที่`,
        chief.id, 'major', 'การพิจารณาดีลควบรวมธุรกิจขนาดใหญ่ตามกฎหมายแข่งขันทางการค้า'
      );
    } else {
      reg.credibility = Math.max(25, reg.credibility - 5);
      if (corp) corp.govContractBoost += 0.018;
      world.economy.inflationPct = TH26.round2(TH26.clamp(world.economy.inflationPct + 0.12, -1, 10));
      rw.recentMergerRulings.unshift({ dateTh: dt.th, agency: reg.id, summary: `อนุมัติควบรวมแบบมีเงื่อนไขให้ ${corp ? corp.name : 'ทุนใหญ่'} — สภาผู้บริโภคค้านหนัก` });
      const consumerLby = Array.isArray(rw.lobbies) ? rw.lobbies.find((l) => l && l.id === 'CONSUMER_COUNCIL') : null;
      TH26.addChronicle(
        world, 'ECONOMY',
        `เสียงแตก! ${reg.id === 'NBTC' ? 'กสทช.' : 'กขค.'} ไฟเขียวดีลควบรวม ${corp ? corp.name : 'กลุ่มทุนใหญ่'} แบบมีเงื่อนไข`,
        `ราคาหุ้น ${corp ? corp.ticker : ''} พุ่งรับข่าว (${dec.reasonTh}) แต่${consumerLby ? consumerLby.chiefName + ' (สภาองค์กรของผู้บริโภค)' : 'สภาองค์กรของผู้บริโภค'} เตรียมยื่นฟ้องศาลปกครองค้านการผูกขาด`,
        consumerLby ? consumerLby.chiefId : chief.id, 'major', 'ดีลควบรวมกิจการขนาดใหญ่ในตลาดโทรคมนาคม/ค้าปลีก'
      );
    }
    if (rw.recentMergerRulings.length > 12) rw.recentMergerRulings.length = 12;
  }

  // NHSO (บัตรทอง 30 บาท) Hospital Cash Crunch Trigger with 360-day cooldown + Emergency Central Budget Relief
  function triggerNhsoHospitalCrunch(world) {
    const rw = world.regulatorsState;
    if (!rw || !rw.welfare) return;
    rw.welfare.lastNhsoCrunchTick = world.tick;
    // R3-18: Strictly guaranteed net -8% drop even below 36% (zero sign inversion!)
    rw.welfare.nhsoHospitalLiquidity = TH26.round1(TH26.clamp(rw.welfare.nhsoHospitalLiquidity - 8, 22, 72));
    const eldG = world.society.groups.find((g) => g.id === 'elderly');
    const labG = world.society.groups.find((g) => g.id === 'labor');
    if (eldG) eldG.approval = TH26.round1(TH26.clamp(eldG.approval - 4, 10, 95));
    if (labG) labG.approval = TH26.round1(TH26.clamp(labG.approval - 3, 10, 95));
    TH26.addPublicDebtDelta(world, 0.22);
    TH26.addChronicle(
      world, 'SOCIETY',
      `วิกฤตงบบัตรทอง 30 บาท! โรงพยาบาลรัฐขาดสภาพคล่อง — ครม. อนุมัติงบกลางอุ้มด่วน (${rw.welfare.nhsoHospitalLiquidity}%)`,
      `เลขาธิการ สปสช. ${rw.welfare.nhsoChiefName} เร่งของบกลางพยุง รพ.รัฐ หลังจำนวนผู้ป่วยสูงวัยพุ่งเกินงบเหมาจ่ายรายหัว`,
      rw.welfare.nhsoChiefId, 'major', 'แรงกดดันสังคมสูงวัยทำให้ค่าใช้จ่ายสาธารณสุขโตเร็วกว่างบประมาณ'
    );
  }

  function stepRegulatorsAndWelfareMonthly(world, rng) {
    const rw = world.regulatorsState;
    if (!rw) return;
    const eco = world.economy;
    const cl = world.clusters;

    // 1. Update NHSO Hospital Liquidity (R2-04: wires policyRegimes agingRelief into NHSO & SSO!)
    const sovAgingRelief = (TH26.Sovereign && TH26.Sovereign.getEffects) ? (TH26.Sovereign.getEffects(world).agingRelief || 0) : 0;
    const aging = Math.max(15, (cl ? cl.agingWorkforceStrain : 40) - sovAgingRelief);
    const healthDev = eco.development.health || 62;
    if (rw.welfare) {
      const liqTarget = TH26.clamp(82 - aging * 0.55 + (healthDev - 55) * 0.45, 28, 92);
      rw.welfare.nhsoHospitalLiquidity = TH26.round1(rw.welfare.nhsoHospitalLiquidity * 0.85 + liqTarget * 0.15 + rng.float(-1.8, 1.8));
      if (rw.welfare.nhsoHospitalLiquidity < 46 && (world.tick - (rw.welfare.lastNhsoCrunchTick || -999)) >= 360 && rng.chance(0.28)) {
        triggerNhsoHospitalCrunch(world);
      }

      // 2. R3-18: Update SSO Pension Fund (2.5T+ THB) mixing Sovereign 10Y Bond Yield (65%) + SET Equity Return (35%)
      const bondY = (world.sovereign && Number.isFinite(world.sovereign.bondYield10YPct)) ? world.sovereign.bondYield10YPct : 2.6;
      const eqRet = 3.2 + (eco.setIndex - 1350) * 0.0018;
      rw.welfare.ssoReturnPct = TH26.round2(TH26.clamp(bondY * 0.65 + eqRet * 0.35 + rng.float(-0.5, 0.6), -1.0, 8.0));
      const ssoMonthlyFactor = 1 + 0.0012 + (rw.welfare.ssoReturnPct / 1200) - Math.max(0, aging - 38) * 0.00016;
      rw.welfare.ssoFundTrillionThb = Math.round(TH26.clamp(rw.welfare.ssoFundTrillionThb * ssoMonthlyFactor, 1.6, 6.5) * 10000) / 10000;
      if (rw.welfare.ssoFundTrillionThb < 1.95 && (world.tick - (rw.welfare.lastSsoWarnTick || -999)) >= 720) {
        rw.welfare.lastSsoWarnTick = world.tick;
        TH26.addChronicle(
          world, 'ECONOMY',
          `เตือนภัยกองทุนประกันสังคม! สินทรัพย์ สปส. ลดลงเหลือ ${rw.welfare.ssoFundTrillionThb.toFixed(2)} ล้านล้าน`,
          `เลขาธิการ สปส. ${rw.welfare.ssoChiefName} เตือนแรงกดดันสังคมสูงวัยกระทบเสถียรภาพกองทุนระยะยาว`,
          rw.welfare.ssoChiefId, 'major', 'ผู้สูงอายุรับบำนาญเพิ่มเร็วกว่าเงินสมทบและผลตอบแทนการลงทุน'
        );
      }
    }

    // 3. Occasional Merger Antitrust Review (กขค. / กสทช.)
    if (rng.chance(0.11)) {
      runMergerAntitrustReview(world, rng);
    }

    // 4. JSCCIB (กกร. 3 สถาบันเอกชน) Lobby Pressure when Ft high or SME weak -> real SME/stability/BOT feedback
    if (Array.isArray(rw.lobbies) && rw.lobbies.length && (eco.smeHealth < 48 || (cl && cl.ftRateBaht > 4.45)) && rng.chance(0.22)) {
      const lby = rng.pick(rw.lobbies.slice(0, 3));
      if (lby) {
        const smeG = world.society && world.society.groups && world.society.groups.find((g) => g.id === 'sme');
        if (smeG) smeG.approval = TH26.round1(TH26.clamp(smeG.approval - 1.2, 10, 95));
        if (world.parliament) world.parliament.govStability = TH26.round1(TH26.clamp(world.parliament.govStability - 0.8, 8, 96));
        if (world.pillars && world.pillars.bot) {
          world.pillars.bot.mofTension = TH26.round1(TH26.clamp(world.pillars.bot.mofTension + 1.5, 5, 95));
        }
        TH26.addChronicle(
          world, 'ECONOMY',
          `กกร. ออกแถลงการณ์ร่วม! ${lby.name} จี้รัฐบาลตรึงค่าไฟ Ft และออกมาตรการอุ้ม SME ด่วน`,
          `${lby.chiefName} เตือนต้นทุนพลังงานและดอกเบี้ยกำลังกดดันภาคการผลิตและส่งออกของไทย`,
          lby.chiefId, 'minor', `ค่าไฟ Ft อยู่ที่ ${cl ? cl.ftRateBaht.toFixed(2) : '4.18'} บ. และดัชนี SME อยู่ที่ ${eco.smeHealth}`
        );
      }
    }

    // 5. NHRC (กสม.) statement if Emergency Decree active/recent, active protests, or severe PM2.5 -> real media/stability feedback
    const decreeRecent = !!(world.defense && (world.defense.emergencyDecreeDaysLeft > 0 || (world.tick - TH26.finiteNum(world.defense.lastEmergencyDecreeTick, -999)) <= 35));
    if (Array.isArray(rw.regulators) && (decreeRecent || world.society.activeProtests.length > 0 || world.climate.peakPm25 > 115) && rng.chance(decreeRecent ? 0.55 : 0.24)) {
      const nhrc = rw.regulators.find((r) => r && r.id === 'NHRC');
      if (nhrc) {
        if (world.society && world.society.media) {
          world.society.media.mediaTrust = TH26.round1(TH26.clamp(TH26.finiteNum(world.society.media.mediaTrust, 62) + 0.8, 22, 86));
        }
        if ((decreeRecent || world.society.activeProtests.length > 0) && world.parliament) {
          world.parliament.govStability = TH26.round1(TH26.clamp(world.parliament.govStability - 1.0, 8, 96));
        }
        const reasonTag = decreeRecent ? 'การบังคับใช้ พ.ร.ก. ฉุกเฉิน 14 วัน' : (world.society.activeProtests.length > 0 ? 'การชุมนุมโดยสงบ' : 'สิทธิอากาศสะอาด PM2.5');
        TH26.addChronicle(
          world, 'SOCIETY',
          `กสม. ออกแถลงการณ์จี้รัฐบาลคุ้มครองสิทธิประชาชน (${reasonTag})`,
          `ประธาน กสม. ${nhrc.chiefName} ส่งข้อเสนอแนะเชิงนโยบายต่อ ครม. เพื่อตรวจสอบความได้สัดส่วนของการใช้อำนาจรัฐและสิทธิขั้นพื้นฐาน`,
          nhrc.chiefId, 'minor', 'การตรวจสอบสิทธิมนุษยชนและสิทธิสิ่งแวดล้อมโดยองค์กรอิสระ'
        );
      }
    }
  }

  TH26.REG_SPECS = REG_SPECS;
  TH26.LOBBY_SPECS = LOBBY_SPECS;
  TH26.initRegulatorsAndWelfare = initRegulatorsAndWelfare;
  TH26.runMergerAntitrustReview = runMergerAntitrustReview;
  TH26.triggerNhsoHospitalCrunch = triggerNhsoHospitalCrunch;
  TH26.stepRegulatorsAndWelfareMonthly = stepRegulatorsAndWelfareMonthly;
})(typeof window !== 'undefined' ? window : globalThis);
