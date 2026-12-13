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
    for (let i = 0; i < world.parties.length; i++) {
      const p = world.parties[i];
      if (!p.active) continue;
      const scored = MANIFESTO_POOL.map((m) => {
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
      // Break 94% incumbent lock-in: incumbent faces fatigue & accountability for scandals/low approval
      const incEffect = p.inGovernment
        ? ((world.society.overallApproval - 53) * 0.35 - world.corruption.activeCases.length * 2.2 - (p.termsInGov || 0) * 1.8)
        : (2.2 + Math.max(0, 52 - world.society.overallApproval) * 0.14);
      const fundBoost = Math.min(4.5, (p.fundsM || 20) * 0.015);
      // Mean-revert extreme runaway party share so ENP stays healthy
      const basePop = p.popularity * 0.65 + (100 / Math.max(4, activeParties.length)) * 0.35;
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
      if (termAge >= 1460) {
        startElectionCampaign(world, rng, 'ครบวาระสภาผู้แทนราษฎร 4 ปี');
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
    if (!force && world.npcs.length < 850) return;
    const protectedIds = new Set(world.watchlist.npcIds || []);
    for (let i = 0; i < world.constituencies.length; i++) protectedIds.add(world.constituencies[i].mpId);
    for (let i = 0; i < world.parties.length; i++) if (world.parties[i].active) protectedIds.add(world.parties[i].leaderId);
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
      if (sp) { if (sp.houseSpeakerId) protectedIds.add(sp.houseSpeakerId); protectedIds.add(sp.senateSpeakerId); if (sp.oppLeaderId) protectedIds.add(sp.oppLeaderId); }
      for (let i = 0; i < (world.pillars.bureaucrats || []).length; i++) protectedIds.add(world.pillars.bureaucrats[i].npcId);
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
    for (let i = 0; i < world.npcs.length; i++) {
      const n = world.npcs[i];
      const rt = n.roleTitle || '';
      const isInactiveRole = rt.startsWith('อดีต') || rt.startsWith('สมาชิกพรรค') ||
        rt.startsWith('ผู้ตรวจราชการกระทรวงมหาดไทย') || rt.startsWith('ที่ปรึกษาพิเศษประจำสำนักนายกรัฐมนตรี') ||
        rt.startsWith('วางมือ') || rt.startsWith('ถึงแก่อนิจกรรม');
      if (protectedIds.has(n.id) || (n.alive && !n.retired && !isInactiveRole)) {
        kept.push(n);
      }
    }
    world.npcs = kept;
    world.npcById = Object.create(null);
    for (let i = 0; i < kept.length; i++) world.npcById[kept[i].id] = kept[i];

    // Scrub dangling relations and memory targetIds pointing to pruned NPCs (0% dangling!)
    for (let i = 0; i < kept.length; i++) {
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

    // 1. Party-List 100 Seats (National ideological/manifesto ballot — distinct from constituency!)
    let plRemaining = 100;
    const mediaNoise = (100 - (world.society.media.mediaTrust || 60)) * 0.04;
    const plTemp = activeParties.map((p) => {
      const manBonus = computeManifestoScore(world, p) * 0.35;
      const share = Math.max(0.5, (el.polls[p.id] || 2) + manBonus + rng.gaussian(0, 1.8 + mediaNoise));
      return { p, share };
    });
    const plSum = plTemp.reduce((s, x) => s + x.share, 0);
    for (let i = 0; i < plTemp.length; i++) {
      const seats = Math.floor((plTemp[i].share / plSum) * 100);
      plTemp[i].p.partyListSeats = seats;
      plTemp[i].rem = (plTemp[i].share / plSum) * 100 - seats;
      plRemaining -= seats;
    }
    plTemp.sort((a, b) => b.rem - a.rem);
    for (let i = 0; i < plRemaining && i < plTemp.length; i++) {
      plTemp[i].p.partyListSeats++;
    }

    // 2. Constituency 400 Seats across 77 provinces (Split-ticket: Clan + PAO + Local Rally + Local Economy + Poll)
    const activeLeaderIds = new Set(activeParties.map((p) => p.leaderId));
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
        const paoBonus = prov && prov.paoPartyId === p.id ? 4.5 : 0;
        const ldr = world.npcById[p.leaderId];
        const isBaanYaiParty = ldr && ldr.mind && ldr.mind.preset === 'BAAN_YAI';
        const clanBonus = prov && prov.clan && prov.clan.partyId === p.id ? (prov.clan.power * (isBaanYaiParty ? 0.22 : 0.16)) : 0;
        const rallyBonus = (el.provBoosts && el.provBoosts[`${seat.provinceId}_${p.id}`]) || 0;
        const score = pollBase * 0.96 + incumbentBonus + paoBonus + clanBonus + rallyBonus + rng.gaussian(0, 7.6);
        if (score > bestVal) {
          bestVal = score;
          bestP = p;
        }
      }
      if (seat.partyId !== bestP.id) {
        const oldMp = world.npcById[seat.mpId];
        if (oldMp && !activeLeaderIds.has(oldMp.id) && oldMp.alive) {
          oldMp.roleTitle = 'อดีต สส.';
        }
        seat.partyId = bestP.id;
        const nm = TH26.genThaiName(rng, null, usedNames);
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
        world.npcs.push(newMp);
        world.npcById[newMp.id] = newMp;
        seat.mpId = newMp.id;
        seat.mpName = newMp.name;
      }
    }

    // Update popularity, dissolve dead micro-parties, and recount
    for (let i = 0; i < activeParties.length; i++) {
      const p = activeParties[i];
      p.popularity = el.polls[p.id] || 5;
      p.prevInGov = p.inGovernment;
      p.inGovernment = false;
    }
    TH26.recountSeats(world);

    for (let i = 0; i < activeParties.length; i++) {
      const p = activeParties[i];
      if (p.totalSeats <= 3 && p.popularity < 4.5) {
        p.zeroSeatStreak = (p.zeroSeatStreak || 0) + 1;
        if (p.zeroSeatStreak >= 2 && activeParties.filter((x) => x.active).length > 5) {
          p.active = false;
          TH26.addChronicle(world, 'POLITICS', `${p.name} ประกาศยุติบทบาท/ยุบรวมพรรคหลังได้ สส. ต่ำกว่าเกณฑ์ 2 สมัยติด`, `คะแนนนิยมต่ำกว่าเกณฑ์ต่อเนื่อง กรรมการบริหารพรรคลงมติยุบเลิกกิจการ`, p.leaderId, 'minor', 'ได้ สส. ต่ำกว่าเกณฑ์ 2 สมัยติดต่อกัน');
        }
      } else {
        p.zeroSeatStreak = 0;
      }
    }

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

    let lead = ranked[0];
    let attempt = tryFormCoalition(ranked[0], ranked.slice(1));
    let runnerUpTookOver = false;
    if (attempt.seats < 251 && ranked.length >= 2) {
      // #2 forms rival coalition WITHOUT pulling #1 back in (2566 scenario!)
      const alt = tryFormCoalition(ranked[1], ranked.slice(2));
      if (alt.seats >= 251) {
        attempt = alt;
        lead = ranked[1];
        runnerUpTookOver = true;
      } else {
        // Fallback: relax red-line to form broadest coalition
        attempt.team = [ranked[0]];
        attempt.seats = ranked[0].totalSeats;
        for (let i = 1; i < ranked.length && attempt.seats < 270; i++) {
          attempt.team.push(ranked[i]);
          attempt.seats += ranked[i].totalSeats;
        }
      }
    }
    for (let i = 0; i < attempt.team.length; i++) attempt.team[i].inGovernment = true;
    if (runnerUpTookOver) {
      TH26.addChronicle(
        world, 'POLITICS',
        `พลิกล็อกตั้งรัฐบาล! ${ranked[0].name} (อันดับ 1) ตั้งรัฐบาลไม่ได้ — ${lead.name} จับขั้วพลิกเกม!`,
        `พรรคอันดับ 1 ไม่สามารถรวมเสียงเกิน 251 ได้เนื่องจากเส้นแดงอุดมการณ์ ทำให้พรรคอันดับ 2 (${lead.name}) เป็นแกนนำจัดตั้งรัฐบาลผสม ${attempt.seats} เสียงแทน`,
        lead.leaderId, 'headline', 'เส้นแดงอุดมการณ์และความเข้ากันได้ของพรรคร่วม'
      );
    }

    // Track consecutive government terms for natural incumbency fatigue
    for (let i = 0; i < world.parties.length; i++) {
      const p = world.parties[i];
      if (!p.active) continue;
      p.termsInGov = p.inGovernment ? ((p.prevInGov ? (p.termsInGov || 1) : 0) + 1) : 0;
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
  }

  function runLocalExecutiveElections(world, rng) {
    const activeParties = world.parties.filter((p) => p.active);
    if (!activeParties.length) return;
    let changed = 0;
    for (let i = 0; i < world.provinces.length; i++) {
      const pr = world.provinces[i];
      if (rng.chance(0.32)) {
        const winnerP = rng.pick(activeParties);
        if (pr.isSpecial) {
          const gov = world.npcById[pr.governorId];
          if (gov) gov.partyId = winnerP.id;
        } else {
          pr.paoPartyId = winnerP.id;
          const pao = world.npcById[pr.paoId];
          if (pao) pao.partyId = winnerP.id;
          if (pr.clan && rng.chance(0.45)) pr.clan.partyId = winnerP.id;
        }
        changed++;
      }
    }
    TH26.addChronicle(
      world, 'ELECTION',
      `ศึกเลือกตั้งท้องถิ่น (นายก อบจ. 76 จังหวัด & ผู้ว่าฯ กทม.): เปลี่ยนขั้ว ${changed} จังหวัด`,
      `ผลเลือกตั้งระดับท้องถิ่นปรับสมดุลฐานเสียงและเครือข่ายบ้านใหญ่ทั่วประเทศ ส่งผลโดยตรงต่อศึกเลือกตั้งใหญ่รอบถัดไป`,
      null, 'major', 'ครบวาระผู้บริหารท้องถิ่น 4 ปี'
    );
  }

  TH26.MANIFESTO_POOL = MANIFESTO_POOL;
  TH26.startElectionCampaign = startElectionCampaign;
  TH26.stepElectionDaily = stepElectionDaily;
  TH26.pruneInactiveNpcs = pruneInactiveNpcs;
})(typeof window !== 'undefined' ? window : globalThis);
