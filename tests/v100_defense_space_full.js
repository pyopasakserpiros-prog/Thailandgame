'use strict';
// ============================================================================
// tests/v100_defense_space_full.js — Milestone 7 (v1.0.0) Final Verification
// Defense Procurement (19), Space & Cyber (20), TH_SPACEPORT_SOUTH,
// PM Hall of Fame, Power-Web SVG, 14-Day Emergency Decree & Bit-Exact Save/Load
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

console.log('=== THAILAND 2026 v1.0.0 DEFENSE, SPACE, CYBER & POWER-WEB SUITE ===');

// 1. Version & Catalog Integrity
assert(Number(TH26.VERSION.split('.')[0]) >= 1, `TH26.VERSION >= 1.0.0 (got ${TH26.VERSION})`);
const w0 = TH26.createWorld(20261001);
const arms = TH26.Defense && TH26.Defense.ARMS_CATALOG ? TH26.Defense.ARMS_CATALOG : [];
assert(arms.length === 12, `Exact 12 reconciled arms systems in ARMS_CATALOG (got ${arms.length})`);
assert(!arms.some((a) => a.id === 'ARM_SATELLITE_RECON'), 'ARM_SATELLITE_RECON properly separated into 20_space_satellite_cyber.js');

const nwFrontier = w0.defense.frontiers.find((f) => f.id === 'FRONTIER_NORTH_WEST');
assert(nwFrontier && nwFrontier.provIds.includes('TAK'), 'FRONTIER_NORTH_WEST explicitly includes TAK province');
assert(typeof w0.defense.nonAlignedVendors.RUS === 'number', 'world.defense.nonAlignedVendors.RUS initialized cleanly');
assert(w0.external.blocs.length === 6, 'Exact 6 external global blocs preserved');

// 2. Procurement, RUS Non-Aligned Vendor & 14-Day Emergency Decree
const rng = new TH26.SeededRNG(w0.rngState);
const rusBefore = TH26.Defense.getVendorRelation(w0, 'RUS');
const bought = TH26.Defense.procureSystem(w0, 'ARM_T84_OPLOT', rng);
const rusAfter = TH26.Defense.getVendorRelation(w0, 'RUS');
assert(!!bought && w0.defense.arsenal.includes('ARM_T84_OPLOT'), 'procureSystem adds ARM_T84_OPLOT to arsenal');
assert(rusAfter > rusBefore, `Procuring RUS system improves nonAlignedVendors.RUS (${rusBefore} -> ${rusAfter})`);

const decOk = TH26.Defense.proclaimEmergencyDecree(w0, rng, 'ทดสอบ ม.ฉุกเฉิน');
w0.rngState = rng.state >>> 0;
assert(decOk && w0.defense.emergencyDecreeDaysLeft === 14, '14-Day Emergency Decree activated cleanly');
TH26.stepDays(w0, 14);
assert(w0.defense.emergencyDecreeDaysLeft === 0, 'Emergency Decree counts down to 0 after 14 days');

// 3. Spaceport (TH_SPACEPORT_SOUTH) & Recon Satellite (infoWarfareMult)
const infoBefore = TH26.SpaceCyber.getInfoWarfareMult(w0);
const rngS = new TH26.SeededRNG(w0.rngState);
TH26.SpaceCyber.launchReconSatellite(w0, rngS);
TH26.SpaceCyber.startOrAdvanceSpaceport(w0, rngS);
w0.rngState = rngS.state >>> 0;
const infoAfter = TH26.SpaceCyber.getInfoWarfareMult(w0);
assert(infoAfter > infoBefore, `Recon satellite boosts infoWarfareMult (${infoBefore} -> ${infoAfter})`);
assert(w0.spaceCyber.spaceportStatus === 'PLANNING', 'TH_SPACEPORT_SOUTH starts in PLANNING');
TH26.stepDays(w0, 960);
assert(w0.spaceCyber.spaceportStatus === 'OPERATIONAL' && w0.spaceCyber.spaceRevenueB > 0,
  `TH_SPACEPORT_SOUTH reaches OPERATIONAL (rev=${w0.spaceCyber.spaceRevenueB}B)`);

// 4. 15-Year Organic Multi-System Simulation & PM Hall of Fame
const wLong = TH26.createWorld(20261015);
for (let d = 0; d < 365 * 15; d++) TH26.stepDay(wLong);
assert(wLong.pmHallOfFame.length >= 1, `PM Hall of Fame recorded organic PM transitions (${wLong.pmHallOfFame.length})`);
assert(!JSON.stringify(wLong.defense).includes('NaN') && !JSON.stringify(wLong.spaceCyber).includes('NaN'),
  'Zero NaN in defense & spaceCyber after 15Y');
assert(wLong.economy.publicDebtPct <= 95, `Public debt bounded under 95% with all 20 modules active (${wLong.economy.publicDebtPct}%)`);

// 5. 100% Bit-Exact Save/Load (+1,000d)
const wSave = TH26.createWorld(20261099);
TH26.stepDays(wSave, 400);
const snap = TH26.serializeWorld(wSave);
const wLoad = TH26.deserializeWorld(snap);
assert(JSON.stringify(wLoad.defense) === JSON.stringify(wSave.defense) &&
       JSON.stringify(wLoad.spaceCyber) === JSON.stringify(wSave.spaceCyber) &&
       JSON.stringify(wLoad.pmHallOfFame) === JSON.stringify(wSave.pmHallOfFame),
  'Save/Load preserves defense, spaceCyber & pmHallOfFame identically (exactJson)');
TH26.stepDays(wSave, 1000);
TH26.stepDays(wLoad, 1000);
assert(TH26.serializeWorld(wSave) === TH26.serializeWorld(wLoad),
  'Bit-exact 1,000-day deterministic replay after Save/Load on v1.0.0');

// 6. Built index.html UI & Tab Count Checks
const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
assert(html.includes('⚔️ จัดซื้ออาวุธ &amp; ชายแดน') || html.includes('⚔️ จัดซื้ออาวุธ & ชายแดน'),
  'Built index.html includes ⚔️ จัดซื้ออาวุธ & ชายแดน sub-tab');
assert(html.includes('🛰️ อวกาศ &amp; ไซเบอร์') || html.includes('🛰️ อวกาศ & ไซเบอร์'),
  'Built index.html includes 🛰️ อวกาศ & ไซเบอร์ sub-tab');
assert(html.includes('🕸️ ผังใยอำนาจ &amp; ทำเนียบนายกฯ') || html.includes('🕸️ ผังใยอำนาจ & ทำเนียบนายกฯ'),
  'Built index.html includes 🕸️ ผังใยอำนาจ & ทำเนียบนายกฯ sub-tab');
const navBtns = (html.match(/class="nav-btn/g) || []).length;
assert(navBtns === 15, `Top-level navigation strictly locked at 15 tabs (got ${navBtns})`);

console.log(`\n=== v1.0.0 FINAL MILESTONE RESULT: ${passed}/${passed + failed} PASS, ${failed} FAIL ===`);
if (failed > 0) process.exit(1);
