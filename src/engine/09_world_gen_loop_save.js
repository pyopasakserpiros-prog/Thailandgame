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

  function syncSetChange(w, prevSet) {
    if (!w || !w.economy) return;
    const prev = TH26.finiteNum(prevSet, w.economy.prevSetIndex || w.economy.setIndex);
    if (prev > 0) {
      w.economy.prevSetIndex = prev;
      w.economy.setChangePct = TH26.round2(((w.economy.setIndex - prev) / prev) * 100);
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
      const prevSet = w.economy.setIndex;
      w.economy.setIndex = TH26.round1(TH26.clamp(prevSet * 0.988, TH26.LIMITS.SET_MIN, TH26.LIMITS.SET_MAX));
      syncSetChange(w, prevSet);
      w.society.media.fakeNewsHeat = TH26.round1(TH26.clamp((w.society.media.fakeNewsHeat || 25) + 12, 5, 95));
      const target = nc && w.npcById[nc.targetMinisterId];
      if (target) TH26.Mind.injectAffect(target, { stress: 16, paranoia: 10 });
    });

    bus.on('ELECTION_COMPLETED', (w, payload) => {
      // Market honeymoon bounce if clear majority >= 275, else slight caution
      const margin = (payload && payload.govSeats ? payload.govSeats : 260) - 250;
      const mult = margin >= 25 ? 1.018 : margin >= 10 ? 1.006 : 0.992;
      const prevSet = w.economy.setIndex;
      w.economy.setIndex = TH26.round1(TH26.clamp(prevSet * mult, TH26.LIMITS.SET_MIN, TH26.LIMITS.SET_MAX));
      syncSetChange(w, prevSet);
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

    // R2-06: POLICY_REGIME_CHANGED domino listener (0 RNG, anti-toggle-farm asymmetric reactions!)
    bus.on('POLICY_REGIME_CHANGED', (w, payload) => {
      if (!payload || !payload.key) return;
      const { key, prev, value } = payload;
      const groups = (w.society && Array.isArray(w.society.groups)) ? w.society.groups : [];
      const corps = (w.economy && Array.isArray(w.economy.corporations)) ? w.economy.corporations : [];
      const nudgeGrp = (gid, delta) => {
        const g = groups.find((x) => x && x.id === gid);
        if (g) g.approval = TH26.round1(TH26.clamp(g.approval + delta, 10, 95));
      };
      const nudgeSector = (secId, field, delta) => {
        for (let i = 0; i < corps.length; i++) {
          if (corps[i] && corps[i].sectorId === secId) {
            corps[i][field] = TH26.round4(TH26.clamp((corps[i][field] || 0) + delta, -0.15, 0.15));
          }
        }
      };
      const bumpViral = (d) => {
        if (w.society && w.society.media) {
          w.society.media.socialViralTemp = Math.round(TH26.clamp((w.society.media.socialViralTemp || 48) + d, 18, 95));
        }
      };

      if (key === 'vatRatePct') {
        if (value > prev) {
          const extra = value >= 10 ? 1 : 0;
          nudgeGrp('middle', -3.5 - extra * 2.0);
          nudgeGrp('labor', -3.0 - extra * 1.5);
          nudgeGrp('sme', -2.5);
          nudgeGrp('elderly', -2.0);
          bumpViral(8);
        } else {
          nudgeGrp('middle', 2.0);
          nudgeGrp('labor', 1.5);
          nudgeGrp('sme', 1.5);
        }
      } else if (key === 'foreignLeaseYears') {
        if (value >= 99) {
          nudgeGrp('farmer', -3.5);
          nudgeGrp('middle', -2.5);
          nudgeGrp('youth', -2.0);
          nudgeGrp('tycoon', 2.5);
          nudgeSector('PROP', 'govContractBoost', 0.010);
          bumpViral(10);
        } else if (prev >= 99 && value < 99) {
          nudgeSector('PROP', 'scandalPenalty', 0.010);
        } else if (value === 50 && prev === 30) {
          nudgeGrp('tycoon', 1.5);
          nudgeGrp('middle', -1.0);
        }
      } else if (key === 'retirementAge') {
        if (value > prev) {
          nudgeGrp('labor', -3.0);
          nudgeGrp('bureaucrat', -2.5);
          nudgeGrp('youth', -1.5);
          bumpViral(6);
        } else {
          nudgeGrp('labor', 1.5);
          nudgeGrp('bureaucrat', 1.0);
        }
      } else if (key === 'carbonPricing') {
        if (value === 'CARBON_TAX_BORDER') {
          nudgeGrp('sme', -2.5);
          nudgeGrp('farmer', -2.0);
          nudgeGrp('youth', 2.0);
          nudgeGrp('middle', 1.5);
          nudgeSector('ENERGY', 'scandalPenalty', 0.008);
          bumpViral(5);
        }
      } else if (key === 'tradeTariffMode') {
        if (value === 'PROTECTIVE') {
          nudgeGrp('sme', 2.0);
          nudgeGrp('farmer', 2.0);
          nudgeGrp('middle', -2.0);
          nudgeGrp('tycoon', -2.0);
        } else if (value === 'OPEN_FTA') {
          nudgeGrp('tycoon', 2.0);
          nudgeGrp('middle', 1.5);
          nudgeGrp('sme', -2.5);
          nudgeGrp('farmer', -2.0);
        }
      } else if (key === 'gridAccessMode') {
        if (value === 'FULL_DEREGULATED') {
          nudgeGrp('sme', 2.0);
          nudgeGrp('middle', 2.0);
          nudgeGrp('bureaucrat', -2.0);
          nudgeSector('ENERGY', 'scandalPenalty', 0.010);
        }
      } else if (key === 'digitalPlatformTax') {
        if (value === 'STRICT_7') {
          nudgeGrp('sme', 1.5);
          nudgeGrp('youth', -2.0);
          nudgeGrp('middle', -1.5);
          nudgeSector('TECH', 'scandalPenalty', 0.008);
        }
      } else if (key === 'botMandate') {
        if (value === 'GOV_SUBORDINATE') {
          nudgeGrp('middle', -2.5);
          nudgeGrp('tycoon', -2.0);
          nudgeSector('BANK', 'scandalPenalty', 0.012);
          if (w.economy) {
            const prevSet = w.economy.setIndex;
            w.economy.setIndex = TH26.round1(TH26.clamp(prevSet * 0.992, TH26.LIMITS.SET_MIN, TH26.LIMITS.SET_MAX));
            syncSetChange(w, prevSet);
          }
          if (w.society && w.society.media) w.society.media.fakeNewsHeat = TH26.round1(TH26.clamp((w.society.media.fakeNewsHeat || 25) + 5, 5, 95));
          if (w.society) w.society.unrest = TH26.round1(TH26.clamp(TH26.finiteNum(w.society.unrest, 18) + 2.5, 0, 100));
        } else if (prev === 'GOV_SUBORDINATE' && value === 'INDEPENDENT') {
          nudgeGrp('middle', 1.5);
          nudgeGrp('tycoon', 1.5);
        }
      }
    });

    // R1-17: Zero orphan EventBus topics — deterministic 0-RNG cross-system cascades
    bus.on('GOVERNMENT_CHANGED', (w) => {
      if (w.pillars && w.pillars.bot) {
        w.pillars.bot.mofTension = TH26.round1(TH26.clamp(TH26.finiteNum(w.pillars.bot.mofTension, 25) * 0.90, 8, 92));
      }
      if (w.society && w.society.media) {
        w.society.media.socialViralTemp = Math.round(TH26.clamp(TH26.finiteNum(w.society.media.socialViralTemp, 48) + 3, 18, 88));
      }
    });
    bus.on('AMENDMENT_PROPOSED', (w) => {
      if (w.society && w.society.media) {
        w.society.media.socialViralTemp = Math.round(TH26.clamp(TH26.finiteNum(w.society.media.socialViralTemp, 48) + 2, 18, 88));
      }
    });
    bus.on('CONSTITUTION_AMENDED', (w) => {
      if (w.society && w.society.media) {
        w.society.media.mediaTrust = TH26.round1(TH26.clamp(TH26.finiteNum(w.society.media.mediaTrust, 62) + 0.8, 22, 84));
      }
    });
    bus.on('MEGAPROJECT_LAUNCHED', (w) => {
      if (w.economy && Array.isArray(w.economy.corporations)) {
        for (let i = 0; i < w.economy.corporations.length; i++) {
          if (w.economy.corporations[i] && w.economy.corporations[i].sectorId === 'PROP') {
            w.economy.corporations[i].govContractBoost = TH26.round4(TH26.clamp((w.economy.corporations[i].govContractBoost || 0) + 0.004, -0.15, 0.15));
          }
        }
      }
    });
    bus.on('MEGAPROJECT_COMPLETED', (w) => {
      if (w.external) {
        w.external.tourismIndex = TH26.round1(TH26.clamp(TH26.finiteNum(w.external.tourismIndex, 100) + 0.6, 45, 165));
      }
    });
    bus.on('SATELLITE_LAUNCHED', (w) => {
      if (w.clusters) {
        w.clusters.softPowerIndex = TH26.round1(TH26.clamp(TH26.finiteNum(w.clusters.softPowerIndex, 58) + 0.8, 25, 92));
      }
    });
    bus.on('EMERGENCY_DECREE_PROCLAIMED', (w) => {
      if (w.society && w.society.media) {
        w.society.media.socialViralTemp = Math.round(TH26.clamp(TH26.finiteNum(w.society.media.socialViralTemp, 48) + 4, 18, 88));
        w.society.media.fakeNewsHeat = TH26.round1(TH26.clamp(TH26.finiteNum(w.society.media.fakeNewsHeat, 25) + 4, 5, 95));
      }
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
        roleTitle: (TH26.WATCHDOG_CHIEF_TITLES && TH26.WATCHDOG_CHIEF_TITLES[ag.id]) || `ประธาน ${ag.name}`,
        partyId: null,
        provinceId: 'BKK',
        mind: TH26.Mind.createMind(rng, 'WATCHDOG'),
        humanThought: `กำกับดูแลความโปร่งใสและวินัยรัฐธรรมนูญ`
      };
      npcs.push(npc);
      npcById[npc.id] = npc;
      return { id: ag.id, name: ag.name, focus: ag.focus, chiefId: id, chiefName: nm.name, trust: TH26.round1(rng.float(52, 68)) };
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
        senateBlockedBills: 0,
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
        pmStintStartTick: 0,
        pmStintDays: 0,
        pmStintNoConfidence: false,
        pmStintMpStart: 0,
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
        pendingDebtDelta: 0,
        avgDebtCouponPct: 2.65,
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
        unrest: 18,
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

    // R2-16: Initialize Day-0 baseGppShare & normalize 77 provincial GPP to National GDP (0 RNG)
    if (world.provinces.length > 0 && world.economy) {
      let gppSum0 = 0;
      for (let pi = 0; pi < world.provinces.length; pi++) gppSum0 += (world.provinces[pi].gppB || 0);
      const targetDay0GppB = (world.economy.gdpTrillionThb || 18.5) * 1000;
      if (gppSum0 > 0) {
        for (let pi = 0; pi < world.provinces.length; pi++) {
          world.provinces[pi].baseGppShare = world.provinces[pi].gppB / gppSum0;
          world.provinces[pi].gppB = TH26.round1(Math.max(5, targetDay0GppB * world.provinces[pi].baseGppShare));
        }
      }
    }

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

    if (TH26.MediaEngine) TH26.MediaEngine.initMediaFeed(world, rng);

    world.nextNpcSeq = world.npcs.length + 1000;
    world.rngState = rng.state >>> 0;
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
      world.parliament.pmStintDays = (world.parliament.pmStintDays || 0) + 1;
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
            // R1-09: Immediately replace term-limited PM with caretaker before 45-day campaign
            if (TH26.allocateCabinet) TH26.allocateCabinet(world, rng);
            if (TH26.syncSpeakersOnly) TH26.syncSpeakersOnly(world);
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

    // 4. CALENDAR-YEAR ANNUAL HOUSEKEEPING (R1-17: year boundary, including leap years)
    if (prevDt.year !== curDt.year && TH26.pruneInactiveNpcs) {
      TH26.pruneInactiveNpcs(world, true);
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

  // FIX P1 #6 + R1-21: Strict Schema Validation & Sanitization on Save Load (reuses TH26.sanitizeStr)
  const sanitizeStr = TH26.sanitizeStr;

  function deserializeWorld(jsonStr) {
    if (typeof jsonStr !== 'string' || jsonStr.length === 0 || jsonStr.length > 25 * 1024 * 1024) {
      throw new Error('ไฟล์เซฟมีขนาดไม่ถูกต้องหรือใหญ่เกินกำหนด');
    }
    const w = JSON.parse(jsonStr, (k, v) => (k === '__proto__' || k === 'constructor' || k === 'prototype') ? undefined : v);
    if (!w || typeof w !== 'object' || !Array.isArray(w.provinces) || !Array.isArray(w.parties) || !Array.isArray(w.npcs) || !Array.isArray(w.constituencies) || !w.economy || typeof w.economy !== 'object' || !w.parliament || typeof w.parliament !== 'object' || !w.society || typeof w.society !== 'object') {
      throw new Error('ไฟล์เซฟไม่ถูกต้องหรือไม่ใช่รูปแบบ THAILAND 2026');
    }
    if (w.provinces.length !== 77 || w.provinces.some((pr) => !pr || typeof pr !== 'object')) {
      throw new Error('จำนวนจังหวัดในไฟล์เซฟไม่ครบ 77 จังหวัด');
    }

    const cleanObjArr = (arr) => (Array.isArray(arr) && arr.some((x) => !x || typeof x !== 'object'))
      ? arr.filter((x) => x && typeof x === 'object')
      : arr;

    w.parties = cleanObjArr(w.parties);
    w.npcs = cleanObjArr(w.npcs);
    w.constituencies = cleanObjArr(w.constituencies);
    w.chronicle = Array.isArray(w.chronicle) ? cleanObjArr(w.chronicle) : [];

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
      if (pr.clan && typeof pr.clan === 'object') {
        pr.clan.headNpcId = TH26.safeId(pr.clan.headNpcId);
        pr.clan.headName = sanitizeStr(pr.clan.headName, 80);
        pr.clan.familyName = sanitizeStr(pr.clan.familyName, 80);
        pr.clan.partyId = TH26.safeId(pr.clan.partyId);
      }
    }
    for (let i = 0; i < w.chronicle.length; i++) {
      const ch = w.chronicle[i];
      if (ch.dateTh != null) ch.dateTh = sanitizeStr(ch.dateTh, 40);
      if (ch.category != null) ch.category = sanitizeStr(ch.category, 40);
      if (ch.tier != null) ch.tier = sanitizeStr(ch.tier, 24);
      ch.title = sanitizeStr(ch.title, 200);
      ch.detail = sanitizeStr(ch.detail, 600);
      ch.causeTh = sanitizeStr(ch.causeTh, 200);
      if (typeof ch.actorId === 'string' && ch.actorId) ch.actorId = TH26.safeId(ch.actorId);
    }

    // Wave 3 + Wave 1 XSS/Schema Hardening: Coerce all numeric fields & sanitize nested display strings
    const sNum = TH26.safeNum || ((v, fb = 0) => (Number.isFinite(Number(v)) ? Number(v) : fb));
    const sPct = TH26.safePct || ((v, fb = 0) => TH26.clamp(sNum(v, fb), 0, 100));
    w.version = sanitizeStr(w.version || TH26.VERSION, 24);
    w.seed = sNum(w.seed, 20260101, 0, 4294967295);
    w.tick = Math.max(0, Math.floor(sNum(w.tick, 0, 0, 1e7)));
    const rawRng = (typeof w.rngState === 'number' || (typeof w.rngState === 'string' && w.rngState.trim() !== '')) ? Number(w.rngState) : NaN;
    w.rngState = Number.isFinite(rawRng) ? (rawRng >>> 0) : 20260101;
    w.lastHeadlineTick = sNum(w.lastHeadlineTick, -1, -1, 1e7);
    w.chronicleSeq = Math.max(1, Math.floor(sNum(w.chronicleSeq, w.chronicle.length + 1, 1, 1e9)));
    if (typeof w.lastHeadlineTitle === 'string') w.lastHeadlineTitle = sanitizeStr(w.lastHeadlineTitle, 240);

    // Parties & constituencies
    for (let i = 0; i < w.parties.length; i++) {
      const p = w.parties[i];
      p.constituencySeats = Math.max(0, Math.round(sNum(p.constituencySeats, 0, 0, 500)));
      p.partyListSeats = Math.max(0, Math.round(sNum(p.partyListSeats, 0, 0, 500)));
      p.totalSeats = Math.max(0, Math.round(sNum(p.totalSeats, p.constituencySeats + p.partyListSeats, 0, 500)));
      if (Array.isArray(p.factions)) {
        p.factions = cleanObjArr(p.factions);
        p.factions.forEach((fc) => {
          if (fc.id != null) fc.id = TH26.safeId(fc.id);
          if (fc.name != null) fc.name = sanitizeStr(fc.name, 80);
          if (fc.leaderName != null) fc.leaderName = sanitizeStr(fc.leaderName, 80);
          if (typeof fc.leaderId === 'string' && fc.leaderId) fc.leaderId = TH26.safeId(fc.leaderId);
          if (fc.seatCount != null) fc.seatCount = Math.max(0, Math.round(sNum(fc.seatCount, 0, 0, 500)));
          if (fc.actualMinisters != null) fc.actualMinisters = Math.max(0, Math.round(sNum(fc.actualMinisters, 0, 0, 25)));
          if (fc.quotaMinisters != null) fc.quotaMinisters = Math.max(0, Math.round(sNum(fc.quotaMinisters, 0, 0, 25)));
          if (fc.grievanceCount != null) fc.grievanceCount = Math.max(0, Math.round(sNum(fc.grievanceCount, 0, 0, 1000)));
          if (fc.lastDemandTick != null) fc.lastDemandTick = Math.round(sNum(fc.lastDemandTick, -999, -10000, 1e7));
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
      if (pr.porkBudgetB != null) pr.porkBudgetB = sNum(pr.porkBudgetB, 0, 0, 500);
      if (pr.paoPartyId) pr.paoPartyId = TH26.safeId(pr.paoPartyId);
      if (pr.region != null && (!TH26.REGIONS || !Object.prototype.hasOwnProperty.call(TH26.REGIONS, pr.region))) pr.region = 'CENTRAL';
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
          n.mind.memories = cleanObjArr(n.mind.memories);
          n.mind.memories.forEach((m) => {
            if (m.type != null) m.type = sanitizeStr(m.type, 40);
            if (m.summaryTh != null) m.summaryTh = sanitizeStr(m.summaryTh, 240);
            if (m.summary != null) m.summary = sanitizeStr(m.summary, 240);
            if (m.dateTh != null) m.dateTh = sanitizeStr(m.dateTh, 40);
            if (typeof m.targetId === 'string' && m.targetId) m.targetId = TH26.safeId(m.targetId);
            if (typeof m.actorId === 'string' && m.actorId) m.actorId = TH26.safeId(m.actorId);
            if (m.weight != null) m.weight = sPct(m.weight, 50);
            if (m.intensity != null) m.intensity = sPct(m.intensity, 50);
          });
        }
        if (Array.isArray(n.mind.log)) {
          n.mind.log = cleanObjArr(n.mind.log);
          n.mind.log.forEach((lg) => {
            lg.dateTh = sanitizeStr(lg.dateTh, 40);
            lg.domain = sanitizeStr(lg.domain, 60);
            if (lg.chosen != null) lg.chosen = sanitizeStr(lg.chosen, 160);
            lg.reasonTh = sanitizeStr(lg.reasonTh, 300);
          });
        }
      }
    }

    // Constitution (NEW-07 + R1-16 + R4-09)
    if (w.constitution && typeof w.constitution === 'object') {
      const cn = w.constitution;
      if (cn.charterName != null) cn.charterName = sanitizeStr(cn.charterName, 140);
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
      if (cn.amendmentRules && typeof cn.amendmentRules === 'object') {
        const ar = cn.amendmentRules;
        if (ar.senateFloorPct != null) ar.senateFloorPct = sNum(ar.senateFloorPct, 33.4, 0, 100);
        if (ar.oppFloorPct != null) ar.oppFloorPct = sNum(ar.oppFloorPct, 20, 0, 100);
      }
      if (cn.activeAmendment && typeof cn.activeAmendment === 'object') {
        const aa = cn.activeAmendment;
        if (aa.patternId != null) aa.patternId = TH26.safeId(aa.patternId);
        if (aa.title != null) aa.title = sanitizeStr(aa.title, 180);
        if (aa.shortTitle != null) aa.shortTitle = sanitizeStr(aa.shortTitle, 100);
        if (aa.stage != null) aa.stage = sanitizeStr(aa.stage, 40);
        if (typeof aa.proposerId === 'string' && aa.proposerId) aa.proposerId = TH26.safeId(aa.proposerId);
        if (typeof aa.proposerPartyId === 'string' && aa.proposerPartyId) aa.proposerPartyId = TH26.safeId(aa.proposerPartyId);
        if (aa.proposerLabel != null) aa.proposerLabel = sanitizeStr(aa.proposerLabel, 120);
        if (typeof aa.ccReviewStatus === 'string') aa.ccReviewStatus = sanitizeStr(aa.ccReviewStatus, 40);
        if (typeof aa.ccReviewReasonTh === 'string') aa.ccReviewReasonTh = sanitizeStr(aa.ccReviewReasonTh, 300);
      }
      if (cn.lastReferendum && typeof cn.lastReferendum === 'object') {
        const rf = cn.lastReferendum;
        if (rf.dateTh != null) rf.dateTh = sanitizeStr(rf.dateTh, 40);
        if (rf.title != null) rf.title = sanitizeStr(rf.title, 180);
        if (rf.shortTitle != null) rf.shortTitle = sanitizeStr(rf.shortTitle, 100);
        if (rf.nationalYesPct != null) rf.nationalYesPct = sPct(rf.nationalYesPct, 50);
        if (rf.turnoutPct != null) rf.turnoutPct = sPct(rf.turnoutPct, 65);
        if (rf.yesProvinces != null) rf.yesProvinces = Math.max(0, Math.round(sNum(rf.yesProvinces, 0, 0, 77)));
        if (rf.noProvinces != null) rf.noProvinces = Math.max(0, Math.round(sNum(rf.noProvinces, 0, 0, 77)));
      }
      if (Array.isArray(cn.amendmentHistory)) {
        cn.amendmentHistory = cleanObjArr(cn.amendmentHistory);
        cn.amendmentHistory.forEach((ah) => {
          if (ah.dateTh != null) ah.dateTh = sanitizeStr(ah.dateTh, 40);
          if (ah.patternId != null) ah.patternId = TH26.safeId(ah.patternId);
          if (ah.title != null) ah.title = sanitizeStr(ah.title, 180);
          if (ah.summary != null) ah.summary = sanitizeStr(ah.summary, 240);
          if (ah.proposerLabel != null) ah.proposerLabel = sanitizeStr(ah.proposerLabel, 120);
        });
      }
      if (Array.isArray(cn.amendmentAttempts)) {
        cn.amendmentAttempts = cleanObjArr(cn.amendmentAttempts);
        cn.amendmentAttempts.forEach((at) => {
          if (at.dateTh != null) at.dateTh = sanitizeStr(at.dateTh, 40);
          if (at.patternId != null) at.patternId = TH26.safeId(at.patternId);
          if (at.title != null) at.title = sanitizeStr(at.title, 160);
          if (typeof at.stageFailed === 'string') at.stageFailed = sanitizeStr(at.stageFailed, 100);
          if (at.proposerLabel != null) at.proposerLabel = sanitizeStr(at.proposerLabel, 120);
        });
      }
      if (Array.isArray(cn.referendumHistory)) {
        cn.referendumHistory = cleanObjArr(cn.referendumHistory);
        cn.referendumHistory.forEach((rh) => {
          if (rh.dateTh != null) rh.dateTh = sanitizeStr(rh.dateTh, 40);
          if (rh.title != null) rh.title = sanitizeStr(rh.title, 180);
          if (rh.shortTitle != null) rh.shortTitle = sanitizeStr(rh.shortTitle, 100);
          if (rh.nationalYesPct != null) rh.nationalYesPct = sPct(rh.nationalYesPct, 50);
          if (rh.turnoutPct != null) rh.turnoutPct = sPct(rh.turnoutPct, 65);
        });
      }
    }
    if (w.megaprojects && typeof w.megaprojects === 'object') {
      const mp = w.megaprojects;
      if (mp.structuralGdpBoost != null) mp.structuralGdpBoost = sNum(mp.structuralGdpBoost, 0, 0, 2);
      if (mp.floodMitigationPct != null) mp.floodMitigationPct = sPct(mp.floodMitigationPct, 0);
      if (mp.droughtMitigationPct != null) mp.droughtMitigationPct = sPct(mp.droughtMitigationPct, 0);
      if (Array.isArray(mp.active)) {
        mp.active = cleanObjArr(mp.active);
        mp.active.forEach((pr) => {
          if (pr.id != null) pr.id = TH26.safeId(pr.id);
          if (pr.name != null) pr.name = sanitizeStr(pr.name, 140);
          if (pr.shortName != null) pr.shortName = sanitizeStr(pr.shortName, 80);
          if (pr.color != null) pr.color = TH26.safeColor(pr.color, '#38bdf8');
          if (pr.phase != null) pr.phase = sanitizeStr(pr.phase, 40);
          if (pr.phaseLabelTh != null) pr.phaseLabelTh = sanitizeStr(pr.phaseLabelTh, 120);
          if (pr.contractorName != null) pr.contractorName = sanitizeStr(pr.contractorName, 100);
          if (pr.contractorTicker != null) pr.contractorTicker = sanitizeStr(pr.contractorTicker, 24);
          if (pr.progressPct != null) pr.progressPct = sPct(pr.progressPct, 0);
          if (pr.budgetB != null) pr.budgetB = sNum(pr.budgetB, 100, 1, 5000);
          if (pr.spentB != null) pr.spentB = sNum(pr.spentB, 0, 0, 5000);
          if (pr.delayMonths != null) pr.delayMonths = Math.max(0, Math.round(sNum(pr.delayMonths, 0, 0, 240)));
          if (pr.monthsElapsed != null) pr.monthsElapsed = Math.max(0, Math.round(sNum(pr.monthsElapsed, 0, 0, 600)));
          if (pr.durationMonths != null) pr.durationMonths = Math.max(1, Math.round(sNum(pr.durationMonths, 36, 1, 600)));
          if (pr.overrunPct != null) pr.overrunPct = sNum(pr.overrunPct, 0, 0, 200);
          if (Array.isArray(pr.routeProvs)) pr.routeProvs = pr.routeProvs.map((pid) => TH26.safeId(pid));
        });
      }
      if (Array.isArray(mp.completed)) {
        mp.completed = cleanObjArr(mp.completed);
        mp.completed.forEach((cp) => {
          if (cp.id != null) cp.id = TH26.safeId(cp.id);
          if (cp.name != null) cp.name = sanitizeStr(cp.name, 140);
          if (cp.shortName != null) cp.shortName = sanitizeStr(cp.shortName, 80);
          if (cp.completedDateTh != null) cp.completedDateTh = sanitizeStr(cp.completedDateTh, 40);
          if (cp.contractorName != null) cp.contractorName = sanitizeStr(cp.contractorName, 100);
          if (cp.spentB != null) cp.spentB = sNum(cp.spentB, 0, 0, 5000);
        });
      }
      if (Array.isArray(mp.cancelled)) {
        mp.cancelled = cleanObjArr(mp.cancelled);
        mp.cancelled.forEach((cx) => {
          if (cx.id != null) cx.id = TH26.safeId(cx.id);
          if (cx.name != null) cx.name = sanitizeStr(cx.name, 140);
          if (cx.reasonTh != null) cx.reasonTh = sanitizeStr(cx.reasonTh, 200);
        });
      }
    }
    if (TH26.Megaprojects) TH26.Megaprojects.ensureState(w);
    if (w.sovereign && typeof w.sovereign === 'object') {
      w.sovereign.bondYield10YPct = sNum(w.sovereign.bondYield10YPct, 2.55, 0.5, 15);
      w.sovereign.creditRating = sanitizeStr(w.sovereign.creditRating, 8);
      w.sovereign.outlook = sanitizeStr(w.sovereign.outlook, 12);
      w.sovereign.bidToCover = sNum(w.sovereign.bidToCover, 2.15, 0.5, 5);
      w.sovereign.foreignHoldingPct = sNum(w.sovereign.foreignHoldingPct, 16.5, 0, 50);
      w.sovereign.lastRatingTick = Math.floor(sNum(w.sovereign.lastRatingTick, 0, 0, w.tick));
      if (Array.isArray(w.sovereign.history)) {
        w.sovereign.history = cleanObjArr(w.sovereign.history);
        w.sovereign.history.forEach((sh) => {
          if (sh.dateTh != null) sh.dateTh = sanitizeStr(sh.dateTh, 40);
          if (sh.rating != null) sh.rating = sanitizeStr(sh.rating, 8);
          if (sh.change != null) sh.change = sanitizeStr(sh.change, 24);
          if (sh.yieldPct != null) sh.yieldPct = sNum(sh.yieldPct, 2.5, 0, 30);
          if (sh.debtPct != null) sh.debtPct = sNum(sh.debtPct, 64, 0, 300);
        });
      }
      if (Array.isArray(w.sovereign.yieldHistory)) {
        w.sovereign.yieldHistory = cleanObjArr(w.sovereign.yieldHistory);
        w.sovereign.yieldHistory.forEach((yh) => {
          yh.tick = sNum(yh.tick, 0, 0, 1e7);
          yh.val = sNum(yh.val, 2.5, 0, 30);
        });
      }
    }
    if (w.policyRegimes && typeof w.policyRegimes === 'object') {
      if (w.policyRegimes.lastShiftTick != null) w.policyRegimes.lastShiftTick = Math.floor(sNum(w.policyRegimes.lastShiftTick, -999, -10000, w.tick));
      if (w.policyRegimes.lastShiftByKey && typeof w.policyRegimes.lastShiftByKey === 'object' && !Array.isArray(w.policyRegimes.lastShiftByKey)) {
        const cleanShiftMap = {};
        Object.keys(w.policyRegimes.lastShiftByKey).forEach((k) => {
          const sk = TH26.safeId(k);
          const entry = w.policyRegimes.lastShiftByKey[k];
          if (sk && entry && typeof entry === 'object') {
            cleanShiftMap[sk] = {
              pmId: (typeof entry.pmId === 'string' && entry.pmId) ? TH26.safeId(entry.pmId) : null,
              tick: Math.floor(sNum(entry.tick, -999, -10000, w.tick))
            };
          }
        });
        w.policyRegimes.lastShiftByKey = cleanShiftMap;
      }
    }
    if (TH26.Sovereign) TH26.Sovereign.ensureState(w);
    if (w.defense && typeof w.defense === 'object') {
      w.defense.readiness = sPct(w.defense.readiness, 62);
      if (w.defense.budgetSharePct != null) w.defense.budgetSharePct = sNum(w.defense.budgetSharePct, 1.25, 0.2, 10);
      if (w.defense.nonAlignedVendors && typeof w.defense.nonAlignedVendors === 'object' && w.defense.nonAlignedVendors.RUS != null) {
        w.defense.nonAlignedVendors.RUS = sPct(w.defense.nonAlignedVendors.RUS, 62);
      }
      w.defense.emergencyDecreeDaysLeft = Math.max(0, Math.round(sNum(w.defense.emergencyDecreeDaysLeft, 0, 0, 60)));
      if (Array.isArray(w.defense.arsenal)) {
        w.defense.arsenal = w.defense.arsenal.filter((x) => typeof x === 'string').map((id) => TH26.safeId(id));
      }
      if (w.defense.armCounts && typeof w.defense.armCounts === 'object' && !Array.isArray(w.defense.armCounts)) {
        const cleanCounts = {};
        Object.keys(w.defense.armCounts).forEach((k) => {
          const sk = TH26.safeId(k);
          if (sk) cleanCounts[sk] = Math.max(0, Math.round(sNum(w.defense.armCounts[k], 0, 0, 20)));
        });
        w.defense.armCounts = cleanCounts;
      }
      if (w.defense.armLastTick && typeof w.defense.armLastTick === 'object' && !Array.isArray(w.defense.armLastTick)) {
        const cleanTicks = {};
        Object.keys(w.defense.armLastTick).forEach((k) => {
          const sk = TH26.safeId(k);
          if (sk) cleanTicks[sk] = Math.round(sNum(w.defense.armLastTick[k], -999, -10000, w.tick));
        });
        w.defense.armLastTick = cleanTicks;
      }
      if (w.defense.lastEmergencyDecreeTick != null) w.defense.lastEmergencyDecreeTick = Math.round(sNum(w.defense.lastEmergencyDecreeTick, -999, -10000, w.tick));
      if (w.defense.lastProcureTick != null) w.defense.lastProcureTick = Math.round(sNum(w.defense.lastProcureTick, -999, -10000, w.tick));
      if (w.defense.lastSkirmishTick != null) w.defense.lastSkirmishTick = Math.round(sNum(w.defense.lastSkirmishTick, -999, -10000, w.tick));
      if (Array.isArray(w.defense.frontiers)) {
        w.defense.frontiers.forEach((fr) => {
          if (!fr || typeof fr !== 'object') return;
          if (fr.id != null) fr.id = TH26.safeId(fr.id);
          if (fr.name != null) fr.name = sanitizeStr(fr.name, 100);
          if (fr.tension != null) fr.tension = sPct(fr.tension, 40);
          if (Array.isArray(fr.provIds)) fr.provIds = fr.provIds.map((pid) => TH26.safeId(pid));
        });
      }
      if (Array.isArray(w.defense.procurementLog)) {
        w.defense.procurementLog = cleanObjArr(w.defense.procurementLog);
        w.defense.procurementLog.forEach((pl) => {
          if (pl.dateTh != null) pl.dateTh = sanitizeStr(pl.dateTh, 40);
          if (pl.armId != null) pl.armId = TH26.safeId(pl.armId);
          if (pl.name != null) pl.name = sanitizeStr(pl.name, 120);
          if (pl.branch != null) pl.branch = sanitizeStr(pl.branch, 24);
          if (pl.vendorBloc != null) pl.vendorBloc = sanitizeStr(pl.vendorBloc, 24);
          if (pl.buyerName != null) pl.buyerName = sanitizeStr(pl.buyerName, 80);
          if (pl.costB != null) pl.costB = sNum(pl.costB, 0, 0, 5000);
        });
      }
    }
    if (TH26.Defense) TH26.Defense.ensureState(w);
    if (w.spaceCyber && typeof w.spaceCyber === 'object') {
      if (w.spaceCyber.satellitesActive != null) w.spaceCyber.satellitesActive = Math.max(0, Math.round(sNum(w.spaceCyber.satellitesActive, 1, 0, 10)));
      w.spaceCyber.cyberShield = sPct(w.spaceCyber.cyberShield, 58);
      w.spaceCyber.spaceportProgressPct = sPct(w.spaceCyber.spaceportProgressPct, 0);
      w.spaceCyber.spaceportStatus = sanitizeStr(w.spaceCyber.spaceportStatus, 24);
      if (w.spaceCyber.spaceportProvId != null) w.spaceCyber.spaceportProvId = TH26.safeId(w.spaceCyber.spaceportProvId) || 'CPN';
      if (w.spaceCyber.spaceRevenueB != null) w.spaceCyber.spaceRevenueB = sNum(w.spaceCyber.spaceRevenueB, 0, 0, 500);
      if (w.spaceCyber.spaceportSpentB != null) w.spaceCyber.spaceportSpentB = sNum(w.spaceCyber.spaceportSpentB, 0, 0, 1000);
      if (w.spaceCyber.infoWarfareMult != null) w.spaceCyber.infoWarfareMult = sNum(w.spaceCyber.infoWarfareMult, 1.04, 0.95, 1.38);
      if (w.spaceCyber.lastCyberTick != null) w.spaceCyber.lastCyberTick = Math.round(sNum(w.spaceCyber.lastCyberTick, -999, -10000, 1e7));
      if (typeof w.spaceCyber.spaceportInitiatorPmId === 'string' && w.spaceCyber.spaceportInitiatorPmId) w.spaceCyber.spaceportInitiatorPmId = TH26.safeId(w.spaceCyber.spaceportInitiatorPmId);
      if (typeof w.spaceCyber.spaceportOpenedPmId === 'string' && w.spaceCyber.spaceportOpenedPmId) w.spaceCyber.spaceportOpenedPmId = TH26.safeId(w.spaceCyber.spaceportOpenedPmId);
      if (w.spaceCyber.spaceportInitiatedTick != null) w.spaceCyber.spaceportInitiatedTick = Math.round(sNum(w.spaceCyber.spaceportInitiatedTick, -1, -1, 1e7));
      if (w.spaceCyber.spaceportOpenedTick != null) w.spaceCyber.spaceportOpenedTick = Math.round(sNum(w.spaceCyber.spaceportOpenedTick, -1, -1, 1e7));
      if (Array.isArray(w.spaceCyber.cyberLog)) {
        w.spaceCyber.cyberLog = cleanObjArr(w.spaceCyber.cyberLog);
        w.spaceCyber.cyberLog.forEach((cl) => {
          if (cl.dateTh != null) cl.dateTh = sanitizeStr(cl.dateTh, 40);
          if (cl.title != null) cl.title = sanitizeStr(cl.title, 160);
          if (cl.outcome != null) cl.outcome = sanitizeStr(cl.outcome, 120);
        });
      }
    }
    if (Array.isArray(w.pmHallOfFame)) {
      w.pmHallOfFame = cleanObjArr(w.pmHallOfFame);
      w.pmHallOfFame.forEach((ph) => {
        if (typeof ph.npcId === 'string' && ph.npcId) ph.npcId = TH26.safeId(ph.npcId);
        if (ph.name != null) ph.name = sanitizeStr(ph.name, 80);
        if (ph.partyName != null) ph.partyName = sanitizeStr(ph.partyName, 80);
        if (ph.endDateTh != null) ph.endDateTh = sanitizeStr(ph.endDateTh, 40);
        if (ph.epithetTh != null) ph.epithetTh = sanitizeStr(ph.epithetTh, 120);
        if (ph.daysServed != null) ph.daysServed = Math.max(0, Math.round(sNum(ph.daysServed, 0, 0, 1e6)));
      });
    }
    if (TH26.SpaceCyber) TH26.SpaceCyber.ensureState(w);

    // Parliament
    w.parliament.govSeats = Math.max(0, Math.round(sNum(w.parliament.govSeats, 0, 0, 500)));
    w.parliament.oppSeats = Math.max(0, Math.round(sNum(w.parliament.oppSeats, 0, 0, 500)));
    if (w.parliament.senateBlockedBills != null) w.parliament.senateBlockedBills = Math.max(0, Math.round(sNum(w.parliament.senateBlockedBills, 0, 0, 10000)));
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
    if (w.parliament.pmStintStartTick != null) w.parliament.pmStintStartTick = Math.max(0, Math.round(sNum(w.parliament.pmStintStartTick, 0, 0, 1e7)));
    if (w.parliament.pmStintDays != null) w.parliament.pmStintDays = Math.max(0, Math.round(sNum(w.parliament.pmStintDays, 0, 0, 1e6)));
    if (w.parliament.pmStintNoConfidence != null) w.parliament.pmStintNoConfidence = Boolean(w.parliament.pmStintNoConfidence);
    if (w.parliament.pmStintMpStart != null) w.parliament.pmStintMpStart = Math.max(0, Math.round(sNum(w.parliament.pmStintMpStart, 0, 0, 100)));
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
      w.parliament.cabinet = cleanObjArr(w.parliament.cabinet);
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
      w.parliament.recentBills = cleanObjArr(w.parliament.recentBills);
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
      w.parliament.debateHistory = cleanObjArr(w.parliament.debateHistory);
      w.parliament.debateHistory.forEach((d) => {
        d.dateTh = sanitizeStr(d.dateTh, 40);
        d.type = sanitizeStr(d.type, 60);
        d.targetName = sanitizeStr(d.targetName, 80);
        d.noConfVotes = Math.round(sNum(d.noConfVotes, 0, 0, 500));
        d.confVotes = Math.round(sNum(d.confVotes, 0, 0, 500));
      });
    }
    if (Array.isArray(w.parliament.floorCrossings)) {
      w.parliament.floorCrossings = cleanObjArr(w.parliament.floorCrossings);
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
    if (w.parliament.coalitionMou && typeof w.parliament.coalitionMou === 'object') {
      const mou = w.parliament.coalitionMou;
      if (mou.dateTh != null) mou.dateTh = sanitizeStr(mou.dateTh, 40);
      if (mou.leadPartyId != null) mou.leadPartyId = TH26.safeId(mou.leadPartyId);
      if (mou.leadPartyName != null) mou.leadPartyName = sanitizeStr(mou.leadPartyName, 80);
      if (mou.ideologyGap != null) mou.ideologyGap = sNum(mou.ideologyGap, 0, 0, 1000);
      if (mou.cohesion != null) mou.cohesion = sPct(mou.cohesion, 60);
    }
    if (typeof w.parliament.lastPorkSummary === 'string') {
      w.parliament.lastPorkSummary = sanitizeStr(w.parliament.lastPorkSummary, 240);
    }
    if (Array.isArray(w.parliament.activePledges)) {
      w.parliament.activePledges = cleanObjArr(w.parliament.activePledges);
      w.parliament.activePledges.forEach((pl) => {
        if (pl.id != null) pl.id = TH26.safeId(pl.id);
        if (pl.partyId != null) pl.partyId = TH26.safeId(pl.partyId);
        if (pl.partyName != null) pl.partyName = sanitizeStr(pl.partyName, 80);
        if (pl.billId != null) pl.billId = TH26.safeId(pl.billId);
        if (pl.title != null) pl.title = sanitizeStr(pl.title, 180);
        if (pl.status != null) pl.status = sanitizeStr(pl.status, 32);
        if (pl.basePenalty != null) pl.basePenalty = sNum(pl.basePenalty, 3, 0, 30);
      });
    }
    if (Array.isArray(w.parliament.pledgeHistory)) {
      w.parliament.pledgeHistory = cleanObjArr(w.parliament.pledgeHistory);
      w.parliament.pledgeHistory.forEach((pl) => {
        if (pl.partyName != null) pl.partyName = sanitizeStr(pl.partyName, 80);
        if (pl.title != null) pl.title = sanitizeStr(pl.title, 180);
        if (pl.status != null) pl.status = sanitizeStr(pl.status, 32);
        if (typeof pl.resolvedDateTh === 'string') pl.resolvedDateTh = sanitizeStr(pl.resolvedDateTh, 40);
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
        w.election.history = cleanObjArr(w.election.history);
        w.election.history.forEach((h) => {
          h.electionNo = Math.round(sNum(h.electionNo, 1, 1, 999));
          h.dateTh = sanitizeStr(h.dateTh, 40);
          h.winnerName = sanitizeStr(h.winnerName, 80);
          h.winnerSeats = Math.round(sNum(h.winnerSeats, 0, 0, 500));
          h.coalitionStr = sanitizeStr(h.coalitionStr, 600);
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
    if (w.economy.pendingDebtDelta != null) w.economy.pendingDebtDelta = TH26.round4(sNum(w.economy.pendingDebtDelta, 0, -50, 50));
    w.economy.householdDebtPct = sNum(w.economy.householdDebtPct, 89, 0, 300);
    if (w.economy.avgDebtCouponPct != null) w.economy.avgDebtCouponPct = TH26.round4(sNum(w.economy.avgDebtCouponPct, 2.65, 1.2, 8.5));
    if (w.economy.development && typeof w.economy.development === 'object') {
      Object.keys(w.economy.development).forEach((k) => { w.economy.development[k] = sPct(w.economy.development[k], 50); });
    }
    if (Array.isArray(w.economy.corporations)) {
      w.economy.corporations = cleanObjArr(w.economy.corporations);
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
        w.economy[hk] = cleanObjArr(w.economy[hk]);
        w.economy[hk].forEach((pt) => { pt.tick = sNum(pt.tick, 0, 0, 1e7); pt.val = sNum(pt.val, 0, -1e6, 1e6); });
      }
    });

    // Society, Corruption, External, Climate
    if (w.society) {
      w.society.overallApproval = sPct(w.society.overallApproval, 50);
      w.society.unrest = sPct(w.society.unrest, 18);
      if (w.society.lastTycoonWarnTick != null) w.society.lastTycoonWarnTick = Math.round(sNum(w.society.lastTycoonWarnTick, -999, -10000, 1e7));
      if (Array.isArray(w.society.groups)) {
        w.society.groups = cleanObjArr(w.society.groups);
        w.society.groups.forEach((g) => {
          g.name = sanitizeStr(g.name, 60);
          g.sharePct = sPct(g.sharePct, 10);
          g.approval = sPct(g.approval, 50);
        });
      }
      if (Array.isArray(w.society.activeProtests)) {
        w.society.activeProtests = cleanObjArr(w.society.activeProtests);
        w.society.activeProtests.forEach((p) => {
          p.groupName = sanitizeStr(p.groupName, 60);
          p.provinceName = sanitizeStr(p.provinceName, 60);
          p.intensity = sPct(p.intensity, 30);
          p.daysActive = Math.max(0, Math.round(sNum(p.daysActive, 1, 0, 10000)));
        });
      }
      if (!w.society.media || typeof w.society.media !== 'object') {
        w.society.media = { mainstreamBias: 0, investigativeStrength: 65, socialViralTemp: 48, fakeNewsHeat: 25, mediaTrust: 62 };
      }
      w.society.media.mainstreamBias = sNum(w.society.media.mainstreamBias, 0, -100, 100);
      w.society.media.investigativeStrength = sPct(w.society.media.investigativeStrength, 60);
      w.society.media.socialViralTemp = sPct(w.society.media.socialViralTemp, 45);
      w.society.media.fakeNewsHeat = sPct(w.society.media.fakeNewsHeat, 25);
      w.society.media.mediaTrust = sPct(w.society.media.mediaTrust, 62);
      const sm = w.society.media;
      const hadFullMedia = Array.isArray(sm.trends) && Array.isArray(sm.socialFeed) && Array.isArray(sm.newsroom);
      if (Array.isArray(sm.trends)) {
        sm.trends = cleanObjArr(sm.trends);
        sm.trends.forEach((tr) => {
          tr.tag = sanitizeStr(tr.tag, 60);
          tr.category = sanitizeStr(tr.category, 32);
          tr.sentiment = sanitizeStr(tr.sentiment, 16);
          tr.heatScore = Math.round(sPct(tr.heatScore, 50));
          tr.postCountK = sNum(tr.postCountK, 1, 0, 1e6);
          tr.sourceTh = sanitizeStr(tr.sourceTh, 240);
          tr.impactTh = sanitizeStr(tr.impactTh, 240);
        });
      }
      if (Array.isArray(sm.socialFeed)) {
        sm.socialFeed = cleanObjArr(sm.socialFeed);
        sm.socialFeed.forEach((p) => {
          p.id = TH26.safeId(p.id);
          p.tick = Math.max(0, Math.round(sNum(p.tick, 0, 0, 1e7)));
          p.dateTh = sanitizeStr(p.dateTh, 40);
          p.pageId = TH26.safeId(p.pageId);
          p.pageName = sanitizeStr(p.pageName, 80);
          p.handle = sanitizeStr(p.handle, 50);
          p.avatar = sanitizeStr(p.avatar, 16);
          p.badge = sanitizeStr(p.badge, 60);
          p.verified = Boolean(p.verified);
          p.category = sanitizeStr(p.category, 32);
          p.tone = sanitizeStr(p.tone, 16);
          p.headline = sanitizeStr(p.headline, 240);
          p.body = sanitizeStr(p.body, 500);
          p.sourceTh = sanitizeStr(p.sourceTh, 240);
          p.impactTh = sanitizeStr(p.impactTh, 240);
          p.likesK = sNum(p.likesK, 1, 0, 1e6);
          p.repostsK = sNum(p.repostsK, 0.5, 0, 1e6);
          p.commentsK = sNum(p.commentsK, 0.3, 0, 1e6);
          if (Array.isArray(p.hashtags)) p.hashtags = p.hashtags.map((h) => sanitizeStr(h, 50));
          if (Array.isArray(p.netizenVoices)) p.netizenVoices = p.netizenVoices.map((v) => sanitizeStr(v, 220));
          if (p.npcId) p.npcId = TH26.safeId(p.npcId);
          if (p.provId) p.provId = TH26.safeId(p.provId);
        });
      }
      if (Array.isArray(sm.newsroom)) {
        sm.newsroom = cleanObjArr(sm.newsroom);
        sm.newsroom.forEach((a) => {
          a.id = TH26.safeId(a.id);
          a.tick = Math.max(0, Math.round(sNum(a.tick, 0, 0, 1e7)));
          a.dateTh = sanitizeStr(a.dateTh, 40);
          a.outletId = TH26.safeId(a.outletId);
          a.outletName = sanitizeStr(a.outletName, 80);
          a.category = sanitizeStr(a.category, 32);
          a.categoryTh = sanitizeStr(a.categoryTh, 60);
          a.isBreaking = Boolean(a.isBreaking);
          a.headline = sanitizeStr(a.headline, 240);
          a.lead = sanitizeStr(a.lead, 500);
          a.sourceMetricTh = sanitizeStr(a.sourceMetricTh, 260);
          a.impactTh = sanitizeStr(a.impactTh, 240);
          a.credibilityPct = Math.round(sPct(a.credibilityPct, 65));
          a.factStatus = sanitizeStr(a.factStatus, 24);
          if (a.npcId) a.npcId = TH26.safeId(a.npcId);
          if (a.provId) a.provId = TH26.safeId(a.provId);
        });
      }
      if (Array.isArray(sm.sportsLog)) {
        sm.sportsLog = cleanObjArr(sm.sportsLog);
        sm.sportsLog.forEach((sp) => {
          sp.tick = Math.max(0, Math.round(sNum(sp.tick, 0, 0, 1e7)));
          sp.dateTh = sanitizeStr(sp.dateTh, 40);
          sp.sportId = TH26.safeId(sp.sportId);
          sp.title = sanitizeStr(sp.title, 120);
          sp.result = sanitizeStr(sp.result, 16);
          sp.scoreTh = sanitizeStr(sp.scoreTh, 80);
          sp.winProbPct = Math.round(sPct(sp.winProbPct, 50));
          sp.sourceFormulaTh = sanitizeStr(sp.sourceFormulaTh, 260);
          sp.impactTh = sanitizeStr(sp.impactTh, 240);
        });
      }
      if (sm.lastSportsTick != null) sm.lastSportsTick = Math.round(sNum(sm.lastSportsTick, -35, -1000, 1e7));
      if (sm.lastMediaChronicleId != null) sm.lastMediaChronicleId = TH26.safeId(sm.lastMediaChronicleId);
      if (sm.mediaSeq != null) sm.mediaSeq = Math.max(1, Math.round(sNum(sm.mediaSeq, 1, 1, 1e9)));
      if (!hadFullMedia && TH26.MediaEngine) {
        TH26.MediaEngine.ensureMediaStreams(w);
      }
    }
    if (w.corruption) {
      w.corruption.transparencyIndex = sPct(w.corruption.transparencyIndex, 40);
      if (!Array.isArray(w.corruption.auditTrails)) w.corruption.auditTrails = [];
      else w.corruption.auditTrails = cleanObjArr(w.corruption.auditTrails);
      if (Array.isArray(w.corruption.watchdogs)) {
        w.corruption.watchdogs = cleanObjArr(w.corruption.watchdogs);
        w.corruption.watchdogs.forEach((wd) => {
          wd.name = sanitizeStr(wd.name, 100);
          wd.focus = sanitizeStr(wd.focus, 160);
          wd.chiefId = TH26.safeId(wd.chiefId);
          wd.chiefName = sanitizeStr(wd.chiefName, 80);
          if (wd.trust != null) wd.trust = TH26.round1(sPct(wd.trust, 58));
        });
      }
      if (Array.isArray(w.corruption.activeCases)) {
        w.corruption.activeCases = cleanObjArr(w.corruption.activeCases);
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
        w.corruption.archiveCases = cleanObjArr(w.corruption.archiveCases);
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
      if (w.external.globalRateSpread != null) w.external.globalRateSpread = sNum(w.external.globalRateSpread, 0, -1, 2);
      if (Array.isArray(w.external.blocs)) {
        w.external.blocs = cleanObjArr(w.external.blocs);
        w.external.blocs.forEach((b) => {
          b.name = sanitizeStr(b.name, 80);
          b.statusTh = sanitizeStr(b.statusTh, 80);
          b.relation = sPct(b.relation, 50);
        });
      }
      if (Array.isArray(w.external.recentEvents)) {
        w.external.recentEvents = cleanObjArr(w.external.recentEvents);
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
      if (w.climate.structuralPm25Reduction != null) w.climate.structuralPm25Reduction = sNum(w.climate.structuralPm25Reduction, 0, 0, 30);
      if (w.climate.cleanAirActPassed != null) w.climate.cleanAirActPassed = Boolean(w.climate.cleanAirActPassed);
    }
    if (w.clusters) {
      w.clusters.eecIndex = sPct(w.clusters.eecIndex, 60);
      w.clusters.ftRateBaht = sNum(w.clusters.ftRateBaht, 4.18, 1, 20);
      w.clusters.structuralFtOffset = sNum(w.clusters.structuralFtOffset, 0, -1.5, 1.5);
      w.clusters.energyFundDebtB = sNum(w.clusters.energyFundDebtB, 100, -500, 2000);
      w.clusters.softPowerIndex = sPct(w.clusters.softPowerIndex, 60);
      w.clusters.agingWorkforceStrain = sPct(w.clusters.agingWorkforceStrain, 25);
      if (w.clusters.pattayaMayorId) w.clusters.pattayaMayorId = TH26.safeId(w.clusters.pattayaMayorId);
      if (w.clusters.pattayaMayorName) w.clusters.pattayaMayorName = sanitizeStr(w.clusters.pattayaMayorName, 80);
      Object.values(w.clusters.crops || {}).forEach((c) => {
        if (!c || typeof c !== 'object') return;
        c.name = sanitizeStr(c.name, 80);
        c.health = sPct(c.health, 60);
        if (c.priceIdx != null) c.priceIdx = sNum(c.priceIdx, 100, 20, 400);
      });
      Object.values(w.clusters.tourismHubs || {}).forEach((h) => {
        if (!h || typeof h !== 'object') return;
        h.name = sanitizeStr(h.name, 80); h.idx = sNum(h.idx, 100, 0, 300);
      });
      if (Array.isArray(w.clusters.soes)) {
        w.clusters.soes = cleanObjArr(w.clusters.soes);
        w.clusters.soes.forEach((sObj) => {
          sObj.name = sanitizeStr(sObj.name, 80); sObj.sector = sanitizeStr(sObj.sector, 60);
          sObj.ceoId = TH26.safeId(sObj.ceoId); sObj.ceoName = sanitizeStr(sObj.ceoName, 80);
          sObj.profitB = sNum(sObj.profitB, 0, -1000, 1000); sObj.efficiency = sPct(sObj.efficiency, 60);
        });
      }
    }
    if (w.security && typeof w.security === 'object') {
      if (w.security.civilMilitaryTrust != null) w.security.civilMilitaryTrust = sPct(w.security.civilMilitaryTrust, 55);
      if (w.security.policeTrust != null) w.security.policeTrust = sPct(w.security.policeTrust, 48);
      if (w.security.greyCapitalIndex != null) w.security.greyCapitalIndex = sPct(w.security.greyCapitalIndex, 45);
      if (w.security.armyChiefId) w.security.armyChiefId = TH26.safeId(w.security.armyChiefId);
      if (w.security.armyChiefName != null) w.security.armyChiefName = sanitizeStr(w.security.armyChiefName, 80);
      if (w.security.policeChiefId) w.security.policeChiefId = TH26.safeId(w.security.policeChiefId);
      if (w.security.policeChiefName != null) w.security.policeChiefName = sanitizeStr(w.security.policeChiefName, 80);
      if (Array.isArray(w.security.armyAreas)) {
        w.security.armyAreas = cleanObjArr(w.security.armyAreas);
        w.security.armyAreas.forEach((a) => {
          a.name = sanitizeStr(a.name, 80); a.hq = sanitizeStr(a.hq, 80);
          a.commanderId = TH26.safeId(a.commanderId); a.commanderName = sanitizeStr(a.commanderName, 80);
          a.securityScore = sPct(a.securityScore, 70); a.borderAlert = sPct(a.borderAlert, 25);
        });
      }
      if (Array.isArray(w.security.recentOps)) {
        w.security.recentOps = cleanObjArr(w.security.recentOps);
        w.security.recentOps.forEach((o) => {
          if (o.dateTh != null) o.dateTh = sanitizeStr(o.dateTh, 40); if (o.type != null) o.type = sanitizeStr(o.type, 40); if (o.summary != null) o.summary = sanitizeStr(o.summary, 240);
        });
      }
    }
    if (w.pillars && typeof w.pillars === 'object') {
      if (w.pillars.bot && typeof w.pillars.bot === 'object') {
        const bt = w.pillars.bot;
        if (bt.govId) bt.govId = TH26.safeId(bt.govId);
        if (bt.govName != null) bt.govName = sanitizeStr(bt.govName, 80);
        if (bt.chairId) bt.chairId = TH26.safeId(bt.chairId);
        if (bt.chairName != null) bt.chairName = sanitizeStr(bt.chairName, 80);
        if (bt.independenceScore != null) bt.independenceScore = sPct(bt.independenceScore, 75);
        bt.mofTension = sPct(bt.mofTension, 35);
        if (bt.lastMpcTick != null) bt.lastMpcTick = Math.max(0, Math.round(sNum(bt.lastMpcTick, 0, 0, 1e7)));
        if (bt.lastMpcMonth != null) {
          const curDt = TH26.tickToDateObj(w.tick);
          const maxM = curDt.year * 12 + curDt.month;
          bt.lastMpcMonth = Math.round(sNum(bt.lastMpcMonth, maxM - 2, 0, maxM));
        }
      }
      if (w.pillars.judiciary && typeof w.pillars.judiciary === 'object') {
        const jd = w.pillars.judiciary;
        ['supremePresId', 'adminPresId', 'agId', 'dsiId'].forEach((k) => { if (jd[k]) jd[k] = TH26.safeId(jd[k]); });
        ['supremePresName', 'adminPresName', 'agName', 'dsiName'].forEach((k) => { if (jd[k] != null) jd[k] = sanitizeStr(jd[k], 80); });
        if (jd.adminCasesPending != null) jd.adminCasesPending = Math.max(0, Math.round(sNum(jd.adminCasesPending, 0, 0, 1000)));
        jd.judicialTrust = sPct(jd.judicialTrust, 60);
        if (Array.isArray(jd.recentRulings)) {
          jd.recentRulings = cleanObjArr(jd.recentRulings);
          jd.recentRulings.forEach((r) => {
            r.dateTh = sanitizeStr(r.dateTh, 40); r.court = sanitizeStr(r.court, 60); r.summary = sanitizeStr(r.summary, 240);
          });
        }
      }
      if (w.pillars.brass && typeof w.pillars.brass === 'object') {
        const br = w.pillars.brass;
        ['cdfId', 'navyId', 'airId', 'nscId'].forEach((k) => { if (br[k]) br[k] = TH26.safeId(br[k]); });
        ['cdfName', 'navyName', 'airName', 'nscName'].forEach((k) => { if (br[k] != null) br[k] = sanitizeStr(br[k], 80); });
      }
      if (Array.isArray(w.pillars.bureaucrats)) {
        w.pillars.bureaucrats = cleanObjArr(w.pillars.bureaucrats);
        w.pillars.bureaucrats.forEach((b) => {
          if (b.key != null) b.key = sanitizeStr(b.key, 40);
          if (b.title != null) b.title = sanitizeStr(b.title, 100);
          if (b.npcId) b.npcId = TH26.safeId(b.npcId);
          if (b.name != null) b.name = sanitizeStr(b.name, 80);
          if (b.appointedBy != null) b.appointedBy = sanitizeStr(b.appointedBy, 120);
        });
      }
      if (w.pillars.speakers && typeof w.pillars.speakers === 'object') {
        const sp = w.pillars.speakers;
        ['houseSpeakerId', 'houseSpeakerPartyId', 'senateSpeakerId', 'oppLeaderId'].forEach((k) => { if (sp[k]) sp[k] = TH26.safeId(sp[k]); });
        ['houseSpeakerName', 'senateSpeakerName', 'oppLeaderName'].forEach((k) => { if (sp[k] != null) sp[k] = sanitizeStr(sp[k], 80); });
        sp.quorumCollapses = Math.max(0, Math.round(sNum(sp.quorumCollapses, 0, 0, 10000)));
      }
      if (Array.isArray(w.pillars.inspectorPool)) {
        w.pillars.inspectorPool = w.pillars.inspectorPool.filter((id) => typeof id === 'string' && id).map((id) => TH26.safeId(id));
      }
    }
    if (w.regulatorsState && typeof w.regulatorsState === 'object') {
      if (Array.isArray(w.regulatorsState.regulators)) {
        w.regulatorsState.regulators = cleanObjArr(w.regulatorsState.regulators);
        w.regulatorsState.regulators.forEach((r) => {
          r.name = sanitizeStr(r.name, 100); r.chiefId = TH26.safeId(r.chiefId);
          r.chiefName = sanitizeStr(r.chiefName, 80); r.appointedBy = sanitizeStr(r.appointedBy, 120);
          r.credibility = sPct(r.credibility, 60);
        });
      }
      if (Array.isArray(w.regulatorsState.lobbies)) {
        w.regulatorsState.lobbies = cleanObjArr(w.regulatorsState.lobbies);
        w.regulatorsState.lobbies.forEach((lb) => {
          lb.name = sanitizeStr(lb.name, 100); lb.chiefId = TH26.safeId(lb.chiefId);
          lb.chiefName = sanitizeStr(lb.chiefName, 80); lb.appointedBy = sanitizeStr(lb.appointedBy, 120);
        });
      }
      if (Array.isArray(w.regulatorsState.recentMergerRulings)) {
        w.regulatorsState.recentMergerRulings = cleanObjArr(w.regulatorsState.recentMergerRulings);
        w.regulatorsState.recentMergerRulings.forEach((m) => {
          m.dateTh = sanitizeStr(m.dateTh, 40); m.agency = sanitizeStr(m.agency, 60); m.summary = sanitizeStr(m.summary, 240);
        });
      }
      if (w.regulatorsState.welfare && typeof w.regulatorsState.welfare === 'object') {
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
      w.editLog = cleanObjArr(w.editLog);
      w.editLog.forEach((l) => { l.dateTh = sanitizeStr(l.dateTh, 40); l.action = sanitizeStr(l.action, 200); });
    }
    if (!w.watchlist || typeof w.watchlist !== 'object') {
      w.watchlist = { npcIds: [], partyIds: [], provinceIds: [], corpIds: [] };
    } else {
      w.watchlist.npcIds = (Array.isArray(w.watchlist.npcIds) ? w.watchlist.npcIds : []).map((id) => TH26.safeId(id));
      w.watchlist.provinceIds = (Array.isArray(w.watchlist.provinceIds) ? w.watchlist.provinceIds : []).map((id) => TH26.safeId(id));
      if (Array.isArray(w.watchlist.partyIds)) w.watchlist.partyIds = w.watchlist.partyIds.map((id) => TH26.safeId(id));
      if (Array.isArray(w.watchlist.corpIds)) w.watchlist.corpIds = w.watchlist.corpIds.map((id) => TH26.safeId(id));
    }

    // Ensure v0.2.0 fields exist if loading older v0.1.0 save
    w.economy.gdpHistory = w.economy.gdpHistory || [{ tick: w.tick || 0, val: w.economy.gdpGrowthPct || 2.5 }];
    w.economy.inflationHistory = w.economy.inflationHistory || [{ tick: w.tick || 0, val: w.economy.inflationPct || 1.8 }];
    w.economy.approvalHistory = w.economy.approvalHistory || [{ tick: w.tick || 0, val: w.society.overallApproval || 54 }];
    w.editLog = Array.isArray(w.editLog) ? w.editLog : [];

    w.bus = new TH26.WorldEventBus();
    registerBusHandlers(w);

    w.npcById = Object.create(null);
    for (let i = 0; i < w.npcs.length; i++) w.npcById[w.npcs[i].id] = w.npcs[i];
    w.provinceById = Object.create(null);
    for (let i = 0; i < w.provinces.length; i++) w.provinceById[w.provinces[i].id] = w.provinces[i];

    let needsLegacySync = false;
    const secIncomplete = !w.security || typeof w.security !== 'object' || !Array.isArray(w.security.armyAreas) || w.security.armyAreas.length === 0 || !w.security.armyChiefId || !w.security.policeChiefId;
    if (secIncomplete && TH26.initDeepInstitutions) {
      const tmpRng = new TH26.SeededRNG(w.seed || 20260101);
      const defSec = TH26.initDeepInstitutions(tmpRng, w.npcs, w.npcById, new Set(w.npcs.map((x) => x.name)));
      if (w.security && typeof w.security === 'object') {
        if (typeof w.security.civilMilitaryTrust === 'number') defSec.civilMilitaryTrust = w.security.civilMilitaryTrust;
        if (typeof w.security.policeTrust === 'number') defSec.policeTrust = w.security.policeTrust;
        if (typeof w.security.greyCapitalIndex === 'number') defSec.greyCapitalIndex = w.security.greyCapitalIndex;
        if (Array.isArray(w.security.recentOps) && w.security.recentOps.length) defSec.recentOps = w.security.recentOps;
      }
      w.security = defSec;
      needsLegacySync = true;
    }
    if (!w.clusters && TH26.initLivingClusters) {
      const tmpRng = new TH26.SeededRNG((w.seed || 20260101) + 77);
      w.clusters = TH26.initLivingClusters(tmpRng, w.npcs, w.npcById, new Set(w.npcs.map((x) => x.name)));
    }
    const pilIncomplete = !w.pillars || typeof w.pillars !== 'object' ||
      !w.pillars.judiciary || typeof w.pillars.judiciary !== 'object' ||
      !w.pillars.bot || typeof w.pillars.bot !== 'object' ||
      !w.pillars.brass || typeof w.pillars.brass !== 'object' ||
      !w.pillars.speakers || typeof w.pillars.speakers !== 'object' ||
      !Array.isArray(w.pillars.bureaucrats);
    if (pilIncomplete && TH26.initPillarsOfState) {
      const tmpRng = new TH26.SeededRNG((w.seed || 20260101) + 144);
      const defPil = TH26.initPillarsOfState(tmpRng, w.npcs, w.npcById, new Set(w.npcs.map((x) => x.name)));
      if (w.pillars && typeof w.pillars === 'object') {
        ['judiciary', 'bot', 'brass', 'speakers'].forEach((k) => {
          if (w.pillars[k] && typeof w.pillars[k] === 'object') {
            defPil[k] = Object.assign({}, defPil[k], w.pillars[k]);
          }
        });
        if (defPil.judiciary && !Array.isArray(defPil.judiciary.recentRulings)) defPil.judiciary.recentRulings = [];
        if (Array.isArray(w.pillars.bureaucrats) && w.pillars.bureaucrats.length) defPil.bureaucrats = w.pillars.bureaucrats;
      }
      w.pillars = defPil;
      needsLegacySync = true;
    }
    const regIncomplete = !w.regulatorsState || typeof w.regulatorsState !== 'object' ||
      !w.regulatorsState.welfare || typeof w.regulatorsState.welfare !== 'object' ||
      !Array.isArray(w.regulatorsState.regulators) || w.regulatorsState.regulators.length === 0 ||
      !Array.isArray(w.regulatorsState.lobbies) || w.regulatorsState.lobbies.length === 0;
    if (regIncomplete && TH26.initRegulatorsAndWelfare) {
      const tmpRng = new TH26.SeededRNG((w.seed || 20260101) + 211);
      const defReg = TH26.initRegulatorsAndWelfare(tmpRng, w.npcs, w.npcById, new Set(w.npcs.map((x) => x.name)));
      if (w.regulatorsState && typeof w.regulatorsState === 'object') {
        if (w.regulatorsState.welfare && typeof w.regulatorsState.welfare === 'object') {
          defReg.welfare = Object.assign({}, defReg.welfare, w.regulatorsState.welfare);
        }
        if (Array.isArray(w.regulatorsState.regulators) && w.regulatorsState.regulators.length) defReg.regulators = w.regulatorsState.regulators;
        if (Array.isArray(w.regulatorsState.lobbies) && w.regulatorsState.lobbies.length) defReg.lobbies = w.regulatorsState.lobbies;
        if (Array.isArray(w.regulatorsState.recentMergerRulings)) defReg.recentMergerRulings = w.regulatorsState.recentMergerRulings;
      }
      w.regulatorsState = defReg;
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
