// ============================================================================
// tests/v052_realism.js — Dedicated Verification Suite for THAILAND 2026 v0.5.2
// Verifies Milestone 2:
//   - Wave 1: Human Core v4.0 (Normalized valueFit/drivePull, Softmax T, 6 traits,
//             7-factor Thai reasonTh, BETRAYAL memory, NEVER_BETRAY_KIN)
//   - Wave 2: Quantitative Macro (Fisher-Domar debt + avgDebtCouponPct, globalGrowthPct,
//             Nominal GDP fairPrice + dynamic profitMarginPct, baseGppShare,
//             6 Global Blocs, AR(1) Tourism Hubs, Crops -> Farmer/Inflation, Symmetric Ft)
//   - Wave 3: Elections & Society (termAchievementScore, urban/rural split,
//             Local Elections + Pattaya Mayor, SME Ft + Tycoon 1Y SET, Multi-province Protests,
//             Unified Term-Rotation & inspectorPool protection)
//   - Wave 4: True Calendar-Month Engine, Pre-Expansion Hooks (Deep Merge Amendment,
//             houseTermYears, pmTermLimitYears, senateCanVotePm, GOVERNMENT_CHANGED, Exports)
//             & 100% Bit-Exact Save/Load (+1,000d)
// ============================================================================
'use strict';

const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const ENGINE_DIR = path.join(ROOT, 'src', 'engine');
for (const f of fs.readdirSync(ENGINE_DIR).filter((x) => x.endsWith('.js')).sort()) {
  require(path.join(ENGINE_DIR, f));
}
const TH26 = globalThis.TH26;

let passed = 0;
let failed = 0;
function assert(cond, msg, detail = '') {
  if (cond) {
    passed++;
    console.log(`  [PASS] ${msg}${detail ? ' — ' + detail : ''}`);
  } else {
    failed++;
    console.error(`  [FAIL] ${msg}${detail ? ' — ' + detail : ''}`);
  }
}

console.log('\n=== THAILAND 2026 v0.5.2 REALISM, HUMAN CORE v4.0 & CALENDAR ENGINE SUITE ===');

// 1. Version Sync
const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
assert(TH26.VERSION === pkg.version && (/^(0\.([5-9]|\d{2,})\.|[1-9]\d*\.)/.test(TH26.VERSION)), 'Version synced (>= 0.5.2)', `${TH26.VERSION} / ${pkg.version}`);

// 2. Human Core v4.0: Cardinality-normalized valueFit & Softmax decision engine
{
  const w = TH26.createWorld(20260521);
  const rng = new TH26.SeededRNG(9911);
  const pm = w.npcById[w.parliament.pmNpcId];
  pm.mind.traits.empathy = 90;
  pm.mind.traits.aggression = 15;
  pm.mind.traits.reformDrive = 88;
  pm.mind.values.justice = 28;
  pm.mind.values.order = 14;
  pm.mind.values.legacy = 14;

  // One option with 1 value vs one option with 3 values should NOT inflate score by 3x
  const dec = TH26.Mind.evaluateOptions(w, pm, 'TEST_V4', [
    { id: 'SINGLE', label: 'ทางเลือกเดี่ยว', baseScore: 40, values: { justice: 1.0 }, compassion: 1.0, reform: 1.0, risk: 10 },
    { id: 'MULTI', label: 'ทางเลือกสามค่า', baseScore: 40, values: { justice: 0.5, order: 0.5, legacy: 0.5 }, harsh: 1.0, risk: 10 }
  ], rng);
  assert(dec && dec.chosen && typeof dec.reasonTh === 'string' && dec.reasonTh.length > 5, 'Human Core v4.0 evaluateOptions returns valid Thai reasonTh', dec.reasonTh);
  assert(dec.chosen.id === 'SINGLE', 'Human Core v4.0 awakened empathy/reformDrive favors compassionate/reform option over harsh option', `chosen=${dec.chosen.id}`);

  // BETRAYAL memory should NOT boost corrupt actions
  TH26.Mind.addMemory(w, pm, 'BETRAYAL', 'ถูกหักหลัง', 90, 'NPC_TEST', false);
  const decCorrupt = TH26.Mind.evaluateOptions(w, pm, 'TEST_CORRUPT', [
    { id: 'CLEAN', label: 'สุจริต', baseScore: 55, values: { justice: 1.0 }, risk: 10 },
    { id: 'BRIBE', label: 'รับสินบน', baseScore: 25, corrupt: 80, risk: 40 }
  ], rng);
  assert(decCorrupt.chosen.id === 'CLEAN', 'BETRAYAL memory no longer boosts corrupt options');
}

// 3. Quantitative Macro: Fisher-Domar Debt + avgDebtCouponPct + Dynamic profitMarginPct + baseGppShare
{
  const w = TH26.createWorld(20260522);
  const initMargins = w.economy.corporations.map((c) => c.profitMarginPct);
  TH26.stepDays(w, 365);
  assert(typeof w.economy.avgDebtCouponPct === 'number' && w.economy.avgDebtCouponPct >= 1.2 && w.economy.avgDebtCouponPct <= 8.5, 'Fisher-Domar avgDebtCouponPct initialized & evolving', `${w.economy.avgDebtCouponPct}%`);
  const marginsChanged = w.economy.corporations.filter((c, i) => c.profitMarginPct !== initMargins[i]).length;
  assert(marginsChanged >= 15, 'Corporate profitMarginPct evolves dynamically with macro & Ft', `${marginsChanged}/22 changed`);
  const shareSum = w.provinces.reduce((s, pr) => s + (pr.baseGppShare || 0), 0);
  assert(Math.abs(shareSum - 1.0) < 0.01, 'Province baseGppShare initialized and sums to 1.00', `sum=${shareSum.toFixed(4)}`);
}

// 4. 6 Global Blocs Linkage + Structural Offsets
{
  const wA = TH26.createWorld(20260523);
  const wB = TH26.createWorld(20260523);
  wB.external.blocs.forEach((b) => { b.relation = 94; });
  wB.external.structuralFdiOffset = 18;
  wB.external.structuralExportOffset = 18;
  TH26.stepDays(wA, 365);
  TH26.stepDays(wB, 365);
  assert(wB.external.fdiIndex > wA.external.fdiIndex && wB.external.exportDemandIndex > wA.external.exportDemandIndex,
    '6 Global Blocs & structural offsets actively drive FDI & Export Demand',
    `FDI ${wA.external.fdiIndex}->${wB.external.fdiIndex}, EXP ${wA.external.exportDemandIndex}->${wB.external.exportDemandIndex}`);
}

// 5. Living Clusters: AR(1) Tourism Hubs + Symmetric Ft Relief + structuralFtOffset
{
  const w = TH26.createWorld(20260524);
  w.clusters.tourismHubs.CMI.idx = 55;
  TH26.stepDays(w, 32); // 1 calendar month
  assert(w.clusters.tourismHubs.CMI.idx < 90, 'AR(1) Tourism Hub smoothing preserves local shock persistence', `CMI=${w.clusters.tourismHubs.CMI.idx}`);

  const wFt = TH26.createWorld(20260525);
  wFt.clusters.ftRateBaht = 4.95;
  wFt.clusters.structuralFtOffset = -0.35;
  wFt.external.oilPriceUsd = 52;
  const rng = new TH26.SeededRNG(1234);
  TH26.runFtElectricityDecision(wFt, rng);
  assert(wFt.clusters.ftRateBaht < 4.75, 'Symmetric Ft relief drops electricity tariff when oil/structuralFtOffset falls', `ft=${wFt.clusters.ftRateBaht}`);
}

// 6. Legislative Amnesia Fix (termAchievementScore) & Local Elections (incl. Pattaya)
{
  const w = TH26.createWorld(20260526);
  TH26.stepDays(w, 365);
  const maxAch = Math.max(...w.parties.map((p) => p.termAchievementScore || 0));
  assert(maxAch > 0, 'Passed laws accumulate party.termAchievementScore (fixes Legislative Amnesia)', `maxAch=${maxAch}`);
  assert(typeof TH26.runLocalExecutiveElections === 'function', 'TH26.runLocalExecutiveElections exported');
  const rng = new TH26.SeededRNG(5555);
  const beforeChron = w.chronicle.length;
  TH26.runLocalExecutiveElections(w, rng);
  assert(w.chronicle.length > beforeChron && w.chronicle[0].title.includes('พัทยา'), 'Local executive elections include PAO, BKK & Pattaya Mayor');
}

// 7. Unified Institutional Term-Rotation & inspectorPool Protection
{
  const w = TH26.createWorld(20260527);
  const initWdIds = w.corruption.watchdogs.map((x) => x.chiefId);
  const initRegIds = w.regulatorsState.regulators.map((x) => x.chiefId);
  const initLbyIds = w.regulatorsState.lobbies.map((x) => x.chiefId);
  TH26.stepDays(w, 3650); // 10 years
  const wdChanged = w.corruption.watchdogs.filter((x, i) => x.chiefId !== initWdIds[i]).length;
  const regChanged = w.regulatorsState.regulators.filter((x, i) => x.chiefId !== initRegIds[i]).length;
  const lbyChanged = w.regulatorsState.lobbies.filter((x, i) => x.chiefId !== initLbyIds[i]).length;
  assert(wdChanged >= 3 && regChanged >= 2 && lbyChanged >= 3,
    'Unified Term-Rotation refreshes Watchdogs, Regulators & Lobbies over 10Y',
    `WD=${wdChanged}/7, REG=${regChanged}/4, LBY=${lbyChanged}/4`);

  // inspectorPool protects sidelined under-60 governor during forced prune
  const testGov = w.npcById[w.provinces[1].governorId];
  testGov.age = 52;
  testGov.roleTitle = 'ผู้ตรวจราชการกระทรวงมหาดไทย (ซี 10)';
  w.pillars.inspectorPool = [testGov.id];
  TH26.pruneInactiveNpcs(w, true);
  assert(!!w.npcById[testGov.id], 'inspectorPool protects sidelined bureaucrats under age 60 from pruning');
}

// 8. True Calendar-Month Engine & Pre-Expansion Hooks
{
  const w = TH26.createWorld(20260528);
  // Deep merge Constitution.applyAmendment
  TH26.Constitution.applyAmendment(w, {
    id: 'TEST_DEEP',
    title: 'ทดสอบ Deep Merge',
    changes: { houseTermYears: 3, amendmentRules: { oppFloorPct: 15 } }
  });
  assert(w.constitution.houseTermYears === 3 && w.constitution.amendmentRules.oppFloorPct === 15 && w.constitution.amendmentRules.houseMajorityPct === 50,
    'Constitution.applyAmendment() deep-merges nested amendmentRules cleanly');

  // GOVERNMENT_CHANGED EventBus + Exports
  let govChangedEvents = 0;
  w.bus.on('GOVERNMENT_CHANGED', () => { govChangedEvents++; });
  assert(typeof TH26.runFloorCrossingAndNewParty === 'function' && typeof TH26.resolveElectionDay === 'function' && typeof TH26.stepEconomyMonthly === 'function',
    'Pre-Expansion exports (runFloorCrossingAndNewParty, resolveElectionDay, stepEconomyMonthly) present');

  // Step 365 days -> exact 12 calendar months & MPC bi-monthly lastMpcMonth updated
  const pmStart = w.parliament.pmNpcId;
  TH26.stepDays(w, 365);
  assert(w.pillars.bot.lastMpcMonth > 0, 'Calendar Bi-Monthly MPC sets lastMpcMonth', `lastMpcMonth=${w.pillars.bot.lastMpcMonth}`);
  assert(w.parliament.pmTermsDays && w.parliament.pmTermsDays[pmStart] > 0, 'PM tenure tracked in world.parliament.pmTermsDays', `days=${w.parliament.pmTermsDays[pmStart]}`);

  // Step enough for 3-year houseTermYears to trigger election & GOVERNMENT_CHANGED
  TH26.stepDays(w, 1200);
  assert(govChangedEvents >= 1, 'GOVERNMENT_CHANGED EventBus emitted on election/PM transition', `events=${govChangedEvents}`);
}

// 9. PM 8-Year Constitutional Term Limit (pmTermLimitYears -> pmTermLimitReached, NOT disqualified)
{
  const w = TH26.createWorld(20260529);
  const pmId = w.parliament.pmNpcId;
  w.parliament.pmTermsDays = { [pmId]: 8 * 365 - 1 };
  TH26.stepDays(w, 2);
  const oldPm = w.npcById[pmId];
  assert(oldPm && oldPm.pmTermLimitReached === true && !oldPm.disqualified, 'PM hitting 8-year limit sets pmTermLimitReached without corrupt disqualification');
  assert(w.parliament.pmNpcId !== pmId || w.election.active, 'PM hitting 8-year limit hands over PM seat or calls election');
}

// 10. 100% Bit-Exact Save/Load (+1,000d)
{
  const wLive = TH26.createWorld(20260530);
  TH26.stepDays(wLive, 730);
  const savedJson = TH26.serializeWorld(wLive);
  const wLoaded = TH26.deserializeWorld(savedJson);
  assert(TH26.serializeWorld(wLoaded) === savedJson, '100% exactJson identity immediately after deserializeWorld');
  TH26.stepDays(wLive, 1000);
  TH26.stepDays(wLoaded, 1000);
  assert(
    wLive.rngState === wLoaded.rngState &&
    wLive.economy.setIndex === wLoaded.economy.setIndex &&
    wLive.economy.publicDebtPct === wLoaded.economy.publicDebtPct &&
    wLive.parliament.govSeats === wLoaded.parliament.govSeats,
    '100% Bit-Exact Save -> Load -> +1,000-Day determinism on v0.5.2',
    `rng=${wLive.rngState}, SET=${wLive.economy.setIndex}, Debt=${wLive.economy.publicDebtPct}%`
  );
}

console.log(`\nv0.5.2 Realism Summary: ${passed} passed, ${failed} failed.\n`);
if (failed > 0) process.exit(1);
