// tests/v040_pillars.js — Dedicated Deep Verification Suite for THAILAND 2026 v0.4.0
// Verifies Pillars of State, Appointment Provenance ("ใครแต่งตั้ง / ที่มา"),
// Judiciary & Prosecution, Bank of Thailand vs MOF, 4 Armed Forces + NSC,
// Permanent Secretaries, 4 Regulators/NHRC, JSCCIB Lobbies, NHSO & SSO Welfare Funds.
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

console.log('\n=== THAILAND 2026 v0.4.0 Pillars & Provenance Verification ===');

const w0 = TH26.createWorld(20260400);
const hasApp = (id) => Boolean(w0.npcById[id] && w0.npcById[id].appointment && w0.npcById[id].appointment.appointedBy);

// 1. Structural & Appointment Provenance Checks
const cmpSemVer = (a, b) => {
  const pa = String(a).split('.').map(Number);
  const pb = String(b).split('.').map(Number);
  for (let i = 0; i < 3; i++) {
    if ((pa[i] || 0) !== (pb[i] || 0)) return (pa[i] || 0) - (pb[i] || 0);
  }
  return 0;
};
check('Engine version is >= 0.4.0', cmpSemVer(TH26.VERSION, '0.4.0') >= 0, TH26.VERSION);
check('4 Judiciary & Prosecution leaders initialized with provenance',
  hasApp(w0.pillars.judiciary.supremePresId) && hasApp(w0.pillars.judiciary.adminPresId) &&
  hasApp(w0.pillars.judiciary.agId) && hasApp(w0.pillars.judiciary.dsiId),
  `${w0.pillars.judiciary.supremePresName} / ${w0.pillars.judiciary.agName}`);
check('Bank of Thailand Governor & Board Chair initialized with provenance',
  hasApp(w0.pillars.bot.govId) && hasApp(w0.pillars.bot.chairId),
  `${w0.pillars.bot.govName}`);
check('Full 4 Armed Forces (CDF/Navy/Air/Army) + NSC + Police carry provenance',
  hasApp(w0.pillars.brass.cdfId) && hasApp(w0.pillars.brass.navyId) &&
  hasApp(w0.pillars.brass.airId) && hasApp(w0.pillars.brass.nscId) &&
  hasApp(w0.security.armyChiefId) && hasApp(w0.security.policeChiefId));
check('4 Deep Bureaucrats (MOF/MOI/Budget/NESDC) carry provenance',
  w0.pillars.bureaucrats.length === 4 && w0.pillars.bureaucrats.every((b) => hasApp(b.npcId)));
check('House Speaker, Senate Speaker & Opposition Leader synced',
  hasApp(w0.pillars.speakers.houseSpeakerId) && hasApp(w0.pillars.speakers.senateSpeakerId) &&
  Boolean(w0.pillars.speakers.oppLeaderId));
check('All 7 Watchdogs annotated with appointedBy provenance',
  w0.corruption.watchdogs.length === 7 && w0.corruption.watchdogs.every((wd) => Boolean(wd.appointedBy) && hasApp(wd.chiefId)));
check('4 Regulators/NHRC (NBTC, ERC, TCCT, NHRC) carry provenance',
  w0.regulatorsState.regulators.length === 4 && w0.regulatorsState.regulators.every((r) => hasApp(r.chiefId)));
check('JSCCIB (3 private lobbies) + Consumer Council carry provenance',
  w0.regulatorsState.lobbies.length === 4 && w0.regulatorsState.lobbies.every((l) => hasApp(l.chiefId)));
check('NHSO (30-Baht) & SSO (2.5T Pension) welfare chiefs carry provenance',
  hasApp(w0.regulatorsState.welfare.nhsoChiefId) && hasApp(w0.regulatorsState.welfare.ssoChiefId),
  `SSO=${w0.regulatorsState.welfare.ssoFundTrillionThb}T`);

// 2. Save/Load & Backward-Compat
const snap = TH26.serializeWorld(w0);
const wLoaded = TH26.deserializeWorld(snap);
check('Save/Load preserves pillars & regulatorsState',
  wLoaded.pillars.bot.govId === w0.pillars.bot.govId && wLoaded.regulatorsState.welfare.ssoFundTrillionThb === w0.regulatorsState.welfare.ssoFundTrillionThb);

const legacy = JSON.parse(snap);
delete legacy.pillars;
delete legacy.regulatorsState;
const wLegacy = TH26.deserializeWorld(JSON.stringify(legacy));
check('Backward-compat: loading v0.3.x save auto-initializes pillars & regulatorsState',
  Boolean(wLegacy.pillars && wLegacy.pillars.bot.govId && wLegacy.regulatorsState && wLegacy.regulatorsState.regulators.length === 4));

// 3. Multi-Seed 10-Year Organic Emergence (5 seeds x 10 years = 18,250 days)
let botEvents = 0;
let adminCourtEvents = 0;
let dsiAgEvents = 0;
let mergerEvents = 0;
let lobbyOrNhrcEvents = 0;
let nonFiniteFound = false;

for (let s = 1; s <= 5; s++) {
  const w = TH26.createWorld(20260400 + s * 97);
  const seen = new Set();
  for (let d = 0; d < 3650; d++) {
    TH26.stepDay(w);
    if (d % 90 === 0) {
      for (let i = 0; i < w.chronicle.length; i++) {
        const c = w.chronicle[i];
        if (seen.has(c.id)) continue;
        seen.add(c.id);
        if (c.title.includes('กนง.') || c.title.includes('แบงก์ชาติ')) botEvents++;
        if (c.title.includes('ศาลปกครองสูงสุด')) adminCourtEvents++;
        if (c.title.includes('DSI') || c.title.includes('อัยการสูงสุด')) dsiAgEvents++;
        if (c.title.includes('ควบรวม')) mergerEvents++;
        if (c.title.includes('กกร.') || c.title.includes('กสม.') || c.title.includes('บัตรทอง')) lobbyOrNhrcEvents++;
      }
    }
  }
  if (hasNonFinite(w.pillars) || hasNonFinite(w.regulatorsState)) nonFiniteFound = true;
}

check('Zero NaN/Infinity in pillars & regulatorsState across 5 seeds x 10 years', !nonFiniteFound);
check('Bank of Thailand MPC / MOF Clash events fire organically', botEvents >= 15, `count=${botEvents}`);
check('Administrative Court concession rulings fire organically', adminCourtEvents >= 15, `count=${adminCourtEvents}`);
check('DSI / Attorney General prosecution actions fire organically', dsiAgEvents >= 20, `count=${dsiAgEvents}`);
check('TCCT / NBTC Merger Antitrust rulings fire organically', mergerEvents >= 15, `count=${mergerEvents}`);
check('JSCCIB / NHRC / NHSO welfare events fire organically', lobbyOrNhrcEvents >= 15, `count=${lobbyOrNhrcEvents}`);

// 4. Built HTML check
const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
// Civil Service Grade (Political vs S2/C11 vs S2/C10) check
const pmNpc = w0.npcById[w0.parliament.pmNpcId];
const bkkGov = w0.npcById[w0.provinceById.BKK.governorId];
const cmiGov = w0.npcById[w0.provinceById.CMI.governorId];
const psMoi = w0.npcById[w0.pillars.bureaucrats.find((b) => b.key === 'psMoi').npcId];
check('Civil Service Classification separates Political (ไม่มีซี) vs S2/C10 (ผู้ว่าฯ) vs S2/C11 (ปลัด)',
  pmNpc.civilGrade && pmNpc.civilGrade.key === 'POLITICAL' &&
  bkkGov.civilGrade && bkkGov.civilGrade.key === 'POLITICAL' &&
  cmiGov.civilGrade && cmiGov.civilGrade.key === 'S2_C10' &&
  psMoi.civilGrade && psMoi.civilGrade.key === 'S2_C11',
  `PM=${pmNpc.civilGrade.cEquiv}, CMI=${cmiGov.civilGrade.cEquiv}, MOI=${psMoi.civilGrade.cEquiv}`);

// Human Core Appointment Decision Test: MOI Minister & MOF Minister actively decide PS MOI & BOT Governor!
const wApp = TH26.createWorld(20260411);
const rngApp = new TH26.SeededRNG(wApp.rngState);
TH26.runHumanCoreAppointmentSeason(wApp, rngApp, true);
const newPsMoi = wApp.npcById[wApp.pillars.bureaucrats.find((b) => b.key === 'psMoi').npcId];
const newBotGov = wApp.npcById[wApp.pillars.bot.govId];
check('Human Core Appointment Engine: MOI & MOF Ministers actively appoint PS MOI (C11) & BOT Gov with clickable appointerNpcId',
  Boolean(newPsMoi && newPsMoi.appointment.appointerNpcId && newPsMoi.appointment.selectionStyle && newBotGov && newBotGov.appointment.appointerNpcId),
  `MOI=${newPsMoi.appointment.selectionStyle} by ${newPsMoi.appointment.appointerNpcName}`);

// Test v0.4.2 Art of Transfer (Network Tags + Neat Sideline vs Admin Court Revocation)
let neatOrRevokeFired = 0;
for (let k = 0; k < 6; k++) {
  const wt = TH26.createWorld(20260420 + k * 13);
  const moiCab = wt.parliament.cabinet.find((c) => c.ministryId === 'MOI');
  const moiNpc = moiCab && wt.npcById[moiCab.ministerId];
  if (moiNpc) { moiNpc.mind.traits.integrity = 20; moiNpc.mind.traits.ambition = 92; }
  const rT = new TH26.SeededRNG(wt.rngState);
  const prevLen = wt.chronicle.length;
  TH26.runPoliticalTransferOrSideline(wt, rT, true);
  const added = wt.chronicle.slice(0, Math.max(0, wt.chronicle.length - prevLen));
  if (added.some((c) => c.title.includes('ย้าย') || c.title.includes('กรุ') || c.title.includes('ศาลปกครอง'))) neatOrRevokeFired++;
}
check('Art of Transfer (v0.4.2): Network tags assigned & Neat Sideline / Admin Court Revocation works via Human Core',
  Boolean(w0.npcById[w0.provinceById.CMI.governorId].networkTag) && neatOrRevokeFired >= 4,
  `fired=${neatOrRevokeFired}/6, tag=${w0.npcById[w0.provinceById.CMI.governorId].networkTag}`);

check('Built index.html includes v0.4.0 Pillars & Regulators tabs and Provenance UI',
  html.includes('data-tab="pillars"') && html.includes('data-tab="regulators"') && html.includes('ที่มา / ผู้แต่งตั้ง'));

console.log(`\nv0.4.0 Pillars Summary: ${passed} passed, ${failed} failed.\n`);
process.exit(failed > 0 ? 1 : 0);
