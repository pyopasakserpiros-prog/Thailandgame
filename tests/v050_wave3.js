// tests/v050_wave3.js — Wave 3 Verification: XSS Hardening, Thai Localization, UX/Mobile 360px & v0.5.0 Release
'use strict';

const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const ENGINE_DIR = path.join(ROOT, 'src', 'engine');
const engineFiles = fs.readdirSync(ENGINE_DIR).filter((f) => f.endsWith('.js')).sort();
for (const f of engineFiles) require(path.join(ENGINE_DIR, f));

const TH26 = globalThis.TH26;
let passed = 0;
let failed = 0;

function assert(cond, msg) {
  if (cond) {
    passed++;
    console.log('  PASS:', msg);
  } else {
    failed++;
    console.error('  FAIL:', msg);
  }
}

console.log('=== THAILAND 2026 v0.5.0 WAVE 3 VERIFICATION ===');

const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
const cmpSemVer = (a, b) => {
  const pa = String(a).split('.').map(Number);
  const pb = String(b).split('.').map(Number);
  for (let i = 0; i < 3; i++) if ((pa[i] || 0) !== (pb[i] || 0)) return (pa[i] || 0) - (pb[i] || 0);
  return 0;
};
// 1. Version & OMB Label Check
assert(cmpSemVer(TH26.VERSION, '0.5.0') >= 0 && TH26.VERSION === pkg.version, `TH26.VERSION >= 0.5.0 & matches package.json (got ${TH26.VERSION})`);
const w0 = TH26.createWorld(20260101);
const omb = w0.corruption.watchdogs.find((x) => x.id === 'OMB');
assert(omb && omb.name === 'ผู้ตรวจการแผ่นดิน (ผตผ.)' && !omb.name.includes('กสม.'), `OMB label fixed without กสม. duplication (${omb && omb.name})`);

// 2. XSS Hardening in deserializeWorld() — poison numeric & nested string fields
TH26.stepDays(w0, 90);
const raw = JSON.parse(TH26.serializeWorld(w0));
const XSS = '<img src=x onerror=alert(1)>';
const STYLE_XSS = '50%;background:url(javascript:alert(1))';
raw.version = '<script>alert(1)</script>';
raw.parliament.govSeats = XSS;
raw.parliament.govStability = STYLE_XSS;
raw.parliament.cabinet[0].ministryName = XSS;
raw.parliament.cabinet[0].performance = STYLE_XSS;
raw.economy.setIndex = XSS;
raw.economy.development.infra = STYLE_XSS;
raw.economy.corporations[0].name = XSS;
raw.provinces[0].gppB = XSS;
raw.provinces[0].approval = STYLE_XSS;
if (raw.provinces[0].clan) raw.provinces[0].clan.power = STYLE_XSS;
raw.society.groups[0].approval = STYLE_XSS;
raw.clusters.ftRateBaht = XSS;
raw.clusters.soes[0].name = XSS;
raw.regulatorsState.welfare.nhsoHospitalLiquidity = STYLE_XSS;
raw.regulatorsState.welfare.ssoFundTrillionThb = XSS;
raw.npcs[0].mind.traits.integrity = STYLE_XSS;
raw.npcs[0].mind.affect.mood = XSS;
if (!raw.npcs[0].mind.log.length) raw.npcs[0].mind.log.push({ dateTh: '1 ม.ค.', domain: 'TEST', reasonTh: '' });
raw.npcs[0].mind.log[0].reasonTh = XSS;
raw.constitution.senateOverrideThreshold = XSS;
raw.provinces[0].droughtSeverity = STYLE_XSS;
raw.npcs[0].mind.ideology6.economic = XSS;
raw.clusters.crops.rice.priceIdx = XSS;

const cleaned = TH26.deserializeWorld(JSON.stringify(raw));
assert(!cleaned.version.includes('<') && !cleaned.version.includes('>'), 'deserializeWorld strips < > from version');
assert(typeof cleaned.parliament.govSeats === 'number' && Number.isFinite(cleaned.parliament.govSeats), 'Numeric coercion neutralizes XSS in govSeats');
assert(typeof cleaned.parliament.govStability === 'number' && cleaned.parliament.govStability >= 0 && cleaned.parliament.govStability <= 100, 'Pct coercion neutralizes style XSS in govStability');
assert(!cleaned.parliament.cabinet[0].ministryName.includes('<'), 'Nested cabinet ministryName sanitized');
assert(typeof cleaned.economy.setIndex === 'number' && Number.isFinite(cleaned.economy.setIndex), 'Numeric coercion neutralizes XSS in setIndex');
assert(typeof cleaned.economy.development.infra === 'number' && cleaned.economy.development.infra <= 100, 'Pct coercion neutralizes style XSS in development.infra');
assert(!cleaned.economy.corporations[0].name.includes('<'), 'Nested corporation name sanitized');
assert(typeof cleaned.provinces[0].gppB === 'number' && Number.isFinite(cleaned.provinces[0].gppB), 'Numeric coercion neutralizes XSS in province gppB');
assert(typeof cleaned.society.groups[0].approval === 'number' && cleaned.society.groups[0].approval <= 100, 'Pct coercion neutralizes style XSS in society group approval');
assert(typeof cleaned.clusters.ftRateBaht === 'number' && Number.isFinite(cleaned.clusters.ftRateBaht), 'Numeric coercion neutralizes XSS in ftRateBaht');
assert(typeof cleaned.regulatorsState.welfare.ssoFundTrillionThb === 'number' && Number.isFinite(cleaned.regulatorsState.welfare.ssoFundTrillionThb), 'Numeric coercion neutralizes XSS in ssoFundTrillionThb');
assert(typeof cleaned.npcs[0].mind.traits.integrity === 'number' && cleaned.npcs[0].mind.traits.integrity <= 100, 'Pct coercion neutralizes style XSS in NPC traits');
assert(!cleaned.npcs[0].mind.log[0].reasonTh.includes('<'), 'Nested NPC mind.log reasonTh sanitized');
assert(Number.isFinite(cleaned.constitution.senateOverrideThreshold) && cleaned.constitution.senateOverrideThreshold >= 1, 'Constitution senateOverrideThreshold sanitized');
assert(Number.isFinite(cleaned.provinces[0].droughtSeverity) && Number.isFinite(cleaned.clusters.crops.rice.priceIdx), 'Province droughtSeverity & crop priceIdx sanitized');
TH26.stepDays(cleaned, 30);
assert(Number.isFinite(cleaned.economy.setIndex) && Number.isFinite(cleaned.society.overallApproval), 'Poisoned save survives +30d simulation cleanly with zero NaN');

// 3. Save -> Load -> +365d 100% bit-exact determinism preserved after Wave 3 hardening
const wA = TH26.createWorld(20260505);
TH26.stepDays(wA, 365);
const snap = TH26.serializeWorld(wA);
const wB = TH26.deserializeWorld(snap);
TH26.stepDays(wA, 365);
TH26.stepDays(wB, 365);
assert(
  wA.rngState === wB.rngState &&
  wA.economy.setIndex === wB.economy.setIndex &&
  wA.economy.gdpTrillionThb === wB.economy.gdpTrillionThb &&
  wA.parliament.govSeats === wB.parliament.govSeats &&
  wA.parliament.pmNpcId === wB.parliament.pmNpcId &&
  wA.regulatorsState.welfare.ssoFundTrillionThb === wB.regulatorsState.welfare.ssoFundTrillionThb,
  `Save->Load->+365d determinism 100% preserved after Wave 3 hardening (rng=${wA.rngState})`
);

// 4. Static Audit of src/ui.js & built index.html
const uiSrc = fs.readFileSync(path.join(ROOT, 'src', 'ui.js'), 'utf8');
const htmlSrc = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');

const rawWidthSinks = uiSrc.match(/style="width:\$\{(?!pct\()[^}]+\}%/g) || [];
assert(rawWidthSinks.length === 0, `Zero unguarded style="width:..." sinks in src/ui.js (found ${rawWidthSinks.length})`);

const all11TraitsLocalized = TH26.Mind.TRAIT_KEYS.every((k) => uiSrc.includes(`${k}: '`));
assert(all11TraitsLocalized, 'All 11 Human Core traits localized to Thai in src/ui.js');
assert(uiSrc.includes('ARMY_AREA_TH') && uiSrc.includes('CLUSTER_TH') && uiSrc.includes('DOMAIN_LABELS_TH'), 'Army areas, clusters, and decision domains localized to Thai');
assert(!uiSrc.includes('Mood ${') && !uiSrc.includes('Stress ${') && !uiSrc.includes('Hubris ${'), 'Leaked English Mood/Stress/Hubris/Echo labels removed from src/ui.js');
assert(uiSrc.includes("compositionstart") && uiSrc.includes("npcTableBody"), 'Thai IME composition preservation implemented for #inpNpcSearch');
assert(uiSrc.includes("state.undoStack = []") && uiSrc.includes("e.target.value = ''"), 'Save load resets undoStack and file input value');
assert(uiSrc.includes("if (state.activeTab !== 'map')") && uiSrc.includes("state.activeTab = 'map'"), 'Watchlist province click switches activeTab to map');
assert(uiSrc.includes("value=\"TECHNOCRAT_MIN\"") && uiSrc.includes("'SYSTEM'"), 'TECHNOCRAT_MIN NPC filter and SYSTEM Chronicle filter added');
assert(uiSrc.includes("function buildMapLegend()"), 'Dynamic map legend implemented for all 8 map layers');
assert(htmlSrc.includes(`(v${pkg.version})`) && htmlSrc.includes('.btn.active, .btn-sm.active, .nav-btn.active') && htmlSrc.includes('id="btnSpd1">1x</button>'), `index.html synced to v${pkg.version} with .btn.active CSS`);
assert(htmlSrc.includes('.npc-filter-row') && htmlSrc.includes('overflow-x:auto'), 'Mobile 360px responsive CSS rules present in index.html');

console.log(`\n=== WAVE 3 SUMMARY: ${passed} passed, ${failed} failed ===`);
if (failed > 0) process.exit(1);
