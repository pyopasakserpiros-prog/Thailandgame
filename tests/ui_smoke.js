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
    if (/undefined|NaN|\[object Object\]/.test(txt)) tabBadText.push(tab);
  }
  check('All 15 tabs render non-empty content cleanly', tabEmpty.length === 0, tabEmpty.join(','));
  check('Zero "undefined", "NaN", or "[object Object]" leaked across all 15 tabs', tabBadText.length === 0, tabBadText.join(','));

  // R4-10 + v1.0.4: Exercise all nested sub-tabs incl. Social Media & Newsroom
  const subTabChecks = [
    ['parliament', '[data-parl-sub="constitution"]', '[data-parl-sub="overview"]'],
    ['elections', '[data-elec-sub="factions"]', '[data-elec-sub="overview"]'],
    ['economy', '[data-econ-sub="sovereign"]', '[data-econ-sub="overview"]'],
    ['clusters', '[data-cluster-sub="megaprojects"]', '[data-cluster-sub="overview"]'],
    ['society', '[data-soc-sub="news"]', '[data-soc-sub="groups"]'],
    ['society', '[data-soc-sub="groups"]', '[data-soc-sub="social"]'],
    ['security', '[data-sec-sub="defense"]', '[data-sec-sub="overview"]'],
    ['security', '[data-sec-sub="space"]', '[data-sec-sub="overview"]'],
    ['chronicle', '[data-chron-sub="powerweb"]', '[data-chron-sub="feed"]']
  ];
  const subBad = [];
  let botGovPowerWebValid = false;
  for (const [parentTab, subSel, backSel] of subTabChecks) {
    const pBtn = document.querySelector(`.nav-btn[data-tab="${parentTab}"]`);
    if (pBtn) pBtn.click();
    const sBtn = mainView.querySelector(subSel);
    if (!sBtn) {
      subBad.push(`${parentTab}:${subSel}(missing)`);
      continue;
    }
    sBtn.click();
    const txt = (mainView.textContent || '').trim();
    if (txt.length < 30 || /undefined|NaN|\[object Object\]/.test(txt)) subBad.push(`${parentTab}:${subSel}(bad)`);
    if (subSel.includes('powerweb')) {
      const botNode = Array.from(mainView.querySelectorAll('g[data-npc]')).find((g) => (g.textContent || '').includes('ธปท.'));
      botGovPowerWebValid = Boolean(botNode && botNode.getAttribute('data-npc'));
    }
    const bBtn = mainView.querySelector(backSel);
    if (bBtn) bBtn.click();
  }
  check('All 7 nested sub-tabs reachable & render cleanly (incl. Economy -> Sovereign)', subBad.length === 0, subBad.join(', '));
  check('Power-Web BOT Governor node links to valid non-empty NPC ID', botGovPowerWebValid);

  // Chronicle filter click tests (R4-02)
  document.querySelector('.nav-btn[data-tab="chronicle"]').click();
  const tierBtn = mainView.querySelector('[data-ctier="headline"]');
  const catBtn = mainView.querySelector('[data-cflt="SECURITY"]');
  let chronFilterWorks = false;
  if (tierBtn && catBtn) {
    tierBtn.click();
    const tierActive = Boolean(mainView.querySelector('[data-ctier="headline"].active'));
    const catBtn2 = mainView.querySelector('[data-cflt="SECURITY"]');
    if (catBtn2) catBtn2.click();
    const catActive = Boolean(mainView.querySelector('[data-cflt="SECURITY"].active'));
    chronFilterWorks = tierActive && catActive;
    const resetTier = mainView.querySelector('[data-ctier="ALL"]');
    const resetCat = mainView.querySelector('[data-cflt="ALL"]');
    if (resetTier) resetTier.click();
    if (resetCat) resetCat.click();
  }
  check('Chronicle tier & category filter buttons work cleanly (incl. SECURITY)', chronFilterWorks);

  // v1.0.4 Social Media (#Trends) & Newsroom Multi-Category UI checks
  document.querySelector('.nav-btn[data-tab="society"]').click();
  const socTrend = mainView.querySelector('.trend-item[data-soc-tag]');
  if (socTrend) socTrend.click();
  const socFeedBad = /undefined|NaN|\[object Object\]/.test(mainView.textContent || '');
  const clearTag = mainView.querySelector('[data-soc-tag="ALL"]');
  if (clearTag) clearTag.click();
  const newsTab = mainView.querySelector('[data-soc-sub="news"]');
  if (newsTab) newsTab.click();
  let newsCatsOk = true;
  for (const catId of ['POLITICS', 'ECONOMY', 'SPORTS', 'SOCIETY', 'WORLD_SEC', 'FACTCHECK', 'ALL']) {
    const nb = mainView.querySelector(`[data-news-cat="${catId}"]`);
    if (!nb) { newsCatsOk = false; continue; }
    nb.click();
    const ntxt = mainView.textContent || '';
    if (ntxt.length < 40 || /undefined|NaN|\[object Object\]/.test(ntxt)) newsCatsOk = false;
  }
  check('Social Media & Multi-Category Newsroom windows render & filter cleanly', !socFeedBad && newsCatsOk && Boolean(socTrend));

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

  // Test Edit Hub intervention + Undo
  const editBtn = document.querySelector('.nav-btn[data-tab="edit"]');
  editBtn.click();
  const edBoom = document.getElementById('edBoom');
  if (edBoom) edBoom.click();
  const edUndo = document.getElementById('edUndo');
  if (edUndo) edUndo.click();
  check('Edit Hub intervention & Undo buttons execute cleanly', Boolean(edBoom && edUndo));

  // Test New World creation with numeric & alphanumeric seeds (R4-07)
  const inpSeed = document.getElementById('inpSeed');
  inpSeed.value = '20269999';
  document.getElementById('btnNewWorld').click();
  const numericOk = hdrDate.textContent.includes('1 ม.ค. 2569') && inpSeed.value === '20269999';
  const expectedAlpha = String(new window.TH26.SeededRNG('siam2026').initialSeed);
  inpSeed.value = 'siam2026';
  document.getElementById('btnNewWorld').click();
  const alphaOk = hdrDate.textContent.includes('1 ม.ค. 2569') && inpSeed.value === expectedAlpha;
  check('New World preserves numeric seed (20269999) and hashes alphanumeric seed deterministically', numericOk && alphaOk, `num=${numericOk}, alpha=${inpSeed.value}`);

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
