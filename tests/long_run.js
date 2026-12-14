// tests/long_run.js — Multi-Seed 20-Year Soak & Audit Regression Gate (v0.2.0)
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
function check(name, cond, detail) {
  if (cond) {
    passed++;
    console.log(`  [PASS] ${name}${detail ? ' — ' + detail : ''}`);
  } else {
    failed++;
    console.error(`  [FAIL] ${name}${detail ? ' — ' + detail : ''}`);
  }
}

console.log('=== THAILAND 2026 v0.2.0 Long-Run Audit Regression (12 Seeds x 20 Years) ===');


// 0. Grok 2569 Real Data Checks (EC Dec 2, 2568 4-province seats, 17 North provinces, 20 Senate groups, M.151 Lock)
{
  const w = TH26.createWorld(20260101);
  const pte = w.provinceById.PTE.seats, skn = w.provinceById.SKN.seats, nrt = w.provinceById.NRT.seats, lri = w.provinceById.LRI.seats;
  check('2569 EC 4-province seats exact (PTE=8, SKN=4, NRT=9, LRI=4)', pte === 8 && skn === 4 && nrt === 9 && lri === 4, `${pte}/${skn}/${nrt}/${lri}`);
  const northCount = w.provinces.filter((p) => p.region === 'NORTH').length;
  check('Official 17 Northern provinces', northCount === 17, `count=${northCount}`);
  check('20 Occupational Senate Groups (200 seats)', w.parliament.senateGroups && w.parliament.senateGroups.length === 20);
  const opp = w.parties.find((p) => !p.inGovernment);
  TH26.triggerNoConfidence(w, new TH26.SeededRNG(1), opp, w.npcById[opp.leaderId], 'test');
  const blocked = TH26.startElectionCampaign(w, new TH26.SeededRNG(2), 'try dissolve') === false;
  check('Constitutional M.151 Dissolution Lock blocks dissolving during debate', blocked);
}

// 1. Exact Aging Test (+1.0 yr/yr, not +1.2 yr/yr)
{
  const w = TH26.createWorld(20260101);
  const pm = w.npcById[w.parliament.pmNpcId];
  const age0 = pm.age;
  TH26.stepDays(w, 365); // 12 monthly ticks
  const delta = pm.age - age0;
  check('Exact NPC aging (+1.00 yr per 12 monthly ticks)', Math.abs(delta - 1.0) < 0.02, `delta=${delta.toFixed(3)}`);
}

// 2. XSS & Schema Sanitization on Untrusted Save File
{
  const w = TH26.createWorld(20260101);
  const raw = JSON.parse(TH26.serializeWorld(w));
  raw.parties[0].color = 'red" onclick="alert(1)';
  raw.parties[0].name = '<script>alert(1)</script>พรรคทดสอบ';
  raw.npcs[0].name = '<img src=x onerror=alert(1)>';
  const loaded = TH26.deserializeWorld(JSON.stringify(raw));
  check('XSS Sanitization: party.color validated to hex', /^#[0-9a-fA-F]{3,8}$/.test(loaded.parties[0].color), loaded.parties[0].color);
  check('XSS Sanitization: angle brackets stripped from names', !loaded.parties[0].name.includes('<') && !loaded.npcs[0].name.includes('<'));
}

// 3. Zero Real-Party Name Collisions across 50 seeds
{
  let realHit = 0;
  for (let s = 1; s <= 50; s++) {
    const w = TH26.createWorld(9000 + s * 17);
    for (const p of w.parties) {
      if (TH26.REAL_PARTY_BLOCKLIST.has(p.name)) realHit++;
    }
  }
  check('Zero real Thai party name collisions (50 seeds)', realHit === 0, `hits=${realHit}`);
}

// 4. Integrity Lock Enforcement Test
{
  const w = TH26.createWorld(20260101);
  const pm = w.npcById[w.parliament.pmNpcId];
  pm.mind.traits.integrity = 96;
  pm.mind.affect.integrityScar = 0;
  pm.mind.locks.integrity = 96;
  TH26.Mind.injectAffect(pm, { integrityScar: 15 });
  const f = TH26.Mind.deriveFacets(pm);
  check('Edit Hub integrity lock blocks integrityScar', f.effectiveIntegrity === 96 && pm.mind.affect.integrityScar === 0, `eff=${f.effectiveIntegrity}`);
}

// 5. 12 Seeds x 20 Years (87,660 total days) Equilibrium & Living-World Check
{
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
  const SEEDS = 12;
  const DAYS = 7305;
  const setMinEdge = (TH26.LIMITS ? TH26.LIMITS.SET_MIN : 650) + 1;
  const setMaxEdge = (TH26.LIMITS ? TH26.LIMITS.SET_MAX : 5200) - 1;
  let setEdgeDays = 0, totalDays = 0, pmM151 = 0, m151Ousted = 0, nanFound = 0;
  let totalScandals = 0, totalClimate = 0, totalClanMoves = 0, retiredOrDead = 0;
  const debts = [], transps = [], stabs = [];

  const t0 = Date.now();
  for (let s = 1; s <= SEEDS; s++) {
    const w = TH26.createWorld(20260000 + s * 137);
    for (let d = 0; d < DAYS; d++) {
      TH26.stepDay(w);
      totalDays++;
      if (w.economy.setIndex <= setMinEdge || w.economy.setIndex >= setMaxEdge) setEdgeDays++;
    }
    debts.push(w.economy.publicDebtPct);
    transps.push(w.corruption.transparencyIndex);
    stabs.push(w.parliament.govStability);
    for (const n of w.npcs) if (!n.alive || n.retired) retiredOrDead++;
    for (const dh of w.parliament.debateHistory) {
      if (dh.isPM) pmM151++;
      if (dh.ousted) m151Ousted++;
    }
    for (const c of w.chronicle) {
      if (c.category === 'SCANDAL') totalScandals++;
      if (c.category === 'CLIMATE') totalClimate++;
      if (c.title.includes('บ้านใหญ่')) totalClanMoves++;
    }
    if (hasNonFinite(w)) nanFound++;
  }
  const ms = Date.now() - t0;
  const edgePct = (setEdgeDays / totalDays) * 100;
  const avgDebt = debts.reduce((a, b) => a + b, 0) / debts.length;
  const avgTransp = transps.reduce((a, b) => a + b, 0) / transps.length;
  const avgStab = stabs.reduce((a, b) => a + b, 0) / stabs.length;

  check('Zero NaN / Infinity across 12 seeds x 20 years', nanFound === 0, `${ms}ms (${(ms / totalDays).toFixed(3)} ms/day)`);
  check('SET edge-clamp < 1.0% of days', edgePct < 1.0, `${edgePct.toFixed(3)}%`);
  check('Public Debt 20Y stays in 45–95% band', avgDebt >= 45 && avgDebt <= 95, `avg=${avgDebt.toFixed(1)}%`);
  check('Transparency 20Y avoids 95 ceiling', avgTransp < 85, `avg=${avgTransp.toFixed(1)}`);
  check('GovStability 20Y recovers & stays healthy', avgStab >= 45, `avg=${avgStab.toFixed(1)}`);
  check('PM targeted in M.151 & governments actually fall', pmM151 > 0 && m151Ousted > 0, `pmM151=${pmM151}, ousted=${m151Ousted}`);
  check('NPC lifecycle active (retirements/passings > 0)', retiredOrDead > 0, `count=${retiredOrDead}`);
  check('Living Chronicle: Scandals, Climate & Clan Defections active', totalScandals > 20 && totalClimate > 20 && totalClanMoves > 5, `scandals=${totalScandals}, climate=${totalClimate}, clans=${totalClanMoves}`);
}

console.log(`\nLong-Run Summary: ${passed} passed, ${failed} failed.`);
process.exit(failed > 0 ? 1 : 0);
