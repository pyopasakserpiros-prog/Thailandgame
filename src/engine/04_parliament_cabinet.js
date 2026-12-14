// ============================================================================
// 04_parliament_cabinet.js — 500 MPs, 200 Senators, 20 Ministries, Annual Budget,
// M.151 No-Confidence (with PM target + Coalition Defection), M.152 Debates,
// Provincial Clan (บ้านใหญ่) Defection, Floor-Crossing & By-Elections
// ============================================================================
(function (root) {
  'use strict';

  const TH26 = (root.TH26 = root.TH26 || {});

  // Data-driven Constitution state (2560 baseline — ready for future NPC MP Constitutional Amendment patterns!)
  function createDefaultConstitution() {
    return {
      charterName: 'รัฐธรรมนูญแห่งราชอาณาจักรไทย พ.ศ. 2560',
      charterYearBe: 2560,
      houseTermYears: 4,
      constituencySeats: 400,
      partyListSeats: 100,
      senateSeats: 200,
      senateTermYears: 5,
      senateSelectionMode: 'OCCUPATIONAL_20_GROUPS',
      senateCanVotePm: false,
      senateVetoPower: 'SUSPENSIVE_180D',
      senateOverrideThreshold: 280,
      m151DissolvesHouse: false,
      pmTermLimitYears: 8,
      coalitionDefectorLosesCabinet: true,
      electoralFormula: 'PARALLEL',
      partyListThresholdPct: 0,
      genderQuotaPct: 0,
      digitalVotingEnabled: false,
      electedGovernorMode: 'NONE',
      localFiscalSharePct: 30,
      constructiveM151: false,
      directPmElection: false,
      partyDissolutionRestricted: false,
      parliamentCanImpeachWatchdog: false,
      constitutionalDebtCeilingPct: 70,
      citizenInitiativeEnabled: false,
      amendmentRules: {
        houseMajorityPct: 50,
        senateFloorPct: 33.3,
        oppFloorPct: 20,
        requireReferendumForCore: true
      },
      activeAmendment: null,
      lastReferendum: null,
      referendumHistory: [],
      amendmentAttempts: [],
      lastAmendmentTick: -999,
      amendmentHistory: []
    };
  }

  function applyConstitutionalAmendment(world, pattern, meta) {
    if (!world) return false;
    if (!world.constitution) world.constitution = createDefaultConstitution();
    if (!pattern || typeof pattern !== 'object') return false;
    const c = world.constitution;
    const changes = pattern.changes || {};
    for (const k in changes) {
      if (Object.prototype.hasOwnProperty.call(changes, k)) {
        const val = changes[k];
        if (val && typeof val === 'object' && !Array.isArray(val) && c[k] && typeof c[k] === 'object' && !Array.isArray(c[k])) {
          c[k] = Object.assign({}, c[k], val);
        } else {
          c[k] = val;
        }
      }
    }
    c.amendmentHistory = c.amendmentHistory || [];
    c.amendmentHistory.unshift({
      tick: world.tick || 0,
      dateTh: TH26.tickToDateObj(world.tick || 0).th,
      patternId: pattern.id || 'CUSTOM_AMEND',
      title: pattern.title || 'แก้ไขเพิ่มเติมรัฐธรรมนูญ',
      proposerId: (meta && meta.proposerId) || null,
      changes: Object.assign({}, changes)
    });
    if (c.amendmentHistory.length > 24) c.amendmentHistory.length = 24;
    return true;
  }

  const BILL_CATALOG = [
    {
      id: 'BUDGET_INFRA',
      title: 'พ.ร.บ. ลงทุนโครงสร้างพื้นฐานและรถไฟทางคู่ภูมิภาค',
      ministry: 'MOT',
      costB: 240,
      axis: { econ: 15, decentral: 35 },
      effects: { devInfra: 2.2, gdpBoost: 0.35, debtDelta: 0.65, corruptionSurface: 0.72 },
      groupImpact: { labor: 4, tycoon: 5, sme: 3, youth: 2 }
    },
    {
      id: 'MIN_WAGE_HIKE',
      title: 'พ.ร.บ. ปรับขึ้นค่าแรงขั้นต่ำและคุ้มครองแรงงาน',
      ministry: 'MOL',
      costB: 45,
      axis: { econ: -40, welfare: 50 },
      effects: { inflationDelta: 0.30, smeStress: 4.5, hhDebtDelta: -0.45 },
      groupImpact: { labor: 9, farmer: 2, sme: -6, tycoon: -4, middle: -2 }
    },
    {
      id: 'CLEAN_AIR_ACT',
      oneTime: true,
      title: 'พ.ร.บ. บริหารจัดการเพื่ออากาศสะอาด (แก้ PM2.5)',
      ministry: 'MNRE',
      costB: 65,
      axis: { social: 45, welfare: 30 },
      effects: { devClimate: 2.8, pm25Reduction: 10, agriCost: 2.5 },
      groupImpact: { youth: 7, middle: 6, elderly: 4, farmer: -4, tycoon: -3 }
    },
    {
      id: 'SME_CREDIT_RELIEF',
      title: 'พ.ร.บ. กองทุนค้ำประกันสินเชื่อ SME และคุมสินค้านำเข้า',
      ministry: 'MOC',
      costB: 110,
      axis: { econ: -15, national: 35 },
      effects: { smeHealthBoost: 5.5, gdpBoost: 0.25, debtDelta: 0.35 },
      groupImpact: { sme: 9, middle: 2, tycoon: -2 }
    },
    {
      id: 'EDU_TECH_REFORM',
      title: 'พ.ร.บ. ปฏิรูปการศึกษาอาชีวะและศูนย์พัฒนา S-Curve/AI',
      ministry: 'MOE',
      costB: 150,
      axis: { social: 30, econ: 25 },
      effects: { devEdu: 2.6, devIndustry: 2.2, debtDelta: 0.45 },
      groupImpact: { youth: 8, middle: 4, tycoon: 4, bureaucrat: -3 }
    },
    {
      id: 'ENERGY_LIBERAL',
      oneTime: true,
      title: 'พ.ร.บ. เปิดเสรีโครงสร้างค่าไฟฟ้าและโซลาร์ประชาชน',
      ministry: 'MOEN',
      costB: 55,
      axis: { econ: 20, decentral: 40 },
      effects: { inflationDelta: -0.28, smeHealthBoost: 4.0, devClimate: 1.8 },
      groupImpact: { middle: 6, sme: 6, labor: 4, tycoon: -7 }
    },
    {
      id: 'AGING_WELFARE',
      title: 'พ.ร.บ. เพิ่มเบี้ยยังชีพผู้สูงอายุและโรงพยาบาลชุมชน',
      ministry: 'MOPH',
      costB: 195,
      axis: { welfare: 65, econ: -25 },
      effects: { devHealth: 2.8, debtDelta: 0.65, hhDebtDelta: -0.35 },
      groupImpact: { elderly: 10, farmer: 4, labor: 3, middle: -2, tycoon: -3 }
    },
    {
      id: 'LOCAL_DECENTRAL',
      oneTime: true,
      title: 'พ.ร.บ. กระจายอำนาจการคลังและงบประมาณสู่ อบจ.',
      ministry: 'MOI',
      costB: 130,
      axis: { decentral: 75, authority: -40 },
      effects: { devInfra: 1.5, corruptionSurface: 0.45 },
      groupImpact: { farmer: 5, youth: 5, sme: 4, bureaucrat: -7 }
    },
    {
      id: 'AGRI_PRICE_SUPPORT',
      title: 'พ.ร.บ. ประกันรายได้พืชเศรษฐกิจและจัดการน้ำลุ่มน้ำหลัก',
      ministry: 'MOAC',
      costB: 185,
      axis: { welfare: 40, econ: -20 },
      effects: { devClimate: 1.5, debtDelta: 0.60, corruptionSurface: 0.55 },
      groupImpact: { farmer: 10, middle: -2, tycoon: 1 }
    },
    {
      id: 'ANTI_CORRUPT_OPEN',
      oneTime: true,
      title: 'พ.ร.บ. เปิดเผยสัญญาสัมปทานและจัดซื้อจัดจ้างเรียลไทม์',
      ministry: 'MOJ',
      costB: 25,
      axis: { social: 50, authority: -20 },
      effects: { corruptionDeterrence: 8 },
      groupImpact: { youth: 7, middle: 7, sme: 4, tycoon: -5, bureaucrat: -4 }
    }
  ];

  const ANNUAL_BUDGET_BILL = {
    id: 'ANNUAL_BUDGET',
    title: 'พ.ร.บ. งบประมาณรายจ่ายประจำปีงบประมาณ',
    ministry: 'MOF',
    costB: 3600,
    isMoneyBill: true,
    axis: { econ: 5, welfare: 15 },
    effects: { devInfra: 1.2, devHealth: 1.0, devEdu: 1.0, gdpBoost: 0.30, debtDelta: 0.55, corruptionSurface: 0.65 },
    groupImpact: { bureaucrat: 5, farmer: 3, labor: 3, sme: 2 }
  };

  function recountSeats(world) {
    const constCounts = Object.create(null);
    for (let i = 0; i < world.parties.length; i++) {
      constCounts[world.parties[i].id] = 0;
    }
    for (let i = 0; i < world.constituencies.length; i++) {
      const c = world.constituencies[i];
      if (constCounts[c.partyId] !== undefined) {
        constCounts[c.partyId]++;
      }
    }
    for (let i = 0; i < world.parties.length; i++) {
      const p = world.parties[i];
      p.constituencySeats = constCounts[p.id] || 0;
      p.totalSeats = p.constituencySeats + (p.partyListSeats || 0);
    }
    let govSeats = 0;
    let oppSeats = 0;
    for (let i = 0; i < world.parties.length; i++) {
      const p = world.parties[i];
      if (!p.active) continue;
      if (p.inGovernment) govSeats += p.totalSeats;
      else oppSeats += p.totalSeats;
    }
    world.parliament.govSeats = govSeats;
    world.parliament.oppSeats = oppSeats;
    world.parliament.totalSeats = govSeats + oppSeats;
  }

  function restoreBaseRoleTitle(world, npc) {
    if (!npc || !npc.alive || npc.retired) return;
    if (npc.disqualified) {
      npc.roleTitle = 'อดีตนักการเมือง (ถูกตัดสิทธิ์)';
      return;
    }
    const ledP = world.parties.find((p) => p.active && p.leaderId === npc.id);
    if (ledP) {
      npc.roleTitle = `หัวหน้า${ledP.name}`;
      return;
    }
    const seat = world.constituencies.find((c) => c.mpId === npc.id);
    if (seat) {
      npc.roleTitle = `สส.${seat.provinceName} เขต ${seat.districtNo}`;
      return;
    }
    if (npc.roleType === 'TECHNOCRAT_MIN') {
      npc.roleTitle = 'นักวิชาการ/เทคโนแครตอิสระ';
    } else if (npc.roleType === 'MP') {
      npc.roleTitle = 'สมาชิกพรรค/อดีต สส.';
    }
  }

  const NON_PARLIAMENTARY_ROLES = new Set([
    'PAO', 'GOVERNOR', 'LOCAL_EXEC', 'WATCHDOG', 'JUDICIARY', 'JUDGE',
    'SECURITY', 'MILITARY', 'BOT_REG', 'BUREAUCRAT', 'SPEAKER', 'SENATOR'
  ]);

  function isNonParliamentaryRole(world, npc) {
    if (!npc) return true;
    if (NON_PARLIAMENTARY_ROLES.has(npc.roleType)) return true;
    if (world && world.clusters && world.clusters.pattayaMayorId === npc.id) return true;
    const spk = world && world.pillars && world.pillars.speakers;
    if (spk && (spk.houseSpeakerId === npc.id || spk.senateSpeakerId === npc.id)) return true;
    if (world && Array.isArray(world.provinces)) {
      for (let i = 0; i < world.provinces.length; i++) {
        const pr = world.provinces[i];
        if (pr && (pr.governorId === npc.id || pr.paoId === npc.id)) return true;
      }
    }
    return false;
  }

  function allocateCabinet(world, rng, forcedLeadPartyId) {
    // 1. Cleanly restore previous ministers' roleTitles & preserve scandalHeat for continuing ministers (Trap #10)
    const oldCab = world.parliament.cabinet || [];
    const prevScandalByMinistry = Object.create(null);
    for (let i = 0; i < oldCab.length; i++) {
      const oc = oldCab[i];
      if (oc && oc.ministryId && oc.ministerId) {
        prevScandalByMinistry[oc.ministryId] = { ministerId: oc.ministerId, scandalHeat: oc.scandalHeat || 0 };
      }
      const oldMin = world.npcById[oc.ministerId];
      if (oldMin) restoreBaseRoleTitle(world, oldMin);
    }

    const govParties = world.parties.filter((p) => p.active && p.inGovernment).sort((a, b) => b.totalSeats - a.totalSeats);
    if (!govParties.length) return;
    const prefId = forcedLeadPartyId || world.parliament.coalitionLeadPartyId;
    const leadParty = (prefId && govParties.find((p) => p.id === prefId)) || govParties[0];
    world.parliament.coalitionLeadPartyId = leadParty.id;

    // Ensure PM candidate is alive, not disqualified, not banned, not non-parliamentary, and has not hit pmTermLimitYears
    const isBanned = (n) => !!(n && n.ministerBanUntilTick && world.tick < n.ministerBanUntilTick);
    let pmNpc = world.npcById[leadParty.leaderId];
    if (!pmNpc || !pmNpc.alive || pmNpc.disqualified || pmNpc.retired || pmNpc.pmTermLimitReached || isBanned(pmNpc) || pmNpc.partyId !== leadParty.id || isNonParliamentaryRole(world, pmNpc)) {
      const govPartyIds = new Set(govParties.map((p) => p.id));
      let alt = world.npcs
        .filter((n) => n.alive && !n.disqualified && !n.retired && !n.pmTermLimitReached && !isBanned(n) && n.partyId === leadParty.id && !isNonParliamentaryRole(world, n))
        .sort((a, b) => TH26.Mind.deriveFacets(b).competence - TH26.Mind.deriveFacets(a).competence)[0];
      if (!alt) {
        alt = world.npcs
          .filter((n) => n.alive && !n.disqualified && !n.retired && !n.pmTermLimitReached && !isBanned(n) && govPartyIds.has(n.partyId) && !isNonParliamentaryRole(world, n))
          .sort((a, b) => TH26.Mind.deriveFacets(b).competence - TH26.Mind.deriveFacets(a).competence)[0];
      }
      if (!alt) {
        const nm = TH26.genThaiName(rng);
        alt = {
          id: TH26.nextNpcId ? TH26.nextNpcId(world, 'NPC_LDR') : ('NPC_LDR_' + world.tick + '_' + rng.int(10, 999)),
          name: nm.name, gender: nm.gender, age: rng.int(42, 60),
          alive: true, roleType: 'LEADER', roleTitle: `หัวหน้า${leadParty.name}`,
          partyId: leadParty.id, provinceId: 'BKK',
          mind: TH26.Mind.createMind(rng, 'REFORMER', leadParty.ideology6),
          humanThought: `ก้าวขึ้นนำ${leadParty.name}ในช่วงเปลี่ยนผ่านทางการเมือง`
        };
        if (TH26.assignNetworkTag) TH26.assignNetworkTag(alt, rng);
        if (TH26.CIVIL_SERVICE_GRADES) alt.civilGrade = Object.assign({ key: 'POLITICAL' }, TH26.CIVIL_SERVICE_GRADES.POLITICAL);
        world.npcs.push(alt);
        world.npcById[alt.id] = alt;
      }
      if (alt) {
        const oldInvalidLeader = !pmNpc || !pmNpc.alive || pmNpc.disqualified || pmNpc.retired || pmNpc.partyId !== leadParty.id || isNonParliamentaryRole(world, pmNpc);
        if (oldInvalidLeader && alt.partyId === leadParty.id) leadParty.leaderId = alt.id;
        pmNpc = alt;
      }
    }

    const prevPmId = world.parliament.pmNpcId;
    const prevPmPartyId = world.parliament.pmPartyId;
    const nextPmId = pmNpc ? pmNpc.id : leadParty.leaderId;
    if (prevPmId && nextPmId && prevPmId !== nextPmId) {
      if (TH26.SpaceCyber && TH26.SpaceCyber.recordPmTerm) {
        const prevPm = world.npcById[prevPmId];
        const prevParty = world.parties.find((p) => p.id === prevPmPartyId) || null;
        const prevLogged = (world.pmHallOfFame || []).filter((h) => h && h.npcId === prevPmId).reduce((s, h) => s + (h.daysServed || 0), 0);
        const cumDays = (world.parliament.pmTermsDays && world.parliament.pmTermsDays[prevPmId]) || 0;
        const stintDays = (typeof world.parliament.pmStintDays === 'number' && world.parliament.pmStintDays > 0)
          ? world.parliament.pmStintDays
          : Math.max(0, cumDays - prevLogged);
        TH26.SpaceCyber.recordPmTerm(world, prevPm, prevParty, stintDays);
      }
      world.parliament.pmStintDays = 0;
      world.parliament.pmStintStartTick = world.tick;
      world.parliament.pmStintNoConfidence = false;
      world.parliament.pmStintMpStart = (world.megaprojects && Array.isArray(world.megaprojects.completed)) ? world.megaprojects.completed.length : 0;
    }
    world.parliament.pmPartyId = leadParty.id;
    world.parliament.pmNpcId = nextPmId;
    if (pmNpc) pmNpc.roleTitle = 'นายกรัฐมนตรี';

    const totalGovSeats = Math.max(1, govParties.reduce((s, p) => s + p.totalSeats, 0));
    // Deterministic Largest-Remainder (Hamilton) proportional allocation for 19 non-PMO ministries
    const nonPmoSlots = TH26.MINISTRIES.length - 1;
    const quotaPlan = govParties.map((p) => {
      const exact = (p.totalSeats / totalGovSeats) * nonPmoSlots;
      return { p, seats: Math.floor(exact), rem: exact - Math.floor(exact) };
    });
    let allocatedSlots = quotaPlan.reduce((s, q) => s + q.seats, 0);
    quotaPlan.sort((a, b) => b.rem - a.rem);
    for (let q = 0; q < quotaPlan.length && allocatedSlots < nonPmoSlots; q++) {
      quotaPlan[q].seats++;
      allocatedSlots++;
    }
    const partyQueue = [];
    const quotaCopy = quotaPlan.map((q) => ({ p: q.p, left: q.seats })).sort((a, b) => (b.p.id === leadParty.id ? 1 : 0) - (a.p.id === leadParty.id ? 1 : 0) || b.p.totalSeats - a.p.totalSeats);
    while (partyQueue.length < nonPmoSlots) {
      let pushed = false;
      for (let q = 0; q < quotaCopy.length && partyQueue.length < nonPmoSlots; q++) {
        if (quotaCopy[q].left > 0) {
          partyQueue.push(quotaCopy[q].p);
          quotaCopy[q].left--;
          pushed = true;
        }
      }
      if (!pushed) partyQueue.push(leadParty);
    }

    const cabinet = [];
    const usedIds = new Set();
    const techMinistries = new Set(['MOF', 'MOPH', 'MFA', 'MDES', 'MHESI']);

    for (let i = 0; i < TH26.MINISTRIES.length; i++) {
      const m = TH26.MINISTRIES[i];

      // FIX P0 #3: PMO (index 0) is ALWAYS led by the Prime Minister so PM is in cabinet & accountable in M.151!
      if (i === 0) {
        if (pmNpc) usedIds.add(pmNpc.id);
        cabinet.push({
          ministryId: m.id,
          ministryName: m.name,
          short: m.short,
          grade: m.grade,
          partyId: leadParty.id,
          ministerId: pmNpc ? pmNpc.id : leadParty.leaderId,
          ministerName: pmNpc ? pmNpc.name : 'รักษาการนายกฯ',
          isPM: true,
          performance: pmNpc ? Math.round(TH26.clamp(45 + TH26.Mind.deriveFacets(pmNpc).competence * 0.45, 35, 92)) : 55,
          scandalHeat: (prevScandalByMinistry[m.id] && prevScandalByMinistry[m.id].ministerId === (pmNpc ? pmNpc.id : leadParty.leaderId)) ? prevScandalByMinistry[m.id].scandalHeat : 0
        });
        continue;
      }

      const chosenParty = partyQueue[i - 1] || leadParty;
      const quotaPct = (world.constitution && world.constitution.genderQuotaPct) ? world.constitution.genderQuotaPct : 0;
      const curCabFemale = cabinet.reduce((s, c) => {
        const cn = c && world.npcById[c.ministerId];
        return s + ((cn && cn.gender === 'F') ? 1 : 0);
      }, 0);
      const quotaFemaleNeed = quotaPct > 0 && (curCabFemale / Math.max(1, cabinet.length)) < (quotaPct / 100);

      // FIX P1 #7 + R1-12: Competence-ranked selection among ACTIVE sitting MPs / party leaders (with gender quota tiebreaker when enacted)
      const sittingMpIds = new Set(world.constituencies.filter((c) => c.partyId === chosenParty.id).map((c) => c.mpId));
      const eligible = world.npcs
        .filter((n) => n.alive && !n.retired && !n.disqualified && !(n.ministerBanUntilTick && world.tick < n.ministerBanUntilTick) && !usedIds.has(n.id) &&
          !isNonParliamentaryRole(world, n) && n.partyId === chosenParty.id && (n.id === chosenParty.leaderId || sittingMpIds.has(n.id)))
        .sort((a, b) => {
          const sa = TH26.Mind.deriveFacets(a).competence + (a.id === chosenParty.leaderId ? 25 : 0) + (a.mind ? a.mind.traits.ambition * 0.25 : 0) + (quotaFemaleNeed && a.gender === 'F' ? 12 : 0);
          const sb = TH26.Mind.deriveFacets(b).competence + (b.id === chosenParty.leaderId ? 25 : 0) + (b.mind ? b.mind.traits.ambition * 0.25 : 0) + (quotaFemaleNeed && b.gender === 'F' ? 12 : 0);
          return sb - sa;
        });

      let minister = eligible[0] || null;
      // Allow non-MP technocrat minister for key technical ministries if best MP competence < 62 or no MP left
      const spawnTechnocrat = () => {
        const nm = TH26.genThaiName(rng, null, null, quotaFemaleNeed ? 0.68 : undefined);
        const tech = {
          id: TH26.nextNpcId ? TH26.nextNpcId(world, 'NPC_TECH') : ('NPC_TECH_' + world.tick + '_' + i + '_' + rng.int(10, 99)),
          name: nm.name, gender: nm.gender, age: rng.int(44, 63),
          alive: true, roleType: 'TECHNOCRAT_MIN', roleTitle: `รมว.${m.short} (คนนอก)`,
          partyId: chosenParty.id, provinceId: 'BKK',
          mind: TH26.Mind.createMind(rng, 'TECHNOCRAT', chosenParty.ideology6),
          humanThought: `ได้รับเชิญเป็นรัฐมนตรีคนนอกดูแล${m.name}`
        };
        if (TH26.assignNetworkTag) TH26.assignNetworkTag(tech, rng);
        if (TH26.CIVIL_SERVICE_GRADES) tech.civilGrade = Object.assign({ key: 'POLITICAL' }, TH26.CIVIL_SERVICE_GRADES.POLITICAL);
        world.npcs.push(tech);
        world.npcById[tech.id] = tech;
        return tech;
      };
      if ((!minister || (techMinistries.has(m.id) && TH26.Mind.deriveFacets(minister).competence < 62 && rng.chance(0.45)))) {
        const existingTech = world.npcs.find((n) => n.alive && !n.retired && !n.disqualified && !(n.ministerBanUntilTick && world.tick < n.ministerBanUntilTick) && !usedIds.has(n.id) && n.roleType === 'TECHNOCRAT_MIN');
        if (existingTech) {
          existingTech.partyId = chosenParty.id;
          existingTech.provinceId = 'BKK';
          minister = existingTech;
        } else if (world.npcs.length < 1650 || !minister) {
          minister = spawnTechnocrat();
        }
      }

      // NEW-02 / BUG-07: Never seat dead, retired, disqualified, banned, non-parliamentary, or duplicate ministers!
      if (!minister || !minister.alive || minister.retired || minister.disqualified || usedIds.has(minister.id) || isNonParliamentaryRole(world, minister)) {
        const govPartyIds = new Set(govParties.map((p) => p.id));
        const safeCoalitionMp = world.npcs.find((n) => n.alive && !n.retired && !n.disqualified && !(n.ministerBanUntilTick && world.tick < n.ministerBanUntilTick) && !usedIds.has(n.id) && !isNonParliamentaryRole(world, n) && govPartyIds.has(n.partyId) && (n.roleType === 'MP' || n.roleType === 'LEADER'));
        minister = safeCoalitionMp || spawnTechnocrat();
      }
      if (minister) {
        usedIds.add(minister.id);
        if (minister.id !== world.parliament.pmNpcId) {
          minister.roleTitle = minister.roleType === 'TECHNOCRAT_MIN' ? `รมว.${m.short} (คนนอก)` : `รมว.${m.short}`;
        }
      }

      cabinet.push({
        ministryId: m.id,
        ministryName: m.name,
        short: m.short,
        grade: m.grade,
        partyId: (minister && minister.partyId) ? minister.partyId : chosenParty.id,
        ministerId: minister ? minister.id : world.parliament.pmNpcId,
        ministerName: minister ? minister.name : 'รักษาการ',
        isPM: false,
        performance: minister ? Math.round(TH26.clamp(42 + TH26.Mind.deriveFacets(minister).competence * 0.48, 30, 94)) : 55,
        scandalHeat: (prevScandalByMinistry[m.id] && minister && prevScandalByMinistry[m.id].ministerId === minister.id) ? prevScandalByMinistry[m.id].scandalHeat : 0
      });
    }
    world.parliament.cabinet = cabinet;
    if (TH26.syncSpeakersOnly) TH26.syncSpeakersOnly(world);
    if (TH26.FactionsPromises) TH26.FactionsPromises.syncFactionCabinetQuotas(world);
  }

  function stepParliamentWeekly(world, rng) {
    if (world.election.active) return;
    recountSeats(world);

    // 0a. Direct PM Election stability bonus & Watchdog Impeachment mechanism (v0.6.0)
    const conHook = world.constitution || createDefaultConstitution();
    if (conHook.directPmElection && world.parliament.govStability < 72) {
      world.parliament.govStability = TH26.round1(TH26.clamp(world.parliament.govStability + 0.6, 8, 100));
    }
    if (conHook.parliamentCanImpeachWatchdog && world.corruption && Array.isArray(world.corruption.watchdogs) && rng.chance(0.03)) {
      const lowTrustWd = world.corruption.watchdogs.find((w) => w && TH26.finiteNum(w.trust, 60) < 38);
      if (lowTrustWd) {
        const oldChief = world.npcById[lowTrustWd.chiefId];
        if (oldChief && !oldChief.retired) {
          const wdRoleTitle = (TH26.WATCHDOG_CHIEF_TITLES && TH26.WATCHDOG_CHIEF_TITLES[lowTrustWd.id]) || `ประธาน${lowTrustWd.name}`;
          oldChief.retired = true;
          oldChief.roleTitle = `อดีต${wdRoleTitle} (ถูกสภาถอดถอน)`;
          const usedN = new Set(world.npcs.map((n) => n.name));
          const nm = TH26.genThaiName(rng, null, usedN);
          const newChief = {
            id: TH26.nextNpcId ? TH26.nextNpcId(world, 'NPC_WD_IMP') : ('NPC_WD_IMP_' + world.tick),
            name: nm.name, gender: nm.gender, age: rng.int(50, 62),
            alive: true, roleType: 'WATCHDOG', roleTitle: wdRoleTitle,
            partyId: null, provinceId: 'BKK',
            mind: TH26.Mind.createMind(rng, 'WATCHDOG'),
            humanThought: `เข้ารับตำแหน่ง${wdRoleTitle}เพื่อฟื้นฟูความเชื่อมั่น`
          };
          if (TH26.CIVIL_SERVICE_GRADES) newChief.civilGrade = Object.assign({ key: 'INDEPENDENT' }, TH26.CIVIL_SERVICE_GRADES.INDEPENDENT);
          if (TH26.assignNetworkTag) TH26.assignNetworkTag(newChief, rng);
          if (TH26.makeAppMeta) newChief.appointment = TH26.makeAppMeta(lowTrustWd.appointedBy || 'รัฐสภาลงมติสรรหาแทนผู้ถูกถอดถอน', 'แต่งตั้งแทนผู้ดำรงตำแหน่งเดิมที่ถูกสภาถอดถอนตามกลไก Check the Watchdogs', 7, world.tick);
          world.npcs.push(newChief);
          world.npcById[newChief.id] = newChief;
          lowTrustWd.chiefId = newChief.id;
          lowTrustWd.chiefName = newChief.name;
          lowTrustWd.trust = 55;
          TH26.addChronicle(
            world, 'PARLIAMENT',
            `รัฐสภาลงมติ 2 ใน 3 ถอดถอน${wdRoleTitle}! แต่งตั้ง ${newChief.name} แทน`,
            `สภาใช้กลไกถอดถอนองค์กรอิสระตามรัฐธรรมนูญฉบับแก้ไขหลังความเชื่อมั่นตกต่ำกว่าเกณฑ์`,
            newChief.id, 'headline', 'กลไก Check the Watchdogs'
          );
        }
      }
    }

    // 0. Periodic Senate Term Rotation (reads world.constitution.senateTermYears — default 5 years!)
    const conNow = world.constitution || createDefaultConstitution();
    const senateTermDays = Math.max(365, (conNow.senateTermYears || 5) * 365);
    if (!world.parliament.senateTermEndTick) world.parliament.senateTermEndTick = senateTermDays;
    const curSenSeats = typeof conNow.senateSeats === 'number' ? conNow.senateSeats : 200;
    if (world.tick >= world.parliament.senateTermEndTick && curSenSeats > 0) {
      world.parliament.senateTermEndTick = world.tick + senateTermDays;
      const sGroups = world.parliament.senateGroups || [];
      for (let g = 0; g < sGroups.length; g++) {
        if (sGroups[g].ideology6) {
          for (const k in sGroups[g].ideology6) {
            sGroups[g].ideology6[k] = Math.round(TH26.clamp(rng.gaussian(0, 48), -90, 90));
          }
        }
      }
      if (world.pillars && world.pillars.speakers && world.pillars.speakers.senateSpeakerId) {
        const oldSen = world.npcById[world.pillars.speakers.senateSpeakerId];
        if (oldSen) {
          oldSen.retired = true;
          oldSen.roleTitle = 'อดีตประธานวุฒิสภา (ครบวาระ)';
        }
        const usedNames = new Set(world.npcs.map((n) => n.name));
        const nm = TH26.genThaiName(rng, null, usedNames);
        const newSen = {
          id: TH26.nextNpcId ? TH26.nextNpcId(world, 'NPC_SENSPK') : ('NPC_SENSPK_' + world.tick),
          name: nm.name, gender: nm.gender, age: rng.int(52, 64),
          alive: true, roleType: 'SPEAKER', roleTitle: 'ประธานวุฒิสภา (สว. ชุดใหม่)',
          partyId: null, provinceId: 'BKK',
          mind: TH26.Mind.createMind(rng, rng.pick(['BUREAUCRAT', 'WATCHDOG', 'TECHNOCRAT'])),
          humanThought: 'ทำหน้าที่ประธานวุฒิสภาชุดใหม่ตามวาระรัฐธรรมนูญ'
        };
        if (TH26.assignNetworkTag) TH26.assignNetworkTag(newSen, rng);
        if (TH26.CIVIL_SERVICE_GRADES) newSen.civilGrade = Object.assign({ key: 'POLITICAL' }, TH26.CIVIL_SERVICE_GRADES.POLITICAL);
        const senModeTh = (TH26.SENATE_MODE_LABELS_TH && TH26.SENATE_MODE_LABELS_TH[conNow.senateSelectionMode]) || 'ระบบเลือกกันเอง 20 กลุ่มอาชีพ';
        const senSeatsNow = typeof conNow.senateSeats === 'number' ? conNow.senateSeats : 200;
        if (TH26.makeAppMeta) newSen.appointment = TH26.makeAppMeta('สมาชิกวุฒิสภาชุดใหม่ลงมติเลือก', `วาระวุฒิสภา ${conNow.senateTermYears || 5} ปี (${senModeTh})`, conNow.senateTermYears || 5, world.tick);
        world.npcs.push(newSen);
        world.npcById[newSen.id] = newSen;
        world.pillars.speakers.senateSpeakerId = newSen.id;
        world.pillars.speakers.senateSpeakerName = newSen.name;
        TH26.addChronicle(
          world, 'PARLIAMENT',
          `ครบวาระวุฒิสภา ${conNow.senateTermYears || 5} ปี! ได้ สว. ชุดใหม่ ${senSeatsNow} คน — ${newSen.name} นั่งประธานวุฒิสภา`,
          `สว. ชุดใหม่เข้าปฏิบัติหน้าที่ปรับเปลี่ยนสมดุลอุดมการณ์สภาสูงและอำนาจเห็นชอบองค์กรอิสระ`,
          newSen.id, 'headline', `ครบวาระวุฒิสภาตามรัฐธรรมนูญ (${senModeTh})`
        );
      }
    }

    // 1. Active No-Confidence (M.151) vote
    const nc = world.parliament.activeNoConfidence;
    if (nc && world.tick >= nc.voteTick) {
      resolveNoConfidenceVote(world, rng);
      return;
    }

    // 2. Annual Budget Bill in October (once per fiscal year — core confidence pillar!)
    const dt = TH26.tickToDateObj(world.tick);
    if (dt.month === 10 && world.parliament.lastBudgetYear < dt.year) {
      world.parliament.lastBudgetYear = dt.year;
      runBillSession(world, rng, ANNUAL_BUDGET_BILL);
      return;
    }

    // 3. Regular legislation every 28 days (reduced spam vs 21d)
    if (world.tick % 28 === 7) {
      runBillSession(world, rng, null);
    }

    // 4. Opposition M.152 General Debate or M.151 No-Confidence (Human Core driven!)
    if (world.tick % 28 === 14) {
      evaluateOppositionDebate(world, rng);
    }

    // 5. Floor-Crossing (งูเห่า), Provincial Clan (บ้านใหญ่) Defection & New Party Founding
    if (world.tick % 35 === 21) {
      runFloorCrossingAndNewParty(world, rng);
    }
  }

  function runBillSession(world, rng, forcedBill) {
    const govParties = world.parties.filter((p) => p.active && p.inGovernment);
    if (!govParties.length) return;
    const pm = world.npcById[world.parliament.pmNpcId];

    let bill = forcedBill;
    let decisionReason = 'วาระกฎหมายงบประมาณแผ่นดินประจำปี';
    if (!bill) {
      const enacted = new Set(world.parliament.enactedOneTimeBills || []);
      const eligible = BILL_CATALOG.filter((b) => !(b.oneTime && enacted.has(b.id)));
      const poolBills = eligible.length >= 3 ? eligible : BILL_CATALOG;
      const candidates = rng.shuffle(poolBills).slice(0, 3);
      const options = candidates.map((b) => ({
        id: b.id,
        label: b.title,
        baseScore: 34,
        axis: b.axis,
        values: {
          prosperity: b.effects.gdpBoost ? 1.2 : 0.4,
          justice: b.id === 'ANTI_CORRUPT_OPEN' ? 1.5 : 0.4,
          order: b.costB > 200 ? -0.3 : 0.6
        },
        drives: { power: 0.7, purpose: 0.8 },
        risk: b.costB > 180 ? 40 : 18,
        corrupt: b.effects.corruptionSurface ? Math.round(b.effects.corruptionSurface * 40) : 0,
        bill: b
      }));
      const decision = TH26.Mind.evaluateOptions(world, pm, 'LEGISLATION', options, rng);
      bill = decision.chosen.bill;
      decisionReason = decision.reasonTh;
    }

    // House Vote (500 MPs) — Ideology6 + Relation with PM + Coalition Cohesion
    let yesVotes = 0;
    let noVotes = 0;
    for (let i = 0; i < world.parties.length; i++) {
      const p = world.parties[i];
      if (!p.active || p.totalSeats <= 0) continue;
      const leader = world.npcById[p.leaderId];
      let ideoBonus = 0;
      if (bill.axis && p.ideology6) {
        for (const k in bill.axis) ideoBonus += ((p.ideology6[k] || 0) * bill.axis[k]) / 25000;
      }
      let relBonus = 0;
      if (leader && pm && leader.mind && leader.id !== pm.id) {
        const rel = leader.mind.relations.find((r) => r.targetId === pm.id);
        if (rel) relBonus = (rel.trust - rel.grudge) / 1000;
      }
      const baseCohesion = p.inGovernment
        ? (0.87 + ideoBonus + relBonus - (world.parliament.govStability < 40 ? 0.08 : 0))
        : (0.10 + Math.max(0, ideoBonus * 1.4));
      const pYes = Math.round(p.totalSeats * TH26.clamp(baseCohesion + rng.float(-0.06, 0.06), 0.02, 0.99));
      yesVotes += pYes;
      noVotes += (p.totalSeats - pYes);
      if (leader && pm && p.inGovernment && p.id !== world.parliament.pmPartyId) {
        TH26.Mind.updateRelation(leader, pm.id, pm.name, pYes < p.totalSeats * 0.8 ? { trust: -4, grudge: 3 } : { trust: 2 });
      }
    }

    const housePassed = yesVotes > noVotes;
    // Senate (200 Senators) — Money Bills cannot be permanently killed; other bills can be delayed/reconsidered
    let senateApproved = true;
    let senateYes = 0;
    let statusTh = 'ตกในสภา สส.';
    if (housePassed) {
      // Data-driven Constitutional Senate Review (reads world.constitution so future NPC amendments take effect live!)
      const con = world.constitution || createDefaultConstitution();
      const senateCap = typeof con.senateSeats === 'number' ? con.senateSeats : 200;
      const senateMaj = Math.floor(senateCap / 2) + 1;
      const overrideReq = con.senateOverrideThreshold || 300;
      const sGroups = world.parliament.senateGroups || [];
      if (sGroups.length > 0 && senateCap > 0) {
        const seatPerGrp = senateCap / sGroups.length;
        for (let g = 0; g < sGroups.length; g++) {
          const sg = sGroups[g];
          let align = 0;
          if (bill.axis && sg.ideology6) {
            for (const k in bill.axis) align += ((sg.ideology6[k] || 0) * bill.axis[k]) / 5200;
          }
          const grpProb = TH26.clamp(0.52 + align + rng.float(-0.15, 0.15), 0.12, 0.92);
          senateYes += Math.round(seatPerGrp * grpProb);
        }
        senateYes = Math.round(TH26.clamp(senateYes, 0, senateCap));
      } else {
        senateYes = Math.round(senateCap * TH26.clamp(0.50 + rng.float(-0.16, 0.16), 0.20, 0.88));
      }
      if (con.senateVetoPower === 'NONE' || senateCap <= 0) {
        senateApproved = true;
        statusTh = 'ผ่านความเห็นชอบสภาผู้แทนราษฎร';
      } else if (bill.isMoneyBill) {
        senateApproved = true;
        statusTh = senateYes >= senateMaj ? 'ผ่านทั้งสองสภา (งบประมาณประจำปี)' : 'สภา สส. ยืนยันผ่าน (สว. ไม่สามารถยับยั้งร่างงบได้)';
      } else if (senateYes >= senateMaj) {
        senateApproved = true;
        statusTh = 'ผ่านความเห็นชอบทั้งสองสภา';
      } else if (con.senateVetoPower !== 'ABSOLUTE' && yesVotes >= overrideReq) {
        senateApproved = true;
        statusTh = 'วุฒิสภาทักท้วง — สภา สส. ลงมติยืนยันผ่าน';
      } else {
        senateApproved = false;
        world.parliament.senateBlockedBills = (world.parliament.senateBlockedBills || 0) + 1;
        statusTh = 'วุฒิสภา (สว.) ชะลอ/ยับยั้งส่งกลับทบทวน';
      }
    }

    const record = {
      tick: world.tick,
      dateTh: TH26.tickToDateObj(world.tick).th,
      title: bill.title,
      ministry: bill.ministry,
      yesVotes,
      noVotes,
      senateYes,
      passed: housePassed && senateApproved,
      statusTh
    };
    world.parliament.recentBills.unshift(record);
    if (world.parliament.recentBills.length > 20) world.parliament.recentBills.length = 20;

    if (record.passed) {
      if (bill.oneTime) {
        world.parliament.enactedOneTimeBills = world.parliament.enactedOneTimeBills || [];
        if (!world.parliament.enactedOneTimeBills.includes(bill.id)) {
          world.parliament.enactedOneTimeBills.push(bill.id);
        }
      }
      applyBillEffects(world, bill, rng);
      // v0.5.2: Credit governing parties with termAchievementScore so passed laws matter at elections!
      const leadMinCab = (world.parliament.cabinet || []).find((c) => c.ministryId === bill.ministry);
      for (let pi = 0; pi < world.parties.length; pi++) {
        const pt = world.parties[pi];
        if (!pt.active || !pt.inGovernment) continue;
        let credit = bill.isMoneyBill ? 1.2 : 0.65;
        if (leadMinCab && leadMinCab.partyId === pt.id) credit += 0.95;
        if (pt.id === world.parliament.pmPartyId) credit += 0.45;
        pt.termAchievementScore = TH26.round1(TH26.clamp((pt.termAchievementScore || 0) + credit, 0, 25));
      }
      world.bus.emit('BILL_PASSED', world, { bill, record, pm }, rng);
      if (TH26.FactionsPromises) TH26.FactionsPromises.onBillResolved(world, bill, true, false, rng);
      const tier = bill.isMoneyBill ? 'headline' : 'minor';
      const senCap = (world.constitution && typeof world.constitution.senateSeats === 'number') ? world.constitution.senateSeats : 200;
      const senNote = senCap > 0 ? `, สว. ${senateYes}/${senCap}` : '';
      TH26.addChronicle(
        world, 'PARLIAMENT',
        `สภาผ่าน "${bill.title}" (สส. ${yesVotes}-${noVotes}${senNote})`,
        `${statusTh} โดย ${pm ? pm.name : 'นายกรัฐมนตรี'} (${decisionReason}) วงเงิน ${bill.costB} พันล้านบาท`,
        pm ? pm.id : null, tier,
        `เสียงข้างมากในสภา ${yesVotes} เสียง ผ่านวาระ${bill.isMoneyBill ? 'งบประมาณแผ่นดิน' : 'กฎหมายหลัก'}`
      );
    } else {
      const senCap = (world.constitution && typeof world.constitution.senateSeats === 'number') ? world.constitution.senateSeats : 200;
      const tier = bill.isMoneyBill ? 'headline' : 'minor';
      TH26.addChronicle(
        world, 'PARLIAMENT',
        `"${bill.title}" ไม่ผ่านสภา (${statusTh})`,
        `คะแนน สส. ${yesVotes}-${noVotes}${housePassed && senCap > 0 ? ` สว. เห็นชอบ ${senateYes}/${senCap} เสียง` : ''} สะท้อนรอยร้าวในสภา`,
        pm ? pm.id : null, tier,
        !housePassed ? 'เสียงพรรคร่วมแตกแถวหรือไม่เพียงพอ' : 'วุฒิสภาชะลอและสภา สส. เสียงไม่พอลงมติยืนยัน'
      );
      if (TH26.FactionsPromises) TH26.FactionsPromises.onBillResolved(world, bill, false, housePassed && !senateApproved, rng);
      if (!housePassed && bill.isMoneyBill) {
        // Defeating the Annual Budget Bill forces PM resignation / snap election!
        world.parliament.govStability = TH26.clamp(world.parliament.govStability - 25, 5, 100);
        TH26.startElectionCampaign(world, rng, 'รัฐบาลแพ้โหวต พ.ร.บ. งบประมาณประจำปี ประกาศยุบสภา!', true);
      }
    }
  }

  function applyBillEffects(world, bill, rng) {
    const ef = bill.effects || {};
    const eco = world.economy;
    const dev = eco.development;
    if (ef.devInfra) dev.infra = TH26.round1(TH26.clamp(dev.infra + ef.devInfra, 10, 96));
    if (ef.devEdu) dev.education = TH26.round1(TH26.clamp(dev.education + ef.devEdu, 10, 96));
    if (ef.devIndustry) dev.industry = TH26.round1(TH26.clamp(dev.industry + ef.devIndustry, 10, 96));
    if (ef.devHealth) dev.health = TH26.round1(TH26.clamp(dev.health + ef.devHealth, 10, 96));
    if (ef.devClimate) dev.climate = TH26.round1(TH26.clamp(dev.climate + ef.devClimate, 10, 96));
    if (ef.gdpBoost) eco.gdpGrowthPct = TH26.round2(TH26.clamp(eco.gdpGrowthPct + ef.gdpBoost, -5, 7.5));
    if (ef.debtDelta) TH26.addPublicDebtDelta(world, ef.debtDelta);
    if (ef.hhDebtDelta) eco.householdDebtPct = TH26.round1(TH26.clamp(eco.householdDebtPct + ef.hhDebtDelta, 52, 110));
    if (ef.inflationDelta) eco.inflationPct = TH26.round2(TH26.clamp(eco.inflationPct + ef.inflationDelta, -1.5, 10));
    if (ef.smeHealthBoost) eco.smeHealth = TH26.round1(TH26.clamp(eco.smeHealth + ef.smeHealthBoost, 15, 95));
    if (ef.smeStress) eco.smeHealth = TH26.round1(TH26.clamp(eco.smeHealth - ef.smeStress, 15, 95));
    if (ef.corruptionDeterrence) {
      world.corruption.transparencyIndex = TH26.round1(TH26.clamp(world.corruption.transparencyIndex + ef.corruptionDeterrence * 0.45, 15, 88));
    }
    // R2-08: Persistent Clean Air Act PM2.5 reduction & agricultural compliance cost
    if (ef.pm25Reduction && world.climate) {
      world.climate.cleanAirActPassed = true;
      world.climate.structuralPm25Reduction = TH26.round1(TH26.clamp((world.climate.structuralPm25Reduction || 0) + ef.pm25Reduction, 0, 25));
    }
    if (ef.agriCost) {
      eco.inflationPct = TH26.round2(TH26.clamp(eco.inflationPct + ef.agriCost * 0.04, -1.5, 10));
      const crops = world.clusters && world.clusters.crops;
      if (crops && typeof crops === 'object') {
        const cKeys = Object.keys(crops);
        for (let ci = 0; ci < cKeys.length; ci++) {
          const cr = crops[cKeys[ci]];
          if (cr && typeof cr.priceIdx === 'number') {
            cr.priceIdx = TH26.round1(TH26.clamp(cr.priceIdx + ef.agriCost, 62, 165));
          }
        }
      }
    }

    if (bill.groupImpact) {
      for (let i = 0; i < world.society.groups.length; i++) {
        const g = world.society.groups[i];
        if (bill.groupImpact[g.id]) {
          g.approval = TH26.round1(TH26.clamp(g.approval + bill.groupImpact[g.id], 8, 95));
        }
      }
    }

    if (ef.corruptionSurface && TH26.checkProjectKickback) {
      TH26.checkProjectKickback(world, bill, rng);
    }
    if (TH26.applyExtraBillEffects) {
      TH26.applyExtraBillEffects(world, bill);
    }
  }

  function evaluateOppositionDebate(world, rng) {
    const oppParties = world.parties.filter((p) => p.active && !p.inGovernment).sort((a, b) => b.totalSeats - a.totalSeats);
    if (!oppParties.length) return;
    const oppTotal = world.parliament.oppSeats;
    const oppLeader = world.npcById[oppParties[0].leaderId];
    if (!oppLeader || !oppLeader.alive) return;

    const avgApproval = world.society.overallApproval;
    const activeScandals = world.corruption.activeCases.length;
    const yearNow = TH26.tickToDateObj(world.tick).year;

    const canFileM151 = oppTotal >= 100 && world.parliament.lastM151Year < yearNow && !world.parliament.activeNoConfidence;
    const canFileM152 = oppTotal >= 50 && (world.tick - (world.parliament.lastM152Tick || -999)) > 140;

    if (!canFileM151 && !canFileM152) return;

    // Human Core driven opposition decision (replaces flat rng.chance!)
    const opts = [
      { id: 'WAIT', label: 'รอจังหวะสะสมข้อมูลตรวจสอบเพิ่มเติม', baseScore: 44, values: { order: 0.7 }, risk: 10 }
    ];
    if (canFileM151) {
      opts.push({
        id: 'FILE_M151',
        label: 'ยื่นญัตติอภิปรายไม่ไว้วางใจ (ม.151)',
        baseScore: 28 + activeScandals * 14 + Math.max(0, 56 - avgApproval) * 0.9 + (world.parliament.govStability < 55 ? 12 : 0),
        values: { justice: 1.1, glory: 0.9 },
        drives: { power: 1.2, purpose: 0.9 },
        targetId: world.parliament.pmNpcId,
        relationSign: -1,
        boldness: 1.0,
        risk: 35
      });
    }
    if (canFileM152) {
      opts.push({
        id: 'FILE_M152',
        label: 'เปิดอภิปรายทั่วไปไม่ลงมติ (ม.152)',
        baseScore: 30 + Math.max(0, 55 - avgApproval) * 0.6 + world.society.activeProtests.length * 8,
        values: { justice: 0.8, ideology: 0.8 },
        drives: { purpose: 0.8 },
        risk: 18
      });
    }

    const dec = TH26.Mind.evaluateOptions(world, oppLeader, 'OPPOSITION_STRATEGY', opts, rng);
    if (dec.chosen.id === 'FILE_M151') {
      triggerNoConfidence(world, rng, oppParties[0], oppLeader, dec.reasonTh);
    } else if (dec.chosen.id === 'FILE_M152') {
      world.parliament.lastM152Tick = world.tick;
      const impact = rng.float(2.5, 5.5);
      world.parliament.govStability = TH26.round1(TH26.clamp(world.parliament.govStability - impact, 8, 100));
      world.society.media.fakeNewsHeat = TH26.round1(TH26.clamp((world.society.media.fakeNewsHeat || 25) + 8, 5, 95));
      TH26.addChronicle(
        world, 'DEBATE',
        `เปิดศึกอภิปรายทั่วไปไม่ลงมติ (ม.152) กลางสภา`,
        `${oppLeader.name} (${oppParties[0].name}) ชำแหละผลงานรัฐบาล (${dec.reasonTh}) กดดันเสถียรภาพและเรียกกระแสโซเชียล`,
        oppLeader.id, 'major',
        `ฝ่ายค้านประเมินผลงานรัฐบาล (ความพอใจ ${avgApproval}%)`
      );
    }
  }

  function triggerNoConfidence(world, rng, oppParty, oppLeader, reasonNote) {
    const yearNow = TH26.tickToDateObj(world.tick).year;
    const sortedCab = world.parliament.cabinet.slice().sort((a, b) => b.scandalHeat - a.scandalHeat);
    // Target highest-scandal minister, or PM (cabinet[0]) when scandal/approval hits leadership
    const target = (sortedCab[0] && sortedCab[0].scandalHeat >= 30) ? sortedCab[0] : world.parliament.cabinet[0];
    if (!target) return;
    const isPM = target.ministerId === world.parliament.pmNpcId || target.isPM;
    const evidenceScore = Math.round(TH26.clamp(
      38 + world.corruption.activeCases.length * 16 + (target.scandalHeat || 0) * 0.45 + Math.max(0, 55 - world.society.overallApproval) * 0.9 + rng.int(0, 15),
      22, 96
    ));
    world.parliament.lastM151Year = yearNow;
    world.parliament.activeNoConfidence = {
      filedTick: world.tick,
      voteTick: world.tick + 7,
      targetMinistryId: target.ministryId,
      targetMinisterId: target.ministerId,
      targetName: target.ministerName,
      isPM,
      filedByPartyId: oppParty ? oppParty.id : null,
      evidenceScore
    };
    TH26.addChronicle(
      world, 'DEBATE',
      `ฝ่ายค้านยื่นซักฟอกไม่ไว้วางใจ (ม.151) ${isPM ? 'นายกรัฐมนตรี ' : ''}${target.ministerName}`,
      `${oppLeader ? oppLeader.name : 'ฝ่ายค้าน'} ยื่นญัตติซักฟอก (น้ำหนักหลักฐาน ${evidenceScore}/100) ${reasonNote ? `— ${reasonNote}` : ''} ห้ามนายกฯ ยุบสภาหนีระหว่างนี้!`,
      oppLeader ? oppLeader.id : target.ministerId, 'headline',
      `คดีค้าง ${world.corruption.activeCases.length} คดี | ความพอใจ ${world.society.overallApproval}%`
    );
    world.bus.emit('NO_CONFIDENCE_FILED', world, world.parliament.activeNoConfidence, rng);
  }

  function resolveNoConfidenceVote(world, rng) {
    const nc = world.parliament.activeNoConfidence;
    if (nc && nc.isPM) world.parliament.pmStintNoConfidence = true;
    world.parliament.activeNoConfidence = null;
    if (!nc) return;

    const pm = world.npcById[world.parliament.pmNpcId];
    const pulledOutParties = [];

    // SONNET FEATURE MERGED WITH HUMAN CORE: Coalition partners decide whether to stay or pull out!
    const govPartners = world.parties.filter((p) => p.active && p.inGovernment && p.id !== world.parliament.pmPartyId);
    for (let i = 0; i < govPartners.length; i++) {
      const gp = govPartners[i];
      const ldr = world.npcById[gp.leaderId];
      if (!ldr || !ldr.alive) continue;
      const myMins = world.parliament.cabinet.filter((c) => c.partyId === gp.id).length;
      const pullScore = 24 + (nc.evidenceScore > 62 ? (nc.evidenceScore - 50) * 0.65 : 0) +
        Math.max(0, 48 - world.society.overallApproval) * 0.8 + (myMins <= 2 ? 10 : -myMins * 2);
      const dec = TH26.Mind.evaluateOptions(world, ldr, 'COALITION_LOYALTY', [
        {
          id: 'STAY',
          label: 'โหวตอุ้มรัฐบาลรักษาเก้าอี้รัฐมนตรี',
          baseScore: 44 + myMins * 3.5,
          values: { order: 0.9, prosperity: 0.8 },
          drives: { power: 1.0 },
          targetId: pm ? pm.id : null,
          relationSign: 1,
          risk: nc.evidenceScore > 75 ? 45 : 15
        },
        {
          id: 'PULL_OUT',
          label: 'ชักปลั๊กถอนตัวจากพรรคร่วมรัฐบาล!',
          baseScore: pullScore,
          values: { justice: 0.9, glory: 0.8, autonomy: 0.9 },
          drives: { honor: 0.9, power: 0.8 },
          targetId: pm ? pm.id : null,
          relationSign: -1,
          boldness: 1.1,
          risk: 38
        }
      ], rng);

      if (dec.chosen.id === 'PULL_OUT') {
        gp.inGovernment = false;
        pulledOutParties.push(gp);
        if (pm) {
          TH26.Mind.updateRelation(pm, ldr.id, ldr.name, { trust: -35, grudge: 35, warmth: -25 });
          TH26.Mind.addMemory(world, pm, 'BETRAYAL', `ถูก ${ldr.name} (${gp.name}) ชักปลั๊กถอนตัวกลางศึกซักฟอก ${nc.targetName}`, 85, ldr.id, false);
          if (pm.mind && pm.mind.drives && pm.mind.drives.vengeance) {
            pm.mind.drives.vengeance.deficit = Math.min(92, pm.mind.drives.vengeance.deficit + 18);
          }
        }
      }
    }
    if (pulledOutParties.length) recountSeats(world);

    let noConfVotes = 0;
    let confVotes = 0;
    let rebels = 0;

    for (let i = 0; i < world.parties.length; i++) {
      const p = world.parties[i];
      if (!p.active || p.totalSeats <= 0) continue;
      if (!p.inGovernment) {
        const solidOpp = Math.round(p.totalSeats * rng.float(0.93, 1.0));
        noConfVotes += solidOpp;
        confVotes += (p.totalSeats - solidOpp);
      } else {
        const facRebel = (TH26.FactionsPromises && TH26.FactionsPromises.getFactionRebelBonus(p)) || 0;
        const rebelRate = TH26.clamp((nc.evidenceScore > 65 ? rng.float(0.05, 0.22) : rng.float(0.0, 0.05)) + facRebel, 0, 0.48);
        const r = Math.round(p.totalSeats * rebelRate);
        rebels += r;
        noConfVotes += r;
        confVotes += (p.totalSeats - r);
      }
    }

    const conM151 = world.constitution || createDefaultConstitution();
    // R1-12: Direct PM Election raises removal to 2/3 impeachment; Constructive M.151 adds +15 vote hurdle
    const baseThreshold = Math.floor(world.parliament.totalSeats / 2) + 1; // 251
    const threshold = (conM151.directPmElection && nc.isPM)
      ? Math.ceil((world.parliament.totalSeats * 2) / 3)
      : (conM151.constructiveM151 && nc.isPM)
        ? Math.min(300, baseThreshold + 15)
        : baseThreshold;
    const ousted = noConfVotes >= threshold;

    world.parliament.debateHistory.unshift({
      tick: world.tick,
      dateTh: TH26.tickToDateObj(world.tick).th,
      type: 'ม.151 ซักฟอก',
      targetName: nc.targetName,
      isPM: nc.isPM,
      noConfVotes,
      confVotes,
      pulledOut: pulledOutParties.map((x) => x.name),
      ousted
    });
    if (world.parliament.debateHistory.length > 15) world.parliament.debateHistory.length = 15;

    const pullTxt = pulledOutParties.length ? ` พรรคร่วม (${pulledOutParties.map((x) => x.name).join(', ')}) ชักปลั๊กถอนตัว!` : '';

    if (ousted) {
      world.economy.setIndex = TH26.round1(world.economy.setIndex * 0.968);
      const con = world.constitution || createDefaultConstitution();
      if (nc.isPM) {
        const oldPm = world.npcById[nc.targetMinisterId];
        if (oldPm) {
          TH26.Mind.injectAffect(oldPm, { mood: -40, stress: 32 });
          restoreBaseRoleTitle(world, oldPm);
        }
        if (con.m151DissolvesHouse || con.directPmElection) {
          TH26.addChronicle(
            world, 'DEBATE',
            `แผ่นดินไหวสภา! มติไม่ไว้วางใจนายกฯ ${nc.targetName} ผ่านฉลุย (${noConfVotes}-${confVotes}) — ยุบสภาเลือกตั้งใหม่`,
            `${pullTxt} มีเสียงแตกแถว ${rebels} เสียง ส่งผลให้เข้าสู่โหมดยุบสภาเลือกตั้งใหม่ตามรัฐธรรมนูญ`,
            nc.targetMinisterId, 'headline', `หลักฐานซักฟอก ${nc.evidenceScore}/100${pullTxt}`
          );
          if (pulledOutParties.length) allocateCabinet(world, rng);
          TH26.startElectionCampaign(world, rng, `นายกฯ ${nc.targetName} แพ้มติอภิปรายไม่ไว้วางใจ (ม.151)`, true);
        } else {
          // รธน. 2560 ม.159/167: สภาชุดเดิมลงมติเลือกนายกรัฐมนตรีคนใหม่ (ยุบสภาเฉพาะกรณีรวมเสียงเกิน 251 ไม่ได้!)
          const formed = electNewPmInSittingHouse(world, rng, nc.targetMinisterId, `นายกฯ ${nc.targetName} พ้นตำแหน่งจากมติไม่ไว้วางใจ ม.151 (${noConfVotes}-${confVotes})${pullTxt}`);
          if (!formed) {
            if (pulledOutParties.length) allocateCabinet(world, rng);
            TH26.startElectionCampaign(world, rng, `สภาชุดเดิมรวมเสียงเลือกนายกฯ ใหม่ไม่สำเร็จหลังศึก ม.151`, true);
          }
        }
      } else {
        TH26.addChronicle(
          world, 'DEBATE',
          `แผ่นดินไหวสภา! มติไม่ไว้วางใจ ${nc.targetName} ผ่านฉลุย (${noConfVotes}-${confVotes})`,
          `${pullTxt} มีเสียงแตกแถว ${rebels} เสียง ส่งผลให้รัฐมนตรีพ้นจากตำแหน่งทันทีและต้องปรับ ครม.`,
          nc.targetMinisterId, 'headline', `หลักฐานซักฟอก ${nc.evidenceScore}/100${pullTxt}`
        );
        const mNpc = world.npcById[nc.targetMinisterId];
        if (mNpc) {
          mNpc.ministerBanUntilTick = world.tick + 730;
          restoreBaseRoleTitle(world, mNpc);
          TH26.Mind.injectAffect(mNpc, { mood: -35, stress: 30 });
        }
        allocateCabinet(world, rng);
        if (TH26.syncSpeakersOnly) TH26.syncSpeakersOnly(world);
      }
    } else {
      const con = world.constitution || createDefaultConstitution();
      if (pulledOutParties.length && con.coalitionDefectorLosesCabinet) {
        allocateCabinet(world, rng);
        if (TH26.syncSpeakersOnly) TH26.syncSpeakersOnly(world);
      }
      world.parliament.govStability = TH26.round1(TH26.clamp(world.parliament.govStability - (pulledOutParties.length ? 12 : rebels > 5 ? 7 : 2), 8, 100));
      if (pm && !pulledOutParties.length) TH26.Mind.injectAffect(pm, { confidence: 6, mood: 8, hubris: 4 });
      TH26.addChronicle(
        world, 'DEBATE',
        `${nc.isPM ? 'นายกฯ ' : ''}${nc.targetName} รอดศึกซักฟอก (ม.151) ด้วยคะแนนไว้วางใจ ${confVotes} ต่อ ${noConfVotes}`,
        `${pullTxt ? pullTxt + ' รัฐบาลปรับ ครม. ยึดโควตากระทรวงคืนทันที' : 'เสียงพรรคร่วมยังจับมือเหนียวแน่น'}${rebels > 0 ? ` (งูเห่าโหวตสวน ${rebels} เสียง)` : ''}`,
        nc.targetMinisterId, 'major',
        `เสียงไว้วางใจ ${confVotes} เกินกึ่งหนึ่ง`
      );
    }
  }

  function runByElection(world, seat, rng, reasonTh) {
    const activeParties = world.parties.filter((p) => p.active);
    if (!activeParties.length) return;
    const prov = world.provinceById[seat.provinceId];
    let bestP = activeParties[0];
    let bestS = -1e9;
    for (let i = 0; i < activeParties.length; i++) {
      const p = activeParties[i];
      const clanBonus = prov && prov.clan && prov.clan.partyId === p.id ? prov.clan.power * 0.22 : 0;
      const sc = (p.popularity || 5) + clanBonus + (p.fundsM * 0.03) + rng.gaussian(0, 7);
      if (sc > bestS) { bestS = sc; bestP = p; }
    }
    seat.partyId = bestP.id;
    const quotaBy = (world.constitution && world.constitution.genderQuotaPct) ? world.constitution.genderQuotaPct : 0;
    let byFProb;
    if (quotaBy > 0) {
      let fCnt = 0;
      let totCnt = 0;
      for (let ci = 0; ci < world.constituencies.length; ci++) {
        const m = world.npcById[world.constituencies[ci].mpId];
        if (m && m.alive) { totCnt++; if (m.gender === 'F') fCnt++; }
      }
      byFProb = (fCnt / Math.max(1, totCnt)) < (quotaBy / 100) ? 0.70 : Math.max(0.44, quotaBy / 100);
    }
    const nm = TH26.genThaiName(rng, null, null, byFProb);
    const newMp = {
      id: TH26.nextNpcId ? TH26.nextNpcId(world, 'NPC_BY') : ('NPC_BY_' + world.tick + '_' + rng.int(10, 999)),
      name: nm.name, gender: nm.gender, age: rng.int(30, 58),
      alive: true, roleType: 'MP', roleTitle: `สส.${seat.provinceName} เขต ${seat.districtNo}`,
      partyId: bestP.id, provinceId: seat.provinceId, districtNo: seat.districtNo,
      mind: TH26.Mind.createMind(rng, rng.pick(TH26.Mind.ALL_PRESET_KEYS), bestP.ideology6),
      humanThought: `เพิ่งชนะเลือกตั้งซ่อม สส.${seat.provinceName} เขต ${seat.districtNo}`
    };
    if (TH26.assignNetworkTag) TH26.assignNetworkTag(newMp, rng);
    if (TH26.CIVIL_SERVICE_GRADES) newMp.civilGrade = Object.assign({ key: 'POLITICAL' }, TH26.CIVIL_SERVICE_GRADES.POLITICAL);
    world.npcs.push(newMp);
    world.npcById[newMp.id] = newMp;
    seat.mpId = newMp.id;
    seat.mpName = newMp.name;
    recountSeats(world);
    if (TH26.syncSpeakersOnly) TH26.syncSpeakersOnly(world);
    TH26.addChronicle(
      world, 'ELECTION',
      `ผลเลือกตั้งซ่อม ${seat.provinceName} เขต ${seat.districtNo}: ${newMp.name} (${bestP.name}) คว้าชัย`,
      `จัดเลือกตั้งซ่อมเนื่องจาก${reasonTh} ทำให้เสียงในสภาขยับเป็น รัฐบาล ${world.parliament.govSeats} / ฝ่ายค้าน ${world.parliament.oppSeats}`,
      newMp.id, 'major', reasonTh
    );
  }

  function runFloorCrossingAndNewParty(world, rng) {
    const activeParties = world.parties.filter((p) => p.active);
    if (activeParties.length < 2) return;

    // 1. SONNET FEATURE: Provincial Clan (บ้านใหญ่) En-Masse Defection via Human Core!
    const sampleProv = rng.pick(world.provinces);
    if (sampleProv && sampleProv.clan && sampleProv.clan.power >= 58 && rng.chance(0.18)) {
      const clan = sampleProv.clan;
      const clanHead = world.npcById[clan.headNpcId];
      const oldParty = world.parties.find((p) => p.id === clan.partyId && p.active);
      const leadGovParty = world.parties.find((p) => p.id === world.parliament.pmPartyId && p.active);
      if (clanHead && clanHead.alive && oldParty && leadGovParty && oldParty.id !== leadGovParty.id && leadGovParty.fundsM >= 40) {
        const provSeats = world.constituencies.filter((c) => c.provinceId === sampleProv.id && c.partyId === oldParty.id);
        if (provSeats.length >= 2) {
          const dealM = Math.min(80, provSeats.length * 14);
          const dec = TH26.Mind.evaluateOptions(world, clanHead, 'CLAN_DEFECTION', [
            {
              id: 'STAY_CLAN',
              label: `รักษาสัญญาใจอยู่กับ${oldParty.name}`,
              baseScore: 46 + (clan.loyalty || 50) * 0.25,
              values: { kin: 1.0, legacy: 0.9 },
              drives: { honor: 1.0, belonging: 0.8 },
              risk: 15
            },
            {
              id: 'MOVE_CLAN',
              label: `ยกก๊วนบ้านใหญ่${sampleProv.name} (${provSeats.length} เขต) ย้ายซบ${leadGovParty.name}`,
              baseScore: 30 + (dealM / 3) + (world.society.overallApproval > 52 ? 8 : -4),
              values: { prosperity: 1.1, kin: 0.9 },
              drives: { wealth: 1.3, power: 1.3 },
              risk: 42,
              corrupt: 58,
              tactical: 1.0,
              redLine: (clan.loyalty || 50) >= 68 ? 'NEVER_BETRAY_KIN' : 'NEVER_BETRAY_PARTY'
            }
          ], rng);

          if (dec.chosen.id === 'MOVE_CLAN') {
            const pmNpcIdNow = world.parliament.pmNpcId;
            const movableSeats = provSeats.filter((s) => s.mpId !== oldParty.leaderId && s.mpId !== pmNpcIdNow);
            if (!movableSeats.length) return;
            clan.partyId = leadGovParty.id;
            clan.loyalty = 65;
            if (sampleProv.paoPartyId === oldParty.id) sampleProv.paoPartyId = leadGovParty.id;
            leadGovParty.fundsM = Math.max(0, leadGovParty.fundsM - dealM);
            let clanMinMoved = false;
            const curCabIds = new Set((world.parliament.cabinet || []).map((c) => c.ministerId));
            if (clanHead.id !== oldParty.leaderId && clanHead.id !== pmNpcIdNow) {
              clanHead.partyId = leadGovParty.id;
              if (curCabIds.has(clanHead.id)) clanMinMoved = true;
            }
            for (let s = 0; s < movableSeats.length; s++) {
              movableSeats[s].partyId = leadGovParty.id;
              const mp = world.npcById[movableSeats[s].mpId];
              if (mp) {
                mp.partyId = leadGovParty.id;
                TH26.Mind.injectAffect(mp, { integrityScar: 4 });
                if (curCabIds.has(mp.id)) clanMinMoved = true;
              }
            }
            recountSeats(world);
            if (clanMinMoved) {
              allocateCabinet(world, rng);
            }
            if (TH26.syncSpeakersOnly) TH26.syncSpeakersOnly(world);
            world.parliament.floorCrossings.unshift({
              tick: world.tick, dateTh: TH26.tickToDateObj(world.tick).th,
              mpId: clanHead.id, mpName: `บ้านใหญ่ ${clan.headName} (${movableSeats.length} เขต)`,
              provinceName: sampleProv.name, districtNo: 'ยกจังหวัด',
              fromParty: oldParty.name, toParty: leadGovParty.name
            });
            if (world.parliament.floorCrossings.length > 25) world.parliament.floorCrossings.length = 25;
            TH26.addChronicle(
              world, 'POLITICS',
              `ดีลช็อกการเมือง! บ้านใหญ่${sampleProv.name} (${clan.headName}) ขน สส. ${movableSeats.length} เขตซบ${leadGovParty.name}`,
              `${clan.headName} ตัดสินใจย้ายขั้วยกจังหวัดจาก${oldParty.name} (${dec.reasonTh}) เสียงรัฐบาลขยับเป็น ${world.parliament.govSeats} เสียง`,
              clanHead.id, 'headline',
              `อิทธิพลบ้านใหญ่ ${clan.power}/100 และข้อเสนอทุนพื้นที่ ${dealM} ล้านบาท`
            );
            return;
          }
        }
      }
    }

    // 2. Individual MP Floor-Crossing (ตลาดดูด สส. / งูเห่า)
    const sampleMps = rng.shuffle(world.constituencies).slice(0, 12);
    for (let i = 0; i < sampleMps.length; i++) {
      const seat = sampleMps[i];
      const mp = world.npcById[seat.mpId];
      const oldParty = world.parties.find((p) => p.id === seat.partyId);
      if (!mp || !mp.alive || !oldParty || mp.id === oldParty.leaderId) continue;

      const facets = TH26.Mind.deriveFacets(mp);
      if (facets.effectiveIntegrity > 74) continue;
      if (!rng.chance(0.14)) continue;

      const richerParties = activeParties.filter((p) => p.id !== oldParty.id && p.fundsM > 25);
      if (!richerParties.length) continue;
      const buyer = rng.pick(richerParties);
      const offerM = rng.int(15, 45);

      const decision = TH26.Mind.evaluateOptions(world, mp, 'FLOOR_CROSS', [
        {
          id: 'STAY',
          label: `อยู่กับ${oldParty.name}ต่อไป`,
          baseScore: 42,
          values: { ideology: 1.1, legacy: 0.8 },
          drives: { honor: 0.9, belonging: 0.8 },
          risk: 15
        },
        {
          id: 'CROSS',
          label: `ย้ายขั้วซบ${buyer.name} (รับทุนพื้นที่ ${offerM} ล้านบาท)`,
          baseScore: 28 + (buyer.inGovernment ? 10 : 0) + (offerM / 3),
          values: { prosperity: 1.0, kin: 0.7 },
          drives: { wealth: 1.4, power: 1.1 },
          risk: 45,
          corrupt: 62,
          redLine: 'NEVER_BETRAY_PARTY'
        }
      ], rng);

      if (decision.chosen.id === 'CROSS') {
        seat.partyId = buyer.id;
        mp.partyId = buyer.id;
        buyer.fundsM = Math.max(0, buyer.fundsM - offerM);
        TH26.Mind.injectAffect(mp, { integrityScar: 6, mood: 8 });
        TH26.Mind.addMemory(world, mp, 'FLOOR_CROSS', `ย้ายจาก${oldParty.name}ไปสังกัด${buyer.name} แลกทุนดูแลพื้นที่`, 75, buyer.id, false);
        const oldLdr = world.npcById[oldParty.leaderId];
        if (oldLdr) TH26.Mind.updateRelation(oldLdr, mp.id, mp.name, { trust: -50, grudge: 45 });
        recountSeats(world);
        // NEW-03: Defector minister loses cabinet seat immediately!
        if ((world.parliament.cabinet || []).some((c) => c && c.ministerId === mp.id)) {
          allocateCabinet(world, rng);
        }
        if (TH26.syncSpeakersOnly) TH26.syncSpeakersOnly(world);
        world.parliament.floorCrossings.unshift({
          tick: world.tick, dateTh: TH26.tickToDateObj(world.tick).th,
          mpId: mp.id, mpName: mp.name, provinceName: seat.provinceName,
          districtNo: seat.districtNo, fromParty: oldParty.name, toParty: buyer.name
        });
        if (world.parliament.floorCrossings.length > 25) world.parliament.floorCrossings.length = 25;

        TH26.addChronicle(
          world, 'POLITICS',
          `งูเห่าโผล่! ${mp.name} (สส.${seat.provinceName} เขต ${seat.districtNo}) ย้ายซบ${buyer.name}`,
          `สส. เขตทิ้ง${oldParty.name} ย้ายเข้าสังกัด${buyer.name} (${decision.reasonTh}) เสียงในสภา: รัฐบาล ${world.parliament.govSeats} / ฝ่ายค้าน ${world.parliament.oppSeats}`,
          mp.id, 'major', `ข้อเสนอทุนพื้นที่ ${offerM} ล้านบาท`
        );
        break;
      }
    }

    // 3. Organic New Party Founding (driven by ambitious dissatisfied MP, capped at 10 active parties)
    if (activeParties.length < 10 && rng.chance(0.045)) {
      const candidates = world.npcs.filter((n) => n.alive && !n.retired && !n.disqualified && n.roleType === 'MP' && !activeParties.some((p) => p.leaderId === n.id) && n.mind && n.mind.traits.ambition >= 74);
      const founder = rng.pick(candidates);
      if (founder) {
        const usedNames = new Set(world.parties.map((p) => p.name));
        const newName = TH26.genPartyName(rng, usedNames);
        const newId = 'PTY_' + (world.parties.length + 1);
        const oldParty = world.parties.find((p) => p.id === founder.partyId);
        const newParty = {
          id: newId, name: newName,
          color: TH26.PARTY_COLORS[world.parties.length % TH26.PARTY_COLORS.length],
          leaderId: founder.id,
          ideology6: Object.assign({}, founder.mind.ideology6),
          inGovernment: false, active: true,
          fundsM: rng.int(45, 115), popularity: rng.float(3.5, 7.5),
          constituencySeats: 0, partyListSeats: 0, totalSeats: 0,
          zeroSeatStreak: 0, foundedTick: world.tick, manifesto: []
        };
        world.parties.push(newParty);
        founder.partyId = newId;
        founder.roleType = 'LEADER';
        founder.roleTitle = `หัวหน้า${newName}`;
        const founderSeat = world.constituencies.find((c) => c.mpId === founder.id);
        if (founderSeat) founderSeat.partyId = newId;
        recountSeats(world);
        // NEW-03: Minister founding an opposition party loses cabinet seat immediately!
        if ((world.parliament.cabinet || []).some((c) => c && c.ministerId === founder.id)) {
          allocateCabinet(world, rng);
        }
        if (TH26.syncSpeakersOnly) TH26.syncSpeakersOnly(world);
        TH26.addChronicle(
          world, 'POLITICS',
          `เปิดตัวพรรคการเมืองใหม่! "${newName}" นำโดย ${founder.name}`,
          `${founder.name} แยกตัวจาก${oldParty ? oldParty.name : 'สายการเมืองเดิม'} จดทะเบียนจัดตั้ง${newName} เตรียมสู้ศึกเลือกตั้งรอบหน้า`,
          founder.id, 'major', 'ความทะเยอทะยานและจุดยืนอุดมการณ์ที่แตกต่าง'
        );
      }
    }
  }

  // R1-12: Shared Joint-Session Senate PM Support helper (CA_SEN_STRENGTHEN — senateCanVotePm)
  function computeSenatePmSupport(world, leadParty) {
    const con = world && world.constitution;
    if (!con || !con.senateCanVotePm || !leadParty || !Array.isArray(world.parliament.senateGroups)) {
      return { active: false, senYes: 0, jointSenSeats: 0, jointThreshold: 251 };
    }
    const jointSenSeats = typeof con.senateSeats === 'number' ? con.senateSeats : 200;
    if (jointSenSeats <= 0) {
      return { active: false, senYes: 0, jointSenSeats: 0, jointThreshold: 251 };
    }
    const groups = world.parliament.senateGroups;
    const rawSum = groups.reduce((s, sg) => s + ((sg && typeof sg.seats === 'number' && sg.seats > 0) ? sg.seats : 0), 0);
    const scale = rawSum > 0 ? (jointSenSeats / rawSum) : 1;
    const fallbackPerGrp = jointSenSeats / Math.max(1, groups.length);
    let senYes = 0;
    for (let si = 0; si < groups.length; si++) {
      const sg = groups[si];
      if (!sg) continue;
      let dist = 0;
      for (let k = 0; k < TH26.Mind.IDEOLOGY_KEYS.length; k++) {
        const key = TH26.Mind.IDEOLOGY_KEYS[k];
        dist += Math.abs(((leadParty.ideology6 && leadParty.ideology6[key]) || 0) - ((sg.ideology6 && sg.ideology6[key]) || 0));
      }
      if (dist < 250) {
        senYes += rawSum > 0 ? ((sg.seats || 0) * scale) : fallbackPerGrp;
      }
    }
    senYes = Math.round(TH26.clamp(senYes, 0, jointSenSeats));
    const jointThreshold = Math.floor((500 + jointSenSeats) / 2) + 1;
    return { active: true, senYes, jointSenSeats, jointThreshold };
  }

  // Sitting-House New PM Election (รธน. 2560 ม.159/167) — avoids automatic House dissolution on PM ouster!
  function electNewPmInSittingHouse(world, rng, oustedPmId, contextTh) {
    const activeParties = world.parties.filter((p) => p.active && p.totalSeats > 0).sort((a, b) => b.totalSeats - a.totalSeats);
    if (!activeParties.length) return false;
    const oldPmPartyId = world.parliament.pmPartyId;

    const anchors = activeParties.filter((p) => p.id !== oldPmPartyId).concat(activeParties.filter((p) => p.id === oldPmPartyId));
    let winningTeam = null;
    let winningLead = null;
    let winningSeats = 0;

    for (let a = 0; a < Math.min(3, anchors.length); a++) {
      const anchor = anchors[a];
      const others = activeParties.filter((p) => p.id !== anchor.id).sort((x, y) => y.totalSeats - x.totalSeats);
      const team = [anchor];
      let seats = anchor.totalSeats;
      for (let i = 0; i < others.length && seats < 275; i++) {
        if (others[i].id === oldPmPartyId && a === 0 && (seats + others.slice(i + 1).reduce((s, x) => s + x.totalSeats, 0)) >= 251) continue;
        team.push(others[i]);
        seats += others[i].totalSeats;
      }
      if (seats >= 251) {
        const senSup = computeSenatePmSupport(world, anchor);
        if (senSup.active && (seats + senSup.senYes) < senSup.jointThreshold) {
          continue; // Senate blocked this anchor -> try next coalition anchor!
        }
        winningTeam = team;
        winningLead = anchor;
        winningSeats = seats;
        break;
      }
    }

    if (!winningTeam || !winningLead) return false;

    for (let i = 0; i < world.parties.length; i++) world.parties[i].inGovernment = false;
    for (let i = 0; i < winningTeam.length; i++) winningTeam[i].inGovernment = true;
    recountSeats(world);

    if (winningLead.leaderId === oustedPmId) {
      const alt = world.npcs
        .filter((n) => n.alive && !n.retired && !n.disqualified && !n.pmTermLimitReached && !(n.ministerBanUntilTick && world.tick < n.ministerBanUntilTick) && !isNonParliamentaryRole(world, n) && n.partyId === winningLead.id && n.id !== oustedPmId)
        .sort((x, y) => TH26.Mind.deriveFacets(y).competence - TH26.Mind.deriveFacets(x).competence)[0];
      if (alt) winningLead.leaderId = alt.id;
    }

    world.parliament.coalitionLeadPartyId = winningLead.id;
    allocateCabinet(world, rng, winningLead.id);
    if (TH26.syncSpeakersOnly) TH26.syncSpeakersOnly(world);
    world.parliament.govStability = TH26.round1(TH26.clamp(48 + (winningSeats - 250) * 0.25, 35, 72));
    const newPm = world.npcById[world.parliament.pmNpcId];
    TH26.addChronicle(
      world, 'PARLIAMENT',
      `โหวตนายกฯ กลางสภา (ม.159)! สภาชุดเดิมเลือก ${newPm ? newPm.name : ''} (${winningLead.name}) นั่งนายกฯ คนใหม่ (${winningSeats} เสียง)`,
      `${contextTh} — ไม่ต้องยุบสภา พรรคการเมืองจับขั้วตั้งรัฐบาลใหม่ ${winningTeam.map((x) => x.name).join(' + ')}`,
      newPm ? newPm.id : winningLead.leaderId, 'headline',
      'กระบวนการเลือกนายกรัฐมนตรีใหม่ในสภาผู้แทนราษฎรชุดเดิมตาม รธน. 2560 ม.159/167'
    );
    if (world.bus) {
      world.bus.emit('GOVERNMENT_CHANGED', world, {
        pmNpcId: world.parliament.pmNpcId,
        pmPartyId: world.parliament.pmPartyId,
        reason: 'SITTING_HOUSE_PM_VOTE'
      }, rng);
    }
    if (TH26.FactionsPromises) TH26.FactionsPromises.onGovernmentChanged(world, rng);
    return true;
  }

  TH26.Constitution = {
    createDefault: createDefaultConstitution,
    applyAmendment: applyConstitutionalAmendment
  };
  TH26.BILL_CATALOG = BILL_CATALOG;
  TH26.ANNUAL_BUDGET_BILL = ANNUAL_BUDGET_BILL;
  TH26.recountSeats = recountSeats;
  TH26.computeSenatePmSupport = computeSenatePmSupport;
  TH26.isNonParliamentaryRole = isNonParliamentaryRole;
  TH26.allocateCabinet = allocateCabinet;
  TH26.electNewPmInSittingHouse = electNewPmInSittingHouse;
  TH26.stepParliamentWeekly = stepParliamentWeekly;
  TH26.triggerNoConfidence = triggerNoConfidence;
  TH26.runByElection = runByElection;
  TH26.runFloorCrossingAndNewParty = runFloorCrossingAndNewParty;
})(typeof window !== 'undefined' ? window : globalThis);
