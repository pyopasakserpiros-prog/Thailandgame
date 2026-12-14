// ============================================================================
// 06_economy_set_sme.js — Equilibrium Macro Economy, Fundamental-Anchored SET,
// Fiscal Budget & Depreciation, Active BoT/MPC & 4-Sparkline History Series
// ============================================================================
(function (root) {
  'use strict';

  const TH26 = (root.TH26 = root.TH26 || {});

  const CORP_SECTORS = [
    { id: 'ENERGY', name: 'พลังงานและสาธารณูปโภค', sensitivity: 'oil' },
    { id: 'BANK', name: 'ธนาคารและการเงิน', sensitivity: 'rate' },
    { id: 'RETAIL', name: 'ค้าปลีกและพาณิชย์', sensitivity: 'consumption' },
    { id: 'TECH', name: 'โทรคมนาคมและดิจิทัล', sensitivity: 'tech' },
    { id: 'PROP', name: 'อสังหาฯ และรับเหมาก่อสร้าง', sensitivity: 'infra' },
    { id: 'FOOD', name: 'เกษตรและอาหารส่งออก', sensitivity: 'export' },
    { id: 'TOURISM', name: 'ท่องเที่ยว การบิน และโรงแรม', sensitivity: 'tourism' },
    { id: 'AUTO_EV', name: 'อุตสาหกรรมและยานยนต์ EV', sensitivity: 'fdi' }
  ];

  const CORP_PREFIXES = [
    'สยาม', 'ไทย', 'บูรพา', 'สุวรรณ', 'มหานคร', 'ธนบุรี', 'รุ่งโรจน์', 'เจริญ',
    'อัคร', 'ก้าวหน้า', 'นครา', 'พิพัฒน์', 'รัตน', 'เอเชีย', 'เจ้าพระยา', 'อันดามัน'
  ];
  const CORP_SUFFIXES = [
    'กรุ๊ป', 'โฮลดิ้งส์', 'คอร์ปอเรชั่น', 'อินดัสทรีส์', 'เอ็นเนอร์ยี', 'แบงก์',
    'รีเทล', 'เทค', 'พร็อพเพอร์ตี้', 'ฟู้ดส์', 'แอร์เวย์ส', 'โมบิลิตี้'
  ];

  function generateCorporations(rng, npcs, npcById, usedNames) {
    const corps = [];
    const usedCorpNames = new Set();
    const usedTickers = new Set();
    const count = 22;

    for (let i = 0; i < count; i++) {
      const sec = CORP_SECTORS[i % CORP_SECTORS.length];
      let name = '';
      for (let t = 0; t < 40; t++) {
        const cand = rng.pick(CORP_PREFIXES) + rng.pick(CORP_SUFFIXES) + ' (มหาชน)';
        if (!usedCorpNames.has(cand)) { usedCorpNames.add(cand); name = cand; break; }
      }
      if (!name) name = `สยามทุนทรัพย์ ${i + 1} (มหาชน)`;

      const alpha = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
      let ticker = '';
      for (let t = 0; t < 40; t++) {
        const cand = alpha[rng.int(0, alpha.length - 1)] + alpha[rng.int(0, alpha.length - 1)] + alpha[rng.int(0, alpha.length - 1)];
        if (!usedTickers.has(cand)) { usedTickers.add(cand); ticker = cand; break; }
      }

      const ceoNm = TH26.genThaiName(rng, null, usedNames);
      const ceoId = 'NPC_CEO_' + (i + 1);
      const ceo = {
        id: ceoId,
        name: ceoNm.name,
        gender: ceoNm.gender,
        age: rng.int(42, 68),
        alive: true,
        roleType: 'TYCOON',
        roleTitle: `ประธานเจ้าหน้าที่บริหาร ${ticker}`,
        partyId: null,
        provinceId: 'BKK',
        corpId: 'CORP_' + (i + 1),
        mind: TH26.Mind.createMind(rng, 'TYCOON'),
        humanThought: `กำลังวางแผนขยายส่วนแบ่งตลาดและประเมินทิศทางดอกเบี้ย`
      };
      npcs.push(ceo);
      npcById[ceo.id] = ceo;

      const basePrice = TH26.round2(rng.float(18, 175));
      const sharesM = rng.int(400, 3500);
      corps.push({
        id: 'CORP_' + (i + 1),
        ticker,
        name,
        sectorId: sec.id,
        sectorName: sec.name,
        sensitivity: sec.sensitivity,
        ceoId,
        ceoName: ceo.name,
        price: basePrice,
        fairPrice: basePrice,
        openPrice: basePrice,
        prevPrice: basePrice,
        changePct: 0,
        sharesM,
        marketCapB: TH26.round1((basePrice * sharesM) / 1000),
        profitMarginPct: TH26.round1(rng.float(6, 22)),
        govContractBoost: 0,
        scandalPenalty: 0
      });
    }
    return corps;
  }

  // R2-10: 0-RNG 5-Tourism-Hub composite index helper (BKK, PKT, CMI, CBI, SNI)
  function getTourismHubAvg(world) {
    const ext = world && world.external;
    const fb = ext ? TH26.finiteNum(ext.tourismIndex, 100) : 100;
    const hubs = world && world.clusters && world.clusters.tourismHubs;
    if (!hubs || typeof hubs !== 'object') return fb;
    const keys = ['BKK', 'PKT', 'CMI', 'CBI', 'SNI'];
    let sum = 0;
    let cnt = 0;
    for (let i = 0; i < keys.length; i++) {
      const h = hubs[keys[i]];
      if (h && typeof h.idx === 'number' && Number.isFinite(h.idx)) {
        sum += h.idx;
        cnt++;
      }
    }
    return cnt > 0 ? (sum / cnt) : fb;
  }

  function stepEconomyDaily(world, rng) {
    const eco = world.economy;
    const ext = world.external;
    const dev = eco.development;
    const effTourism = TH26.finiteNum(ext.tourismIndex, 100) * 0.45 + getTourismHubAvg(world) * 0.55;

    // FIX P0 #1: Fundamental-Anchored Stock Valuation with gentle mean-reversion (zero sawtooth clamping!)
    const macroValMult = TH26.clamp(
      1.0 + (eco.gdpGrowthPct - 2.6) * 0.065 + (world.parliament.govStability - 58) * 0.0045 -
      (eco.policyRatePct - 1.50) * 0.055 - world.society.activeProtests.length * 0.03 -
      (world.parliament.activeNoConfidence ? 0.035 : 0) + (ext.globalGrowthPct - 2.7) * 0.04,
      0.62, 1.55
    );

    let totalCapB = 0;
    let prevCapB = 0;
    for (let i = 0; i < eco.corporations.length; i++) {
      const c = eco.corporations[i];
      c.prevPrice = c.price;

      let secMult = 1.0;
      if (c.sensitivity === 'oil') secMult += (ext.oilPriceUsd - 78) * 0.003;
      if (c.sensitivity === 'tourism') secMult += (effTourism - 100) * 0.004 - world.society.activeProtests.length * 0.04;
      if (c.sensitivity === 'infra') secMult += (dev.infra - 55) * 0.003;
      if (c.sensitivity === 'fdi') secMult += (ext.fdiIndex - 100) * 0.004;
      if (c.sensitivity === 'consumption') secMult += (world.society.overallApproval - 52) * 0.003;
      if (c.sensitivity === 'export') secMult += (ext.exportDemandIndex - 100) * 0.004;
      if (c.sensitivity === 'rate') secMult += (eco.policyRatePct - 2.0) * 0.025;
      if (c.sensitivity === 'tech') secMult += (dev.industry - 55) * 0.004 + (ext.fdiIndex - 100) * 0.003;
      secMult += (TH26.finiteNum(c.profitMarginPct, 12.5) - 12.5) * 0.004;

      const targetPrice = TH26.clamp((c.fairPrice || c.openPrice) * macroValMult * secMult, TH26.LIMITS.TARGET_PRICE_MIN, TH26.LIMITS.TARGET_PRICE_MAX);
      // Mean-revert 1.8% per day toward fundamental fair value + event impulses + realistic daily volatility
      const reversion = (targetPrice - c.price) / Math.max(1, c.price) * 0.018;
      const pctMove = TH26.clamp(reversion + c.govContractBoost - c.scandalPenalty + rng.gaussian(0, 0.0068), -0.055, 0.055);
      c.price = TH26.round2(TH26.clamp(c.price * (1 + pctMove), 3.0, 900));
      c.changePct = TH26.round2(((c.price - c.prevPrice) / Math.max(0.01, c.prevPrice)) * 100);
      c.marketCapB = TH26.round1((c.price * c.sharesM) / 1000);
      c.govContractBoost *= 0.88;
      c.scandalPenalty *= 0.90;

      totalCapB += c.marketCapB;
      prevCapB += (c.prevPrice * c.sharesM) / 1000;
    }

    // Anchor SET directly to 22-corp index ratio + GDP-scaled fundamental anchor (eliminates 1.78x divergence!)
    const idxRatio = prevCapB > 0 ? totalCapB / prevCapB : 1;
    const gdpScale = TH26.clamp((eco.gdpTrillionThb || 18.6) / 18.6, 0.75, 4.5);
    const fundamentalSet = TH26.clamp(1380 * Math.pow(gdpScale, 0.72) * macroValMult, 850, 4800);
    eco.prevSetIndex = eco.setIndex;
    const rawSet = eco.setIndex * idxRatio * 0.994 + fundamentalSet * 0.006;
    eco.setIndex = TH26.round1(TH26.clamp(rawSet, TH26.LIMITS.SET_MIN, TH26.LIMITS.SET_MAX));
    eco.setChangePct = TH26.round2(((eco.setIndex - eco.prevSetIndex) / Math.max(1, eco.prevSetIndex)) * 100);

    // Record 4-Sparkline KPI Histories every 15 days (up to 160 points = ~6.5 years!)
    if (world.tick % 15 === 0) {
      eco.setHistory.push({ tick: world.tick, val: eco.setIndex });
      if (eco.setHistory.length > 160) eco.setHistory.shift();
      eco.gdpHistory = eco.gdpHistory || [];
      eco.gdpHistory.push({ tick: world.tick, val: eco.gdpGrowthPct });
      if (eco.gdpHistory.length > 160) eco.gdpHistory.shift();
      eco.inflationHistory = eco.inflationHistory || [];
      eco.inflationHistory.push({ tick: world.tick, val: eco.inflationPct });
      if (eco.inflationHistory.length > 160) eco.inflationHistory.shift();
      eco.approvalHistory = eco.approvalHistory || [];
      eco.approvalHistory.push({ tick: world.tick, val: world.society.overallApproval });
      if (eco.approvalHistory.length > 160) eco.approvalHistory.shift();
    }

    // v0.5.2: stepEconomyMonthly is now invoked by Calendar-Month Engine in 09_world_gen_loop_save.js
  }

  function stepEconomyMonthly(world, rng) {
    const eco = world.economy;
    const ext = world.external;
    const dev = eco.development;

    // FIX P0 #1: Dynamic Equilibrium govStability (recovers in calm periods, drops under crises!)
    const seatMargin = world.parliament.govSeats - 250;
    const stabTarget = TH26.clamp(
      52 + seatMargin * 0.42 + (world.society.overallApproval - 50) * 0.55 -
      world.corruption.activeCases.length * 7.5 - world.society.activeProtests.length * 8.5 -
      (world.parliament.activeNoConfidence ? 10 : 0) + (eco.gdpGrowthPct - 2.5) * 2.5,
      12, 92
    );
    world.parliament.govStability = TH26.round1(TH26.clamp(
      world.parliament.govStability * 0.78 + stabTarget * 0.22 + rng.float(-1.5, 1.5),
      8, 96
    ));

    // Realistic diminishing returns / depreciation on 5 Development Axes (breathes in 45-85 instead of ratcheting to 95!)
    const dynDecay = (val, base) => base + Math.max(0, val - 68) * 0.024;
    dev.infra = TH26.round1(TH26.clamp(dev.infra - dynDecay(dev.infra, 0.26), 20, 94));
    dev.industry = TH26.round1(TH26.clamp(dev.industry - dynDecay(dev.industry, 0.26), 20, 94));
    dev.education = TH26.round1(TH26.clamp(dev.education - dynDecay(dev.education, 0.24), 20, 94));
    dev.health = TH26.round1(TH26.clamp(dev.health - dynDecay(dev.health, 0.24), 25, 94));
    dev.climate = TH26.round1(TH26.clamp(dev.climate - dynDecay(dev.climate, 0.24), 20, 94));

    // Structural GDP potential + Business Cycle Wave + Aging Workforce Drag (R2-04: agingRelief wired; R2-10: tourismHubs wired; R3-10: spaceRevenueB wired)
    const sovEff = TH26.Sovereign ? TH26.Sovereign.getEffects(world) : { taxReliefMonthly: 0, growthOffset: 0, inflationOffset: 0, smeOffset: 0, agingRelief: 0 };
    const structScore = (dev.infra + dev.industry + dev.education + dev.health + dev.climate) / 5;
    const debtDrag = Math.max(0, eco.publicDebtPct - 68) * 0.055;
    const rawAgingStrain = world.clusters ? (world.clusters.agingWorkforceStrain || 40) : 40;
    const effectiveAging = Math.max(15, rawAgingStrain - (sovEff.agingRelief || 0));
    const agingDrag = Math.max(0, effectiveAging - 42) * 0.024;
    const cycleWave = Math.sin((world.tick / 365) * 0.85 + (world.seed % 7)) * 1.15;
    if (!eco.recessionMonthsLeft && rng.chance(0.014)) {
      eco.recessionMonthsLeft = rng.int(5, 9);
      TH26.addChronicle(
        world, 'ECONOMY',
        `สัญญาณเศรษฐกิจชะลอตัว/ถดถอย! กำลังซื้อและคำสั่งซื้อส่งออกหดตัวพร้อมกัน`,
        `วัฏจักรเศรษฐกิจขาลงและภาระหนี้ครัวเรือน (${eco.householdDebtPct}%) กดดันภาคการผลิตและ SME ทั่วประเทศ`,
        null, 'headline', 'วัฏจักรเศรษฐกิจโลกและหนี้ครัวเรือนสะสม'
      );
    }
    const recessionHit = (eco.recessionMonthsLeft && eco.recessionMonthsLeft > 0) ? (eco.recessionMonthsLeft--, -3.2) : 0;
    const globalPulse = ((ext.globalGrowthPct !== undefined ? ext.globalGrowthPct : 2.7) - 2.7) * 0.24;
    const megaGdpBoost = (world.megaprojects && typeof world.megaprojects.structuralGdpBoost === 'number') ? world.megaprojects.structuralGdpBoost : 0;
    const gdpBNow = Math.max(12000, (eco.gdpTrillionThb || 18.5) * 1000);
    const spaceRevB = (world.spaceCyber && world.spaceCyber.spaceportStatus === 'OPERATIONAL')
      ? TH26.finiteNum(world.spaceCyber.spaceRevenueB, 0) : 0;
    const spaceGdpBoost = spaceRevB > 0 ? TH26.clamp((spaceRevB / gdpBNow) * 100 * 1.15, 0, 0.35) : 0;
    const effTourism = TH26.finiteNum(ext.tourismIndex, 100) * 0.45 + getTourismHubAvg(world) * 0.55;
    const targetGrowth = TH26.clamp(
      2.1 + cycleWave + recessionHit + globalPulse + megaGdpBoost + spaceGdpBoost + sovEff.growthOffset + (structScore - 58) * 0.036 + (eco.smeHealth - 55) * 0.025 +
      (ext.exportDemandIndex - 100) * 0.034 + (effTourism - 100) * 0.024 -
      (eco.policyRatePct - 1.75) * 0.38 - debtDrag - agingDrag - world.society.activeProtests.length * 0.35,
      -4.2, 5.8
    );
    eco.gdpGrowthPct = TH26.round2(TH26.clamp(eco.gdpGrowthPct * 0.68 + targetGrowth * 0.32 + rng.float(-0.28, 0.28), -4.5, 6.2));
    eco.gdpTrillionThb = TH26.round2(TH26.clamp(eco.gdpTrillionThb * (1 + eco.gdpGrowthPct / 1200), 12, 150));

    // Inflation driven by oil + growth + policy rate
    const targetInf = TH26.clamp(
      1.7 + sovEff.inflationOffset + (ext.oilPriceUsd - 76) * 0.048 + (eco.gdpGrowthPct - 2.6) * 0.30 - (eco.policyRatePct - 1.50) * 0.42,
      -0.8, 8.8
    );
    eco.inflationPct = TH26.round2(eco.inflationPct * 0.72 + targetInf * 0.28 + rng.float(-0.16, 0.16));

    // SME Health & Unemployment (balanced equilibrium bands)
    const smeTarget = TH26.clamp(
      56 + sovEff.smeOffset + (eco.gdpGrowthPct - 2.4) * 3.8 - (eco.policyRatePct - 1.50) * 4.5 - Math.max(0, eco.inflationPct - 2.5) * 3.2 - (ext.cheapImportPressure - 44) * 0.38,
      20, 90
    );
    eco.smeHealth = TH26.round1(eco.smeHealth * 0.78 + smeTarget * 0.22 + rng.float(-1.4, 1.4));
    const targetUnemp = TH26.clamp(1.7 + (56 - eco.smeHealth) * 0.055 - (eco.gdpGrowthPct - 2.2) * 0.25, 0.9, 7.2);
    eco.unemploymentPct = TH26.round2(TH26.clamp(eco.unemploymentPct * 0.80 + targetUnemp * 0.20 + rng.float(-0.08, 0.08), 0.85, 7.5));

    // FIX P0 #2: Equilibrium Household Debt & Public Debt (revenue vs spending + debt service)
    const targetHhDebt = TH26.clamp(84 + (eco.inflationPct - 2.0) * 2.5 + (55 - eco.smeHealth) * 0.35 - (eco.gdpGrowthPct - 2.6) * 2.2, 62, 104);
    eco.householdDebtPct = TH26.round1(eco.householdDebtPct * 0.90 + targetHhDebt * 0.10 + rng.float(-0.3, 0.3));

    // v0.5.2 + R2-11 + R1-12 + R3-10: Fisher-Domar Debt Dynamics with 4-decimal Bond Rollover Coupon, Local Fiscal Share & Spaceport Concession Relief
    if (typeof eco.avgDebtCouponPct !== 'number' || !Number.isFinite(eco.avgDebtCouponPct)) {
      eco.avgDebtCouponPct = 2.65;
    }
    const newIssueYield = (world.sovereign && typeof world.sovereign.bondYield10YPct === 'number') ? world.sovereign.bondYield10YPct : (eco.policyRatePct + 0.85 + Math.max(0, eco.publicDebtPct - 68) * 0.04);
    eco.avgDebtCouponPct = TH26.round4(TH26.clamp(eco.avgDebtCouponPct * 0.98 + newIssueYield * 0.02, 1.2, 8.5));
    const nominalGrowthPct = eco.gdpGrowthPct + eco.inflationPct;
    const rMinusGMonthly = (eco.avgDebtCouponPct - nominalGrowthPct) / 1200;
    const localFiscalShare = (world.constitution && typeof world.constitution.localFiscalSharePct === 'number') ? world.constitution.localFiscalSharePct : 30;
    const localExtra = Math.max(0, localFiscalShare - 30);
    const spaceFiscalRelief = spaceRevB > 0 ? TH26.clamp(((spaceRevB * 0.30) / gdpBNow) * 100 / 12, 0, 0.04) : 0;
    const primaryBalanceDelta = 0.065 + sovEff.taxReliefMonthly + localExtra * 0.0015 - spaceFiscalRelief - (eco.gdpGrowthPct - 2.1) * 0.095 - (world.corruption.transparencyIndex - 50) * 0.004;
    const anchorGap = 64.0 - eco.publicDebtPct;
    const fiscalAnchor = eco.publicDebtPct <= 75
      ? anchorGap * 0.015
      : (-11.0 * 0.015) * Math.max(0.25, 1 - (eco.publicDebtPct - 75) * 0.045);
    const debtMin = TH26.LIMITS ? TH26.LIMITS.DEBT_MIN : 38;
    const debtMax = TH26.LIMITS ? TH26.LIMITS.DEBT_MAX : 95;
    const pendingDebt = TH26.finiteNum(eco.pendingDebtDelta, 0);
    const rawDebt = eco.publicDebtPct * (1 + rMinusGMonthly) + primaryBalanceDelta + fiscalAnchor + pendingDebt + rng.float(-0.14, 0.14);
    const clampedDebt = TH26.clamp(rawDebt, debtMin, debtMax);
    const roundedDebt = TH26.round1(clampedDebt);
    eco.publicDebtPct = roundedDebt;
    eco.pendingDebtDelta = (clampedDebt === debtMin || clampedDebt === debtMax)
      ? 0 : TH26.round4(clampedDebt - roundedDebt);
    dev.fiscal = TH26.round1(TH26.clamp(100 - Math.max(0, eco.publicDebtPct - 42) * 1.2, 15, 92));

    // Dynamic Public Debt Ceiling Fiscal Crisis Trigger (70% baseline or 65% if CA_DEBT_BRAKE enacted!)
    const debtCeiling = (world.constitution && typeof world.constitution.constitutionalDebtCeilingPct === 'number')
      ? world.constitution.constitutionalDebtCeilingPct : 70.0;
    if (eco.publicDebtPct >= debtCeiling && (world.tick - (eco.lastDebtCrisisTick || -999)) >= 360) {
      eco.lastDebtCrisisTick = world.tick;
      const pm = world.npcById[world.parliament.pmNpcId];
      const dec = TH26.Mind.evaluateOptions(world, pm, 'FISCAL_CEILING_70', [
        { id: 'TIGHTEN', label: `รัดเข็มขัดงบประมาณ รักษาวินัยการคลังไม่ให้เกินเพดาน ${debtCeiling}%`, baseScore: debtCeiling <= 65 ? 52 : 44, values: { order: 1.2, legacy: 0.9 }, reform: 0.5, risk: 22 },
        { id: 'EXPAND', label: `เสนอขยายกรอบเพดานหนี้สาธารณะเกิน ${debtCeiling}% เพื่อกระตุ้นเศรษฐกิจต่อ`, baseScore: debtCeiling <= 65 ? 30 : 38, values: { prosperity: 1.0 }, drives: { power: 1.0 }, risk: 42 }
      ], rng);
      if (dec.chosen.id === 'TIGHTEN') {
        eco.publicDebtPct = TH26.round1(Math.max(debtCeiling - 2.8, eco.publicDebtPct - (debtCeiling <= 65 ? 1.4 : 0.9)));
        eco.gdpGrowthPct = TH26.round2(TH26.clamp(eco.gdpGrowthPct - (debtCeiling <= 65 ? 0.18 : 0.35), -4.5, 6.2));
        if (world.society && Array.isArray(world.society.groups)) {
          for (let gi = 0; gi < world.society.groups.length; gi++) {
            world.society.groups[gi].approval = TH26.round1(TH26.clamp(world.society.groups[gi].approval - 1.2, 10, 95));
          }
        }
        TH26.addChronicle(world, 'ECONOMY', `เตือนภัยเพดานหนี้ ${debtCeiling}%! รัฐบาลสั่งรัดเข็มขัดการคลัง (หนี้แตะ ${eco.publicDebtPct}%)`, `${pm ? pm.name : 'นายกฯ'} ตัดสินใจคุมรายจ่ายตาม${debtCeiling <= 65 ? 'เพดานหนี้ระดับรัฐธรรมนูญ' : 'พ.ร.บ.วินัยการเงินการคลัง'} (${dec.reasonTh}) กดดันจีดีพีและความนิยมระยะสั้น`, pm ? pm.id : null, 'major', `หนี้สาธารณะชนเพดาน ${debtCeiling}% ของ GDP`);
      } else {
        world.parliament.govStability = TH26.round1(TH26.clamp(world.parliament.govStability - 5, 8, 96));
        TH26.addChronicle(world, 'ECONOMY', `ศึกเพดานหนี้ ${debtCeiling}%! รัฐบาลเดินหน้าขยายกรอบก่อหนี้ (ปัจจุบัน ${eco.publicDebtPct}%)`, `${pm ? pm.name : 'นายกฯ'} เลือกขยายกรอบวินัยการคลัง (${dec.reasonTh}) กดดันตลาดพันธบัตรและเรียกเสียงวิจารณ์จากฝ่ายค้าน`, pm ? pm.id : null, 'headline', `หนี้สาธารณะทะลุเพดานกฎหมาย ${debtCeiling}% ของ GDP`);
      }
    }

    // Grow corporate fairPrice with Nominal GDP + Dynamic profitMarginPct
    const ftRate = world.clusters ? (world.clusters.ftRateBaht || 4.18) : 4.18;
    for (let i = 0; i < eco.corporations.length; i++) {
      const c = eco.corporations[i];
      const nomCorpGrowth = (eco.gdpGrowthPct + eco.inflationPct * 0.65) / 2400;
      c.fairPrice = TH26.round2(TH26.clamp((c.fairPrice || c.openPrice) * (1 + nomCorpGrowth), TH26.LIMITS.FAIR_PRICE_MIN, TH26.LIMITS.FAIR_PRICE_MAX));
      let marginTarget = 12.5 + (eco.gdpGrowthPct - 2.3) * 1.4 - (ftRate - 4.18) * 1.8;
      if (c.sensitivity === 'rate') marginTarget += (eco.policyRatePct - 1.75) * 2.2;
      else if (c.sensitivity === 'oil') marginTarget += (ext.oilPriceUsd - 76) * 0.08;
      else if (c.sensitivity === 'tourism') marginTarget += (effTourism - 100) * 0.12;
      else if (c.sensitivity === 'export') marginTarget += (ext.exportDemandIndex - 100) * 0.10;
      else if (c.sensitivity === 'fdi') marginTarget += (ext.fdiIndex - 100) * 0.09;
      marginTarget = TH26.clamp(marginTarget, 2.5, 32.0);
      c.profitMarginPct = TH26.round1(TH26.clamp((c.profitMarginPct || 12) * 0.88 + marginTarget * 0.12 + rng.float(-0.4, 0.4), 1.5, 35.0));
    }

    // Fallback BoT/MPC review ONLY if Pillars module (13_pillars_judiciary_bot.js) is not loaded.
    // Otherwise 13_pillars_judiciary_bot.js is the single authoritative MPC engine (zero dual-loop conflict!).
    const dtEco = TH26.tickToDateObj(world.tick);
    if (!world.pillars && dtEco.month % 2 === 0) {
      let rateDelta = 0;
      if (eco.inflationPct > 2.8 && eco.policyRatePct < 4.75) rateDelta = 0.25;
      else if ((eco.gdpGrowthPct < 2.2 || eco.inflationPct < 1.1) && eco.policyRatePct > 0.75) rateDelta = -0.25;
      if (rateDelta !== 0) {
        eco.policyRatePct = TH26.round2(eco.policyRatePct + rateDelta);
      }
    }

    // Update 77 provinces & normalize Sum(77 GPP) === National GDP with baseGppShare convergencePull
    let initSum = 0;
    let needsBaseShare = false;
    for (let i = 0; i < world.provinces.length; i++) {
      if (typeof world.provinces[i].baseGppShare !== 'number' || world.provinces[i].baseGppShare <= 0) {
        needsBaseShare = true;
      }
      initSum += (world.provinces[i].gppB || 0);
    }
    if (needsBaseShare && initSum > 0) {
      for (let i = 0; i < world.provinces.length; i++) {
        world.provinces[i].baseGppShare = world.provinces[i].gppB / initSum;
      }
    }
    let rawGppSum = 0;
    const targetGppB = eco.gdpTrillionThb * 1000;
    const eecSet = new Set(['CBI', 'RYG', 'CCO']);
    const eecTilt = world.clusters ? ((world.clusters.eecIndex - 58) * 0.00012) : 0;
    const tourHubsMap = (world.clusters && world.clusters.tourismHubs) || null;
    const spProvId = (world.spaceCyber && world.spaceCyber.spaceportStatus === 'OPERATIONAL' && spaceRevB > 0)
      ? (world.spaceCyber.spaceportProvId || 'CPN') : null;
    for (let i = 0; i < world.provinces.length; i++) {
      const pr = world.provinces[i];
      const disasterDrag = (pr.floodSeverity * 0.04) + (pr.droughtSeverity * 0.03) + (pr.pm25 > 65 ? 0.4 : 0);
      const hubObj = tourHubsMap && tourHubsMap[pr.id];
      const tourTilt = hubObj ? ((TH26.finiteNum(hubObj.idx, 100) - 100) * 0.00010) : 0;
      const porkTilt = pr.porkBudgetB ? TH26.clamp((pr.porkBudgetB - 2.0) * 0.00015, -0.0003, 0.0012) : 0;
      const localBonus = (eecSet.has(pr.id) ? eecTilt : 0) + (!pr.isSpecial ? localExtra * 0.00008 : 0) + tourTilt + porkTilt;
      const spaceGppAdd = (spProvId && pr.id === spProvId) ? (spaceRevB / 12) * 0.25 : 0;
      let nextGpp = Math.max(5, pr.gppB * (1 + (eco.gdpGrowthPct - disasterDrag * 0.45) / 1200 + localBonus) + spaceGppAdd);
      if (pr.baseGppShare > 0) {
        const anchorGpp = targetGppB * pr.baseGppShare;
        nextGpp = nextGpp * 0.985 + anchorGpp * 0.015;
      }
      pr.gppB = nextGpp;
      rawGppSum += pr.gppB;
      pr.smeHealth = TH26.round1(TH26.clamp(pr.smeHealth * 0.7 + eco.smeHealth * 0.3 + (!pr.isSpecial ? localExtra * 0.04 : 0) - disasterDrag * 0.6 + rng.float(-1.5, 1.5), 15, 94));
    }
    const normFactor = rawGppSum > 0 ? (targetGppB / rawGppSum) : 1;
    for (let i = 0; i < world.provinces.length; i++) {
      world.provinces[i].gppB = TH26.round1(Math.max(5, world.provinces[i].gppB * normFactor));
    }
  }

  TH26.CORP_SECTORS = CORP_SECTORS;
  TH26.generateCorporations = generateCorporations;
  TH26.stepEconomyDaily = stepEconomyDaily;
  TH26.stepEconomyMonthly = stepEconomyMonthly;
})(typeof window !== 'undefined' ? window : globalThis);
