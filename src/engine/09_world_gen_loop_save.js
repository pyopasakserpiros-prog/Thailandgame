// ============================================================================
// 09_world_gen_loop_save.js — Procedural Jan-2026 World Generator (with
// Provincial Clans & 7-Archetype Diversity), Active Domino EventBus Handlers,
// Tiered Causal Chronicle, Schema-Validated XSS-Safe Save/Load & Master Loop
// ============================================================================
(function (root) {
  'use strict';

  const TH26 = (root.TH26 = root.TH26 || {});

  function addChronicle(world, category, title, detail, actorId, tier = 'minor', causeTh = '') {
    const dt = TH26.tickToDateObj(world.tick);
    const entry = {
      id: 'CHR_' + world.tick + '_' + world.chronicleSeq++,
      tick: world.tick,
      dateIso: dt.iso,
      dateTh: dt.th,
      category,
      tier: tier || 'minor',
      title,
      detail,
      causeTh: causeTh || '',
      actorId: actorId || null
    };
    world.chronicle.unshift(entry);
    if (world.chronicle.length > 360) world.chronicle.length = 360;
    if (tier === 'headline') {
      world.lastHeadlineTick = world.tick;
      world.lastHeadlineTitle = title;
    }
  }

  // Real Cross-System Domino EventBus Handlers (zero orphan topics!)
  function registerBusHandlers(world) {
    const bus = world.bus;

    bus.on('BILL_PASSED', (w, payload) => {
      const bill = payload && payload.bill;
      if (!bill) return;
      // Market & corporate reaction to passed laws
      for (let i = 0; i < w.economy.corporations.length; i++) {
        const c = w.economy.corporations[i];
        if (bill.id === 'BUDGET_INFRA' && c.sectorId === 'PROP') c.govContractBoost += 0.010;
        if (bill.id === 'ENERGY_LIBERAL' && c.sectorId === 'ENERGY') c.scandalPenalty += 0.008;
        if (bill.id === 'EDU_TECH_REFORM' && (c.sectorId === 'TECH' || c.sectorId === 'AUTO_EV')) c.govContractBoost += 0.008;
      }
      // Boost media activity slightly
      w.society.media.socialViralTemp = Math.round(TH26.clamp((w.society.media.socialViralTemp || 50) + 3, 20, 95));
    });

    bus.on('NO_CONFIDENCE_FILED', (w, nc) => {
      // Market jitters + media storm + PM stress
      w.economy.setIndex = TH26.round1(TH26.clamp(w.economy.setIndex * 0.988, TH26.LIMITS.SET_MIN, TH26.LIMITS.SET_MAX));
      w.society.media.fakeNewsHeat = TH26.round1(TH26.clamp((w.society.media.fakeNewsHeat || 25) + 12, 5, 95));
      const target = nc && w.npcById[nc.targetMinisterId];
      if (target) TH26.Mind.injectAffect(target, { stress: 16, paranoia: 10 });
    });

    bus.on('ELECTION_COMPLETED', (w, payload) => {
      // Market honeymoon bounce if clear majority >= 275, else slight caution
      const margin = (payload && payload.govSeats ? payload.govSeats : 260) - 250;
      const mult = margin >= 25 ? 1.018 : margin >= 10 ? 1.006 : 0.992;
      w.economy.setIndex = TH26.round1(TH26.clamp(w.economy.setIndex * mult, TH26.LIMITS.SET_MIN, TH26.LIMITS.SET_MAX));
      // Calm down election fake news storm & resync House Speaker / Opposition Leader
      w.society.media.fakeNewsHeat = TH26.round1(TH26.clamp((w.society.media.fakeNewsHeat || 30) * 0.72, 10, 90));
      if (TH26.syncLeadershipAndProvenance) TH26.syncLeadershipAndProvenance(w);
    });

    bus.on('SCANDAL_EXPOSED', (w, payload) => {
      const cs = payload && payload.caseObj;
      if (!cs) return;
      w.society.media.fakeNewsHeat = TH26.round1(TH26.clamp((w.society.media.fakeNewsHeat || 25) + 10, 5, 95));
      const p = cs.partyId && w.parties.find((x) => x.id === cs.partyId);
      if (p) p.popularity = TH26.round1(TH26.clamp(p.popularity - 1.8, 1.5, 55));
    });
  }

  function createWorld(seed) {
    const rng = new TH26.SeededRNG(seed || 20260101);
    const bus = new TH26.WorldEventBus();

    const npcs = [];
    const npcById = Object.create(null);
    const usedNames = new Set();

    // 1. Generate 7-9 Unique 100% Fictional Political Parties
    const numParties = rng.int(7, 9);
    const usedPartyNames = new Set();
    const parties = [];
    const presetCycle = rng.shuffle(['REFORMER', 'BAAN_YAI', 'POPULIST', 'TECHNOCRAT', 'BUREAUCRAT', 'TYCOON', 'WATCHDOG', 'REFORMER', 'BAAN_YAI']);

    for (let i = 0; i < numParties; i++) {
      const pName = TH26.genPartyName(rng, usedPartyNames);
      const pId = 'PTY_' + (i + 1);
      const leaderNm = TH26.genThaiName(rng, null, usedNames);
      const leaderId = 'NPC_LDR_' + (i + 1);
      const preset = presetCycle[i % presetCycle.length];
      const mind = TH26.Mind.createMind(rng, preset);
      const leader = {
        id: leaderId,
        name: leaderNm.name,
        gender: leaderNm.gender,
        age: rng.int(36, 65),
        alive: true,
        roleType: 'LEADER',
        roleTitle: `หัวหน้า${pName}`,
        partyId: pId,
        provinceId: 'BKK',
        mind,
        humanThought: `วางยุทธศาสตร์${pName} รับปี พ.ศ. 2569`
      };
      npcs.push(leader);
      npcById[leader.id] = leader;

      parties.push({
        id: pId,
        name: pName,
        color: TH26.PARTY_COLORS[i % TH26.PARTY_COLORS.length],
        leaderId,
        ideology6: Object.assign({}, mind.ideology6),
        inGovernment: false,
        active: true,
        fundsM: rng.int(65, 220),
        popularity: TH26.round1(rng.float(6, 22)),
        constituencySeats: 0,
        partyListSeats: 0,
        totalSeats: 0,
        termsInGov: 0,
        zeroSeatStreak: 0,
        foundedTick: 0,
        manifesto: []
      });
    }

    // Normalize starting popularity & assign 100 party-list seats
    const popSum = parties.reduce((s, p) => s + p.popularity, 0);
    let plLeft = 100;
    for (let i = 0; i < parties.length; i++) {
      parties[i].popularity = TH26.round1((parties[i].popularity / popSum) * 100);
      const pl = Math.floor(parties[i].popularity);
      parties[i].partyListSeats = pl;
      plLeft -= pl;
    }
    for (let i = 0; i < plLeft; i++) parties[i % parties.length].partyListSeats++;

    // Regional party affinity so each seed has unique regional strongholds
    const regionWeights = {};
    const regKeys = Object.keys(TH26.REGIONS);
    for (let r = 0; r < regKeys.length; r++) {
      const rk = regKeys[r];
      regionWeights[rk] = parties.map((p) => ({ id: p.id, w: p.popularity * rng.float(0.45, 2.15) }));
    }

    function pickRegionalParty(regionId) {
      const arr = regionWeights[regionId] || regionWeights.CENTRAL;
      const sum = arr.reduce((s, x) => s + x.w, 0);
      let roll = rng.next() * sum;
      for (let i = 0; i < arr.length; i++) {
        roll -= arr[i].w;
        if (roll <= 0) return arr[i].id;
      }
      return arr[0].id;
    }

    // 2. Build 77 Provinces + Governors + PAO Presidents + Provincial Clans (บ้านใหญ่) + 400 MPs
    const provinces = [];
    const provinceById = Object.create(null);
    const constituencies = [];

    for (let i = 0; i < TH26.PROVINCE_CATALOG.length; i++) {
      const cat = TH26.PROVINCE_CATALOG[i];
      const govNm = TH26.genThaiName(rng, null, usedNames);
      const govId = 'NPC_GOV_' + cat.id;
      const govPartyId = cat.isSpecial ? pickRegionalParty(cat.region) : null;
      // Diverse archetypes for BKK Governor & Interior Governors (no stereotyping!)
      const govPreset = cat.isSpecial ? rng.pick(['REFORMER', 'TECHNOCRAT', 'POPULIST', 'BUREAUCRAT']) : rng.pick(['BUREAUCRAT', 'TECHNOCRAT', 'WATCHDOG']);
      const govNpc = {
        id: govId,
        name: govNm.name,
        gender: govNm.gender,
        age: rng.int(44, 58),
        alive: true,
        roleType: 'GOVERNOR',
        roleTitle: cat.isSpecial ? 'ผู้ว่าราชการกรุงเทพมหานคร (เลือกตั้ง)' : `ผู้ว่าราชการจังหวัด${cat.name} (มท.)`,
        partyId: govPartyId,
        provinceId: cat.id,
        mind: TH26.Mind.createMind(rng, govPreset),
        humanThought: `ดูแลงานบริหารราชการและโครงสร้างพื้นฐานใน${cat.name}`
      };
      npcs.push(govNpc);
      npcById[govNpc.id] = govNpc;

      // PAO President (76 non-BKK provinces, diverse archetypes!)
      let paoNpc = null;
      let paoPartyId = null;
      if (!cat.isSpecial) {
        const paoNm = TH26.genThaiName(rng, null, usedNames);
        const paoId = 'NPC_PAO_' + cat.id;
        paoPartyId = pickRegionalParty(cat.region);
        const paoPreset = rng.pick(['BAAN_YAI', 'POPULIST', 'TECHNOCRAT', 'TYCOON', 'REFORMER']);
        paoNpc = {
          id: paoId,
          name: paoNm.name,
          gender: paoNm.gender,
          age: rng.int(39, 64),
          alive: true,
          roleType: 'PAO',
          roleTitle: `นายก อบจ.${cat.name}`,
          partyId: paoPartyId,
          provinceId: cat.id,
          mind: TH26.Mind.createMind(rng, paoPreset),
          humanThought: `บริหารงบท้องถิ่นและฐานเสียงในจังหวัด${cat.name}`
        };
        npcs.push(paoNpc);
        npcById[paoNpc.id] = paoNpc;
      }

      // SONNET FEATURE MERGED: Provincial Clan (บ้านใหญ่) Entity tied to a real inspectable NPC!
      const clanPartyId = paoPartyId || govPartyId || pickRegionalParty(cat.region);
      const clanPower = Math.round(TH26.clamp(cat.isSpecial ? rng.int(25, 48) : rng.int(35, 88), 20, 92));
      const clanHeadNpc = paoNpc || govNpc;
      const clanSurname = clanHeadNpc.name.split(' ')[1] || clanHeadNpc.name;

      const provObj = {
        id: cat.id,
        name: cat.name,
        region: cat.region,
        lat: cat.lat,
        lon: cat.lon,
        seats: cat.seats,
        popK: cat.popK,
        gppB: cat.gppB,
        econType: cat.econType,
        basin: cat.basin,
        isSpecial: cat.isSpecial,
        governorId: govNpc.id,
        governorName: govNpc.name,
        paoId: paoNpc ? paoNpc.id : null,
        paoName: paoNpc ? paoNpc.name : null,
        paoPartyId,
        clan: {
          familyName: `ตระกูล${clanSurname}`,
          headNpcId: clanHeadNpc.id,
          headName: clanHeadNpc.name,
          power: clanPower,
          partyId: clanPartyId,
          loyalty: rng.int(42, 82)
        },
        approval: TH26.round1(rng.float(46, 64)),
        smeHealth: TH26.round1(rng.float(48, 68)),
        unrest: TH26.round1(rng.float(8, 22)),
        floodSeverity: 0,
        droughtSeverity: 0,
        pm25: cat.region === 'NORTH' || cat.id === 'BKK' ? rng.int(42, 74) : rng.int(18, 35)
      };
      provinces.push(provObj);
      provinceById[provObj.id] = provObj;

      // Generate exact Constituency MPs (sum = 400) across ALL 7 Archetypes!
      for (let d = 1; d <= cat.seats; d++) {
        const pId = rng.chance(clanPower / 220) ? clanPartyId : pickRegionalParty(cat.region);
        const pObj = parties.find((x) => x.id === pId);
        const mpNm = TH26.genThaiName(rng, null, usedNames);
        const mpId = `NPC_MP_${cat.id}_${d}`;
        const mpPreset = rng.pick(TH26.Mind.ALL_PRESET_KEYS);
        const mpNpc = {
          id: mpId,
          name: mpNm.name,
          gender: mpNm.gender,
          age: rng.int(30, 63),
          alive: true,
          roleType: 'MP',
          roleTitle: `สส.${cat.name} เขต ${d}`,
          partyId: pId,
          provinceId: cat.id,
          districtNo: d,
          mind: TH26.Mind.createMind(rng, mpPreset, pObj ? pObj.ideology6 : null),
          humanThought: `ปฏิบัติหน้าที่ สส.${cat.name} เขต ${d} และติดตามงบพัฒนาพื้นที่`
        };
        npcs.push(mpNpc);
        npcById[mpNpc.id] = mpNpc;

        constituencies.push({
          id: `${cat.id}_${d}`,
          provinceId: cat.id,
          provinceName: cat.name,
          districtNo: d,
          partyId: pId,
          mpId,
          mpName: mpNpc.name
        });
      }
    }

    // 3. Generate 22 Fictional Large Corporations & CEOs
    const corporations = TH26.generateCorporations(rng, npcs, npcById, usedNames);

    // 4. Generate 5 Independent Agency Chiefs
    const watchdogs = TH26.INDEPENDENT_AGENCIES.map((ag) => {
      const nm = TH26.genThaiName(rng, null, usedNames);
      const id = 'NPC_WD_' + ag.id;
      const npc = {
        id,
        name: nm.name,
        gender: nm.gender,
        age: rng.int(50, 65),
        alive: true,
        roleType: 'WATCHDOG',
        roleTitle: `ประธาน ${ag.name}`,
        partyId: null,
        provinceId: 'BKK',
        mind: TH26.Mind.createMind(rng, 'WATCHDOG'),
        humanThought: `กำกับดูแลความโปร่งใสและวินัยรัฐธรรมนูญ`
      };
      npcs.push(npc);
      npcById[npc.id] = npc;
      return { id: ag.id, name: ag.name, focus: ag.focus, chiefId: id, chiefName: nm.name };
    });

    // 4.5. Generate Deep Security Institutions & Living Economic Clusters (v0.3.0)
    const security = TH26.initDeepInstitutions ? TH26.initDeepInstitutions(rng, npcs, npcById, usedNames) : null;
    const clusters = TH26.initLivingClusters ? TH26.initLivingClusters(rng, npcs, npcById, usedNames) : null;
    const pillars = TH26.initPillarsOfState ? TH26.initPillarsOfState(rng, npcs, npcById, usedNames) : null;
    const regulatorsState = TH26.initRegulatorsAndWelfare ? TH26.initRegulatorsAndWelfare(rng, npcs, npcById, usedNames) : null;

    // 5. Assemble World State
    const initSet = TH26.round1(rng.float(1320, 1460));
    const initGdp = TH26.round2(rng.float(2.1, 3.4));
    const initInf = TH26.round2(rng.float(1.2, 2.4));

    const world = {
      version: TH26.VERSION,
      seed: rng.initialSeed,
      rngState: rng.state,
      tick: 0,
      chronicleSeq: 1,
      lastHeadlineTick: 0,
      lastHeadlineTitle: '',
      chronicle: [],
      editLog: [],
      watchlist: { npcIds: [], partyIds: [], provinceIds: ['BKK'], corpIds: [] },
      provinces,
      provinceById,
      constituencies,
      parties,
      npcs,
      npcById,
      constitution: TH26.Constitution ? TH26.Constitution.createDefault() : null,
      parliament: {
        totalSeats: 500,
        govSeats: 0,
        oppSeats: 0,
        senateSeats: 200,
        senateGroups: [
          'บริหารราชการแผ่นดินและความมั่นคง', 'กฎหมายและกระบวนการยุติธรรม', 'การศึกษา', 'สาธารณสุข',
          'ทำนาและปลูกพืชล้มลุก', 'ทำสวน ป่าไม้ ปศุสัตว์ ประมง', 'ลูกจ้างและแรงงาน', 'สิ่งแวดล้อม ผังเมือง พลังงาน',
          'ผู้ประกอบการ SME', 'ผู้ประกอบกิจการขนาดใหญ่', 'การท่องเที่ยว', 'ผู้ประกอบอุตสาหกรรม',
          'วิทยาศาสตร์ เทคโนโลยี และนวัตกรรม', 'สตรี', 'ผู้สูงอายุ คนพิการ กลุ่มชาติพันธุ์', 'ศิลปะ วัฒนธรรม ดนตรี กีฬา',
          'ประชาสังคมและองค์กรสาธารณประโยชน์', 'สื่อสารมวลชนและนักเขียน', 'ผู้ประกอบวิชาชีพอิสระ', 'กลุ่มอื่นๆ'
        ].map((gName, idx) => ({
          id: 'SEN_G' + (idx + 1),
          name: gName,
          seats: 10,
          ideology6: {
            econ: rng.int(-55, 55),
            social: rng.int(-55, 55),
            national: rng.int(-45, 55),
            authority: rng.int(-50, 50),
            welfare: rng.int(-40, 60),
            decentral: rng.int(-50, 60)
          }
        })),
        pmPartyId: null,
        pmNpcId: null,
        govStability: rng.int(56, 76),
        termStartTick: -rng.int(120, 720),
        lastM151Year: 2025,
        lastM152Tick: -200,
        lastBudgetYear: 2025,
        activeNoConfidence: null,
        cabinet: [],
        recentBills: [],
        debateHistory: [],
        floorCrossings: []
      },
      election: {
        active: false,
        electionNo: 0,
        startTick: 0,
        voteTick: 0,
        daysLeft: 0,
        reasonTh: '',
        polls: {},
        provBoosts: {},
        debatesHeld: [],
        rallies: [],
        history: []
      },
      economy: {
        gdpTrillionThb: TH26.round2(rng.float(18.2, 19.6)),
        gdpGrowthPct: initGdp,
        inflationPct: initInf,
        policyRatePct: rng.pick([1.00, 1.25, 1.50]),
        publicDebtPct: TH26.round1(rng.float(61.5, 66.5)),
        householdDebtPct: TH26.round1(rng.float(84.5, 90.5)),
        unemploymentPct: TH26.round2(rng.float(1.1, 1.9)),
        smeHealth: TH26.round1(rng.float(50, 64)),
        setIndex: initSet,
        prevSetIndex: initSet,
        setChangePct: 0,
        setHistory: [{ tick: 0, val: initSet }],
        gdpHistory: [{ tick: 0, val: initGdp }],
        inflationHistory: [{ tick: 0, val: initInf }],
        approvalHistory: [{ tick: 0, val: 54 }],
        corporations,
        development: {
          infra: TH26.round1(rng.float(52, 62)),
          industry: TH26.round1(rng.float(48, 58)),
          education: TH26.round1(rng.float(44, 55)),
          health: TH26.round1(rng.float(60, 70)),
          climate: TH26.round1(rng.float(44, 54)),
          fiscal: TH26.round1(rng.float(58, 68))
        }
      },
      society: {
        overallApproval: 54,
        groups: TH26.CITIZEN_GROUPS_TEMPLATE.map((g) => ({
          id: g.id,
          name: g.name,
          sharePct: g.sharePct,
          approval: TH26.round1(rng.float(46, 64))
        })),
        activeProtests: [],
        media: {
          mainstreamBias: rng.int(-15, 15),
          investigativeStrength: rng.int(58, 82),
          socialViralTemp: rng.int(38, 65),
          fakeNewsHeat: rng.int(18, 36),
          mediaTrust: rng.int(58, 76)
        }
      },
      corruption: {
        transparencyIndex: TH26.round1(rng.float(44, 58)),
        watchdogs,
        auditTrails: [],
        activeCases: [],
        archiveCases: []
      },
      external: {
        blocs: TH26.GLOBAL_BLOCS_TEMPLATE.map((b) => Object.assign({}, b)),
        oilPriceUsd: TH26.round1(rng.float(72, 86)),
        globalGrowthPct: TH26.round2(rng.float(2.3, 3.2)),
        tourismIndex: TH26.round1(rng.float(96, 110)),
        fdiIndex: TH26.round1(rng.float(94, 108)),
        exportDemandIndex: TH26.round1(rng.float(95, 108)),
        cheapImportPressure: TH26.round1(rng.float(38, 54)),
        recentEvents: []
      },
      climate: {
        floodIndex: 0,
        droughtIndex: 0,
        peakPm25: 55
      },
      security,
      clusters,
      pillars,
      regulatorsState,
      bus
    };

    // NEW-15: Sync initial overallApproval with weighted average of 8 citizen groups on Day 0
    if (world.society && Array.isArray(world.society.groups) && world.society.groups.length) {
      let wSum = 0;
      let sSum = 0;
      for (let gi = 0; gi < world.society.groups.length; gi++) {
        const g = world.society.groups[gi];
        wSum += g.approval * g.sharePct;
        sSum += g.sharePct;
      }
      const initApp = TH26.round1(sSum > 0 ? wSum / sSum : 54);
      world.society.overallApproval = initApp;
      if (world.economy && Array.isArray(world.economy.approvalHistory) && world.economy.approvalHistory[0]) {
        world.economy.approvalHistory[0].val = initApp;
      }
    }

    registerBusHandlers(world);

    // Form Initial Coalition Government
    TH26.recountSeats(world);
    const ranked = parties.slice().sort((a, b) => b.totalSeats - a.totalSeats);
    ranked[0].inGovernment = true;
    ranked[0].termsInGov = 1;
    let coal = ranked[0].totalSeats;
    for (let i = 1; i < ranked.length && coal < 280; i++) {
      ranked[i].inGovernment = true;
      ranked[i].termsInGov = 1;
      coal += ranked[i].totalSeats;
    }
    TH26.recountSeats(world);
    TH26.allocateCabinet(world, rng);
    if (TH26.syncLeadershipAndProvenance) TH26.syncLeadershipAndProvenance(world);
    if (TH26.FactionsPromises) {
      TH26.FactionsPromises.onGovernmentChanged(world, rng);
      TH26.FactionsPromises.distributePorkBudget(world, rng);
    }
    if (TH26.Megaprojects) TH26.Megaprojects.ensureState(world);
    if (TH26.Sovereign) TH26.Sovereign.ensureState(world);
    if (TH26.Defense) TH26.Defense.ensureState(world);
    if (TH26.SpaceCyber) TH26.SpaceCyber.ensureState(world);

    const pm = world.npcById[world.parliament.pmNpcId];
    world.watchlist.npcIds.push(pm.id);
    world.watchlist.partyIds.push(ranked[0].id);

    addChronicle(
      world, 'SYSTEM',
      `เปิดฉาก THAILAND 2026 (Seed #${world.seed}) — รัฐบาล ${ranked[0].name} นำทัพ ${world.parliament.govSeats} เสียง`,
      `วันที่ 1 ม.ค. 2569: นายกรัฐมนตรี ${pm.name} บริหารประเทศด้วยเสถียรภาพ ${world.parliament.govStability}% | ตลาดหุ้น SET เปิดที่ ${world.economy.setIndex} จุด | ฝ่ายค้านคุม ${world.parliament.oppSeats} เสียง`,
      pm.id, 'headline', 'จุดเริ่มต้นจำลองสถานการณ์ประเทศไทย ปี พ.ศ. 2569'
    );

    world.rngState = rng.state;
    return world;
  }

  function stepDay(world) {
    const rng = new TH26.SeededRNG(1);
    rng.state = world.rngState >>> 0;
    const prevDt = TH26.tickToDateObj(world.tick);
    world.tick++;
    const curDt = TH26.tickToDateObj(world.tick);

    // 1. DAILY CADENCE
    TH26.stepElectionDaily(world, rng);
    TH26.stepEconomyDaily(world, rng);
    if (TH26.ConstitutionalPolitics) TH26.ConstitutionalPolitics.stepDaily(world, rng);
    if (TH26.Defense) TH26.Defense.stepDaily(world);

    // v0.5.2 Pre-Expansion Hook: Track cumulative PM tenure for Constitutional pmTermLimitYears (8Y default)
    const curPmId = world.parliament && world.parliament.pmNpcId;
    if (curPmId && !world.election.active) {
      world.parliament.pmTermsDays = world.parliament.pmTermsDays || Object.create(null);
      world.parliament.pmTermsDays[curPmId] = (world.parliament.pmTermsDays[curPmId] || 0) + 1;
      const pmLimitY = (world.constitution && typeof world.constitution.pmTermLimitYears === 'number')
        ? world.constitution.pmTermLimitYears : 8;
      if (pmLimitY > 0 && world.parliament.pmTermsDays[curPmId] >= pmLimitY * 365) {
        const pmNpc = world.npcById[curPmId];
        if (pmNpc && pmNpc.alive && !pmNpc.pmTermLimitReached) {
          pmNpc.pmTermLimitReached = true;
          const pObj = world.parties.find((p) => p.id === pmNpc.partyId);
          pmNpc.roleTitle = (pObj && pObj.leaderId === pmNpc.id)
            ? `หัวหน้า${pObj.name} (ครบวาระนายกฯ ${pmLimitY} ปี)`
            : `อดีตนายกรัฐมนตรี (ครบวาระ ${pmLimitY} ปีตามรัฐธรรมนูญ)`;
          const ok = TH26.electNewPmInSittingHouse && TH26.electNewPmInSittingHouse(
            world, rng, curPmId, `นายกรัฐมนตรี ${pmNpc.name} ครบวาระดำรงตำแหน่งสูงสุด ${pmLimitY} ปีตามรัฐธรรมนูญ`
          );
          if (!ok && TH26.startElectionCampaign) {
            TH26.startElectionCampaign(world, rng, `นายกรัฐมนตรีครบวาระ ${pmLimitY} ปีและสภาไม่สามารถเลือกคนใหม่ได้`, true);
          }
        }
      }
    }

    // 2. WEEKLY CADENCE (Every 7 days)
    if (world.tick % 7 === 0) {
      TH26.stepParliamentWeekly(world, rng);
      TH26.stepCorruptionAndMediaWeekly(world, rng);
      if (TH26.ConstitutionalPolitics) TH26.ConstitutionalPolitics.stepWeekly(world, rng);
      if (TH26.FactionsPromises) TH26.FactionsPromises.ensurePartyFactions(world, rng);
    }

    // 3. TRUE CALENDAR-MONTH CADENCE (Triggers on the 1st of every calendar month!)
    if (prevDt.month !== curDt.month) {
      if (TH26.stepEconomyMonthly) TH26.stepEconomyMonthly(world, rng);
      TH26.stepExternalAndClimateMonthly(world, rng);
      TH26.Mind.tickMindMonthly(world, rng);
      if (TH26.stepDeepInstitutionsMonthly) TH26.stepDeepInstitutionsMonthly(world, rng);
      if (TH26.stepLivingClustersMonthly) TH26.stepLivingClustersMonthly(world, rng);
      if (TH26.stepBackroomDramaMonthly) TH26.stepBackroomDramaMonthly(world, rng);
      if (TH26.stepPillarsMonthly) TH26.stepPillarsMonthly(world, rng);
      if (TH26.stepRegulatorsAndWelfareMonthly) TH26.stepRegulatorsAndWelfareMonthly(world, rng);
      if (TH26.FactionsPromises) TH26.FactionsPromises.stepMonthly(world, rng);
      if (TH26.Megaprojects) TH26.Megaprojects.stepMonthly(world, rng);
      if (TH26.Sovereign) TH26.Sovereign.stepMonthly(world, rng);
      if (TH26.Defense) TH26.Defense.stepMonthly(world, rng);
      if (TH26.SpaceCyber) TH26.SpaceCyber.stepMonthly(world, rng);
    }

    // 4. FIXED-CYCLE ANNUAL HOUSEKEEPING (Every 365 days)
    if (world.tick % 365 === 0 && TH26.pruneInactiveNpcs) {
      TH26.pruneInactiveNpcs(world, false);
    }

    world.rngState = rng.state >>> 0;
    return world;
  }

  function stepDays(world, n) {
    const raw = Math.floor(Number(n));
    if (!Number.isFinite(raw) || raw <= 0) return world;
    const count = Math.min(7305, raw);
    for (let i = 0; i < count; i++) stepDay(world);
    return world;
  }

  function serializeWorld(world) {
    const clone = Object.assign({}, world);
    delete clone.bus;
    delete clone.npcById;
    delete clone.provinceById;
    return JSON.stringify(clone);
  }

  // FIX P1 #6: Strict Schema Validation & Sanitization on Save Load (Zero XSS!)
  function sanitizeStr(s, maxLen = 200) {
    return String(s == null ? '' : s).replace(/[<>]/g, '').slice(0, maxLen);
  }

  function deserializeWorld(jsonStr) {
    const w = JSON.parse(jsonStr);
    if (!w || typeof w !== 'object' || !Array.isArray(w.provinces) || !Array.isArray(w.parties) || !Array.isArray(w.npcs) || !Array.isArray(w.constituencies) || !w.economy || !w.parliament || !w.society) {
      throw new Error('ไฟล์เซฟไม่ถูกต้องหรือไม่ใช่รูปแบบ THAILAND 2026');
    }
    if (w.provinces.length !== 77) {
      throw new Error('จำนวนจังหวัดในไฟล์เซฟไม่ครบ 77 จังหวัด');
    }

    // Sanitize colors, IDs, and display strings to prevent any XSS injection from untrusted save files
    for (let i = 0; i < w.parties.length; i++) {
      const p = w.parties[i];
      p.id = TH26.safeId(p.id);
      p.name = sanitizeStr(p.name, 80);
      p.color = TH26.safeColor(p.color, '#f59e0b');
      p.leaderId = TH26.safeId(p.leaderId);
    }
    for (let i = 0; i < w.npcs.length; i++) {
      const n = w.npcs[i];
      n.id = TH26.safeId(n.id);
      n.name = sanitizeStr(n.name, 80);
      n.roleTitle = sanitizeStr(n.roleTitle, 200);
      n.humanThought = sanitizeStr(n.humanThought, 500);
      if (n.partyId) n.partyId = TH26.safeId(n.partyId);
      // Repair any legacy corrupted object targetIds in relations from pre-v0.5.0 saves
      if (n.mind && Array.isArray(n.mind.relations)) {
        n.mind.relations = n.mind.relations.filter((r) => r && r.targetId).map((r) => {
          if (typeof r.targetId === 'object' && r.targetId.id) {
            r.targetName = sanitizeStr(r.targetId.name || r.targetId.id, 80);
            r.targetId = TH26.safeId(r.targetId.id);
          } else {
            r.targetId = TH26.safeId(r.targetId);
            r.targetName = sanitizeStr(r.targetName || r.targetId, 80);
          }
          return r;
        });
      }
    }
    for (let i = 0; i < w.provinces.length; i++) {
      const pr = w.provinces[i];
      pr.id = TH26.safeId(pr.id);
      pr.name = sanitizeStr(pr.name, 60);
      pr.governorId = TH26.safeId(pr.governorId);
      pr.governorName = sanitizeStr(pr.governorName, 80);
      if (pr.paoId) pr.paoId = TH26.safeId(pr.paoId);
      if (pr.paoName) pr.paoName = sanitizeStr(pr.paoName, 80);
      if (pr.clan) {
        pr.clan.headNpcId = TH26.safeId(pr.clan.headNpcId);
        pr.clan.headName = sanitizeStr(pr.clan.headName, 80);
        pr.clan.familyName = sanitizeStr(pr.clan.familyName, 80);
        pr.clan.partyId = TH26.safeId(pr.clan.partyId);
      }
    }
    if (Array.isArray(w.chronicle)) {
      for (let i = 0; i < w.chronicle.length; i++) {
        w.chronicle[i].title = sanitizeStr(w.chronicle[i].title, 200);
        w.chronicle[i].detail = sanitizeStr(w.chronicle[i].detail, 400);
        w.chronicle[i].causeTh = sanitizeStr(w.chronicle[i].causeTh, 200);
        if (w.chronicle[i].actorId) w.chronicle[i].actorId = TH26.safeId(w.chronicle[i].actorId);
      }
    }

    // Wave 3 XSS Hardening: Coerce all numeric fields & sanitize nested display strings
    const sNum = TH26.safeNum || ((v, fb = 0) => (Number.isFinite(Number(v)) ? Number(v) : fb));
    const sPct = TH26.safePct || ((v, fb = 0) => TH26.clamp(sNum(v, fb), 0, 100));
    w.version = sanitizeStr(w.version || TH26.VERSION, 24);
    w.seed = sNum(w.seed, 20260101, 0, 4294967295);
    w.tick = Math.max(0, Math.floor(sNum(w.tick, 0, 0, 1e7)));
    w.rngState = sNum(w.rngState, 20260101, 0, 4294967295) >>> 0;
    w.lastHeadlineTick = sNum(w.lastHeadlineTick, -1, -1, 1e7);

    // Parties & constituencies
    for (let i = 0; i < w.parties.length; i++) {
      const p = w.parties[i];
      p.constituencySeats = Math.max(0, Math.round(sNum(p.constituencySeats, 0, 0, 500)));
      p.partyListSeats = Math.max(0, Math.round(sNum(p.partyListSeats, 0, 0, 500)));
      p.totalSeats = Math.max(0, Math.round(sNum(p.totalSeats, p.constituencySeats + p.partyListSeats, 0, 500)));
      if (Array.isArray(p.factions)) {
        p.factions.forEach((fc) => {
          if (!fc || typeof fc !== 'object') return;
          if (fc.name != null) fc.name = sanitizeStr(fc.name, 80);
          if (fc.leaderName != null) fc.leaderName = sanitizeStr(fc.leaderName, 80);
          if (fc.leaderId != null) fc.leaderId = TH26.safeId(fc.leaderId);
          if (fc.seatCount != null) fc.seatCount = Math.max(0, Math.round(sNum(fc.seatCount, 0, 0, 500)));
          if (fc.satisfaction != null) fc.satisfaction = sPct(fc.satisfaction, 60);
          if (fc.loyalty != null) fc.loyalty = sPct(fc.loyalty, 60);
        });
      }
      p.popularity = sPct(p.popularity, 10);
      p.fundsM = sNum(p.fundsM, 100, 0, 1e6);
      if (p.termAchievementScore != null) p.termAchievementScore = sNum(p.termAchievementScore, 0, 0, 50);
    }
    if (Array.isArray(w.constituencies)) {
      for (let i = 0; i < w.constituencies.length; i++) {
        const c = w.constituencies[i];
        c.id = TH26.safeId(c.id);
        c.provinceId = TH26.safeId(c.provinceId);
        c.provinceName = sanitizeStr(c.provinceName, 60);
        c.districtNo = Math.max(1, Math.round(sNum(c.districtNo, 1, 1, 99)));
        c.mpId = TH26.safeId(c.mpId);
        c.mpName = sanitizeStr(c.mpName, 80);
        c.partyId = TH26.safeId(c.partyId);
      }
    }

    // Provinces
    for (let i = 0; i < w.provinces.length; i++) {
      const pr = w.provinces[i];
      pr.seats = Math.max(1, Math.round(sNum(pr.seats, 1, 1, 100)));
      pr.popK = sNum(pr.popK, 500, 10, 50000);
      pr.gppB = sNum(pr.gppB, 100, 1, 1e6);
      if (pr.baseGppShare != null) pr.baseGppShare = sNum(pr.baseGppShare, 0.01, 0, 1);
      pr.approval = sPct(pr.approval, 50);
      pr.smeHealth = sPct(pr.smeHealth, 55);
      pr.pm25 = sNum(pr.pm25, 30, 0, 500);
      pr.floodSeverity = sPct(pr.floodSeverity, 0);
      if (pr.droughtSeverity != null) pr.droughtSeverity = sPct(pr.droughtSeverity, 0);
      if (pr.unrest != null) pr.unrest = sPct(pr.unrest, 0);
      if (pr.paoPartyId) pr.paoPartyId = TH26.safeId(pr.paoPartyId);
      if (pr.region != null && (!TH26.REGIONS || !TH26.REGIONS[pr.region])) pr.region = 'CENTRAL';
      pr.lon = sNum(pr.lon, 100.5, 90, 110);
      pr.lat = sNum(pr.lat, 13.7, 4, 22);
      if (pr.clan) {
        pr.clan.power = sPct(pr.clan.power, 50);
        if (pr.clan.loyalty != null) pr.clan.loyalty = sPct(pr.clan.loyalty, 50);
      }
    }

    // NPCs (traits, affect, relations, logs, provenance)
    for (let i = 0; i < w.npcs.length; i++) {
      const n = w.npcs[i];
      n.age = sNum(n.age, 45, 18, 120);
      if (n.networkTag) n.networkTag = sanitizeStr(n.networkTag, 60);
      if (n.civilGrade && typeof n.civilGrade === 'object') {
        n.civilGrade.track = sanitizeStr(n.civilGrade.track, 60);
        n.civilGrade.code = sanitizeStr(n.civilGrade.code, 40);
        n.civilGrade.cEquiv = sanitizeStr(n.civilGrade.cEquiv, 40);
      }
      if (n.appointment && typeof n.appointment === 'object') {
        n.appointment.appointedBy = sanitizeStr(n.appointment.appointedBy, 120);
        if (n.appointment.processTh != null) n.appointment.processTh = sanitizeStr(n.appointment.processTh, 400);
        if (n.appointment.appointerNpcId) n.appointment.appointerNpcId = TH26.safeId(n.appointment.appointerNpcId);
        if (n.appointment.appointerNpcName) n.appointment.appointerNpcName = sanitizeStr(n.appointment.appointerNpcName, 80);
        if (n.appointment.selectionStyle) n.appointment.selectionStyle = sanitizeStr(n.appointment.selectionStyle, 60);
        if (n.appointment.termYears != null) n.appointment.termYears = sNum(n.appointment.termYears, 4, 0, 50);
      }
      if (n.mind && typeof n.mind === 'object') {
        if (n.mind.traits && typeof n.mind.traits === 'object') {
          Object.keys(n.mind.traits).forEach((k) => { n.mind.traits[k] = sPct(n.mind.traits[k], 50); });
        }
        if (n.mind.values && typeof n.mind.values === 'object') {
          Object.keys(n.mind.values).forEach((k) => { n.mind.values[k] = sPct(n.mind.values[k], 12); });
        }
        if (n.mind.drives && typeof n.mind.drives === 'object') {
          Object.keys(n.mind.drives).forEach((k) => {
            const dr = n.mind.drives[k];
            if (dr && typeof dr === 'object') {
              if (dr.weight != null) dr.weight = sPct(dr.weight, 50);
              if (dr.deficit != null) dr.deficit = sPct(dr.deficit, 35);
            }
          });
        }
        if (n.mind.ideology6 && typeof n.mind.ideology6 === 'object') {
          Object.keys(n.mind.ideology6).forEach((k) => { n.mind.ideology6[k] = sNum(n.mind.ideology6[k], 0, -100, 100); });
        }
        if (n.mind.affect && typeof n.mind.affect === 'object') {
          n.mind.affect.mood = sNum(n.mind.affect.mood, 50, -100, 100);
          n.mind.affect.stress = sPct(n.mind.affect.stress, 25);
          if (n.mind.affect.fatigue != null) n.mind.affect.fatigue = sPct(n.mind.affect.fatigue, 25);
          if (n.mind.affect.confidence != null) n.mind.affect.confidence = sPct(n.mind.affect.confidence, 55);
          n.mind.affect.hubris = sPct(n.mind.affect.hubris, 20);
          n.mind.affect.paranoia = sPct(n.mind.affect.paranoia, 15);
          n.mind.affect.integrityScar = sPct(n.mind.affect.integrityScar, 0);
        }
        n.mind.echoChamberPct = sPct(n.mind.echoChamberPct, 20);
        if (Array.isArray(n.mind.relations)) {
          n.mind.relations.forEach((r) => {
            r.trust = sNum(r.trust, 0, -100, 100);
            r.warmth = sNum(r.warmth, 0, -100, 100);
            r.grudge = sPct(r.grudge, 0);
            if (r.debt != null) r.debt = sNum(r.debt, 0, -100, 100);
            if (r.respect != null) r.respect = sNum(r.respect, 0, -100, 100);
            if (r.fear != null) r.fear = sPct(r.fear, 0);
          });
        }
        if (Array.isArray(n.mind.memories)) {
          n.mind.memories.forEach((m) => {
            if (!m || typeof m !== 'object') return;
            if (m.type != null) m.type = sanitizeStr(m.type, 40);
            if (m.summary != null) m.summary = sanitizeStr(m.summary, 240);
            if (m.dateTh != null) m.dateTh = sanitizeStr(m.dateTh, 40);
            if (m.actorId) m.actorId = TH26.safeId(m.actorId);
            if (m.intensity != null) m.intensity = sPct(m.intensity, 50);
          });
        }
        if (Array.isArray(n.mind.log)) {
          n.mind.log.forEach((lg) => {
            lg.dateTh = sanitizeStr(lg.dateTh, 40);
            lg.domain = sanitizeStr(lg.domain, 60);
            if (lg.chosen != null) lg.chosen = sanitizeStr(lg.chosen, 160);
            lg.reasonTh = sanitizeStr(lg.reasonTh, 300);
          });
        }
      }
    }

    // Constitution (NEW-07: prevent senateTermYears: "abc" -> NaN crash)
    if (w.constitution && typeof w.constitution === 'object') {
      const cn = w.constitution;
      if (cn.name != null) cn.name = sanitizeStr(cn.name, 120);
      if (cn.senateSelectionMode != null) cn.senateSelectionMode = sanitizeStr(cn.senateSelectionMode, 60);
      if (cn.senateTermYears != null) cn.senateTermYears = Math.max(1, Math.round(sNum(cn.senateTermYears, 5, 1, 20)));
      if (cn.senateSeats != null) cn.senateSeats = Math.max(0, Math.round(sNum(cn.senateSeats, 200, 0, 500)));
      if (cn.houseTermYears != null) cn.houseTermYears = Math.max(1, Math.round(sNum(cn.houseTermYears, 4, 1, 10)));
      if (cn.pmTermLimitYears != null) cn.pmTermLimitYears = Math.max(0, Math.round(sNum(cn.pmTermLimitYears, 8, 0, 30)));
      if (cn.constituencySeats != null) cn.constituencySeats = Math.max(100, Math.round(sNum(cn.constituencySeats, 400, 100, 500)));
      if (cn.partyListSeats != null) cn.partyListSeats = Math.max(0, Math.round(sNum(cn.partyListSeats, 100, 0, 500)));
      if (cn.senateOverrideThreshold != null) cn.senateOverrideThreshold = Math.round(sNum(cn.senateOverrideThreshold, 280, 1, 500));
      if (cn.electoralFormula != null) cn.electoralFormula = sanitizeStr(cn.electoralFormula, 24);
      if (cn.partyListThresholdPct != null) cn.partyListThresholdPct = sNum(cn.partyListThresholdPct, 0, 0, 20);
      if (cn.genderQuotaPct != null) cn.genderQuotaPct = sNum(cn.genderQuotaPct, 0, 0, 60);
      if (cn.electedGovernorMode != null) cn.electedGovernorMode = sanitizeStr(cn.electedGovernorMode, 24);
      if (cn.localFiscalSharePct != null) cn.localFiscalSharePct = sNum(cn.localFiscalSharePct, 30, 10, 80);
      if (cn.constitutionalDebtCeilingPct != null) cn.constitutionalDebtCeilingPct = sNum(cn.constitutionalDebtCeilingPct, 70, 45, 95);
      if (cn.lastAmendmentTick != null) cn.lastAmendmentTick = Math.round(sNum(cn.lastAmendmentTick, -999, -10000, 1e7));
    }
    if (w.megaprojects && typeof w.megaprojects === 'object') {
      const mp = w.megaprojects;
      if (mp.structuralGdpBoost != null) mp.structuralGdpBoost = sNum(mp.structuralGdpBoost, 0, 0, 2);
      if (mp.floodMitigationPct != null) mp.floodMitigationPct = sPct(mp.floodMitigationPct, 0);
      if (mp.droughtMitigationPct != null) mp.droughtMitigationPct = sPct(mp.droughtMitigationPct, 0);
      if (Array.isArray(mp.active)) {
        mp.active.forEach((pr) => {
          if (!pr || typeof pr !== 'object') return;
          if (pr.name != null) pr.name = sanitizeStr(pr.name, 140);
          if (pr.shortName != null) pr.shortName = sanitizeStr(pr.shortName, 80);
          if (pr.contractorName != null) pr.contractorName = sanitizeStr(pr.contractorName, 100);
          if (pr.progressPct != null) pr.progressPct = sPct(pr.progressPct, 0);
          if (pr.budgetB != null) pr.budgetB = sNum(pr.budgetB, 100, 1, 5000);
          if (pr.spentB != null) pr.spentB = sNum(pr.spentB, 0, 0, 5000);
        });
      }
    }
    if (w.sovereign && typeof w.sovereign === 'object') {
      w.sovereign.bondYield10YPct = sNum(w.sovereign.bondYield10YPct, 2.55, 0.5, 15);
      w.sovereign.creditRating = sanitizeStr(w.sovereign.creditRating, 8);
      w.sovereign.outlook = sanitizeStr(w.sovereign.outlook, 12);
      w.sovereign.bidToCover = sNum(w.sovereign.bidToCover, 2.15, 0.5, 5);
      w.sovereign.foreignHoldingPct = sNum(w.sovereign.foreignHoldingPct, 16.5, 0, 50);
    }
    if (TH26.Sovereign) TH26.Sovereign.ensureState(w);
    if (w.defense && typeof w.defense === 'object') {
      w.defense.readiness = sPct(w.defense.readiness, 62);
      w.defense.emergencyDecreeDaysLeft = Math.max(0, Math.round(sNum(w.defense.emergencyDecreeDaysLeft, 0, 0, 60)));
    }
    if (TH26.Defense) TH26.Defense.ensureState(w);
    if (w.spaceCyber && typeof w.spaceCyber === 'object') {
      w.spaceCyber.cyberShield = sPct(w.spaceCyber.cyberShield, 58);
      w.spaceCyber.spaceportProgressPct = sPct(w.spaceCyber.spaceportProgressPct, 0);
      w.spaceCyber.spaceportStatus = sanitizeStr(w.spaceCyber.spaceportStatus, 24);
    }
    if (TH26.SpaceCyber) TH26.SpaceCyber.ensureState(w);

    // Parliament
    w.parliament.govSeats = Math.max(0, Math.round(sNum(w.parliament.govSeats, 0, 0, 500)));
    w.parliament.oppSeats = Math.max(0, Math.round(sNum(w.parliament.oppSeats, 0, 0, 500)));
    w.parliament.govStability = sPct(w.parliament.govStability, 55);
    if (w.parliament.pmNpcId) w.parliament.pmNpcId = TH26.safeId(w.parliament.pmNpcId);
    if (w.parliament.pmPartyId) w.parliament.pmPartyId = TH26.safeId(w.parliament.pmPartyId);
    if (w.parliament.coalitionLeadPartyId) w.parliament.coalitionLeadPartyId = TH26.safeId(w.parliament.coalitionLeadPartyId);
    if (w.parliament.pmTermsDays && typeof w.parliament.pmTermsDays === 'object') {
      const cleanPmDays = Object.create(null);
      Object.keys(w.parliament.pmTermsDays).forEach((k) => {
        cleanPmDays[TH26.safeId(k)] = Math.max(0, Math.round(sNum(w.parliament.pmTermsDays[k], 0, 0, 1e6)));
      });
      w.parliament.pmTermsDays = cleanPmDays;
    }
    if (Array.isArray(w.parliament.senateGroups)) {
      w.parliament.senateGroups.forEach((sg) => {
        if (!sg || typeof sg !== 'object') return;
        if (sg.name != null) sg.name = sanitizeStr(sg.name, 100);
        if (sg.seats != null) sg.seats = Math.max(0, Math.round(sNum(sg.seats, 10, 0, 200)));
        if (sg.ideology6 && typeof sg.ideology6 === 'object') {
          Object.keys(sg.ideology6).forEach((k) => { sg.ideology6[k] = sNum(sg.ideology6[k], 0, -100, 100); });
        }
      });
    }
    if (Array.isArray(w.parliament.cabinet)) {
      w.parliament.cabinet.forEach((c) => {
        c.short = sanitizeStr(c.short, 40);
        c.ministryName = sanitizeStr(c.ministryName, 80);
        c.ministerId = TH26.safeId(c.ministerId);
        c.ministerName = sanitizeStr(c.ministerName, 80);
        c.partyId = TH26.safeId(c.partyId);
        c.performance = sPct(c.performance, 50);
        c.scandalHeat = sPct(c.scandalHeat, 0);
      });
    }
    if (Array.isArray(w.parliament.recentBills)) {
      w.parliament.recentBills.forEach((b) => {
        b.dateTh = sanitizeStr(b.dateTh, 40);
        b.title = sanitizeStr(b.title, 160);
        b.statusTh = sanitizeStr(b.statusTh, 80);
        b.yesVotes = Math.round(sNum(b.yesVotes, 0, 0, 500));
        b.noVotes = Math.round(sNum(b.noVotes, 0, 0, 500));
        b.senateYes = Math.round(sNum(b.senateYes, 0, 0, 200));
      });
    }
    if (Array.isArray(w.parliament.debateHistory)) {
      w.parliament.debateHistory.forEach((d) => {
        d.dateTh = sanitizeStr(d.dateTh, 40);
        d.type = sanitizeStr(d.type, 60);
        d.targetName = sanitizeStr(d.targetName, 80);
        d.noConfVotes = Math.round(sNum(d.noConfVotes, 0, 0, 500));
        d.confVotes = Math.round(sNum(d.confVotes, 0, 0, 500));
      });
    }
    if (Array.isArray(w.parliament.floorCrossings)) {
      w.parliament.floorCrossings.forEach((f) => {
        f.dateTh = sanitizeStr(f.dateTh, 40);
        f.mpId = TH26.safeId(f.mpId);
        f.mpName = sanitizeStr(f.mpName, 80);
        f.provinceName = sanitizeStr(f.provinceName, 60);
        if (typeof f.districtNo === 'number') f.districtNo = sNum(f.districtNo, 1, 0, 99); else if (f.districtNo != null) f.districtNo = sanitizeStr(f.districtNo, 20);
        f.fromParty = sanitizeStr(f.fromParty, 80);
        f.toParty = sanitizeStr(f.toParty, 80);
      });
    }
    if (w.parliament.activeNoConfidence) {
      const nc = w.parliament.activeNoConfidence;
      nc.targetName = sanitizeStr(nc.targetName, 80);
      nc.evidenceScore = sPct(nc.evidenceScore, 50);
      nc.voteTick = Math.max(0, Math.round(sNum(nc.voteTick, w.tick + 10, 0, 1e7)));
    }

    // Election
    if (w.election) {
      w.election.daysLeft = Math.max(0, Math.round(sNum(w.election.daysLeft, 0, 0, 365)));
      w.election.voteTick = Math.max(0, Math.round(sNum(w.election.voteTick, 0, 0, 1e7)));
      w.election.reasonTh = sanitizeStr(w.election.reasonTh, 160);
      if (w.election.polls && typeof w.election.polls === 'object') {
        Object.keys(w.election.polls).forEach((k) => { w.election.polls[k] = sPct(w.election.polls[k], 0); });
      }
      if (Array.isArray(w.election.debatesHeld)) {
        w.election.debatesHeld.forEach((d) => {
          if (!d || typeof d !== 'object') return;
          if (d.dateTh != null) d.dateTh = sanitizeStr(d.dateTh, 40);
          if (d.topic != null) d.topic = sanitizeStr(d.topic, 160);
          if (d.winnerName != null) d.winnerName = sanitizeStr(d.winnerName, 80);
        });
      }
      if (Array.isArray(w.election.rallies)) {
        w.election.rallies.forEach((r) => {
          if (!r || typeof r !== 'object') return;
          if (r.dateTh != null) r.dateTh = sanitizeStr(r.dateTh, 40);
          if (r.partyName != null) r.partyName = sanitizeStr(r.partyName, 80);
          if (r.provinceName != null) r.provinceName = sanitizeStr(r.provinceName, 60);
        });
      }
      if (Array.isArray(w.election.history)) {
        w.election.history.forEach((h) => {
          h.electionNo = Math.round(sNum(h.electionNo, 1, 1, 999));
          h.dateTh = sanitizeStr(h.dateTh, 40);
          h.winnerName = sanitizeStr(h.winnerName, 80);
          h.winnerSeats = Math.round(sNum(h.winnerSeats, 0, 0, 500));
          h.coalitionStr = sanitizeStr(h.coalitionStr, 200);
        });
      }
    }

    // Economy
    w.economy.gdpTrillionThb = sNum(w.economy.gdpTrillionThb, 18.5, 1, 500);
    w.economy.gdpGrowthPct = sNum(w.economy.gdpGrowthPct, 2.5, -30, 30);
    w.economy.setIndex = sNum(w.economy.setIndex, 1400, 100, 20000);
    w.economy.setChangePct = sNum(w.economy.setChangePct, 0, -30, 30);
    w.economy.inflationPct = sNum(w.economy.inflationPct, 1.8, -10, 50);
    w.economy.policyRatePct = sNum(w.economy.policyRatePct, 2.25, 0, 25);
    w.economy.unemploymentPct = sNum(w.economy.unemploymentPct, 1.1, 0, 50);
    w.economy.smeHealth = sPct(w.economy.smeHealth, 58);
    w.economy.publicDebtPct = sNum(w.economy.publicDebtPct, 64, 0, 300);
    w.economy.householdDebtPct = sNum(w.economy.householdDebtPct, 89, 0, 300);
    if (w.economy.avgDebtCouponPct != null) w.economy.avgDebtCouponPct = sNum(w.economy.avgDebtCouponPct, 2.65, 0.5, 15);
    if (w.economy.development && typeof w.economy.development === 'object') {
      Object.keys(w.economy.development).forEach((k) => { w.economy.development[k] = sPct(w.economy.development[k], 50); });
    }
    if (Array.isArray(w.economy.corporations)) {
      w.economy.corporations.forEach((c) => {
        c.ticker = sanitizeStr(c.ticker, 16);
        c.name = sanitizeStr(c.name, 100);
        c.sectorName = sanitizeStr(c.sectorName, 60);
        c.ceoId = TH26.safeId(c.ceoId);
        c.ceoName = sanitizeStr(c.ceoName, 80);
        c.price = sNum(c.price, 50, 0.01, 1e6);
        c.openPrice = sNum(c.openPrice, c.price, 0.01, 1e6);
        if (c.prevPrice != null) c.prevPrice = sNum(c.prevPrice, c.price, 0.01, 1e6);
        if (c.fairPrice != null) c.fairPrice = sNum(c.fairPrice, c.price, 1, 1e6);
        if (c.sharesM != null) c.sharesM = sNum(c.sharesM, 1000, 1, 1e8);
        if (c.govContractBoost != null) c.govContractBoost = sNum(c.govContractBoost, 0, -1, 1);
        if (c.scandalPenalty != null) c.scandalPenalty = sNum(c.scandalPenalty, 0, -1, 1);
        c.changePct = sNum(c.changePct, 0, -50, 50);
        c.marketCapB = sNum(c.marketCapB, 100, 1, 1e7);
      });
    }
    ['setHistory', 'gdpHistory', 'inflationHistory', 'approvalHistory'].forEach((hk) => {
      if (Array.isArray(w.economy[hk])) {
        w.economy[hk].forEach((pt) => { pt.tick = sNum(pt.tick, 0, 0, 1e7); pt.val = sNum(pt.val, 0, -1e6, 1e6); });
      }
    });

    // Society, Corruption, External, Climate
    if (w.society) {
      w.society.overallApproval = sPct(w.society.overallApproval, 50);
      if (Array.isArray(w.society.groups)) {
        w.society.groups.forEach((g) => {
          g.name = sanitizeStr(g.name, 60);
          g.sharePct = sPct(g.sharePct, 10);
          g.approval = sPct(g.approval, 50);
        });
      }
      if (Array.isArray(w.society.activeProtests)) {
        w.society.activeProtests.forEach((p) => {
          p.groupName = sanitizeStr(p.groupName, 60);
          p.provinceName = sanitizeStr(p.provinceName, 60);
          p.intensity = sPct(p.intensity, 30);
          p.daysActive = Math.max(0, Math.round(sNum(p.daysActive, 1, 0, 10000)));
        });
      }
      if (w.society.media) {
        w.society.media.investigativeStrength = sPct(w.society.media.investigativeStrength, 60);
        w.society.media.socialViralTemp = sPct(w.society.media.socialViralTemp, 45);
      }
    }
    if (w.corruption) {
      w.corruption.transparencyIndex = sPct(w.corruption.transparencyIndex, 40);
      if (Array.isArray(w.corruption.watchdogs)) {
        w.corruption.watchdogs.forEach((wd) => {
          wd.name = sanitizeStr(wd.name, 100);
          wd.focus = sanitizeStr(wd.focus, 160);
          wd.chiefId = TH26.safeId(wd.chiefId);
          wd.chiefName = sanitizeStr(wd.chiefName, 80);
        });
      }
      if (Array.isArray(w.corruption.activeCases)) {
        w.corruption.activeCases.forEach((c) => {
          c.dateTh = sanitizeStr(c.dateTh, 40);
          c.agencyName = sanitizeStr(c.agencyName, 80);
          c.ministerId = TH26.safeId(c.ministerId);
          c.ministerName = sanitizeStr(c.ministerName, 80);
          c.ministryShort = sanitizeStr(c.ministryShort, 40);
          c.amountM = sNum(c.amountM, 0, 0, 1e8);
          c.evidenceStrength = sPct(c.evidenceStrength, 50);
          c.progress = sPct(c.progress, 0);
        });
      }
      if (Array.isArray(w.corruption.archiveCases)) {
        w.corruption.archiveCases.forEach((c) => {
          c.closedDateTh = sanitizeStr(c.closedDateTh, 40);
          c.ministerId = TH26.safeId(c.ministerId);
          c.ministerName = sanitizeStr(c.ministerName, 80);
          c.agencyName = sanitizeStr(c.agencyName, 80);
          c.verdictTh = sanitizeStr(c.verdictTh, 120);
        });
      }
    }
    if (w.external) {
      w.external.oilPriceUsd = sNum(w.external.oilPriceUsd, 75, 10, 300);
      w.external.globalGrowthPct = sNum(w.external.globalGrowthPct, 3.0, -20, 20);
      w.external.tourismIndex = sNum(w.external.tourismIndex, 100, 0, 300);
      w.external.fdiIndex = sNum(w.external.fdiIndex, 100, 0, 300);
      w.external.exportDemandIndex = sNum(w.external.exportDemandIndex, 100, 0, 300);
      if (w.external.cheapImportPressure != null) w.external.cheapImportPressure = sPct(w.external.cheapImportPressure, 45);
      if (w.external.structuralFdiOffset != null) w.external.structuralFdiOffset = sNum(w.external.structuralFdiOffset, 0, -50, 50);
      if (w.external.structuralExportOffset != null) w.external.structuralExportOffset = sNum(w.external.structuralExportOffset, 0, -50, 50);
      if (Array.isArray(w.external.blocs)) {
        w.external.blocs.forEach((b) => {
          b.name = sanitizeStr(b.name, 80);
          b.statusTh = sanitizeStr(b.statusTh, 80);
          b.relation = sPct(b.relation, 50);
        });
      }
      if (Array.isArray(w.external.recentEvents)) {
        w.external.recentEvents.forEach((ev) => {
          ev.dateTh = sanitizeStr(ev.dateTh, 40);
          ev.bloc = sanitizeStr(ev.bloc, 60);
          ev.title = sanitizeStr(ev.title, 160);
          ev.detail = sanitizeStr(ev.detail, 300);
        });
      }
    }
    if (w.climate) {
      w.climate.floodIndex = sNum(w.climate.floodIndex, 0, 0, 100);
      w.climate.droughtIndex = sNum(w.climate.droughtIndex, 0, 0, 100);
      w.climate.peakPm25 = sNum(w.climate.peakPm25, 35, 0, 500);
    }
    if (w.clusters) {
      w.clusters.eecIndex = sPct(w.clusters.eecIndex, 60);
      w.clusters.ftRateBaht = sNum(w.clusters.ftRateBaht, 4.18, 1, 20);
      w.clusters.energyFundDebtB = sNum(w.clusters.energyFundDebtB, 100, -500, 2000);
      w.clusters.softPowerIndex = sPct(w.clusters.softPowerIndex, 60);
      w.clusters.agingWorkforceStrain = sPct(w.clusters.agingWorkforceStrain, 25);
      if (w.clusters.pattayaMayorId) w.clusters.pattayaMayorId = TH26.safeId(w.clusters.pattayaMayorId);
      if (w.clusters.pattayaMayorName) w.clusters.pattayaMayorName = sanitizeStr(w.clusters.pattayaMayorName, 80);
      Object.values(w.clusters.crops || {}).forEach((c) => {
        c.name = sanitizeStr(c.name, 80);
        c.health = sPct(c.health, 60);
        if (c.priceIdx != null) c.priceIdx = sNum(c.priceIdx, 100, 20, 400);
      });
      Object.values(w.clusters.tourismHubs || {}).forEach((h) => { h.name = sanitizeStr(h.name, 80); h.idx = sNum(h.idx, 100, 0, 300); });
      (w.clusters.soes || []).forEach((sObj) => {
        sObj.name = sanitizeStr(sObj.name, 80); sObj.sector = sanitizeStr(sObj.sector, 60);
        sObj.ceoId = TH26.safeId(sObj.ceoId); sObj.ceoName = sanitizeStr(sObj.ceoName, 80);
        sObj.profitB = sNum(sObj.profitB, 0, -1000, 1000); sObj.efficiency = sPct(sObj.efficiency, 60);
      });
    }
    if (w.security) {
      w.security.civilMilitaryTrust = sPct(w.security.civilMilitaryTrust, 55);
      w.security.policeTrust = sPct(w.security.policeTrust, 48);
      w.security.greyCapitalIndex = sPct(w.security.greyCapitalIndex, 45);
      w.security.armyChiefId = TH26.safeId(w.security.armyChiefId);
      w.security.armyChiefName = sanitizeStr(w.security.armyChiefName, 80);
      w.security.policeChiefId = TH26.safeId(w.security.policeChiefId);
      w.security.policeChiefName = sanitizeStr(w.security.policeChiefName, 80);
      (w.security.armyAreas || []).forEach((a) => {
        a.name = sanitizeStr(a.name, 80); a.hq = sanitizeStr(a.hq, 80);
        a.commanderId = TH26.safeId(a.commanderId); a.commanderName = sanitizeStr(a.commanderName, 80);
        a.securityScore = sPct(a.securityScore, 70); a.borderAlert = sPct(a.borderAlert, 25);
      });
      (w.security.recentOps || []).forEach((o) => {
        if (o.dateTh != null) o.dateTh = sanitizeStr(o.dateTh, 40); if (o.type != null) o.type = sanitizeStr(o.type, 40); if (o.summary != null) o.summary = sanitizeStr(o.summary, 240);
      });
    }
    if (w.pillars) {
      if (w.pillars.bot) {
        const bt = w.pillars.bot;
        if (bt.govId) bt.govId = TH26.safeId(bt.govId);
        if (bt.govName != null) bt.govName = sanitizeStr(bt.govName, 80);
        if (bt.chairId) bt.chairId = TH26.safeId(bt.chairId);
        if (bt.chairName != null) bt.chairName = sanitizeStr(bt.chairName, 80);
        if (bt.independenceScore != null) bt.independenceScore = sPct(bt.independenceScore, 75);
        bt.mofTension = sPct(bt.mofTension, 35);
        if (bt.lastMpcTick != null) bt.lastMpcTick = Math.max(0, Math.round(sNum(bt.lastMpcTick, 0, 0, 1e7)));
      }
      if (w.pillars.judiciary) {
        const jd = w.pillars.judiciary;
        ['supremePresId', 'adminPresId', 'agId', 'dsiId'].forEach((k) => { if (jd[k]) jd[k] = TH26.safeId(jd[k]); });
        ['supremePresName', 'adminPresName', 'agName', 'dsiName'].forEach((k) => { if (jd[k] != null) jd[k] = sanitizeStr(jd[k], 80); });
        if (jd.adminCasesPending != null) jd.adminCasesPending = Math.max(0, Math.round(sNum(jd.adminCasesPending, 0, 0, 1000)));
        jd.judicialTrust = sPct(jd.judicialTrust, 60);
        (jd.recentRulings || []).forEach((r) => {
          r.dateTh = sanitizeStr(r.dateTh, 40); r.court = sanitizeStr(r.court, 60); r.summary = sanitizeStr(r.summary, 240);
        });
      }
      if (w.pillars.brass) {
        const br = w.pillars.brass;
        ['cdfId', 'navyId', 'airId', 'nscId'].forEach((k) => { if (br[k]) br[k] = TH26.safeId(br[k]); });
        ['cdfName', 'navyName', 'airName', 'nscName'].forEach((k) => { if (br[k] != null) br[k] = sanitizeStr(br[k], 80); });
      }
      if (Array.isArray(w.pillars.bureaucrats)) {
        w.pillars.bureaucrats.forEach((b) => {
          if (!b || typeof b !== 'object') return;
          if (b.key != null) b.key = sanitizeStr(b.key, 40);
          if (b.title != null) b.title = sanitizeStr(b.title, 100);
          if (b.npcId) b.npcId = TH26.safeId(b.npcId);
          if (b.name != null) b.name = sanitizeStr(b.name, 80);
          if (b.appointedBy != null) b.appointedBy = sanitizeStr(b.appointedBy, 120);
        });
      }
      if (w.pillars.speakers) {
        const sp = w.pillars.speakers;
        ['houseSpeakerId', 'houseSpeakerPartyId', 'senateSpeakerId', 'oppLeaderId'].forEach((k) => { if (sp[k]) sp[k] = TH26.safeId(sp[k]); });
        ['houseSpeakerName', 'senateSpeakerName', 'oppLeaderName'].forEach((k) => { if (sp[k] != null) sp[k] = sanitizeStr(sp[k], 80); });
        sp.quorumCollapses = Math.max(0, Math.round(sNum(sp.quorumCollapses, 0, 0, 10000)));
      }
    }
    if (w.regulatorsState) {
      (w.regulatorsState.regulators || []).forEach((r) => {
        r.name = sanitizeStr(r.name, 100); r.chiefId = TH26.safeId(r.chiefId);
        r.chiefName = sanitizeStr(r.chiefName, 80); r.appointedBy = sanitizeStr(r.appointedBy, 120);
        r.credibility = sPct(r.credibility, 60);
      });
      (w.regulatorsState.lobbies || []).forEach((lb) => {
        lb.name = sanitizeStr(lb.name, 100); lb.chiefId = TH26.safeId(lb.chiefId);
        lb.chiefName = sanitizeStr(lb.chiefName, 80); lb.appointedBy = sanitizeStr(lb.appointedBy, 120);
      });
      (w.regulatorsState.recentMergerRulings || []).forEach((m) => {
        m.dateTh = sanitizeStr(m.dateTh, 40); m.agency = sanitizeStr(m.agency, 60); m.summary = sanitizeStr(m.summary, 240);
      });
      if (w.regulatorsState.welfare) {
        const wf = w.regulatorsState.welfare;
        if (wf.nhsoChiefId) wf.nhsoChiefId = TH26.safeId(wf.nhsoChiefId);
        if (wf.nhsoChiefName != null) wf.nhsoChiefName = sanitizeStr(wf.nhsoChiefName, 80);
        if (wf.ssoChiefId) wf.ssoChiefId = TH26.safeId(wf.ssoChiefId);
        if (wf.ssoChiefName != null) wf.ssoChiefName = sanitizeStr(wf.ssoChiefName, 80);
        wf.nhsoHospitalLiquidity = sPct(wf.nhsoHospitalLiquidity, 60);
        wf.ssoFundTrillionThb = sNum(wf.ssoFundTrillionThb, 2.59, 0, 100);
        wf.ssoReturnPct = sNum(wf.ssoReturnPct, 2.5, -30, 30);
      }
    }
    if (Array.isArray(w.editLog)) {
      w.editLog.forEach((l) => { l.dateTh = sanitizeStr(l.dateTh, 40); l.action = sanitizeStr(l.action, 200); });
    }
    if (w.watchlist) {
      w.watchlist.npcIds = (Array.isArray(w.watchlist.npcIds) ? w.watchlist.npcIds : []).map((id) => TH26.safeId(id));
      w.watchlist.provinceIds = (Array.isArray(w.watchlist.provinceIds) ? w.watchlist.provinceIds : []).map((id) => TH26.safeId(id));
      if (Array.isArray(w.watchlist.partyIds)) w.watchlist.partyIds = w.watchlist.partyIds.map((id) => TH26.safeId(id));
      if (Array.isArray(w.watchlist.corpIds)) w.watchlist.corpIds = w.watchlist.corpIds.map((id) => TH26.safeId(id));
    }

        // Ensure v0.2.0 fields exist if loading older v0.1.0 save
    w.economy.gdpHistory = w.economy.gdpHistory || [{ tick: w.tick || 0, val: w.economy.gdpGrowthPct || 2.5 }];
    w.economy.inflationHistory = w.economy.inflationHistory || [{ tick: w.tick || 0, val: w.economy.inflationPct || 1.8 }];
    w.economy.approvalHistory = w.economy.approvalHistory || [{ tick: w.tick || 0, val: w.society.overallApproval || 54 }];
    w.society.media.fakeNewsHeat = TH26.finiteNum(w.society.media.fakeNewsHeat, 25);
    w.society.media.mediaTrust = TH26.finiteNum(w.society.media.mediaTrust, 62);
    w.editLog = w.editLog || [];

    w.bus = new TH26.WorldEventBus();
    registerBusHandlers(w);

    w.npcById = Object.create(null);
    for (let i = 0; i < w.npcs.length; i++) w.npcById[w.npcs[i].id] = w.npcs[i];
    w.provinceById = Object.create(null);
    for (let i = 0; i < w.provinces.length; i++) w.provinceById[w.provinces[i].id] = w.provinces[i];
    if (!w.security && TH26.initDeepInstitutions) {
      const tmpRng = new TH26.SeededRNG(w.seed || 20260101);
      w.security = TH26.initDeepInstitutions(tmpRng, w.npcs, w.npcById, new Set(w.npcs.map((x) => x.name)));
    }
    if (!w.clusters && TH26.initLivingClusters) {
      const tmpRng = new TH26.SeededRNG((w.seed || 20260101) + 77);
      w.clusters = TH26.initLivingClusters(tmpRng, w.npcs, w.npcById, new Set(w.npcs.map((x) => x.name)));
    }
    let needsLegacySync = false;
    if (!w.pillars && TH26.initPillarsOfState) {
      const tmpRng = new TH26.SeededRNG((w.seed || 20260101) + 144);
      w.pillars = TH26.initPillarsOfState(tmpRng, w.npcs, w.npcById, new Set(w.npcs.map((x) => x.name)));
      needsLegacySync = true;
    }
    if (!w.regulatorsState && TH26.initRegulatorsAndWelfare) {
      const tmpRng = new TH26.SeededRNG((w.seed || 20260101) + 211);
      w.regulatorsState = TH26.initRegulatorsAndWelfare(tmpRng, w.npcs, w.npcById, new Set(w.npcs.map((x) => x.name)));
      needsLegacySync = true;
    }
    if (!w.constitution && TH26.Constitution) {
      w.constitution = TH26.Constitution.createDefault();
    }
    if (typeof w.nextNpcSeq !== 'number' || !Number.isFinite(w.nextNpcSeq)) {
      w.nextNpcSeq = w.npcs.length + 1000;
    }
    // Only run leadership/provenance migration on legacy saves that lack speakers/provenance (preserves 100% Save->Load determinism!)
    if ((needsLegacySync || !w.pillars || !w.pillars.speakers || !w.pillars.speakers.houseSpeakerId) && TH26.syncLeadershipAndProvenance) {
      TH26.syncLeadershipAndProvenance(w);
    }
    return w;
  }

  TH26.addChronicle = addChronicle;
  TH26.registerBusHandlers = registerBusHandlers;
  TH26.createWorld = createWorld;
  TH26.stepDay = stepDay;
  TH26.stepDays = stepDays;
  TH26.serializeWorld = serializeWorld;
  TH26.deserializeWorld = deserializeWorld;
})(typeof window !== 'undefined' ? window : globalThis);
