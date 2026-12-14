// tests/v030_deep.js — Dedicated Deep Verification Suite for THAILAND 2026 v0.3.0
// Tests Deep Security Institutions, 4 Army Areas, 6 SOEs, EEC + Pattaya, 4 Crops,
// 5 Tourism Hubs, 4-Month Ft Electricity Cycle, Soft Power Festivals, 16 Bills,
// Quarterly Coalition Dinners, Viral #Boycott + SEC, and Save/Load Backward-Compat.
'use strict';

const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const ENGINE_DIR = path.join(ROOT, 'src', 'engine');
const files = fs.readdirSync(ENGINE_DIR).filter((f) => f.endsWith('.js')).sort();
for (const f of files) {
  require(path.join(ENGINE_DIR, f));
}

const TH26 = globalThis.TH26;
let passed = 0;
let failed = 0;

function check(label, cond, detail = '') {
  if (cond) {
    passed++;
    console.log(`  [PASS] ${label}${detail ? ' — ' + detail : ''}`);
  } else {
    failed++;
    console.error(`  [FAIL] ${label}${detail ? ' — ' + detail : ''}`);
  }
}

function hasNonFinite(obj, seen = new Set()) {
  if (obj === null || obj === undefined) return false;
  if (typeof obj === 'number') return !Number.isFinite(obj);
  if (typeof obj !== 'object') return false;
  if (seen.has(obj)) return false;
  seen.add(obj);
  if (Array.isArray(obj)) {
    for (let i = 0; i < obj.length; i++) if (hasNonFinite(obj[i], seen)) return true;
    return false;
  }
  for (const k of Object.keys(obj)) {
    if (k === 'bus' || k === 'npcById' || k === 'provinceById') continue;
    if (hasNonFinite(obj[k], seen)) return true;
  }
  return false;
}

console.log('\n=== THAILAND 2026 v0.3.0 Deep Systems Verification ===');

const w0 = TH26.createWorld(20260300);

// 1. Structural Initialization Checks
const cmpSemVer = (a, b) => {
  const pa = String(a).split('.').map(Number);
  const pb = String(b).split('.').map(Number);
  for (let i = 0; i < 3; i++) {
    if ((pa[i] || 0) !== (pb[i] || 0)) return (pa[i] || 0) - (pb[i] || 0);
  }
  return 0;
};
check('Engine version is >= 0.3.0', cmpSemVer(TH26.VERSION, '0.3.0') >= 0, TH26.VERSION);
check('At least 16 Bills registered (10 base + 6 v0.3.0 deep bills)', TH26.BILL_CATALOG.length >= 16, `count=${TH26.BILL_CATALOG.length}`);
check('Security system initialized with Army Chief & Police Chief',
  Boolean(w0.security && w0.npcById[w0.security.armyChiefId] && w0.npcById[w0.security.policeChiefId]),
  `${w0.security.armyChiefName} / ${w0.security.policeChiefName}`);
check('4 Army Areas (ARMY1-ARMY4) with inspectable commanders',
  w0.security.armyAreas.length === 4 && w0.security.armyAreas.every((a) => Boolean(w0.npcById[a.commanderId])),
  `areas=${w0.security.armyAreas.length}`);
check('6 Giant SOEs initialized with inspectable CEOs',
  w0.clusters.soes.length === 6 && w0.clusters.soes.every((s) => Boolean(w0.npcById[s.ceoId])),
  `soes=${w0.clusters.soes.length}`);
check('Pattaya Special Mayor initialized in Chonburi (CBI)',
  Boolean(w0.clusters.pattayaMayorId && w0.npcById[w0.clusters.pattayaMayorId] && w0.npcById[w0.clusters.pattayaMayorId].provinceId === 'CBI'),
  w0.clusters.pattayaMayorName);
check('4 Regional Crops & 5 Tourism Hubs initialized',
  Object.keys(w0.clusters.crops).length === 4 && Object.keys(w0.clusters.tourismHubs).length === 5,
  'crops=4, hubs=5');

// 2. Save/Load Preservation & v0.2.x Backward-Compatibility
const snap = TH26.serializeWorld(w0);
const wLoaded = TH26.deserializeWorld(snap);
check('Save/Load preserves security & clusters state',
  wLoaded.security.armyChiefId === w0.security.armyChiefId && wLoaded.clusters.ftRateBaht === w0.clusters.ftRateBaht,
  `ft=${wLoaded.clusters.ftRateBaht}`);

const legacyObj = JSON.parse(snap);
delete legacyObj.security;
delete legacyObj.clusters;
const wLegacy = TH26.deserializeWorld(JSON.stringify(legacyObj));
check('Backward-compat: loading v0.2.x save auto-initializes security & clusters',
  Boolean(wLegacy.security && wLegacy.security.armyAreas.length === 4 && wLegacy.clusters && wLegacy.clusters.soes.length === 6));

// 3. Multi-Seed 10-Year Organic Emergence Check (5 seeds x 10 years = 18,250 days)
let reshuffles = 0;
let conscriptionEvents = 0;
let ftDecisions = 0;
let greyOps = 0;
let songkranEvents = 0;
let dinnerTalks = 0;
let viralBoycotts = 0;
let nonFiniteFound = false;
let agingRises = 0;

for (let s = 1; s <= 5; s++) {
  const w = TH26.createWorld(20260300 + s * 101);
  const startAging = w.clusters.agingWorkforceStrain;
  const seenIds = new Set();

  for (let d = 0; d < 3650; d++) {
    TH26.stepDay(w);
    if (d % 90 === 0) {
      for (let i = 0; i < w.chronicle.length; i++) {
        const c = w.chronicle[i];
        if (seenIds.has(c.id)) continue;
        seenIds.add(c.id);
        if (c.title.includes('โผ ก.ตร.') || c.title.includes('โผทหาร') || c.title.includes('โผกลาโหม')) reshuffles++;
        if (c.title.includes('เกณฑ์ทหาร')) conscriptionEvents++;
        if (c.title.includes('ค่าไฟ Ft')) ftDecisions++;
        if (c.title.includes('ทุนเทา') || c.title.includes('สแกมเมอร์') || c.title.includes('ส่วยชายแดน')) greyOps++;
        if (c.title.includes('สงกรานต์')) songkranEvents++;
        if (c.title.includes('ดินเนอร์พรรคร่วม')) dinnerTalks++;
        if (c.title.includes('#แบน')) viralBoycotts++;
      }
    }
  }
  if (w.clusters.agingWorkforceStrain > startAging) agingRises++;
  if (hasNonFinite(w.security) || hasNonFinite(w.clusters)) nonFiniteFound = true;
}

check('Zero NaN/Infinity in security & clusters across 5 seeds x 10 years', !nonFiniteFound);
check('Annual September Military/Police Reshuffles occur organically', reshuffles >= 8, `count=${reshuffles}`);
check('4-Month Electricity Ft Tariff decisions occur organically', ftDecisions >= 10, `count=${ftDecisions}`);
check('Border Scam / Grey Capital operations occur organically', greyOps >= 10, `count=${greyOps}`);
check('Annual Songkran Soft Power / PM2.5 events occur organically', songkranEvents >= 25, `count=${songkranEvents}`);
check('Quarterly Coalition Dinner Talks occur organically', dinnerTalks >= 40, `count=${dinnerTalks}`);
check('Viral #Boycott + SEC oversight events occur organically', viralBoycotts >= 20, `count=${viralBoycotts}`);
check('Aging Workforce Strain rises realistically over 10 years', agingRises >= 4, `${agingRises}/5 seeds`);

// 4. Verify index.html contains new v0.3.0 tabs & layers
const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
check('Built index.html includes v0.3.0 Clusters & Security tabs and Map layers',
  html.includes('data-tab="clusters"') && html.includes('data-tab="security"') && (html.includes('data-layer="army"') || html.includes("['army', '🛡️ กองทัพภาค']")));

console.log(`\nv0.3.0 Deep Summary: ${passed} passed, ${failed} failed.\n`);
process.exit(failed > 0 ? 1 : 0);
