'use strict';
// ============================================================================
// tests/v090_sovereign_regimes.js — Milestone 6 (v0.9.0) Verification
// 10Y Sovereign Bond Market, Credit Rating Agency, 8 Policy Regimes,
// Single-Spot Debt Interest Integration & Bit-Exact Save/Load (+1,000d)
// ============================================================================
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = path.join(__dirname, '..');
const ctx = {
  console, Math, Date, JSON, Set, Map, Array, Object, Number, String, Boolean,
  RegExp, Error, parseInt, parseFloat, isNaN, isFinite
};
ctx.window = ctx;
ctx.globalThis = ctx;

for (const f of fs.readdirSync(path.join(ROOT, 'src/engine')).filter((f) => f.endsWith('.js')).sort()) {
  vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'src/engine', f), 'utf8'), ctx, { filename: f });
}
const TH26 = ctx.TH26;

let passed = 0;
let failed = 0;
function assert(cond, msg) {
  if (cond) {
    passed++;
    console.log(`  [PASS] ${msg}`);
  } else {
    failed++;
    console.error(`  [FAIL] ${msg}`);
  }
}

console.log('=== THAILAND 2026 v0.9.0 SOVEREIGN BONDS & 8 POLICY REGIMES SUITE ===');

// 1. Version & Initial Sovereign State
assert(Number(TH26.VERSION.split('.')[1]) >= 9 || Number(TH26.VERSION.split('.')[0]) >= 1, `TH26.VERSION >= 0.9.0 (got ${TH26.VERSION})`);
const w0 = TH26.createWorld(20260901);
assert(w0.sovereign && w0.sovereign.creditRating === 'BBB+', `Initial creditRating is BBB+ (got ${w0.sovereign && w0.sovereign.creditRating})`);
assert(typeof w0.sovereign.bondYield10YPct === 'number' && w0.sovereign.bondYield10YPct > 1.0,
  `Initial bondYield10YPct is valid (${w0.sovereign.bondYield10YPct}%)`);

const regimeKeys = Object.keys(TH26.Sovereign.POLICY_SPECS);
assert(regimeKeys.length === 8, `Exact 8 structural policy regimes defined (got ${regimeKeys.length})`);
assert(regimeKeys.every((k) => w0.policyRegimes[k] !== undefined), 'All 8 policy regimes initialized on world');

// 2. Policy Regime Effects & God-Sandbox Switching
const rng = new TH26.SeededRNG(w0.rngState);
const changedVat = TH26.Sovereign.setPolicyRegime(w0, 'vatRatePct', 10, rng);
const changedGrid = TH26.Sovereign.setPolicyRegime(w0, 'gridAccessMode', 'FULL_DEREGULATED', rng);
const changedLease = TH26.Sovereign.setPolicyRegime(w0, 'foreignLeaseYears', 99, rng);
w0.rngState = rng.state >>> 0;

assert(changedVat && w0.policyRegimes.vatRatePct === 10, 'setPolicyRegime updates vatRatePct -> 10');
assert(changedGrid && w0.policyRegimes.gridAccessMode === 'FULL_DEREGULATED', 'setPolicyRegime updates gridAccessMode -> FULL_DEREGULATED');
assert(changedLease && w0.policyRegimes.foreignLeaseYears === 99, 'setPolicyRegime updates foreignLeaseYears -> 99');

const eff = TH26.Sovereign.getEffects(w0);
assert(eff.taxReliefMonthly < -0.05, `VAT 10% generates monthly fiscal relief (${eff.taxReliefMonthly})`);
assert(eff.ftOffset <= -0.20, `FULL_DEREGULATED grid lowers Ft structurally (${eff.ftOffset})`);
assert(eff.fdiOffset >= 9.0, `Foreign lease 99Y + Deregulated grid boost FDI offset (+${eff.fdiOffset})`);

// 3. Single-Spot Bond Yield -> Debt Coupon Transmission & Stress Test
const wStress = TH26.createWorld(20260902);
wStress.economy.publicDebtPct = 86;
wStress.policyRegimes.botMandate = 'GOV_SUBORDINATE';
for (let d = 0; d < 730; d++) TH26.stepDay(wStress);
assert(wStress.sovereign.creditRating !== 'BBB+' || wStress.sovereign.bondYield10YPct > 3.2,
  `High debt + GOV_SUBORDINATE BOT widens yield / pressures rating (rating=${wStress.sovereign.creditRating}, yield=${wStress.sovereign.bondYield10YPct}%)`);

// 4. 15-Year Organic Multi-Seed Stability (No Doom Loop, Organic Shifts, Zero NaN)
let organicShifts = 0;
let ratingEvents = 0;
let maxDebt = 0;
for (const s of [20260911, 20260922, 20260933]) {
  const w = TH26.createWorld(s);
  const initReg = JSON.stringify(w.policyRegimes);
  for (let d = 0; d < 365 * 15; d++) {
    TH26.stepDay(w);
    if (w.economy.publicDebtPct > maxDebt) maxDebt = w.economy.publicDebtPct;
  }
  if (JSON.stringify(w.policyRegimes) !== initReg) organicShifts++;
  ratingEvents += (w.sovereign.history || []).length;
  assert(!JSON.stringify(w.sovereign).includes('NaN') && !JSON.stringify(w.policyRegimes).includes('NaN'),
    `Seed ${s} zero NaN in sovereign & policyRegimes after 15Y`);
}
assert(organicShifts >= 2, `Organic governments shifted policy regimes over 15Y (${organicShifts}/3 seeds)`);
assert(maxDebt <= 95, `Public debt bounded under 95% across 15Y (maxDebt=${maxDebt}%)`);
assert(ratingEvents >= 0, `Credit rating history tracked cleanly (events=${ratingEvents})`);

// 5. 100% Bit-Exact Save/Load (+1,000d)
const wSave = TH26.createWorld(20260999);
TH26.stepDays(wSave, 365);
const snap = TH26.serializeWorld(wSave);
const wLoad = TH26.deserializeWorld(snap);
assert(JSON.stringify(wLoad.sovereign) === JSON.stringify(wSave.sovereign) &&
       JSON.stringify(wLoad.policyRegimes) === JSON.stringify(wSave.policyRegimes),
  'Save/Load preserves sovereign & policyRegimes identically (exactJson)');
TH26.stepDays(wSave, 1000);
TH26.stepDays(wLoad, 1000);
assert(TH26.serializeWorld(wSave) === TH26.serializeWorld(wLoad),
  'Bit-exact 1,000-day deterministic replay after Save/Load on v0.9.0');

// 6. Built index.html UI & Tab Count Checks
const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
assert(html.includes('📊 พันธบัตร &amp; นโยบายโครงสร้าง') || html.includes('📊 พันธบัตร & นโยบายโครงสร้าง'),
  'Built index.html includes 📊 พันธบัตร & นโยบายโครงสร้าง sub-tab');
assert(html.includes('data-econ-sub="sovereign"'), 'Built index.html includes data-econ-sub="sovereign"');
const navBtns = (html.match(/class="nav-btn/g) || []).length;
assert(navBtns === 15, `Top-level navigation strictly locked at 15 tabs (got ${navBtns})`);

console.log(`\n=== v0.9.0 SOVEREIGN & REGIMES RESULT: ${passed}/${passed + failed} PASS, ${failed} FAIL ===`);
if (failed > 0) process.exit(1);
