// ============================================================================
// 18_sovereign_markets_reforms.js — Milestone 6 (v0.9.0):
// Sovereign 10Y Bond Market, Credit Rating Agency Engine &
// 8 Structural Policy Regimes (with Autonomous Human Core Shifts)
// ============================================================================
(function (root) {
  'use strict';

  const TH26 = (root.TH26 = root.TH26 || {});

  const CREDIT_RATINGS = ['AAA', 'AA+', 'AA', 'AA-', 'A+', 'A', 'A-', 'BBB+', 'BBB', 'BBB-', 'BB+'];
  const RATING_SPREADS = [-0.62, -0.54, -0.45, -0.35, -0.24, -0.15, -0.07, 0.00, 0.36, 0.82, 1.65];

  const POLICY_REGIME_SPECS = {
    vatRatePct: {
      labelTh: 'อัตราภาษีมูลค่าเพิ่ม (VAT)',
      options: [7, 8, 10],
      labels: { 7: '7% (ตรึงอัตราเดิม พยุงกำลังซื้อ)', 8: '8% (ขยับปานกลาง เสริมรายได้คลัง)', 10: '10% (เต็มเพดาน ลดหนี้เร็ว)' }
    },
    carbonPricing: {
      labelTh: 'ภาษีคาร์บอน & CBAM',
      options: ['NONE', 'VOLUNTARY', 'CARBON_TAX_BORDER'],
      labels: {
        NONE: 'ยังไม่เก็บภาษีคาร์บอน',
        VOLUNTARY: 'ตลาดคาร์บอนเครดิตสมัครใจ',
        CARBON_TAX_BORDER: 'เก็บภาษีคาร์บอน + CBAM เต็มรูปแบบ'
      }
    },
    tradeTariffMode: {
      labelTh: 'นโยบายภาษีการค้า & FTA',
      options: ['OPEN_FTA', 'BALANCED', 'PROTECTIVE'],
      labels: {
        OPEN_FTA: 'เปิดเสรี FTA เต็มสูบ',
        BALANCED: 'สมดุลเปิดกว้าง-คุ้มครองเป็นจุด',
        PROTECTIVE: 'กำแพงภาษีคุ้มครอง SME/เกษตร'
      }
    },
    gridAccessMode: {
      labelTh: 'โครงข่ายไฟฟ้าเสรี (Direct PPA)',
      options: ['SINGLE_BUYER', 'TPA_PILOT', 'FULL_DEREGULATED'],
      labels: {
        SINGLE_BUYER: 'รัฐรับซื้อไฟรายเดียว (EGAT)',
        TPA_PILOT: 'เปิดสายส่งเสรีนำร่อง (TPA Pilot)',
        FULL_DEREGULATED: 'เปิดเสรีโซลาร์-ซื้อขายไฟตรงเต็มรูป'
      }
    },
    retirementAge: {
      labelTh: 'เกณฑ์อายุเกษียณราชการ/ประกันสังคม',
      options: [60, 63, 65],
      labels: { 60: '60 ปี (เกณฑ์เดิม)', 63: '63 ปี (ขยายระยะเปลี่ยนผ่าน)', 65: '65 ปี (รับมือสังคมสูงวัยเต็มขั้น)' }
    },
    digitalPlatformTax: {
      labelTh: 'ภาษีแพลตฟอร์มดิจิทัลต่างชาติ',
      options: ['EXEMPT', 'MODERATE_3', 'STRICT_7'],
      labels: {
        EXEMPT: 'ยกเว้น/เก็บเฉพาะพื้นฐาน',
        MODERATE_3: 'เก็บภาษี E-Service 3%',
        STRICT_7: 'เก็บภาษีแพลตฟอร์ม 7% + คุมข้อมูล'
      }
    },
    foreignLeaseYears: {
      labelTh: 'เพดานเช่าที่ดินต่างชาติระยะยาว',
      options: [30, 50, 99],
      labels: {
        30: 'สูงสุด 30 ปี (เกณฑ์อนุรักษ์เดิม)',
        50: 'ขยายเป็น 50 ปี (ดึงดูดทุนเขตเศรษฐกิจ)',
        99: 'เช่าระยะยาว 99 ปี (แม่เหล็ก FDI)'
      }
    },
    botMandate: {
      labelTh: 'กรอบพันธกิจและอิสระธนาคารแห่งประเทศไทย',
      options: ['INDEPENDENT', 'GROWTH_DUAL', 'GOV_SUBORDINATE'],
      labels: {
        INDEPENDENT: 'อิสระเต็มที่ (ยึดเสถียรภาพเงินเฟ้อ)',
        GROWTH_DUAL: 'พันธกิจคู่ (เงินเฟ้อ + กระตุ้นโต)',
        GOV_SUBORDINATE: 'รัฐบาลกำกับทิศดอกเบี้ยใกล้ชิด'
      }
    }
  };

  function defaultPolicyRegimes() {
    return {
      vatRatePct: 7,
      vatShockMonthsLeft: 0,
      carbonPricing: 'NONE',
      tradeTariffMode: 'BALANCED',
      gridAccessMode: 'SINGLE_BUYER',
      retirementAge: 60,
      digitalPlatformTax: 'EXEMPT',
      foreignLeaseYears: 30,
      botMandate: 'INDEPENDENT',
      lastShiftTick: -999,
      lastShiftByKey: {}
    };
  }

  function defaultSovereignState(world) {
    const rate = (world && world.economy && typeof world.economy.policyRatePct === 'number') ? world.economy.policyRatePct : 1.5;
    return {
      bondYield10YPct: TH26.round2(rate + 1.05),
      creditRating: 'BBB+',
      outlook: 'STABLE', // POSITIVE | STABLE | NEGATIVE
      bidToCover: 2.15,
      foreignHoldingPct: 16.5,
      lastRatingTick: 0,
      yieldHistory: [{ tick: 0, val: TH26.round2(rate + 1.05) }],
      history: []
    };
  }

  function ensureSovereignState(world) {
    if (!world) return null;
    if (!world.sovereign || typeof world.sovereign !== 'object') {
      world.sovereign = defaultSovereignState(world);
    }
    const sv = world.sovereign;
    const maxTick = (typeof world.tick === 'number' && Number.isFinite(world.tick) && world.tick >= 0) ? world.tick : 0;
    if (typeof sv.bondYield10YPct !== 'number' || !Number.isFinite(sv.bondYield10YPct)) sv.bondYield10YPct = 2.55;
    if (!CREDIT_RATINGS.includes(sv.creditRating)) sv.creditRating = 'BBB+';
    if (!['POSITIVE', 'STABLE', 'NEGATIVE'].includes(sv.outlook)) sv.outlook = 'STABLE';
    if (typeof sv.bidToCover !== 'number' || !Number.isFinite(sv.bidToCover)) sv.bidToCover = 2.15;
    if (typeof sv.foreignHoldingPct !== 'number' || !Number.isFinite(sv.foreignHoldingPct)) sv.foreignHoldingPct = 16.5;
    if (typeof sv.lastRatingTick !== 'number' || !Number.isFinite(sv.lastRatingTick) || sv.lastRatingTick < 0) sv.lastRatingTick = 0;
    else if (sv.lastRatingTick > maxTick) sv.lastRatingTick = maxTick;
    if (!Array.isArray(sv.yieldHistory)) sv.yieldHistory = [];
    else sv.yieldHistory = sv.yieldHistory.filter((x) => x && typeof x === 'object');
    if (!Array.isArray(sv.history)) sv.history = [];
    else sv.history = sv.history.filter((x) => x && typeof x === 'object');

    if (!world.policyRegimes || typeof world.policyRegimes !== 'object') {
      world.policyRegimes = defaultPolicyRegimes();
    }
    const pr = world.policyRegimes;
    const def = defaultPolicyRegimes();
    Object.keys(POLICY_REGIME_SPECS).forEach((k) => {
      if (!POLICY_REGIME_SPECS[k].options.includes(pr[k])) pr[k] = def[k];
    });
    if (typeof pr.vatShockMonthsLeft !== 'number' || !Number.isFinite(pr.vatShockMonthsLeft) || pr.vatShockMonthsLeft < 0) pr.vatShockMonthsLeft = 0;
    else if (pr.vatShockMonthsLeft > 24) pr.vatShockMonthsLeft = 24;
    if (typeof pr.lastShiftTick !== 'number' || !Number.isFinite(pr.lastShiftTick)) pr.lastShiftTick = -999;
    else if (pr.lastShiftTick > maxTick) pr.lastShiftTick = maxTick;
    if (!pr.lastShiftByKey || typeof pr.lastShiftByKey !== 'object' || Array.isArray(pr.lastShiftByKey)) {
      pr.lastShiftByKey = {};
    }

    return { sovereign: sv, policyRegimes: pr };
  }

  function getFiscalAndMacroEffects(world) {
    const { policyRegimes: pr, sovereign: sv } = ensureSovereignState(world);
    let taxReliefMonthly = 0; // negative reduces publicDebtPct growth
    let growthOffset = 0;
    let inflationOffset = 0;
    let fdiOffset = 0;
    let exportOffset = 0;
    let ftOffset = 0;
    let smeOffset = 0;
    let agingRelief = 0;

    if (pr.vatRatePct === 8) {
      taxReliefMonthly -= 0.045;
      growthOffset -= 0.08;
      if ((pr.vatShockMonthsLeft || 0) > 0) inflationOffset += 0.25;
    } else if (pr.vatRatePct === 10) {
      taxReliefMonthly -= 0.095;
      growthOffset -= 0.18;
      if ((pr.vatShockMonthsLeft || 0) > 0) inflationOffset += 0.55;
    }

    if (pr.carbonPricing === 'VOLUNTARY') {
      exportOffset += 1.2;
      fdiOffset += 0.8;
    } else if (pr.carbonPricing === 'CARBON_TAX_BORDER') {
      taxReliefMonthly -= 0.025;
      exportOffset += 3.5;
      fdiOffset += 2.2;
      smeOffset -= 1.8;
    }

    if (pr.tradeTariffMode === 'OPEN_FTA') {
      exportOffset += 3.0;
      fdiOffset += 2.5;
      smeOffset -= 2.5;
    } else if (pr.tradeTariffMode === 'PROTECTIVE') {
      exportOffset -= 2.5;
      fdiOffset -= 2.0;
      smeOffset += 3.2;
    }

    if (pr.gridAccessMode === 'TPA_PILOT') {
      ftOffset -= 0.10;
      fdiOffset += 1.8;
    } else if (pr.gridAccessMode === 'FULL_DEREGULATED') {
      ftOffset -= 0.24;
      fdiOffset += 4.0;
      growthOffset += 0.12;
    }

    if (pr.retirementAge === 63) {
      agingRelief += 4.5;
      taxReliefMonthly -= 0.015;
    } else if (pr.retirementAge === 65) {
      agingRelief += 9.0;
      taxReliefMonthly -= 0.03;
    }

    if (pr.digitalPlatformTax === 'MODERATE_3') {
      taxReliefMonthly -= 0.015;
      smeOffset += 1.0;
    } else if (pr.digitalPlatformTax === 'STRICT_7') {
      taxReliefMonthly -= 0.035;
      smeOffset += 2.0;
      fdiOffset -= 1.0;
    }

    if (pr.foreignLeaseYears === 50) {
      fdiOffset += 3.0;
      growthOffset += 0.10;
    } else if (pr.foreignLeaseYears === 99) {
      fdiOffset += 6.5;
      growthOffset += 0.20;
    }

    if (pr.botMandate === 'GROWTH_DUAL') {
      growthOffset += 0.10;
      inflationOffset += 0.20;
    } else if (pr.botMandate === 'GOV_SUBORDINATE') {
      growthOffset += 0.14;
      inflationOffset += 0.45;
    }

    // Credit rating + foreign bond demand FDI feedback (BBB+ is index 7)
    const rIdx = CREDIT_RATINGS.indexOf(sv.creditRating);
    if (rIdx >= 0) {
      fdiOffset += (7 - rIdx) * 1.4;
    }
    fdiOffset += (TH26.finiteNum(sv.foreignHoldingPct, 16.5) - 16.5) * 0.12;

    return {
      taxReliefMonthly: TH26.round4 ? TH26.round4(taxReliefMonthly) : Number(taxReliefMonthly.toFixed(4)),
      growthOffset: TH26.round2(growthOffset),
      inflationOffset: TH26.round2(inflationOffset),
      fdiOffset: TH26.round2(fdiOffset),
      exportOffset: TH26.round2(exportOffset),
      ftOffset: TH26.round2(ftOffset),
      smeOffset: TH26.round2(smeOffset),
      agingRelief: TH26.round1(agingRelief)
    };
  }

  function setPolicyRegime(world, key, value, rng, actorId) {
    const spec = POLICY_REGIME_SPECS[key];
    if (!spec || !spec.options.includes(value)) return false;
    const { policyRegimes: pr } = ensureSovereignState(world);
    if (pr[key] === value) return false;

    const prev = pr[key];
    pr[key] = value;
    pr.lastShiftTick = world.tick;
    if (key === 'vatRatePct') {
      if (value > prev) pr.vatShockMonthsLeft = 12;
      else if (value <= 7) pr.vatShockMonthsLeft = 0;
    }

    const actor = (actorId && world.npcById[actorId]) || (world.parliament && world.npcById[world.parliament.pmNpcId]) || null;
    pr.lastShiftByKey = pr.lastShiftByKey || {};
    pr.lastShiftByKey[key] = { pmId: actor ? actor.id : null, tick: world.tick };
    const valLabel = spec.labels[value] || String(value);

    // R2-04: Immediate socio-political reactions ONLY (structural PM2.5, agingRelief & SOE_GRID effects run cleanly without toggle exploits!)
    if (key === 'vatRatePct' && value >= 10) {
      world.society.unrest = TH26.round1(TH26.clamp(TH26.finiteNum(world.society.unrest, 18) + 4.5, 0, 100));
    } else if (key === 'foreignLeaseYears' && value >= 99) {
      world.society.unrest = TH26.round1(TH26.clamp(TH26.finiteNum(world.society.unrest, 18) + 5.5, 0, 100));
    } else if (key === 'retirementAge' && value >= 65) {
      world.society.unrest = TH26.round1(TH26.clamp(TH26.finiteNum(world.society.unrest, 18) + 3.0, 0, 100));
    }

    TH26.addChronicle(
      world, 'ECONOMY',
      `ปรับโครงสร้างชาติ! ${spec.labelTh} → "${valLabel}"`,
      `${actor ? actor.name : 'รัฐบาล'} ประกาศปรับ${spec.labelTh} จาก "${spec.labels[prev] || prev}" เป็น "${valLabel}" ส่งแรงกระเพื่อมสู่ตลาดพันธบัตรและเศรษฐกิจทันที`,
      actor ? actor.id : null, 'headline', 'นโยบายโครงสร้างระยะยาว (v0.9.0)'
    );

    if (world.bus) {
      world.bus.emit('POLICY_REGIME_CHANGED', world, { key, prev, value }, rng || null);
    }
    return true;
  }

  function stepSovereignMonthly(world, rng) {
    const { sovereign: sv, policyRegimes: pr } = ensureSovereignState(world);
    const eco = world.economy;
    if (!eco) return;
    if ((pr.vatShockMonthsLeft || 0) > 0) pr.vatShockMonthsLeft--;

    const stability = (world.parliament && typeof world.parliament.govStability === 'number') ? world.parliament.govStability : 55;
    let ratingChangeEvent = null;

    // 1. Quarterly Sovereign Credit Rating Assessment FIRST (so Yield & Upgrade/Downgrade Chronicle reflect updated rating!)
    if ((world.tick - (sv.lastRatingTick || 0)) >= 90) {
      sv.lastRatingTick = world.tick;
      const dev = eco.development || { infra: 55, industry: 55, education: 55, health: 60, climate: 50, fiscal: 60 };
      const structAvg = (dev.infra + dev.industry + dev.education + dev.fiscal) / 4;
      const transp = world.corruption ? world.corruption.transparencyIndex : 50;

      // Fundamental sovereign score centered around BBB+ (score ~55)
      const score = 56
        + (66 - eco.publicDebtPct) * 0.85
        + (eco.gdpGrowthPct - 2.3) * 3.8
        + (structAvg - 56) * 0.38
        + (transp - 50) * 0.25
        + (stability - 55) * 0.14
        + (pr.botMandate === 'GOV_SUBORDINATE' ? -7.5 : pr.botMandate === 'GROWTH_DUAL' ? -2.0 : 1.5)
        + ((world.constitution && world.constitution.constitutionalDebtCeilingPct <= 65) ? 4.0 : 0);

      const desiredIdx = Math.round(TH26.clamp(7 - (score - 55) / 8.5, 0, CREDIT_RATINGS.length - 1));
      const curIdx = CREDIT_RATINGS.indexOf(sv.creditRating);

      // Move max 1 notch per quarter with hysteresis to avoid flip-flop
      if (desiredIdx < curIdx && score > (55 + (7 - curIdx + 1) * 8.5 + 2.5)) {
        const nextR = CREDIT_RATINGS[curIdx - 1];
        sv.creditRating = nextR;
        sv.outlook = 'STABLE';
        ratingChangeEvent = { type: 'UPGRADE', rating: nextR };
      } else if (desiredIdx > curIdx && score < (55 + (7 - curIdx - 1) * 8.5 - 2.5)) {
        const nextR = CREDIT_RATINGS[curIdx + 1];
        sv.creditRating = nextR;
        sv.outlook = 'NEGATIVE';
        ratingChangeEvent = { type: 'DOWNGRADE', rating: nextR };
      } else {
        sv.outlook = desiredIdx < curIdx ? 'POSITIVE' : desiredIdx > curIdx ? 'NEGATIVE' : 'STABLE';
      }
    }

    // 2. Compute 10-Year Thai Sovereign Bond Yield (with updated credit rating, inflation & auction tail)
    const rIdx = Math.max(0, CREDIT_RATINGS.indexOf(sv.creditRating));
    const ratingSpread = RATING_SPREADS[rIdx] !== undefined ? RATING_SPREADS[rIdx] : (rIdx - 7) * 0.34;
    const debtSpread = Math.max(0, eco.publicDebtPct - 62) * 0.055;
    const infSpread = Math.max(0, TH26.finiteNum(eco.inflationPct, 1.8) - 2.0) * 0.14;
    const btcTailSpread = sv.bidToCover < 1.50 ? (1.50 - sv.bidToCover) * 0.45 : 0;
    const decreeActiveOrRecent = !!(world.defense && (world.defense.emergencyDecreeDaysLeft > 0 || (world.tick - TH26.finiteNum(world.defense.lastEmergencyDecreeTick, -999)) <= 30));
    const polRisk = (stability < 45 ? (45 - stability) * 0.025 : 0) + (world.society.activeProtests ? world.society.activeProtests.length * 0.08 : 0) + (decreeActiveOrRecent ? 0.18 : 0);
    const botCredSpread = pr.botMandate === 'GOV_SUBORDINATE' ? 0.55 : pr.botMandate === 'GROWTH_DUAL' ? 0.16 : -0.05;
    const brakeDiscount = (world.constitution && world.constitution.constitutionalDebtCeilingPct <= 65) ? -0.18 : 0;
    // R2-12: Global bond/rates/oil contagion spread (zero in normal months, reacts to US_FED_HIKE/CUT & global slumps!)
    const ext = world.external || {};
    const gGrowth = TH26.finiteNum(ext.globalGrowthPct, 2.7);
    const oilUsd = TH26.finiteNum(ext.oilPriceUsd, 77);
    const fedSpread = TH26.finiteNum(ext.globalRateSpread, 0);
    const globalRiskSpread = TH26.clamp(
      (gGrowth < 2.2 ? (2.2 - gGrowth) * 0.18 : 0) +
      (oilUsd > 92 ? (oilUsd - 92) * 0.010 : 0) +
      fedSpread,
      -0.35, 1.35
    );

    const targetYield = TH26.clamp(
      eco.policyRatePct + 0.92 + ratingSpread + debtSpread + infSpread + btcTailSpread + polRisk + botCredSpread + brakeDiscount + globalRiskSpread,
      1.15, 7.85
    );
    sv.bondYield10YPct = TH26.round2(TH26.clamp(sv.bondYield10YPct * 0.65 + targetYield * 0.35 + rng.float(-0.08, 0.08), 1.10, 8.20));

    // Auction Bid-to-Cover & Foreign Bond Ownership
    const targetBtc = TH26.clamp(
      2.35 - (sv.bondYield10YPct - 2.6) * 0.25 - Math.max(0, eco.publicDebtPct - 68) * 0.03 + (eco.gdpGrowthPct - 2.2) * 0.08 - Math.max(0, globalRiskSpread) * 0.22,
      1.15, 3.20
    );
    sv.bidToCover = TH26.round2(TH26.clamp(sv.bidToCover * 0.60 + targetBtc * 0.40 + rng.float(-0.06, 0.06), 1.10, 3.40));
    const targetForeign = TH26.clamp(16.5 + (7 - rIdx) * 1.8 - polRisk * 2.5 - globalRiskSpread * 3.2, 6.0, 28.0);
    sv.foreignHoldingPct = TH26.round1(TH26.clamp(sv.foreignHoldingPct * 0.85 + targetForeign * 0.15 + rng.float(-0.3, 0.3), 5.0, 30.0));

    sv.yieldHistory.push({ tick: world.tick, val: sv.bondYield10YPct });
    if (sv.yieldHistory.length > 60) sv.yieldHistory.shift();

    if (ratingChangeEvent) {
      const nextR = ratingChangeEvent.rating;
      sv.history.unshift({
        dateTh: TH26.tickToDateObj(world.tick).th,
        rating: nextR,
        change: ratingChangeEvent.type,
        yieldPct: sv.bondYield10YPct,
        debtPct: eco.publicDebtPct
      });
      if (sv.history.length > 20) sv.history.length = 20;
      if (ratingChangeEvent.type === 'UPGRADE') {
        TH26.addChronicle(
          world, 'ECONOMY',
          `ข่าวดีตลาดเงินโลก! สถาบันจัดอันดับปรับเพิ่มเครดิตไทยเป็น "${nextR}"`,
          `วินัยการคลังและพื้นฐานเศรษฐกิจดันเรตติ้งไทยขึ้นสู่ ${nextR} กดบอนด์ยีลด์ 10 ปีล่าสุดอยู่ที่ ${sv.bondYield10YPct}%`,
          null, 'headline', `หนี้สาธารณะ ${eco.publicDebtPct}% GDP`
        );
      } else {
        TH26.addChronicle(
          world, 'ECONOMY',
          `เตือนภัยเศรษฐกิจ! สถาบันจัดอันดับหั่นเครดิตไทยลงเหลือ "${nextR}"`,
          `แรงกดดันหนี้สาธารณะ (${eco.publicDebtPct}%) และความเสี่ยงเชิงนโยบายฉุดเรตติ้งไทยลงสู่ ${nextR} ดันบอนด์ยีลด์ 10 ปีล่าสุดแตะ ${sv.bondYield10YPct}%`,
          null, 'headline', `Bid-to-Cover ประมูลพันธบัตร ${sv.bidToCover}x`
        );
      }
    }

    // 3. R2-12: Full 8-Regime Ideology-Weighted Autonomous Policy Shift Pool (all 24 options reachable, anti-self-flip-flop!)
    if (world.election && world.election.active) return;
    if ((world.tick - pr.lastShiftTick) < 360) return;
    if (!rng.chance(0.20)) return;

    const pm = world.parliament && world.parliament.pmNpcId ? world.npcById[world.parliament.pmNpcId] : null;
    if (!pm) return;

    const pmId6 = (pm.mind && pm.mind.ideology6) || { econ: 0, social: 0, national: 0, authority: 0, welfare: 0, decentral: 0 };
    const debt = eco.publicDebtPct || 64;
    const gdp = eco.gdpGrowthPct || 2.3;
    const inf = eco.inflationPct || 1.8;
    const sme = eco.smeHealth || 55;
    const app = (world.society && world.society.overallApproval) || 52;
    const unr = (world.society && TH26.finiteNum(world.society.unrest, 18)) || 18;
    const aging = (world.clusters && world.clusters.agingWorkforceStrain) || 40;
    const ft = (world.clusters && world.clusters.ftRateBaht) || 4.18;
    const peakPm = (world.climate && world.climate.peakPm25) || 60;
    const fdi = TH26.finiteNum(ext.fdiIndex, 100);
    const expIdx = TH26.finiteNum(ext.exportDemandIndex, 100);
    const cheapImp = TH26.finiteNum(ext.cheapImportPressure, 44);
    const euRel = TH26.getBlocRelation ? TH26.getBlocRelation(world, 'EU', 66) : 66;
    const mofTens = (world.pillars && world.pillars.bot && world.pillars.bot.mofTension) || 30;
    const lastByKey = pr.lastShiftByKey || {};

    const candidates = [];
    const addCand = (key, val, pressure, axis, extra) => {
      if (pr[key] === val) return;
      const last = lastByKey[key];
      if (last && last.pmId === pm.id && (world.tick - (last.tick || -9999)) < 1460) return;
      let ideoDot = 0;
      if (axis) {
        const aKeys = Object.keys(axis);
        for (let ai = 0; ai < aKeys.length; ai++) {
          const ak = aKeys[ai];
          ideoDot += ((pmId6[ak] || 0) * axis[ak]) / 380;
        }
      }
      candidates.push(Object.assign({
        key, val, pressure, axis,
        rankScore: pressure + ideoDot * 1.4 + rng.float(-6, 6)
      }, extra || {}));
    };

    // 1. VAT (7 / 8 / 10)
    if (debt >= 68) addCand('vatRatePct', 8, 22 + (debt - 68) * 1.8, { econ: 35, welfare: -20 }, { risk: 24, values: { order: 0.9, legacy: 0.6 } });
    if (debt >= 74) addCand('vatRatePct', 10, 18 + (debt - 74) * 2.4, { econ: 45, welfare: -35 }, { risk: 38, values: { order: 1.0, legacy: 0.8 } });
    if (debt < 62 || app < 46) addCand('vatRatePct', 7, 20 + Math.max(0, 62 - debt) * 1.4 + Math.max(0, 48 - app) * 0.8, { welfare: 55, econ: -25 }, { risk: 14, values: { prosperity: 0.9, kin: 0.5 } });

    // 2. Carbon Pricing (NONE / VOLUNTARY / CARBON_TAX_BORDER)
    if (pr.carbonPricing === 'NONE') addCand('carbonPricing', 'VOLUNTARY', 18 + (peakPm > 85 ? 8 : 0), { social: 35, econ: 15 }, { risk: 16, reform: 0.5, values: { legacy: 0.9, prosperity: 0.5 } });
    if (euRel >= 60 || peakPm > 95 || pr.carbonPricing === 'VOLUNTARY') addCand('carbonPricing', 'CARBON_TAX_BORDER', 18 + (euRel >= 66 ? 6 : 0) + (peakPm > 95 ? 8 : 0), { social: 60, welfare: 25, national: -20 }, { risk: 26, reform: 0.9, values: { legacy: 1.0, justice: 0.7 } });
    if (sme < 46) addCand('carbonPricing', 'NONE', 16 + (46 - sme) * 0.9, { social: -45, national: 30 }, { risk: 20, values: { prosperity: 0.9 } });

    // 3. Trade Tariffs (OPEN_FTA / BALANCED / PROTECTIVE)
    if (expIdx < 98 || fdi < 98) addCand('tradeTariffMode', 'OPEN_FTA', 18 + Math.max(0, 100 - expIdx) * 0.6, { econ: 60, national: -45 }, { risk: 22, values: { prosperity: 1.0 } });
    if (cheapImp > 52 || sme < 50) addCand('tradeTariffMode', 'PROTECTIVE', 18 + Math.max(0, cheapImp - 50) * 0.7 + Math.max(0, 52 - sme) * 0.5, { national: 65, econ: -40, welfare: 25 }, { risk: 22, values: { order: 0.8, kin: 0.7 } });
    addCand('tradeTariffMode', 'BALANCED', 12, { econ: 10, national: 10 }, { risk: 12, values: { order: 0.8 } });

    // 4. Grid Access (SINGLE_BUYER / TPA_PILOT / FULL_DEREGULATED)
    if (pr.gridAccessMode === 'SINGLE_BUYER' && ft > 4.05) addCand('gridAccessMode', 'TPA_PILOT', 20 + (ft - 4.0) * 18, { econ: 35, decentral: 40 }, { risk: 20, reform: 0.6, values: { prosperity: 0.9 } });
    if (ft > 4.25 || pr.gridAccessMode === 'TPA_PILOT') addCand('gridAccessMode', 'FULL_DEREGULATED', 19 + Math.max(0, ft - 4.15) * 16, { econ: 55, decentral: 65, authority: -35 }, { risk: 28, reform: 1.0, values: { prosperity: 1.0, autonomy: 0.7 } });
    addCand('gridAccessMode', 'SINGLE_BUYER', 10, { authority: 50, decentral: -50, national: 35 }, { risk: 18, values: { order: 0.9 } });

    // 5. Retirement Age (60 / 63 / 65)
    if (aging > 48 && pr.retirementAge === 60) addCand('retirementAge', 63, 18 + (aging - 48) * 1.1, { econ: 35, welfare: -20 }, { risk: 24, values: { order: 0.8, legacy: 0.8 } });
    if (aging > 56 && pr.retirementAge === 63) addCand('retirementAge', 65, 17 + (aging - 56) * 1.3, { econ: 50, welfare: -35 }, { risk: 34, values: { order: 0.9, legacy: 0.8 } });
    if (aging < 45) addCand('retirementAge', 60, 14, { welfare: 60, econ: -35 }, { risk: 14, values: { kin: 0.8, prosperity: 0.6 } });

    // 6. Digital Platform Tax (EXEMPT / MODERATE_3 / STRICT_7)
    if (pr.digitalPlatformTax === 'EXEMPT') addCand('digitalPlatformTax', 'MODERATE_3', 18 + (cheapImp > 46 ? 6 : 0), { welfare: 30, national: 25 }, { risk: 16, values: { justice: 0.8, prosperity: 0.6 } });
    if (cheapImp > 50 || debt >= 68 || pr.digitalPlatformTax === 'MODERATE_3') addCand('digitalPlatformTax', 'STRICT_7', 17 + Math.max(0, cheapImp - 48) * 0.6 + (debt >= 70 ? 6 : 0), { national: 55, authority: 40, econ: -35 }, { risk: 24, values: { justice: 0.8, order: 0.8 } });
    if (fdi < 94) addCand('digitalPlatformTax', 'EXEMPT', 15 + (94 - fdi) * 0.7, { econ: 55, authority: -35 }, { risk: 18, values: { prosperity: 0.9 } });

    // 7. Foreign Land Lease (30 / 50 / 99)
    if (fdi < 102 && pr.foreignLeaseYears === 30) addCand('foreignLeaseYears', 50, 17 + Math.max(0, 102 - fdi) * 0.7, { econ: 50, national: -30 }, { risk: 24, values: { prosperity: 1.0 } });
    if ((fdi < 100 || gdp < 2.2 || (pmId6.econ || 0) > 25) && pr.foreignLeaseYears >= 50) addCand('foreignLeaseYears', 99, 16 + Math.max(0, 100 - fdi) * 0.6 + ((pmId6.econ || 0) > 25 ? 8 : 0), { econ: 70, national: -60 }, { risk: 38, values: { prosperity: 1.0, glory: 0.6 } });
    if (unr > 35) addCand('foreignLeaseYears', 30, 16 + (unr - 35) * 0.5, { national: 70, econ: -35 }, { risk: 16, values: { order: 0.8, kin: 0.7 } });

    // 8. BOT Mandate (INDEPENDENT / GROWTH_DUAL / GOV_SUBORDINATE)
    if (gdp < 2.4 || sme < 52) addCand('botMandate', 'GROWTH_DUAL', 17 + Math.max(0, 2.4 - gdp) * 8, { econ: -25, welfare: 35, authority: 20 }, { risk: 24, values: { prosperity: 0.9 } });
    if (gdp < 2.0 || mofTens > 55) addCand('botMandate', 'GOV_SUBORDINATE', 14 + Math.max(0, mofTens - 50) * 0.5, { authority: 70, econ: -35, decentral: -35 }, { risk: 42, corrupt: 42, drives: { power: 1.2 }, values: { glory: 0.6 } });
    if (inf > 2.6 || sv.bondYield10YPct > 3.5) addCand('botMandate', 'INDEPENDENT', 22 + Math.max(0, sv.bondYield10YPct - 3.3) * 10, { authority: -45, econ: 35 }, { risk: 14, values: { order: 1.1, justice: 0.9 } });

    if (!candidates.length) return;
    candidates.sort((a, b) => b.rankScore - a.rankScore);
    const chosenCands = [candidates[0]];
    for (let ci = 1; ci < candidates.length && chosenCands.length < 2; ci++) {
      if (candidates[ci].key !== chosenCands[0].key) chosenCands.push(candidates[ci]);
    }

    const mindOpts = chosenCands.map((cd, idx) => {
      const sp = POLICY_REGIME_SPECS[cd.key];
      return {
        id: 'ENACT_' + idx,
        candKey: cd.key,
        candVal: cd.val,
        label: `เดินหน้าปรับ${sp.labelTh} เป็น "${sp.labels[cd.val] || cd.val}"`,
        baseScore: 44 + Math.min(14, Math.max(0, cd.pressure * 0.35)),
        axis: cd.axis,
        values: cd.values || { prosperity: 0.9, glory: 0.6 },
        drives: cd.drives,
        reform: cd.reform || 0.4,
        corrupt: cd.corrupt || 0,
        risk: cd.risk || 24
      };
    });
    mindOpts.push({
      id: 'KEEP',
      label: 'คงนโยบายโครงสร้างเดิมไว้ก่อน เพื่อลดแรงเสียดทานทางการเมือง',
      baseScore: 47,
      values: { order: 0.9 },
      drives: { security: 0.8 },
      risk: 10
    });

    const dec = TH26.Mind.evaluateOptions(world, pm, 'POLICY_REGIME_SHIFT', mindOpts, rng);
    if (dec.chosen && dec.chosen.candKey) {
      setPolicyRegime(world, dec.chosen.candKey, dec.chosen.candVal, rng, pm.id);
    }
  }

  TH26.Sovereign = {
    RATINGS: CREDIT_RATINGS,
    POLICY_SPECS: POLICY_REGIME_SPECS,
    ensureState: ensureSovereignState,
    getEffects: getFiscalAndMacroEffects,
    setPolicyRegime,
    stepMonthly: stepSovereignMonthly
  };
})(typeof window !== 'undefined' ? window : globalThis);
