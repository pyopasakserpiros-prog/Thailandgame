// tests/ui_smoke.js — Real Headless DOM UI Smoke Test against compiled index.html (via JSDOM)
'use strict';

const fs = require('fs');
const path = require('path');

let JSDOM, VirtualConsole;
try {
  ({ JSDOM, VirtualConsole } = require('jsdom'));
} catch (err) {
  console.error('Missing devDependency "jsdom". Run `npm install` first.');
  process.exit(1);
}

const ROOT = path.resolve(__dirname, '..');
const HTML_PATH = path.join(ROOT, 'index.html');
const PKG_VER = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8')).version;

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

async function run() {
  console.log('=== THAILAND 2026 HEADLESS DOM UI SMOKE TEST (JSDOM) ===');

  if (!fs.existsSync(HTML_PATH)) {
    console.error('index.html not found. Run `npm run build` first.');
    process.exit(1);
  }

  const html = fs.readFileSync(HTML_PATH, 'utf8');
  const runtimeErrors = [];
  const alerts = [];

  const virtualConsole = new VirtualConsole();
  virtualConsole.on('jsdomError', (err) => {
    runtimeErrors.push(`jsdomError: ${err.message}`);
  });
  virtualConsole.on('error', (...args) => {
    runtimeErrors.push(`console.error: ${args.join(' ')}`);
  });

  const dom = new JSDOM(html, {
    url: 'http://localhost:8080/',
    runScripts: 'dangerously',
    pretendToBeVisual: true,
    virtualConsole,
    beforeParse(window) {
      window.alert = (msg) => { alerts.push(String(msg)); };
      window.confirm = () => true;
      if (!window.URL.createObjectURL) {
        window.URL.createObjectURL = () => 'blob:mock-th26';
      }
      if (!window.URL.revokeObjectURL) {
        window.URL.revokeObjectURL = () => {};
      }
      window.addEventListener('error', (ev) => {
        runtimeErrors.push(`window.error: ${ev.message || (ev.error && ev.error.message) || 'unknown'}`);
      });
    },
  });

  const { window } = dom;
  const { document } = window;

  // Allow DOMContentLoaded & initial render to complete
  await new Promise((r) => setTimeout(r, 80));

  const hdrVer = document.getElementById('hdrVer');
  const hdrDate = document.getElementById('hdrDate');
  const mainView = document.getElementById('mainView');

  check('index.html boots with zero runtime errors', runtimeErrors.length === 0, runtimeErrors.join('; '));
  check('Header version & start date rendered', Boolean(hdrVer && hdrVer.textContent.includes('v' + PKG_VER) && hdrDate && hdrDate.textContent.includes('2569')), `${hdrVer?.textContent} / ${hdrDate?.textContent}`);

  // Check initial SVG 77-province map
  const provNodes = document.querySelectorAll('#mainView [data-prov]');
  const uniqueProvs = new Set(Array.from(provNodes).map((el) => el.getAttribute('data-prov')).filter(Boolean));
  check('Initial Map tab renders all 77 provinces', uniqueProvs.size === 77, `unique=${uniqueProvs.size}`);

  // Check all 15 navigation tabs
  const navBtns = Array.from(document.querySelectorAll('.nav-btn[data-tab]'));
  check('Exact 15 navigation tabs present', navBtns.length === 15, `count=${navBtns.length}`);

  let tabBadText = [];
  let tabEmpty = [];
  for (const btn of navBtns) {
    const tab = btn.getAttribute('data-tab');
    btn.click();
    const txt = (mainView.textContent || '').trim();
    if (txt.length < 30) tabEmpty.push(tab);
    if (/undefined|NaN/.test(txt)) tabBadText.push(tab);
  }
  check('All 15 tabs render non-empty content cleanly', tabEmpty.length === 0, tabEmpty.join(','));
  check('Zero "undefined" or "NaN" leaked across all 15 tabs', tabBadText.length === 0, tabBadText.join(','));

  // Test time progression buttons (+30D and +1Y)
  const beforeDate = hdrDate.textContent;
  document.getElementById('btnStep30').click();
  const after30Date = hdrDate.textContent;
  check('+30D button advances game date cleanly', after30Date !== beforeDate, `${beforeDate} -> ${after30Date}`);

  document.getElementById('btnStep365').click();
  const after365Date = hdrDate.textContent;
  check('+1Y button advances game by 1 year cleanly', after365Date.includes('2570'), after365Date);

  // Re-verify all 15 tabs after 395 simulated days
  let postSimBad = [];
  for (const btn of navBtns) {
    const tab = btn.getAttribute('data-tab');
    btn.click();
    const txt = (mainView.textContent || '').trim();
    if (/undefined|NaN/.test(txt)) postSimBad.push(tab);
  }
  check('All 15 tabs stay NaN/undefined-free after +395 simulated days', postSimBad.length === 0, postSimBad.join(','));

  // Test map layers on Map tab
  const mapBtn = document.querySelector('.nav-btn[data-tab="map"]');
  mapBtn.click();
  const layerBtns = Array.from(document.querySelectorAll('#mainView [data-layer]'));
  let layersClicked = 0;
  for (const lb of layerBtns) {
    lb.click();
    layersClicked++;
  }
  check('All map overlay layers toggle cleanly', layersClicked >= 6, `layers=${layersClicked}`);

  // Test NPC inspector click delegation
  const parlBtn = document.querySelector('.nav-btn[data-tab="parliament"]');
  parlBtn.click();
  const npcLink = document.querySelector('#mainView [data-npc]');
  if (npcLink) npcLink.click();
  const activeNav = document.querySelector('.nav-btn.active');
  check('Clicking NPC link navigates to NPC Brain Inspector tab', Boolean(npcLink && activeNav && activeNav.getAttribute('data-tab') === 'npcs'));

  // Test Edit Hub intervention
  const editBtn = document.querySelector('.nav-btn[data-tab="edit"]');
  editBtn.click();
  const edBoom = document.getElementById('edBoom');
  if (edBoom) edBoom.click();
  check('Edit Hub intervention button executes cleanly', Boolean(edBoom));

  // Test New World creation with custom seed
  const inpSeed = document.getElementById('inpSeed');
  const expectedSeed = String(new window.TH26.SeededRNG('20269999').initialSeed);
  inpSeed.value = '20269999';
  document.getElementById('btnNewWorld').click();
  check('New World resets cleanly to 1 ม.ค. 2569 with deterministic custom seed', hdrDate.textContent.includes('1 ม.ค. 2569') && inpSeed.value === expectedSeed, `${hdrDate.textContent} / seed=${inpSeed.value}`);

  // Test Save button triggers download without error
  document.getElementById('btnSave').click();
  check('Save button serializes world without runtime errors', runtimeErrors.length === 0 && alerts.length === 0, runtimeErrors.concat(alerts).join('; '));

  window.close();

  console.log(`=== UI SMOKE SUMMARY: ${passed} passed, ${failed} failed ===`);
  process.exit(failed > 0 ? 1 : 0);
}

run().catch((err) => {
  console.error('UI Smoke Test crashed:', err);
  process.exit(1);
});
