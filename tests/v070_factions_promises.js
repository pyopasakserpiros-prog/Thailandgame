#!/usr/bin/env node
// ============================================================================
// tests/v070_factions_promises.js — Milestone 4 (v0.7.0) Verification Suite:
// Intra-Party Factions (มุ้งการเมือง), Zero-Zombie Leader Rotation,
// Mass Defection 500-MP Conservation, Coalition MOU Backlash,
// 1.6x Broken Promise / 0.30 External Block, One-Time Manifesto Filter,
// Grade-A Provincial Pork Budget & Bit-Exact Save/Load (+1,000d)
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

console.log('\n=== THAILAND 2026 v0.7.0 FACTIONS, MOU & PROMISES SUITE ===');

const FP = TH26.FactionsPromises;
check('Version synced to >= 0.7.0', pkg.version === TH26.VERSION && (/^(0\.([7-9]|\d{2,})\.|[1-9]\d*\.)/.test(TH26.VERSION)), `${TH26.VERSION} / ${pkg.version}`);
check('FactionsPromises constants locked (1.6x betrayal, 0.30 external block)',
  FP && FP.BROKEN_PROMISE_PENALTY_MULT === 1.6 && FP.BLOCKED_EXTERNALLY_PENALTY_MULT === 0.30);

// 1. Initial Factions, MOU, Active Pledges & Pork Budget
{
  const w = TH26.createWorld(701);
  const bigParties = w.parties.filter((p) => p.active && p.totalSeats >= 35);
  const allHaveFactions = bigParties.length > 0 && bigParties.every((p) => Array.isArray(p.factions) && p.factions.length >= 2);
  check('All active parties >= 35 seats initialized with 2-4 factions', allHaveFactions, `bigParties=${bigParties.length}`);

  let zombies = 0;
  for (const p of bigParties) {
    for (const f of p.factions) {
      const l = w.npcById[f.leaderId];
      if (!l || !l.alive || l.retired || l.disqualified || l.partyId !== p.id) zombies++;
    }
  }
  check('Zero zombie faction leaders on initial world', zombies === 0, `zombies=${zombies}`);
  check('Coalition MOU & activePledges initialized on day 0',
    !!w.parliament.coalitionMou && Array.isArray(w.parliament.activePledges) && w.parliament.activePledges.length >= 2,
    `pledges=${(w.parliament.activePledges || []).length}, gap=${w.parliament.coalitionMou && w.parliament.coalitionMou.ideologyGap}`);

  const porkOk = w.provinces.every((pr) => Number.isFinite(pr.porkBudgetB) && pr.porkBudgetB > 0);
  check('Grade-A provincial porkBudgetB initialized across all 77 provinces', porkOk);
}

// 2. Zero-Zombie Leader Auto-Rotation
{
  const w = TH26.createWorld(702);
  const bigP = w.parties.find((p) => p.active && Array.isArray(p.factions) && p.factions.length >= 2);
  const fac = bigP.factions[0];
  const oldId = fac.leaderId;
  w.npcById[oldId].disqualified = true;
  FP.ensurePartyFactions(w, new TH26.SeededRNG(11));
  const newLdr = w.npcById[fac.leaderId];
  check('Disqualified faction leader automatically rotates to live same-party MP',
    fac.leaderId !== oldId && newLdr && newLdr.alive && !newLdr.disqualified && newLdr.partyId === bigP.id,
    `${oldId} -> ${fac.leaderId}`);
}

// 3. Mass Defection (ยกมุ้งย้ายพรรค) Conserves Exact 400 + 100 = 500 MPs
{
  const w = TH26.createWorld(703);
  const bigP = w.parties.find((p) => p.active && Array.isArray(p.factions) && p.factions.length >= 2);
  const fac = bigP.factions[0];
  const res = FP.evaluateFactionRevolt(w, bigP, fac, new TH26.SeededRNG(22), true);
  const activeP = w.parties.filter((p) => p.active);
  const cSum = activeP.reduce((s, p) => s + (p.constituencySeats || 0), 0);
  const plSum = activeP.reduce((s, p) => s + (p.partyListSeats || 0), 0);
  const tSum = activeP.reduce((s, p) => s + (p.totalSeats || 0), 0);
  check('Mass Defection (ยกมุ้งย้ายพรรค) moves MPs & conserves exact 400+100=500 MPs',
    res && res.action === 'MASS_DEFECT' && res.movedSeats >= 3 && cSum === 400 && plSum === 100 && tSum === 500,
    `moved=${res && res.movedSeats}, seats=${cSum}+${plSum}=${tSum}`);
}

// 4. Promise Fulfillment (KEPT), External Block (0.30) & 1.6x Broken Penalty
{
  const w = TH26.createWorld(704);
  const rng = new TH26.SeededRNG(33);
  const pl0 = w.parliament.activePledges[0];
  const targetBillId = pl0.targetBillIds[0];
  FP.onBillResolved(w, { id: targetBillId, title: 'ร่างกฎหมายทดสอบ' }, true, false, rng);
  check('Passing matching bill marks active pledge KEPT', pl0.status === 'KEPT', `status=${pl0.status}`);

  const pl1 = w.parliament.activePledges[1];
  const grp1 = w.society.groups.find((g) => g.id === pl1.groupId);
  const beforeExt = grp1.approval;
  FP.onBillResolved(w, { id: pl1.targetBillIds[0], title: 'ร่างถูก ส.ว. สกัด' }, false, true, rng);
  const dropExt = TH26.round1(beforeExt - grp1.approval);
  const expectedExt = TH26.round1(pl1.basePenalty * 0.30);
  check('Senate block marks pledge BLOCKED_EXTERNALLY with 0.30 penalty',
    pl1.status === 'BLOCKED_EXTERNALLY' && Math.abs(dropExt - expectedExt) <= 0.2,
    `drop=${dropExt}, expected=${expectedExt}`);

  // Test 1.6x Broken Promise penalty on expiry
  const pl2 = w.parliament.activePledges.find((p) => p.status === 'PENDING');
  if (pl2) {
    const grp2 = w.society.groups.find((g) => g.id === pl2.groupId);
    const beforeBrk = grp2.approval;
    w.tick = pl2.deadlineTick + 1;
    FP.stepMonthly(w, rng);
    const dropBrk = TH26.round1(beforeBrk - grp2.approval);
    const expectedBrk = TH26.round1(pl2.basePenalty * 1.6);
    check('Expired pledge marks BROKEN with 1.6x betrayal penalty',
      pl2.status === 'BROKEN' && Math.abs(dropBrk - expectedBrk) <= 0.2,
      `drop=${dropBrk}, expected=${expectedBrk}`);
  } else {
    check('Expired pledge marks BROKEN with 1.6x betrayal penalty', false, 'no pending pledge');
  }
}

// 5. One-Time Enacted Bills Filtered From Campaign Manifestos
{
  const w = TH26.createWorld(705);
  w.parliament.enactedOneTimeBills = ['ENERGY_LIBERAL', 'ANTI_CORRUPT_OPEN'];
  const rng = new TH26.SeededRNG(44);
  TH26.startElectionCampaign(w, rng, 'ทดสอบกรองนโยบาย oneTime', true);
  const anyStale = w.parties.some((p) => p.active && (p.manifesto || []).some((m) => m.id === 'CLEAN_ENERGY_CUT' || m.id === 'ANTI_MONOPOLY'));
  check('Enacted oneTime bills are filtered out of new campaign manifestos', !anyStale);
}

// 6. 10-Year Organic Stability & Zero Zombie Faction Leaders
{
  const w = TH26.createWorld(706);
  TH26.stepDays(w, 365 * 10);
  let zombies = 0;
  for (const p of w.parties) {
    if (!p.active || !Array.isArray(p.factions)) continue;
    for (const f of p.factions) {
      const l = w.npcById[f.leaderId];
      if (!l || !l.alive || l.retired || l.disqualified || l.partyId !== p.id) zombies++;
    }
  }
  const histLen = (w.parliament.pledgeHistory || []).length;
  check('10Y organic simulation has zero zombie faction leaders & active pledge history',
    zombies === 0 && histLen >= 3 && w.parliament.totalSeats === 500,
    `zombies=${zombies}, pledgeHistory=${histLen}, MPs=${w.parliament.totalSeats}`);
}

// 7. 100% exactJson & Bit-Exact Save -> Load -> +1,000d Determinism
{
  const wA = TH26.createWorld(707);
  TH26.stepDays(wA, 240);
  const sA = TH26.serializeWorld(wA);
  const wB = TH26.deserializeWorld(sA);
  const sB = TH26.serializeWorld(wB);
  const wC = TH26.deserializeWorld(sB);
  check('100% exactJson identity with v0.7.0 factions & pledges', sB === TH26.serializeWorld(wC));
  TH26.stepDays(wA, 1000);
  TH26.stepDays(wB, 1000);
  const ok = wA.rngState === wB.rngState && wA.economy.setIndex === wB.economy.setIndex &&
    (wA.parliament.pledgeHistory || []).length === (wB.parliament.pledgeHistory || []).length;
  check('100% Bit-Exact Save -> Load -> +1,000d determinism on v0.7.0', ok, `rng=${wA.rngState}, SET=${wA.economy.setIndex}`);
}

// 8. Built index.html UI Verification
{
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  const navBtnCount = (html.match(/class="nav-btn/g) || []).length;
  check('Built index.html preserves exact 15 top-level nav tabs', navBtnCount === 15, `navBtns=${navBtnCount}`);
  check('Built index.html includes 🧩 มุ้งในพรรค & สัญญา sub-tab & FACTION_REVOLT Thai label',
    html.includes('มุ้งในพรรค &amp; สัญญา') && html.includes('มุ้งการเมืองกดดัน/ย้ายพรรค'));
}

console.log(`\nv0.7.0 Factions & Promises Summary: ${pass} passed, ${fail} failed.\n`);
process.exit(fail > 0 ? 1 : 0);
