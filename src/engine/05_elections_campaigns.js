// ============================================================================
// 05_elections_campaigns.js — 45-Day Real-Time Thai Election Engine
// Real 8-Group x 77-Province Voter Model, Manifesto Appeal, Split 2-Ballot,
// Clan Power, Campaign Funds, Local PAO/BKK Elections & Safe NPC Pruning
// ============================================================================
(function (root) {
  'use strict';

  const TH26 = (root.TH26 = root.TH26 || {});

  const MANIFESTO_POOL = [
    { id: 'DIGITAL_STIMULUS', name: 'กระตุ้นเศรษฐกิจฐานรากและลดค่าครองชีพทันที', costB: 250, appeal: { farmer: 8, labor: 9, sme: 5, middle: -2 }, axis: { welfare: 50, econ: -30 } },
    { id: 'HIGH_SPEED_RAIL', name: 'เชื่อมต่อรถไฟความเร็วสูงและโลจิสติกส์ 4 ภูมิภาค', costB: 320, appeal: { tycoon: 8, middle: 6, sme: 5, youth: 5 }, axis: { econ: 30, decentral: 35 } },
    { id: 'CLEAN_ENERGY_CUT', name: 'รื้อโครงสร้างค่าไฟฟ้า ลดค่าไฟและเปิดเสรีโซลาร์', costB: 80, appeal: { middle: 9, sme: 8, labor: 6, tycoon: -6 }, axis: { econ: 20, decentral: 40 } },
    { id: 'ANTI_MONOPOLY', name: 'ทลายทุนผูกขาด ปฏิรูประบบราชการและเปิดข้อมูลรัฐ', costB: 40, appeal: { youth: 11, sme: 9, middle: 7, tycoon: -9, bureaucrat: -6 }, axis: { social: 55, authority: -50 } },
    { id: 'FARM_WATER_GRID', name: 'แก้หนี้เกษตรกรครบวงจรและสร้างโครงข่ายน้ำทั่วประเทศ', costB: 210, appeal: { farmer: 12, elderly: 4, middle: -1 }, axis: { welfare: 40, decentral: 25 } },
    { id: 'EV_TECH_HUB', name: 'ดึงทุน EV-เซมิคอนดักเตอร์ ปั้นไทยสู่ศูนย์กลางเทคอาเซียน', costB: 150, appeal: { tycoon: 9, youth: 7, middle: 6 }, axis: { econ: 55, social: 20 } },
    { id: 'AGING_SAFETY_NET', name: 'บำนาญประชาชนถ้วนหน้าและอัปเกรดสาธารณสุขชุมชน', costB: 240, appeal: { elderly: 13, labor: 6, farmer: 6, middle: -2 }, axis: { welfare: 70 } },
    { id: 'BORDER_SECURITY', name: 'คุมเข้มชายแดน ปราบสแกมเมอร์และทุนสีเทาเด็ดขาด', costB: 70, appeal: { elderly: 6, bureaucrat: 7, middle: 6, sme: 4 }, axis: { national: 50, authority: 40 } }
  ];

  function computeManifestoScore(world, party) {
    if (!party.manifesto || !party.manifesto.length) return 0;
    let total = 0;
    const groups = world.society.groups || [];
    for (let m = 0; m < party.manifesto.length; m++) {
      const man = party.manifesto[m];
      if (!man.appeal) continue;
      for (let g = 0; g < groups.length; g++) {
        const grp = groups[g];
        const ap = man.appeal[grp.id] || 0;
        // Dissatisfied groups respond even stronger to policies targeting them!
        const hunger = 1 + Math.max(0, (55 - grp.approval) / 100);
        total += ap * (grp.sharePct / 100) * hunger;
      }
    }
    return total;
  }

  function generateManifestos(world, rng) {
    const enacted = new Set((world.parliament && world.parliament.enactedOneTimeBills) || []);
    const mapObj = (TH26.FactionsPromises && TH26.FactionsPromises.MANIFESTO_BILL_MAP) || {};
    const availPool = MANIFESTO_POOL.filter((m) => {
      const mp = mapObj[m.id];
      return !(mp && mp.oneTimeBillId && enacted.has(mp.oneTimeBillId));
    });
    const usePool = availPool.length >= 3 ? availPool : MANIFESTO_POOL;
    for (let i = 0; i < world.parties.length; i++) {
      const p = world.parties[i];
      if (!p.active) continue;
      const scored = usePool.map((m) => {
        let fit = 0;
        for (const k in m.axis) {
          fit += ((p.ideology6[k] || 0) * m.axis[k]) / 200;
        }
        return { m, s: fit + rng.float(-10, 15) };
      }).sort((a, b) => b.s - a.s);
      p.manifesto = scored.slice(0, 3).map((x) => x.m);
    }
  }

  function startElectionCampaign(world, rng, reasonTh, forceBypassLock = false) {
    if (world.election.active) return false;
    // Constitutional M.151 Lock: Cannot dissolve House while a No-Confidence motion is pending!
    if (world.parliament.activeNoConfidence && !forceBypassLock) {
      TH26.addChronicle(
        world, 'DEBATE',
        'ไม่สามารถยุบสภาได้! ติดล็อกรัฐธรรมนูญ ม.151 ระหว่างญัตติอภิปรายไม่ไว้วางใจ',
        'รัฐธรรมนูญห้ามนายกรัฐมนตรียุบสภาหนีระหว่างยื่นญัตติซักฟอก ต้องรอผลลงมติในสภาก่อน',
        world.parliament.pmNpcId, 'major', 'บทบัญญัติห้ามยุบสภา ม.151'
      );
      return false;
    }
    world.parliament.activeNoConfidence = null;
    generateManifestos(world, rng);

    const polls = {};
    const provBoosts = {};
    let sumPop = 0;
    const activeParties = world.parties.filter((p) => p.active);

    for (let i = 0; i < activeParties.length; i++) {
      const p = activeParties[i];
      const manScore = computeManifestoScore(world, p);
      // v0.5.2: Targeted corruption attribution (100% culprit party, 25% coalition partners) + legislative achievements
      let culpritPenalty = 0;
      const activeCases = (world.corruption && world.corruption.activeCases) || [];
      for (let ci = 0; ci < activeCases.length; ci++) {
        const cs = activeCases[ci];
        if (cs.partyId && cs.partyId === p.id) culpritPenalty += 3.2;
        else if (p.inGovernment) culpritPenalty += 0.8;
      }
      const achBonus = p.inGovernment ? Math.min(5.2, (p.termAchievementScore || 0) * 0.42) : 0;
      const incEffect = p.inGovernment
        ? ((world.society.overallApproval - 53) * 0.35 + achBonus - culpritPenalty - (p.termsInGov || 0) * 1.8)
        : (2.2 + Math.max(0, 52 - world.society.overallApproval) * 0.14 - culpritPenalty * 0.6);
      const fundBoost = Math.min(4.5, (p.fundsM || 20) * 0.015);
      // Softened 20% equalization pull (was 35%) so popular parties keep earned momentum while preserving ENP
      const basePop = p.popularity * 0.80 + (100 / Math.max(4, activeParties.length)) * 0.20;
      const base = TH26.clamp(basePop + incEffect + manScore * 0.42 + fundBoost + rng.float(-2.5, 2.5), 2.5, 48);
      polls[p.id] = base;
      sumPop += base;
    }
    for (const pid in polls) {
      polls[pid] = TH26.round1((polls[pid] / Math.max(1, sumPop)) * 100);
    }

    world.election = {
      active: true,
      electionNo: (world.election.electionNo || 0) + 1,
      startTick: world.tick,
      voteTick: world.tick + 45,
      daysLeft: 45,
      reasonTh: reasonTh || 'ครบวาระสภาผู้แทนราษฎร 4 ปี',
      polls,
      provBoosts,
      debatesHeld: [],
      rallies: [],
      history: world.election.history || []
    };

    TH26.addChronicle(
      world, 'ELECTION',
      `เข้าสู่ฤดูเลือกตั้ง 45 วัน! (${world.election.reasonTh})`,
      `พรรคการเมือง ${activeParties.length} พรรคเปิดนโยบายเรือธง เตรียมหาเสียง 77 จังหวัดและขึ้นเวทีดีเบต ก่อนวันเข้าคูหา ${TH26.tickToDateObj(world.election.voteTick).th}`,
      world.parliament.pmNpcId, 'headline', world.election.reasonTh
    );
  }

  function stepElectionDaily(world, rng) {
    // Periodic Local Elections (76 PAO Presidents + BKK Governor) every 4 years!
    if (world.tick > 0 && world.tick % 1460 === 730) {
      runLocalExecutiveElections(world, rng);
    }

    const el = world.election;
    if (!el.active) {
      const termAge = world.tick - (world.parliament.termStartTick || 0);
      const houseTermYears = (world.constitution && world.constitution.houseTermYears) || 4;
      const houseTermDays = Math.max(365, houseTermYears * 365);
      if (termAge >= houseTermDays) {
        startElectionCampaign(world, rng, `ครบวาระสภาผู้แทนราษฎร ${houseTermYears} ปี`);
      } else if (!world.parliament.activeNoConfidence && world.parliament.govSeats < 245 && rng.chance(0.05)) {
        startElectionCampaign(world, rng, 'รัฐบาลเสียงข้างน้อยประกาศยุบสภาคืนอำนาจประชาชน');
      }
      return;
    }

    el.daysLeft = Math.max(0, el.voteTick - world.tick);
    const activeParties = world.parties.filter((p) => p.active);

    // Every 6 days: Provincial Rally spending real party fundsM & boosting THAT specific province!
    if (el.daysLeft > 0 && el.daysLeft % 6 === 0) {
      const p = rng.pick(activeParties);
      const prov = rng.pick(world.provinces);
      const leader = world.npcById[p.leaderId];
      const charisma = leader && leader.mind ? leader.mind.traits.socialAttunement : 60;
      const spend = Math.min(p.fundsM, rng.int(8, 22));
      p.fundsM = Math.max(0, p.fundsM - spend);
      const swing = TH26.round1(rng.float(-0.8, 2.6) + (charisma - 55) * 0.04 + spend * 0.05);
      el.polls[p.id] = TH26.clamp((el.polls[p.id] || 5) + swing * 0.65, 1, 55);
      normalizePolls(el.polls);

      // Local province boost actually impacts constituency voting!
      const key = `${prov.id}_${p.id}`;
      el.provBoosts[key] = (el.provBoosts[key] || 0) + Math.max(1, swing * 2.2);

      el.rallies.unshift({
        tick: world.tick,
        dateTh: TH26.tickToDateObj(world.tick).th,
        partyName: p.name,
        provinceName: prov.name,
        swing
      });
      if (el.rallies.length > 10) el.rallies.length = 10;
    }

    if (el.daysLeft === 30 || el.daysLeft === 10) {
      runTelevisedDebate(world, rng);
    }

    if (world.tick >= el.voteTick) {
      resolveElectionDay(world, rng);
    }
  }

  function normalizePolls(polls) {
    let sum = 0;
    for (const k in polls) sum += Math.max(0.5, polls[k]);
    for (const k in polls) polls[k] = TH26.round1((Math.max(0.5, polls[k]) / sum) * 100);
  }

  function runTelevisedDebate(world, rng) {
    const activeParties = world.parties.filter((p) => p.active);
    let bestParty = null, bestScore = -1e9;
    let worstParty = null, worstScore = 1e9;

    for (let i = 0; i < activeParties.length; i++) {
      const p = activeParties[i];
      const leader = world.npcById[p.leaderId];
      const t = leader && leader.mind ? leader.mind.traits : { intelligence: 55, cunning: 55, socialAttunement: 55 };
      const manScore = computeManifestoScore(world, p);
      const score = t.intelligence * 0.35 + t.socialAttunement * 0.35 + t.cunning * 0.2 + manScore * 0.4 + rng.gaussian(0, 9);
      if (score > bestScore) { bestScore = score; bestParty = p; }
      if (score < worstScore) { worstScore = score; worstParty = p; }
    }

    if (bestParty) {
      world.election.polls[bestParty.id] = (world.election.polls[bestParty.id] || 5) + 3.4;
      if (worstParty && worstParty.id !== bestParty.id) {
        world.election.polls[worstParty.id] = Math.max(1, (world.election.polls[worstParty.id] || 5) - 2.2);
      }
      normalizePolls(world.election.polls);
      const bestLeader = world.npcById[bestParty.leaderId];
      const msg = `${bestLeader ? bestLeader.name : bestParty.name} โชว์วิสัยทัศน์โดดเด่นบนเวทีดีเบต โพล${bestParty.name}พุ่งแตะ ${world.election.polls[bestParty.id]}%`;
      world.election.debatesHeld.unshift({ tick: world.tick, dateTh: TH26.tickToDateObj(world.tick).th, winner: bestParty.name, summary: msg });
      TH26.addChronicle(world, 'ELECTION', `ศึกดีเบตประชันนโยบาย: ${bestParty.name} กวาดกระแส`, msg, bestParty.leaderId, 'major', 'ผลงานดีเบตและแรงดึงดูดนโยบายเรือธง');
    }
  }

  // FIX P1 #5: Cleanly prune inactive dead/retired non-watched NPCs instead of mutating live NPC identities!
  function pruneInactiveNpcs(world, force) {
    if (!force && world.npcs.length < 760) return;
    const protectedIds = new Set(world.watchlist.npcIds || []);
    if (world.parliament && world.parliament.pmNpcId) protectedIds.add(world.parliament.pmNpcId);
    if (world.parliament && world.parliament.activeNoConfidence && world.parliament.activeNoConfidence.targetMinisterId) {
      protectedIds.add(world.parliament.activeNoConfidence.targetMinisterId);
    }
    if (world.corruption && Array.isArray(world.corruption.activeCases)) {
      for (let i = 0; i < world.corruption.activeCases.length; i++) {
        if (world.corruption.activeCases[i] && world.corruption.activeCases[i].ministerId) {
          protectedIds.add(world.corruption.activeCases[i].ministerId);
        }
      }
    }
    if (world.constitution && world.constitution.activeAmendment && world.constitution.activeAmendment.proposerId) {
      protectedIds.add(world.constitution.activeAmendment.proposerId);
    }
    for (let i = 0; i < world.constituencies.length; i++) protectedIds.add(world.constituencies[i].mpId);
    for (let i = 0; i < world.parties.length; i++) {
      const p = world.parties[i];
      if (!p || !p.active) continue;
      protectedIds.add(p.leaderId);
      if (Array.isArray(p.factions)) {
        for (let fi = 0; fi < p.factions.length; fi++) {
          if (p.factions[fi] && p.factions[fi].leaderId) protectedIds.add(p.factions[fi].leaderId);
        }
      }
    }
    for (let i = 0; i < world.parliament.cabinet.length; i++) protectedIds.add(world.parliament.cabinet[i].ministerId);
    for (let i = 0; i < world.provinces.length; i++) {
      protectedIds.add(world.provinces[i].governorId);
      if (world.provinces[i].paoId) protectedIds.add(world.provinces[i].paoId);
      if (world.provinces[i].clan) protectedIds.add(world.provinces[i].clan.headNpcId);
    }
    for (let i = 0; i < world.economy.corporations.length; i++) protectedIds.add(world.economy.corporations[i].ceoId);
    for (let i = 0; i < world.corruption.watchdogs.length; i++) protectedIds.add(world.corruption.watchdogs[i].chiefId);
    if (world.security) {
      if (world.security.armyChiefId) protectedIds.add(world.security.armyChiefId);
      if (world.security.policeChiefId) protectedIds.add(world.security.policeChiefId);
      if (Array.isArray(world.security.armyAreas)) {
        for (let i = 0; i < world.security.armyAreas.length; i++) protectedIds.add(world.security.armyAreas[i].commanderId);
      }
    }
    if (world.clusters) {
      if (world.clusters.pattayaMayorId) protectedIds.add(world.clusters.pattayaMayorId);
      if (Array.isArray(world.clusters.soes)) {
        for (let i = 0; i < world.clusters.soes.length; i++) protectedIds.add(world.clusters.soes[i].ceoId);
      }
    }
    if (world.pillars) {
      const j = world.pillars.judiciary;
      if (j) { protectedIds.add(j.supremePresId); protectedIds.add(j.adminPresId); protectedIds.add(j.agId); protectedIds.add(j.dsiId); }
      const b = world.pillars.bot;
      if (b) { protectedIds.add(b.govId); protectedIds.add(b.chairId); }
      const br = world.pillars.brass;
      if (br) { protectedIds.add(br.cdfId); protectedIds.add(br.navyId); protectedIds.add(br.airId); protectedIds.add(br.nscId); }
      const sp = world.pillars.speakers;
      if (sp) { if (sp.houseSpeakerId) protectedIds.add(sp.houseSpeakerId); if (sp.senateSpeakerId) protectedIds.add(sp.senateSpeakerId); if (sp.oppLeaderId) protectedIds.add(sp.oppLeaderId); }
      for (let i = 0; i < (world.pillars.bureaucrats || []).length; i++) protectedIds.add(world.pillars.bureaucrats[i].npcId);
      // v0.5.2 + R3-07 + R2-04: Protect & prune sidelined inspectors under statutory civil retirement age in inspectorPool
      if (Array.isArray(world.pillars.inspectorPool)) {
        const retAge = (world.policyRegimes && (world.policyRegimes.retirementAge === 63 || world.policyRegimes.retirementAge === 65)) ? world.policyRegimes.retirementAge : 60;
        const sittingGovIds = new Set((world.provinces || []).map((pr) => pr && pr.governorId).filter(Boolean));
        const cleanPool = [];
        for (let i = 0; i < world.pillars.inspectorPool.length; i++) {
          const id = world.pillars.inspectorPool[i];
          const insp = world.npcById[id];
          if (insp && insp.alive && !insp.retired && !insp.disqualified && insp.age < retAge && !sittingGovIds.has(id) && !cleanPool.includes(id)) {
            cleanPool.push(id);
            protectedIds.add(insp.id);
          }
        }
        world.pillars.inspectorPool = cleanPool.slice(0, 8);
      }
    }
    if (world.regulatorsState) {
      for (let i = 0; i < (world.regulatorsState.regulators || []).length; i++) protectedIds.add(world.regulatorsState.regulators[i].chiefId);
      for (let i = 0; i < (world.regulatorsState.lobbies || []).length; i++) protectedIds.add(world.regulatorsState.lobbies[i].chiefId);
      if (world.regulatorsState.welfare) {
        protectedIds.add(world.regulatorsState.welfare.nhsoChiefId);
        protectedIds.add(world.regulatorsState.welfare.ssoChiefId);
      }
    }

    const kept = [];
    const recentInactive = [];
    for (let i = 0; i < world.npcs.length; i++) {
      const n = world.npcs[i];
      if (protectedIds.has(n.id)) {
        kept.push(n);
      } else if (!n.alive || n.retired) {
        recentInactive.push(n);
      }
    }
    const keepInactive = recentInactive.slice(-12);
    for (let i = 0; i < keepInactive.length; i++) kept.push(keepInactive[i]);
    world.npcs = kept;
    world.npcById = Object.create(null);
    for (let i = 0; i < kept.length; i++) world.npcById[kept[i].id] = kept[i];

    // Scrub dangling relations, memory targetIds, and appointerNpcId pointing to pruned NPCs (0% dangling!)
    for (let i = 0; i < kept.length; i++) {
      if (kept[i].appointment && kept[i].appointment.appointerNpcId && !world.npcById[kept[i].appointment.appointerNpcId]) {
        kept[i].appointment.appointerNpcId = null;
      }
      const m = kept[i].mind;
      if (!m) continue;
      if (Array.isArray(m.relations) && m.relations.length) {
        m.relations = m.relations.filter((r) => r && typeof r.targetId === 'string' && !!world.npcById[r.targetId]);
      }
      if (Array.isArray(m.memories) && m.memories.length) {
        for (let k = 0; k < m.memories.length; k++) {
          if (m.memories[k].targetId && !world.npcById[m.memories[k].targetId]) {
            m.memories[k].targetId = null;
          }
        }
      }
    }
  }

  function resolveElectionDay(world, rng) {
    const el = world.election;
    const activeParties = world.parties.filter((p) => p.active);
    normalizePolls(el.polls);
    pruneInactiveNpcs(world);
    const usedNames = new Set(world.npcs.map((n) => n.name));

    // 1. Pre-compute National Party-List Ballot Shares (used for PARALLEL or MMP top-up after Constituency 400!)
    const conEl = world.constitution || {};
    const mediaNoise = (100 - (world.society.media.mediaTrust || 60)) * 0.04;
    const plTemp = activeParties.map((p) => {
      const manBonus = computeManifestoScore(world, p) * 0.35;
      const eVoteBonus = conEl.digitalVotingEnabled && p.ideology6 && (p.ideology6.social || 0) > 15 ? 1.4 : 0;
      const share = Math.max(0.5, (el.polls[p.id] || 2) + manBonus + eVoteBonus + rng.gaussian(0, 1.8 + mediaNoise));
      p.partyListSeats = 0;
      return { p, share, rem: 0 };
    });

    // 2. Constituency 400 Seats across 77 provinces (Split-ticket: Clan + PAO + Local Rally + Local Economy + Poll)
    const activeLeaderIds = new Set(activeParties.map((p) => p.leaderId));
    const quotaPct = (conEl && conEl.genderQuotaPct) ? conEl.genderQuotaPct : 0;
    let electedFemaleMps = 0;
    let electedTotalMps = 0;
    const seqBase = world.tick;
    let newSeq = 1;
    for (let i = 0; i < world.constituencies.length; i++) {
      const seat = world.constituencies[i];
      const prov = world.provinceById[seat.provinceId];
      let bestP = activeParties[0];
      let bestVal = -1e9;
      for (let j = 0; j < activeParties.length; j++) {
        const p = activeParties[j];
        const pollBase = el.polls[p.id] || 2;
        const incumbentBonus = seat.partyId === p.id ? (prov && prov.approval > 50 ? 4.2 : 1.5) : 0;
        // v0.5.2 Urban/Rural District Split (Muang district #1, BKK & high-GPP urban hubs vs rural constituencies)
        const isUrbanDistrict = !!(prov && (prov.id === 'BKK' || prov.gppB >= 260 || (seat.districtNo === 1 && prov.mpSeats >= 3)));
        const paoBonus = prov && prov.paoPartyId === p.id ? (isUrbanDistrict ? 2.8 : 5.2) : 0;
        const ldr = world.npcById[p.leaderId];
        const isBaanYaiParty = ldr && ldr.mind && ldr.mind.preset === 'BAAN_YAI';
        const clanMult = isUrbanDistrict ? (isBaanYaiParty ? 0.14 : 0.10) : (isBaanYaiParty ? 0.25 : 0.18);
        const clanBonus = prov && prov.clan && prov.clan.partyId === p.id ? (prov.clan.power * clanMult) : 0;
        const urbanIdeologyBonus = isUrbanDistrict ? ((p.ideology6 && (p.ideology6.social || 0) > 15 ? 2.2 : 0) + computeManifestoScore(world, p) * 0.18) : 0;
        const rallyBonus = (el.provBoosts && el.provBoosts[`${seat.provinceId}_${p.id}`]) || 0;
        const score = pollBase * (isUrbanDistrict ? 1.04 : 0.94) + incumbentBonus + paoBonus + clanBonus + urbanIdeologyBonus + rallyBonus + rng.gaussian(0, 7.4);
        if (score > bestVal) {
          bestVal = score;
          bestP = p;
        }
      }
      const oldMp = world.npcById[seat.mpId];
      const needNewMp = seat.partyId !== bestP.id || !oldMp || !oldMp.alive || oldMp.retired || oldMp.disqualified || oldMp.partyId !== bestP.id;
      if (needNewMp) {
        if (oldMp && !activeLeaderIds.has(oldMp.id) && oldMp.alive && !oldMp.retired && !oldMp.disqualified) {
          oldMp.roleTitle = 'อดีต สส.';
        }
        seat.partyId = bestP.id;
        let fProb;
        if (quotaPct > 0) {
          const curFemaleRatio = electedTotalMps > 0 ? (electedFemaleMps / electedTotalMps) : 0;
          fProb = curFemaleRatio < (quotaPct / 100) ? 0.72 : Math.max(0.44, quotaPct / 100);
        }
        const nm = TH26.genThaiName(rng, null, usedNames, fProb);
        // Full 7-archetype diversity for MPs!
        const newMp = {
          id: `NPC_E${el.electionNo}_${seqBase}_${newSeq++}`,
          name: nm.name,
          gender: nm.gender,
          age: rng.int(30, 61),
          alive: true,
          roleType: 'MP',
          roleTitle: `สส.${seat.provinceName} เขต ${seat.districtNo}`,
          partyId: bestP.id,
          provinceId: seat.provinceId,
          districtNo: seat.districtNo,
          mind: TH26.Mind.createMind(rng, rng.pick(TH26.Mind.ALL_PRESET_KEYS), bestP.ideology6),
          humanThought: `เพิ่งชนะเลือกตั้ง สส.${seat.provinceName} เขต ${seat.districtNo}`
        };
        if (TH26.assignNetworkTag) TH26.assignNetworkTag(newMp, rng);
        if (TH26.CIVIL_SERVICE_GRADES) newMp.civilGrade = Object.assign({ key: 'POLITICAL' }, TH26.CIVIL_SERVICE_GRADES.POLITICAL);
        world.npcs.push(newMp);
        world.npcById[newMp.id] = newMp;
        seat.mpId = newMp.id;
        seat.mpName = newMp.name;
        electedTotalMps++;
        if (newMp.gender === 'F') electedFemaleMps++;
      } else {
        electedTotalMps++;
        if (oldMp && oldMp.gender === 'F') electedFemaleMps++;
      }
    }

    // 2b. Allocate EXACT 100 Party-List Seats (PARALLEL or MMP Top-up + optional 5% Threshold — ALWAYS 400+100=500 MPs!)
    const constCountByParty = Object.create(null);
    for (let i = 0; i < world.constituencies.length; i++) {
      const pid = world.constituencies[i].partyId;
      constCountByParty[pid] = (constCountByParty[pid] || 0) + 1;
    }
    const rawPlSum = plTemp.reduce((s, x) => s + x.share, 0) || 1;
    const thresholdPct = (typeof conEl.partyListThresholdPct === 'number' && conEl.partyListThresholdPct > 0)
      ? conEl.partyListThresholdPct : 0;
    let eligiblePl = plTemp.filter((x) => (x.share / rawPlSum) * 100 >= thresholdPct);
    if (!eligiblePl.length) eligiblePl = plTemp; // Fallback so exact 100 seats always allocated

    const formula = conEl.electoralFormula || 'PARALLEL';
    let plWeights;
    if (formula === 'MMP') {
      // MMP Top-up inside the 100 party-list seats: compensate parties under-represented in constituency seats!
      const elSum = eligiblePl.reduce((s, x) => s + x.share, 0) || 1;
      plWeights = eligiblePl.map((x) => {
        const idealTotal = (x.share / elSum) * 500;
        const cSeats = constCountByParty[x.p.id] || 0;
        const deficit = Math.max(0.15, idealTotal - cSeats);
        return { p: x.p, weight: deficit, rem: 0 };
      });
    } else {
      plWeights = eligiblePl.map((x) => ({ p: x.p, weight: x.share, rem: 0 }));
    }
    const wSum = plWeights.reduce((s, x) => s + x.weight, 0) || 1;
    let plRemaining = 100;
    for (let i = 0; i < plWeights.length; i++) {
      const exact = (plWeights[i].weight / wSum) * 100;
      const seats = Math.floor(exact);
      plWeights[i].p.partyListSeats = seats;
      plWeights[i].rem = exact - seats;
      plRemaining -= seats;
    }
    plWeights.sort((a, b) => b.rem - a.rem);
    for (let i = 0; i < plRemaining && i < plWeights.length; i++) {
      plWeights[i].p.partyListSeats++;
    }

    // Update popularity, dissolve dead micro-parties, and recount
    for (let i = 0; i < activeParties.length; i++) {
      const p = activeParties[i];
      p.popularity = el.polls[p.id] || 5;
      p.prevInGov = p.inGovernment;
      p.inGovernment = false;
    }
    TH26.recountSeats(world);

    let dissolvedAny = false;
    for (let i = 0; i < activeParties.length; i++) {
      const p = activeParties[i];
      if (p.totalSeats <= 3 && p.popularity < 4.5) {
        p.zeroSeatStreak = (p.zeroSeatStreak || 0) + 1;
        const survivors = activeParties.filter((x) => x.active && x.id !== p.id);
        if (p.zeroSeatStreak >= 2 && survivors.length >= 5) {
          // NEW-01: Transfer any remaining constituency & party-list seats to an active surviving party so totalSeats === 500 ALWAYS holds!
          const absorber = survivors.slice().sort((a, b) => b.totalSeats - a.totalSeats)[0];
          if (absorber) {
            for (let c = 0; c < world.constituencies.length; c++) {
              if (world.constituencies[c].partyId === p.id) {
                world.constituencies[c].partyId = absorber.id;
                const mp = world.npcById[world.constituencies[c].mpId];
                if (mp) mp.partyId = absorber.id;
              }
            }
            absorber.partyListSeats = (absorber.partyListSeats || 0) + (p.partyListSeats || 0);
            for (let pi = 0; pi < world.provinces.length; pi++) {
              const pr = world.provinces[pi];
              if (pr.paoPartyId === p.id) {
                pr.paoPartyId = absorber.id;
                const paoNpc = pr.paoId && world.npcById[pr.paoId];
                if (paoNpc) paoNpc.partyId = absorber.id;
              }
              if (pr.clan && pr.clan.partyId === p.id) {
                pr.clan.partyId = absorber.id;
                const ch = pr.clan.headNpcId && world.npcById[pr.clan.headNpcId];
                if (ch && ch.id !== p.leaderId && ch.roleType !== 'LEADER') ch.partyId = absorber.id;
              }
            }
          }
          p.constituencySeats = 0;
          p.partyListSeats = 0;
          p.totalSeats = 0;
          p.active = false;
          dissolvedAny = true;
          TH26.addChronicle(world, 'POLITICS', `${p.name} ประกาศยุติบทบาท/ยุบรวมพรรคหลังได้ สส. ต่ำกว่าเกณฑ์ 2 สมัยติด`, `คะแนนนิยมต่ำกว่าเกณฑ์ต่อเนื่อง กรรมการบริหารพรรคลงมติยุบเลิกกิจการ${absorber ? ` และโอน สส. ที่เหลือสังกัด${absorber.name}` : ''}`, p.leaderId, 'minor', 'ได้ สส. ต่ำกว่าเกณฑ์ 2 สมัยติดต่อกัน');
        }
      } else {
        p.zeroSeatStreak = 0;
      }
    }
    if (dissolvedAny) TH26.recountSeats(world);

    // Dynamic Baan Yai clan.power & headNpc party sync based on actual provincial election results!
    for (let i = 0; i < world.provinces.length; i++) {
      const pr = world.provinces[i];
      if (!pr.clan) continue;
      const pSeats = world.constituencies.filter((c) => c.provinceId === pr.id);
      const clanWins = pSeats.filter((c) => c.partyId === pr.clan.partyId).length;
      const winRatio = pSeats.length ? clanWins / pSeats.length : 0;
      const delta = winRatio >= 0.5 ? rng.int(2, 6) : -rng.int(2, 5);
      pr.clan.power = Math.round(TH26.clamp(pr.clan.power + delta, 20, 95));
      const head = world.npcById[pr.clan.headNpcId];
      if (head) head.partyId = pr.clan.partyId;
    }

    // 3. Human Core Coalition Negotiation (2566 Scenario: #1 party CAN fail if ideology/red-lines block 251!)
    const ranked = world.parties.filter((p) => p.active && p.totalSeats > 0).sort((a, b) => b.totalSeats - a.totalSeats);
    function tryFormCoalition(anchor, others) {
      const anchorLdr = world.npcById[anchor.leaderId];
      const compatible = [];
      for (let i = 0; i < others.length; i++) {
        const p = others[i];
        let dist = 0;
        for (let k = 0; k < TH26.Mind.IDEOLOGY_KEYS.length; k++) {
          const key = TH26.Mind.IDEOLOGY_KEYS[k];
          dist += Math.abs((anchor.ideology6[key] || 0) - (p.ideology6[key] || 0));
        }
        let relScore = 0;
        if (anchorLdr && anchorLdr.mind) {
          const rel = anchorLdr.mind.relations.find((r) => r.targetId === p.leaderId);
          if (rel) relScore = (rel.trust + rel.warmth - rel.grudge * 1.5) * 0.4;
        }
        // Ideological red-line block if distance > 290 and anchor doesn't already hold majority
        if (dist > 290 && anchor.totalSeats < 251 && rng.chance(0.70)) continue;
        compatible.push({ p, score: p.totalSeats * 1.3 - dist * 0.28 + relScore + rng.float(-12, 12) });
      }
      compatible.sort((a, b) => b.score - a.score);
      const team = [anchor];
      let seats = anchor.totalSeats;
      for (let i = 0; i < compatible.length && seats < 275; i++) {
        team.push(compatible[i].p);
        seats += compatible[i].p.totalSeats;
      }
      return { team, seats };
    }

    // R1-12: Wire CA_SEN_STRENGTHEN (senateCanVotePm) & CA_PM_DIRECT_ELECT (directPmElection)
    const meetsPmThreshold = (leadP, houseSeats) => {
      if (houseSeats < 251) return false;
      const senSup = TH26.computeSenatePmSupport ? TH26.computeSenatePmSupport(world, leadP) : { active: false };
      if (senSup.active) return (houseSeats + senSup.senYes) >= senSup.jointThreshold;
      return true;
    };

    let lead = ranked[0];
    let attempt = null;
    let runnerUpTookOver = false;
    let senateBlockedFirst = false;

    if (conEl.directPmElection && ranked.length >= 1) {
      // Popular-vote direct PM election (0 extra RNG calls — uses plTemp ballot share + leader charisma)
      const rawPlSum = plTemp.reduce((s, x) => s + x.share, 0) || 1;
      const plMap = Object.create(null);
      for (let pi = 0; pi < plTemp.length; pi++) plMap[plTemp[pi].p.id] = plTemp[pi].share;
      let directPmParty = ranked[0];
      let bestDirectScore = -1e9;
      for (let ri = 0; ri < ranked.length; ri++) {
        const rp = ranked[ri];
        const ldr = world.npcById[rp.leaderId];
        const attune = (ldr && ldr.mind && ldr.mind.traits) ? (ldr.mind.traits.socialAttunement || 55) : 55;
        const ds = ((plMap[rp.id] || 0) / rawPlSum) * 100 + (attune - 50) * 0.14 + (rp.popularity || 10) * 0.20;
        if (ds > bestDirectScore) {
          bestDirectScore = ds;
          directPmParty = rp;
        }
      }
      lead = directPmParty;
      attempt = tryFormCoalition(directPmParty, ranked.filter((p) => p.id !== directPmParty.id));
      if (attempt.seats < 251) {
        // Relax red-lines while keeping directPmParty as coalition anchor (preserves oppMinDays === 0!)
        attempt.team = [directPmParty];
        attempt.seats = directPmParty.totalSeats;
        for (let i = 0; i < ranked.length && attempt.seats < 270; i++) {
          if (ranked[i].id === directPmParty.id) continue;
          attempt.team.push(ranked[i]);
          attempt.seats += ranked[i].totalSeats;
        }
      }
      if (ranked[0] && directPmParty.id !== ranked[0].id) {
        TH26.addChronicle(
          world, 'POLITICS',
          `เลือกตั้งนายกฯ โดยตรงพลิกโผ! ประชาชนโหวตหัวหน้า${directPmParty.name} นั่งนายกฯ แม้${ranked[0].name} ได้ สส. อันดับ 1`,
          `คะแนนนิยมระดับชาติส่ง ${directPmParty.name} เป็นแกนนำจัดตั้งรัฐบาลผสม ${attempt.seats} เสียงตามกติกาเลือกตั้งนายกรัฐมนตรีโดยตรง`,
          directPmParty.leaderId, 'headline', 'ระบบเลือกตั้งนายกรัฐมนตรีโดยตรง (Popular Vote)'
        );
      }
    } else {
      attempt = tryFormCoalition(ranked[0], ranked.slice(1));
      if (!meetsPmThreshold(ranked[0], attempt.seats) && ranked.length >= 2) {
        const senChk0 = TH26.computeSenatePmSupport ? TH26.computeSenatePmSupport(world, ranked[0]) : { active: false };
        if (attempt.seats >= 251 && senChk0.active) senateBlockedFirst = true;
        // #2 forms rival coalition WITHOUT pulling #1 back in (2566 scenario!)
        const alt = tryFormCoalition(ranked[1], ranked.slice(2));
        if (meetsPmThreshold(ranked[1], alt.seats)) {
          attempt = alt;
          lead = ranked[1];
          runnerUpTookOver = true;
        } else {
          // Fallback: pick anchor with strongest House+Senate support and build broad majority coalition
          let bestAnchor = ranked[0];
          const senChk = TH26.computeSenatePmSupport ? TH26.computeSenatePmSupport(world, ranked[0]) : { active: false };
          if (senChk.active) {
            let bestJoint = -1;
            for (let ai = 0; ai < Math.min(3, ranked.length); ai++) {
              const sInfo = TH26.computeSenatePmSupport(world, ranked[ai]);
              const jScore = ranked[ai].totalSeats + (sInfo.senYes || 0);
              if (jScore > bestJoint) {
                bestJoint = jScore;
                bestAnchor = ranked[ai];
              }
            }
          }
          lead = bestAnchor;
          attempt.team = [bestAnchor];
          attempt.seats = bestAnchor.totalSeats;
          for (let i = 0; i < ranked.length && attempt.seats < 270; i++) {
            if (ranked[i].id === bestAnchor.id) continue;
            attempt.team.push(ranked[i]);
            attempt.seats += ranked[i].totalSeats;
          }
          if (bestAnchor.id !== ranked[0].id) runnerUpTookOver = true;
        }
      }
    }
    for (let i = 0; i < attempt.team.length; i++) attempt.team[i].inGovernment = true;
    if (runnerUpTookOver) {
      TH26.addChronicle(
        world, 'POLITICS',
        `พลิกล็อกตั้งรัฐบาล! ${ranked[0].name} (อันดับ 1) ตั้งรัฐบาลไม่ได้ — ${lead.name} จับขั้วพลิกเกม!`,
        senateBlockedFirst
          ? `พรรคอันดับ 1 ผ่านด่าน สส. แต่ขาดเสียงร่วม สว. ในรัฐสภา ทำให้${lead.name} จับขั้วจัดตั้งรัฐบาลผสม ${attempt.seats} เสียงแทน`
          : `พรรคอันดับ 1 ไม่สามารถรวมเสียงเกิน 251 ได้เนื่องจากเส้นแดงอุดมการณ์ ทำให้พรรคอันดับ 2 (${lead.name}) เป็นแกนนำจัดตั้งรัฐบาลผสม ${attempt.seats} เสียงแทน`,
        lead.leaderId, 'headline', senateBlockedFirst ? 'ด่านโหวตร่วม สส.-สว. ในรัฐสภา' : 'เส้นแดงอุดมการณ์และความเข้ากันได้ของพรรคร่วม'
      );
    }

    // Track consecutive government terms for natural incumbency fatigue
    for (let i = 0; i < world.parties.length; i++) {
      const p = world.parties[i];
      if (!p.active) continue;
      p.termsInGov = p.inGovernment ? ((p.prevInGov ? (p.termsInGov || 1) : 0) + 1) : 0;
      p.termAchievementScore = 0; // Reset for new parliamentary term
      // Replenish baseline campaign war chest after election
      p.fundsM = Math.round(TH26.clamp(p.fundsM + 35 + p.totalSeats * 0.4, 25, 320));
    }

    TH26.recountSeats(world);
    world.parliament.coalitionLeadPartyId = lead ? lead.id : null;
    TH26.allocateCabinet(world, rng, lead ? lead.id : null);
    world.parliament.termStartTick = world.tick;
    world.parliament.govStability = TH26.clamp(56 + (world.parliament.govSeats - 250) * 0.35, 38, 86);

    const govNames = world.parties.filter((p) => p.active && p.inGovernment).map((p) => `${p.name}(${p.totalSeats})`).join(', ');
    el.history.unshift({
      electionNo: el.electionNo,
      dateTh: TH26.tickToDateObj(world.tick).th,
      winnerName: lead.name,
      winnerSeats: lead.totalSeats,
      govSeats: world.parliament.govSeats,
      oppSeats: world.parliament.oppSeats,
      coalitionStr: govNames
    });
    if (el.history.length > 10) el.history.length = 10;
    el.active = false;

    const pm = world.npcById[world.parliament.pmNpcId];
    TH26.addChronicle(
      world, 'ELECTION',
      `ผลเลือกตั้งครั้งที่ ${el.electionNo}: ${lead.name} คว้า ${lead.totalSeats} ที่นั่ง จัดตั้งรัฐบาล ${world.parliament.govSeats} เสียง`,
      `พรรคร่วมรัฐบาล: ${govNames} | นายกรัฐมนตรี: ${pm ? pm.name : '-'} | ฝ่ายค้าน ${world.parliament.oppSeats} เสียง`,
      pm ? pm.id : null, 'headline',
      `บัตร 2 ใบ + อิทธิพลบ้านใหญ่ 77 จังหวัด (${el.reasonTh})`
    );
    world.bus.emit('ELECTION_COMPLETED', world, { lead, govSeats: world.parliament.govSeats }, rng);
    world.bus.emit('GOVERNMENT_CHANGED', world, {
      pmNpcId: world.parliament.pmNpcId,
      pmPartyId: world.parliament.pmPartyId,
      reason: 'GENERAL_ELECTION'
    }, rng);
    if (TH26.FactionsPromises) TH26.FactionsPromises.onGovernmentChanged(world, rng);
    pruneInactiveNpcs(world, true);
  }

  function runLocalExecutiveElections(world, rng) {
    const activeParties = world.parties.filter((p) => p.active);
    if (!activeParties.length) return;
    const conLoc = world.constitution || {};
    const govMode = conLoc.electedGovernorMode || 'NONE';
    const tier1Set = (TH26.ConstitutionalPolitics && TH26.ConstitutionalPolitics.TIER1_GOVERNOR_PROVINCES) || new Set();
    const usedNames = new Set(world.npcs.map((n) => n.name));
    const activeLeaderIds = new Set(activeParties.map((p) => p.leaderId));
    const cabIds = new Set((world.parliament.cabinet || []).map((c) => c && c.ministerId).filter(Boolean));
    const spawnLocalWinner = (oldNpc, prefix, roleType, roleTitle, retiredPrefix, ageMin, ageMax, provId, winnerParty, appointerBy, processTh) => {
      if (oldNpc && oldNpc.alive && !oldNpc.retired && oldNpc.id !== world.parliament.pmNpcId && !activeLeaderIds.has(oldNpc.id) && !cabIds.has(oldNpc.id)) {
        oldNpc.retired = true;
        oldNpc.roleTitle = retiredPrefix;
      }
      const nm = TH26.genThaiName(rng, null, usedNames);
      const rep = {
        id: TH26.nextNpcId ? TH26.nextNpcId(world, prefix) : (prefix + '_' + world.tick + '_' + provId),
        name: nm.name,
        gender: nm.gender,
        age: rng.int(ageMin, ageMax),
        alive: true,
        roleType,
        roleTitle,
        partyId: winnerParty.id,
        provinceId: provId,
        mind: TH26.Mind.createMind(rng, rng.pick(['BAAN_YAI', 'POPULIST', 'TECHNOCRAT', 'REFORMER', 'TYCOON']), winnerParty.ideology6),
        humanThought: `ได้รับเลือกตั้งเข้าดำรงตำแหน่ง${roleTitle}`
      };
      if (TH26.CIVIL_SERVICE_GRADES) rep.civilGrade = Object.assign({ key: 'POLITICAL' }, TH26.CIVIL_SERVICE_GRADES.POLITICAL);
      if (TH26.assignNetworkTag) TH26.assignNetworkTag(rep, rng);
      rep.appointment = TH26.makeAppMeta
        ? TH26.makeAppMeta(appointerBy, processTh, 4, world.tick, null, 'เลือกตั้งโดยตรง')
        : { method: 'ELECTED', appointedBy: appointerBy, termYears: 4, termEndTick: world.tick + 1460 };
      world.npcs.push(rep);
      world.npcById[rep.id] = rep;
      return rep;
    };

    let changed = 0;
    let electedGovCount = 0;
    let needCabRealloc = false;
    for (let i = 0; i < world.provinces.length; i++) {
      const pr = world.provinces[i];
      const hasElectedGov = !pr.isSpecial && (govMode === 'ALL_76' || (govMode === 'TIER1_15' && tier1Set.has(pr.id)));
      const curPartyId = pr.isSpecial
        ? (world.npcById[pr.governorId] ? world.npcById[pr.governorId].partyId : null)
        : pr.paoPartyId;
      let winnerP = activeParties[0];
      let bestScore = -1e9;
      for (let j = 0; j < activeParties.length; j++) {
        const p = activeParties[j];
        const popW = (p.popularity || 10) * (pr.isSpecial ? 1.15 : 0.82);
        const incW = (curPartyId === p.id) ? ((pr.approval || 50) > 48 ? 10 : 3) : 0;
        const clanW = (!pr.isSpecial && pr.clan && pr.clan.partyId === p.id) ? (pr.clan.power * 0.34) : 0;
        const sc = popW + incW + clanW + rng.gaussian(0, 11.5);
        if (sc > bestScore) { bestScore = sc; winnerP = p; }
      }
      if (winnerP.id !== curPartyId) {
        if (pr.isSpecial) {
          const oldGov = world.npcById[pr.governorId];
          const rep = spawnLocalWinner(
            oldGov, 'NPC_BKKGOV', 'GOVERNOR',
            'ผู้ว่าราชการกรุงเทพมหานคร (เลือกตั้ง)', 'อดีตผู้ว่าราชการกรุงเทพมหานคร',
            44, 58, pr.id, winnerP,
            'ประชาชนชาวกรุงเทพมหานครเลือกตั้งโดยตรง', 'ผู้บริหารท้องถิ่นรูปแบบพิเศษ (ไม่มีซี วาระ 4 ปี)'
          );
          pr.governorId = rep.id;
          pr.governorName = rep.name;
          if (pr.clan && oldGov && pr.clan.headNpcId === oldGov.id) {
            pr.clan.headNpcId = rep.id;
            pr.clan.headName = rep.name;
            pr.clan.partyId = winnerP.id;
          }
        } else {
          const oldPao = world.npcById[pr.paoId];
          const rep = spawnLocalWinner(
            oldPao, 'NPC_PAO_EL', 'PAO',
            `นายก อบจ.${pr.name}`, `อดีตนายก อบจ.${pr.name}`,
            39, 60, pr.id, winnerP,
            `ประชาชนจังหวัด${pr.name}เลือกตั้งโดยตรง`, 'ผู้บริหารองค์กรปกครองส่วนท้องถิ่น (ไม่มีซี วาระ 4 ปี)'
          );
          pr.paoId = rep.id;
          pr.paoName = rep.name;
          pr.paoPartyId = winnerP.id;
          if (pr.clan && oldPao && pr.clan.headNpcId === oldPao.id) {
            pr.clan.headNpcId = rep.id;
            pr.clan.headName = rep.name;
            pr.clan.partyId = winnerP.id;
          } else if (pr.clan && pr.clan.partyId !== winnerP.id && rng.chance(0.35)) {
            pr.clan.partyId = winnerP.id;
            const head = world.npcById[pr.clan.headNpcId];
            if (head && head.id !== world.parliament.pmNpcId && !activeLeaderIds.has(head.id)) {
              head.partyId = winnerP.id;
              if (cabIds.has(head.id)) {
                needCabRealloc = true;
              }
            }
          }
        }
        changed++;
      }
      // R1-12 & R1-19: Apply direct governor election to ALL eligible provinces (replace incumbent when civil-service or party flipped!)
      if (hasElectedGov) {
        const gov = world.npcById[pr.governorId];
        if (!gov || !gov.partyId || gov.partyId !== winnerP.id) {
          const repGov = spawnLocalWinner(
            gov, 'NPC_ELGOV', 'GOVERNOR',
            `ผู้ว่าราชการจังหวัด${pr.name} (เลือกตั้งโดยตรง)`, `อดีตผู้ว่าราชการจังหวัด${pr.name}`,
            42, 58, pr.id, winnerP,
            `ประชาชนจังหวัด${pr.name}เลือกตั้งโดยตรง`, 'ผู้ว่าราชการจังหวัดที่มาจากการเลือกตั้งโดยตรงตามรัฐธรรมนูญ (วาระ 4 ปี)'
          );
          pr.governorId = repGov.id;
          pr.governorName = repGov.name;
        } else {
          gov.roleTitle = `ผู้ว่าราชการจังหวัด${pr.name} (เลือกตั้งโดยตรง)`;
          if (TH26.CIVIL_SERVICE_GRADES) {
            gov.civilGrade = Object.assign({ key: 'POLITICAL' }, TH26.CIVIL_SERVICE_GRADES.POLITICAL);
          }
          gov.appointment = TH26.makeAppMeta
            ? TH26.makeAppMeta(`ประชาชนจังหวัด${pr.name}เลือกตั้งโดยตรง`, 'ผู้ว่าราชการจังหวัดที่มาจากการเลือกตั้งโดยตรงตามรัฐธรรมนูญ (วาระ 4 ปี)', 4, world.tick, null, 'เลือกตั้งโดยตรง')
            : { method: 'ELECTED', appointedBy: `ประชาชนจังหวัด${pr.name}เลือกตั้งโดยตรง`, termYears: 4, termEndTick: world.tick + 1460 };
        }
        electedGovCount++;
      }
    }
    if (needCabRealloc && TH26.allocateCabinet) TH26.allocateCabinet(world, rng);
    // CLU-02: Pattaya Mayor (เมืองพัทยา — องค์กรปกครองส่วนท้องถิ่นรูปแบบพิเศษ) election alongside PAO/BKK!
    let pattayaNote = '';
    if (world.clusters && world.clusters.pattayaMayorId) {
      const cbi = world.provinceById.CBI;
      const oldMayor = world.npcById[world.clusters.pattayaMayorId];
      const patWinner = cbi && cbi.paoPartyId
        ? (activeParties.find((p) => p.id === cbi.paoPartyId) || rng.pick(activeParties))
        : rng.pick(activeParties);
      if (oldMayor && (oldMayor.age >= 64 || rng.chance(0.45))) {
        oldMayor.retired = true;
        oldMayor.roleTitle = 'อดีตนายกเมืองพัทยา';
        const nm = TH26.genThaiName(rng, null, usedNames);
        const newMayor = {
          id: TH26.nextNpcId ? TH26.nextNpcId(world, 'NPC_PATTAYA') : ('NPC_PATTAYA_' + world.tick),
          name: nm.name, gender: nm.gender, age: rng.int(40, 56),
          alive: true, roleType: 'LOCAL_EXEC', roleTitle: 'นายกเมืองพัทยา (อปท. พิเศษ)',
          partyId: patWinner.id, provinceId: 'CBI',
          mind: TH26.Mind.createMind(rng, rng.pick(['BAAN_YAI', 'TYCOON', 'TECHNOCRAT'])),
          humanThought: 'ผลักดันเมืองพัทยาสู่ศูนย์กลางท่องเที่ยวและเศรษฐกิจ EEC'
        };
        if (TH26.CIVIL_SERVICE_GRADES) newMayor.civilGrade = Object.assign({ key: 'POLITICAL' }, TH26.CIVIL_SERVICE_GRADES.POLITICAL);
        if (TH26.assignNetworkTag) TH26.assignNetworkTag(newMayor, rng);
        if (TH26.makeAppMeta) newMayor.appointment = TH26.makeAppMeta('ประชาชนเมืองพัทยาเลือกตั้งโดยตรง', 'ผู้บริหารองค์กรปกครองส่วนท้องถิ่นรูปแบบพิเศษ (วาระ 4 ปี)', 4, world.tick, null, 'เลือกตั้งโดยตรง');
        world.npcs.push(newMayor);
        world.npcById[newMayor.id] = newMayor;
        world.clusters.pattayaMayorId = newMayor.id;
        world.clusters.pattayaMayorName = newMayor.name;
        pattayaNote = ` | เมืองพัทยาได้นายกคนใหม่: ${newMayor.name}`;
      } else if (oldMayor) {
        oldMayor.partyId = patWinner.id;
        pattayaNote = ` | นายกเมืองพัทยา ${oldMayor.name} รักษาแชมป์สำเร็จ`;
      }
    }
    TH26.addChronicle(
      world, 'ELECTION',
      `ศึกเลือกตั้งท้องถิ่น (นายก อบจ. 76 จังหวัด, ผู้ว่าฯ กทม.${govMode !== 'NONE' ? ` & ผู้ว่าฯ เลือกตั้ง ${govMode === 'ALL_76' ? '76 จว.' : '15 จว.'}` : ''} & พัทยา): เปลี่ยนขั้ว ${changed} จังหวัด`,
      `ผลเลือกตั้งท้องถิ่นสะท้อนพลังบ้านใหญ่และกระแสพรรคการเมืองในพื้นที่${pattayaNote} ส่งผลต่อฐานเสียงเลือกตั้งใหญ่รอบถัดไป`,
      null, 'major', 'ครบวาระผู้บริหารท้องถิ่น 4 ปี'
    );
    pruneInactiveNpcs(world, true);
  }

  TH26.MANIFESTO_POOL = MANIFESTO_POOL;
  TH26.startElectionCampaign = startElectionCampaign;
  TH26.stepElectionDaily = stepElectionDaily;
  TH26.pruneInactiveNpcs = pruneInactiveNpcs;
  TH26.runLocalExecutiveElections = runLocalExecutiveElections;
  TH26.resolveElectionDay = resolveElectionDay;
})(typeof window !== 'undefined' ? window : globalThis);
