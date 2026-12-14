// ============================================================================
// tests/v051_hardening.js — Dedicated Regression Suite for THAILAND 2026 v0.5.1
// Verifies all Milestone 1 (Tracks 1A, 1B, 1C, 1D) Audit Fixes:
//   NEW-01..17, BUG-01..11, INST-02..05, UI-01, Scroll/Autosave/Build Sync
// ============================================================================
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
function assert(cond, msg, detail = '') {
  if (cond) {
    passed++;
    console.log(`  [PASS] ${msg}${detail ? ' — ' + detail : ''}`);
  } else {
    failed++;
    console.error(`  [FAIL] ${msg}${detail ? ' — ' + detail : ''}`);
  }
}

console.log('\n=== THAILAND 2026 v0.5.1 HARDENING & REGRESSION SUITE ===');

// 1. Version & Unified Limits (BUG-01)
const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
assert(TH26.VERSION === pkg.version && TH26.VERSION >= '0.5.1', 'Version synced (>= 0.5.1)', `${TH26.VERSION} / ${pkg.version}`);
assert(
  TH26.LIMITS && TH26.LIMITS.SET_MIN === 650 && TH26.LIMITS.SET_MAX === 5200 &&
  TH26.LIMITS.FAIR_PRICE_MAX === 550 && TH26.LIMITS.TARGET_PRICE_MAX === 750,
  'BUG-01: Unified TH26.LIMITS defined cleanly'
);

// 2. NEW-15: Initial overallApproval equals weighted 8-group average & approvalHistory[0]
{
  const w = TH26.createWorld(20260510);
  const weighted = TH26.round1(
    w.society.groups.reduce((s, g) => s + g.approval * (g.sharePct / 100), 0)
  );
  assert(
    Math.abs(w.society.overallApproval - weighted) <= 0.1 &&
    w.economy.approvalHistory[0].val === w.society.overallApproval,
    'NEW-15: Initial overallApproval & approvalHistory[0] match weighted 8-group average',
    `overall=${w.society.overallApproval}, weighted=${weighted}`
  );
}

// 3. NEW-16: normalizeValues sums to exact 100 across every generated NPC
{
  const w = TH26.createWorld(20260510);
  let badSum = 0;
  for (const n of w.npcs) {
    if (!n.mind || !n.mind.values) continue;
    const sum = Object.values(n.mind.values).reduce((a, b) => a + b, 0);
    if (sum !== 100) badSum++;
  }
  assert(badSum === 0, 'NEW-16: normalizeValues() produces exact sum === 100 for all NPCs', `checked=${w.npcs.length}, bad=${badSum}`);
}

// 4. NEW-17: stepDays(w, n <= 0) is a clean no-op
{
  const w = TH26.createWorld(20260511);
  const t0 = w.tick;
  const r0 = w.rngState;
  TH26.stepDays(w, 0);
  TH26.stepDays(w, -10);
  assert(w.tick === t0 && w.rngState === r0, 'NEW-17: stepDays(w, 0 / -10) does not advance tick or RNG');
}

// 5. NEW-02 / BUG-07: allocateCabinet guarantees 20 unique, live, non-disqualified ministers
{
  const w = TH26.createWorld(20260512);
  // Disqualify most MPs in coalition to stress fallback technocrat path
  const govParties = new Set(w.parties.filter((p) => p.active && p.inGovernment).map((p) => p.id));
  let disqCount = 0;
  for (const n of w.npcs) {
    if (n.id !== w.parliament.pmNpcId && govParties.has(n.partyId) && n.roleType === 'MP') {
      n.disqualified = true;
      disqCount++;
    }
  }
  const rng = new TH26.SeededRNG(w.rngState);
  TH26.allocateCabinet(w, rng);
  const ids = w.parliament.cabinet.map((c) => c.ministerId);
  const uniqueIds = new Set(ids);
  const badMin = ids.filter((id) => {
    const n = w.npcById[id];
    return !n || !n.alive || n.retired || n.disqualified;
  });
  assert(
    w.parliament.cabinet.length === 20 && uniqueIds.size === 20 && badMin.length === 0,
    'NEW-02/BUG-07: allocateCabinet guarantees 20 unique, live, non-disqualified ministers under stress',
    `disqMPs=${disqCount}, unique=${uniqueIds.size}/20, bad=${badMin.length}`
  );
}

// 6. NEW-05 / BUG-04: Senate Speaker has roleType SPEAKER & House Speaker is never PM/Cabinet
{
  const w = TH26.createWorld(20260513);
  const senSpk = w.npcById[w.pillars.speakers.senateSpeakerId];
  const houseSpkId = w.pillars.speakers.houseSpeakerId;
  const cabIds = new Set(w.parliament.cabinet.map((c) => c.ministerId));
  assert(
    senSpk && senSpk.roleType === 'SPEAKER',
    'BUG-04: Senate Speaker carries roleType === "SPEAKER"',
    `roleType=${senSpk && senSpk.roleType}`
  );
  assert(
    houseSpkId !== w.parliament.pmNpcId && !cabIds.has(houseSpkId),
    'NEW-05: House Speaker is never PM or Cabinet minister'
  );
}

// 7. BUG-05: triggerNhsoHospitalCrunch produces net -8% liquidity (-14 + 6), not -20%
{
  const w = TH26.createWorld(20260514);
  w.regulatorsState.welfare.nhsoHospitalLiquidity = 60;
  w.regulatorsState.welfare.lastNhsoCrunchTick = -999;
  TH26.triggerNhsoHospitalCrunch(w);
  const after = w.regulatorsState.welfare.nhsoHospitalLiquidity;
  assert(
    Math.abs(after - 52) <= 0.1,
    'BUG-05: triggerNhsoHospitalCrunch applies net -8% liquidity (60 -> 52)',
    `after=${after}`
  );
}

// 8. BUG-06: M.151 individual minister ouster applies 2-year ministerBanUntilTick (not permanent disqualified)
{
  const w = TH26.createWorld(20260515);
  const targetCab = w.parliament.cabinet.find((c) => !c.isPM);
  const targetNpc = w.npcById[targetCab.ministerId];
  w.parliament.activeNoConfidence = {
    startedTick: w.tick - 3,
    voteTick: w.tick + 1,
    targetMinisterId: targetNpc.id,
    targetName: targetNpc.name,
    isPM: false,
    ministryId: targetCab.ministryId,
    evidenceScore: 98,
    moverPartyId: w.parties.find((p) => !p.inGovernment).id
  };
  // Force opposition majority across parties so non-PM minister is ousted on voteTick
  for (const p of w.parties) {
    if (p.id !== w.parliament.pmPartyId) p.inGovernment = false;
  }
  TH26.recountSeats(w);
  w.parliament.govStability = 15;
  TH26.stepDays(w, 7);
  assert(
    !targetNpc.disqualified && targetNpc.ministerBanUntilTick === w.tick + 730,
    'BUG-06: M.151 non-PM ouster sets 2-year ministerBanUntilTick without permanent disqualification',
    `disqualified=${targetNpc.disqualified}, banUntil=${targetNpc.ministerBanUntilTick}`
  );
}

// 9. NEW-01: Micro-party dissolution preserves exact 500 total House seats
{
  const w = TH26.createWorld(20260516);
  const smallParty = w.parties.filter((p) => p.active && !p.inGovernment).sort((a, b) => a.totalSeats - b.totalSeats)[0];
  smallParty.partyListSeats = 2;
  smallParty.popularity = 1;
  smallParty.totalSeats = smallParty.constituencySeats + smallParty.partyListSeats;
  // Trigger dissolution check via stepping past election/monthly or simulating low-seat dissolution
  const rng = new TH26.SeededRNG(w.rngState);
  TH26.startElectionCampaign(w, rng, 'test dissolution');
  w.rngState = rng.state;
  TH26.stepDays(w, 60);
  const sumSeats = w.parties.filter((p) => p.active).reduce((s, p) => s + p.totalSeats, 0);
  assert(sumSeats === 500, 'NEW-01: Total active party seats remain exact 500 after elections & party lifecycle', `sum=${sumSeats}`);
}

// 10. INST-04 / NEW-12: pushAuditTrailCapped enforces 35-item cap cleanly
{
  const w = TH26.createWorld(20260517);
  w.corruption.auditTrails = [];
  for (let i = 1; i <= 45; i++) {
    TH26.pushAuditTrailCapped(w, {
      tick: i,
      ministerId: w.parliament.pmNpcId,
      ministryId: 'MOF',
      amountM: i * 10,
      exposed: false,
      scope: 'MINISTRY'
    });
  }
  assert(
    w.corruption.auditTrails.length === 35 && Math.min(...w.corruption.auditTrails.map((t) => t.amountM)) >= 110,
    'INST-04: pushAuditTrailCapped caps auditTrails at 35 and drops lowest-amount unexposed trails',
    `len=${w.corruption.auditTrails.length}`
  );
}

// 11. BUG-11: NBTC scoped to TECH, TCCT scoped to non-TECH, Admin Court to concession sectors
{
  const w = TH26.createWorld(20260518);
  const rng = new TH26.SeededRNG(w.rngState);
  let badJurisdiction = 0;
  for (let i = 0; i < 20; i++) {
    TH26.runMergerAntitrustReview(w, rng);
    const m = w.regulatorsState.recentMergerRulings[0];
    if (m) {
      const corp = w.economy.corporations.find((c) => m.summary.includes(c.name));
      if (corp) {
        if (m.agency === 'NBTC' && corp.sectorId !== 'TECH') badJurisdiction++;
        if (m.agency === 'TCCT' && corp.sectorId === 'TECH') badJurisdiction++;
      }
    }
  }
  assert(badJurisdiction === 0, 'BUG-11: NBTC strictly reviews TECH mergers and TCCT reviews non-TECH mergers', `bad=${badJurisdiction}`);
}

// 12. NEW-09: Admin Court transfer ruling routed through Human Core (ADMIN_COURT_TRANSFER)
{
  const w = TH26.createWorld(20260519);
  const moiCab = w.parliament.cabinet.find((c) => c.ministryId === 'MOI');
  const moiNpc = w.npcById[moiCab.ministerId];
  const adminPres = w.npcById[w.pillars.judiciary.adminPresId];
  moiNpc.mind.traits.integrity = 10;
  moiNpc.mind.traits.ambition = 98;
  moiNpc.mind.traits.caution = 10;
  const rng = new TH26.SeededRNG(w.rngState);
  let domainFound = false;
  for (let i = 0; i < 12; i++) {
    TH26.runPoliticalTransferOrSideline(w, rng, true);
    if (adminPres.mind.log.some((lg) => lg.domain === 'ADMIN_COURT_TRANSFER')) {
      domainFound = true;
      break;
    }
  }
  assert(domainFound, 'NEW-09: Admin Court transfer revocation uses TH26.Mind (ADMIN_COURT_TRANSFER)');
}

// 13. Track 1C: UI & Build Static Checks (Scroll preservation, Localization, Drought layer, Crops priceIdx, Party/Corp Watchlist, Autosave)
{
  const uiSrc = fs.readFileSync(path.join(ROOT, 'src', 'ui.js'), 'utf8');
  assert(uiSrc.includes('scrollMemory') && uiSrc.includes('data-scroll-box'), 'BUG-09: Scroll memory & data-scroll-box implemented in src/ui.js');
  assert(uiSrc.includes("SENATE_CONFIRM_AG:") && uiSrc.includes("ADMIN_COURT_TRANSFER:") && uiSrc.includes("REG_SHORT_TH"), 'NEW-08: All new decision domains & regulator abbreviations localized to Thai');
  assert(uiSrc.includes("['drought', 'ภัยแล้ง']") && uiSrc.includes('c.priceIdx'), 'Track 1C: Drought map layer & crop priceIdx surfaced in UI');
  assert(uiSrc.includes('data-watch-party') && uiSrc.includes('data-watch-corp'), 'Track 1C: Party & Corp watchlist toggles and cards surfaced in UI');
  assert(uiSrc.includes('URL.revokeObjectURL') && uiSrc.includes('ไม่สามารถยื่นญัตติซักฟอก (ม.151) ได้ระหว่างฤดูเลือกตั้ง'), 'Track 1C: ObjectURL cleanup & M.151 election lock implemented');
  assert((uiSrc.match(/saveAutosave\(\)/g) || []).length >= 25, 'Track 1C: saveAutosave() wired across Edit Hub & Watchlist');
}

console.log(`\nv0.5.1 Hardening Summary: ${passed} passed, ${failed} failed.\n`);
process.exit(failed > 0 ? 1 : 0);
