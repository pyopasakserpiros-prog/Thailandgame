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

  // Quarterly Coalition Dinner Talks (ดินเนอร์พรรคร่วมรัฐบาล!)
  function runCoalitionDinnerTalks(world, rng) {
    if (world.election.active) return;
    const govParties = world.parties.filter((p) => p.active && p.inGovernment);
    if (govParties.length < 2) return;
    const pm = world.npcById[world.parliament.pmNpcId];
    if (!pm || !pm.alive) return;

    let frictionCount = 0;
    let lowestTrustPartner = null;
    for (let i = 0; i < govParties.length; i++) {
      const p = govParties[i];
      if (p.id === world.parliament.pmPartyId) continue;
      const ldr = world.npcById[p.leaderId];
      if (!ldr || !ldr.alive) continue;
      const myMins = world.parliament.cabinet.filter((c) => c.partyId === p.id).length;
      const fairShare = Math.max(1, Math.round((p.totalSeats / Math.max(1, world.parliament.govSeats)) * 19));
      const unhappy = myMins < fairShare - 1 || world.society.overallApproval < 45;
      if (unhappy) {
        frictionCount++;
        lowestTrustPartner = p;
        TH26.Mind.updateRelation(ldr, pm.id, pm.name, { trust: -6, grudge: 5 });
      } else {
        TH26.Mind.updateRelation(ldr, pm.id, pm.name, { trust: 4, warmth: 3 });
      }
    }

    if (frictionCount > 0 && lowestTrustPartner) {
      world.parliament.govStability = TH26.round1(TH26.clamp(world.parliament.govStability - 4.5, 8, 96));
      TH26.addChronicle(
        world, 'POLITICS',
        `ดินเนอร์พรรคร่วมรัฐบาลตึงเครียด! ${lowestTrustPartner.name} ส่งสัญญาณทวงโควตางบ-กระทรวง`,
        `วงหารือพรรคร่วมเกิดรอยร้าวจากสัดส่วนเก้าอี้และกระแสสังคม ทำให้เสถียรภาพรัฐบาลอ่อนตัวลงเหลือ ${world.parliament.govStability}%`,
        lowestTrustPartner.leaderId, 'major', 'ความไม่ลงรอยเรื่องโควตากระทรวงและคะแนนนิยมรัฐบาล'
      );
    } else if (rng.chance(0.35)) {
      world.parliament.govStability = TH26.round1(TH26.clamp(world.parliament.govStability + 2.5, 8, 96));
      TH26.addChronicle(
        world, 'POLITICS',
        `ดินเนอร์พรรคร่วมรัฐบาลชื่นมื่น! ${govParties.length} พรรคจับมือยืนยันหนุน ${pm.name} ครบเทอม`,
        `แกนนำพรรคร่วมโชว์ภาพเอกภาพ สยบข่าวลือปรับ ครม. และเรียกความเชื่อมั่นตลาดหุ้น`,
        pm.id, 'minor', 'ความสัมพันธ์พรรคร่วมรัฐบาลอยู่ในเกณฑ์ดี'
      );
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
    world.society.media.socialViralTemp = Math.min(96, (world.society.media.socialViralTemp || 50) + 14);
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
