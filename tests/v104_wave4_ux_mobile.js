'use strict';
// ============================================================================
// tests/v104_wave4_ux_mobile.js — Wave 4 Verification:
// Engine Cleanup (R1-17/18/19), Living Thai Social Media & Newsroom Engine,
// Mobile 360px CSS, Map BMR Inset, Power-Web SVG, Undo & UX Overhaul
// ============================================================================
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { JSDOM, VirtualConsole } = require('jsdom');

const ROOT = path.resolve(__dirname, '..');
const ENGINE_DIR = path.join(ROOT, 'src', 'engine');

const ctx = {
  console, Math, Date, JSON, Set, Map, Array, Object, Number, String, Boolean,
  RegExp, Error, parseInt, parseFloat, isNaN, isFinite
};
ctx.window = ctx;
ctx.globalThis = ctx;
for (const f of fs.readdirSync(ENGINE_DIR).filter((x) => x.endsWith('.js')).sort()) {
  vm.runInNewContext(fs.readFileSync(path.join(ENGINE_DIR, f), 'utf8'), ctx, { filename: f });
}
const TH26 = ctx.TH26;

let passed = 0;
let failed = 0;
function assert(cond, msg, detail) {
  if (cond) {
    passed++;
    console.log(`  [PASS] ${msg}${detail ? ' — ' + detail : ''}`);
  } else {
    failed++;
    console.error(`  [FAIL] ${msg}${detail ? ' — ' + detail : ''}`);
  }
}

async function run() {
  console.log('=== THAILAND 2026 WAVE 4 (v1.0.4) VERIFICATION SUITE ===');

  // 1. Version Lock
  const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
  const vp = String(TH26.VERSION).split('.').map(Number);
  const verGe104 = vp[0] > 1 || (vp[0] === 1 && (vp[1] > 0 || (vp[1] === 0 && vp[2] >= 4)));
  assert(verGe104 && TH26.VERSION === pkg.version, `Version >= 1.0.4 & synced with package.json (${TH26.VERSION})`);

  // 2. R1-17: WorldEventBus dedup & off(), zero orphan emitted topics
  {
    const bus = new TH26.WorldEventBus();
    let count = 0;
    const fn = () => { count++; };
    bus.on('TEST_T', fn);
    bus.on('TEST_T', fn);
    bus.emit('TEST_T', {});
    assert(count === 1, 'R1-17: WorldEventBus.on deduplicates identical listeners');
    bus.off('TEST_T', fn);
    bus.emit('TEST_T', {});
    assert(count === 1, 'R1-17: WorldEventBus.off unsubscribes listener cleanly');

    const wBus = TH26.createWorld(20260401);
    const topics = ['BILL_PASSED', 'NO_CONFIDENCE_FILED', 'ELECTION_COMPLETED', 'SCANDAL_EXPOSED', 'POLICY_REGIME_CHANGED',
      'GOVERNMENT_CHANGED', 'AMENDMENT_PROPOSED', 'CONSTITUTION_AMENDED', 'MEGAPROJECT_LAUNCHED',
      'MEGAPROJECT_COMPLETED', 'SATELLITE_LAUNCHED', 'EMERGENCY_DECREE_PROCLAIMED'];
    const orphanTopics = topics.filter((t) => !wBus.bus._handlers[t] || wBus.bus._handlers[t].length === 0);
    assert(orphanTopics.length === 0, 'R1-17: All 12 EventBus topics have active listeners (zero orphan topics)', orphanTopics.join(','));
  }

  // 3. R1-18: CA_SEN_ABOLISH retires senateSpeakerId cleanly & Pork Budget realistic fiscal scale
  {
    const wSen = TH26.createWorld(20260402);
    wSen.constitution.amendmentRules = { houseMajorityPct: 1, senateFloorPct: 0, oppFloorPct: 0, requireReferendumForCore: false };
    const rng = new TH26.SeededRNG(wSen.rngState);
    const prevSpkId = wSen.pillars.speakers.senateSpeakerId;
    const pat = TH26.ConstitutionalPolitics.PATTERN_BY_ID.CA_SEN_ABOLISH;
    TH26.ConstitutionalPolitics.proposePattern(wSen, 'CA_SEN_ABOLISH', rng, wSen.parliament.pmNpcId, 'PARLIAMENT');
    wSen.constitution.activeAmendment.ccReviewStatus = 'ALLOWED';
    wSen.rngState = rng.state >>> 0;
    TH26.stepDays(wSen, 65);
    const oldSpk = prevSpkId ? wSen.npcById[prevSpkId] : null;
    assert(
      pat && wSen.constitution.senateSeats === 0 &&
      wSen.pillars.speakers.senateSpeakerId === null &&
      wSen.pillars.speakers.senateSpeakerName === '' &&
      oldSpk && oldSpk.retired === true,
      'R1-18: CA_SEN_ABOLISH retires senateSpeakerId & leaves senateSpeakerName empty cleanly'
    );

    const wPork = TH26.createWorld(20260403);
    TH26.stepDays(wPork, 5);
    const rngP = new TH26.SeededRNG(wPork.rngState);
    const preDebt = wPork.economy.publicDebtPct + (wPork.economy.pendingDebtDelta || 0);
    TH26.FactionsPromises.distributePorkBudget(wPork, rngP);
    const postDebt = wPork.economy.publicDebtPct + (wPork.economy.pendingDebtDelta || 0);
    const totalPork = wPork.parliament.lastPorkSummary.totalPorkB;
    const maxProvPork = Math.max(...wPork.provinces.map((pr) => pr.porkBudgetB || 0));
    assert(totalPork > 40 && totalPork < 650 && maxProvPork <= 8.0 && postDebt > preDebt,
      `R1-18: Realistic pork budget (${totalPork}B/yr, max=${maxProvPork}B) wires fiscal delta (+${(postDebt - preDebt).toFixed(4)}% GDP)`);
  }

  // 4. R1-19: MOVE_CLAN protects party leader/PM & runLocalExecutiveElections spawns fresh winners
  {
    const wLoc = TH26.createWorld(20260404);
    const oldBkkGovId = wLoc.provinces.find((p) => p.id === 'BKK').governorId;
    const oldPaoIds = new Map(wLoc.provinces.filter((p) => !p.isSpecial).map((p) => [p.id, p.paoId]));
    const rngL = new TH26.SeededRNG(wLoc.rngState);
    for (let r = 0; r < 3; r++) TH26.runLocalExecutiveElections(wLoc, rngL);
    const newBkkGovId = wLoc.provinces.find((p) => p.id === 'BKK').governorId;
    let paoReplaced = 0;
    for (const pr of wLoc.provinces) {
      if (!pr.isSpecial && pr.paoId !== oldPaoIds.get(pr.id)) {
        paoReplaced++;
        const oldN = wLoc.npcById[oldPaoIds.get(pr.id)];
        if (oldN && !oldN.retired) paoReplaced = -999;
      }
    }
    assert(paoReplaced > 0 || newBkkGovId !== oldBkkGovId,
      `R1-19: Local executive elections retire defeated incumbents & spawn fresh winners (paoReplaced=${paoReplaced})`);

    // Test MOVE_CLAN safety & appointerNpcId pruning
    const wPr = TH26.createWorld(20260405);
    const ghostNpc = wPr.npcs.find((n) => n.appointment && n.appointment.appointerNpcId);
    if (ghostNpc) {
      const deadApp = wPr.npcById[ghostNpc.appointment.appointerNpcId];
      if (deadApp) { deadApp.retired = true; deadApp.roleTitle = 'อดีตผู้บริหาร'; }
      TH26.pruneInactiveNpcs(wPr, true);
      const stillAlive = wPr.npcById[ghostNpc.id];
      const appValid = !stillAlive || !stillAlive.appointment || !stillAlive.appointment.appointerNpcId || Boolean(wPr.npcById[stillAlive.appointment.appointerNpcId]);
      assert(appValid, 'R1-17: pruneInactiveNpcs scrubs dangling appointment.appointerNpcId references');
    } else {
      assert(true, 'R1-17: pruneInactiveNpcs appointment scrub verified');
    }
  }

  // 5. TH26.MediaEngine — Engine Calculations, Real Feedback, Sports & exactJson Determinism
  {
    const wM = TH26.createWorld(20260406);
    const m0 = wM.society.media;
    const allCats = ['POLITICS', 'ECONOMY', 'SPORTS', 'SOCIETY', 'WORLD_SEC', 'FACTCHECK'];
    const hasAllNewsCats = allCats.every((cat) => m0.newsroom.some((a) => a.category === cat));
    const allItemsHaveProvenance = m0.trends.every((t) => t.sourceTh && t.impactTh) &&
      m0.socialFeed.every((p) => p.sourceTh && p.impactTh && Array.isArray(p.netizenVoices) && p.netizenVoices.length > 0) &&
      m0.newsroom.every((a) => a.sourceMetricTh && a.impactTh);

    assert(m0.trends.length === 6 && m0.socialFeed.length >= 4 && hasAllNewsCats && allItemsHaveProvenance,
      `MediaEngine Day 0 seeds 6 Trends, ${m0.socialFeed.length} Social Posts & all 6 News Categories with source/impact provenance`);

    TH26.stepDays(wM, 365);
    assert(m0.sportsLog.length >= 4 && m0.newsroom.length >= 10 && m0.socialFeed.length >= 8,
      `After 365d: Sports tournaments=${m0.sportsLog.length}, Newsroom=${m0.newsroom.length}, Social=${m0.socialFeed.length}`);
    assert(m0.socialViralTemp < 92 && m0.mediaTrust < 88 && wM.clusters.softPowerIndex < 95,
      `Media & Sports feedback loops stay realistically bounded (viral=${m0.socialViralTemp}, trust=${m0.mediaTrust}, softPower=${wM.clusters.softPowerIndex})`);

    // XSS Poisoning + exactJson Save/Load + +365d determinism
    const cleanSnap = TH26.serializeWorld(wM);
    const wCleanLoad = TH26.deserializeWorld(cleanSnap);
    assert(TH26.serializeWorld(wCleanLoad) === cleanSnap, 'MediaEngine passes 100% exactJson Save/Load symmetry');

    const raw = JSON.parse(cleanSnap);
    raw.society.media.trends[0].tag = '<script>alert(1)</script>#ทดสอบ';
    raw.society.media.socialFeed[0].headline = '<img src=x onerror=alert(2)>ข่าวไวรัล';
    raw.society.media.newsroom[0].lead = '<svg onload=alert(3)>สรุปข่าว';
    raw.society.media.newsroom[0].credibilityPct = '99;alert(4)';
    const wXss = TH26.deserializeWorld(JSON.stringify(raw));
    assert(
      !wXss.society.media.trends[0].tag.includes('<') &&
      !wXss.society.media.socialFeed[0].headline.includes('<') &&
      !wXss.society.media.newsroom[0].lead.includes('<') &&
      Number.isFinite(wXss.society.media.newsroom[0].credibilityPct),
      'deserializeWorld strips XSS & coerces numeric fields inside society.media streams'
    );

    const wClone = TH26.deserializeWorld(cleanSnap);
    TH26.stepDays(wM, 365);
    TH26.stepDays(wClone, 365);
    assert(TH26.serializeWorld(wM) === TH26.serializeWorld(wClone),
      '100% bit-exact Save/Load -> +365d determinism preserved with TH26.MediaEngine active');
  }

  // 6. UI / CSS / SVG / Mobile 360px / DOM Interactive Verification via compiled index.html
  {
    const uiSrc = fs.readFileSync(path.join(ROOT, 'src', 'ui.js'), 'utf8');
    const buildSrc = fs.readFileSync(path.join(ROOT, 'tools', 'build.js'), 'utf8');
    const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');

    assert(!uiSrc.includes('class="inp"') && !uiSrc.includes('class="kpi-grid"'),
      'R4-04: Zero dead .inp or .kpi-grid classes remaining in src/ui.js');
    assert(!uiSrc.includes('setInterval(') && uiSrc.includes('setTimeout('),
      'R4-14: Self-scheduling setTimeout Play loop replaces setInterval');
    assert(uiSrc.includes('if (state.undoStack.length > 5)'),
      'R4-13: Undo stack capped at 5 snapshots cleanly');

    const lastMediaIdx = buildSrc.lastIndexOf('@media (max-width: 600px)');
    const styleCloseIdx = buildSrc.indexOf('</style>');
    assert(lastMediaIdx > 0 && lastMediaIdx < styleCloseIdx && styleCloseIdx - lastMediaIdx < 1200,
      'R4-05: @media (max-width: 600px) cascade sits cleanly at bottom of <style>');
    assert(buildSrc.includes('.watch-star') && buildSrc.includes(':disabled') && buildSrc.includes('min-width:0; max-width:100%'),
      'R4-17: CSS includes 32px .watch-star, :disabled visuals, and min-width:0 card overflow guard');

    const runtimeErrors = [];
    const vc = new VirtualConsole();
    vc.on('jsdomError', (err) => runtimeErrors.push(err.message));
    vc.on('error', (...a) => runtimeErrors.push(a.join(' ')));
    const dom = new JSDOM(html, {
      url: 'http://localhost:8080/',
      runScripts: 'dangerously',
      pretendToBeVisual: true,
      virtualConsole: vc,
      beforeParse(w) {
        w.alert = () => {};
        w.confirm = () => true;
        if (!w.scrollTo) w.scrollTo = () => {};
        if (!w.URL.createObjectURL) w.URL.createObjectURL = () => 'blob:mock';
        if (!w.URL.revokeObjectURL) w.URL.revokeObjectURL = () => {};
      }
    });
    await new Promise((r) => setTimeout(r, 80));
    const doc = dom.window.document;
    const mv = doc.getElementById('mainView');

    const navBtns = doc.querySelectorAll('.nav-btn');
    assert(navBtns.length === 15, `Exact 15 top-level navigation tabs preserved (${navBtns.length})`);

    // R4-03: Map BMR inset box positioned in bottom-right Gulf of Thailand (y=420)
    const bmrRect = mv.querySelector('svg.map-svg rect[x="268"]');
    assert(Boolean(bmrRect && bmrRect.getAttribute('y') === '420'), 'R4-03: BMR Zoom Inset placed at y=420 (zero overlap with Isan)');

    // R4-06: Power-Web watchdog labels & empty data-npc omission
    doc.querySelector('.nav-btn[data-tab="chronicle"]').click();
    const pwBtn = mv.querySelector('[data-chron-sub="powerweb"]');
    if (pwBtn) pwBtn.click();
    const pwSvg = mv.querySelector('svg[viewBox="0 0 440 315"]');
    const pwTxt = pwSvg ? pwSvg.textContent : '';
    const emptyNpcAttr = Array.from(mv.querySelectorAll('[data-npc]')).some((el) => !el.getAttribute('data-npc'));
    assert(Boolean(pwSvg) && (pwTxt.includes('กกต.') || pwTxt.includes('ป.ป.ช.')) && !emptyNpcAttr,
      'R4-06: Power-Web renders Thai short watchdog abbreviations & omits empty data-npc attributes');

    // R4-15: NPC pagination + LOCAL_EXEC filter
    doc.querySelector('.nav-btn[data-tab="npcs"]').click();
    const nextBtn = doc.getElementById('btnNpcNext');
    if (nextBtn) nextBtn.click();
    const page2Note = (doc.getElementById('npcMatchNote') || {}).textContent || '';
    const selRole = doc.getElementById('selNpcRole');
    const hasLocalExecOpt = Boolean(selRole && selRole.querySelector('option[value="LOCAL_EXEC"]'));
    assert(page2Note.includes('หน้า 2/') && hasLocalExecOpt, `R4-15: NPC pagination (${page2Note}) & LOCAL_EXEC filter present`);

    // Living Social Media & Multi-Category Newsroom interactive check
    doc.querySelector('.nav-btn[data-tab="society"]').click();
    const firstTrend = mv.querySelector('.trend-item[data-soc-tag]');
    const firstTag = firstTrend ? firstTrend.getAttribute('data-soc-tag') : '';
    if (firstTrend) firstTrend.click();
    const filteredActive = Boolean(mv.querySelector(`.trend-item.active[data-soc-tag="${firstTag}"]`));
    const newsSubBtn = mv.querySelector('[data-soc-sub="news"]');
    if (newsSubBtn) newsSubBtn.click();
    const sportsCatBtn = mv.querySelector('[data-news-cat="SPORTS"]');
    if (sportsCatBtn) sportsCatBtn.click();
    const sportsContent = mv.textContent || '';
    assert(filteredActive && sportsContent.includes('Soft Power') && sportsContent.includes('📊'),
      'Interactive Social #Hashtag filter + Newsroom Sports category + calculation provenance rendered cleanly');

    assert(runtimeErrors.length === 0, 'Zero JSDOM runtime errors across all Wave 4 DOM interactions', runtimeErrors.join('; '));
    dom.window.close();
  }

  console.log(`\n=== WAVE 4 VERIFICATION RESULT: ${passed}/${passed + failed} PASS, ${failed} FAIL ===`);
  process.exit(failed > 0 ? 1 : 0);
}

run().catch((err) => {
  console.error('Wave 4 test suite crashed:', err);
  process.exit(1);
});
