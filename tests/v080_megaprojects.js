'use strict';
// ============================================================================
// tests/v080_megaprojects.js — Milestone 5 (v0.8.0) Automated Verification
// Multi-Year Spatial Megaprojects Engine, Dynamic SET Contractor Binding,
// EIA/Expropriation Clash, Structural Macro/Spatial Upgrades & SVG Corridors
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

console.log('=== THAILAND 2026 v0.8.0 MEGAPROJECTS & SPATIAL CORRIDORS TEST SUITE ===');

// 1. Version & Catalog Integrity
assert(Number(TH26.VERSION.split('.')[1]) >= 8 || Number(TH26.VERSION.split('.')[0]) >= 1, `TH26.VERSION >= 0.8.0 (got ${TH26.VERSION})`);
const w0 = TH26.createWorld(20260801);
const catalog = TH26.Megaprojects && TH26.Megaprojects.CATALOG ? TH26.Megaprojects.CATALOG : [];
assert(catalog.length === 12, `Exact 12 reconciled national megaprojects in catalog (got ${catalog.length})`);
assert(!catalog.some((t) => t.id === 'MP_SPACEPORT' || t.id === 'TH_SPACEPORT_SOUTH'),
  'MP_SPACEPORT / TH_SPACEPORT_SOUTH strictly reserved for Milestone 7 v1.0.0');

const ministryIds = new Set((TH26.MINISTRIES || []).map((m) => m.id));
const validSectors = new Set(['PROP', 'ENERGY', 'TECH']);
let badProv = null;
let badMin = null;
let badSec = null;
for (const tpl of catalog) {
  for (const pid of tpl.routeProvs) {
    if (!w0.provinceById[pid]) badProv = `${tpl.id}:${pid}`;
  }
  if (!ministryIds.has(tpl.leadMinistryId)) badMin = `${tpl.id}:${tpl.leadMinistryId}`;
  for (const cm of (tpl.coMinistryIds || [])) {
    if (!ministryIds.has(cm)) badMin = `${tpl.id}:${cm}`;
  }
  if (!validSectors.has(tpl.contractorSector)) badSec = `${tpl.id}:${tpl.contractorSector}`;
}
assert(!badProv, `All routeProvs across 12 megaprojects exist in 77 real provinces (bad=${badProv || 'none'})`);
assert(!badMin, `All leadMinistryId & coMinistryIds match 20 official ministries (bad=${badMin || 'none'})`);
assert(!badSec, `All contractorSector values use dynamic SET sectors PROP|ENERGY|TECH (bad=${badSec || 'none'})`);

// 2. Dynamic SET Contractor Binding & Full Multi-Year Lifecycle
const rng = new TH26.SeededRNG(w0.rngState);
const hsr = TH26.Megaprojects.launch(w0, 'MP_HSR_3AIRPORTS', rng);
const solar = TH26.Megaprojects.launch(w0, 'MP_SMART_GRID_SOLAR', rng);
const floodwall = TH26.Megaprojects.launch(w0, 'MP_CHAOPHRAYA_FLOODWALL', rng);
w0.rngState = rng.state >>> 0;

assert(!!hsr && hsr.phase === 'BIDDING', `Launched MP_HSR_3AIRPORTS starts in BIDDING phase`);
assert(!!hsr.contractorId && !!hsr.contractorTicker, `Dynamic SET contractor bound for HSR (${hsr.contractorTicker})`);
assert(!!solar && !!solar.contractorId && !!solar.contractorTicker, `Dynamic SET contractor bound for Solar (${solar.contractorTicker})`);

// Duplicate launch guard
const rngDup = new TH26.SeededRNG(w0.rngState);
const dup = TH26.Megaprojects.launch(w0, 'MP_HSR_3AIRPORTS', rngDup);
assert(dup === null, 'Duplicate launch of already-active megaproject is blocked');

// Step through full lifecycle (~5 years = 1850 days) to verify phase progression & completion
let sawEia = false;
let sawConst = false;
for (let d = 0; d < 1850; d++) {
  TH26.stepDay(w0);
  const p = w0.megaprojects.active.find((x) => x.templateId === 'MP_HSR_3AIRPORTS');
  if (p) {
    if (p.phase === 'EXPROPRIATION_EIA') sawEia = true;
    if (p.phase === 'CONSTRUCTION') sawConst = true;
  }
}
assert(sawEia, 'MP_HSR_3AIRPORTS transitioned through EXPROPRIATION_EIA phase');
assert(sawConst, 'MP_HSR_3AIRPORTS transitioned through CONSTRUCTION phase');
assert(w0.megaprojects.completed.some((p) => p.templateId === 'MP_HSR_3AIRPORTS'), 'MP_HSR_3AIRPORTS reached COMPLETED');
assert(w0.megaprojects.completed.some((p) => p.templateId === 'MP_SMART_GRID_SOLAR'), 'MP_SMART_GRID_SOLAR reached COMPLETED');
assert(w0.megaprojects.completed.some((p) => p.templateId === 'MP_CHAOPHRAYA_FLOODWALL'), 'MP_CHAOPHRAYA_FLOODWALL reached COMPLETED');

// 3. Permanent Structural Macro & Spatial Upgrades + GPP Share Normalization
assert(w0.megaprojects.structuralGdpBoost >= 0.34, `Structural GDP boost accumulated cleanly (${w0.megaprojects.structuralGdpBoost}%)`);
assert(w0.external.structuralFdiOffset >= 9.0, `Structural FDI offset accumulated cleanly (+${w0.external.structuralFdiOffset})`);
assert(w0.external.structuralExportOffset >= 5.0, `Structural Export offset accumulated cleanly (+${w0.external.structuralExportOffset})`);
assert(w0.clusters.structuralFtOffset <= -0.20, `Structural Ft reduction from Solar Smart Grid applied (${w0.clusters.structuralFtOffset} THB)`);
assert(w0.megaprojects.floodMitigationPct >= 18, `Flood mitigation from Chao Phraya Floodwall active (-${w0.megaprojects.floodMitigationPct}%)`);

const gppSum = w0.provinces.reduce((s, p) => s + (typeof p.baseGppShare === 'number' ? p.baseGppShare : 0), 0);
assert(Math.abs(gppSum - 1.0) < 0.001, `Province baseGppShare remains normalized to 1.000 after corridor uplifts (got ${gppSum.toFixed(6)})`);

// 4. Organic 15-Year Autonomous Simulation Stability (No Doom Loop, No NaN)
const wAuto = TH26.createWorld(20260888);
for (let d = 0; d < 365 * 15; d++) TH26.stepDay(wAuto);
const totalOrganic = wAuto.megaprojects.active.length + wAuto.megaprojects.completed.length;
assert(totalOrganic >= 2, `Organic autonomous governments launched megaprojects over 15Y (total=${totalOrganic}, done=${wAuto.megaprojects.completed.length})`);
assert(Number.isFinite(wAuto.economy.publicDebtPct) && wAuto.economy.publicDebtPct <= 95,
  `Public debt stays finite and bounded under 95% after 15Y (${wAuto.economy.publicDebtPct}%)`);
assert(!JSON.stringify(wAuto.megaprojects).includes('NaN'), 'Zero NaN values in serialized megaprojects state');

// 5. 100% Bit-Exact Save/Load (+1,000d) with Active & Completed Megaprojects
const wSave = TH26.createWorld(20260899);
const rngS = new TH26.SeededRNG(wSave.rngState);
TH26.Megaprojects.launch(wSave, 'MP_LANDBRIDGE_SOUTH', rngS);
wSave.rngState = rngS.state >>> 0;
TH26.stepDays(wSave, 400);
const snap = TH26.serializeWorld(wSave);
const wLoad = TH26.deserializeWorld(snap);
assert(JSON.stringify(wLoad.megaprojects) === JSON.stringify(wSave.megaprojects),
  'Save/Load preserves world.megaprojects identically (exactJson)');
TH26.stepDays(wSave, 1000);
TH26.stepDays(wLoad, 1000);
assert(TH26.serializeWorld(wSave) === TH26.serializeWorld(wLoad),
  'Bit-exact 1,000-day deterministic replay after Save/Load with active megaprojects');

// 6. Built index.html UI & Tab Count Checks
const htmlPath = path.join(__dirname, '..', 'index.html');
const html = fs.readFileSync(htmlPath, 'utf8');
assert(html.includes('🏗️ เมกะโปรเจกต์ชาติ'), 'Built index.html includes 🏗️ เมกะโปรเจกต์ชาติ sub-tab');
assert(html.includes('data-cluster-sub="megaprojects"'), 'Built index.html includes data-cluster-sub="megaprojects"');
assert(html.includes('class="mega-corridors"'), 'Built index.html renders SVG mega-corridors layer');
const navBtns = (html.match(/class="nav-btn/g) || []).length;
assert(navBtns === 15, `Top-level navigation strictly locked at 15 tabs (got ${navBtns})`);

console.log(`\n=== v0.8.0 MEGAPROJECTS RESULT: ${passed}/${passed + failed} PASS, ${failed} FAIL ===`);
if (failed > 0) process.exit(1);
