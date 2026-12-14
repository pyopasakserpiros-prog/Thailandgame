// ============================================================================
// 16_constitutional_politics.js — Milestone 3 (v0.6.0):
// 3-Stage Constitutional Amendment Engine, Dynamic CC Review,
// Citizen Signature Initiative (50,000 Signatures) & 77-Province Referendum
// ============================================================================
(function (root) {
  'use strict';

  const TH26 = (root.TH26 = root.TH26 || {});

  // 19 Reconciled Constitutional Amendment Patterns
  // HARD INVARIANT: Every electoral pattern preserves 400 constituency + 100 party-list = 500 MPs!
  const CONSTITUTIONAL_PATTERNS = [
    // --- Category 1: Electoral System (400 + 100 = 500 MPs preserved) ---
    {
      id: 'CA_ELEC_MMP',
      category: 'ELECTORAL',
      categoryTh: 'ระบบเลือกตั้ง',
      title: 'ระบบจัดสรรปันส่วนผสม (MMP Top-up ภายใน 100 บัญชีรายชื่อ)',
      shortTitle: 'สูตรเลือกตั้ง MMP',
      description: 'คำนวณ ส.ส. บัญชีรายชื่อ 100 ที่นั่งแบบชดเชยสัดส่วนคะแนนทั่วประเทศ (ยังคงเขต 400 + บัญชีรายชื่อ 100 = 500 ที่นั่ง)',
      requiresReferendum: false,
      core: false,
      axis: { econ: 0, social: 40, decentral: 30, inst: 45 },
      changes: { electoralFormula: 'MMP' },
      isAlreadyActive: (c) => c.electoralFormula === 'MMP'
    },
    {
      id: 'CA_ELEC_THRESHOLD_5',
      category: 'ELECTORAL',
      categoryTh: 'ระบบเลือกตั้ง',
      title: 'กำหนดเกณฑ์ขั้นต่ำ ส.ส. บัญชีรายชื่อ 5% (Anti-Fragmentation)',
      shortTitle: 'เกณฑ์บัญชีรายชื่อ 5%',
      description: 'พรรคการเมืองต้องได้คะแนนบัญชีรายชื่ออย่างน้อย 5% จึงมีสิทธิ์ได้รับจัดสรรที่นั่ง ลดปัญหาพรรคเล็กเบี้ยหัวแตก',
      requiresReferendum: false,
      core: false,
      axis: { econ: 15, social: -15, decentral: -10, inst: -20 },
      changes: { partyListThresholdPct: 5 },
      isAlreadyActive: (c) => (c.partyListThresholdPct || 0) >= 5
    },
    {
      id: 'CA_ELEC_GENDER_QUOTA',
      category: 'ELECTORAL',
      categoryTh: 'ระบบเลือกตั้ง',
      title: 'โควตาความเท่าเทียมผู้สมัครหญิงในบัญชีรายชื่อ 40%',
      shortTitle: 'โควตาผู้สมัครหญิง 40%',
      description: 'กำหนดให้ทุกพรรคการเมืองส่งผู้สมัครสตรีในสัดส่วนไม่น้อยกว่า 40% เพื่อยกระดับความเท่าเทียมในรัฐสภา',
      requiresReferendum: false,
      core: false,
      axis: { econ: 0, social: 65, decentral: 20, inst: 25 },
      changes: { genderQuotaPct: 40 },
      isAlreadyActive: (c) => (c.genderQuotaPct || 0) >= 40
    },
    {
      id: 'CA_ELEC_DIASPORA_E_VOTE',
      category: 'ELECTORAL',
      categoryTh: 'ระบบเลือกตั้ง',
      title: 'ระบบลงคะแนนดิจิทัลและขยายสิทธิ์คนไทยในต่างแดน',
      shortTitle: 'เลือกตั้งดิจิทัล E-Vote',
      description: 'เปิดให้ใช้สิทธิ์เลือกตั้งและประชามติผ่านระบบดิจิทัลยืนยันตัวตน เพิ่มอัตราผู้มาใช้สิทธิ์เขตเมืองและคนรุ่นใหม่',
      requiresReferendum: false,
      core: false,
      axis: { econ: 20, social: 55, decentral: 25, inst: 35 },
      changes: { digitalVotingEnabled: true },
      isAlreadyActive: (c) => !!c.digitalVotingEnabled
    },

    // --- Category 2: Senate & Bicameralism ---
    {
      id: 'CA_SEN_DIRECT',
      category: 'SENATE',
      categoryTh: 'วุฒิสภา',
      title: 'วุฒิสภาเลือกตั้งโดยตรงจากประชาชน 77 จังหวัด',
      shortTitle: 'ส.ว. เลือกตั้งโดยตรง',
      description: 'เปลี่ยนที่มาวุฒิสภาจากการเลือกกันเอง 20 กลุ่มอาชีพ เป็นการเลือกตั้งโดยตรงจากประชาชนทั่วประเทศ',
      requiresReferendum: true,
      core: true,
      axis: { econ: -10, social: 50, decentral: 45, inst: 55 },
      changes: { senateSelectionMode: 'DIRECT_ELECTION' },
      isAlreadyActive: (c) => c.senateSelectionMode === 'DIRECT_ELECTION' || c.senateSeats === 0
    },
    {
      id: 'CA_SEN_ABOLISH',
      category: 'SENATE',
      categoryTh: 'วุฒิสภา',
      title: 'ปฏิรูปรัฐสภาสู่ระบบสภาเดี่ยว (ยุบวุฒิสภา)',
      shortTitle: 'ระบบสภาเดี่ยว (ยุบ ส.ว.)',
      description: 'ยกเลิกวุฒิสภาและให้สภาผู้แทนราษฎร 500 คนเป็นผู้ใช้อำนาจนิติบัญญัติโดยสมบูรณ์ ลดงบประมาณและลดภาวะชะงักงัน',
      requiresReferendum: true,
      core: true,
      axis: { econ: -15, social: 70, decentral: 50, inst: 80 },
      changes: { senateSeats: 0, senateVetoPower: 'NONE', senateCanVotePm: false },
      isAlreadyActive: (c) => c.senateSeats === 0
    },
    {
      id: 'CA_SEN_STRENGTHEN',
      category: 'SENATE',
      categoryTh: 'วุฒิสภา',
      title: 'คืนอำนาจวุฒิสภาร่วมโหวตนายกรัฐมนตรีและยกระดับเกณฑ์ยับยั้ง',
      shortTitle: 'เพิ่มอำนาจ ส.ว. โหวตนายกฯ',
      description: 'ให้วุฒิสภามีสิทธิ์ร่วมลงมติเลือกนายกรัฐมนตรีและเพิ่มเกณฑ์เสียงสภาล่างที่ใช้หักล้างการยับยั้งกฎหมายเป็น 334 เสียง',
      requiresReferendum: true,
      core: true,
      axis: { econ: 10, social: -65, decentral: -50, inst: -75 },
      changes: { senateCanVotePm: true, senateOverrideThreshold: 334 },
      isAlreadyActive: (c) => !!c.senateCanVotePm || c.senateSeats === 0
    },
    {
      id: 'CA_SEN_SHORT_TERM',
      category: 'SENATE',
      categoryTh: 'วุฒิสภา',
      title: 'ลดวาระวุฒิสภาเหลือ 4 ปี และปรับเกณฑ์ยับยั้งเป็นกึ่งหนึ่ง',
      shortTitle: 'ลดวาระ ส.ว. เหลือ 4 ปี',
      description: 'ปรับวาระ ส.ว. จาก 5 ปีเหลือ 4 ปีให้สอดคล้องกับสภาผู้แทนราษฎร และลดเกณฑ์หักล้างการยับยั้งร่างกฎหมายเหลือ 251 เสียง',
      requiresReferendum: false,
      core: false,
      axis: { econ: 0, social: 25, decentral: 20, inst: 35 },
      changes: { senateTermYears: 4, senateOverrideThreshold: 251 },
      isAlreadyActive: (c) => (c.senateTermYears || 5) <= 4 || c.senateSeats === 0
    },

    // --- Category 3: Executive & Parliament ---
    {
      id: 'CA_PM_NO_LIMIT',
      category: 'EXECUTIVE',
      categoryTh: 'ฝ่ายบริหารและสภา',
      title: 'ยกเลิกเพดานวาระดำรงตำแหน่งนายกรัฐมนตรี 8 ปี',
      shortTitle: 'ยกเลิกเพดานนายกฯ 8 ปี',
      description: 'เปิดทางให้นายกรัฐมนตรีที่ได้รับความไว้วางใจจากสภาสามารถดำรงตำแหน่งต่อเนื่องได้โดยไม่จำกัดเพดาน 8 ปี',
      requiresReferendum: true,
      core: true,
      axis: { econ: 15, social: -35, decentral: -25, inst: -40 },
      changes: { pmTermLimitYears: 0 },
      isAlreadyActive: (c) => c.pmTermLimitYears === 0
    },
    {
      id: 'CA_PM_DIRECT_ELECT',
      category: 'EXECUTIVE',
      categoryTh: 'ฝ่ายบริหารและสภา',
      title: 'เลือกตั้งนายกรัฐมนตรีโดยตรงจากประชาชน (Direct PM)',
      shortTitle: 'เลือกตั้งนายกฯ โดยตรง',
      description: 'แยกการเลือกตั้งฝ่ายบริหารออกจากสภา เพิ่มเสถียรภาพรัฐบาลและลดความผันผวนจากการต่อรองเก้าอี้รัฐมนตรี',
      requiresReferendum: true,
      core: true,
      axis: { econ: 5, social: 35, decentral: 15, inst: 40 },
      changes: { directPmElection: true, m151DissolvesHouse: false },
      isAlreadyActive: (c) => !!c.directPmElection
    },
    {
      id: 'CA_CONSTRUCTIVE_M151',
      category: 'EXECUTIVE',
      categoryTh: 'ฝ่ายบริหารและสภา',
      title: 'อภิปรายไม่ไว้วางใจเชิงสร้างสรรค์ (Constructive M.151)',
      shortTitle: 'ม.151 เชิงสร้างสรรค์',
      description: 'ฝ่ายค้านต้องเสนอชื่อแคนดิเดตนายกรัฐมนตรีคนใหม่ที่มีเสียงหนุนชัดเจนพ่วงญัตติ ม.151 ลดภาวะสุญญากาศทางการเมือง',
      requiresReferendum: false,
      core: false,
      axis: { econ: 20, social: -10, decentral: 0, inst: -15 },
      changes: { constructiveM151: true },
      isAlreadyActive: (c) => !!c.constructiveM151
    },
    {
      id: 'CA_TERM_5YR',
      category: 'EXECUTIVE',
      categoryTh: 'ฝ่ายบริหารและสภา',
      title: 'ขยายวาระสภาผู้แทนราษฎรจาก 4 ปีเป็น 5 ปี',
      shortTitle: 'วาระสภา 5 ปี',
      description: 'เพิ่มความต่อเนื่องในการดำเนินนโยบายระยะยาวและลดต้นทุนจัดการเลือกตั้งบ่อยครั้ง',
      requiresReferendum: false,
      core: false,
      axis: { econ: 25, social: -20, decentral: -15, inst: -25 },
      changes: { houseTermYears: 5 },
      isAlreadyActive: (c) => (c.houseTermYears || 4) >= 5
    },

    // --- Category 4: Decentralization (Unified electedGovernorMode) ---
    {
      id: 'CA_ELECTED_GOV_TIER1',
      category: 'DECENTRALIZATION',
      categoryTh: 'กระจายอำนาจ',
      title: 'เลือกตั้งผู้ว่าราชการจังหวัดนำร่อง 15 จังหวัดเศรษฐกิจหลัก',
      shortTitle: 'เลือกตั้งผู้ว่าฯ นำร่อง 15 จว.',
      description: 'ขยายโมเดลเลือกตั้งผู้ว่าฯ จาก กทม. สู่ 15 จังหวัดเมืองหลัก (เชียงใหม่ ชลบุรี ขอนแก่น ภูเก็ต สงขลา โคราช ฯลฯ)',
      requiresReferendum: true,
      core: false,
      axis: { econ: 10, social: 45, decentral: 75, inst: 40 },
      changes: { electedGovernorMode: 'TIER1_15' },
      isAlreadyActive: (c) => c.electedGovernorMode === 'TIER1_15' || c.electedGovernorMode === 'ALL_76'
    },
    {
      id: 'CA_ELECTED_GOV_ALL',
      category: 'DECENTRALIZATION',
      categoryTh: 'กระจายอำนาจ',
      title: 'เลือกตั้งผู้ว่าราชการจังหวัดครบทั้ง 76 จังหวัดทั่วประเทศ',
      shortTitle: 'เลือกตั้งผู้ว่าฯ ทั่วประเทศ',
      description: 'ยุติการแต่งตั้งผู้ว่าราชการจังหวัดจากส่วนกลาง ให้ประชาชนในทุกจังหวัดเลือกผู้บริหารสูงสุดของจังหวัดโดยตรง',
      requiresReferendum: true,
      core: true,
      axis: { econ: -5, social: 60, decentral: 90, inst: 65 },
      changes: { electedGovernorMode: 'ALL_76' },
      isAlreadyActive: (c) => c.electedGovernorMode === 'ALL_76'
    },
    {
      id: 'CA_FISCAL_LOCAL',
      category: 'DECENTRALIZATION',
      categoryTh: 'กระจายอำนาจ',
      title: 'กระจายสัดส่วนรายได้ภาษีสู่ท้องถิ่น 50% (Fiscal Decentralization)',
      shortTitle: 'กระจายงบภาษีท้องถิ่น 50%',
      description: 'ยกระดับสัดส่วนรายได้ท้องถิ่นต่อรายได้รัฐบาลจาก 30% เป็น 50% เร่งการพัฒนาโครงสร้างพื้นฐานและบริการสาธารณะรายจังหวัด',
      requiresReferendum: false,
      core: false,
      axis: { econ: -10, social: 30, decentral: 80, inst: 35 },
      changes: { localFiscalSharePct: 50 },
      isAlreadyActive: (c) => (c.localFiscalSharePct || 30) >= 50
    },

    // --- Category 5: Judiciary, Watchdogs & Direct Democracy ---
    {
      id: 'CA_LIMIT_DISSOLVE',
      category: 'JUDICIARY',
      categoryTh: 'องค์กรอิสระและสิทธิ',
      title: 'จำกัดอำนาจยุบพรรคการเมือง (ลงโทษเฉพาะกรรมการบริหาร)',
      shortTitle: 'จำกัดอำนาจยุบพรรค',
      description: 'ห้ามยุบพรรคการเมืองทั้งพรรคจากความผิดส่วนบุคคล ให้ลงโทษเฉพาะกรรมการบริหารพรรคที่กระทำผิดเพื่อคุ้มครองเจตจำนงผู้เลือกตั้ง',
      requiresReferendum: true,
      core: true,
      axis: { econ: 0, social: 55, decentral: 35, inst: 70 },
      changes: { partyDissolutionRestricted: true },
      isAlreadyActive: (c) => !!c.partyDissolutionRestricted
    },
    {
      id: 'CA_IMPEACH_WATCHDOG',
      category: 'JUDICIARY',
      categoryTh: 'องค์กรอิสระและสิทธิ',
      title: 'กลไกรัฐสภาถอดถอนกรรมการองค์กรอิสระ (Check the Watchdogs)',
      shortTitle: 'สภาถอดถอนองค์กรอิสระ',
      description: 'เปิดทางให้รัฐสภาด้วยคะแนนเสียง 2 ใน 3 สามารถยื่นถอดถอนกรรมการองค์กรอิสระที่ปฏิบัติหน้าที่มิชอบได้',
      requiresReferendum: true,
      core: true,
      axis: { econ: 0, social: 40, decentral: 30, inst: 60 },
      changes: { parliamentCanImpeachWatchdog: true },
      isAlreadyActive: (c) => !!c.parliamentCanImpeachWatchdog
    },
    {
      id: 'CA_DEBT_BRAKE',
      category: 'JUDICIARY',
      categoryTh: 'องค์กรอิสระและสิทธิ',
      title: 'บัญญัติเพดานหนี้สาธารณะระดับรัฐธรรมนูญ 65% ต่อ GDP',
      shortTitle: 'เพดานหนี้ รธน. 65% GDP',
      description: 'ลดเพดานหนี้สาธารณะจาก 70% เหลือ 65% ต่อ GDP ในระดับรัฐธรรมนูญ สร้างวินัยการคลังและเพิ่มความเชื่อมั่นตลาดพันธบัตร',
      requiresReferendum: false,
      core: false,
      axis: { econ: 55, social: -15, decentral: -10, inst: -10 },
      changes: { constitutionalDebtCeilingPct: 65 },
      isAlreadyActive: (c) => (c.constitutionalDebtCeilingPct || 70) <= 65
    },
    {
      id: 'CA_DIRECT_REF_CDA',
      category: 'JUDICIARY',
      categoryTh: 'องค์กรอิสระและสิทธิ',
      title: 'ปลดล็อกเงื่อนไขแก้รัฐธรรมนูญและเปิดสิทธิ์เข้าชื่อประชาชน 50,000 ชื่อ',
      shortTitle: 'ปลดล็อกแก้ รธน. & ประชาชนเข้าชื่อ',
      description: 'ลดเงื่อนไขเสียง ส.ว. ในการแก้รัฐธรรมนูญเหลือ 0% และรับรองกลไกภาคประชาชนเข้าชื่อ 50,000 รายชื่อเสนอร่างแก้ รธน. โดยตรง',
      requiresReferendum: true,
      core: true,
      axis: { econ: -10, social: 75, decentral: 65, inst: 85 },
      changes: {
        amendmentRules: { houseMajorityPct: 50, senateFloorPct: 0, oppFloorPct: 10 },
        citizenInitiativeEnabled: true
      },
      isAlreadyActive: (c) => !!c.citizenInitiativeEnabled && c.amendmentRules && c.amendmentRules.senateFloorPct === 0
    }
  ];

  // Top 15 Tier-1 economic hub provinces for CA_ELECTED_GOV_TIER1 (excluding BKK which is always elected)
  const TIER1_GOVERNOR_PROVINCES = new Set([
    'CMI', 'CBI', 'RYG', 'KKN', 'NMA', 'PKT', 'SKA', 'SPK', 'NBI', 'PTE', 'AYA', 'SKN', 'UBN', 'UDN', 'SNI'
  ]);

  const PATTERN_BY_ID = Object.create(null);
  for (let i = 0; i < CONSTITUTIONAL_PATTERNS.length; i++) {
    PATTERN_BY_ID[CONSTITUTIONAL_PATTERNS[i].id] = CONSTITUTIONAL_PATTERNS[i];
  }

  function ensureConstitutionFields(world) {
    if (!world) return null;
    if (!world.constitution) {
      world.constitution = TH26.Constitution ? TH26.Constitution.createDefault() : {};
    }
    const c = world.constitution;
    if (!c.electoralFormula) c.electoralFormula = 'PARALLEL';
    if (c.partyListThresholdPct == null) c.partyListThresholdPct = 0;
    if (c.genderQuotaPct == null) c.genderQuotaPct = 0;
    if (c.digitalVotingEnabled == null) c.digitalVotingEnabled = false;
    if (!c.electedGovernorMode) c.electedGovernorMode = 'NONE';
    if (c.localFiscalSharePct == null) c.localFiscalSharePct = 30;
    if (c.constructiveM151 == null) c.constructiveM151 = false;
    if (c.directPmElection == null) c.directPmElection = false;
    if (c.partyDissolutionRestricted == null) c.partyDissolutionRestricted = false;
    if (c.parliamentCanImpeachWatchdog == null) c.parliamentCanImpeachWatchdog = false;
    if (c.constitutionalDebtCeilingPct == null) c.constitutionalDebtCeilingPct = 70;
    if (c.citizenInitiativeEnabled == null) c.citizenInitiativeEnabled = false;
    if (c.activeAmendment === undefined) c.activeAmendment = null;
    if (c.lastReferendum === undefined) c.lastReferendum = null;
    if (!Array.isArray(c.referendumHistory)) c.referendumHistory = [];
    if (!Array.isArray(c.amendmentAttempts)) c.amendmentAttempts = [];
    if (c.lastAmendmentTick == null) c.lastAmendmentTick = -999;
    return c;
  }

  // Dynamic Constitutional Court President lookup — NEVER hardcode 'NPC_WD_CC'!
  function getConstitutionalCourtChief(world) {
    const watchdogs = (world && world.corruption && world.corruption.watchdogs) || [];
    const cc = watchdogs.find((w) => w && w.id === 'CC');
    if (!cc || !cc.chiefId) return null;
    return world.npcById[cc.chiefId] || null;
  }

  function ideologyAffinity(party, axis) {
    if (!party || !party.ideology6 || !axis) return 0;
    const id6 = party.ideology6;
    let sum = 0;
    let cnt = 0;
    const keys = ['econ', 'social', 'national', 'authority', 'welfare', 'decentral', 'inst'];
    for (let i = 0; i < keys.length; i++) {
      const k = keys[i];
      if (typeof axis[k] === 'number') {
        // R1-10: Map virtual 'inst' (+reform / -order) to canonical -id6.authority
        let pVal = 0;
        if (k === 'inst') {
          pVal = typeof id6.inst === 'number'
            ? id6.inst
            : -(typeof id6.authority === 'number' ? id6.authority : 0);
        } else if (typeof id6[k] === 'number') {
          pVal = id6[k];
        }
        sum += (pVal * axis[k]) / 100;
        cnt++;
      }
    }
    return cnt > 0 ? sum / cnt : 0;
  }

  function pickCandidatePatternForParty(world, party, rng) {
    const c = ensureConstitutionFields(world);
    const eligible = CONSTITUTIONAL_PATTERNS.filter((pat) => !pat.isAlreadyActive(c));
    if (!eligible.length) return null;

    let bestPat = null;
    let bestScore = -1e9;
    for (let i = 0; i < eligible.length; i++) {
      const pat = eligible[i];
      let sc = ideologyAffinity(party, pat.axis) * 1.15 + rng.float(-12, 12);

      // Contextual situational pressure (balanced across all 5 categories!)
      if (pat.id === 'CA_DEBT_BRAKE' && world.economy.publicDebtPct >= 66) sc += 10;
      if (pat.id === 'CA_CONSTRUCTIVE_M151' && world.parliament.govStability < 54 && party.inGovernment) sc += 16;
      if (pat.id === 'CA_ELEC_THRESHOLD_5' && party.totalSeats >= 100) sc += 14;
      if (pat.id === 'CA_ELEC_MMP' && party.totalSeats < 95 && !party.inGovernment) sc += 15;
      if (pat.id === 'CA_ELEC_DIASPORA_E_VOTE' && world.society.media.socialViralTemp > 45) sc += 14;
      if (pat.id === 'CA_LIMIT_DISSOLVE' && (world.corruption.activeCases.length >= 2 || !party.inGovernment)) sc += 15;
      if (pat.id === 'CA_PM_NO_LIMIT' && party.id === world.parliament.pmPartyId) sc += 13;
      if ((pat.id === 'CA_ELECTED_GOV_TIER1' || pat.id === 'CA_FISCAL_LOCAL') && world.society.unrest > 32) sc += 16;
      if (pat.id === 'CA_SEN_DIRECT' && (world.parliament.senateBlockedBills || 0) >= 1) sc += 15;
      if (pat.id === 'CA_SEN_ABOLISH' && (world.parliament.senateBlockedBills || 0) >= 3) sc += 14;
      if (pat.id === 'CA_DIRECT_REF_CDA' && c.amendmentAttempts.filter((a) => !a.passed).length >= 1) sc += 16;

      if (sc > bestScore) {
        bestScore = sc;
        bestPat = pat;
      }
    }
    return bestScore > -15 ? bestPat : null;
  }

  // Launch an amendment into Stage 1 (Reception) — used by both Autonomous NPCs, Citizen Initiative & God-Sandbox
  function proposePattern(world, patternId, rng, proposerId, sourceType) {
    const c = ensureConstitutionFields(world);
    if (!c || c.activeAmendment) return null;
    const pat = PATTERN_BY_ID[patternId];
    if (!pat || pat.isAlreadyActive(c)) return null;

    const proposer = proposerId ? world.npcById[proposerId] : null;
    const proposerParty = proposer && proposer.partyId
      ? world.parties.find((p) => p.id === proposer.partyId)
      : null;

    const origin = sourceType || (proposer ? 'PARLIAMENT' : 'CITIZEN_INITIATIVE');
    const proposerLabel = origin === 'CITIZEN_INITIATIVE'
      ? 'ภาคประชาชน (เข้าชื่อ 50,000+ รายชื่อ)'
      : (proposer ? `${proposer.name}${proposerParty ? ` (${proposerParty.name})` : ''}` : 'สมาชิกรัฐสภา');

    const amend = {
      id: `AMEND_${world.tick}_${pat.id}`,
      patternId: pat.id,
      category: pat.category,
      categoryTh: pat.categoryTh,
      title: pat.title,
      shortTitle: pat.shortTitle,
      description: pat.description,
      origin,
      proposerId: proposer ? proposer.id : null,
      proposerPartyId: proposerParty ? proposerParty.id : null,
      proposerLabel,
      stage: 'STAGE_1_RECEPTION',
      stageLabelTh: 'วาระที่ 1: รับหลักการ',
      startedTick: world.tick,
      stageEndsTick: world.tick + 14,
      requiresReferendum: !!pat.requiresReferendum,
      ccReviewStatus: 'NONE', // 'NONE' | 'ALLOWED' | 'REQUIRE_REFERENDUM' | 'STRUCK_DOWN'
      ccReviewReasonTh: '',
      stage1Votes: null,
      stage3Votes: null,
      referendumDaysLeft: 0,
      referendumPollYesPct: 50,
      publicHeat: origin === 'CITIZEN_INITIATIVE' ? 68 : 48
    };

    c.activeAmendment = amend;
    c.lastAmendmentTick = world.tick;

    if (world.society && world.society.media) {
      world.society.media.socialViralTemp = Math.round(TH26.clamp((world.society.media.socialViralTemp || 48) + 12, 18, 95));
    }

    TH26.addChronicle(
      world, 'LAW',
      origin === 'CITIZEN_INITIATIVE'
        ? `ภาคประชาชนยื่น 50,000 รายชื่อเสนอแก้รัฐธรรมนูญ: ${pat.shortTitle}`
        : `ยื่นร่างแก้ไขรัฐธรรมนูญเข้าสภา: ${pat.shortTitle}`,
      `${proposerLabel} เสนอ "${pat.title}" เข้าสู่วาระที่ 1 รับหลักการ — ${pat.description}`,
      proposer ? proposer.id : null,
      'headline',
      `วาระที่ 1 จะลงมติภายใน 14 วัน${pat.requiresReferendum ? ' (ต้องทำประชามติหากผ่านวาระ 3)' : ''}`
    );

    if (world.bus) {
      world.bus.emit('AMENDMENT_PROPOSED', world, amend, rng);
    }
    return amend;
  }

  function tallyAmendmentVote(world, amend, pat, stageNum, rng) {
    const c = ensureConstitutionFields(world);
    const rules = c.amendmentRules || { houseMajorityPct: 50, senateFloorPct: 33.3, oppFloorPct: 20 };

    let houseYes = 0;
    let houseNo = 0;
    let oppYes = 0;
    let oppTotal = 0;
    const partyVotes = [];

    const activeParties = world.parties.filter((p) => p.active && p.totalSeats > 0);
    for (let i = 0; i < activeParties.length; i++) {
      const p = activeParties[i];
      if (!p.inGovernment) oppTotal += p.totalSeats;
      const ldr = world.npcById[p.leaderId];
      const aff = ideologyAffinity(p, pat.axis);
      const isProposerParty = amend.proposerPartyId && p.id === amend.proposerPartyId;
      const propPartyObj = amend.proposerPartyId ? world.parties.find((x) => x.id === amend.proposerPartyId) : null;
      const sameBloc = !!(propPartyObj && propPartyObj.inGovernment === p.inGovernment);
      const isCitizen = amend.origin === 'CITIZEN_INITIATIVE';

      let yesBase = 44 + aff * 0.85 + (isProposerParty ? 36 : (sameBloc ? 14 : 0)) + (isCitizen ? (p.inGovernment ? 10 : 18) : 0) + (pat.requiresReferendum ? 4 : 0);
      if (stageNum === 3) yesBase += 11; // Stage 2 committee compromise builds broader consensus
      if (pat.id === 'CA_SEN_ABOLISH' && p.inGovernment && aff < 10) yesBase -= 12;
      if (pat.id === 'CA_DEBT_BRAKE' && world.economy.publicDebtPct >= 66) yesBase += 6;

      const dec = TH26.Mind.evaluateOptions(world, ldr, 'VOTE_AMENDMENT', [
        {
          id: 'YES',
          label: `เห็นชอบร่างแก้ รธน. (${pat.shortTitle})`,
          baseScore: yesBase,
          values: { justice: pat.axis.inst > 0 ? 0.9 : 0.3, order: pat.axis.inst < 0 ? 0.9 : 0.3, autonomy: pat.axis.decentral > 20 ? 0.9 : 0.3 },
          drives: { power: isProposerParty ? 0.9 : 0.4, honor: 0.6 },
          targetId: amend.proposerId,
          relationSign: 1,
          risk: pat.core ? 28 : 14
        },
        {
          id: 'NO',
          label: `ไม่เห็นชอบ/งดออกเสียงร่างแก้ รธน. (${pat.shortTitle})`,
          baseScore: 54 - aff * 0.7 - (isProposerParty ? 30 : 0),
          values: { order: 0.85, security: 0.6 },
          drives: { security: 0.7 },
          targetId: amend.proposerId,
          relationSign: -1,
          risk: isCitizen && amend.publicHeat > 65 ? 25 : 12
        }
      ], rng);

      const votedYes = dec.chosen.id === 'YES';
      const discipline = rng.float(0.88, 1.0);
      const pYes = votedYes ? Math.round(p.totalSeats * discipline) : Math.round(p.totalSeats * (1 - discipline) * 0.5);
      const pNo = p.totalSeats - pYes;
      houseYes += pYes;
      houseNo += pNo;
      if (!p.inGovernment) oppYes += pYes;
      partyVotes.push({ partyId: p.id, partyName: p.name, votedYes, yesSeats: pYes, noSeats: pNo });
    }

    // Senate Vote (strictly guarded for senateSeats === 0!)
    const activeSenSeats = typeof c.senateSeats === 'number' ? c.senateSeats : 200;
    let senateYes = 0;
    let senateNo = 0;
    if (activeSenSeats > 0) {
      // Senate institutional bias: strongly resists CA_SEN_ABOLISH, favors CA_SEN_STRENGTHEN, moderates others
      const senBias =
        pat.id === 'CA_SEN_ABOLISH' ? -36
        : pat.id === 'CA_SEN_STRENGTHEN' ? 32
        : pat.id === 'CA_DIRECT_REF_CDA' ? -18
        : pat.id === 'CA_SEN_DIRECT' ? -14
        : pat.id === 'CA_DEBT_BRAKE' ? 8
        : pat.id === 'CA_CONSTRUCTIVE_M151' ? 16
        : (c.senateSelectionMode === 'DIRECT_ELECTION' ? 12 : -6);

      const groups = (world.parliament && world.parliament.senateGroups) || [];
      if (groups.length > 0) {
        let countedSen = 0;
        for (let i = 0; i < groups.length; i++) {
          const g = groups[i];
          const gSeats = g.seats || 0;
          if (gSeats <= 0) continue;
          countedSen += gSeats;
          const gYesRate = TH26.clamp(0.46 + (senBias / 100) + ((g.independence || 50) - 50) * 0.004 + rng.gaussian(0, 0.14), 0.05, 0.95);
          const gy = Math.round(gSeats * gYesRate);
          senateYes += gy;
          senateNo += (gSeats - gy);
        }
        if (countedSen === 0) {
          senateYes = Math.round(activeSenSeats * TH26.clamp(0.42 + senBias / 100, 0.05, 0.92));
          senateNo = activeSenSeats - senateYes;
        }
      } else {
        senateYes = Math.round(activeSenSeats * TH26.clamp(0.42 + senBias / 100, 0.05, 0.92));
        senateNo = activeSenSeats - senateYes;
      }
    }

    const totalHouse = Math.max(1, houseYes + houseNo);
    const houseNeed = Math.floor((totalHouse * (rules.houseMajorityPct || 50)) / 100) + 1;
    const senNeed = activeSenSeats > 0 ? Math.ceil((activeSenSeats * (rules.senateFloorPct || 0)) / 100) : 0;
    const oppNeed = (stageNum === 3 && oppTotal > 0 && (rules.oppFloorPct || 0) > 0)
      ? Math.ceil((oppTotal * (rules.oppFloorPct || 0)) / 100)
      : 0;

    const passHouse = houseYes >= houseNeed;
    const passSenate = activeSenSeats === 0 || senateYes >= senNeed;
    const passOpp = oppNeed === 0 || oppYes >= oppNeed;
    const passed = passHouse && passSenate && passOpp;

    return {
      stage: stageNum,
      houseYes, houseNo, houseNeed, passHouse,
      senateYes, senateNo, activeSenSeats, senNeed, passSenate,
      oppYes, oppTotal, oppNeed, passOpp,
      passed,
      partyVotes
    };
  }

  function runConstitutionalCourtReview(world, amend, pat, rng) {
    const ccChief = getConstitutionalCourtChief(world);
    const evRisk = pat.core ? 44 : 24;
    const dec = TH26.Mind.evaluateOptions(world, ccChief, 'CC_AMENDMENT_REVIEW', [
      {
        id: 'ALLOW_PROCEED',
        label: 'วินิจฉัยให้รัฐสภาเดินหน้าลงมติวาระ 3 ได้ตามอำนาจหน้าที่',
        baseScore: 46 + (pat.core ? -8 : 14),
        values: { justice: 0.85, autonomy: 0.6 },
        drives: { honor: 0.7 },
        risk: evRisk * 0.5
      },
      {
        id: 'REQUIRE_REFERENDUM',
        label: 'ชี้ขาดว่าต้องจัดทำประชามติประชาชน 77 จังหวัดก่อนประกาศใช้',
        baseScore: 42 + (pat.core ? 14 : -10),
        values: { justice: 0.95, order: 0.8 },
        drives: { honor: 0.8, security: 0.6 },
        risk: 16
      },
      {
        id: 'STRIKE_DOWN',
        label: 'วินิจฉัยว่าร่างแก้ไขขัดหลักการพื้นฐานรัฐธรรมนูญ — ให้ตกไป',
        baseScore: 22 + (pat.id === 'CA_SEN_ABOLISH' ? 16 : pat.core ? 10 : -8),
        values: { order: 1.0, tradition: 0.9 },
        drives: { power: 0.7, security: 0.8 },
        risk: 42
      }
    ], rng);

    const chiefName = ccChief ? ccChief.name : 'ประธานศาลรัฐธรรมนูญ';
    if (dec.chosen.id === 'STRIKE_DOWN') {
      amend.ccReviewStatus = 'STRUCK_DOWN';
      amend.ccReviewReasonTh = dec.reasonTh;
      world.society.unrest = TH26.round1(TH26.clamp(TH26.finiteNum(world.society.unrest, 18) + 6.5, 0, 100));
      const ccWd = world.corruption.watchdogs.find((w) => w.id === 'CC');
      if (ccWd) ccWd.trust = TH26.round1(TH26.clamp(TH26.finiteNum(ccWd.trust, 58) - 4.5, 10, 95));

      const c = ensureConstitutionFields(world);
      c.amendmentAttempts.unshift({
        tick: world.tick,
        dateTh: TH26.tickToDateObj(world.tick).th,
        patternId: pat.id,
        title: pat.shortTitle,
        passed: false,
        stageFailed: 'ศาลรัฐธรรมนูญตีตก (วาระ 2)',
        proposerLabel: amend.proposerLabel
      });
      if (c.amendmentAttempts.length > 20) c.amendmentAttempts.length = 20;
      c.activeAmendment = null;

      TH26.addChronicle(
        world, 'SCANDAL',
        `ศาลรัฐธรรมนูญตีตกร่างแก้ รธน.! "${pat.shortTitle}" ยุติลงกลางวาระที่ 2`,
        `${chiefName} และคณะตุลาการวินิจฉัยว่าร่างแก้ไขขัดหลักการพื้นฐาน (${dec.reasonTh}) ก่อแรงกระเพื่อมทางการเมืองทันที`,
        ccChief ? ccChief.id : null,
        'headline',
        'คำวินิจฉัยศาลรัฐธรรมนูญมีผลผูกพันทุกองค์กร'
      );
      return false;
    }

    if (dec.chosen.id === 'REQUIRE_REFERENDUM') {
      amend.ccReviewStatus = 'REQUIRE_REFERENDUM';
      amend.ccReviewReasonTh = dec.reasonTh;
      amend.requiresReferendum = true;
      TH26.addChronicle(
        world, 'LAW',
        `ศาล รธน. ชี้ขาด "${pat.shortTitle}" เดินหน้าต่อได้ แต่ต้องทำประชามติ`,
        `${chiefName} วินิจฉัยให้สภาลงมติวาระ 3 ได้ แต่บังคับจัดทำประชามติทั่วประเทศ 77 จังหวัดก่อนมีผลบังคับใช้ (${dec.reasonTh})`,
        ccChief ? ccChief.id : null,
        'major',
        'คำวินิจฉัยกลางวาระที่ 2'
      );
      return true;
    }

    amend.ccReviewStatus = 'ALLOWED';
    amend.ccReviewReasonTh = dec.reasonTh;
    TH26.addChronicle(
      world, 'LAW',
      `ศาล รธน. ยกคำร้อง! ร่างแก้ รธน. "${pat.shortTitle}" ผ่านด่านสู่การโหวตวาระ 3`,
      `${chiefName} วินิจฉัยว่ารัฐสภามีอำนาจพิจารณาแก้ไขเพิ่มเติมได้ตามกรอบรัฐธรรมนูญ (${dec.reasonTh})`,
      ccChief ? ccChief.id : null,
      'minor',
      'ยกคำร้องผู้คัดค้านในวาระที่ 2'
    );
    return true;
  }

  function enactAmendment(world, amend, pat, rng, refResult) {
    const c = ensureConstitutionFields(world);
    const ok = TH26.Constitution && TH26.Constitution.applyAmendment(world, pat, {
      proposerId: amend.proposerId,
      proposerLabel: amend.proposerLabel,
      referendumYesPct: refResult ? refResult.nationalYesPct : null
    });
    if (!ok) return;

    // Systemic live side-effects upon enactment!
    if (pat.id === 'CA_SEN_ABOLISH') {
      c.senateSeats = 0;
      if (world.parliament) {
        world.parliament.senateSeats = 0;
        if (Array.isArray(world.parliament.senateGroups)) {
          for (let i = 0; i < world.parliament.senateGroups.length; i++) {
            world.parliament.senateGroups[i].seats = 0;
          }
        }
      }
      for (let i = 0; i < world.npcs.length; i++) {
        if (world.npcs[i].roleType === 'SENATOR' && !world.npcs[i].retired) {
          world.npcs[i].retired = true;
          world.npcs[i].roleTitle = 'อดีตสมาชิกวุฒิสภา (ยุบสภาสูงตาม รธน.)';
        }
      }
      if (world.pillars && world.pillars.speakers && world.pillars.speakers.senateSpeakerId) {
        const senSpk = world.npcById[world.pillars.speakers.senateSpeakerId];
        if (senSpk && !senSpk.retired) {
          senSpk.retired = true;
          senSpk.roleTitle = 'อดีตประธานวุฒิสภา (ยุบสภาสูงตาม รธน.)';
        }
        world.pillars.speakers.senateSpeakerId = null;
        world.pillars.speakers.senateSpeakerName = '';
      }
    } else if (pat.id === 'CA_DEBT_BRAKE') {
      world.economy.setIndex = TH26.round1(TH26.clamp(world.economy.setIndex * 1.018, TH26.LIMITS.SET_MIN, TH26.LIMITS.SET_MAX));
      if (world.sovereign && typeof world.sovereign.bondYield10YPct === 'number') {
        world.sovereign.bondYield10YPct = TH26.round2(TH26.clamp(world.sovereign.bondYield10YPct - 0.18, 1.10, 8.20));
      }
    } else if (pat.id === 'CA_FISCAL_LOCAL') {
      for (let i = 0; i < world.provinces.length; i++) {
        world.provinces[i].approval = TH26.round1(TH26.clamp((world.provinces[i].approval || 50) + 3.5, 5, 95));
      }
    } else if (pat.id === 'CA_DIRECT_REF_CDA') {
      world.society.unrest = TH26.round1(TH26.clamp(TH26.finiteNum(world.society.unrest, 18) - 6, 0, 100));
    }

    c.amendmentAttempts.unshift({
      tick: world.tick,
      dateTh: TH26.tickToDateObj(world.tick).th,
      patternId: pat.id,
      title: pat.shortTitle,
      passed: true,
      stageFailed: null,
      proposerLabel: amend.proposerLabel,
      referendumYesPct: refResult ? refResult.nationalYesPct : null
    });
    if (c.amendmentAttempts.length > 20) c.amendmentAttempts.length = 20;

    c.activeAmendment = null;

    const refNote = refResult
      ? ` หลังผ่านประชามติทั่วประเทศ 77 จังหวัดด้วยคะแนนเห็นชอบ ${refResult.nationalYesPct}% (ผู้มาใช้สิทธิ์ ${refResult.nationalTurnoutPct}%)`
      : ' หลังผ่านความเห็นชอบรัฐสภาครบ 3 วาระ';

    TH26.addChronicle(
      world, 'LAW',
      `ประกาศใช้รัฐธรรมนูญฉบับแก้ไขใหม่! "${pat.shortTitle}" มีผลบังคับใช้แล้ว`,
      `"${pat.title}" มีผลบังคับใช้ตามกฎหมาย${refNote} — ${pat.description}`,
      amend.proposerId || null,
      'headline',
      `แก้ไขรัฐธรรมนูญสำเร็จครั้งที่ ${(c.amendmentHistory || []).length}`
    );

    if (world.bus) {
      world.bus.emit('CONSTITUTION_AMENDED', world, { pattern: pat, amend, referendum: refResult || null }, rng);
    }
  }

  function resolve77ProvinceReferendum(world, amend, pat, rng) {
    const c = ensureConstitutionFields(world);
    const provincesMap = Object.create(null);
    let weightedYes = 0;
    let weightedTurnout = 0;
    let totalWeight = 0;
    let yesProvinces = 0;
    let noProvinces = 0;

    const proposerParty = amend.proposerPartyId
      ? world.parties.find((p) => p.id === amend.proposerPartyId)
      : null;

    for (let i = 0; i < world.provinces.length; i++) {
      const pr = world.provinces[i];
      const isUrban = !!(pr.isSpecial || (pr.gppB || 0) >= 250 || (pr.mpSeats || 1) >= 6);
      const isSouth = pr.region === 'SOUTH';
      const isIsan = pr.region === 'NORTHEAST';
      const isNorth = pr.region === 'NORTH';

      // Base support driven by urbanization, regional political culture, local clan/PAO alignment & citizen approval
      let yesScore = 49.5;
      if (pat.axis.social > 20) yesScore += isUrban ? 8.5 : (isIsan || isNorth ? 3.5 : -4.0);
      if (pat.axis.social < -20) yesScore += isSouth ? 7.5 : (isUrban ? -6.5 : 2.5);
      if (pat.axis.decentral > 30) yesScore += (!pr.isSpecial ? 6.0 : 4.0) + (isNorth || isIsan ? 4.5 : 0);
      if (pat.axis.econ > 25) yesScore += isUrban ? 5.5 : -2.5;
      if (pat.axis.inst > 35 && amend.origin === 'CITIZEN_INITIATIVE') yesScore += 5.0;

      // Clan & PAO partisan cue
      if (proposerParty) {
        if (pr.paoPartyId === proposerParty.id) yesScore += 5.5;
        if (pr.clan && pr.clan.partyId === proposerParty.id) yesScore += 4.5;
      }

      // Local economic/approval climate
      yesScore += ((pr.approval || 50) - 50) * (proposerParty && proposerParty.inGovernment ? 0.16 : -0.10);
      yesScore += rng.gaussian(0, 7.2);
      const yesPct = TH26.round1(TH26.clamp(yesScore, 14, 88));

      const turnoutBase = 58 + (isUrban ? 7.5 : 2.0) + (c.digitalVotingEnabled ? 4.8 : 0) + (amend.publicHeat || 50) * 0.12;
      const turnoutPct = TH26.round1(TH26.clamp(turnoutBase + rng.gaussian(0, 4.5), 38, 91));

      provincesMap[pr.id] = {
        id: pr.id,
        name: pr.name,
        region: pr.region,
        yesPct,
        noPct: TH26.round1(100 - yesPct),
        turnoutPct
      };

      const weight = Math.max(1, pr.mpSeats || 1) * (turnoutPct / 65);
      weightedYes += yesPct * weight;
      weightedTurnout += turnoutPct * Math.max(1, pr.mpSeats || 1);
      totalWeight += weight;

      if (yesPct > 50) yesProvinces++;
      else noProvinces++;
    }

    const totalSeatsW = world.provinces.reduce((s, pr) => s + Math.max(1, pr.mpSeats || 1), 0) || 400;
    const nationalYesPct = TH26.round1(totalWeight > 0 ? weightedYes / totalWeight : 50);
    const nationalTurnoutPct = TH26.round1(weightedTurnout / totalSeatsW);
    const passed = nationalYesPct > 50.0;

    const refResult = {
      tick: world.tick,
      dateTh: TH26.tickToDateObj(world.tick).th,
      patternId: pat.id,
      title: pat.title,
      shortTitle: pat.shortTitle,
      proposerLabel: amend.proposerLabel,
      nationalYesPct,
      nationalNoPct: TH26.round1(100 - nationalYesPct),
      nationalTurnoutPct,
      yesProvinces,
      noProvinces,
      passed,
      provinces: provincesMap
    };

    c.lastReferendum = refResult;
    c.referendumHistory.unshift({
      tick: refResult.tick,
      dateTh: refResult.dateTh,
      patternId: pat.id,
      shortTitle: pat.shortTitle,
      nationalYesPct,
      nationalTurnoutPct,
      yesProvinces,
      noProvinces,
      passed
    });
    if (c.referendumHistory.length > 12) c.referendumHistory.length = 12;

    if (passed) {
      enactAmendment(world, amend, pat, rng, refResult);
    } else {
      c.amendmentAttempts.unshift({
        tick: world.tick,
        dateTh: refResult.dateTh,
        patternId: pat.id,
        title: pat.shortTitle,
        passed: false,
        stageFailed: `ไม่ผ่านประชามติ (${nationalYesPct}%)`,
        proposerLabel: amend.proposerLabel,
        referendumYesPct: nationalYesPct
      });
      if (c.amendmentAttempts.length > 20) c.amendmentAttempts.length = 20;
      c.activeAmendment = null;

      TH26.addChronicle(
        world, 'ELECTION',
        `ประชามติคว่ำร่างแก้ รธน.! "${pat.shortTitle}" ได้เสียงเห็นชอบเพียง ${nationalYesPct}%`,
        `ผลประชามติ 77 จังหวัด: เห็นชอบนำ ${yesProvinces} จังหวัด ไม่เห็นชอบนำ ${noProvinces} จังหวัด (ผู้มาใช้สิทธิ์ ${nationalTurnoutPct}%) ร่างแก้ไขจึงตกไป`,
        amend.proposerId || null,
        'headline',
        `ไม่ผ่านเกณฑ์เสียงข้างมากเกิน 50%`
      );
    }
    return refResult;
  }

  // Daily cadence: advances active 45-day referendum countdown
  function stepConstitutionalPoliticsDaily(world, rng) {
    const c = ensureConstitutionFields(world);
    if (!c || !c.activeAmendment) return;
    const amend = c.activeAmendment;
    if (amend.stage !== 'REFERENDUM') return;

    amend.referendumDaysLeft = Math.max(0, (amend.referendumDaysLeft || 0) - 1);
    if (world.tick % 7 === 0 && amend.referendumDaysLeft > 0) {
      amend.referendumPollYesPct = TH26.round1(TH26.clamp(
        (amend.referendumPollYesPct || 50) + rng.gaussian(0, 2.1), 28, 74
      ));
    }
    if (amend.referendumDaysLeft <= 0) {
      const pat = PATTERN_BY_ID[amend.patternId];
      if (pat) {
        resolve77ProvinceReferendum(world, amend, pat, rng);
      } else {
        c.activeAmendment = null;
      }
    }
  }

  // Weekly cadence: advances Stages 1 -> 2 -> 3 or triggers autonomous new proposal
  function stepConstitutionalPoliticsWeekly(world, rng) {
    const c = ensureConstitutionFields(world);
    if (!c) return;
    if (world.election && world.election.active) return;

    // A. Advance an active parliamentary amendment
    if (c.activeAmendment) {
      const amend = c.activeAmendment;
      const pat = PATTERN_BY_ID[amend.patternId];
      if (!pat) { c.activeAmendment = null; return; }
      if (amend.stage === 'REFERENDUM') return; // Handled daily

      if (amend.stage === 'STAGE_1_RECEPTION' && world.tick >= amend.stageEndsTick) {
        const res = tallyAmendmentVote(world, amend, pat, 1, rng);
        amend.stage1Votes = {
          houseYes: res.houseYes, houseNo: res.houseNo, houseNeed: res.houseNeed,
          senateYes: res.senateYes, senateNo: res.senateNo, senNeed: res.senNeed, activeSenSeats: res.activeSenSeats,
          passed: res.passed
        };
        if (res.passed) {
          amend.stage = 'STAGE_2_COMMITTEE';
          amend.stageLabelTh = 'วาระที่ 2: ชั้นกรรมาธิการแปรญัตติ';
          amend.stageEndsTick = world.tick + 28;
          amend.publicHeat = TH26.round1(TH26.clamp((amend.publicHeat || 50) + 12, 10, 100));
          TH26.addChronicle(
            world, 'LAW',
            `ผ่านวาระที่ 1! รัฐสภารับหลักการแก้ รธน. "${pat.shortTitle}"`,
            `ส.ส. เห็นชอบ ${res.houseYes}/${res.houseYes + res.houseNo}${res.activeSenSeats > 0 ? ` | ส.ว. เห็นชอบ ${res.senateYes}/${res.activeSenSeats}` : ' (สภาเดี่ยว)'} — ตั้งคณะกรรมาธิการแปรญัตติ 28 วัน`,
            amend.proposerId || null,
            'major',
            'เข้าสู่ชั้นกรรมาธิการวาระที่ 2'
          );
        } else {
          const failWhy = !res.passHouse ? `เสียง ส.ส. ไม่ถึง ${res.houseNeed}` : `เสียง ส.ว. ไม่ถึงเกณฑ์ ${res.senNeed}`;
          c.amendmentAttempts.unshift({
            tick: world.tick,
            dateTh: TH26.tickToDateObj(world.tick).th,
            patternId: pat.id,
            title: pat.shortTitle,
            passed: false,
            stageFailed: `ตกวาระที่ 1 (${failWhy})`,
            proposerLabel: amend.proposerLabel
          });
          if (c.amendmentAttempts.length > 20) c.amendmentAttempts.length = 20;
          c.activeAmendment = null;
          TH26.addChronicle(
            world, 'LAW',
            `คว่ำวาระที่ 1! ร่างแก้ รธน. "${pat.shortTitle}" ไม่ผ่านรับหลักการ`,
            `ส.ส. เห็นชอบ ${res.houseYes} (ต้องการ ${res.houseNeed})${res.activeSenSeats > 0 ? ` | ส.ว. เห็นชอบ ${res.senateYes} (ต้องการ ${res.senNeed})` : ''} — ${failWhy}`,
            amend.proposerId || null,
            'major',
            failWhy
          );
        }
        return;
      }

      if (amend.stage === 'STAGE_2_COMMITTEE') {
        // Mid-stage Constitutional Court petition check (once per amendment)
        if (amend.ccReviewStatus === 'NONE' && (pat.core || pat.requiresReferendum) && world.tick >= amend.stageEndsTick - 14) {
          if (rng.chance(0.45)) {
            const survived = runConstitutionalCourtReview(world, amend, pat, rng);
            if (!survived) return;
          } else {
            amend.ccReviewStatus = 'SKIPPED';
          }
        }
        if (world.tick >= amend.stageEndsTick) {
          amend.stage = 'STAGE_3_FINAL';
          amend.stageLabelTh = 'วาระที่ 3: ลงมติเห็นชอบขั้นสุดท้าย';
          amend.stageEndsTick = world.tick + 14;
          TH26.addChronicle(
            world, 'LAW',
            `กมธ. พิจารณาวาระที่ 2 เสร็จสิ้น: "${pat.shortTitle}" เตรียมโหวตชี้ชะตาวาระ 3`,
            `คณะกรรมาธิการส่งร่างแก้ไขรัฐธรรมนูญกลับสู่ที่ประชุมรัฐสภาเพื่อลงมติวาระที่ 3 ในอีก 14 วัน`,
            amend.proposerId || null,
            'minor',
            'รอลงมติวาระที่ 3'
          );
        }
        return;
      }

      if (amend.stage === 'STAGE_3_FINAL' && world.tick >= amend.stageEndsTick) {
        const res = tallyAmendmentVote(world, amend, pat, 3, rng);
        amend.stage3Votes = {
          houseYes: res.houseYes, houseNo: res.houseNo, houseNeed: res.houseNeed,
          senateYes: res.senateYes, senateNo: res.senateNo, senNeed: res.senNeed, activeSenSeats: res.activeSenSeats,
          oppYes: res.oppYes, oppNeed: res.oppNeed,
          passed: res.passed
        };
        if (!res.passed) {
          const failWhy = !res.passHouse ? `ส.ส. ไม่ถึง ${res.houseNeed}` : !res.passSenate ? `ส.ว. ไม่ถึง ${res.senNeed}` : `ฝ่ายค้านไม่ถึงเกณฑ์ ${res.oppNeed}`;
          c.amendmentAttempts.unshift({
            tick: world.tick,
            dateTh: TH26.tickToDateObj(world.tick).th,
            patternId: pat.id,
            title: pat.shortTitle,
            passed: false,
            stageFailed: `ตกวาระที่ 3 (${failWhy})`,
            proposerLabel: amend.proposerLabel
          });
          if (c.amendmentAttempts.length > 20) c.amendmentAttempts.length = 20;
          c.activeAmendment = null;
          TH26.addChronicle(
            world, 'LAW',
            `พลิกคว่ำวาระที่ 3! ร่างแก้ รธน. "${pat.shortTitle}" พ่ายมติรัฐสภา`,
            `ส.ส. ${res.houseYes}/${res.houseYes + res.houseNo}${res.activeSenSeats > 0 ? ` | ส.ว. ${res.senateYes}/${res.activeSenSeats}` : ''} | ฝ่ายค้าน ${res.oppYes} — ${failWhy}`,
            amend.proposerId || null,
            'headline',
            failWhy
          );
          return;
        }

        // Passed Stage 3! Check if 77-Province Referendum is required
        const needRef = !!(amend.requiresReferendum && c.amendmentRules && c.amendmentRules.requireReferendumForCore);
        if (needRef) {
          amend.stage = 'REFERENDUM';
          amend.stageLabelTh = 'ประชามติทั่วประเทศ 77 จังหวัด (45 วัน)';
          amend.referendumDaysLeft = 45;
          amend.referendumPollYesPct = TH26.round1(TH26.clamp(48 + rng.gaussian(0, 6), 34, 64));
          TH26.addChronicle(
            world, 'ELECTION',
            `ผ่านวาระ 3! เปิดศึกประชามติ 77 จังหวัดตัดสิน "${pat.shortTitle}" ในอีก 45 วัน`,
            `รัฐสภาเห็นชอบวาระ 3 (ส.ส. ${res.houseYes} เสียง${res.activeSenSeats > 0 ? `, ส.ว. ${res.senateYes} เสียง` : ''}) กกต. กำหนดวันออกเสียงประชามติทั่วประเทศในอีก 45 วัน`,
            amend.proposerId || null,
            'headline',
            'เข้าสู่สนามประชามติทั่วประเทศ 45 วัน'
          );
        } else {
          enactAmendment(world, amend, pat, rng, null);
        }
        return;
      }
      return;
    }

    // B. No active amendment: check cooldown (at least 140 days between attempts) & organic trigger
    if (world.tick < 60 || (world.tick - (c.lastAmendmentTick || -999)) < 140) return;

    // Channel B: Citizen Signature Initiative (50,000 signatures)
    const citizenPressure = c.citizenInitiativeEnabled || (world.society.unrest >= 46) || (world.society.overallApproval <= 43);
    if (citizenPressure && rng.chance(c.citizenInitiativeEnabled ? 0.08 : 0.04)) {
      const citizenPool = ['CA_ELECTED_GOV_TIER1', 'CA_SEN_DIRECT', 'CA_LIMIT_DISSOLVE', 'CA_FISCAL_LOCAL', 'CA_ELEC_GENDER_QUOTA', 'CA_ELEC_DIASPORA_E_VOTE', 'CA_DIRECT_REF_CDA']
        .filter((id) => PATTERN_BY_ID[id] && !PATTERN_BY_ID[id].isAlreadyActive(c));
      if (citizenPool.length) {
        proposePattern(world, rng.pick(citizenPool), rng, null, 'CITIZEN_INITIATIVE');
        return;
      }
    }

    // Channel A: Autonomous Party Leader Proposal via Human Core
    if (!rng.chance(0.085)) return;
    const activeParties = world.parties.filter((p) => p.active && p.totalSeats >= 15);
    if (!activeParties.length) return;
    const sponsorParty = rng.pick(activeParties);
    const ldr = world.npcById[sponsorParty.leaderId];
    if (!ldr || !ldr.alive) return;

    const candPat = pickCandidatePatternForParty(world, sponsorParty, rng);
    if (!candPat) return;

    const dec = TH26.Mind.evaluateOptions(world, ldr, 'PROPOSE_AMENDMENT', [
      {
        id: 'PROPOSE',
        label: `ยื่นร่างแก้ไขรัฐธรรมนูญ: ${candPat.shortTitle}`,
        baseScore: 44 + ideologyAffinity(sponsorParty, candPat.axis) * 0.45 + (world.society.unrest > 40 ? 10 : 0),
        values: { glory: 0.8, justice: 0.7, autonomy: 0.7 },
        drives: { power: 0.85, honor: 0.75 },
        boldness: 1.05,
        risk: candPat.core ? 32 : 16
      },
      {
        id: 'DEFER',
        label: 'ชะลอการแก้รัฐธรรมนูญ รอดูจังหวะการเมือง',
        baseScore: 48,
        values: { order: 0.85, security: 0.7 },
        drives: { security: 0.8 },
        risk: 8
      }
    ], rng);

    if (dec.chosen.id === 'PROPOSE') {
      proposePattern(world, candPat.id, rng, ldr.id, 'PARLIAMENT');
    }
  }

  function isElectedGovernorProvince(world, pr) {
    if (!pr) return false;
    if (pr.isSpecial) return true;
    const mode = world && world.constitution ? (world.constitution.electedGovernorMode || 'NONE') : 'NONE';
    if (mode === 'ALL_76') return true;
    if (mode === 'TIER1_15') return TIER1_GOVERNOR_PROVINCES.has(pr.id);
    return false;
  }

  TH26.isElectedGovernorProvince = isElectedGovernorProvince;
  TH26.ConstitutionalPolitics = {
    PATTERNS: CONSTITUTIONAL_PATTERNS,
    PATTERN_BY_ID,
    TIER1_GOVERNOR_PROVINCES,
    isElectedGovernorProvince,
    ensureConstitutionFields,
    getConstitutionalCourtChief,
    ideologyAffinity,
    proposePattern,
    stepDaily: stepConstitutionalPoliticsDaily,
    stepWeekly: stepConstitutionalPoliticsWeekly
  };
})(typeof window !== 'undefined' ? window : globalThis);
