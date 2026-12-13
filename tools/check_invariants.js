// tools/check_invariants.js — Verifies Hard Locks (0 Math.random, 77 provinces, 400 seats, 20 ministries, JS syntax)
'use strict';

const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = path.resolve(__dirname, '..');
const ENGINE_DIR = path.join(ROOT, 'src', 'engine');

let passed = 0;
let failed = 0;

function check(name, cond, detail) {
  if (cond) {
    passed++;
    console.log(`  [PASS] ${name}`);
  } else {
    failed++;
    console.error(`  [FAIL] ${name}${detail ? ': ' + detail : ''}`);
  }
}

console.log('=== THAILAND 2026 INVARIANT CHECKS ===');

const engineFiles = fs.readdirSync(ENGINE_DIR).filter((f) => f.endsWith('.js')).sort();
const allSrcFiles = engineFiles.map((f) => path.join(ENGINE_DIR, f)).concat([path.join(ROOT, 'src', 'ui.js')]);

// 1. Zero Math.random() across src/* and index.html
let mathRandomHits = 0;
for (const fp of allSrcFiles.concat([path.join(ROOT, 'index.html')])) {
  if (!fs.existsSync(fp)) continue;
  const txt = fs.readFileSync(fp, 'utf8');
  const m = txt.match(/Math\.random\s*\(/g);
  if (m) mathRandomHits += m.length;
}
check('Zero Math.random() across src/* and index.html', mathRandomHits === 0, `found ${mathRandomHits}`);

// 2. Syntax check all source files
let syntaxErrors = 0;
for (const fp of allSrcFiles) {
  try {
    new vm.Script(fs.readFileSync(fp, 'utf8'), { filename: fp });
  } catch (e) {
    syntaxErrors++;
    console.error(`Syntax error in ${fp}:`, e.message);
  }
}
check('All source JS files parse cleanly', syntaxErrors === 0);

// 3. Load engine and verify structural invariants
const sandbox = { console };
vm.createContext(sandbox);
for (const f of engineFiles) {
  vm.runInContext(fs.readFileSync(path.join(ENGINE_DIR, f), 'utf8'), sandbox, { filename: f });
}
const TH26 = sandbox.TH26;

check('Exact 77 real Thai provinces', TH26.PROVINCE_CATALOG.length === 77, `got ${TH26.PROVINCE_CATALOG.length}`);
const seatSum = TH26.PROVINCE_CATALOG.reduce((s, p) => s + p.seats, 0);
check('Exact 400 constituency MP seats across 77 provinces', seatSum === 400, `got ${seatSum}`);
check('Exact 20 official Thai ministries', TH26.MINISTRIES.length === 20, `got ${TH26.MINISTRIES.length}`);
check('index.html exists and is non-empty', fs.existsSync(path.join(ROOT, 'index.html')) && fs.statSync(path.join(ROOT, 'index.html')).size > 30000);

console.log(`=== INVARIANT SUMMARY: ${passed} passed, ${failed} failed ===`);
if (failed > 0) process.exit(1);
