// ============================================================================
// 12_political_drama_backroom.js — Coalition Dinner Talks (ดินเนอร์พรรคร่วม),
// Viral #Boycott Scandals triggering SEC (ก.ล.ต.), and 6 Deep Institutional Bills
// ============================================================================
(function (root) {
  'use strict';

  const TH26 = (root.TH26 = root.TH26 || {});

  // 6 New Deep Thai Bills wired into 04_parliament_cabinet.js BILL_CATALOG (Total 16 Bills!)
  const EXTRA_DEEP_BILLS = [
    {
      id: 'VOLUNTARY_CONSCRIPTION',
      oneTime: true,
      title: 'พ.ร.บ. ปฏิรูประบบเกณฑ์ทหารสู่ระบบสมัครใจ',
      ministry: 'MOD',
      costB: 38,
      axis: { social: 55, authority: -55 },
      effects: { voluntaryConscription: true, devEdu: 1.0 },
      groupImpact: { youth: 12, middle: 5, bureaucrat: -6 }
    },
    {
      id: 'POLICE_REFORM_ACT',
      oneTime: true,
      title: 'พ.ร.บ. ปฏิรูปสำนักงานตำรวจแห่งชาติและแยกอำนาจสอบสวน',
      ministry: 'PMO',
      costB: 42,
      axis: { social: 45, decentral: 40, authority: -35 },
      effects: { policeTrustBoost: 10, corruptionDeterrence: 6 },
      groupImpact: { youth: 8, middle: 8, sme: 4, bureaucrat: -5 }
    },
    {
      id: 'STOP_CANE_BURNING',
      oneTime: true,
      title: 'พ.ร.บ. ควบคุมการเผาอ้อย-ข้าวโพดและอุดหนุนเครื่องตัดอ้อยสด',
      ministry: 'MOAC',
      costB: 95,
      axis: { social: 35, welfare: 25 },
      effects: { stopCaneBurning: true, devClimate: 3.0, debtDelta: 0.35 },
      groupImpact: { middle: 7, youth: 7, elderly: 5, farmer: -2 }
    },
    {
      id: 'SOFT_POWER_FUND',
      oneTime: true,
      title: 'พ.ร.บ. กองทุนส่งเสริม Soft Power อาหาร ภาพยนตร์ และเศรษฐกิจสร้างสรรค์',
      ministry: 'MCUL',
      costB: 55,
      axis: { econ: 20, social: 25 },
      effects: { softPowerBoost: 8, gdpBoost: 0.22, debtDelta: 0.25 },
      groupImpact: { youth: 7, sme: 6, labor: 3 }
    },
    {
      id: 'MHESI_AI_SEMICON',
      title: 'พ.ร.บ. วิจัยเซมิคอนดักเตอร์และศูนย์นวัตกรรม AI แห่งชาติ (อว.)',
      ministry: 'MHESI',
      costB: 135,
      axis: { econ: 45, social: 25 },
      effects: { devIndustry: 3.2, devEdu: 1.8, debtDelta: 0.45 },
      groupImpact: { youth: 8, tycoon: 7, middle: 5 }
    },
    {
      id: 'ANTI_GREY_SCAM_ACT',
      oneTime: true,
      title: 'พ.ร.บ. ปราบปรามทุนสีเทา บัญชีม้า และอาชญากรรมไซเบอร์ข้ามชาติ',
      ministry: 'MDES',
      costB: 48,
      axis: { national: 40, authority: 25 },
      effects: { greyCapitalDrop: 12, corruptionDeterrence: 5 },
      groupImpact: { elderly: 8, middle: 8, sme: 6, bureaucrat: 3 }
    }
  ];

  // Register extra bills into TH26.BILL_CATALOG if loaded
  if (TH26.BILL_CATALOG) {
    for (let i = 0; i < EXTRA_DEEP_BILLS.length; i++) {
      if (!TH26.BILL_CATALOG.some((b) => b.id === EXTRA_DEEP_BILLS[i].id)) {
        TH26.BILL_CATALOG.push(EXTRA_DEEP_BILLS[i]);
      }
    }
  }

  function applyExtraBillEffects(world, bill) {
    if (!bill || !bill.effects) return;
    const ef = bill.effects;
    if (ef.voluntaryConscription && world.security) {
      world.security.voluntaryConscriptionPassed = true;
      world.security.civilMilitaryTrust = TH26.round1(TH26.clamp(world.security.civilMilitaryTrust - 6, 25, 95));
    }
    if (ef.policeTrustBoost && world.security) {
      world.security.policeTrust = TH26.round1(TH26.clamp(world.security.policeTrust + ef.policeTrustBoost, 20, 95));
    }
    if (ef.stopCaneBurning && world.clusters) {
      world.clusters.sugarcaneBurningBanned = true;
    }
    if (ef.softPowerBoost && world.clusters) {
      world.clusters.softPowerIndex = TH26.round1(TH26.clamp(world.clusters.softPowerIndex + ef.softPowerBoost, 25, 94));
    }
    if (ef.greyCapitalDrop && world.security) {
      world.security.greyCapitalIndex = TH26.round1(TH26.clamp(world.security.greyCapitalIndex - ef.greyCapitalDrop, 12, 94));
    }
  }

  // Quarterly Coalition Dinner Talks (ดินเนอร์พรรคร่วมรัฐบาล!) — R1-05 Human Core & Symmetric Relations
  function runCoalitionDinnerTalks(world, rng) {
    if (!world || !world.parliament || (world.election && world.election.active)) return;
    const govParties = world.parties.filter((p) => p.active && p.inGovernment);
    if (govParties.length < 2) return;
    const pm = world.npcById[world.parliament.pmNpcId];
    if (!pm || !pm.alive || pm.retired) return;

    const cab = Array.isArray(world.parliament.cabinet) ? world.parliament.cabinet : [];
    const overallApproval = (world.society && typeof world.society.overallApproval === 'number') ? world.society.overallApproval : 55;
    const curStab = typeof world.parliament.govStability === 'number' ? world.parliament.govStability : 55;
    const mouBacklash = !!(world.parliament.coalitionMou && world.parliament.coalitionMou.crossIdeology && world.parliament.coalitionMou.backlashMonthsLeft > 0);
    const activeScandals = (world.corruption && Array.isArray(world.corruption.activeCases)) ? world.corruption.activeCases.length : 0;

    let frictionCount = 0;
    let lowestTrustPartner = null;
    let lowestTrustVal = Infinity;
    let lowestReasonTh = '';

    for (let i = 0; i < govParties.length; i++) {
      const p = govParties[i];
      if (p.id === world.parliament.pmPartyId) continue;
      const ldr = world.npcById[p.leaderId];
      if (!ldr || !ldr.alive || ldr.retired || ldr.disqualified) continue;

      const myMins = cab.filter((c) => c && c.partyId === p.id).length;
      const fairShare = Math.max(1, Math.round((p.totalSeats / Math.max(1, world.parliament.govSeats)) * 19));
      const relToPm = (ldr.mind && Array.isArray(ldr.mind.relations))
        ? ldr.mind.relations.find((r) => r && r.targetId === pm.id)
        : null;
      const curTrust = relToPm ? (relToPm.trust || 0) : 0;
      const curGrudge = relToPm ? (relToPm.grudge || 0) : 0;

      const underQuota = myMins < fairShare;
      const lowApproval = overallApproval < 54;
      const highGrudge = curGrudge >= 18;
      const lowStab = curStab < 52;
      const pressure = (underQuota ? 1 : 0) + (lowApproval ? 1 : 0) + (highGrudge ? 1 : 0) + (lowStab ? 1 : 0) + (mouBacklash ? 1 : 0) + (activeScandals >= 2 ? 1 : 0);

      let tense = false;
      let reasonTh = '';
      if (pressure > 0) {
        const dec = TH26.Mind.evaluateOptions(world, ldr, 'COALITION_LOYALTY', [
          {
            id: 'COOPERATE',
            label: 'ประนีประนอมรักษาเอกภาพพรรคร่วมรัฐบาล',
            baseScore: 46 + myMins * 1.5 - pressure * 4,
            values: { order: 0.85, prosperity: 0.7 },
            drives: { security: 0.7 },
            targetId: pm.id,
            relationSign: 1,
            risk: 14
          },
          {
            id: 'DEMAND_QUOTA',
            label: 'ทวงโควตากระทรวงและกดดันนายกฯ กลางวงดินเนอร์',
            baseScore: 34 + (underQuota ? 16 : 0) + (lowApproval ? 9 : 0) + (highGrudge ? 12 : 0) + (lowStab ? 7 : 0) + (mouBacklash ? 6 : 0) + (activeScandals >= 2 ? 6 : 0),
            values: { autonomy: 0.9, glory: 0.7 },
            drives: { power: 1.0, honor: 0.7 },
            targetId: pm.id,
            relationSign: -1,
            boldness: 1.0,
            risk: 26
          }
        ], rng);
        tense = dec.chosen.id === 'DEMAND_QUOTA';
        reasonTh = dec.reasonTh || '';
      }

      if (tense) {
        frictionCount++;
        TH26.Mind.updateRelation(ldr, pm.id, pm.name, { trust: -7, grudge: 6, warmth: -4 });
        TH26.Mind.updateRelation(pm, ldr.id, ldr.name, { trust: -6, grudge: 5, warmth: -3 });
        if (curTrust < lowestTrustVal) {
          lowestTrustVal = curTrust;
          lowestTrustPartner = p;
          lowestReasonTh = reasonTh;
        }
      } else {
        TH26.Mind.updateRelation(ldr, pm.id, pm.name, { trust: 2, warmth: 1, grudge: curGrudge > 0 ? -2 : 0 });
        TH26.Mind.updateRelation(pm, ldr.id, ldr.name, { trust: 2, warmth: 1, grudge: -1 });
      }
    }

    if (frictionCount > 0 && lowestTrustPartner) {
      const stabDrop = Math.min(4.0, 2.2 + (frictionCount - 1) * 0.8);
      world.parliament.govStability = TH26.round1(TH26.clamp(curStab - stabDrop, 8, 96));
      TH26.addChronicle(
        world, 'POLITICS',
        `ดินเนอร์พรรคร่วมรัฐบาลตึงเครียด! ${lowestTrustPartner.name} ส่งสัญญาณทวงโควตางบ-กระทรวง`,
        `วงหารือพรรคร่วมเกิดรอยร้าวจากสัดส่วนเก้าอี้และกระแสสังคม${lowestReasonTh ? ` (${lowestReasonTh})` : ''} ทำให้เสถียรภาพรัฐบาลอ่อนตัวลงเหลือ ${world.parliament.govStability}%`,
        lowestTrustPartner.leaderId, 'major', 'ความไม่ลงรอยเรื่องโควตากระทรวงและคะแนนนิยมรัฐบาล'
      );
    } else {
      const stabGain = curStab < 72 ? 1.6 : 0.8;
      world.parliament.govStability = TH26.round1(TH26.clamp(curStab + stabGain, 8, 96));
      if (rng.chance(0.35)) {
        TH26.addChronicle(
          world, 'POLITICS',
          `ดินเนอร์พรรคร่วมรัฐบาลชื่นมื่น! ${govParties.length} พรรคจับมือยืนยันหนุน ${pm.name} ครบเทอม`,
          `แกนนำพรรคร่วมโชว์ภาพเอกภาพ สยบข่าวลือปรับ ครม. และเรียกความเชื่อมั่นตลาดหุ้น`,
          pm.id, 'minor', 'ความสัมพันธ์พรรคร่วมรัฐบาลอยู่ในเกณฑ์ดี'
        );
      }
    }
  }

  // Viral #Boycott Corporate Scandal -> triggers SEC (ก.ล.ต.) oversight!
  function checkViralCorporateBoycott(world, rng) {
    if (!rng.chance(0.14)) return;
    const exposedCase = world.corruption.activeCases.find((c) => c.corpId);
    const corp = exposedCase
      ? world.economy.corporations.find((c) => c.id === exposedCase.corpId)
      : rng.pick(world.economy.corporations);
    if (!corp) return;

    const secWd = world.corruption.watchdogs.find((w) => w.id === 'SEC');
    corp.scandalPenalty += 0.032;
    world.society.media.socialViralTemp = Math.min(91, (world.society.media.socialViralTemp || 50) + 12);
    const ceo = corp.ceoId ? world.npcById[corp.ceoId] : null;
    if (ceo && ceo.alive && ceo.mind) {
      TH26.Mind.injectAffect(ceo, { stress: 14, mood: -18 });
      TH26.Mind.addMemory(world, ceo, 'SCANDAL', `กระแสสังคม #แบน${corp.ticker} กดดัน ก.ล.ต. ตรวจสอบธรรมาภิบาลบริษัท`, 72, secWd ? secWd.chiefId : null, false);
    }
    if (!exposedCase && ceo && ceo.alive && TH26.pushAuditTrailCapped && rng.chance(0.45)) {
      TH26.pushAuditTrailCapped(world, {
        id: 'TRL_BAN_' + world.tick + '_' + rng.int(10, 99),
        tick: world.tick,
        dateTh: TH26.tickToDateObj(world.tick).th,
        scope: 'CORP',
        ministryId: 'MOF',
        ministryShort: `บจ. ${corp.ticker}`,
        ministerId: ceo.id,
        ministerName: ceo.name,
        partyId: null,
        corpId: corp.id,
        corpTicker: corp.ticker,
        projectTitle: `กระแส #แบน${corp.ticker} ตรวจสอบธรรมาภิบาลและสัญญาของ ${corp.name}`,
        amountM: rng.int(65, 280),
        evidenceStrength: rng.int(44, 78),
        exposed: false
      });
    }
    TH26.addChronicle(
      world, 'ECONOMY',
      `#แบน${corp.ticker} ขึ้นเทรนด์อันดับ 1! ก.ล.ต. เข้าตรวจสอบธรรมาภิบาล ${corp.name}`,
      `กระแสโซเชียลวิจารณ์หนักหลังมีปมสงสัยเรื่องสัญญาและธรรมาภิบาล ทุบราคาหุ้น ${corp.ticker} ผันผวนทันที`,
      secWd ? secWd.chiefId : corp.ceoId, 'major',
      exposedCase ? `พัวพันคดีตรวจสอบโครงการ ${exposedCase.projectTitle}` : 'กระแสวิจารณ์ผู้บริโภคและธรรมาภิบาลบริษัทจดทะเบียน'
    );
  }

  function stepBackroomDramaMonthly(world, rng) {
    const dt = TH26.tickToDateObj(world.tick);
    if (dt.month === 1 || dt.month === 4 || dt.month === 7 || dt.month === 10) {
      runCoalitionDinnerTalks(world, rng);
    }
    checkViralCorporateBoycott(world, rng);
  }

  TH26.EXTRA_DEEP_BILLS = EXTRA_DEEP_BILLS;
  TH26.applyExtraBillEffects = applyExtraBillEffects;
  TH26.runCoalitionDinnerTalks = runCoalitionDinnerTalks;
  TH26.stepBackroomDramaMonthly = stepBackroomDramaMonthly;
})(typeof window !== 'undefined' ? window : globalThis);
