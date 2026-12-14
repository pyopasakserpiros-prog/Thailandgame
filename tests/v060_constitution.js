#!/usr/bin/env node
// ============================================================================
// tests/v060_constitution.js — Milestone 3 (v0.6.0) Verification Suite:
// 3-Stage Constitutional Amendment Engine, Dynamic CC Lookup, 77-Province
// Referendum, MMP/Threshold 500-MP Conservation, Debt Brake 65%, Elected Govs,
// Unicameral Safe Guard & Bit-Exact Save/Load (+1,000d)
// ============================================================================
'use strict';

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

const engineFiles = fs.readdirSync(path.join(ROOT, 'src/engine'))
  .filter((f) => f.endsWith('.js')).sort();
for (const f of engineFiles) {
  vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'src/engine', f), 'utf8'), ctx, { filename: f });
}
const TH26 = ctx.TH26;
const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));

let pass = 0;
let fail = 0;
function check(label, cond, detail) {
  if (cond) {
    pass++;
    console.log(`  [PASS] ${label}${detail ? ' — ' + detail : ''}`);
  } else {
    fail++;
    console.error(`  [FAIL] ${label}${detail ? ' — ' + detail : ''}`);
  }
}

console.log('\n=== THAILAND 2026 v0.6.0 CONSTITUTIONAL POLITICS & REFERENDUM SUITE ===');

// 1. Version & Pattern Catalog
check('Version synced to >= 0.6.0', pkg.version === TH26.VERSION && (/^(0\.([6-9]|\d{2,})\.|[1-9]\d*\.)/.test(TH26.VERSION)), `${TH26.VERSION} / ${pkg.version}`);
const CP = TH26.ConstitutionalPolitics;
check('TH26.ConstitutionalPolitics module loaded with 19 reconciled patterns', CP && Array.isArray(CP.PATTERNS) && CP.PATTERNS.length === 19, `count=${CP ? CP.PATTERNS.length : 0}`);
const breaksSeats = CP.PATTERNS.some((p) => p.changes && (p.changes.constituencySeats != null || p.changes.partyListSeats != null));
check('Zero constitutional patterns violate 400+100=500 MP invariant', !breaksSeats);

// 2. Dynamic CC Chief Lookup (NEVER hardcoded NPC_WD_CC)
{
  const w = TH26.createWorld(601);
  const ccWd = w.corruption.watchdogs.find((x) => x.id === 'CC');
  const origChief = CP.getConstitutionalCourtChief(w);
  const rotatedNpc = { id: 'NPC_CC_ROTATED_TEST', name: 'ทดสอบ ตุลาการ', alive: true, roleType: 'WATCHDOG', mind: TH26.Mind.createMind(new TH26.SeededRNG(7), 'WATCHDOG') };
  w.npcs.push(rotatedNpc);
  w.npcById[rotatedNpc.id] = rotatedNpc;
  ccWd.chiefId = rotatedNpc.id;
  const newChief = CP.getConstitutionalCourtChief(w);
  check('Dynamic CC chief lookup tracks rotated watchdogs.find(CC).chiefId', origChief && newChief && newChief.id === 'NPC_CC_ROTATED_TEST', `${origChief && origChief.id} -> ${newChief && newChief.id}`);
}

// 3. Full 3-Stage Parliamentary Process + Enactment (non-referendum pattern)
{
  const w = TH26.createWorld(602);
  // Make rules permissive so deterministic passage is verified across all 3 stages
  w.constitution.amendmentRules = { houseMajorityPct: 1, senateFloorPct: 0, oppFloorPct: 0, requireReferendumForCore: true };
  const rng = new TH26.SeededRNG(42);
  const am = CP.proposePattern(w, 'CA_CONSTRUCTIVE_M151', rng, w.parliament.pmNpcId, 'PARLIAMENT');
  check('proposePattern creates STAGE_1_RECEPTION activeAmendment', am && am.stage === 'STAGE_1_RECEPTION');
  TH26.stepDays(w, 15);
  const reachedS2 = w.constitution.activeAmendment && w.constitution.activeAmendment.stage === 'STAGE_2_COMMITTEE';
  check('Amendment advances Stage 1 -> Stage 2 Committee Scrutiny', !!reachedS2);
  TH26.stepDays(w, 45);
  check('Non-referendum amendment enacts after Stage 3 & updates constitution', w.constitution.constructiveM151 === true && w.constitution.amendmentHistory.length >= 1, `history=${w.constitution.amendmentHistory.length}`);
}

// 4. Full 45-Day 77-Province Referendum
{
  const w = TH26.createWorld(603);
  w.constitution.amendmentRules = { houseMajorityPct: 1, senateFloorPct: 0, oppFloorPct: 0, requireReferendumForCore: true };
  const rng = new TH26.SeededRNG(99);
  CP.proposePattern(w, 'CA_ELECTED_GOV_TIER1', rng, null, 'CITIZEN_INITIATIVE');
  // Force CC skip so we deterministically reach 45-day referendum
  w.constitution.activeAmendment.ccReviewStatus = 'ALLOWED';
  TH26.stepDays(w, 65);
  const enteredRef = (w.constitution.activeAmendment && w.constitution.activeAmendment.stage === 'REFERENDUM') || !!w.constitution.lastReferendum;
  check('Core/Referendum amendment enters 45-day 77-Province Referendum', enteredRef);
  TH26.stepDays(w, 50);
  const ref = w.constitution.lastReferendum;
  const provCount = ref && ref.provinces ? Object.keys(ref.provinces).length : 0;
  const anyNan = ref && ref.provinces ? Object.values(ref.provinces).some((p) => !Number.isFinite(p.yesPct) || !Number.isFinite(p.turnoutPct)) : true;
  check('77-Province Referendum computes all 77 provinces with zero NaN', !!ref && provCount === 77 && !anyNan, `provs=${provCount}, yes=${ref ? ref.nationalYesPct : '?'}%, turnout=${ref ? ref.nationalTurnoutPct : '?'}%`);
}

// 5. MMP Formula + 5% Threshold preserves EXACT 400 + 100 = 500 MPs
{
  const w = TH26.createWorld(604);
  TH26.Constitution.applyAmendment(w, CP.PATTERN_BY_ID.CA_ELEC_MMP, {});
  TH26.Constitution.applyAmendment(w, CP.PATTERN_BY_ID.CA_ELEC_THRESHOLD_5, {});
  TH26.Constitution.applyAmendment(w, CP.PATTERN_BY_ID.CA_ELEC_DIASPORA_E_VOTE, {});
  const rng = new TH26.SeededRNG(123);
  TH26.startElectionCampaign(w, rng, 'ทดสอบสูตร MMP + เกณฑ์ 5%', true);
  TH26.stepDays(w, 55);
  const activeP = w.parties.filter((p) => p.active);
  const sumConst = activeP.reduce((s, p) => s + (p.constituencySeats || 0), 0);
  const sumPl = activeP.reduce((s, p) => s + (p.partyListSeats || 0), 0);
  const sumTot = activeP.reduce((s, p) => s + (p.totalSeats || 0), 0);
  check('MMP + 5% Threshold + E-Vote conserves exact 400+100=500 MPs', sumConst === 400 && sumPl === 100 && sumTot === 500, `${sumConst}+${sumPl}=${sumTot}`);
}

// 6. CA_DEBT_BRAKE lowers constitutionalDebtCeilingPct to 65% & triggers at 65.5%
{
  const w = TH26.createWorld(605);
  TH26.Constitution.applyAmendment(w, CP.PATTERN_BY_ID.CA_DEBT_BRAKE, {});
  w.economy.publicDebtPct = 66.2;
  w.economy.lastDebtCrisisTick = -999;
  TH26.stepDays(w, 35);
  check('CA_DEBT_BRAKE lowers debt ceiling to 65% & triggers fiscal check < 70%', w.constitution.constitutionalDebtCeilingPct === 65 && w.economy.lastDebtCrisisTick > 0, `ceil=${w.constitution.constitutionalDebtCeilingPct}%, crisisTick=${w.economy.lastDebtCrisisTick}`);
}

// 7. Elected Governor Mode ('TIER1_15' & 'ALL_76') elects non-BKK governors
{
  const w = TH26.createWorld(606);
  TH26.Constitution.applyAmendment(w, CP.PATTERN_BY_ID.CA_ELECTED_GOV_ALL, {});
  const rng = new TH26.SeededRNG(77);
  TH26.runLocalExecutiveElections(w, rng);
  const electedGovs = w.provinces.filter((pr) => !pr.isSpecial && w.npcById[pr.governorId] && /เลือกตั้งโดยตรง/.test(w.npcById[pr.governorId].roleTitle || '')).length;
  check('CA_ELECTED_GOV_ALL elects provincial governors in local elections', electedGovs > 0, `electedGovs=${electedGovs}`);
}

// 8. CA_SEN_ABOLISH unicameral safe guard (+365d zero NaN/crash)
{
  const w = TH26.createWorld(607);
  w.constitution.amendmentRules = { houseMajorityPct: 1, senateFloorPct: 0, oppFloorPct: 0, requireReferendumForCore: false };
  const rng = new TH26.SeededRNG(88);
  CP.proposePattern(w, 'CA_SEN_ABOLISH', rng, w.parliament.pmNpcId, 'PARLIAMENT');
  w.constitution.activeAmendment.ccReviewStatus = 'ALLOWED';
  TH26.stepDays(w, 65);
  const abolished = w.constitution.senateSeats === 0;
  TH26.stepDays(w, 365);
  const noNan = Number.isFinite(w.economy.setIndex) && Number.isFinite(w.parliament.govStability) && w.parliament.totalSeats === 500;
  check('CA_SEN_ABOLISH sets senateSeats=0 & survives +365d with zero NaN', abolished && noNan, `senateSeats=${w.constitution.senateSeats}, totalMPs=${w.parliament.totalSeats}`);
}

// 9. Organic Constitutional Activity across 5 seeds x 15 years
{
  let totalAttempts = 0;
  let totalRefs = 0;
  for (const sd of [611, 612, 613, 614, 615]) {
    const w = TH26.createWorld(sd);
    TH26.stepDays(w, 365 * 15);
    totalAttempts += (w.constitution.amendmentAttempts || []).length + (w.constitution.activeAmendment ? 1 : 0);
    totalRefs += (w.constitution.referendumHistory || []).length;
  }
  check('Organic constitutional amendments & 77-province referendums occur across 5 seeds x 15Y', totalAttempts >= 5 && totalRefs >= 1, `attempts=${totalAttempts}, referendums=${totalRefs}`);
}

// 10. Bit-Exact Save -> Load -> +1,000-Day Determinism & exactJson
{
  const wA = TH26.createWorld(620);
  TH26.stepDays(wA, 180);
  const rng = new TH26.SeededRNG(1);
  rng.state = wA.rngState >>> 0;
  if (!wA.constitution.activeAmendment) {
    CP.proposePattern(wA, 'CA_FISCAL_LOCAL', rng, wA.parliament.pmNpcId, 'PARLIAMENT');
    wA.rngState = rng.state >>> 0;
  }
  const saved = TH26.serializeWorld(wA);
  const wB = TH26.deserializeWorld(saved);
  const sB = TH26.serializeWorld(wB);
  const wC = TH26.deserializeWorld(sB);
  check('100% exactJson identity with v0.6.0 constitutional state', sB === TH26.serializeWorld(wC));
  TH26.stepDays(wA, 1000);
  TH26.stepDays(wB, 1000);
  const match = wA.rngState === wB.rngState && wA.economy.setIndex === wB.economy.setIndex &&
    (wA.constitution.amendmentHistory || []).length === (wB.constitution.amendmentHistory || []).length;
  check('100% Bit-Exact Save -> Load -> +1,000d determinism with active amendment', match, `rng=${wA.rngState}, SET=${wA.economy.setIndex}`);
}

// 11. Built index.html UI verification (Sub-tab, Map Layer & 15 Top-Level Tabs)
{
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  const navBtnCount = (html.match(/class="nav-btn/g) || []).length;
  check('Built index.html preserves exact 15 top-level nav tabs', navBtnCount === 15, `navBtns=${navBtnCount}`);
  check('Built index.html includes 📜 รัฐธรรมนูญ & ประชามติ sub-tab and 🗳️ ผลประชามติ map layer',
    html.includes('รัฐธรรมนูญ &amp; ประชามติ') && html.includes('ผลประชามติ'));
}

console.log(`\nv0.6.0 Constitutional Suite Summary: ${pass} passed, ${fail} failed.\n`);
process.exit(fail > 0 ? 1 : 0);
