// ============================================================================
// 17_party_factions_promises.js — Milestone 4 (v0.7.0):
// Intra-Party Factions (มุ้งการเมือง), Coalition MOU & Cross-Ideology Backlash,
// Manifesto Promise Tracker (1.6x Betrayal / 0.30 External Block),
// and Grade-A Ministry Provincial Pork-Barrel Budget (งบลงพื้นที่)
// ============================================================================
(function (root) {
  'use strict';

  const TH26 = (root.TH26 = root.TH26 || {});

  const BROKEN_PROMISE_PENALTY_MULT = 1.6;
  const BLOCKED_EXTERNALLY_PENALTY_MULT = 0.30;

  // Grade-A Ministries with highest provincial pork-barrel leverage
  const GRADE_A_MINISTRIES = new Set(['MOT', 'MOI', 'MOAC', 'MOF', 'MOPH', 'MOE']);

  // Canonical mapping from MANIFESTO_POOL IDs -> BILL_CATALOG IDs + target citizen group
  const MANIFESTO_BILL_MAP = {
    DIGITAL_STIMULUS: { billIds: ['SME_CREDIT_RELIEF', 'MIN_WAGE_HIKE'], oneTimeBillId: null, groupId: 'labor', basePenalty: 3.2 },
    HIGH_SPEED_RAIL: { billIds: ['BUDGET_INFRA'], oneTimeBillId: null, groupId: 'tycoon', basePenalty: 2.8 },
    CLEAN_ENERGY_CUT: { billIds: ['ENERGY_LIBERAL'], oneTimeBillId: 'ENERGY_LIBERAL', groupId: 'middle', basePenalty: 3.4 },
    ANTI_MONOPOLY: { billIds: ['ANTI_CORRUPT_OPEN'], oneTimeBillId: 'ANTI_CORRUPT_OPEN', groupId: 'youth', basePenalty: 3.6 },
    FARM_WATER_GRID: { billIds: ['AGRI_PRICE_SUPPORT'], oneTimeBillId: null, groupId: 'farmer', basePenalty: 3.5 },
    EV_TECH_HUB: { billIds: ['EDU_TECH_REFORM'], oneTimeBillId: null, groupId: 'youth', basePenalty: 2.6 },
    AGING_SAFETY_NET: { billIds: ['AGING_WELFARE'], oneTimeBillId: null, groupId: 'elderly', basePenalty: 3.4 },
    BORDER_SECURITY: { billIds: ['LOCAL_DECENTRAL', 'CLEAN_AIR_ACT'], oneTimeBillId: null, groupId: 'bureaucrat', basePenalty: 2.8 }
  };

  const FACTION_ARCHETYPES = [
    { key: 'BAAN_YAI', name: 'มุ้งบ้านใหญ่ภูมิภาค', quotaHunger: 1.25, loyaltyBase: 54 },
    { key: 'TECHNOCRAT', name: 'มุ้งเทคโนแครตเศรษฐกิจ', quotaHunger: 0.95, loyaltyBase: 66 },
    { key: 'IDEOLOGUE', name: 'มุ้งอุดมการณ์และคนรุ่นใหม่', quotaHunger: 0.85, loyaltyBase: 72 },
    { key: 'CAPITAL', name: 'มุ้งสายทุนและอุตสาหกรรม', quotaHunger: 1.15, loyaltyBase: 58 }
  ];

  function pickLivePartyMp(world, partyId, excludeIds) {
    const excl = excludeIds || new Set();
    const sittingIds = new Set(
      (world.constituencies || []).filter((s) => s && s.partyId === partyId).map((s) => s.mpId)
    );
    const mps = world.npcs.filter((n) =>
      n && n.alive && !n.retired && !n.disqualified &&
      n.partyId === partyId &&
      (n.roleType === 'MP' || n.roleType === 'LEADER' || n.roleType === 'CLAN_HEAD') &&
      !excl.has(n.id)
    );
    if (mps.length) {
      mps.sort((a, b) => {
        const sa = sittingIds.has(a.id) ? 1 : 0;
        const sb = sittingIds.has(b.id) ? 1 : 0;
        if (sa !== sb) return sb - sa;
        return ((b.mind && b.mind.traits && b.mind.traits.ambition) || 50) - ((a.mind && a.mind.traits && a.mind.traits.ambition) || 50);
      });
      return mps[0];
    }
    const party = world.parties.find((p) => p.id === partyId);
    const pLdr = party && party.leaderId ? world.npcById[party.leaderId] : null;
    if (pLdr && pLdr.alive && !pLdr.retired && !pLdr.disqualified && pLdr.partyId === partyId) {
      return pLdr;
    }
    return null;
  }

  // Zero-Zombie Leader Maintenance + Dynamic Faction Formation for parties >= 35 seats
  function ensurePartyFactions(world, rng) {
    if (!world || !Array.isArray(world.parties)) return;
    for (let i = 0; i < world.parties.length; i++) {
      const p = world.parties[i];
      if (!p.active || (p.totalSeats || 0) < 35) {
        if (Array.isArray(p.factions) && p.factions.length) p.factions = [];
        continue;
      }
      if (!Array.isArray(p.factions) || p.factions.length < 2) {
        const count = p.totalSeats >= 120 ? 4 : p.totalSeats >= 75 ? 3 : 2;
        const usedLeaders = new Set([p.leaderId, world.parliament && world.parliament.pmNpcId].filter(Boolean));
        const factions = [];
        let remSeats = p.totalSeats;
        for (let k = 0; k < count; k++) {
          const arch = FACTION_ARCHETYPES[k % FACTION_ARCHETYPES.length];
          const share = k === count - 1 ? remSeats : Math.max(8, Math.round((p.totalSeats / count) * (rng ? rng.float(0.82, 1.18) : 1)));
          const seatCount = Math.max(5, Math.min(remSeats, share));
          remSeats = Math.max(0, remSeats - seatCount);
          const ldr = pickLivePartyMp(world, p.id, usedLeaders) || world.npcById[p.leaderId];
          if (ldr) usedLeaders.add(ldr.id);
          factions.push({
            id: `FAC_${p.id}_${arch.key}`,
            name: arch.name,
            archetype: arch.key,
            leaderId: ldr ? ldr.id : p.leaderId,
            leaderName: ldr ? ldr.name : 'แกนนำมุ้ง',
            seatCount,
            quotaMinisters: p.inGovernment ? Math.max(1, Math.round((seatCount / 16) * arch.quotaHunger)) : 0,
            actualMinisters: 0,
            satisfaction: TH26.round1(arch.loyaltyBase + (rng ? rng.float(-8, 12) : 0)),
            loyalty: TH26.round1(arch.loyaltyBase + (rng ? rng.float(-6, 10) : 0)),
            cobraReady: false,
            grievanceCount: 0,
            lastDemandTick: -999
          });
        }
        p.factions = factions;
      } else {
        // Rebalance seat counts proportionally & replace any dead/retired/disqualified/defected faction leader!
        const usedLeaders = new Set([p.leaderId, world.parliament && world.parliament.pmNpcId].filter(Boolean));
        const prevSum = p.factions.reduce((s, f) => s + Math.max(1, f.seatCount || 1), 0) || 1;
        let rem = p.totalSeats;
        for (let k = 0; k < p.factions.length; k++) {
          const f = p.factions[k];
          const sc = k === p.factions.length - 1 ? Math.max(1, rem) : Math.max(4, Math.round((f.seatCount / prevSum) * p.totalSeats));
          f.seatCount = Math.min(rem, sc);
          rem = Math.max(0, rem - f.seatCount);

          const curLdr = f.leaderId ? world.npcById[f.leaderId] : null;
          const badLeader = !curLdr || !curLdr.alive || curLdr.retired || curLdr.disqualified || curLdr.partyId !== p.id || usedLeaders.has(curLdr.id);
          if (badLeader) {
            const repl = pickLivePartyMp(world, p.id, usedLeaders);
            if (repl) {
              f.leaderId = repl.id;
              f.leaderName = repl.name;
            }
          } else {
            f.leaderName = curLdr.name;
          }
          if (f.leaderId) usedLeaders.add(f.leaderId);
        }
      }
    }
    syncFactionCabinetQuotas(world);
  }

  function syncFactionCabinetQuotas(world) {
    if (!world || !world.parliament) return;
    const cab = world.parliament.cabinet || [];
    const cabCountByParty = Object.create(null);
    for (let i = 0; i < cab.length; i++) {
      if (cab[i] && cab[i].partyId) {
        cabCountByParty[cab[i].partyId] = (cabCountByParty[cab[i].partyId] || 0) + 1;
      }
    }
    for (let i = 0; i < world.parties.length; i++) {
      const p = world.parties[i];
      if (!Array.isArray(p.factions) || !p.factions.length) continue;
      const totalCab = cabCountByParty[p.id] || 0;
      const totalFacSeats = p.factions.reduce((s, f) => s + Math.max(1, f.seatCount || 1), 0) || 1;
      let remCab = totalCab;
      for (let k = 0; k < p.factions.length; k++) {
        const f = p.factions[k];
        const archObj = FACTION_ARCHETYPES.find((a) => a.key === f.archetype);
        const hunger = archObj ? archObj.quotaHunger : 1.0;
        f.quotaMinisters = p.inGovernment ? Math.max(1, Math.round(((f.seatCount || 10) / 16) * hunger)) : 0;
        if (!p.inGovernment || totalCab === 0) {
          f.actualMinisters = 0;
        } else {
          const share = k === p.factions.length - 1 ? remCab : Math.min(remCab, Math.round((f.seatCount / totalFacSeats) * totalCab));
          f.actualMinisters = Math.max(0, share);
          remCab = Math.max(0, remCab - f.actualMinisters);
        }
      }
    }
  }

  // Returns extra M.151 rebel rate contributed by disgruntled/cobra-ready factions of a party
  function getFactionRebelBonus(party) {
    if (!party || !Array.isArray(party.factions) || !party.factions.length) return 0;
    let bonus = 0;
    for (let i = 0; i < party.factions.length; i++) {
      const f = party.factions[i];
      if (f.cobraReady) bonus += 0.08;
      else if (f.satisfaction < 40) bonus += 0.04;
    }
    return Math.min(0.24, bonus);
  }

  // Build Coalition MOU & Detect Cross-Ideology Backlash ("จับมือข้ามขั้ว")
  function buildCoalitionMou(world, rng) {
    if (!world || !world.parliament) return null;
    const govParties = world.parties.filter((p) => p.active && p.inGovernment && p.totalSeats > 0)
      .sort((a, b) => b.totalSeats - a.totalSeats);
    if (!govParties.length) return null;

    let maxGap = 0;
    for (let i = 0; i < govParties.length; i++) {
      for (let j = i + 1; j < govParties.length; j++) {
        const a = govParties[i].ideology6 || {};
        const b = govParties[j].ideology6 || {};
        const dist = (
          Math.abs((a.econ || 0) - (b.econ || 0)) +
          Math.abs((a.social || 0) - (b.social || 0)) +
          Math.abs((a.decentral || 0) - (b.decentral || 0)) +
          Math.abs((a.authority || 0) - (b.authority || 0))
        ) / 4;
        if (dist > maxGap) maxGap = dist;
      }
    }
    const ideologyGap = TH26.round1(maxGap);
    const crossIdeology = govParties.length >= 2 && ideologyGap >= 48;
    const mou = {
      signedTick: world.tick,
      dateTh: TH26.tickToDateObj(world.tick).th,
      leadPartyId: govParties[0].id,
      leadPartyName: govParties[0].name,
      partnerNames: govParties.map((p) => p.name),
      partnerIds: govParties.map((p) => p.id),
      ideologyGap,
      crossIdeology,
      backlashMonthsLeft: crossIdeology ? 10 : 0,
      mouIntegrity: crossIdeology ? 64 : 86
    };
    world.parliament.coalitionMou = mou;

    if (crossIdeology && world.tick > 0) {
      TH26.addChronicle(
        world, 'POLITICS',
        `ลงนาม MOU ตั้งรัฐบาลข้ามขั้ว! ระยะห่างอุดมการณ์ ${ideologyGap} จุด — ฐานเสียงเดือด`,
        `พรรคร่วม (${mou.partnerNames.slice(0, 4).join(', ')}) จับมือตั้งรัฐบาลข้ามขั้ว สร้างแรงกระเพื่อมในหมู่โหวตเตอร์อุดมการณ์และกระแสทวงสัตยาบัน`,
        world.parliament.pmNpcId || null,
        'headline',
        'ดีลตั้งรัฐบาลข้ามขั้ว (Cross-Ideology MOU)'
      );
    }
    return mou;
  }

  // Convert Governing Coalition Manifestos into Trackable Active Pledges
  function initPledgesForGovernment(world, rng) {
    if (!world || !world.parliament) return [];
    const govParties = world.parties.filter((p) => p.active && p.inGovernment)
      .sort((a, b) => b.totalSeats - a.totalSeats);
    const enacted = new Set(world.parliament.enactedOneTimeBills || []);
    const pledges = [];
    const seenMan = new Set();

    for (let i = 0; i < govParties.length && pledges.length < 5; i++) {
      const p = govParties[i];
      let mans = Array.isArray(p.manifesto) && p.manifesto.length ? p.manifesto : [];
      if (!mans.length && TH26.MANIFESTO_POOL) {
        mans = TH26.MANIFESTO_POOL.slice(0, 4);
      }
      for (let m = 0; m < mans.length && pledges.length < 5; m++) {
        const man = mans[m];
        if (!man || seenMan.has(man.id)) continue;
        const map = MANIFESTO_BILL_MAP[man.id];
        if (map && map.oneTimeBillId && enacted.has(map.oneTimeBillId)) continue;
        seenMan.add(man.id);
        pledges.push({
          id: `PLG_${world.tick}_${man.id}`,
          manifestoId: man.id,
          title: man.name,
          partyId: p.id,
          partyName: p.name,
          targetBillIds: map ? map.billIds.slice() : ['BUDGET_INFRA'],
          groupId: map ? map.groupId : 'middle',
          basePenalty: map ? map.basePenalty : 3.0,
          promisedTick: world.tick,
          deadlineTick: world.tick + 730,
          status: 'PENDING', // PENDING | KEPT | BROKEN | BLOCKED_EXTERNALLY
          resolvedDateTh: null
        });
      }
    }

    world.parliament.activePledges = pledges;
    if (!Array.isArray(world.parliament.pledgeHistory)) world.parliament.pledgeHistory = [];
    return pledges;
  }

  // Called when any bill finishes parliamentary voting (04_parliament_cabinet.js)
  function onBillResolved(world, bill, passed, blockedExternally, rng) {
    if (!world || !world.parliament || !bill) return;
    const pledges = world.parliament.activePledges || [];
    if (!Array.isArray(world.parliament.pledgeHistory)) world.parliament.pledgeHistory = [];

    for (let i = 0; i < pledges.length; i++) {
      const pl = pledges[i];
      if (pl.status !== 'PENDING') continue;
      if (!Array.isArray(pl.targetBillIds) || !pl.targetBillIds.includes(bill.id)) continue;

      pl.resolvedDateTh = TH26.tickToDateObj(world.tick).th;
      const party = world.parties.find((p) => p.id === pl.partyId);
      const grp = (world.society && world.society.groups || []).find((g) => g.id === pl.groupId);

      if (passed) {
        pl.status = 'KEPT';
        if (grp) grp.approval = TH26.round1(TH26.clamp(grp.approval + 3.4, 8, 95));
        if (party) {
          party.popularity = TH26.round1(TH26.clamp((party.popularity || 10) + 1.8, 1, 65));
          party.termAchievementScore = TH26.round1((party.termAchievementScore || 0) + 4.5);
        }
        world.parliament.pledgeHistory.unshift({
          dateTh: pl.resolvedDateTh, partyName: pl.partyName, title: pl.title, status: 'KEPT'
        });
        TH26.addChronicle(
          world, 'LAW',
          `ทำตามคำสัญญาสำเร็จ! ${pl.partyName} ผลักดัน "${pl.title}" ผ่านสภา`,
          `กฎหมาย ${bill.title} ผ่านความเห็นชอบ ตอกย้ำความน่าเชื่อถือของรัฐบาลและเพิ่มคะแนนนิยมจากกลุ่มเป้าหมาย`,
          party ? party.leaderId : null, 'major', 'รักษาคำสัญญาหาเสียงสำเร็จ'
        );
      } else if (blockedExternally) {
        pl.status = 'BLOCKED_EXTERNALLY';
        const pen = TH26.round1((pl.basePenalty || 3.0) * BLOCKED_EXTERNALLY_PENALTY_MULT);
        if (grp) grp.approval = TH26.round1(TH26.clamp(grp.approval - pen, 8, 95));
        if (party) party.popularity = TH26.round1(TH26.clamp((party.popularity || 10) - pen * 0.5, 1, 65));
        world.parliament.pledgeHistory.unshift({
          dateTh: pl.resolvedDateTh, partyName: pl.partyName, title: pl.title, status: 'BLOCKED_EXTERNALLY'
        });
        TH26.addChronicle(
          world, 'LAW',
          `คำสัญญา "${pl.title}" ถูกสกัดนอกสภาล่าง! ลดแรงกระแทกเหลือ 30%`,
          `แม้ร่าง ${bill.title} จะถูกวุฒิสภา/ด่านนอกสภาล่างยับยั้ง แต่ฐานเสียงรับรู้ว่ารัฐบาลพยายามผลักดันแล้ว (โทษลดลงเหลือ 30%)`,
          party ? party.leaderId : null, 'minor', 'ถูกสกัดจากภายนอก (BLOCKED_EXTERNALLY = 0.30)'
        );
      }
      if (world.parliament.pledgeHistory.length > 24) world.parliament.pledgeHistory.length = 24;
    }

    // If ANNUAL_BUDGET passed, distribute Grade-A Ministry Pork-Barrel Budget to provinces!
    if (passed && bill.id === 'ANNUAL_BUDGET') {
      distributePorkBudget(world, rng);
    }
  }

  // Grade-A Ministry Provincial Pork-Barrel Budget (งบลงพื้นที่)
  function distributePorkBudget(world, rng) {
    if (!world || !world.parliament || !Array.isArray(world.provinces)) return;
    const cab = world.parliament.cabinet || [];
    const gradeAPartyPower = Object.create(null);
    for (let i = 0; i < cab.length; i++) {
      const c = cab[i];
      if (c && GRADE_A_MINISTRIES.has(c.ministryId) && c.partyId) {
        gradeAPartyPower[c.partyId] = (gradeAPartyPower[c.partyId] || 0) + 1;
      }
    }

    let boostedProvs = 0;
    let totalPorkB = 0;
    for (let i = 0; i < world.provinces.length; i++) {
      const pr = world.provinces[i];
      const provSeats = world.constituencies.filter((s) => s.provinceId === pr.id);
      let alignScore = 0;
      for (let s = 0; s < provSeats.length; s++) {
        alignScore += gradeAPartyPower[provSeats[s].partyId] || 0;
      }
      if (pr.clan && gradeAPartyPower[pr.clan.partyId]) alignScore += gradeAPartyPower[pr.clan.partyId] * 1.5;

      const porkB = TH26.round1(alignScore > 0 ? Math.min(8.0, 1.2 + alignScore * 0.45 + (rng ? rng.float(0, 0.8) : 0.3)) : 0.5);
      pr.porkBudgetB = porkB;
      totalPorkB += porkB;

      if (alignScore > 0) {
        boostedProvs++;
        pr.approval = TH26.round1(TH26.clamp((pr.approval || 50) + 1.8, 8, 95));
        if (pr.clan) pr.clan.power = TH26.round1(TH26.clamp((pr.clan.power || 50) + 1.4, 15, 96));
      } else {
        pr.approval = TH26.round1(TH26.clamp((pr.approval || 50) - 0.7, 8, 95));
      }
    }

    if (world.tick > 0 && TH26.addPublicDebtDelta && world.economy) {
      const gdpB = Math.max(12000, (world.economy.gdpTrillionThb || 18.5) * 1000);
      const fiscalImpactPct = TH26.clamp((totalPorkB / gdpB) * 100 * 0.22, 0.05, 0.42);
      TH26.addPublicDebtDelta(world, TH26.round4(fiscalImpactPct));
    }

    world.parliament.lastPorkSummary = {
      dateTh: TH26.tickToDateObj(world.tick).th,
      boostedProvs,
      totalPorkB: TH26.round1(totalPorkB)
    };
  }

  function pickDefectionDestination(world, party, ldr, rivals, rng) {
    const ldrId6 = (ldr && ldr.mind && ldr.mind.ideology6) || party.ideology6 || {};
    const keys = (TH26.Mind && TH26.Mind.IDEOLOGY_KEYS) || ['econ', 'social', 'national', 'authority', 'welfare', 'decentral'];
    let best = rivals[0];
    let bestScore = -1e9;
    for (let i = 0; i < rivals.length; i++) {
      const rp = rivals[i];
      const rpId6 = rp.ideology6 || {};
      let dist = 0;
      for (let k = 0; k < keys.length; k++) {
        const ak = keys[k];
        dist += Math.abs((ldrId6[ak] || 0) - (rpId6[ak] || 0));
      }
      const ideoCloseness = 100 - (dist / (keys.length * 2));
      const fundsScore = Math.min(30, (rp.fundsM || 0) * 0.12);
      const govBonus = rp.inGovernment ? 14 : 0;
      let relBonus = 0;
      if (ldr && ldr.mind && Array.isArray(ldr.mind.relations) && rp.leaderId) {
        const rel = ldr.mind.relations.find((r) => r && r.targetId === rp.leaderId);
        if (rel) relBonus = (rel.trust + rel.warmth - rel.grudge * 1.4) * 0.15;
      }
      const sc = ideoCloseness * 0.55 + fundsScore + govBonus + relBonus + (rng ? rng.float(-8, 8) : 0);
      if (sc > bestScore) {
        bestScore = sc;
        best = rp;
      }
    }
    return best;
  }

  // Trigger a Faction Revolt evaluation (autonomous monthly OR God-Sandbox trigger) — R1-11
  function evaluateFactionRevolt(world, party, faction, rng, forceMassDefect) {
    if (!world || !party || !faction) return null;
    const ldr = world.npcById[faction.leaderId] || world.npcById[party.leaderId];
    const partyLdr = world.npcById[party.leaderId];
    const quotaGap = Math.max(0, (faction.quotaMinisters || 0) - (faction.actualMinisters || 0));
    const grievances = faction.grievanceCount || 0;

    let chosenId = 'NEGOTIATE_QUOTA';
    let reasonTh = 'ต่อรองโควตาภายในพรรค';

    if (forceMassDefect) {
      chosenId = 'MASS_DEFECT';
      reasonTh = 'มุ้งตัดสินใจยกก๊วนย้ายพรรค';
    } else {
      const dec = TH26.Mind.evaluateOptions(world, ldr, 'FACTION_REVOLT', [
        {
          id: 'NEGOTIATE_QUOTA',
          label: `ยื่นคำขาดต่อรองโควตารัฐมนตรีภายใน${party.name}`,
          baseScore: 44 + faction.loyalty * 0.20 - grievances * 7 - quotaGap * 4,
          values: { order: 0.8, prosperity: 0.7 },
          drives: { power: 0.85 },
          targetId: partyLdr ? partyLdr.id : null,
          relationSign: 1,
          risk: 14
        },
        {
          id: 'THREATEN_COBRA',
          label: 'ปล่อยข่าวกดดันสื่อ ขู่โหวตสวนเป็นงูเห่าในศึก ม.151',
          baseScore: 38 + Math.max(0, 50 - faction.satisfaction) * 0.50 + quotaGap * 4,
          values: { autonomy: 0.85, glory: 0.6 },
          drives: { power: 0.95, honor: 0.6 },
          targetId: partyLdr ? partyLdr.id : null,
          relationSign: -1,
          risk: 26
        },
        {
          id: 'MASS_DEFECT',
          label: 'แตกหัก! พา ส.ส. ยกมุ้งย้ายสังกัดพรรคอื่น',
          baseScore: 28 + Math.max(0, 48 - faction.loyalty) * 0.75 + grievances * 10 + quotaGap * 5 + (faction.cobraReady ? 8 : 0),
          values: { autonomy: 1.0, glory: 0.7 },
          drives: { power: 1.0, vengeance: 0.85 },
          targetId: partyLdr ? partyLdr.id : null,
          relationSign: -1,
          boldness: 1.15,
          risk: 36
        }
      ], rng);
      chosenId = dec.chosen.id;
      reasonTh = dec.reasonTh;
    }

    faction.lastDemandTick = world.tick;

    if (chosenId === 'NEGOTIATE_QUOTA') {
      const relief = quotaGap > 0 ? 4 : 7;
      faction.satisfaction = TH26.round1(TH26.clamp(faction.satisfaction + relief, 10, 95));
      faction.cobraReady = false;
      if (quotaGap > 0 || !party.inGovernment) {
        faction.grievanceCount = grievances + 1;
      }
      if (partyLdr && ldr && partyLdr.id !== ldr.id && grievances >= 1) {
        TH26.Mind.updateRelation(ldr, partyLdr.id, partyLdr.name, { trust: -4, grudge: 4 });
      }
      TH26.addChronicle(
        world, 'POLITICS',
        `${faction.name} (${party.name}) ยื่นข้อเสนอต่อรองโควตางบและเก้าอี้รัฐมนตรี`,
        `${faction.leaderName} เข้าพบแกนนำพรรคเพื่อเจรจาจัดสรรโควตาใหม่ (${reasonTh}) ลดแรงกดดันภายในพรรคชั่วคราว`,
        faction.leaderId, 'minor', `ความพึงพอใจมุ้งฟื้นตัวเป็น ${faction.satisfaction}%`
      );
      return { action: 'NEGOTIATE_QUOTA', movedSeats: 0 };
    }

    if (chosenId === 'THREATEN_COBRA') {
      faction.cobraReady = true;
      faction.grievanceCount = grievances + 1;
      faction.loyalty = TH26.round1(TH26.clamp((faction.loyalty || 50) - 5, 10, 96));
      if (partyLdr && ldr && partyLdr.id !== ldr.id) {
        TH26.Mind.updateRelation(ldr, partyLdr.id, partyLdr.name, { trust: -8, grudge: 8 });
      }
      if (world.society && world.society.media) {
        world.society.media.socialViralTemp = Math.round(TH26.clamp((world.society.media.socialViralTemp || 48) + 6, 18, 95));
      }
      TH26.addChronicle(
        world, 'POLITICS',
        `คลื่นใต้น้ำ${party.name}! ${faction.name} ขู่โหวตสวนศึกสภาหลังพลาดโควตา ครม.`,
        `${faction.leaderName} (${faction.seatCount} เสียงในมุ้ง) ส่งสัญญาณไม่พอใจ (${reasonTh}) เสี่ยงกลายเป็นกลุ่มงูเห่าในศึกอภิปราย`,
        faction.leaderId, 'major', `โควตาที่ได้ ${faction.actualMinisters}/${faction.quotaMinisters} เก้าอี้`
      );
      return { action: 'THREATEN_COBRA', movedSeats: 0 };
    }

    // MASS_DEFECT: Move faction leader + 3-8 constituency MPs cleanly (preserving exact 400+100=500 MPs!)
    const rivals = world.parties.filter((rp) => rp.active && rp.id !== party.id);
    if (!rivals.length) return { action: 'NONE', movedSeats: 0 };
    const destParty = pickDefectionDestination(world, party, ldr, rivals, rng);

    const curCabIds = new Set((world.parliament.cabinet || []).map((c) => c && c.ministerId).filter(Boolean));
    const allMovableSeats = world.constituencies.filter((s) => {
      if (s.partyId !== party.id || s.mpId === party.leaderId || s.mpId === world.parliament.pmNpcId) return false;
      const n = world.npcById[s.mpId];
      return !!(n && n.alive && !n.retired && !n.disqualified);
    });

    const canMoveLeader = !!(ldr && ldr.alive && !ldr.retired && !ldr.disqualified &&
      ldr.partyId === party.id && ldr.id !== party.leaderId && ldr.id !== world.parliament.pmNpcId &&
      (ldr.roleType === 'MP' || ldr.roleType === 'LEADER' || ldr.roleType === 'CLAN_HEAD'));

    const leaderSeat = canMoveLeader ? allMovableSeats.find((s) => s.mpId === ldr.id) : null;
    const followerSeats = allMovableSeats
      .filter((s) => !leaderSeat || s.id !== leaderSeat.id)
      .sort((a, b) => {
        const aCab = curCabIds.has(a.mpId) ? 1 : 0;
        const bCab = curCabIds.has(b.mpId) ? 1 : 0;
        if (aCab !== bCab) return aCab - bCab;
        const aSameProv = (ldr && ldr.provinceId && a.provinceId === ldr.provinceId) ? 0 : 1;
        const bSameProv = (ldr && ldr.provinceId && b.provinceId === ldr.provinceId) ? 0 : 1;
        return aSameProv - bSameProv;
      });
    const orderedSeats = leaderSeat ? [leaderSeat].concat(followerSeats) : followerSeats;
    const moveCount = Math.min(
      orderedSeats.length > 6 ? rng.int(3, 8) : Math.max(0, orderedSeats.length - 1),
      Math.max(3, faction.seatCount || 3)
    );
    if (moveCount <= 0) return { action: 'NONE', movedSeats: 0 };

    const defectorLdr = canMoveLeader ? ldr : (orderedSeats[0] ? world.npcById[orderedSeats[0].mpId] : null);
    const defectorName = defectorLdr ? defectorLdr.name : faction.leaderName;
    const defectorId = defectorLdr ? defectorLdr.id : faction.leaderId;

    let moved = 0;
    let cabinetMinisterMoved = false;
    for (let i = 0; i < moveCount && i < orderedSeats.length; i++) {
      const seat = orderedSeats[i];
      seat.partyId = destParty.id;
      const mpNpc = world.npcById[seat.mpId];
      if (mpNpc) {
        mpNpc.partyId = destParty.id;
        mpNpc.humanThought = (defectorLdr && mpNpc.id === defectorLdr.id)
          ? `นำ${faction.name} ยกมุ้งย้ายจาก${party.name}สู่${destParty.name}`
          : `ย้ายพรรคยกมุ้งตาม ${defectorName} สู่${destParty.name}`;
        if (curCabIds.has(mpNpc.id)) cabinetMinisterMoved = true;
      }
      moved++;
    }
    if (canMoveLeader && !leaderSeat) {
      ldr.partyId = destParty.id;
      ldr.humanThought = `นำ${faction.name} ยกมุ้งย้ายจาก${party.name}สู่${destParty.name}`;
      if (curCabIds.has(ldr.id)) cabinetMinisterMoved = true;
    }

    if (moved > 0) {
      if (Array.isArray(party.factions)) {
        const fIdx = party.factions.indexOf(faction);
        if (fIdx >= 0) party.factions.splice(fIdx, 1);
      }

      if (TH26.recountSeats) TH26.recountSeats(world);

      if (partyLdr && defectorLdr && partyLdr.id !== defectorLdr.id) {
        TH26.Mind.updateRelation(partyLdr, defectorLdr.id, defectorLdr.name, { trust: -35, grudge: 35, warmth: -25 });
        TH26.Mind.updateRelation(defectorLdr, partyLdr.id, partyLdr.name, { trust: -30, grudge: 25, warmth: -20 });
        TH26.Mind.addMemory(world, partyLdr, 'BETRAYAL', `ถูก ${defectorLdr.name} (${faction.name}) พา ส.ส. ยกมุ้ง ${moved} คนย้ายซบ${destParty.name}`, 85, defectorLdr.id, false);
      }

      if (world.parliament && Array.isArray(world.parliament.floorCrossings)) {
        world.parliament.floorCrossings.unshift({
          tick: world.tick,
          dateTh: TH26.tickToDateObj(world.tick).th,
          mpId: defectorId,
          mpName: `${defectorName} (ยกมุ้ง ${moved} เขต)`,
          provinceName: 'ยกมุ้ง',
          districtNo: 'ยกมุ้ง',
          fromParty: party.name,
          toParty: destParty.name
        });
        if (world.parliament.floorCrossings.length > 25) world.parliament.floorCrossings.length = 25;
      }

      if (party.inGovernment && !destParty.inGovernment) {
        world.parliament.govStability = TH26.round1(TH26.clamp((world.parliament.govStability || 55) - 5.0, 8, 100));
      } else if (party.inGovernment && destParty.inGovernment) {
        world.parliament.govStability = TH26.round1(TH26.clamp((world.parliament.govStability || 55) - 2.5, 8, 100));
      } else if (!party.inGovernment && destParty.inGovernment) {
        world.parliament.govStability = TH26.round1(TH26.clamp((world.parliament.govStability || 55) + 2.0, 8, 100));
      }

      TH26.addChronicle(
        world, 'POLITICS',
        `แผ่นดินไหวพรรค! ${faction.name} พา ส.ส. ยกมุ้ง ${moved} คนย้ายจาก${party.name}ซบ${destParty.name}`,
        `${defectorName} ประกาศแตกหัก (${reasonTh}) ขน ส.ส. เขต ${moved} ที่นั่งย้ายขั้วสะเทือนสมดุลเสียงในสภาทันที`,
        defectorId, 'headline', `ย้ายพรรคยกมุ้ง ${moved} ที่นั่ง`
      );

      if (TH26.allocateCabinet && (cabinetMinisterMoved || party.inGovernment !== destParty.inGovernment)) {
        TH26.allocateCabinet(world, rng);
      } else if (TH26.syncSpeakersOnly) {
        TH26.syncSpeakersOnly(world);
      }

      ensurePartyFactions(world, rng);
      if (destParty.totalSeats >= 35 && Array.isArray(destParty.factions) && defectorLdr && defectorLdr.partyId === destParty.id && defectorLdr.id !== destParty.leaderId) {
        const alreadyLeads = destParty.factions.some((f) => f && f.leaderId === defectorLdr.id);
        if (!alreadyLeads) {
          if (destParty.factions.length < 5) {
            destParty.factions.push({
              id: `FAC_${destParty.id}_DEF_${world.tick}`,
              name: faction.name,
              archetype: faction.archetype || 'BAAN_YAI',
              leaderId: defectorLdr.id,
              leaderName: defectorLdr.name,
              seatCount: moved,
              quotaMinisters: 0,
              actualMinisters: 0,
              satisfaction: 66,
              loyalty: 62,
              cobraReady: false,
              grievanceCount: 0,
              lastDemandTick: world.tick
            });
          } else {
            const targetFac = destParty.factions.find((f) => f.archetype === faction.archetype) || destParty.factions[destParty.factions.length - 1];
            if (targetFac) targetFac.seatCount = (targetFac.seatCount || 0) + moved;
          }
          ensurePartyFactions(world, rng);
        }
      }
    }
    return { action: 'MASS_DEFECT', movedSeats: moved, destPartyId: destParty.id, destPartyName: destParty.name, leaderId: defectorId };
  }

  // Monthly Cadence: Faction satisfaction/revolts, Cross-Ideology MOU backlash, and Expired Promise 1.6x penalty
  function stepFactionsAndPromisesMonthly(world, rng) {
    if (!world || !world.parliament) return;
    ensurePartyFactions(world, rng);

    // 1. Cross-Ideology MOU Backlash Drain
    const mou = world.parliament.coalitionMou;
    if (mou && mou.crossIdeology && mou.backlashMonthsLeft > 0) {
      mou.backlashMonthsLeft--;
      const oppParties = world.parties.filter((p) => p.active && !p.inGovernment).sort((a, b) => b.totalSeats - a.totalSeats);
      const topOpp = oppParties[0];
      for (let i = 0; i < world.parties.length; i++) {
        const p = world.parties[i];
        if (p.active && p.inGovernment) {
          p.popularity = TH26.round1(TH26.clamp((p.popularity || 10) - 0.45, 2, 65));
        }
      }
      if (topOpp) {
        topOpp.popularity = TH26.round1(TH26.clamp((topOpp.popularity || 10) + 0.55, 2, 65));
      }
    }

    // 2. Check Expired Active Pledges -> 1.6x Betrayal Penalty!
    const pledges = world.parliament.activePledges || [];
    if (!Array.isArray(world.parliament.pledgeHistory)) world.parliament.pledgeHistory = [];
    for (let i = 0; i < pledges.length; i++) {
      const pl = pledges[i];
      if (pl.status !== 'PENDING') continue;
      if (world.tick >= pl.deadlineTick) {
        pl.status = 'BROKEN';
        pl.resolvedDateTh = TH26.tickToDateObj(world.tick).th;
        const pen = TH26.round1((pl.basePenalty || 3.0) * BROKEN_PROMISE_PENALTY_MULT);
        const party = world.parties.find((p) => p.id === pl.partyId);
        const grp = (world.society && world.society.groups || []).find((g) => g.id === pl.groupId);
        if (grp) grp.approval = TH26.round1(TH26.clamp(grp.approval - pen, 8, 95));
        if (party) party.popularity = TH26.round1(TH26.clamp((party.popularity || 10) - pen * 0.55, 1, 65));
        if (world.society && world.society.media) {
          world.society.media.socialViralTemp = Math.round(TH26.clamp((world.society.media.socialViralTemp || 48) + 8, 18, 95));
        }
        world.parliament.pledgeHistory.unshift({
          dateTh: pl.resolvedDateTh, partyName: pl.partyName, title: pl.title, status: 'BROKEN'
        });
        if (world.parliament.pledgeHistory.length > 24) world.parliament.pledgeHistory.length = 24;

        TH26.addChronicle(
          world, 'SCANDAL',
          `#ทวงสัญญา เดือด! ${pl.partyName} ผิดคำมั่น "${pl.title}" ครบ 2 ปี — โดนโทษคูณ 1.6x`,
          `สังคมและกลุ่มเป้าหมายไม่พอใจที่รัฐบาลไม่สามารถผลักดันนโยบายหาเสียงได้ตามกำหนด (ลดความนิยม -${pen} จุด)`,
          party ? party.leaderId : null, 'headline', 'ผิดคำสัญญาหาเสียง (1.6x Betrayal Penalty)'
        );
      }
    }

    // 3. Faction Satisfaction & Organic Revolt Check (skip during active election)
    if (world.election && world.election.active) return;
    for (let i = 0; i < world.parties.length; i++) {
      const p = world.parties[i];
      if (!p.active || !Array.isArray(p.factions) || !p.factions.length) continue;
      for (let k = 0; k < p.factions.length; k++) {
        const f = p.factions[k];
        const quotaGap = Math.max(0, (f.quotaMinisters || 0) - (f.actualMinisters || 0));
        const delta = p.inGovernment
          ? (quotaGap > 0 ? -3.4 * quotaGap : 1.2) + (world.society.overallApproval - 52) * 0.05
          : (world.society.overallApproval < 48 ? 0.4 : -1.15);
        f.satisfaction = TH26.round1(TH26.clamp(f.satisfaction + delta + rng.gaussian(0, 1.8), 10, 96));
        f.loyalty = TH26.round1(TH26.clamp(f.loyalty + (f.satisfaction < 44 ? -2.2 : 0.5), 10, 96));

        if ((f.satisfaction < 42 || f.loyalty < 40) && (world.tick - (f.lastDemandTick || -999)) >= 150 && rng.chance(0.32)) {
          evaluateFactionRevolt(world, p, f, rng, false);
          break; // At most 1 revolt per party per month
        }
      }
    }
  }

  function onGovernmentChanged(world, rng) {
    ensurePartyFactions(world, rng);
    buildCoalitionMou(world, rng);
    initPledgesForGovernment(world, rng);
  }

  TH26.FactionsPromises = {
    BROKEN_PROMISE_PENALTY_MULT,
    BLOCKED_EXTERNALLY_PENALTY_MULT,
    GRADE_A_MINISTRIES,
    MANIFESTO_BILL_MAP,
    ensurePartyFactions,
    syncFactionCabinetQuotas,
    getFactionRebelBonus,
    buildCoalitionMou,
    initPledgesForGovernment,
    onBillResolved,
    distributePorkBudget,
    evaluateFactionRevolt,
    stepMonthly: stepFactionsAndPromisesMonthly,
    onGovernmentChanged
  };
})(typeof window !== 'undefined' ? window : globalThis);
