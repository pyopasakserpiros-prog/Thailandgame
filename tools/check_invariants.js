// tools/check_invariants.js — Verifies Hard Locks (0 Math.random, 77 provinces, 400 seats, 20 ministries, JS syntax)
'use strict';

const fs = require('fs');
const path = require('path');
const vm = require('vm');
const crypto = require('crypto');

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

const engineFiles = fs.readdirSync(ENGINE_DIR).filter((f) => f.endsWith('.js'))
  .sort((a, b) => (parseInt(a, 10) || 0) - (parseInt(b, 10) || 0) || a.localeCompare(b));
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
const initW = TH26.createWorld(20260101);
const senSeats = (initW.parliament.senateGroups || []).reduce((s, g) => s + (g.seats || 0), 0);
check('Exact 20 Senate groups totaling 200 seats', (initW.parliament.senateGroups || []).length === 20 && senSeats === 200, `groups=${(initW.parliament.senateGroups || []).length}, seats=${senSeats}`);

const htmlPath = path.join(ROOT, 'index.html');
const htmlExists = fs.existsSync(htmlPath) && fs.statSync(htmlPath).size > 30000;
check('index.html exists and is non-empty', htmlExists);

if (htmlExists) {
  const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
  const htmlTxt = fs.readFileSync(htmlPath, 'utf8');
  const verSync = pkg.version === TH26.VERSION && htmlTxt.includes(`(v${pkg.version})`) && htmlTxt.includes(`id="hdrVer">v${pkg.version}<`);
  check('Version synchronized across package.json, TH26.VERSION & index.html', verSync, `pkg=${pkg.version}, TH26=${TH26.VERSION}`);

  const scriptBlocks = [...htmlTxt.matchAll(/<script>([\s\S]*?)<\/script>/g)];
  let htmlScriptErrs = 0;
  scriptBlocks.forEach((m, idx) => {
    try {
      new vm.Script(m[1], { filename: `index.html#script${idx}` });
    } catch (e) {
      htmlScriptErrs++;
      console.error(`Inline script syntax error in index.html #${idx}:`, e.message);
    }
  });
  check('All inline <script> blocks in built index.html parse cleanly', scriptBlocks.length >= 2 && htmlScriptErrs === 0, `blocks=${scriptBlocks.length}, errs=${htmlScriptErrs}`);

  const cspMatch = htmlTxt.match(/<meta\s+http-equiv="Content-Security-Policy"\s+content="([^"]+)"\s*\/?>/i);
  const cspVal = cspMatch ? cspMatch[1] : '';
  const scriptSrcMatch = cspVal.match(/script-src\s+([^;]+)/i);
  const scriptSrc = scriptSrcMatch ? scriptSrcMatch[1] : '';
  const allHashesPresent = scriptBlocks.length >= 2 && scriptBlocks.every((m) => {
    const h = "'sha256-" + crypto.createHash('sha256').update(m[1], 'utf8').digest('base64') + "'";
    return scriptSrc.includes(h);
  });
  const cspOk = Boolean(cspMatch) && !scriptSrc.includes('unsafe-inline') && !cspVal.includes('frame-ancestors') && allHashesPresent;
  check('Strict offline SHA-256 CSP meta header synced with inline <script> blocks', cspOk, cspMatch ? 'hash-locked' : 'missing');
}

console.log(`=== INVARIANT SUMMARY: ${passed} passed, ${failed} failed ===`);
if (failed > 0) process.exit(1);
