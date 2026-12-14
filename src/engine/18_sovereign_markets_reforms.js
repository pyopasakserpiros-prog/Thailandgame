// ============================================================================
// 18_sovereign_markets_reforms.js — Milestone 6 (v0.9.0):
// Sovereign 10Y Bond Market, Credit Rating Agency Engine &
// 8 Structural Policy Regimes (with Autonomous Human Core Shifts)
// ============================================================================
(function (root) {
  'use strict';

  const TH26 = (root.TH26 = root.TH26 || {});

  const CREDIT_RATINGS = ['AAA', 'AA+', 'AA', 'AA-', 'A+', 'A', 'A-', 'BBB+', 'BBB', 'BBB-', 'BB+'];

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
      carbonPricing: 'NONE',
      tradeTariffMode: 'BALANCED',
      gridAccessMode: 'SINGLE_BUYER',
      retirementAge: 60,
      digitalPlatformTax: 'EXEMPT',
      foreignLeaseYears: 30,
      botMandate: 'INDEPENDENT',
      lastShiftTick: -999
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
    if (typeof sv.bondYield10YPct !== 'number' || !Number.isFinite(sv.bondYield10YPct)) sv.bondYield10YPct = 2.55;
    if (!CREDIT_RATINGS.includes(sv.creditRating)) sv.creditRating = 'BBB+';
    if (!['POSITIVE', 'STABLE', 'NEGATIVE'].includes(sv.outlook)) sv.outlook = 'STABLE';
    if (typeof sv.bidToCover !== 'number' || !Number.isFinite(sv.bidToCover)) sv.bidToCover = 2.15;
    if (typeof sv.foreignHoldingPct !== 'number' || !Number.isFinite(sv.foreignHoldingPct)) sv.foreignHoldingPct = 16.5;
    if (!Array.isArray(sv.yieldHistory)) sv.yieldHistory = [];
    if (!Array.isArray(sv.history)) sv.history = [];

    if (!world.policyRegimes || typeof world.policyRegimes !== 'object') {
      world.policyRegimes = defaultPolicyRegimes();
    }
    const pr = world.policyRegimes;
    const def = defaultPolicyRegimes();
    Object.keys(POLICY_REGIME_SPECS).forEach((k) => {
      if (!POLICY_REGIME_SPECS[k].options.includes(pr[k])) pr[k] = def[k];
    });
    if (typeof pr.lastShiftTick !== 'number' || !Number.isFinite(pr.lastShiftTick)) pr.lastShiftTick = -999;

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
      inflationOffset += 0.25;
    } else if (pr.vatRatePct === 10) {
      taxReliefMonthly -= 0.095;
      growthOffset -= 0.18;
      inflationOffset += 0.55;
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

    // Credit rating FDI feedback (BBB+ is index 7)
    const rIdx = CREDIT_RATINGS.indexOf(sv.creditRating);
    if (rIdx >= 0) {
      fdiOffset += (7 - rIdx) * 1.4;
    }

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

    const actor = (actorId && world.npcById[actorId]) || (world.parliament && world.npcById[world.parliament.pmNpcId]) || null;
    const valLabel = spec.labels[value] || String(value);

    // Immediate socio-political reactions to sensitive structural shifts
    if (key === 'vatRatePct' && value >= 10) {
      world.society.unrest = TH26.round1(TH26.clamp(TH26.finiteNum(world.society.unrest, 18) + 4.5, 0, 100));
    } else if (key === 'foreignLeaseYears' && value >= 99) {
      world.society.unrest = TH26.round1(TH26.clamp(TH26.finiteNum(world.society.unrest, 18) + 5.5, 0, 100));
    } else if (key === 'retirementAge' && value >= 65) {
      world.society.unrest = TH26.round1(TH26.clamp(TH26.finiteNum(world.society.unrest, 18) + 3.0, 0, 100));
    } else if (key === 'carbonPricing' && value === 'CARBON_TAX_BORDER' && world.provinces) {
      for (let i = 0; i < world.provinces.length; i++) {
        world.provinces[i].pm25 = TH26.round1(Math.max(12, (world.provinces[i].pm25 || 35) * 0.90));
      }
    }

    if (key === 'retirementAge' && world.clusters) {
      world.clusters.agingWorkforceStrain = TH26.round1(TH26.clamp((world.clusters.agingWorkforceStrain || 40) - (value > prev ? 4.5 : -3.5), 10, 95));
    }

    if (key === 'gridAccessMode' && world.clusters && Array.isArray(world.clusters.soes)) {
      const egat = world.clusters.soes.find((s) => s.id === 'SOE_EGAT' || (s.sector && s.sector.includes('พลังงาน')));
      if (egat && value === 'FULL_DEREGULATED') {
        egat.profitB = TH26.round1(egat.profitB - 6.5);
      }
    }

    TH26.addChronicle(
      world, 'ECONOMY',
      `ปรับโครงสร้างชาติ! ${spec.labelTh} → "${valLabel}"`,
      `${actor ? actor.name : 'รัฐบาล'} ประกาศปรับ${spec.labelTh} จาก "${spec.labels[prev] || prev}" เป็น "${valLabel}" ส่งแรงกระเพื่อมสู่ตลาดพันธบัตรและเศรษฐกิจทันที`,
      actor ? actor.id : null, 'headline', 'นโยบายโครงสร้างระยะยาว (v0.9.0)'
    );

    if (world.bus && rng) {
      world.bus.emit('POLICY_REGIME_CHANGED', world, { key, prev, value }, rng);
    }
    return true;
  }

  function stepSovereignMonthly(world, rng) {
    const { sovereign: sv, policyRegimes: pr } = ensureSovereignState(world);
    const eco = world.economy;
    if (!eco) return;

    // 1. Compute 10-Year Thai Sovereign Bond Yield
    const rIdx = Math.max(0, CREDIT_RATINGS.indexOf(sv.creditRating));
    const ratingSpread = (rIdx - 7) * 0.34; // BBB+ (7) = 0, A- (6) = -0.34, BBB (8) = +0.34, BB+ (10) = +1.02
    const debtSpread = Math.max(0, eco.publicDebtPct - 62) * 0.055;
    const stability = (world.parliament && typeof world.parliament.govStability === 'number') ? world.parliament.govStability : 55;
    const decreeActiveOrRecent = !!(world.defense && (world.defense.emergencyDecreeDaysLeft > 0 || (world.tick - TH26.finiteNum(world.defense.lastEmergencyDecreeTick, -999)) <= 30));
    const polRisk = (stability < 45 ? (45 - stability) * 0.025 : 0) + (world.society.activeProtests ? world.society.activeProtests.length * 0.08 : 0) + (decreeActiveOrRecent ? 0.18 : 0);
    const botCredSpread = pr.botMandate === 'GOV_SUBORDINATE' ? 0.55 : pr.botMandate === 'GROWTH_DUAL' ? 0.16 : -0.05;
    const brakeDiscount = (world.constitution && world.constitution.constitutionalDebtCeilingPct <= 65) ? -0.18 : 0;

    const targetYield = TH26.clamp(
      eco.policyRatePct + 0.92 + ratingSpread + debtSpread + polRisk + botCredSpread + brakeDiscount,
      1.15, 7.85
    );
    sv.bondYield10YPct = TH26.round2(TH26.clamp(sv.bondYield10YPct * 0.65 + targetYield * 0.35 + rng.float(-0.08, 0.08), 1.10, 8.20));

    // Auction Bid-to-Cover & Foreign Bond Ownership
    const targetBtc = TH26.clamp(
      2.35 - (sv.bondYield10YPct - 2.6) * 0.25 - Math.max(0, eco.publicDebtPct - 68) * 0.03 + (eco.gdpGrowthPct - 2.2) * 0.08,
      1.15, 3.20
    );
    sv.bidToCover = TH26.round2(TH26.clamp(sv.bidToCover * 0.60 + targetBtc * 0.40 + rng.float(-0.06, 0.06), 1.10, 3.40));
    const targetForeign = TH26.clamp(16.5 + (7 - rIdx) * 1.8 - polRisk * 2.5, 6.0, 28.0);
    sv.foreignHoldingPct = TH26.round1(TH26.clamp(sv.foreignHoldingPct * 0.85 + targetForeign * 0.15 + rng.float(-0.3, 0.3), 5.0, 30.0));

    sv.yieldHistory.push({ tick: world.tick, val: sv.bondYield10YPct });
    if (sv.yieldHistory.length > 60) sv.yieldHistory.shift();

    // 2. Quarterly Sovereign Credit Rating Assessment (every 90 days)
    if ((world.tick - (sv.lastRatingTick || 0)) >= 90) {
      sv.lastRatingTick = world.tick;
      const dev = eco.development || { infra: 55, industry: 55, education: 55, health: 60, climate: 50, fiscal: 60 };
      const structAvg = (dev.infra + dev.industry + dev.education + dev.fiscal) / 4;
      const transp = world.corruption ? world.corruption.transparencyIndex : 50;

      // Fundamental sovereign score centered around BBB+ (score ~55)
      let score = 56
        + (66 - eco.publicDebtPct) * 0.85
        + (eco.gdpGrowthPct - 2.3) * 3.8
        + (structAvg - 56) * 0.38
        + (transp - 50) * 0.25
        + (stability - 55) * 0.14
        + (pr.botMandate === 'GOV_SUBORDINATE' ? -7.5 : pr.botMandate === 'GROWTH_DUAL' ? -2.0 : 1.5)
        + ((world.constitution && world.constitution.constitutionalDebtCeilingPct <= 65) ? 4.0 : 0);

      let desiredIdx = Math.round(TH26.clamp(7 - (score - 55) / 8.5, 2, CREDIT_RATINGS.length - 1));
      const curIdx = CREDIT_RATINGS.indexOf(sv.creditRating);

      // Move max 1 notch per quarter with hysteresis to avoid flip-flop
      if (desiredIdx < curIdx && score > (55 + (7 - curIdx + 1) * 8.5 + 2.5)) {
        const nextR = CREDIT_RATINGS[curIdx - 1];
        sv.creditRating = nextR;
        sv.outlook = 'STABLE';
        sv.history.unshift({
          dateTh: TH26.tickToDateObj(world.tick).th,
          rating: nextR,
          change: 'UPGRADE',
          yieldPct: sv.bondYield10YPct,
          debtPct: eco.publicDebtPct
        });
        if (sv.history.length > 20) sv.history.length = 20;
        TH26.addChronicle(
          world, 'ECONOMY',
          `ข่าวดีตลาดเงินโลก! สถาบันจัดอันดับปรับเพิ่มเครดิตไทยเป็น "${nextR}"`,
          `วินัยการคลังและพื้นฐานเศรษฐกิจดันเรตติ้งไทยขึ้นสู่ ${nextR} ช่วยลดต้นทุนบอนด์ 10 ปีลงเหลือ ${sv.bondYield10YPct}%`,
          null, 'headline', `หนี้สาธารณะ ${eco.publicDebtPct}% GDP`
        );
      } else if (desiredIdx > curIdx && score < (55 + (7 - curIdx - 1) * 8.5 - 2.5)) {
        const nextR = CREDIT_RATINGS[curIdx + 1];
        sv.creditRating = nextR;
        sv.outlook = 'NEGATIVE';
        sv.history.unshift({
          dateTh: TH26.tickToDateObj(world.tick).th,
          rating: nextR,
          change: 'DOWNGRADE',
          yieldPct: sv.bondYield10YPct,
          debtPct: eco.publicDebtPct
        });
        if (sv.history.length > 20) sv.history.length = 20;
        TH26.addChronicle(
          world, 'ECONOMY',
          `เตือนภัยเศรษฐกิจ! สถาบันจัดอันดับหั่นเครดิตไทยลงเหลือ "${nextR}"`,
          `แรงกดดันหนี้สาธารณะ (${eco.publicDebtPct}%) และความเสี่ยงเชิงนโยบายฉุดเรตติ้งไทยลงสู่ ${nextR} ดันบอนด์ยีลด์ 10 ปีพุ่ง`,
          null, 'headline', `Bid-to-Cover ประมูลพันธบัตร ${sv.bidToCover}x`
        );
      } else {
        sv.outlook = desiredIdx < curIdx ? 'POSITIVE' : desiredIdx > curIdx ? 'NEGATIVE' : 'STABLE';
      }
    }

    // 3. Autonomous Government / Cabinet Structural Regime Shift (Human Core!)
    if (world.election && world.election.active) return;
    if ((world.tick - pr.lastShiftTick) < 360) return;
    if (!rng.chance(0.18)) return;

    const pm = world.parliament && world.parliament.pmNpcId ? world.npcById[world.parliament.pmNpcId] : null;
    if (!pm) return;

    // Pick a high-relevance policy regime shift based on current macro pressures
    let candKey = 'gridAccessMode';
    let candVal = 'TPA_PILOT';
    if (eco.publicDebtPct >= 72 && pr.vatRatePct === 7) {
      candKey = 'vatRatePct'; candVal = 8;
    } else if (eco.publicDebtPct < 60 && pr.vatRatePct > 7) {
      candKey = 'vatRatePct'; candVal = 7;
    } else if (world.clusters && world.clusters.agingWorkforceStrain > 55 && pr.retirementAge === 60) {
      candKey = 'retirementAge'; candVal = 63;
    } else if (pr.gridAccessMode === 'SINGLE_BUYER' && world.clusters && world.clusters.ftRateBaht > 4.10) {
      candKey = 'gridAccessMode'; candVal = 'TPA_PILOT';
    } else if (pr.carbonPricing === 'NONE') {
      candKey = 'carbonPricing'; candVal = 'VOLUNTARY';
    } else if (pr.digitalPlatformTax === 'EXEMPT') {
      candKey = 'digitalPlatformTax'; candVal = 'MODERATE_3';
    } else {
      candKey = rng.pick(Object.keys(POLICY_REGIME_SPECS));
      const opts = POLICY_REGIME_SPECS[candKey].options.filter((o) => o !== pr[candKey]);
      if (!opts.length) return;
      candVal = rng.pick(opts);
    }

    const spec = POLICY_REGIME_SPECS[candKey];
    const dec = TH26.Mind.evaluateOptions(world, pm, 'POLICY_REGIME_SHIFT', [
      { id: 'ENACT', label: `เดินหน้าปรับ${spec.labelTh} เป็น "${spec.labels[candVal] || candVal}"`, baseScore: 48, values: { prosperity: 0.9, glory: 0.7 }, reform: 0.6, risk: 26 },
      { id: 'KEEP', label: `คง${spec.labelTh} ไว้ตามเดิม เพื่อลดแรงเสียดทานทางการเมือง`, baseScore: 46, values: { order: 0.9 }, drives: { security: 0.8 }, risk: 10 }
    ], rng);

    if (dec.chosen.id === 'ENACT') {
      setPolicyRegime(world, candKey, candVal, rng, pm.id);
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
