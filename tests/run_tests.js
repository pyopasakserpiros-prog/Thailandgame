// tests/run_tests.js — Automated QA Suite: Determinism, Uniqueness, Systems, Save/Load & 10-Year Soak
'use strict';

const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = path.resolve(__dirname, '..');
const ENGINE_DIR = path.join(ROOT, 'src', 'engine');
const engineFiles = fs.readdirSync(ENGINE_DIR).filter((f) => f.endsWith('.js')).sort();

const sandbox = { console };
vm.createContext(sandbox);
for (const f of engineFiles) {
  vm.runInContext(fs.readFileSync(path.join(ENGINE_DIR, f), 'utf8'), sandbox, { filename: f });
}
const TH26 = sandbox.TH26;

let passed = 0;
let failed = 0;

function assert(name, cond, detail) {
  if (cond) {
    passed++;
    console.log(`  [PASS] ${name}`);
  } else {
    failed++;
    console.error(`  [FAIL] ${name}${detail ? ': ' + detail : ''}`);
  }
}

console.log('=== THAILAND 2026 AUTOMATED QA SUITE ===');

// 1. World creation & structural accuracy
const w1 = TH26.createWorld(20260101);
assert('Starts on 2026-01-01', TH26.tickToDateObj(w1.tick).iso === '2026-01-01');
assert('77 provinces initialized', w1.provinces.length === 77);
assert('400 constituency seats initialized', w1.constituencies.length === 400);
assert('Total Parliament seats = 500', w1.parliament.totalSeats === 500, `got ${w1.parliament.totalSeats}`);
assert('Senate seats = 200', w1.parliament.senateSeats === 200);
assert('20 Ministries Cabinet allocated', w1.parliament.cabinet.length === 20);
assert('22 SET Corporations created', w1.economy.corporations.length === 22);
assert('8 Citizen Groups created', w1.society.groups.length === 8);
assert('6 Global Blocs created', w1.external.blocs.length === 6);
assert('7 Oversight Agencies (incl. SEC & AMLO) created', w1.corruption.watchdogs.length === 7);

// 2. Procedural Uniqueness across different Seeds
const wDiff = TH26.createWorld(20269999);
assert('Different seeds generate unique party names', w1.parties[0].name !== wDiff.parties[0].name || w1.parties[1].name !== wDiff.parties[1].name);
assert('Different seeds generate unique PM names', w1.npcById[w1.parliament.pmNpcId].name !== wDiff.npcById[wDiff.parliament.pmNpcId].name);

// 3. 100% Determinism over 365 days
const detA = TH26.createWorld(7772026);
const detB = TH26.createWorld(7772026);
TH26.stepDays(detA, 365);
TH26.stepDays(detB, 365);
assert('365-Day Determinism: identical SET Index', detA.economy.setIndex === detB.economy.setIndex);
assert('365-Day Determinism: identical Gov Seats', detA.parliament.govSeats === detB.parliament.govSeats);
assert('365-Day Determinism: identical Chronicle count & top event', detA.chronicle.length === detB.chronicle.length && detA.chronicle[0].title === detB.chronicle[0].title);

// 4. Save/Load Roundtrip
const savedJson = TH26.serializeWorld(detA);
const loaded = TH26.deserializeWorld(savedJson);
assert('Save/Load preserves tick, seed, and SET Index', loaded.tick === detA.tick && loaded.seed === detA.seed && loaded.economy.setIndex === detA.economy.setIndex);
assert('Save/Load rebuilds npcById & provinceById maps', !!loaded.npcById[loaded.parliament.pmNpcId] && !!loaded.provinceById.BKK);

// 5. 10-Year Full Headless Soak (3,650 days) + Performance Benchmark + Organic Emergence Checks
const t0 = Date.now();
const soak = TH26.createWorld(20265555);
TH26.stepDays(soak, 3650);
const elapsedMs = Date.now() - t0;
const msPerDay = (elapsedMs / 3650).toFixed(3);

assert(`10-Year Soak (3,650 days) completed in ${elapsedMs} ms (${msPerDay} ms/day)`, soak.tick === 3650 && elapsedMs < 15000);
assert('Zero NaN in macro economy after 10 years',
  Number.isFinite(soak.economy.setIndex) &&
  Number.isFinite(soak.economy.gdpTrillionThb) &&
  Number.isFinite(soak.economy.inflationPct) &&
  Number.isFinite(soak.economy.smeHealth) &&
  Number.isFinite(soak.society.overallApproval)
);
assert('Exact 500 Parliament seats conserved after 10 years', soak.parliament.totalSeats === 500, `got ${soak.parliament.totalSeats}`);
assert('At least 2 national elections occurred organically in 10 years', soak.election.history.length >= 2, `got ${soak.election.history.length}`);
assert('Bills passed/debated organically in 10 years', soak.parliament.recentBills.length > 0);
assert('External world events fired organically in 10 years', soak.external.recentEvents.length > 0);
assert('Chronicle capped safely (<= 360)', soak.chronicle.length <= 360 && soak.chronicle.length > 20);
assert('Zero digits in NPC names', soak.npcs.every((n) => !/\d/.test(n.name)));

console.log(`=== QA SUMMARY: ${passed} passed, ${failed} failed (10Y Soak: ${msPerDay} ms/day) ===`);
if (failed > 0) process.exit(1);
