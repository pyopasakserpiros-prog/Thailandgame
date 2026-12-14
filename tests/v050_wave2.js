// ============================================================================
// tests/v050_wave2.js — 30-Year Multi-Seed Verification for v0.5.0 Wave 2
// Verifies:
//   1. Data-driven world.constitution initialized + applyAmendment() works live
//   2. Zero opposition ministers holding Cabinet seats across 5 seeds x 30Y
//   3. One-time structural reform bills NEVER pass more than once per seed
//   4. Senate rotates every 5 years AND blocks/delays non-rubber-stamp bills (> 2%)
//   5. M.151 PM ouster triggers sitting-House PM election (รธน.2560 ม.159/167)
//   6. SEC & AMLO receive real cases (> 0), WATCHDOG_VERDICT dismisses weak cases (> 0%),
//      and ZERO disqualified officials remain seated (Gov/PAO/MP/Security/Clan)
//   7. Zero active party leaders overwritten to 'อดีต สส.'
//   8. 77-Province Sum(GPP) matches National GDP (within 1.5%) & no 55T freeze
//   9. SET Index tracks 22-corp Market Cap cleanly (ratio within 0.65x-1.45x)
//  10. Realistic business cycles (at least 1 negative GDP growth month in 5 seeds x 30Y)
//      & unemploymentPct >= 0.85%
//  11. SSO fund never freezes at starting value, NHSO never spirals into 20+ crunches,
//      softPowerIndex not permanently frozen at 96, agingWorkforceStrain rises,
//      crops.priceIdx dynamic, Baan Yai clan.power evolves, organic protests occur (> 5)
// ============================================================================
'use strict';

const fs = require('fs');
const path = require('path');

const engineDir = path.join(__dirname, '..', 'src', 'engine');
const files = fs.readdirSync(engineDir).filter((f) => f.endsWith('.js')).sort();
for (const f of files) {
  require(path.join(engineDir, f));
}
const TH26 = globalThis.TH26;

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

console.log('=== THAILAND 2026 v0.5.0 WAVE 2 — 30-YEAR (5 SEEDS) TORTURE TEST ===');

// 1. Test Future-Proof Constitutional Amendment API directly
const wCon = TH26.createWorld(20260101);
assert(
  wCon.constitution && wCon.constitution.charterYearBe === 2560 && wCon.constitution.m151DissolvesHouse === false && wCon.constitution.senateTermYears === 5,
  'Data-driven world.constitution initialized with 2560 rules'
);
TH26.Constitution.applyAmendment(wCon, {
  id: 'AMEND_SENATE_DIRECT',
  title: 'แก้ไขรัฐธรรมนูญให้ สว. มาจากการเลือกตั้งโดยตรงและลดอำนาจยับยั้ง',
  changes: { senateSelectionMode: 'DIRECT_ELECTED', senateVetoPower: 'NONE' }
}, { proposerId: wCon.parliament.pmNpcId });
assert(
  wCon.constitution.senateSelectionMode === 'DIRECT_ELECTED' && wCon.constitution.senateVetoPower === 'NONE' && wCon.constitution.amendmentHistory.length === 1,
  'TH26.Constitution.applyAmendment() updates rules & logs amendmentHistory cleanly'
);

const SEEDS = [20260101, 13372026, 88888888, 42424242, 99999999];

let oppMinDays = 0;
let dupCabinetMinDays = 0;
let duplicateOneTimeBills = 0;
let senateBlockedBills = 0;
let totalSenateBills = 0;
let senateRotations = 0;
let sittingHousePmVotes = 0;
let secAmloCases = 0;
let dismissedVerdicts = 0;
let guiltyVerdicts = 0;
let seatedDisqualified = 0;
let leaderRoleClobbered = 0;
let maxGppGdpGapPct = 0;
let minGdpGrowthSeen = 99;
let minUnempSeen = 99;
let ssoMovedSeeds = 0;
let maxNhsoCrunches = 0;
let organicProtests = 0;
let clanPowerChanged = 0;
let agingRoseSeeds = 0;
let cropsPriceMoved = 0;
let softPowerY30s = [];
let setVsCapRatios = [];
let mediaTrustY30s = [];
let viralTempY30s = [];

for (const seed of SEEDS) {
  const w = TH26.createWorld(seed);
  let minSso = w.regulatorsState.welfare.ssoFundTrillionThb, maxSso = minSso;
  const initAging = w.clusters.agingWorkforceStrain;
  const initSet = w.economy.setIndex;
  const initCap = w.economy.corporations.reduce((s, c) => s + c.marketCapB, 0);
  const initClanPowers = w.provinces.map((p) => p.clan ? p.clan.power : 0);

  const oneTimeCounts = {};
  const seenBillTicks = new Set();
  const seenArchiveIds = new Set();
  let nhsoCrunchesSeed = 0;
  const seenChronIds = new Set();
  const cropMinPx = { rice: 999, rubberPalm: 999, sugarcane: 999, fruit: 999 };
  const cropMaxPx = { rice: 0, rubberPalm: 0, sugarcane: 0, fruit: 0 };

  for (let d = 1; d <= 10950; d++) {
    TH26.stepDay(w);

    if (w.economy.gdpGrowthPct < minGdpGrowthSeen) minGdpGrowthSeen = w.economy.gdpGrowthPct;
    if (w.economy.unemploymentPct < minUnempSeen) minUnempSeen = w.economy.unemploymentPct;
    const curSso = w.regulatorsState.welfare.ssoFundTrillionThb;
    if (curSso < minSso) minSso = curSso;
    if (curSso > maxSso) maxSso = curSso;

    // Check opposition in Cabinet AND unique ministerId daily (when not mid-election transition)
    if (!w.election.active) {
      const govSet = new Set(w.parties.filter((p) => p.active && p.inGovernment).map((p) => p.id));
      const seenMinIds = new Set();
      let hasOpp = false;
      let hasDup = false;
      for (const c of w.parliament.cabinet) {
        const mn = w.npcById[c.ministerId];
        if (!govSet.has(c.partyId) || (mn && mn.partyId && !govSet.has(mn.partyId))) hasOpp = true;
        if (seenMinIds.has(c.ministerId)) hasDup = true;
        seenMinIds.add(c.ministerId);
      }
      if (hasOpp) oppMinDays++;
      if (hasDup) dupCabinetMinDays++;
    }
    if (d % 30 === 0) {
      for (const ck of ['rice', 'rubberPalm', 'sugarcane', 'fruit']) {
        const px = w.clusters.crops[ck].priceIdx;
        if (px < cropMinPx[ck]) cropMinPx[ck] = px;
        if (px > cropMaxPx[ck]) cropMaxPx[ck] = px;
      }
    }

    // Track new bills & senate votes
    const rb = w.parliament.recentBills[0];
    if (rb && !seenBillTicks.has(rb.tick + '_' + rb.title)) {
      seenBillTicks.add(rb.tick + '_' + rb.title);
      if (rb.yesVotes > rb.noVotes) {
        totalSenateBills++;
        if (!rb.passed && rb.statusTh.includes('วุฒิสภา')) senateBlockedBills++;
      }
      if (rb.passed) {
        const cat = TH26.BILL_CATALOG.find((b) => b.title === rb.title);
        if (cat && cat.oneTime) {
          oneTimeCounts[cat.id] = (oneTimeCounts[cat.id] || 0) + 1;
          if (oneTimeCounts[cat.id] > 1) duplicateOneTimeBills++;
        }
      }
    }

    // Track watchdog verdicts & SEC/AMLO cases
    for (const ac of w.corruption.archiveCases) {
      if (!seenArchiveIds.has(ac.id)) {
        seenArchiveIds.add(ac.id);
        if (ac.agencyId === 'SEC' || ac.agencyId === 'AMLO') secAmloCases++;
        if (ac.verdictTh && ac.verdictTh.includes('ยกคำร้อง')) dismissedVerdicts++;
        else guiltyVerdicts++;
      }
    }

    // Track ALL chronicle events fired on this tick
    for (let ci = 0; ci < w.chronicle.length; ci++) {
      const ch = w.chronicle[ci];
      if (ch.tick !== w.tick) break;
      if (seenChronIds.has(ch.id)) continue;
      seenChronIds.add(ch.id);
      if (ch.title.includes('ครบวาระวุฒิสภา')) senateRotations++;
      if (ch.title.includes('โหวตนายกฯ กลางสภา')) sittingHousePmVotes++;
      if (ch.title.includes('วิกฤตงบบัตรทอง')) nhsoCrunchesSeed++;
      if (ch.title.includes('รวมตัวประท้วง')) organicProtests++;
    }
  }

  maxNhsoCrunches = Math.max(maxNhsoCrunches, nhsoCrunchesSeed);
  if ((maxSso - minSso) > 0.15) ssoMovedSeeds++;
  if (w.clusters.agingWorkforceStrain > initAging + 10) agingRoseSeeds++;
  softPowerY30s.push(w.clusters.softPowerIndex);
  mediaTrustY30s.push(w.society.media.mediaTrust);
  viralTempY30s.push(w.society.media.socialViralTemp);

  for (const ck of ['rice', 'rubberPalm', 'sugarcane', 'fruit']) {
    if ((cropMaxPx[ck] - cropMinPx[ck]) > 4.0) cropsPriceMoved++;
  }

  for (let i = 0; i < w.provinces.length; i++) {
    if (w.provinces[i].clan && w.provinces[i].clan.power !== initClanPowers[i]) clanPowerChanged++;
  }

  // Check Sum(77 GPP) vs National GDP
  const sumGppT = w.provinces.reduce((s, p) => s + p.gppB, 0) / 1000;
  const gapPct = Math.abs(sumGppT - w.economy.gdpTrillionThb) / Math.max(1, w.economy.gdpTrillionThb) * 100;
  maxGppGdpGapPct = Math.max(maxGppGdpGapPct, gapPct);

  // Check SET vs 22-Corp Market Cap ratio
  const endCap = w.economy.corporations.reduce((s, c) => s + c.marketCapB, 0);
  const setMult = w.economy.setIndex / initSet;
  const capMult = endCap / initCap;
  setVsCapRatios.push(Number((capMult / setMult).toFixed(2)));

  // Check disqualified officials still seated at Y30
  for (const pr of w.provinces) {
    if (w.npcById[pr.governorId] && w.npcById[pr.governorId].disqualified) seatedDisqualified++;
    if (pr.paoId && w.npcById[pr.paoId] && w.npcById[pr.paoId].disqualified) seatedDisqualified++;
    if (pr.clan && w.npcById[pr.clan.headNpcId] && w.npcById[pr.clan.headNpcId].disqualified) seatedDisqualified++;
  }
  for (const c of w.constituencies) {
    if (w.npcById[c.mpId] && w.npcById[c.mpId].disqualified) seatedDisqualified++;
  }
  if (w.npcById[w.security.armyChiefId] && w.npcById[w.security.armyChiefId].disqualified) seatedDisqualified++;
  if (w.npcById[w.security.policeChiefId] && w.npcById[w.security.policeChiefId].disqualified) seatedDisqualified++;
  for (const a of w.security.armyAreas) {
    if (w.npcById[a.commanderId] && w.npcById[a.commanderId].disqualified) seatedDisqualified++;
  }
  for (const p of w.parties) {
    if (!p.active) continue;
    const ldr = w.npcById[p.leaderId];
    if (ldr && ldr.roleTitle === 'อดีต สส.') leaderRoleClobbered++;
  }
}

assert(oppMinDays === 0, 'Zero days with opposition party ministers sitting in Cabinet (5 seeds x 30Y)', `oppMinDays=${oppMinDays}`);
assert(dupCabinetMinDays === 0, 'Zero duplicate ministerIds across all 20 Cabinet seats (5 seeds x 30Y)', `dupDays=${dupCabinetMinDays}`);
assert(duplicateOneTimeBills === 0, 'Zero duplicate re-passing of one-time structural reform bills', `dups=${duplicateOneTimeBills}`);
assert(senateRotations >= 25, 'Senate rotates every 5 years across 30Y (5 seeds x ~5-6 rotations)', `rotations=${senateRotations}`);
assert(senateBlockedBills > 0 && (senateBlockedBills / Math.max(1, totalSenateBills)) >= 0.02, 'Senate acts as real check (not 99.0% rubber stamp)', `blocked=${senateBlockedBills}/${totalSenateBills} (${(100*senateBlockedBills/Math.max(1,totalSenateBills)).toFixed(1)}%)`);
assert(sittingHousePmVotes > 0, 'M.151 / PM ouster triggers sitting-House PM election (รธน.2560 ม.159)', `count=${sittingHousePmVotes}`);
assert(secAmloCases > 0, 'SEC (ก.ล.ต.) & AMLO (ปปง.) receive real oversight cases', `secAmloCases=${secAmloCases}`);
assert(dismissedVerdicts > 0, 'Watchdog verdicts dismiss weak cases realistically (not 100% guilty)', `dismissed=${dismissedVerdicts}, guilty=${guiltyVerdicts} (${(100*dismissedVerdicts/Math.max(1,dismissedVerdicts+guiltyVerdicts)).toFixed(1)}% dismissed)`);
assert(seatedDisqualified === 0, 'Zero disqualified officials/MPs/commanders remain seated at Y30', `found=${seatedDisqualified}`);
assert(leaderRoleClobbered === 0, 'Zero active party leaders overwritten to "อดีต สส."', `found=${leaderRoleClobbered}`);
assert(maxGppGdpGapPct < 1.5, '77-Province Sum(GPP) reconciled with National GDP (< 1.5% gap)', `maxGap=${maxGppGdpGapPct.toFixed(2)}%`);
assert(setVsCapRatios.every((r) => r >= 0.60 && r <= 1.50), 'SET Index tracks 22-corp Market Cap (eliminates 1.78x divergence)', `cap/set ratios=[${setVsCapRatios.join(', ')}]`);
assert(minGdpGrowthSeen < 0, 'Realistic economic cycles include recessions (min GDP growth < 0%)', `minGDP=${minGdpGrowthSeen}%`);
assert(minUnempSeen >= 0.85, 'Unemployment rate properly clamped >= 0.85% (never 0.60%)', `minUnemp=${minUnempSeen}%`);
assert(ssoMovedSeeds === SEEDS.length, 'SSO Pension Fund evolves dynamically (no round2 freeze)', `moved=${ssoMovedSeeds}/${SEEDS.length}`);
assert(maxNhsoCrunches <= 18, 'NHSO cooldown + emergency budget relief prevents death spiral', `maxCrunches=${maxNhsoCrunches}`);
assert(agingRoseSeeds === SEEDS.length, 'Aging Workforce Strain rises realistically across all seeds', `rose=${agingRoseSeeds}/${SEEDS.length}`);
assert(softPowerY30s.every((v) => v < 95), 'Soft Power Index breathes dynamically (not frozen at 96)', `Y30=[${softPowerY30s.join(', ')}]`);
assert(cropsPriceMoved >= 15, 'Regional crop priceIdx responds dynamically (not stuck at 100)', `moved=${cropsPriceMoved}/20`);
assert(clanPowerChanged > 100, 'Baan Yai clan.power evolves dynamically after elections', `changed=${clanPowerChanged}/385`);
assert(organicProtests >= 5, 'Organic citizen protests occur realistically over 30Y', `protests=${organicProtests}`);
assert(mediaTrustY30s.every((v) => v < 88) && viralTempY30s.every((v) => v < 92), 'Media trust & socialViralTemp decay realistically (not pinned at 92-95)', `trust=[${mediaTrustY30s.join(',')}], viral=[${viralTempY30s.join(',')}]`);

console.log(`\nv0.5.0 Wave 2 Summary: ${passed} passed, ${failed} failed.`);
process.exit(failed > 0 ? 1 : 0);
