// ============================================================================
// 13_pillars_judiciary_bot.js — Pillars of Siam (v0.4.0):
// Appointment Provenance ("ใครแต่งตั้ง / ที่มา"), Judiciary & Prosecution
// (Supreme Court, Admin Court, Attorney General, DSI), Bank of Thailand
// (BOT Governor + Chair vs MOF clashes), Full 4 Armed Forces + NSC,
// Parliament Speakers & Deep Bureaucracy (Permanent Secretaries + Budget/NESDC)
// ============================================================================
(function (root) {
  'use strict';

  const TH26 = (root.TH26 = root.TH26 || {});

  // Official Civil Service Classification (พ.ร.บ. ระเบียบข้าราชการพลเรือน พ.ศ. 2551)
  // Clearly separates Political Office (ไม่มีซี) vs Permanent Civil Service (ระบบแท่ง + เทียบซี 1-11)
  const CIVIL_SERVICE_GRADES = {
    POLITICAL: { track: 'ข้าราชการการเมือง', code: 'การเมือง', cEquiv: 'ไม่มีซี', label: 'ข้าราชการการเมือง (ไม่มีซี — มาจากการเลือกตั้ง/การเมือง)' },
    S2_C11: { track: 'ข้าราชการประจำ (แท่งบริหาร)', code: 'บริหารสูง (S2)', cEquiv: 'เทียบซี 11', label: 'บริหารระดับสูง (S2 / เทียบซี 11) — เกษียณ 60 ปี' },
    S2_C10: { track: 'ข้าราชการประจำ (แท่งบริหาร)', code: 'บริหารสูง (S2)', cEquiv: 'เทียบซี 10', label: 'บริหารระดับสูง (S2 / เทียบซี 10) — เกษียณ 60 ปี' },
    S1_C9: { track: 'ข้าราชการประจำ (แท่งบริหาร)', code: 'บริหารต้น (S1)', cEquiv: 'เทียบซี 9', label: 'บริหารระดับต้น (S1 / เทียบซี 9) — เส้นทางโตสู่ ซี 10' },
    M2_C9: { track: 'ข้าราชการประจำ (แท่งอำนวยการ)', code: 'อำนวยการสูง (M2)', cEquiv: 'เทียบซี 9', label: 'อำนวยการระดับสูง (M2 / เทียบซี 9)' },
    JUDICIAL: { track: 'ข้าราชการตุลาการ/อัยการ', code: 'ตุลาการ/อัยการ', cEquiv: 'ชั้นอาวุโส', label: 'สายตุลาการ/อัยการ (อิสระจากระบบซีพลเรือน — เกษียณ 65-70 ปี)' },
    MILITARY: { track: 'ข้าราชการทหาร/ตำรวจ', code: 'ชั้นนายพล', cEquiv: 'พล.อ. / พล.ต.อ.', label: 'ข้าราชการทหาร/ตำรวจ ชั้นยศนายพล (เกษียณ 60 ปี)' },
    INDEPENDENT: { track: 'องค์กรอิสระ/กำกับดูแล', code: 'กรรมการอิสระ', cEquiv: 'ตามวาระ', label: 'ผู้ดำรงตำแหน่งในองค์กรอิสระ/กำกับดูแล (ดำรงตำแหน่งตามวาระ)' }
  };

  // Fictionalized Thai Bureaucratic & Military Cohort/Network Tags (สายรุ่น/เครือข่าย)
  const NETWORK_POOLS = {
    CIVIL: ['สายปกครอง-คลองหลอด รุ่นอาวุโส', 'สายปกครอง-ภูมิภาค (รุ่นใหม่)', 'สายเทคโนแครต-การคลัง', 'สายบ้านใหญ่-เครือข่ายการเมือง'],
    MILITARY: ['สาย ตท. รุ่น 54 (สายคุมกำลัง)', 'สาย ตท. รุ่น 56 (สายเสนาธิการ)', 'สาย นรต./สีกากี รุ่น 55', 'สายเติบโตตามอาวุโส'],
    POLITICAL: ['สายบ้านใหญ่-เครือข่ายการเมือง', 'สายเทคโนแครต-การคลัง', 'สายคนรุ่นใหม่ปฏิรูป']
  };

  function assignNetworkTag(npc, rng) {
    if (!npc || npc.networkTag) return;
    if (npc.roleType === 'SECURITY') npc.networkTag = rng.pick(NETWORK_POOLS.MILITARY);
    else if (npc.roleType === 'GOVERNOR' || npc.roleType === 'BUREAUCRAT' || npc.roleType === 'JUDICIARY') npc.networkTag = rng.pick(NETWORK_POOLS.CIVIL);
    else npc.networkTag = rng.pick(NETWORK_POOLS.POLITICAL);
  }

  function makeAppMeta(appointedBy, processTh, termYears, startTick, appointerNpc, selectionStyle) {
    return {
      appointedBy,
      processTh,
      termYears,
      termEndTick: termYears > 0 ? (startTick || 0) + termYears * 365 : 0,
      appointerNpcId: appointerNpc ? appointerNpc.id : null,
      appointerNpcName: appointerNpc ? appointerNpc.name : null,
      selectionStyle: selectionStyle || 'ตามระบบ/วาระปกติ'
    };
  }

  function createInstitutionNpc(rng, npcs, npcById, usedNames, cfg) {
    const nm = TH26.genThaiName(rng, null, usedNames);
    const npc = {
      id: cfg.id,
      name: nm.name,
      gender: nm.gender,
      age: rng.int(cfg.ageMin || 50, cfg.ageMax || 59),
      alive: true,
      roleType: cfg.roleType,
      roleTitle: cfg.roleTitle,
      partyId: cfg.partyId || null,
      provinceId: cfg.provinceId || 'BKK',
      appointment: makeAppMeta(cfg.appointedBy, cfg.processTh, cfg.termYears || 0, cfg.startTick || 0),
      mind: TH26.Mind.createMind(rng, cfg.preset),
      humanThought: cfg.thought
    };
    assignNetworkTag(npc, rng);
    npcs.push(npc);
    npcById[npc.id] = npc;
    return npc;
  }

  function initPillarsOfState(rng, npcs, npcById, usedNames, worldRef) {
    // 1. Judiciary & Prosecution (4 key figures)
    const supremePres = createInstitutionNpc(rng, npcs, npcById, usedNames, {
      id: 'NPC_JUD_SUPREME',
      roleType: 'JUDICIARY',
      roleTitle: 'ประธานศาลฎีกา',
      ageMin: 58, ageMax: 64,
      preset: rng.pick(['WATCHDOG', 'TECHNOCRAT']),
      appointedBy: 'ก.ต. (คณะกรรมการตุลาการศาลยุติธรรม)',
      processTh: 'คัดเลือกตามระบบอาวุโสและคุณธรรมภายในศาลยุติธรรม (อิสระจากฝ่ายการเมือง)',
      termYears: 2,
      thought: 'รักษาความเป็นอิสระของอำนาจตุลาการและมาตรฐานคำพิพากษาศาลฎีกา'
    });

    const adminPres = createInstitutionNpc(rng, npcs, npcById, usedNames, {
      id: 'NPC_JUD_ADMIN',
      roleType: 'JUDICIARY',
      roleTitle: 'ประธานศาลปกครองสูงสุด',
      ageMin: 58, ageMax: 65,
      preset: rng.pick(['WATCHDOG', 'TECHNOCRAT']),
      appointedBy: 'ก.ศป. เสนอชื่อ + วุฒิสภา (สว.) เห็นชอบ',
      processTh: 'คณะกรรมการตุลาการศาลปกครองคัดเลือกและส่งให้วุฒิสภาลงมติเห็นชอบ',
      termYears: 4,
      thought: 'ตรวจสอบความชอบด้วยกฎหมายของคำสั่งทางปกครองและสัญญาสัมปทานรัฐ'
    });

    const agNpc = createInstitutionNpc(rng, npcs, npcById, usedNames, {
      id: 'NPC_JUD_AG',
      roleType: 'JUDICIARY',
      roleTitle: 'อัยการสูงสุด (อสส.)',
      ageMin: 56, ageMax: 63,
      preset: rng.pick(['WATCHDOG', 'BUREAUCRAT', 'TECHNOCRAT']),
      appointedBy: 'ก.อ. (คณะกรรมการอัยการ) เสนอชื่อ + วุฒิสภาเห็นชอบ',
      processTh: 'คณะกรรมการอัยการเสนอชื่อตามอาวุโสและให้วุฒิสภาลงมติรับรอง',
      termYears: 2,
      thought: 'พิจารณาสั่งฟ้องคดีสำคัญอย่างรอบคอบและรักษาดุลยภาพกระบวนการยุติธรรม'
    });

    const dsiNpc = createInstitutionNpc(rng, npcs, npcById, usedNames, {
      id: 'NPC_JUD_DSI',
      roleType: 'JUDICIARY',
      roleTitle: 'อธิบดีกรมสอบสวนคดีพิเศษ (DSI)',
      ageMin: 50, ageMax: 58,
      preset: rng.pick(['WATCHDOG', 'BUREAUCRAT', 'BAAN_YAI']),
      appointedBy: 'รมว.ยุติธรรม เสนอชื่อ + ครม. อนุมัติ',
      processTh: 'แต่งตั้งโดยมติคณะรัฐมนตรีตามข้อเสนอของรัฐมนตรีว่าการกระทรวงยุติธรรม',
      termYears: 4,
      thought: 'สืบสวนคดีพิเศษด้านเศรษฐกิจ ทุนเทา แชร์ลูกโซ่ และการฮั้วประมูลขนาดใหญ่'
    });

    // 2. Bank of Thailand (BOT Governor + Board Chair)
    const botGov = createInstitutionNpc(rng, npcs, npcById, usedNames, {
      id: 'NPC_BOT_GOV',
      roleType: 'BOT_REG',
      roleTitle: 'ผู้ว่าการธนาคารแห่งประเทศไทย (ธปท.)',
      ageMin: 48, ageMax: 58,
      preset: rng.pick(['TECHNOCRAT', 'WATCHDOG']),
      appointedBy: 'คณะกรรมการสรรหา (รมว.คลังตั้ง) + ครม. เห็นชอบ',
      processTh: 'สรรหาผู้ทรงคุณวุฒิด้านการเงินเสนอ ครม. แต่มีอิสระในการดำเนินนโยบายการเงินหลังรับตำแหน่ง',
      termYears: 5,
      thought: 'รักษาเสถียรภาพเงินเฟ้อ ค่าเงินบาท และดูแลปัญหาหนี้ครัวเรือนอย่างยั่งยืน'
    });

    const botChair = createInstitutionNpc(rng, npcs, npcById, usedNames, {
      id: 'NPC_BOT_CHAIR',
      roleType: 'BOT_REG',
      roleTitle: 'ประธานกรรมการ ธปท. (บอร์ดแบงก์ชาติ)',
      ageMin: 55, ageMax: 65,
      preset: rng.pick(['TECHNOCRAT', 'BUREAUCRAT', 'TYCOON']),
      appointedBy: 'คณะกรรมการคัดเลือก + รมว.คลังเสนอ ครม.',
      processTh: 'คัดเลือกจากผู้ทรงคุณวุฒิ (คลังเสนอและ ธปท. เสนอฝั่งละเท่ากัน) ก่อนส่ง ครม. อนุมัติ',
      termYears: 3,
      thought: 'กำกับดูแลธรรมาภิบาลและการบริหารทุนสำรองระหว่างประเทศของธนาคารกลาง'
    });

    // 3. Full 4 Armed Forces (CDF, Navy, Air Force) + NSC Chief
    const cdf = createInstitutionNpc(rng, npcs, npcById, usedNames, {
      id: 'NPC_MIL_CDF',
      roleType: 'SECURITY',
      roleTitle: 'ผู้บัญชาการทหารสูงสุด (ผบ.ทสส.)',
      ageMin: 56, ageMax: 59,
      preset: rng.pick(['BUREAUCRAT', 'TECHNOCRAT']),
      appointedBy: 'สภากลาโหม (รมว.กลาโหม + ผบ.เหล่าทัพ)',
      processTh: 'จัดโผแต่งตั้งโยกย้ายประจำปีเดือนกันยายนโดยสภากลาโหม (เกษียณอายุ 60 ปี)',
      termYears: 2,
      thought: 'บูรณาการแผนป้องกันประเทศร่วมระหว่างกองทัพบก เรือ และอากาศ'
    });

    const navyChief = createInstitutionNpc(rng, npcs, npcById, usedNames, {
      id: 'NPC_MIL_NAVY',
      roleType: 'SECURITY',
      roleTitle: 'ผู้บัญชาการทหารเรือ (ผบ.ทร.)',
      ageMin: 55, ageMax: 59,
      preset: rng.pick(['BUREAUCRAT', 'TECHNOCRAT']),
      appointedBy: 'สภากลาโหม (รมว.กลาโหม + ผบ.เหล่าทัพ)',
      processTh: 'จัดโผประจำปีเดือนกันยายน (ดูแลอ่าวไทย อันดามัน ฐานทัพเรือสัตหีบ-EEC)',
      termYears: 2,
      thought: 'ดูแลความมั่นคงทางทะเล พลังงานอ่าวไทย และความพร้อมกำลังทางเรือ'
    });

    const airChief = createInstitutionNpc(rng, npcs, npcById, usedNames, {
      id: 'NPC_MIL_AIR',
      roleType: 'SECURITY',
      roleTitle: 'ผู้บัญชาการทหารอากาศ (ผบ.ทอ.)',
      ageMin: 55, ageMax: 59,
      preset: rng.pick(['TECHNOCRAT', 'BUREAUCRAT']),
      appointedBy: 'สภากลาโหม (รมว.กลาโหม + ผบ.เหล่าทัพ)',
      processTh: 'จัดโผประจำปีเดือนกันยายน (ดูแลน่านฟ้า ฝูงบินขับไล่ และภัยพิบัติทางอากาศ)',
      termYears: 2,
      thought: 'รักษาอธิปไตยน่านฟ้าและปรับปรุงขีดความสามารถฝูงบินป้องกันประเทศ'
    });

    const nscChief = createInstitutionNpc(rng, npcs, npcById, usedNames, {
      id: 'NPC_SEC_NSC',
      roleType: 'SECURITY',
      roleTitle: 'เลขาธิการสภาความมั่นคงแห่งชาติ (สมช.)',
      ageMin: 53, ageMax: 59,
      preset: rng.pick(['TECHNOCRAT', 'BUREAUCRAT']),
      appointedBy: 'นายกรัฐมนตรีเสนอชื่อ + ครม. อนุมัติ',
      processTh: 'ข้าราชการพลเรือนระดับสูงขึ้นตรงต่อนายกรัฐมนตรีและสภาความมั่นคงแห่งชาติ',
      termYears: 3,
      thought: 'ประสานนโยบายความมั่นคงชายแดน ไซเบอร์ และภูมิรัฐศาสตร์กับฝ่ายบริหาร'
    });

    // 4. Deep Bureaucracy (4 Permanent Secretaries / Top Technocrats)
    const permSpecs = [
      { id: 'NPC_BUR_MOF', key: 'psMof', title: 'ปลัดกระทรวงการคลัง', by: 'รมว.คลัง เสนอ ครม. อนุมัติ', proc: 'แต่งตั้งจากข้าราชการระดับสูงกระทรวงการคลัง (เกษียณอายุ 60 ปี)', thought: 'คุมวินัยการคลัง การจัดเก็บภาษี และความยั่งยืนหนี้สาธารณะ' },
      { id: 'NPC_BUR_MOI', key: 'psMoi', title: 'ปลัดกระทรวงมหาดไทย', by: 'รมว.มหาดไทย เสนอ ครม. อนุมัติ', proc: 'แต่งตั้งจากสายปกครองระดับสูง (คุมผู้ว่าราชการจังหวัด 76 จังหวัดทั่วประเทศ)', thought: 'กำกับดูแลผู้ว่าราชการจังหวัดและการบริหารราชการส่วนภูมิภาค 76 จังหวัด' },
      { id: 'NPC_BUR_BUDGET', key: 'budgetDir', title: 'ผู้อำนวยการสำนักงบประมาณ', by: 'นายกรัฐมนตรี เสนอ ครม. อนุมัติ', proc: 'หัวหน้าหน่วยงานเทคโนแครตใต้สำนักนายกรัฐมนตรี (คุมกรอบงบประมาณแผ่นดิน)', thought: 'จัดทำคำของบประมาณรายจ่ายประจำปีให้สมดุลกับกรอบวินัยการเงินการคลัง' },
      { id: 'NPC_BUR_NESDC', key: 'nesdcChief', title: 'เลขาธิการสภาพัฒน์ (สศช.)', by: 'นายกรัฐมนตรี เสนอ ครม. อนุมัติ', proc: 'หัวหน้าหน่วยงานวางแผนยุทธศาสตร์ชาติและรายงานภาวะเศรษฐกิจสังคมไทย', thought: 'ประเมินแนวโน้ม GDP การลงทุนโครงสร้างพื้นฐาน และความเสี่ยงสังคมสูงวัย' }
    ];

    const bureaucrats = permSpecs.map((sp) => {
      const npc = createInstitutionNpc(rng, npcs, npcById, usedNames, {
        id: sp.id,
        roleType: 'BUREAUCRAT',
        roleTitle: sp.title,
        ageMin: 54, ageMax: 59,
        preset: rng.pick(['BUREAUCRAT', 'TECHNOCRAT', 'WATCHDOG']),
        appointedBy: sp.by,
        processTh: sp.proc,
        termYears: 4,
        thought: sp.thought
      });
      return { key: sp.key, title: sp.title, npcId: npc.id, name: npc.name, appointedBy: sp.by };
    });

    // 5. Senate Speaker (chosen by 200 Occupational Senators)
    const senateSpeaker = createInstitutionNpc(rng, npcs, npcById, usedNames, {
      id: 'NPC_SEN_SPEAKER',
      roleType: 'SPEAKER',
      roleTitle: 'ประธานวุฒิสภา',
      ageMin: 54, ageMax: 68,
      preset: rng.pick(['BUREAUCRAT', 'BAAN_YAI', 'TECHNOCRAT']),
      appointedBy: 'ที่ประชุมวุฒิสภา (สว. 200 คน ลงมติเลือก)',
      processTh: 'สว. 20 กลุ่มอาชีพลงมติเลือกกันเอง (วาระ 5 ปี) มีบทบาทรับรององค์กรอิสระและชะลอร่าง พ.ร.บ.',
      termYears: 5,
      thought: 'ประสานงานวุฒิสภา 20 กลุ่มอาชีพในการกลั่นกรองกฎหมายและรับรององค์กรอิสระ'
    });

    return {
      judiciary: {
        supremePresId: supremePres.id,
        supremePresName: supremePres.name,
        adminPresId: adminPres.id,
        adminPresName: adminPres.name,
        agId: agNpc.id,
        agName: agNpc.name,
        dsiId: dsiNpc.id,
        dsiName: dsiNpc.name,
        judicialTrust: TH26.round1(rng.float(56, 74)),
        adminCasesPending: rng.int(1, 3),
        recentRulings: []
      },
      bot: {
        govId: botGov.id,
        govName: botGov.name,
        chairId: botChair.id,
        chairName: botChair.name,
        independenceScore: TH26.round1(rng.float(68, 86)),
        mofTension: TH26.round1(rng.float(18, 38)),
        lastMpcTick: 0
      },
      brass: {
        cdfId: cdf.id,
        cdfName: cdf.name,
        navyId: navyChief.id,
        navyName: navyChief.name,
        airId: airChief.id,
        airName: airChief.name,
        nscId: nscChief.id,
        nscName: nscChief.name
      },
      bureaucrats,
      speakers: {
        houseSpeakerId: null, // synced after coalition forms
        houseSpeakerName: '',
        houseSpeakerPartyId: null,
        senateSpeakerId: senateSpeaker.id,
        senateSpeakerName: senateSpeaker.name,
        oppLeaderId: null,
        oppLeaderName: '',
        quorumCollapses: 0
      }
    };
  }

  function syncSpeakersOnly(world) {
    if (!world.pillars || !world.pillars.speakers) return;
    const govParties = world.parties.filter((p) => p.active && p.inGovernment).sort((a, b) => b.totalSeats - a.totalSeats);
    const oppParties = world.parties.filter((p) => p.active && !p.inGovernment).sort((a, b) => b.totalSeats - a.totalSeats);
    const govPartyIds = new Set(govParties.map((p) => p.id));

    // NEW-05: House Speaker MUST NOT concurrently serve as PM or Cabinet Minister (รธน. ม.116/118)!
    const cabIds = new Set((world.parliament.cabinet || []).map((c) => c && c.ministerId).filter(Boolean));
    if (world.parliament.pmNpcId) cabIds.add(world.parliament.pmNpcId);

    const curSp = world.npcById[world.pillars.speakers.houseSpeakerId];
    const curSpValid = curSp && curSp.alive && !curSp.retired && !curSp.disqualified && govPartyIds.has(curSp.partyId) && !cabIds.has(curSp.id);
    if (!curSpValid) {
      const preferredOrder = govParties.length > 1 ? [govParties[1], govParties[0]].concat(govParties.slice(2)) : govParties.slice();
      let spNpc = null;
      let spParty = preferredOrder[0] || null;
      for (let pi = 0; pi < preferredOrder.length && !spNpc; pi++) {
        const gp = preferredOrder[pi];
        const candidateMp = world.constituencies.find((c) => {
          if (c.partyId !== gp.id) return false;
          const m = world.npcById[c.mpId];
          return m && m.alive && !m.retired && !m.disqualified && !cabIds.has(m.id);
        });
        if (candidateMp) {
          spNpc = world.npcById[candidateMp.mpId];
          spParty = gp;
        }
      }
      if (!spNpc && spParty) {
        const ldr = world.npcById[spParty.leaderId];
        if (ldr && ldr.alive && !ldr.retired && !ldr.disqualified && !cabIds.has(ldr.id)) spNpc = ldr;
      }
      if (spNpc) {
        world.pillars.speakers.houseSpeakerId = spNpc.id;
        world.pillars.speakers.houseSpeakerName = spNpc.name;
        world.pillars.speakers.houseSpeakerPartyId = spParty.id;
        spNpc.appointment = makeAppMeta(
          'ที่ประชุม สส. 500 คน ลงมติเลือก',
          'พรรคร่วมรัฐบาลเสนอชื่อและที่ประชุมสภาผู้แทนราษฎรลงมติเห็นชอบ (วาระตามอายุสภา 4 ปี)',
          4, world.tick
        );
      }
    }

    let foundOppLdr = null;
    for (let oi = 0; oi < oppParties.length && !foundOppLdr; oi++) {
      const candLdr = world.npcById[oppParties[oi].leaderId];
      if (candLdr && candLdr.alive && !candLdr.retired && !candLdr.disqualified) foundOppLdr = candLdr;
    }
    if (foundOppLdr) {
      world.pillars.speakers.oppLeaderId = foundOppLdr.id;
      world.pillars.speakers.oppLeaderName = foundOppLdr.name;
    } else {
      world.pillars.speakers.oppLeaderId = null;
      world.pillars.speakers.oppLeaderName = '-';
    }
  }

  // Sync House Speaker & Opposition Leader + annotate Watchdogs/Security with Appointment Provenance
  function syncLeadershipAndProvenance(world) {
    if (!world.pillars) return;

    syncSpeakersOnly(world);

    // Annotate 7 Watchdogs with real Thai legal appointment provenance
    const wdProvMap = {
      ECT: ['คณะกรรมการสรรหา + วุฒิสภา (สว.) เห็นชอบ', 'สรรหาตามรัฐธรรมนูญและให้วุฒิสภาลงมติเห็นชอบ (วาระ 7 ปี)', 7],
      NACC: ['คณะกรรมการสรรหา + วุฒิสภา (สว.) เห็นชอบ', 'สรรหาตามรัฐธรรมนูญและให้วุฒิสภาลงมติเห็นชอบ (วาระ 7 ปี)', 7],
      SAO: ['คณะกรรมการสรรหา + วุฒิสภา (สว.) เห็นชอบ', 'คณะกรรมการตรวจเงินแผ่นดินสรรหาและให้วุฒิสภาเห็นชอบ (วาระ 7 ปี)', 7],
      CC: ['คณะกรรมการสรรหา + วุฒิสภา (สว.) เห็นชอบ', 'คัดเลือกจากตุลาการศาลฎีกา/ศาลปกครอง/ผู้ทรงคุณวุฒิ และวุฒิสภาเห็นชอบ (วาระ 7 ปี)', 7],
      OMB: ['คณะกรรมการสรรหา + วุฒิสภา (สว.) เห็นชอบ', 'สรรหาและส่งวุฒิสภาลงมติเห็นชอบ (วาระ 7 ปี)', 7],
      SEC: ['บอร์ด ก.ล.ต. + รมว.คลังเสนอ ครม. อนุมัติ', 'คณะกรรมการ ก.ล.ต. คัดเลือกเสนอรัฐมนตรีคลังและ ครม. เห็นชอบ (วาระ 4 ปี)', 4],
      AMLO: ['บอร์ด ปปง. + ครม. + วุฒิสภาเห็นชอบ', 'คัดเลือกโดยบอร์ด ปปง. เสนอ ครม. และวุฒิสภาลงมติรับรอง (วาระ 4 ปี)', 4]
    };
    for (let i = 0; i < (world.corruption.watchdogs || []).length; i++) {
      const wd = world.corruption.watchdogs[i];
      const info = wdProvMap[wd.id];
      const npc = world.npcById[wd.chiefId];
      if (info) {
        wd.appointedBy = info[0];
        if (npc && !npc.appointment) npc.appointment = makeAppMeta(info[0], info[1], info[2], 0);
      }
    }

    // Annotate Civil Service Grades (ระบบแท่ง + เทียบซี vs ข้าราชการการเมือง) across ALL key NPCs!
    const setGrade = (npc, gradeKey, appointedBy, processTh, termYears) => {
      if (!npc) return;
      npc.civilGrade = Object.assign({ key: gradeKey }, CIVIL_SERVICE_GRADES[gradeKey] || CIVIL_SERVICE_GRADES.POLITICAL);
      if (appointedBy && !npc.appointment) {
        npc.appointment = makeAppMeta(appointedBy, processTh || appointedBy, termYears || 0, 0);
      }
    };

    // Assign realistic cohort/network tags (สายรุ่น/เครือข่าย) deterministically if missing
    const netRng = new TH26.SeededRNG((world.seed || 20260101) + 909);
    for (let i = 0; i < (world.npcs || []).length; i++) assignNetworkTag(world.npcs[i], netRng);

    // Political Officials (ไม่มีซี!)
    const pm = world.npcById[world.parliament.pmNpcId];
    setGrade(pm, 'POLITICAL', 'มติที่ประชุมสภาผู้แทนราษฎร (สส. 500 คน)', 'สส. ลงมติเห็นชอบจากบัญชีแคนดิเดตนายกฯ (ข้าราชการการเมือง ไม่มีซี)', 4);
    for (let i = 0; i < (world.parliament.cabinet || []).length; i++) {
      const mNpc = world.npcById[world.parliament.cabinet[i].ministerId];
      setGrade(mNpc, 'POLITICAL', 'นายกรัฐมนตรีเสนอชื่อ (โควตาพรรคร่วมรัฐบาล)', 'ข้าราชการการเมือง ไม่มีซี ดำรงตำแหน่งตามอายุรัฐบาลหรือปรับ ครม.', 4);
    }
    for (let i = 0; i < (world.constituencies || []).length; i++) {
      const mp = world.npcById[world.constituencies[i].mpId];
      if (mp && !mp.civilGrade) setGrade(mp, 'POLITICAL', 'ประชาชนในเขตเลือกตั้งลงคะแนนเลือกตรง', 'ผู้แทนราษฎร (ฝ่ายนิติบัญญัติ ไม่มีซี วาระ 4 ปี)', 4);
    }
    for (let i = 0; i < (world.provinces || []).length; i++) {
      const pr = world.provinces[i];
      const gNpc = world.npcById[pr.governorId];
      if (pr.isSpecial) {
        setGrade(gNpc, 'POLITICAL', 'ประชาชนชาวกรุงเทพมหานครเลือกตั้งโดยตรง', 'ผู้บริหารท้องถิ่นรูปแบบพิเศษ (ไม่มีซี วาระ 4 ปี)', 4);
      } else {
        setGrade(gNpc, 'S2_C10', 'ปลัด มท. เสนอ รมว.มหาดไทย นำเข้า ครม. อนุมัติ', 'ข้าราชการพลเรือนสามัญ แท่งบริหารระดับสูง (S2 / เทียบซี 10) โตจากสายปกครอง/รองผู้ว่าฯ ซี 9 เกษียณ 60 ปี', 4);
      }
      if (pr.paoId) {
        setGrade(world.npcById[pr.paoId], 'POLITICAL', `ประชาชนจังหวัด${pr.name}เลือกตั้งโดยตรง`, 'ผู้บริหารองค์กรปกครองส่วนท้องถิ่น (ไม่มีซี วาระ 4 ปี)', 4);
      }
    }
    if (world.clusters && world.clusters.pattayaMayorId) {
      setGrade(world.npcById[world.clusters.pattayaMayorId], 'POLITICAL', 'ประชาชนเมืองพัทยาเลือกตั้งโดยตรง', 'ผู้บริหารท้องถิ่นรูปแบบพิเศษเมืองพัทยา (ไม่มีซี วาระ 4 ปี)', 4);
    }

    // Pillars: S2_C11 (ปลัดกระทรวง/ผอ.งบ/สภาพัฒน์), S2_C10 (อธิบดี DSI), JUDICIAL, MILITARY, INDEPENDENT
    if (world.pillars) {
      const j = world.pillars.judiciary;
      if (j) {
        setGrade(world.npcById[j.supremePresId], 'JUDICIAL');
        setGrade(world.npcById[j.adminPresId], 'JUDICIAL');
        setGrade(world.npcById[j.agId], 'JUDICIAL');
        setGrade(world.npcById[j.dsiId], 'S2_C10');
      }
      const b = world.pillars.bot;
      if (b) {
        setGrade(world.npcById[b.govId], 'INDEPENDENT');
        setGrade(world.npcById[b.chairId], 'INDEPENDENT');
      }
      const br = world.pillars.brass;
      if (br) {
        setGrade(world.npcById[br.cdfId], 'MILITARY');
        setGrade(world.npcById[br.navyId], 'MILITARY');
        setGrade(world.npcById[br.airId], 'MILITARY');
        setGrade(world.npcById[br.nscId], 'S2_C11');
      }
      if (Array.isArray(world.pillars.bureaucrats)) {
        for (let i = 0; i < world.pillars.bureaucrats.length; i++) {
          if (world.pillars.bureaucrats[i]) setGrade(world.npcById[world.pillars.bureaucrats[i].npcId], 'S2_C11');
        }
      }
    }
    if (world.regulatorsState) {
      for (let i = 0; i < (world.regulatorsState.regulators || []).length; i++) {
        setGrade(world.npcById[world.regulatorsState.regulators[i].chiefId], 'INDEPENDENT');
      }
      if (world.regulatorsState.welfare) {
        setGrade(world.npcById[world.regulatorsState.welfare.nhsoChiefId], 'S2_C10');
        setGrade(world.npcById[world.regulatorsState.welfare.ssoChiefId], 'S2_C10');
      }
    }
    for (let i = 0; i < (world.corruption.watchdogs || []).length; i++) {
      setGrade(world.npcById[world.corruption.watchdogs[i].chiefId], 'INDEPENDENT');
    }

    // Annotate Security Chiefs (v0.3.0) with provenance & Military grade
    if (world.security) {
      setGrade(world.npcById[world.security.armyChiefId], 'MILITARY');
      setGrade(world.npcById[world.security.policeChiefId], 'MILITARY');
      for (let i = 0; i < (world.security.armyAreas || []).length; i++) {
        setGrade(world.npcById[world.security.armyAreas[i].commanderId], 'MILITARY');
      }
      const ac = world.npcById[world.security.armyChiefId];
      if (ac && !ac.appointment) ac.appointment = makeAppMeta('สภากลาโหม (รมว.กลาโหม + ผบ.เหล่าทัพ)', 'โผแต่งตั้งโยกย้ายประจำปีเดือนกันยายน (เกษียณอายุ 60 ปี)', 2, 0);
      const pc = world.npcById[world.security.policeChiefId];
      if (pc && !pc.appointment) pc.appointment = makeAppMeta('นายกรัฐมนตรีเสนอชื่อ + ก.ตร. เห็นชอบ', 'นายกฯ ในฐานะประธาน ก.ตร. เสนอชื่อให้คณะกรรมการข้าราชการตำรวจลงมติ (เกษียณอายุ 60 ปี)', 2, 0);
      for (let i = 0; i < (world.security.armyAreas || []).length; i++) {
        const cmd = world.npcById[world.security.armyAreas[i].commanderId];
        if (cmd && !cmd.appointment) cmd.appointment = makeAppMeta('ผบ.ทบ. เสนอ + สภากลาโหมอนุมัติ', 'โผแต่งตั้งโยกย้ายกองทัพบกประจำปีเดือนกันยายน (เกษียณอายุ 60 ปี)', 2, 0);
      }
    }
  }

  // Clean canonical titles for regulators & lobbies (R3-08: prevents double 'อดีต' inheritance)
  const REG_TITLES = {
    NBTC: 'ประธาน กสทช.',
    ERC: 'ประธาน กกพ.',
    TCCT: 'ประธาน กขค.',
    NHRC: 'ประธาน กสม.'
  };
  const LOBBY_TITLES = {
    TCC_CHAMBER: 'ประธานสภาหอการค้าไทย',
    FTI: 'ประธาน ส.อ.ท.',
    TBA: 'ประธานสมาคมธนาคารไทย',
    CONSUMER_COUNCIL: 'ประธานสภาองค์กรของผู้บริโภค'
  };

  function isUnhealthyNpc(npc) {
    return !npc || !npc.alive || npc.retired || npc.disqualified;
  }

  function markFormerTitle(npc, cleanTitle) {
    if (!npc) return;
    const curT = String(npc.roleTitle || '');
    if (!curT.includes('อดีต')) {
      npc.roleTitle = 'อดีต' + cleanTitle;
    }
  }

  // R2-04: Statutory civilian retirement age from policyRegimes (60 / 63 / 65)
  function getCivilRetireAge(world) {
    const ra = world && world.policyRegimes ? world.policyRegimes.retirementAge : 60;
    return (ra === 63 || ra === 65) ? ra : 60;
  }

  // R3-07 + R2-04: Prune inspectorPool (drop sitting governors, duplicates, dead/retired/DQ, age >= retAge, cap at 8)
  function cleanInspectorPool(world) {
    const pil = world && world.pillars;
    if (!pil || !Array.isArray(pil.inspectorPool)) return;
    const retAge = getCivilRetireAge(world);
    const sittingGovIds = new Set((world.provinces || []).map((p) => p && p.governorId).filter(Boolean));
    const seen = new Set();
    pil.inspectorPool = pil.inspectorPool.filter((id) => {
      if (!id || seen.has(id) || sittingGovIds.has(id)) return false;
      const n = world.npcById[id];
      if (!n || !n.alive || n.retired || n.disqualified || n.age >= retAge) return false;
      seen.add(id);
      return true;
    }).slice(0, 8);
  }

  // R3-08: Monthly self-heal for dead/retired/DQ/missing institutional holders (0 RNG calls when all healthy!)
  function healPillarSlots(world, rng) {
    const pil = world && world.pillars;
    if (!pil) return;
    let usedNames = null;
    const getUsedNames = () => {
      if (!usedNames) usedNames = new Set(world.npcs.map((n) => n.name));
      return usedNames;
    };
    const pm = world.npcById[world.parliament.pmNpcId];

    const healSlot = (holderObj, idField, nameField, roleType, cleanTitle, gradeKey, presetPool, appointedBy, termYears, ageMin, ageMax, provinceId) => {
      if (!holderObj) return;
      const cur = world.npcById[holderObj[idField]];
      if (!isUnhealthyNpc(cur)) return;
      if (cur) {
        cur.retired = true;
        markFormerTitle(cur, cleanTitle);
      }
      const rep = createInstitutionNpc(rng, world.npcs, world.npcById, getUsedNames(), {
        id: TH26.nextNpcId ? TH26.nextNpcId(world, 'NPC_HL_' + idField.toUpperCase()) : ('NPC_HL_' + idField + '_' + world.tick),
        roleType,
        roleTitle: cleanTitle,
        provinceId: provinceId || 'BKK',
        ageMin: ageMin || 50,
        ageMax: ageMax || 57,
        preset: rng.pick(presetPool || ['TECHNOCRAT', 'BUREAUCRAT']),
        appointedBy: (cur && cur.appointment && cur.appointment.appointedBy) || holderObj.appointedBy || appointedBy || 'แต่งตั้งทดแทนตำแหน่งว่าง',
        processTh: 'แต่งตั้งทดแทนตำแหน่งว่างตามกฎหมายและวาระ',
        termYears: (cur && cur.appointment && cur.appointment.termYears) || termYears || 4,
        startTick: world.tick,
        thought: `สานต่อภารกิจในตำแหน่ง${cleanTitle}`
      });
      rep.civilGrade = Object.assign({ key: gradeKey }, CIVIL_SERVICE_GRADES[gradeKey] || CIVIL_SERVICE_GRADES.S2_C11);
      if (pm && rep.appointment) {
        rep.appointment.appointerNpcId = pm.id;
        rep.appointment.appointerNpcName = pm.name;
      }
      holderObj[idField] = rep.id;
      holderObj[nameField] = rep.name;
    };

    if (pil.bot) {
      healSlot(pil.bot, 'govId', 'govName', 'BOT_REG', 'ผู้ว่าการธนาคารแห่งประเทศไทย (ธปท.)', 'INDEPENDENT', ['TECHNOCRAT', 'WATCHDOG'], 'คณะกรรมการสรรหา (รมว.คลังตั้ง) + ครม. เห็นชอบ', 5, 48, 57);
      healSlot(pil.bot, 'chairId', 'chairName', 'BOT_REG', 'ประธานกรรมการ ธปท. (บอร์ดแบงก์ชาติ)', 'INDEPENDENT', ['TECHNOCRAT', 'BUREAUCRAT'], 'คณะกรรมการคัดเลือก + รมว.คลังเสนอ ครม.', 3, 54, 62);
    }
    if (pil.judiciary) {
      healSlot(pil.judiciary, 'supremePresId', 'supremePresName', 'JUDICIARY', 'ประธานศาลฎีกา', 'JUDICIAL', ['WATCHDOG', 'TECHNOCRAT'], 'ก.ต. (คณะกรรมการตุลาการศาลยุติธรรม)', 2, 57, 63);
      healSlot(pil.judiciary, 'adminPresId', 'adminPresName', 'JUDICIARY', 'ประธานศาลปกครองสูงสุด', 'JUDICIAL', ['WATCHDOG', 'TECHNOCRAT'], 'ก.ศป. เสนอชื่อ + วุฒิสภา (สว.) เห็นชอบ', 4, 57, 63);
      healSlot(pil.judiciary, 'agId', 'agName', 'JUDICIARY', 'อัยการสูงสุด (อสส.)', 'JUDICIAL', ['WATCHDOG', 'BUREAUCRAT', 'TECHNOCRAT'], 'ก.อ. เสนอชื่อ + วุฒิสภาเห็นชอบ', 2, 55, 62);
      healSlot(pil.judiciary, 'dsiId', 'dsiName', 'JUDICIARY', 'อธิบดีกรมสอบสวนคดีพิเศษ (DSI)', 'S2_C10', ['WATCHDOG', 'BUREAUCRAT'], 'รมว.ยุติธรรม เสนอชื่อ + ครม. อนุมัติ', 4, 50, 57);
    }
    if (pil.brass) {
      healSlot(pil.brass, 'cdfId', 'cdfName', 'SECURITY', 'ผู้บัญชาการทหารสูงสุด (ผบ.ทสส.)', 'MILITARY', ['BUREAUCRAT', 'TECHNOCRAT'], 'สภากลาโหม (รมว.กลาโหม + ผบ.เหล่าทัพ)', 2, 55, 58);
      healSlot(pil.brass, 'navyId', 'navyName', 'SECURITY', 'ผู้บัญชาการทหารเรือ (ผบ.ทร.)', 'MILITARY', ['BUREAUCRAT', 'TECHNOCRAT'], 'สภากลาโหม (รมว.กลาโหม + ผบ.เหล่าทัพ)', 2, 55, 58);
      healSlot(pil.brass, 'airId', 'airName', 'SECURITY', 'ผู้บัญชาการทหารอากาศ (ผบ.ทอ.)', 'MILITARY', ['TECHNOCRAT', 'BUREAUCRAT'], 'สภากลาโหม (รมว.กลาโหม + ผบ.เหล่าทัพ)', 2, 55, 58);
      healSlot(pil.brass, 'nscId', 'nscName', 'SECURITY', 'เลขาธิการสภาความมั่นคงแห่งชาติ (สมช.)', 'S2_C11', ['TECHNOCRAT', 'BUREAUCRAT'], 'นายกรัฐมนตรีเสนอชื่อ + ครม. อนุมัติ', 3, 52, 58);
    }
    if (Array.isArray(pil.bureaucrats)) {
      for (let i = 0; i < pil.bureaucrats.length; i++) {
        const b = pil.bureaucrats[i];
        if (!b) continue;
        healSlot(b, 'npcId', 'name', 'BUREAUCRAT', b.title, 'S2_C11', ['BUREAUCRAT', 'TECHNOCRAT', 'WATCHDOG'], b.appointedBy, 4, 53, 58);
      }
    }
    if (pil.speakers && (world.parliament.senateSeats || 0) > 0) {
      healSlot(pil.speakers, 'senateSpeakerId', 'senateSpeakerName', 'SPEAKER', 'ประธานวุฒิสภา', 'POLITICAL', ['BUREAUCRAT', 'BAAN_YAI', 'TECHNOCRAT'], 'ที่ประชุมวุฒิสภาลงมติเลือก', 5, 54, 65);
    }
    const watchdogs = (world.corruption && world.corruption.watchdogs) || [];
    for (let i = 0; i < watchdogs.length; i++) {
      const wd = watchdogs[i];
      if (!wd) continue;
      const wdTitle = (TH26.WATCHDOG_CHIEF_TITLES && TH26.WATCHDOG_CHIEF_TITLES[wd.id]) || `ประธาน ${wd.name}`;
      healSlot(wd, 'chiefId', 'chiefName', 'WATCHDOG', wdTitle, 'INDEPENDENT', ['WATCHDOG', 'TECHNOCRAT'], wd.appointedBy || 'คณะกรรมการสรรหา + วุฒิสภาเห็นชอบ', 7, 52, 62);
    }
    if (world.regulatorsState) {
      const rw = world.regulatorsState;
      for (let i = 0; i < (rw.regulators || []).length; i++) {
        const rg = rw.regulators[i];
        if (!rg) continue;
        healSlot(rg, 'chiefId', 'chiefName', 'BOT_REG', REG_TITLES[rg.id] || `ประธาน ${rg.name}`, 'INDEPENDENT', ['TECHNOCRAT', 'WATCHDOG', 'BUREAUCRAT'], rg.appointedBy, 6, 50, 60);
      }
      for (let i = 0; i < (rw.lobbies || []).length; i++) {
        const lb = rw.lobbies[i];
        if (!lb) continue;
        const lPreset = lb.id === 'CONSUMER_COUNCIL' ? ['REFORMER', 'TECHNOCRAT'] : ['TYCOON', 'TECHNOCRAT'];
        healSlot(lb, 'chiefId', 'chiefName', 'TYCOON', LOBBY_TITLES[lb.id] || `ประธาน ${lb.name}`, 'POLITICAL', lPreset, lb.appointedBy || 'สมาชิกภาคเอกชนเลือกตั้ง', 2, 48, 60);
      }
      if (rw.welfare) {
        healSlot(rw.welfare, 'nhsoChiefId', 'nhsoChiefName', 'BUREAUCRAT', 'เลขาธิการ สปสช. (กองทุนบัตรทอง 30 บาท)', 'S2_C10', ['TECHNOCRAT', 'BUREAUCRAT'], 'บอร์ด สปสช. สรรหา + รมว.สธ. เสนอ ครม.', 4, 50, 57);
        healSlot(rw.welfare, 'ssoChiefId', 'ssoChiefName', 'BUREAUCRAT', 'เลขาธิการสำนักงานประกันสังคม (สปส.)', 'S2_C10', ['TECHNOCRAT', 'BUREAUCRAT'], 'ปลัด ก.แรงงาน เสนอ รมว.แรงงาน + ครม.', 4, 50, 57);
      }
    }
    for (let i = 0; i < (world.provinces || []).length; i++) {
      const pr = world.provinces[i];
      if (!pr) continue;
      const g = world.npcById[pr.governorId];
      if (!isUnhealthyNpc(g)) continue;
      const isElectedGov = TH26.isElectedGovernorProvince ? TH26.isElectedGovernorProvince(world, pr) : pr.isSpecial;
      if (isElectedGov) {
        const elTitle = pr.isSpecial ? `ผู้ว่าราชการ${pr.name} (เลือกตั้ง)` : `ผู้ว่าราชการจังหวัด${pr.name} (เลือกตั้งโดยตรง)`;
        healSlot(pr, 'governorId', 'governorName', 'GOVERNOR', elTitle, 'POLITICAL', ['REFORMER', 'TECHNOCRAT', 'BAAN_YAI'], `ประชาชนจังหวัด${pr.name}เลือกตั้งโดยตรง`, 4, 45, 60, pr.id);
      } else {
        healSlot(pr, 'governorId', 'governorName', 'GOVERNOR', `ผู้ว่าราชการจังหวัด${pr.name} (มท.)`, 'S2_C10', ['BUREAUCRAT', 'TECHNOCRAT', 'WATCHDOG'], 'ปลัด มท. เสนอ รมว.มหาดไทย นำเข้า ครม. อนุมัติ', 4, 50, 56, pr.id);
      }
    }
  }

  // Bi-Monthly MPC (กนง.) Rate Decision & BOT vs MOF Clash! (Single Authoritative MPC Engine)
  function runBotMpcDecision(world, rng, forceClash) {
    const pil = world.pillars;
    if (!pil || !pil.bot) return;
    const botGov = world.npcById[pil.bot.govId];
    const mofCab = world.parliament.cabinet.find((c) => c.ministryId === 'MOF');
    const mofNpc = mofCab ? world.npcById[mofCab.ministerId] : world.npcById[world.parliament.pmNpcId];
    if (!botGov || !botGov.mind) return;

    const eco = world.economy;
    // R2-03: Wire policyRegimes.botMandate (INDEPENDENT / GROWTH_DUAL / GOV_SUBORDINATE) into MPC!
    const botMandate = (world.policyRegimes && world.policyRegimes.botMandate) || 'INDEPENDENT';
    const isSub = botMandate === 'GOV_SUBORDINATE';
    const isDual = botMandate === 'GROWTH_DUAL';
    const indCap = isSub ? 45 : isDual ? 72 : 96;
    const wantCut = isSub
      ? (eco.gdpGrowthPct < 3.2 || eco.smeHealth < 58 || eco.policyRatePct > 1.25 || forceClash)
      : isDual
        ? (eco.gdpGrowthPct < 2.6 || eco.smeHealth < 54 || eco.inflationPct < 1.2 || forceClash)
        : (eco.gdpGrowthPct < 2.2 || eco.smeHealth < 50 || eco.inflationPct < 1.0 || forceClash);
    const inflationHot = eco.inflationPct > 2.6;
    const rateLow = eco.policyRatePct < 1.75;
    const rateHigh = eco.policyRatePct > 3.25;

    const mpcOptions = [
      {
        id: 'HOLD_RATE',
        label: 'คงอัตราดอกเบี้ยนโยบายเพื่อติดตามเสถียรภาพเศรษฐกิจและเงินเฟ้อ',
        baseScore: 44 + (!inflationHot && !wantCut ? 14 : 0) + (isSub && inflationHot ? 14 : 0),
        values: { order: 1.0, legacy: 0.7, prosperity: 0.5 },
        risk: 12
      }
    ];
    if (eco.policyRatePct < 4.75) {
      mpcOptions.push({
        id: 'HIKE_RATE',
        label: 'ปรับขึ้นดอกเบี้ยนโยบาย +0.25% สกัดเงินเฟ้อและดูแลเสถียรภาพการเงิน',
        baseScore: 22 + (inflationHot ? 32 : 0) + (eco.inflationPct > 3.4 ? 18 : 0) + (rateLow && eco.gdpGrowthPct > 3.0 ? 16 : 0) + (isSub ? -30 : isDual ? -10 : 0),
        values: { order: 1.4, justice: 0.6, legacy: 0.9 },
        drives: { honor: 0.7 },
        risk: (inflationHot ? 16 : 36) + (isSub ? 20 : isDual ? 6 : 0)
      });
    }
    if (eco.policyRatePct > 0.75 && !inflationHot) {
      mpcOptions.push({
        id: 'CUT_RATE',
        label: 'ลดดอกเบี้ยนโยบาย -0.25% พยุง SME และลดภาระหนี้ครัวเรือน',
        baseScore: 20 + (wantCut && !inflationHot ? 26 : 0) + (rateHigh ? 14 : 0) - (inflationHot ? 28 : 0) + (isSub ? 26 : isDual ? 10 : 0),
        values: { prosperity: 1.3, kin: 0.5 },
        drives: { belonging: 0.8 },
        targetId: mofNpc ? mofNpc.id : null,
        risk: Math.max(8, (inflationHot ? 48 : 20) + (isSub ? -8 : 0))
      });
    }

    const dec = TH26.Mind.evaluateOptions(world, botGov, 'BOT_MPC_RATE', mpcOptions, rng);

    if (dec.chosen.id === 'HIKE_RATE' && eco.policyRatePct < 4.75) {
      eco.policyRatePct = TH26.round2(Math.min(4.75, eco.policyRatePct + 0.25));
      pil.bot.mofTension = TH26.round1(TH26.clamp(pil.bot.mofTension + 8, 5, 95));
      pil.bot.independenceScore = TH26.round1(TH26.clamp(pil.bot.independenceScore + (isSub ? 0.5 : 2.0), 25, indCap));
      if (mofNpc) TH26.Mind.updateRelation(botGov, mofNpc.id, mofNpc.name, { warmth: -6, trust: -5, grudge: 6 });
      TH26.addChronicle(
        world, 'ECONOMY',
        `กนง. (ธปท.) ปรับขึ้นดอกเบี้ยนโยบายเป็น ${eco.policyRatePct.toFixed(2)}% สกัดเงินเฟ้อ`,
        `ผู้ว่าฯ ธปท. ${botGov.name} ย้ำความจำเป็นคุมเงินเฟ้อ (${eco.inflationPct}%) และเสถียรภาพการเงิน (${dec.reasonTh})`,
        botGov.id, 'major', `เงินเฟ้ออยู่ที่ ${eco.inflationPct}% และ GDP โต ${eco.gdpGrowthPct}%`
      );
    } else if (dec.chosen.id === 'CUT_RATE' && eco.policyRatePct > 0.75 && !inflationHot) {
      eco.policyRatePct = TH26.round2(Math.max(0.75, eco.policyRatePct - 0.25));
      eco.smeHealth = TH26.round1(TH26.clamp(eco.smeHealth + 2.2, 15, 95));
      pil.bot.mofTension = TH26.round1(TH26.clamp(pil.bot.mofTension - 8, 5, 95));
      if (wantCut) {
        pil.bot.independenceScore = TH26.round1(TH26.clamp(pil.bot.independenceScore - (isSub ? 3.5 : 2.0), 25, indCap));
      }
      if (mofNpc) TH26.Mind.updateRelation(botGov, mofNpc.id, mofNpc.name, { warmth: 6, trust: 4, grudge: -4 });
      TH26.addChronicle(
        world, 'ECONOMY',
        `กนง. มีมติลดดอกเบี้ยนโยบายลงเหลือ ${eco.policyRatePct.toFixed(2)}%`,
        `ผู้ว่าฯ ธปท. ${botGov.name} มองเศรษฐกิจต้องการแรงหนุน (${dec.reasonTh}) ช่วยลดต้นทุน SME และผ่อนคลายแรงตึงเครียดกับกระทรวงการคลัง`,
        botGov.id, 'minor', `GDP โต ${eco.gdpGrowthPct}% และสุขภาพ SME อยู่ที่ ${eco.smeHealth}`
      );
    } else if ((wantCut && eco.policyRatePct > 0.75 && !inflationHot) || forceClash) {
      // Classic Thailand BOT vs MOF Clash (HOLD against political pressure)!
      pil.bot.mofTension = TH26.round1(TH26.clamp(pil.bot.mofTension + 9, 5, 95));
      pil.bot.independenceScore = TH26.round1(TH26.clamp(pil.bot.independenceScore + (isSub ? 0 : 1.5), 25, indCap));
      if (mofNpc) TH26.Mind.updateRelation(botGov, mofNpc.id, mofNpc.name, { warmth: -10, trust: -8, grudge: 10 });
      eco.setIndex = TH26.round1(TH26.clamp(eco.setIndex * 0.992, TH26.LIMITS.SET_MIN, TH26.LIMITS.SET_MAX));
      TH26.addChronicle(
        world, 'ECONOMY',
        `ศึกงัดข้อคลัง-แบงก์ชาติ! ผู้ว่าฯ ธปท. ${botGov.name} ยืนกรานคงดอกเบี้ย ${eco.policyRatePct.toFixed(2)}% สวนทางแรงกดดันรัฐบาล`,
        `กนง. ห่วงเสถียรภาพการเงินระยะยาว (${dec.reasonTh}) ขณะที่ฝ่ายการเมืองต้องการให้ลดดอกเบี้ยกระตุ้นกำลังซื้อ`,
        botGov.id, 'major', `ความเห็นต่างระหว่างรัฐบาล (เร่งโต) กับ ธปท. (คุมเสถียรภาพ/หนี้ครัวเรือน)`
      );
    } else {
      // R3-05: Peaceful HOLD when macro conditions are balanced or rate is already at floor -> cools MOF tension
      pil.bot.mofTension = TH26.round1(TH26.clamp(pil.bot.mofTension - 4, 5, 95));
    }
  }

  // Administrative Court Concession/Megaproject Ruling
  function runAdminCourtRuling(world, rng) {
    const pil = world.pillars;
    if (!pil || !pil.judiciary) return;
    const adminPres = world.npcById[pil.judiciary.adminPresId];
    if (!adminPres || !adminPres.mind) return;

    const dt = TH26.tickToDateObj(world.tick);
    const concessionSectors = new Set(['PROP', 'ENERGY', 'TECH', 'TOURISM']);
    const concessionCorps = world.economy.corporations.filter((c) => concessionSectors.has(c.sectorId));
    const corp = rng.pick(concessionCorps.length ? concessionCorps : world.economy.corporations);
    const dec = TH26.Mind.evaluateOptions(world, adminPres, 'ADMIN_COURT_RULING', [
      { id: 'FAVOR_PUBLIC', label: 'เพิกถอนคำสั่ง/สัมปทานไม่เป็นธรรม คุ้มครองประโยชน์สาธารณะ', baseScore: 42, values: { justice: 1.4, legacy: 0.8 }, drives: { honor: 0.9 }, risk: 24 },
      { id: 'COMPENSATE_CORP', label: 'สั่งรัฐจ่ายชดเชยผิดสัญญาสัมปทานตามข้อสัญญา (คดีค่าโง่)', baseScore: 36, values: { order: 1.2, prosperity: 0.9 }, drives: { security: 0.6 }, risk: 28 }
    ], rng);

    if (dec.chosen.id === 'FAVOR_PUBLIC') {
      pil.judiciary.judicialTrust = TH26.round1(TH26.clamp(pil.judiciary.judicialTrust + 2.5, 25, 95));
      pil.judiciary.adminCasesPending = Math.max(0, (pil.judiciary.adminCasesPending || 1) - 1);
      if (corp) corp.scandalPenalty += 0.018;
      pil.judiciary.recentRulings.unshift({ dateTh: dt.th, court: 'ศาลปกครองสูงสุด', summary: `เพิกถอนสัญญาสัมปทานไม่โปร่งใสเกี่ยวข้องกับ ${corp ? corp.name : 'เอกชน'}` });
      TH26.addChronicle(
        world, 'POLITICS',
        `ศาลปกครองสูงสุดสั่งเพิกถอนสัญญาสัมปทานไม่เป็นธรรม กระทบหุ้น ${corp ? corp.ticker : 'เอกชน'}`,
        `ประธานศาลปกครองสูงสุด ${adminPres.name} ยึดหลักประโยชน์สาธารณะ (${dec.reasonTh}) ยกระดับความเชื่อมั่นกระบวนการยุติธรรม`,
        adminPres.id, 'major', 'คำร้องตรวจสอบความชอบด้วยกฎหมายของโครงการสัมปทานรัฐ'
      );
    } else {
      TH26.addPublicDebtDelta(world, 0.6);
      pil.judiciary.judicialTrust = TH26.round1(TH26.clamp(pil.judiciary.judicialTrust - 1.5, 25, 95));
      pil.judiciary.adminCasesPending = Math.max(0, (pil.judiciary.adminCasesPending || 1) - 1);
      pil.judiciary.recentRulings.unshift({ dateTh: dt.th, court: 'ศาลปกครองสูงสุด', summary: `ชี้ขาดรัฐผิดสัญญา ต้องชดเชยค่าเสียหายให้ ${corp ? corp.name : 'คู่สัญญา'}` });
      TH26.addChronicle(
        world, 'ECONOMY',
        `ช็อกคลัง! ศาลปกครองสูงสุดสั่งรัฐจ่ายชดเชย "ค่าโง่สัมปทาน" ให้ ${corp ? corp.name : 'คู่สัญญาเอกชน'}`,
        `ภาครัฐแพ้คดีผิดสัญญาโครงการเก่า (${dec.reasonTh}) เพิ่มภาระงบประมาณและแรงวิจารณ์ในสภา`,
        adminPres.id, 'major', 'ข้อพิพาทสัญญาสัมปทานโครงสร้างพื้นฐานระหว่างรัฐกับเอกชน'
      );
    }
    if (pil.judiciary.recentRulings.length > 16) pil.judiciary.recentRulings.length = 16;
  }

  // Attorney General & DSI Special Case Action + Bureaucratic Drag + House Quorum Collapse
  function stepPillarsMonthly(world, rng) {
    const pil = world.pillars;
    if (!pil) return;
    const dt = TH26.tickToDateObj(world.tick);

    // 0. Keep House Speaker & Opposition Leader fresh, heal unhealthy slots, prune inspectorPool
    syncSpeakersOnly(world);
    healPillarSlots(world, rng);
    cleanInspectorPool(world);

    // 0.5. R3-05 + R2-03 + R3-13: Context-driven monthly mean reversion (0 RNG calls) respecting botMandate, botChair & supremePres
    if (pil.bot && world.economy) {
      const eco = world.economy;
      const botGov = world.npcById[pil.bot.govId];
      const botChair = world.npcById[pil.bot.chairId];
      const botMandate = (world.policyRegimes && world.policyRegimes.botMandate) || 'INDEPENDENT';
      const isSub = botMandate === 'GOV_SUBORDINATE';
      const isDual = botMandate === 'GROWTH_DUAL';
      const indCap = isSub ? 45 : isDual ? 72 : 96;
      const chairInt = (botChair && botChair.mind && botChair.mind.traits) ? (botChair.mind.traits.integrity || 60) : 60;
      const chairRelief = (chairInt >= 65 && pil.bot.mofTension > 60) ? 1.0 : 0;
      const tensionTarget = TH26.clamp(
        24 + (eco.gdpGrowthPct < 2.2 ? 12 : 0) + (eco.policyRatePct > 3.0 ? 8 : 0) + (eco.smeHealth < 48 ? 8 : 0) - (isSub ? 8 : 0),
        12, 72
      );
      pil.bot.mofTension = TH26.round1(TH26.clamp(pil.bot.mofTension * 0.93 + tensionTarget * 0.07 - chairRelief, 5, 95));
      const govInt = (botGov && botGov.mind && botGov.mind.traits) ? (botGov.mind.traits.integrity || 60) : 60;
      const indTarget = isSub
        ? TH26.clamp(34 + (govInt - 55) * 0.20, 25, 45)
        : isDual
          ? TH26.clamp(54 + (govInt - 55) * 0.35, 35, 72)
          : TH26.clamp(64 + (govInt - 55) * 0.45, 42, 86);
      pil.bot.independenceScore = TH26.round1(TH26.clamp(pil.bot.independenceScore * 0.94 + indTarget * 0.06, 25, indCap));
    }
    if (pil.judiciary) {
      const tIdx = world.corruption ? TH26.finiteNum(world.corruption.transparencyIndex, 50) : 50;
      const greyIdx = world.security ? TH26.finiteNum(world.security.greyCapitalIndex, 45) : 45;
      const supPres = world.npcById[pil.judiciary.supremePresId];
      const supInt = (supPres && supPres.mind && supPres.mind.traits) ? (supPres.mind.traits.integrity || 60) : 60;
      const backlogDrag = (pil.judiciary.adminCasesPending || 0) >= 5 ? 0.4 : 0;
      const judTarget = TH26.clamp(54 + (tIdx - 48) * 0.45 + (supInt - 55) * 0.12 - Math.max(0, greyIdx - 48) * 0.25, 32, 84);
      pil.judiciary.judicialTrust = TH26.round1(TH26.clamp(pil.judiciary.judicialTrust * 0.95 + judTarget * 0.05 - backlogDrag, 25, 95));
    }

    // 1. Calendar Bi-monthly MPC decision (6 scheduled meetings/year: Feb, Apr, Jun, Aug, Oct, Dec)
    const curMonthIdx = dt.year * 12 + dt.month;
    if (pil.bot) {
      if (!Number.isFinite(pil.bot.lastMpcMonth) || pil.bot.lastMpcMonth > curMonthIdx) {
        pil.bot.lastMpcMonth = curMonthIdx - 2;
      }
      if (curMonthIdx - pil.bot.lastMpcMonth >= 2) {
        pil.bot.lastMpcMonth = curMonthIdx;
        pil.bot.lastMpcTick = world.tick;
        runBotMpcDecision(world, rng, false);
      }
    }

    // 2. Administrative Court Ruling (occasional)
    if (pil.judiciary && rng.chance(0.11)) {
      runAdminCourtRuling(world, rng);
    }

    // 3. R3-06: DSI Special Economic Crime Raid or AG Prosecution Decision (wired to REAL trails, cases & corporations!)
    if (pil.judiciary && rng.chance(0.18)) {
      const dsi = world.npcById[pil.judiciary.dsiId];
      const ag = world.npcById[pil.judiciary.agId];
      const actor = rng.chance(0.55) ? dsi : ag;
      if (actor && actor.alive && !actor.retired && !actor.disqualified && actor.mind) {
        const isDsi = actor.id === pil.judiciary.dsiId;
        const unexposedTrails = (world.corruption && Array.isArray(world.corruption.auditTrails))
          ? world.corruption.auditTrails.filter((t) => t && !t.exposed)
          : [];
        const openCases = (world.corruption && Array.isArray(world.corruption.activeCases))
          ? world.corruption.activeCases.filter((c) => c && (c.progress || 0) < 90)
          : [];
        const liveCorps = (world.economy && Array.isArray(world.economy.corporations))
          ? world.economy.corporations.filter((c) => {
            const ceo = c && world.npcById[c.ceoId];
            return c && ceo && ceo.alive && !ceo.disqualified;
          })
          : [];

        let mode = null;
        let targetTrail = null;
        let targetCase = null;
        let targetCorp = null;
        if (!isDsi && openCases.length > 0) {
          mode = 'CASE';
          targetCase = rng.pick(openCases);
        } else if (unexposedTrails.length > 0 && ((world.corruption && world.corruption.activeCases.length) || 0) < 6) {
          mode = 'TRAIL';
          targetTrail = rng.pick(unexposedTrails);
        } else if (openCases.length > 0) {
          mode = 'CASE';
          targetCase = rng.pick(openCases);
        } else if (liveCorps.length > 0) {
          mode = 'CORP';
          targetCorp = rng.pick(liveCorps);
        }

        if (mode) {
          const evStr = mode === 'TRAIL'
            ? TH26.finiteNum(targetTrail.evidenceStrength, 60)
            : mode === 'CASE'
              ? TH26.finiteNum(targetCase.evidenceStrength, 60)
              : 54;
          const suspectId = mode === 'TRAIL'
            ? targetTrail.ministerId
            : mode === 'CASE'
              ? targetCase.ministerId
              : (targetCorp ? targetCorp.ceoId : null);
          const targetLabel = mode === 'TRAIL'
            ? `${targetTrail.projectTitle || 'คดีจัดซื้อรัฐ'} (${targetTrail.ministerName || 'ผู้เกี่ยวข้อง'})`
            : mode === 'CASE'
              ? `${targetCase.projectTitle || 'สำนวนคดีทุจริต'} (${targetCase.ministerName || 'ผู้ถูกกล่าวหา'})`
              : `${targetCorp.name} (${targetCorp.ticker})`;

          // R3-05: Dynamic corrupt weight (36 when evidence < 72, 56 when airtight) so STALL is organically reachable!
          const dec = TH26.Mind.evaluateOptions(world, actor, isDsi ? 'DSI_SPECIAL_CASE' : 'AG_PROSECUTION', [
            {
              id: 'PROSECUTE',
              label: `เดินหน้าสั่งฟ้อง/อายัดทรัพย์คดีพิเศษ: ${targetLabel}`,
              baseScore: 42 + (evStr - 55) * 0.25,
              values: { justice: 1.4, order: 0.9 },
              drives: { honor: 0.9 },
              risk: 26
            },
            {
              id: 'STALL',
              label: `สั่งสอบเพิ่มเติม/ชะลอสำนวนคดี: ${targetLabel}`,
              baseScore: 30 + (evStr < 60 ? 12 : 0),
              values: { kin: 0.9, order: 0.4 },
              drives: { security: 1.1, wealth: 0.6 },
              targetId: suspectId,
              relationSign: 1,
              risk: 34,
              corrupt: evStr >= 72 ? 56 : 36
            }
          ], rng);

          if (dec.chosen.id === 'PROSECUTE') {
            pil.judiciary.judicialTrust = TH26.round1(TH26.clamp(pil.judiciary.judicialTrust + 2.2, 25, 95));
            if (world.security) world.security.greyCapitalIndex = TH26.round1(TH26.clamp(world.security.greyCapitalIndex - 3.0, 12, 94));
            if (mode === 'TRAIL') {
              targetTrail.exposed = true;
              const ti = world.corruption.auditTrails.indexOf(targetTrail);
              if (ti >= 0) world.corruption.auditTrails.splice(ti, 1);
              const cab = (world.parliament.cabinet || []).find((c) => c.ministryId === targetTrail.ministryId && c.ministerId === targetTrail.ministerId);
              if (cab && targetTrail.scope === 'MINISTRY') cab.scandalHeat = TH26.clamp(cab.scandalHeat + 35, 0, 100);
              const caseObj = {
                id: 'CASE_PILL_' + world.tick + '_' + rng.int(10, 99),
                openedTick: world.tick,
                dateTh: dt.th,
                agencyId: targetTrail.scope === 'CORP' ? 'SEC' : (isDsi ? 'NACC' : 'AMLO'),
                agencyName: isDsi ? 'DSI / ป.ป.ช.' : 'อัยการสูงสุด / ปปง.',
                scope: targetTrail.scope || 'MINISTRY',
                ministerId: targetTrail.ministerId,
                ministerName: targetTrail.ministerName,
                ministryShort: targetTrail.ministryShort,
                partyId: targetTrail.partyId,
                corpId: targetTrail.corpId,
                corpTicker: targetTrail.corpTicker,
                projectTitle: targetTrail.projectTitle,
                amountM: targetTrail.amountM,
                evidenceStrength: Math.min(95, Math.round(evStr + 12)),
                progress: 40
              };
              world.corruption.activeCases.unshift(caseObj);
              if (targetTrail.corpId) {
                const corp = world.economy.corporations.find((c) => c.id === targetTrail.corpId);
                if (corp) corp.scandalPenalty += 0.024;
              }
              if (world.bus) world.bus.emit('SCANDAL_EXPOSED', world, { caseObj, trail: targetTrail }, rng);
            } else if (mode === 'CASE') {
              targetCase.progress = Math.min(98, Math.round((targetCase.progress || 25) + 35));
              targetCase.evidenceStrength = Math.min(96, Math.round(evStr + 10));
              if (targetCase.corpId) {
                const corp = world.economy.corporations.find((c) => c.id === targetCase.corpId);
                if (corp) corp.scandalPenalty += 0.015;
              }
              const cab = (world.parliament.cabinet || []).find((c) => c.ministerId === targetCase.ministerId);
              if (cab) cab.scandalHeat = TH26.clamp(cab.scandalHeat + 15, 0, 100);
            } else if (mode === 'CORP' && targetCorp) {
              const amountM = rng.int(120, 620);
              targetCorp.scandalPenalty += 0.025;
              const ceo = world.npcById[targetCorp.ceoId];
              const corpTrail = {
                id: 'TRL_CORP_' + world.tick + '_' + rng.int(10, 99),
                tick: world.tick,
                dateTh: dt.th,
                scope: 'CORP',
                ministryId: 'MOF',
                ministryShort: `บจ. ${targetCorp.ticker}`,
                ministerId: ceo ? ceo.id : null,
                ministerName: ceo ? ceo.name : targetCorp.ceoName,
                partyId: null,
                corpId: targetCorp.id,
                corpTicker: targetCorp.ticker,
                projectTitle: `ตรวจพบธุรกรรมปั่นหุ้น/ตกแต่งบัญชี ${targetCorp.name} (${targetCorp.ticker})`,
                amountM,
                evidenceStrength: Math.round(TH26.clamp(58 + rng.int(0, 26), 50, 92)),
                exposed: false
              };
              if (world.corruption.activeCases.length < 6) {
                corpTrail.exposed = true;
                const caseObj = {
                  id: 'CASE_CORP_' + world.tick + '_' + rng.int(10, 99),
                  openedTick: world.tick,
                  dateTh: dt.th,
                  agencyId: isDsi ? 'SEC' : 'AMLO',
                  agencyName: isDsi ? 'DSI / ก.ล.ต.' : 'อัยการสูงสุด / ปปง.',
                  scope: 'CORP',
                  ministerId: corpTrail.ministerId,
                  ministerName: corpTrail.ministerName,
                  ministryShort: corpTrail.ministryShort,
                  partyId: null,
                  corpId: targetCorp.id,
                  corpTicker: targetCorp.ticker,
                  projectTitle: corpTrail.projectTitle,
                  amountM,
                  evidenceStrength: corpTrail.evidenceStrength,
                  progress: 35
                };
                world.corruption.activeCases.unshift(caseObj);
                if (world.bus) world.bus.emit('SCANDAL_EXPOSED', world, { caseObj, trail: corpTrail }, rng);
              } else if (TH26.pushAuditTrailCapped) {
                TH26.pushAuditTrailCapped(world, corpTrail);
              }
            }
            pil.judiciary.recentRulings.unshift({
              dateTh: dt.th,
              court: isDsi ? 'DSI' : 'อัยการสูงสุด',
              summary: `${actor.name} ลุยฟ้อง/เร่งสำนวนคดี ${targetLabel}`
            });
            TH26.addChronicle(
              world, 'SCANDAL',
              `${isDsi ? 'DSI บุกทลายคดีพิเศษ' : 'อัยการสูงสุดสั่งฟ้องเด็ดขาด'}: ${targetLabel}`,
              `${actor.name} เดินหน้าดำเนินคดีตามหลักฐานจริง (${dec.reasonTh}) ลดอิทธิพลทุนเทาและยกระดับความเชื่อมั่นกระบวนการยุติธรรม`,
              actor.id, 'major', 'การสืบสวนคดีพิเศษและสั่งฟ้องตามสำนวนจริง'
            );
          } else {
            pil.judiciary.judicialTrust = TH26.round1(TH26.clamp(pil.judiciary.judicialTrust - 3.8, 25, 95));
            TH26.Mind.injectAffect(actor, { integrityScar: 4 });
            if (mode === 'CASE' && targetCase) {
              targetCase.progress = Math.max(10, Math.round((targetCase.progress || 25) - 22));
              targetCase.evidenceStrength = Math.max(30, Math.round(evStr - 8));
            } else if (mode === 'TRAIL' && targetTrail) {
              targetTrail.evidenceStrength = Math.max(30, Math.round(evStr - 10));
            }
            pil.judiciary.recentRulings.unshift({
              dateTh: dt.th,
              court: isDsi ? 'DSI' : 'อัยการสูงสุด',
              summary: `${actor.name} สั่งสอบเพิ่มเติม/ชะลอสำนวนคดี ${targetLabel}`
            });
            TH26.addChronicle(
              world, 'SCANDAL',
              `สังคมตั้งคำถาม! ${isDsi ? 'DSI' : 'สำนักงานอัยการสูงสุด'} ชะลอสำนวนคดี: ${targetLabel}`,
              `เกิดกระแสวิจารณ์กระบวนการยุติธรรม (${dec.reasonTh}) กดดันความเชื่อมั่นศาลและอัยการเหลือ ${pil.judiciary.judicialTrust}/100`,
              actor.id, 'minor', 'ความล่าช้าในการสั่งฟ้องคดีที่มีผู้มีอิทธิพลเกี่ยวข้อง'
            );
          }
          if (pil.judiciary.recentRulings.length > 16) pil.judiciary.recentRulings.length = 16;
        }
      }
    }

    // 4. House Quorum Collapse ("สภาล่ม!") when GovStability is fragile
    if (pil.speakers && !world.election.active && world.parliament.govStability < 48 && rng.chance(0.22)) {
      pil.speakers.quorumCollapses++;
      world.parliament.govStability = TH26.round1(TH26.clamp(world.parliament.govStability - 3, 8, 96));
      const sp = world.npcById[pil.speakers.houseSpeakerId];
      TH26.addChronicle(
        world, 'PARLIAMENT',
        `สภาล่ม! ประธานสภาฯ ${sp ? sp.name : ''} สั่งปิดประชุมหลังองค์ประชุมไม่ครบ`,
        `สส. พรรคร่วมรัฐบาลเข้าประชุมบางตาท่ามกลางรอยร้าวในรัฐบาล (เสถียรภาพ ${world.parliament.govStability}%) ทำให้กฎหมายสำคัญต้องเลื่อนออกไป`,
        sp ? sp.id : null, 'major', 'เสถียรภาพรัฐบาลต่ำและพรรคร่วมขาดเอกภาพในการคุมเสียง'
      );
    }

    // 5. Bureaucratic Drag ("เกียร์ว่าง") when Permanent Secretary clashes with Minister
    if (rng.chance(0.09) && Array.isArray(pil.bureaucrats) && pil.bureaucrats.length) {
      const bur = rng.pick(pil.bureaucrats);
      const bNpc = world.npcById[bur.npcId];
      const pm = world.npcById[world.parliament.pmNpcId];
      if (bNpc && pm && bNpc.mind && pm.mind) {
        const diff = Math.abs((bNpc.mind.traits.integrity || 50) - (pm.mind.traits.integrity || 50));
        if (diff > 24) {
          world.parliament.govStability = TH26.round1(TH26.clamp(world.parliament.govStability - 2, 8, 96));
          TH26.addChronicle(
            world, 'POLITICS',
            `แรงเสียดทานระบบราชการ: ${bur.title} (${bur.name}) ทักท้วงโครงการฝ่ายการเมืองจนเกิดภาวะ "เกียร์ว่าง"`,
            `ข้าราชการประจำระดับสูงส่งหนังสือท้วงติงระเบียบการเบิกจ่ายงบประมาณ สะท้อนช่องว่างระหว่างฝ่ายการเมืองกับระบบราชการประจำ`,
            bNpc.id, 'minor', 'ความขัดแย้งด้านวินัยงบประมาณและอุดมการณ์ระหว่างฝ่ายการเมืองกับปลัด/เทคโนแครต'
          );
        }
      }
    }

    // 5.5. POLITICAL TRANSFER / NEAT SIDELINE ("เตะเข้ากรุแบบเนียนๆ" vs "ย้ายไม่เนียนโดนศาลปกครองสูงสุดเพิกถอน!")
    if (rng.chance(0.11)) {
      runPoliticalTransferOrSideline(world, rng, false);
    }

    // 6. HUMAN CORE APPOINTMENT SEASON (ทุกเดือน ก.ย. ปีละ 1 ครั้ง — INST-05 guard!)
    if (dt.month === 9 && world.tick > 30 && (pil.lastAppointmentYear || 0) < dt.year) {
      pil.lastAppointmentYear = dt.year;
      runHumanCoreAppointmentSeason(world, rng, false);
    }
  }

  function getMinisterByMinistry(world, ministryId) {
    const cab = (world.parliament.cabinet || []).find((c) => c.ministryId === ministryId);
    const m = cab && world.npcById[cab.ministerId];
    return (m && m.alive && m.mind) ? m : world.npcById[world.parliament.pmNpcId];
  }

  // FULL HUMAN CORE APPOINTMENT ENGINE (v0.4.1):
  // The real appointer (รมว.มหาดไทย / รมว.คลัง / รมว.ยุติธรรม / นายกฯ / ประธานวุฒิสภา) uses Human Core v3.3
  // to choose between MERIT (อาวุโส/คุณธรรม) vs LOYALIST (สายตรง/ข้ามอาวุโส/บ้านใหญ่)!
  function runHumanCoreAppointmentSeason(world, rng, forceShowcase) {
    const pil = world.pillars;
    if (!pil) return;
    const dt = TH26.tickToDateObj(world.tick);
    const usedNames = new Set(world.npcs.map((n) => n.name));
    const pm = world.npcById[world.parliament.pmNpcId];
    const moiMin = getMinisterByMinistry(world, 'MOI');
    const mofMin = getMinisterByMinistry(world, 'MOF');
    const mojMin = getMinisterByMinistry(world, 'MOJ');
    const modMin = getMinisterByMinistry(world, 'MOD');
    const senSpk = world.npcById[pil.speakers.senateSpeakerId];

    // Helper: Appointer NPC decides MERIT vs LOYALIST via Human Core v3.3!
    function decideAppointmentStyle(appointer, domain, labelMerit, labelLoyal) {
      if (!appointer || !appointer.mind) {
        return { isMerit: true, reasonTh: 'แต่งตั้งตามระบบคุณธรรมและอาวุโส' };
      }
      const dec = TH26.Mind.evaluateOptions(world, appointer, domain, [
        {
          id: 'MERIT',
          label: labelMerit,
          baseScore: 42,
          values: { justice: 1.3, order: 1.1, legacy: 0.9 },
          drives: { honor: 0.9 },
          risk: 16
        },
        {
          id: 'LOYALIST',
          label: labelLoyal,
          baseScore: 34,
          values: { kin: 1.3, glory: 0.7 },
          drives: { power: 1.3, security: 0.8 },
          risk: 38,
          corrupt: 52
        }
      ], rng);
      return { isMerit: dec.chosen.id === 'MERIT', reasonTh: dec.reasonTh };
    }

    // A. INTERIOR MINISTRY (โผ มท. — รมว.มหาดไทย ใช้สมอง Human Core เลือกปลัด มท. ซี 11 จากผู้ว่าฯ ซี 10!)
    const retAge = getCivilRetireAge(world);
    const botMandateSeason = (world.policyRegimes && world.policyRegimes.botMandate) || 'INDEPENDENT';
    const botIndCapSeason = botMandateSeason === 'GOV_SUBORDINATE' ? 45 : botMandateSeason === 'GROWTH_DUAL' ? 72 : 96;
    const psMoiObj = pil.bureaucrats.find((b) => b.key === 'psMoi');
    const curPsMoi = psMoiObj && world.npcById[psMoiObj.npcId];
    const psMoiUnhealthy = isUnhealthyNpc(curPsMoi);
    const psMoiExpired = !!(curPsMoi && curPsMoi.appointment && curPsMoi.appointment.termEndTick > 0 && world.tick >= curPsMoi.appointment.termEndTick);
    if (psMoiObj && (psMoiUnhealthy || curPsMoi.age >= retAge || psMoiExpired || forceShowcase)) {
      const govPool = world.provinces
        .filter((pr) => {
          if (TH26.isElectedGovernorProvince ? TH26.isElectedGovernorProvince(world, pr) : pr.isSpecial) return false;
          const g = world.npcById[pr.governorId];
          return g && g.alive && !g.retired && !g.disqualified && g.age < (retAge - 1);
        })
        .map((pr) => ({ pr, npc: world.npcById[pr.governorId] }));
      if (govPool.length >= 1) {
        const meritCand = govPool.slice().sort((a, b) =>
          (TH26.Mind.deriveFacets(b.npc).competence + (b.npc.mind.traits.integrity || 50)) -
          (TH26.Mind.deriveFacets(a.npc).competence + (a.npc.mind.traits.integrity || 50))
        )[0];
        const loyalCand = govPool.slice().sort((a, b) => {
          const aMatch = (moiMin && a.pr.clan && a.pr.clan.partyId === moiMin.partyId) ? 35 : 0;
          const bMatch = (moiMin && b.pr.clan && b.pr.clan.partyId === moiMin.partyId) ? 35 : 0;
          return (bMatch + (b.npc.mind.traits.loyaltyToOffice || 50)) - (aMatch + (a.npc.mind.traits.loyaltyToOffice || 50));
        }).find((x) => x.npc.id !== meritCand.npc.id) || meritCand;

        const res = decideAppointmentStyle(
          moiMin, 'APPOINT_PS_MOI',
          `เสนอชื่อ ${meritCand.npc.name} (ผู้ว่าฯ ${meritCand.pr.name}) ตามอาวุโสและผลงาน`,
          `ดันคนสนิท ${loyalCand.npc.name} (ผู้ว่าฯ ${loyalCand.pr.name}) ข้ามอาวุโสขึ้นปลัด มท.`
        );
        const chosen = res.isMerit ? meritCand : loyalCand;
        const snubbed = res.isMerit ? null : meritCand;

        if (curPsMoi) {
          curPsMoi.retired = true;
          markFormerTitle(curPsMoi, 'ปลัดกระทรวงมหาดไทย');
        }
        chosen.npc.roleType = 'BUREAUCRAT';
        chosen.npc.roleTitle = 'ปลัดกระทรวงมหาดไทย';
        chosen.npc.provinceId = 'BKK';
        chosen.npc.civilGrade = Object.assign({ key: 'S2_C11' }, CIVIL_SERVICE_GRADES.S2_C11);
        chosen.npc.appointment = makeAppMeta(
          'รมว.มหาดไทย เสนอ ครม. อนุมัติ',
          `แต่งตั้งโดย รมว.มหาดไทย ${moiMin ? moiMin.name : ''} — เลื่อนจากผู้ว่าฯ ${chosen.pr.name} (S2/ซี 10) ขึ้นปลัด มท. (S2/ซี 11) (${res.reasonTh})`,
          4, world.tick, moiMin, res.isMerit ? 'ระบบคุณธรรม/อาวุโส' : 'สายตรงการเมือง/ข้ามอาวุโส'
        );
        psMoiObj.npcId = chosen.npc.id;
        psMoiObj.name = chosen.npc.name;
        if (moiMin) TH26.Mind.updateRelation(chosen.npc, moiMin.id, moiMin.name, { warmth: res.isMerit ? 10 : 24, trust: 12, debt: res.isMerit ? 8 : 22, grudge: -8 });

        // Replace vacated Governor seat (S2/C10) — PS MOI proposes to MOI Minister!
        const repGov = createInstitutionNpc(rng, world.npcs, world.npcById, usedNames, {
          id: TH26.nextNpcId ? TH26.nextNpcId(world, 'NPC_GOV_' + chosen.pr.id) : ('NPC_GOV_' + chosen.pr.id + '_' + world.tick),
          roleType: 'GOVERNOR',
          roleTitle: `ผู้ว่าราชการจังหวัด${chosen.pr.name} (มท.)`,
          provinceId: chosen.pr.id,
          ageMin: 50, ageMax: 56,
          preset: res.isMerit ? rng.pick(['TECHNOCRAT', 'WATCHDOG', 'BUREAUCRAT']) : rng.pick(['BAAN_YAI', 'BUREAUCRAT']),
          appointedBy: 'ปลัด มท. เสนอ รมว.มหาดไทย นำเข้า ครม. อนุมัติ',
          processTh: `เลื่อนจากรองผู้ว่าฯ (S1/ซี 9) ขึ้นผู้ว่าฯ (S2/ซี 10) โดย รมว.มท. ${moiMin ? moiMin.name : ''}`,
          termYears: 4, startTick: world.tick,
          thought: `บริหารราชการจังหวัด${chosen.pr.name} (บริหารสูง S2 / ซี 10)`
        });
        repGov.civilGrade = Object.assign({ key: 'S2_C10' }, CIVIL_SERVICE_GRADES.S2_C10);
        repGov.appointment.appointerNpcId = moiMin ? moiMin.id : null;
        repGov.appointment.appointerNpcName = moiMin ? moiMin.name : null;
        repGov.appointment.selectionStyle = res.isMerit ? 'ระบบคุณธรรม/อาวุโส' : 'สายตรงการเมือง/ข้ามอาวุโส';
        chosen.pr.governorId = repGov.id;
        chosen.pr.governorName = repGov.name;

        if (res.isMerit) {
          world.corruption.transparencyIndex = TH26.round1(TH26.clamp(world.corruption.transparencyIndex + 1.2, 15, 88));
          TH26.addChronicle(
            world, 'POLITICS',
            `โผ มท. ก.ย. ${dt.beYear}: รมว.มท. ${moiMin ? moiMin.name : ''} ดัน ${chosen.npc.name} (ผู้ว่าฯ ${chosen.pr.name} ซี 10) ขึ้นปลัด มท. (ซี 11) ตามอาวุโส`,
            `ข้าราชการกระทรวงมหาดไทยชื่นชมการยึดระบบคุณธรรม (${res.reasonTh}) พร้อมเลื่อนรองผู้ว่าฯ ${repGov.name} (ซี 9) ขึ้นผู้ว่าฯ ${chosen.pr.name}`,
            moiMin ? moiMin.id : chosen.npc.id, 'major', 'การตัดสินใจแต่งตั้งปลัด มท. ผ่านสมอง Human Core ของ รมว.มหาดไทย'
          );
        } else {
          if (snubbed && moiMin) {
            TH26.Mind.updateRelation(snubbed.npc, moiMin.id, moiMin.name, { warmth: -18, trust: -14, grudge: 22 });
            TH26.Mind.injectAffect(snubbed.npc, { stress: 18, mood: -20 });
            snubbed.npc.humanThought = `ถูก รมว.มท. ${moiMin.name} ข้ามอาวุโสในโผปลัด มท. สร้างความไม่พอใจในสายปกครอง`;
          }
          world.parliament.govStability = TH26.round1(TH26.clamp(world.parliament.govStability - 2.5, 8, 96));
          TH26.addChronicle(
            world, 'POLITICS',
            `ดราม่าโผ มท. ${dt.beYear}! รมว.มท. ${moiMin ? moiMin.name : ''} ดันสายตรง ${chosen.npc.name} ข้ามหัวอาวุโสขึ้นปลัด มท. (ซี 11)`,
            `เกิดคลื่นใต้น้ำในคลองหลอดหลังข้ามหัว ${snubbed ? snubbed.npc.name : 'ผู้ว่าฯ อาวุโส'} (${res.reasonTh}) เสี่ยงเกิดภาวะข้าราชการเกียร์ว่าง`,
            moiMin ? moiMin.id : chosen.npc.id, 'major', 'ฝ่ายการเมืองแทรกแซงโผแต่งตั้งข้าราชการประจำระดับสูง (S2/ซี 11)'
          );
        }
      } else {
        // Fallback when no governor < 59 exists in pool: promote directly
        if (curPsMoi) {
          curPsMoi.retired = true;
          markFormerTitle(curPsMoi, 'ปลัดกระทรวงมหาดไทย');
        }
        const repPs = createInstitutionNpc(rng, world.npcs, world.npcById, usedNames, {
          id: TH26.nextNpcId ? TH26.nextNpcId(world, 'NPC_PSMOI') : ('NPC_PSMOI_' + world.tick),
          roleType: 'BUREAUCRAT', roleTitle: 'ปลัดกระทรวงมหาดไทย',
          ageMin: 52, ageMax: 57, preset: rng.pick(['BUREAUCRAT', 'TECHNOCRAT']),
          appointedBy: 'รมว.มหาดไทย เสนอ ครม. อนุมัติ',
          processTh: 'แต่งตั้งจากรองปลัด มท. ตามอาวุโสและวาระ', termYears: 4, startTick: world.tick,
          thought: 'กำกับดูแลผู้ว่าราชการจังหวัด 76 จังหวัดทั่วประเทศ'
        });
        repPs.civilGrade = Object.assign({ key: 'S2_C11' }, CIVIL_SERVICE_GRADES.S2_C11);
        psMoiObj.npcId = repPs.id;
        psMoiObj.name = repPs.name;
      }
    }

    // B. ANNUAL GOVERNOR (S2/C10) RETIREMENTS -> NEW-13 + R1-12 + R2-04: Respect electedGovernorMode & retirementAge!
    const retiringGovProvs = world.provinces.filter((pr) => {
      if (TH26.isElectedGovernorProvince ? TH26.isElectedGovernorProvince(world, pr) : pr.isSpecial) return false;
      const g = world.npcById[pr.governorId];
      return isUnhealthyNpc(g) || g.age >= retAge;
    });
    let govPromoted = 0;
    let govRes = null;
    if (retiringGovProvs.length > 0) {
      govRes = decideAppointmentStyle(
        moiMin, 'APPOINT_GOVERNORS',
        'แต่งตั้งผู้ว่าฯ ซี 10 จากรองผู้ว่าฯ ซี 9 ตามอาวุโสและผลงาน',
        'จัดโผผู้ว่าฯ ซี 10 เอื้อฐานเสียงพรรคร่วมและบ้านใหญ่ในพื้นที่'
      );
    }
    for (let i = 0; i < retiringGovProvs.length; i++) {
      const pr = retiringGovProvs[i];
      const g = world.npcById[pr.governorId];
      if (isUnhealthyNpc(g) || g.age >= retAge) {
        if (g) {
          g.retired = true;
          markFormerTitle(g, `ผู้ว่าราชการจังหวัด${pr.name}`);
        }
        const rep = createInstitutionNpc(rng, world.npcs, world.npcById, usedNames, {
          id: TH26.nextNpcId ? TH26.nextNpcId(world, 'NPC_GOV_' + pr.id) : ('NPC_GOV_' + pr.id + '_' + world.tick),
          roleType: 'GOVERNOR',
          roleTitle: `ผู้ว่าราชการจังหวัด${pr.name} (มท.)`,
          provinceId: pr.id,
          ageMin: 50, ageMax: 56,
          preset: govRes.isMerit ? rng.pick(['TECHNOCRAT', 'WATCHDOG', 'BUREAUCRAT']) : rng.pick(['BAAN_YAI', 'BUREAUCRAT']),
          appointedBy: 'ปลัด มท. เสนอ รมว.มหาดไทย นำเข้า ครม. อนุมัติ',
          processTh: `แต่งตั้งโดย รมว.มท. ${moiMin ? moiMin.name : ''} ร่วมกับปลัด มท. (${govRes.reasonTh})`,
          termYears: 4, startTick: world.tick,
          thought: `รับตำแหน่งผู้ว่าฯ ${pr.name} (บริหารสูง S2 / ซี 10)`
        });
        rep.civilGrade = Object.assign({ key: 'S2_C10' }, CIVIL_SERVICE_GRADES.S2_C10);
        rep.appointment.appointerNpcId = moiMin ? moiMin.id : null;
        rep.appointment.appointerNpcName = moiMin ? moiMin.name : null;
        rep.appointment.selectionStyle = govRes.isMerit ? 'ระบบคุณธรรม/อาวุโส' : 'สายตรง/วางคนคุมพื้นที่';
        pr.governorId = rep.id;
        pr.governorName = rep.name;
        govPromoted++;
      }
    }
    if (govPromoted > 0) {
      TH26.addChronicle(
        world, 'POLITICS',
        `โผผู้ว่าฯ มท. ก.ย. ${dt.beYear}: รมว.มท. ${moiMin ? moiMin.name : ''} เคาะเลื่อนรองผู้ว่าฯ (ซี 9) ขึ้นผู้ว่าฯ (ซี 10) ${govPromoted} จังหวัด (${govRes.isMerit ? 'ยึดอาวุโส' : 'วางคนสายตรง'})`,
        `${govRes.reasonTh} — บัญชีแต่งตั้งผ่านมติ ครม. แทนผู้ว่าฯ ที่เกษียณอายุ ${retAge} ปี`,
        moiMin ? moiMin.id : null, 'minor', 'การตัดสินใจจัดโผผู้ว่าราชการจังหวัดโดย รมว.มหาดไทยและปลัด มท.'
      );
    }

    // C. OTHER TOP BUREAUCRATS, BOT GOVERNOR, DSI & SENATE-CONFIRMED POSTS (all driven by real appointer's Human Core!)
    const replaceWithHumanCore = (holderObj, idField, nameField, maxAge, roleType, roleTitle, gradeKey, appointer, domain, forceThis) => {
      if (!holderObj) return;
      const cur = world.npcById[holderObj[idField]];
      const unhealthy = isUnhealthyNpc(cur);
      const expired = !!(cur && cur.appointment && cur.appointment.termEndTick > 0 && world.tick >= cur.appointment.termEndTick);
      if (!unhealthy && cur.age < maxAge && !expired && !forceThis) return;

      const r = decideAppointmentStyle(
        appointer, domain,
        `แต่งตั้ง${roleTitle}สายมืออาชีพ/อิสระตามระบบคุณธรรม`,
        `แต่งตั้ง${roleTitle}สายใกล้ชิดที่ตอบสนองนโยบายได้ง่าย`
      );
      if (cur) {
        cur.retired = true;
        markFormerTitle(cur, roleTitle);
      }
      const rep = createInstitutionNpc(rng, world.npcs, world.npcById, usedNames, {
        id: TH26.nextNpcId ? TH26.nextNpcId(world, 'NPC_' + idField.toUpperCase()) : (idField + '_' + world.tick),
        roleType, roleTitle,
        ageMin: 51, ageMax: 57,
        preset: (roleType === 'JUDICIARY' || roleType === 'WATCHDOG')
          ? (r.isMerit ? rng.pick(['WATCHDOG', 'TECHNOCRAT']) : rng.pick(['BUREAUCRAT', 'TECHNOCRAT']))
          : (roleType === 'SECURITY')
            ? (r.isMerit ? rng.pick(['BUREAUCRAT', 'TECHNOCRAT', 'WATCHDOG']) : rng.pick(['BUREAUCRAT', 'BAAN_YAI']))
            : (r.isMerit ? rng.pick(['TECHNOCRAT', 'WATCHDOG']) : rng.pick(['BAAN_YAI', 'BUREAUCRAT', 'TYCOON'])),
        appointedBy: (cur && cur.appointment && cur.appointment.appointedBy) || holderObj.appointedBy || 'แต่งตั้งตามวาระ',
        processTh: `แต่งตั้งโดย ${appointer ? appointer.name : 'ผู้มีอำนาจ'} (${r.reasonTh})`,
        termYears: (cur && cur.appointment && cur.appointment.termYears) || 4,
        startTick: world.tick,
        thought: `สานต่องานในตำแหน่ง${roleTitle}`
      });
      rep.civilGrade = Object.assign({ key: gradeKey }, CIVIL_SERVICE_GRADES[gradeKey] || CIVIL_SERVICE_GRADES.S2_C11);
      rep.appointment.appointerNpcId = appointer ? appointer.id : null;
      rep.appointment.appointerNpcName = appointer ? appointer.name : null;
      rep.appointment.selectionStyle = r.isMerit ? 'สายมืออาชีพ/อิสระ' : 'สายตรง/ใกล้ชิดผู้แต่งตั้ง';
      holderObj[idField] = rep.id;
      holderObj[nameField] = rep.name;

      if (idField === 'govId') {
        pil.bot.independenceScore = TH26.round1(TH26.clamp(pil.bot.independenceScore + (r.isMerit ? 8 : -12), 25, botIndCapSeason));
        pil.bot.mofTension = TH26.round1(TH26.clamp(pil.bot.mofTension + (r.isMerit ? 4 : -12), 5, 95));
        TH26.addChronicle(
          world, 'ECONOMY',
          `เคาะชื่อผู้ว่าฯ ธปท. คนใหม่! รมว.คลัง ${appointer ? appointer.name : ''} เลือก ${rep.name} (${r.isMerit ? 'สายอิสระคุมเสถียรภาพ' : 'สายใกล้ชิดรัฐบาล'})`,
          `${r.reasonTh} — ความเป็นอิสระแบงก์ชาติอยู่ที่ ${pil.bot.independenceScore}/100`,
          appointer ? appointer.id : rep.id, 'major', 'การสรรหาผู้ว่าการ ธปท. โดย รมว.คลังและมติ ครม.'
        );
      } else if (idField === 'dsiId' || idField === 'agId') {
        pil.judiciary.judicialTrust = TH26.round1(TH26.clamp(pil.judiciary.judicialTrust + (r.isMerit ? 4 : -6), 25, 95));
        TH26.addChronicle(
          world, 'POLITICS',
          `แต่งตั้ง${roleTitle}คนใหม่: ${rep.name} (${r.isMerit ? 'สายมืออาชีพตงฉิน' : 'ถูกจับตาสายตรงผู้แต่งตั้ง'})`,
          `${appointer ? appointer.name : 'ผู้มีอำนาจ'} เคาะรายชื่อ (${r.reasonTh}) ความเชื่อมั่นตุลาการ/อัยการอยู่ที่ ${pil.judiciary.judicialTrust}/100`,
          appointer ? appointer.id : rep.id, 'minor', `การแต่งตั้ง${roleTitle}ตามวาระโดยผู้มีอำนาจ`
        );
      } else if (idField === 'chiefId' && typeof holderObj.trust === 'number') {
        holderObj.trust = TH26.round1(TH26.clamp(holderObj.trust + (r.isMerit ? 6 : -8), 18, 92));
      }
    };

    replaceWithHumanCore(pil.bot, 'govId', 'govName', retAge, 'BOT_REG', 'ผู้ว่าการธนาคารแห่งประเทศไทย (ธปท.)', 'INDEPENDENT', mofMin, 'APPOINT_BOT_GOV', forceShowcase);
    replaceWithHumanCore(pil.bot, 'chairId', 'chairName', 66, 'BOT_REG', 'ประธานกรรมการ ธปท. (บอร์ดแบงก์ชาติ)', 'INDEPENDENT', mofMin, 'APPOINT_BOT_CHAIR', false);
    replaceWithHumanCore(pil.judiciary, 'dsiId', 'dsiName', retAge, 'JUDICIARY', 'อธิบดีกรมสอบสวนคดีพิเศษ (DSI)', 'S2_C10', mojMin, 'APPOINT_DSI', false);
    replaceWithHumanCore(pil.judiciary, 'agId', 'agName', 65, 'JUDICIARY', 'อัยการสูงสุด (อสส.)', 'JUDICIAL', senSpk, 'SENATE_CONFIRM_AG', false);
    replaceWithHumanCore(pil.judiciary, 'adminPresId', 'adminPresName', 66, 'JUDICIARY', 'ประธานศาลปกครองสูงสุด', 'JUDICIAL', senSpk, 'SENATE_CONFIRM_ADMIN', false);
    replaceWithHumanCore(pil.judiciary, 'supremePresId', 'supremePresName', 66, 'JUDICIARY', 'ประธานศาลฎีกา', 'JUDICIAL', world.npcById[pil.judiciary.supremePresId], 'JUDICIAL_MERIT', false);
    replaceWithHumanCore(pil.brass, 'cdfId', 'cdfName', 60, 'SECURITY', 'ผู้บัญชาการทหารสูงสุด (ผบ.ทสส.)', 'MILITARY', modMin, 'APPOINT_CDF', false);
    replaceWithHumanCore(pil.brass, 'navyId', 'navyName', 60, 'SECURITY', 'ผู้บัญชาการทหารเรือ (ผบ.ทร.)', 'MILITARY', modMin, 'APPOINT_NAVY', false);
    replaceWithHumanCore(pil.brass, 'airId', 'airName', 60, 'SECURITY', 'ผู้บัญชาการทหารอากาศ (ผบ.ทอ.)', 'MILITARY', modMin, 'APPOINT_AIR', false);
    replaceWithHumanCore(pil.brass, 'nscId', 'nscName', retAge, 'SECURITY', 'เลขาธิการสภาความมั่นคงแห่งชาติ (สมช.)', 'S2_C11', pm, 'APPOINT_NSC', false);

    for (let i = 0; i < pil.bureaucrats.length; i++) {
      const b = pil.bureaucrats[i];
      if (b.key === 'psMoi') continue;
      const appointer = b.key === 'psMof' ? mofMin : pm;
      replaceWithHumanCore(b, 'npcId', 'name', retAge, 'BUREAUCRAT', b.title, 'S2_C11', appointer, 'APPOINT_' + b.key.toUpperCase(), false);
    }

    // D. UNIFIED TERM-ROTATION (v0.5.2 + R3-08): 7 Independent Watchdogs + Regulators + Lobbies + NHSO/SSO
    let rotatedInst = 0;
    const watchdogs = (world.corruption && world.corruption.watchdogs) || [];
    for (let i = 0; i < watchdogs.length; i++) {
      const wd = watchdogs[i];
      if (!wd) continue;
      const cur = world.npcById[wd.chiefId];
      const expired = !!(cur && cur.appointment && cur.appointment.termEndTick > 0 && world.tick >= cur.appointment.termEndTick);
      if (isUnhealthyNpc(cur) || cur.age >= 70 || expired) {
        const wdTitle = (TH26.WATCHDOG_CHIEF_TITLES && TH26.WATCHDOG_CHIEF_TITLES[wd.id]) || `ประธาน ${wd.name}`;
        replaceWithHumanCore(wd, 'chiefId', 'chiefName', 70, 'WATCHDOG', wdTitle, 'INDEPENDENT', senSpk || pm, 'ROTATE_WD_' + wd.id, true);
        rotatedInst++;
      }
    }
    if (world.regulatorsState) {
      const rw = world.regulatorsState;
      for (let i = 0; i < (rw.regulators || []).length; i++) {
        const rg = rw.regulators[i];
        if (!rg) continue;
        const cur = world.npcById[rg.chiefId];
        const expired = !!(cur && cur.appointment && cur.appointment.termEndTick > 0 && world.tick >= cur.appointment.termEndTick);
        if (isUnhealthyNpc(cur) || cur.age >= 65 || expired) {
          replaceWithHumanCore(rg, 'chiefId', 'chiefName', 65, 'BOT_REG', REG_TITLES[rg.id] || `ประธาน ${rg.name}`, 'INDEPENDENT', senSpk || pm, 'ROTATE_REG_' + rg.id, true);
          rotatedInst++;
        }
      }
      for (let i = 0; i < (rw.lobbies || []).length; i++) {
        const lb = rw.lobbies[i];
        if (!lb) continue;
        const cur = world.npcById[lb.chiefId];
        const expired = !!(cur && cur.appointment && cur.appointment.termEndTick > 0 && world.tick >= cur.appointment.termEndTick);
        if (isUnhealthyNpc(cur) || cur.age >= 68 || expired) {
          const cleanTitle = LOBBY_TITLES[lb.id] || `ประธาน ${lb.name}`;
          if (cur) {
            cur.retired = true;
            markFormerTitle(cur, cleanTitle);
          }
          const rep = createInstitutionNpc(rng, world.npcs, world.npcById, usedNames, {
            id: TH26.nextNpcId ? TH26.nextNpcId(world, 'NPC_LBY_' + lb.id) : ('NPC_LBY_' + lb.id + '_' + world.tick),
            roleType: 'TYCOON', roleTitle: cleanTitle,
            ageMin: 48, ageMax: 60,
            preset: lb.id === 'CONSUMER_COUNCIL' ? 'REFORMER' : rng.pick(['TYCOON', 'TECHNOCRAT']),
            appointedBy: lb.appointedBy || 'สมาชิกภาคเอกชนเลือกตั้ง',
            processTh: `เลือกตั้งตามวาระ 2 ปี (${dt.beYear})`,
            termYears: 2, startTick: world.tick,
            thought: `ขับเคลื่อนข้อเสนอของ${lb.name}`
          });
          lb.chiefId = rep.id;
          lb.chiefName = rep.name;
          rotatedInst++;
        }
      }
      if (rw.welfare) {
        const nhsoCur = world.npcById[rw.welfare.nhsoChiefId];
        if (isUnhealthyNpc(nhsoCur) || nhsoCur.age >= retAge || (nhsoCur.appointment && nhsoCur.appointment.termEndTick > 0 && world.tick >= nhsoCur.appointment.termEndTick)) {
          replaceWithHumanCore(rw.welfare, 'nhsoChiefId', 'nhsoChiefName', retAge, 'BUREAUCRAT', 'เลขาธิการ สปสช. (กองทุนบัตรทอง 30 บาท)', 'S2_C10', pm, 'ROTATE_NHSO', true);
          rotatedInst++;
        }
        const ssoCur = world.npcById[rw.welfare.ssoChiefId];
        if (isUnhealthyNpc(ssoCur) || ssoCur.age >= retAge || (ssoCur.appointment && ssoCur.appointment.termEndTick > 0 && world.tick >= ssoCur.appointment.termEndTick)) {
          replaceWithHumanCore(rw.welfare, 'ssoChiefId', 'ssoChiefName', retAge, 'BUREAUCRAT', 'เลขาธิการสำนักงานประกันสังคม (สปส.)', 'S2_C10', pm, 'ROTATE_SSO', true);
          rotatedInst++;
        }
      }
    }
    if (rotatedInst > 0) {
      TH26.addChronicle(
        world, 'POLITICS',
        `วาระสรรหาและหมุนเวียนผู้บริหารองค์กรอิสระ/กำกับดูแล/กองทุนรัฐ ประจำปี ${dt.beYear} (${rotatedInst} ตำแหน่ง)`,
        `เปลี่ยนผ่านผู้นำองค์กรตรวจสอบ กสทช./กกพ./กขค./กกร. และกองทุนสวัสดิการที่ครบวาระหรือเกษียณอายุ`,
        senSpk ? senSpk.id : (pm ? pm.id : null), 'minor', 'การหมุนเวียนตามวาระกฎหมายและอายุเกษียณราชการ'
      );
    }

    // E. R3-07: Maintain inspectorPool (drop sitting govs/duplicates/retired/dead/DQ/age>=60, cap at 8)
    cleanInspectorPool(world);
  }

  TH26.CIVIL_SERVICE_GRADES = CIVIL_SERVICE_GRADES;
  TH26.assignNetworkTag = assignNetworkTag;
  TH26.makeAppMeta = makeAppMeta;
  TH26.initPillarsOfState = initPillarsOfState;
  TH26.syncSpeakersOnly = syncSpeakersOnly;
  TH26.syncLeadershipAndProvenance = syncLeadershipAndProvenance;
  TH26.runBotMpcDecision = runBotMpcDecision;
  TH26.runAdminCourtRuling = runAdminCourtRuling;

  // ============================================================================
  // THE ART OF TRANSFER (v0.4.2):
  // Real Thai Bureaucracy Transfer Politics — Appointer (รมว.มหาดไทย / นายกฯ)
  // decides via Human Core whether to:
  //   1) KEEP_MERIT (ปล่อยทำงานต่อ)
  //   2) NEAT_SIDELINE ("ย้ายเนียน" ไปเป็นผู้ตรวจราชการ/ที่ปรึกษาพิเศษ ซี 10/11 เท่าเดิม ตามเกณฑ์ ก.พ. ฟ้องยาก!)
  //   3) BLATANT_PURGE ("ย้ายฟ้าผ่าไม่เนียน" -> ข้าราชการร้อง ก.พ.ค. & ฟ้องศาลปกครองสูงสุดเพิกถอนคำสั่ง!)
  // ============================================================================
  function runPoliticalTransferOrSideline(world, rng, forceTrigger) {
    const pil = world.pillars;
    if (!pil) return;
    const dt = TH26.tickToDateObj(world.tick);
    const moiMin = getMinisterByMinistry(world, 'MOI');
    const pm = world.npcById[world.parliament.pmNpcId];
    const adminPres = world.npcById[pil.judiciary.adminPresId];

    // Pick a high-value provincial governor (key economic province) whose network differs from MOI Minister
    const primeProvIds = ['CBI', 'CMI', 'PKT', 'NMA', 'KKN', 'SKA', 'RYG', 'SPK', 'NBI'];
    const targetProvs = primeProvIds
      .map((id) => world.provinceById[id])
      .filter((pr) => pr && !(TH26.isElectedGovernorProvince && TH26.isElectedGovernorProvince(world, pr)) && world.npcById[pr.governorId] && world.npcById[pr.governorId].alive);
    if (!targetProvs.length) return;

    const pr = rng.pick(targetProvs);
    const gov = world.npcById[pr.governorId];
    const actor = moiMin || pm;
    if (!actor || !actor.mind || !gov || !gov.mind) return;

    const sameNetwork = actor.networkTag && gov.networkTag && actor.networkTag === gov.networkTag;
    const rel = (actor.mind.relations || []).find((r) => r.targetId === gov.id);
    const lowTrust = (rel && rel.trust < 35) || !sameNetwork;

    if (!forceTrigger && !lowTrust) return;

    const dec = TH26.Mind.evaluateOptions(world, actor, 'POLITICAL_TRANSFER', [
      {
        id: 'KEEP_MERIT',
        label: `ให้ผู้ว่าฯ ${gov.name} ปฏิบัติหน้าที่ จ.${pr.name} ต่อตามระบบคุณธรรม`,
        baseScore: 42,
        values: { justice: 1.3, order: 1.1, legacy: 0.8 },
        drives: { honor: 0.8 },
        reform: 0.8, compassion: 0.5,
        risk: 14
      },
      {
        id: 'NEAT_SIDELINE',
        label: `ย้ายแบบเนียนๆ ไปนั่ง "ผู้ตรวจราชการกระทรวง (ซี 10 เท่าเดิม)" อ้างเพื่อความเหมาะสมของทางราชการ`,
        baseScore: 36,
        values: { kin: 1.1, order: 0.7 },
        drives: { power: 1.1, security: 0.7 },
        targetId: gov.id, relationSign: -1,
        tactical: 1.0,
        redLine: sameNetwork ? 'NEVER_BETRAY_KIN' : undefined,
        risk: 24, corrupt: 38
      },
      {
        id: 'BLATANT_PURGE',
        label: `สั่งย้ายฟ้าผ่าเข้ากรุสำนักนายกฯ ทันที เพื่อส่งคนสายตรงลงคุม จ.${pr.name}`,
        baseScore: 28,
        values: { kin: 1.3, glory: 0.7 },
        drives: { power: 1.4 },
        targetId: gov.id, relationSign: -1,
        harsh: 1.0, confront: 0.9,
        redLine: sameNetwork ? 'NEVER_BETRAY_KIN' : undefined,
        risk: 54, corrupt: 66, boldness: 0.8
      }
    ], rng);

    if (dec.chosen.id === 'KEEP_MERIT') {
      if (forceTrigger) {
        TH26.addChronicle(
          world, 'POLITICS',
          `รมว.มท. ${actor.name} ยืนยันไม่สั่งย้ายผู้ว่าฯ ${pr.name} (${gov.name}) ยึดหลักระบบคุณธรรม`,
          `แม้จะมีกระแสข่าวลือการเปลี่ยนตัวในพื้นที่เศรษฐกิจ (${dec.reasonTh}) ช่วยสร้างขวัญกำลังใจให้ข้าราชการประจำ`,
          actor.id, 'minor', 'การตัดสินใจไม่แทรกแซงคำสั่งโยกย้ายผ่านสมอง Human Core'
        );
      }
      return;
    }

    const isNeat = dec.chosen.id === 'NEAT_SIDELINE';
    const usedNames = new Set(world.npcs.map((n) => n.name));
    const replacement = createInstitutionNpc(rng, world.npcs, world.npcById, usedNames, {
      id: TH26.nextNpcId ? TH26.nextNpcId(world, 'NPC_GOV_' + pr.id + '_TR') : ('NPC_GOV_' + pr.id + '_TR_' + world.tick),
      roleType: 'GOVERNOR',
      roleTitle: `ผู้ว่าราชการจังหวัด${pr.name} (มท.)`,
      provinceId: pr.id,
      ageMin: 50, ageMax: 57,
      preset: rng.pick(['BAAN_YAI', 'BUREAUCRAT']),
      appointedBy: 'ปลัด มท. เสนอ รมว.มหาดไทย นำเข้า ครม. อนุมัติ',
      processTh: `ย้ายมาเสียบแทนใน จ.${pr.name} โดย รมว.มท. ${actor.name} (${isNeat ? 'ย้ายเนียนสลับเก้าอี้ ซี 10 เท่ากัน' : 'ย้ายฟ้าผ่าสายตรง'})`,
      termYears: 4, startTick: world.tick,
      thought: `เข้ารับตำแหน่งผู้ว่าฯ ${pr.name} ตามสายความไว้วางใจของ รมว.มหาดไทย`
    });
    replacement.civilGrade = Object.assign({ key: 'S2_C10' }, CIVIL_SERVICE_GRADES.S2_C10);
    replacement.networkTag = actor.networkTag || 'สายบ้านใหญ่-เครือข่ายการเมือง';
    replacement.appointment.appointerNpcId = actor.id;
    replacement.appointment.appointerNpcName = actor.name;
    replacement.appointment.selectionStyle = isNeat ? 'ย้ายเนียน/สลับสายตรง (ซี 10 เท่าเดิม)' : 'ย้ายฟ้าผ่าสายตรง (เสี่ยงผิด กม.)';

    // Sideline the original governor & track in inspectorPool (protected from pruning until age 60)
    gov.roleTitle = isNeat ? 'ผู้ตรวจราชการกระทรวงมหาดไทย (ซี 10)' : 'ที่ปรึกษาพิเศษประจำสำนักนายกรัฐมนตรี (เข้ากรุ)';
    pil.inspectorPool = pil.inspectorPool || [];
    if (!pil.inspectorPool.includes(gov.id)) {
      pil.inspectorPool.unshift(gov.id);
      if (pil.inspectorPool.length > 8) pil.inspectorPool.length = 8;
    }
    TH26.Mind.updateRelation(gov, actor.id, actor.name, { warmth: -22, trust: -18, grudge: 28 });
    TH26.Mind.injectAffect(gov, { stress: 22, mood: -25 });
    pr.governorId = replacement.id;
    pr.governorName = replacement.name;

    // Now the sidelined Governor uses Human Core to decide: Accept fate vs Appeal to ก.พ.ค. & Administrative Court!
    const govDec = TH26.Mind.evaluateOptions(world, gov, 'APPEAL_UNFAIR_TRANSFER', [
      { id: 'SUE_COURT', label: 'ยื่นร้องทุกข์ ก.พ.ค. และฟ้องศาลปกครองสูงสุดขอเพิกถอนคำสั่งย้ายไม่เป็นธรรม', baseScore: 40, values: { justice: 1.4, autonomy: 1.0 }, drives: { honor: 1.2 }, targetId: actor.id, relationSign: -1, risk: 34, boldness: 0.7 },
      { id: 'ACCEPT_SILENT', label: 'ยอมรับคำสั่งย้ายเงียบๆ เพื่อรักษาวินัยและรอเปลี่ยนขั้วการเมือง', baseScore: 36, values: { order: 1.2 }, drives: { security: 1.1 }, risk: 14 }
    ], rng);

    if (govDec.chosen.id === 'ACCEPT_SILENT' && !forceTrigger) {
      if (isNeat) {
        TH26.addChronicle(
          world, 'POLITICS',
          `ย้ายแบบเนียนๆ! รมว.มท. ${actor.name} ขยับ ${gov.name} พ้นผู้ว่าฯ ${pr.name} นั่งผู้ตรวจราชการ (ซี 10 เท่าเดิม)`,
          `อ้าง "เพื่อความเหมาะสมและประโยชน์ของทางราชการ" ตามเกณฑ์ ก.พ. ส่ง ${replacement.name} (สายรุ่นเดียวกัน) ลงคุมพื้นที่เศรษฐกิจแทน`,
          actor.id, 'minor', 'การโยกย้ายข้าราชการระดับบริหารสูง (S2/ซี 10) ในระดับเดียวกันตามดุลพินิจฝ่ายบริหาร'
        );
      } else {
        TH26.addChronicle(
          world, 'POLITICS',
          `ย้ายฟ้าผ่าเข้ากรุ! รมว.มท. ${actor.name} สั่งเด้ง ${gov.name} พ้นผู้ว่าฯ ${pr.name} ไปสำนักนายกฯ`,
          `${gov.name} จำใจยอมรับคำสั่งย้ายเงียบๆ (${govDec.reasonTh}) ขณะที่ ${replacement.name} ถูกส่งลงคุมพื้นที่เศรษฐกิจแทนทันที`,
          actor.id, 'minor', 'การโยกย้ายฟ้าผ่าเข้ากรุสำนักนายกรัฐมนตรีโดยฝ่ายการเมือง'
        );
      }
      return;
    }

    // NEW-09 + R3-13/R3-20: Supreme Administrative Court reviews legality via Human Core (zero misleading "ย้ายเนียน" label on BLATANT_PURGE!)
    pil.judiciary.adminCasesPending = Math.min(12, (pil.judiciary.adminCasesPending || 0) + 1);
    let courtRevokes = !isNeat;
    if (adminPres && adminPres.mind) {
      const courtDec = TH26.Mind.evaluateOptions(world, adminPres, 'ADMIN_COURT_TRANSFER', [
        {
          id: 'REVOKE',
          label: `เพิกถอนคำสั่งย้ายไม่เป็นธรรม คืนเก้าอี้ผู้ว่าฯ ${pr.name} ให้ ${gov.name}`,
          baseScore: isNeat ? 26 : 56,
          values: { justice: 1.4, order: 0.7, legacy: 0.6 },
          drives: { honor: 0.9 },
          targetId: actor.id,
          relationSign: -1,
          risk: isNeat ? 36 : 18
        },
        {
          id: 'UPHOLD',
          label: `ยกฟ้อง — ชี้เป็นการใช้ดุลพินิจโยกย้ายฝ่ายบริหารโดยชอบ`,
          baseScore: isNeat ? 50 : 28,
          values: { order: 1.3, authority: 0.7 },
          drives: { security: 0.7 },
          targetId: actor.id,
          relationSign: 1,
          risk: isNeat ? 16 : 42,
          corrupt: isNeat ? 10 : 48
        }
      ], rng);
      courtRevokes = courtDec.chosen.id === 'REVOKE';
    } else {
      courtRevokes = rng.chance(isNeat ? 0.22 : 0.68);
    }

    if (courtRevokes) {
      // COURT REVOKES UNFAIR TRANSFER! Restore original Governor & swap inspectorPool (R3-07)!
      pr.governorId = gov.id;
      pr.governorName = gov.name;
      gov.roleTitle = `ผู้ว่าราชการจังหวัด${pr.name} (มท.)`;
      replacement.roleTitle = 'ผู้ตรวจราชการกระทรวงมหาดไทย (คืนตำแหน่งเดิม)';
      pil.inspectorPool = (pil.inspectorPool || []).filter((id) => id !== gov.id);
      if (replacement.alive && !replacement.retired && !replacement.disqualified && replacement.age < getCivilRetireAge(world) && !pil.inspectorPool.includes(replacement.id)) {
        pil.inspectorPool.unshift(replacement.id);
        if (pil.inspectorPool.length > 8) pil.inspectorPool.length = 8;
      }
      pil.judiciary.judicialTrust = TH26.round1(TH26.clamp(pil.judiciary.judicialTrust + 4, 25, 95));
      world.parliament.govStability = TH26.round1(TH26.clamp(world.parliament.govStability - 5, 8, 96));
      pil.judiciary.recentRulings.unshift({
        dateTh: dt.th, court: 'ศาลปกครองสูงสุด',
        summary: `สั่งเพิกถอนคำสั่งย้ายไม่เป็นธรรมของ รมว.มท. ${actor.name}! คืนเก้าอี้ผู้ว่าฯ ${pr.name} ให้ ${gov.name}`
      });
      TH26.addChronicle(
        world, 'POLITICS',
        `พลิกล็อก! ศาลปกครองสูงสุดสั่งเพิกถอนคำสั่งย้ายไม่เป็นธรรม คืนเก้าอี้ผู้ว่าฯ ${pr.name} ให้ ${gov.name}`,
        `ศาลชี้ รมว.มท. ${actor.name} ใช้ดุลพินิจโยกย้ายโดยมิชอบ/แทรกแซงระบบคุณธรรม หลัง ${gov.name} ยื่นร้อง ก.พ.ค. สู้คดี กระทบเสถียรภาพรัฐบาลทันที`,
        adminPres ? adminPres.id : gov.id, 'major',
        isNeat ? 'คำสั่งย้ายถูกตรวจสอบพบเหตุผลไม่สอดคล้องข้อเท็จจริง' : 'คำสั่งย้ายฟ้าผ่าเข้ากรุไม่ชอบด้วยหลักเกณฑ์ พ.ร.บ. ระเบียบข้าราชการพลเรือน'
      );
    } else {
      // Court upholds transfer (R3-05 + R3-20: distinguish NEAT lateral transfer vs BLATANT_PURGE!)
      if (!isNeat) {
        pil.judiciary.judicialTrust = TH26.round1(TH26.clamp(pil.judiciary.judicialTrust - 2.5, 25, 95));
      }
      pil.judiciary.recentRulings.unshift({
        dateTh: dt.th, court: 'ศาลปกครองสูงสุด',
        summary: isNeat
          ? `ยกฟ้องคดีย้าย ${gov.name} พ้นผู้ว่าฯ ${pr.name} — ชี้เป็นการย้ายในระดับ ซี 10 เท่าเดิมโดยชอบตามเกณฑ์ ก.พ.`
          : `ยกฟ้องคดีย้ายฟ้าผ่า ${gov.name} พ้นผู้ว่าฯ ${pr.name} — ชี้เป็นอำนาจบริหารของฝ่ายการเมือง (กระทบความเชื่อมั่นตุลาการ)`
      });
      TH26.addChronicle(
        world, 'POLITICS',
        isNeat
          ? `ย้ายเนียนรอดศาล! ศาลปกครองยกฟ้องคดีย้าย ${gov.name} พ้นผู้ว่าฯ ${pr.name} นั่งผู้ตรวจฯ (ซี 10 เท่าเดิม)`
          : `ศาลปกครองสูงสุดยกฟ้องคดีย้ายฟ้าผ่า ${gov.name} พ้นผู้ว่าฯ ${pr.name} — สังคมวิจารณ์หนัก!`,
        isNeat
          ? `คำสั่งของ รมว.มท. ${actor.name} ทำตามช่องกฎหมาย ก.พ. (ระดับบริหารสูง S2 เท่าเดิม ไม่ถือเป็นการลดระดับ) ทำให้ ${replacement.name} นั่งคุม จ.${pr.name} ต่ออย่างถูกต้อง`
          : `ศาลยกฟ้องคำสั่งย้ายสายตรงของ รมว.มท. ${actor.name} ส่ง ${replacement.name} คุม จ.${pr.name} ต่อ กดดันความเชื่อมั่นตุลาการเหลือ ${pil.judiciary.judicialTrust}/100`,
        actor.id, 'major', isNeat ? 'การใช้ดุลพินิจโยกย้ายระดับเดียวกัน (Lateral Transfer) ตามหนังสือเวียน ก.พ.' : 'ศาลยกฟ้องคำสั่งย้ายเข้ากรุภายใต้ดุลพินิจฝ่ายบริหาร'
      );
    }
    if (pil.judiciary.recentRulings.length > 16) pil.judiciary.recentRulings.length = 16;
  }

  TH26.runPoliticalTransferOrSideline = runPoliticalTransferOrSideline;
  TH26.runHumanCoreAppointmentSeason = runHumanCoreAppointmentSeason;
  TH26.stepPillarsMonthly = stepPillarsMonthly;
})(typeof window !== 'undefined' ? window : globalThis);
