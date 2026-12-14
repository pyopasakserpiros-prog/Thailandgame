'use strict';
// ============================================================================
// tests/v103_wave3_macro_wiring.js — Wave 3 (v1.0.3) Macro Economy, Sovereign,
// Megaprojects, Constitutional, Human Core, Defense & Space/Cyber Wiring Suite
// Verifies: R1-12/13/14, R2-03..12, R3-10..12, R4-08/11
// ============================================================================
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

for (const f of fs.readdirSync(path.join(ROOT, 'src/engine')).filter((f) => f.endsWith('.js')).sort()) {
  vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'src/engine', f), 'utf8'), ctx, { filename: f });
}
const TH26 = ctx.TH26;

let passed = 0;
let failed = 0;
function assert(cond, msg) {
  if (cond) {
    passed++;
    console.log(`  [PASS] ${msg}`);
  } else {
    failed++;
    console.error(`  [FAIL] ${msg}`);
  }
}

console.log('=== THAILAND 2026 v1.0.3 WAVE 3 MACRO, SOVEREIGN & WIRING SUITE ===');

// 1. Version & Day-0 exactJson Save/Load
{
  const vp = String(TH26.VERSION).split('.').map(Number);
  assert(vp[0] > 1 || (vp[0] === 1 && (vp[1] > 0 || vp[2] >= 3)), `TH26.VERSION >= 1.0.3 (got ${TH26.VERSION})`);
  const w0 = TH26.createWorld(20260301);
  const j1 = TH26.serializeWorld(w0);
  const j2 = TH26.serializeWorld(TH26.deserializeWorld(j1));
  assert(j1 === j2, 'Day-0 serialize -> deserialize -> serialize is 100% bit-exact (exactJson)');
  assert(w0.parliament.senateBlockedBills === 0 && w0.economy.avgDebtCouponPct === 2.65, 'Day-0 initializes senateBlockedBills=0 & avgDebtCouponPct=2.65');
}

// 2. R1-12: Wire 5 constitutional patterns + eliminate 3 phantom keys
{
  const w = TH26.createWorld(20260312);
  const rng = new TH26.SeededRNG(20260312);

  // CA_SEN_STRENGTHEN helper
  w.constitution.senateCanVotePm = true;
  const sup = TH26.computeSenatePmSupport(w, w.parties[0]);
  assert(sup.active && sup.jointThreshold === 351 && sup.senYes >= 0 && sup.senYes <= 200, `R1-12: computeSenatePmSupport active (senYes=${sup.senYes}, threshold=${sup.jointThreshold})`);

  // CA_ELEC_GENDER_QUOTA
  w.constitution.genderQuotaPct = 40;
  TH26.startElectionCampaign(w, rng, 'ทดสอบโควตาเพศ');
  for (let d = 0; d < 46; d++) TH26.stepDay(w);
  const sitMps = w.constituencies.map((c) => w.npcById[c.mpId]).filter(Boolean);
  const femShare = sitMps.filter((m) => m.gender === 'F').length / sitMps.length;
  assert(femShare >= 0.36, `R1-12: CA_ELEC_GENDER_QUOTA boosts female MP representation (${(femShare * 100).toFixed(1)}%)`);

  // CA_ELECTED_GOV_TIER1 -> ALL 15 Tier-1 provinces get elected governor regardless of PAO flip
  w.constitution.electedGovernorMode = 'TIER1_15';
  TH26.runLocalExecutiveElections(w, rng);
  const tier1Set = TH26.ConstitutionalPolitics.TIER1_GOVERNOR_PROVINCES;
  const tier1Elected = w.provinces.filter((p) => tier1Set.has(p.id) && w.npcById[p.governorId] && /เลือกตั้งโดยตรง/.test(w.npcById[p.governorId].roleTitle)).length;
  assert(tier1Elected === 15, `R1-12: CA_ELECTED_GOV_TIER1 elects ALL 15/15 Tier-1 governors (got ${tier1Elected})`);

  // CA_PM_DIRECT_ELECT -> M.151 threshold raised to 2/3 & direct popular vote PM race
  w.constitution.directPmElection = true;
  TH26.startElectionCampaign(w, rng, 'ทดสอบเลือกตั้งนายกฯ โดยตรง');
  for (let d = 0; d < 46; d++) TH26.stepDay(w);
  const pmParty = w.parties.find((p) => p.id === w.parliament.pmPartyId);
  assert(pmParty && pmParty.inGovernment, 'R1-12: CA_PM_DIRECT_ELECT forms valid coalition with PM party inGovernment');

  // Phantom keys check (bondYield10Y / viralHeat / stockPrice must NEVER be created)
  const beforeYield = w.sovereign.bondYield10YPct;
  const beforeViral = w.society.media.socialViralTemp;
  TH26.ConstitutionalPolitics.proposePattern(w, 'CA_DEBT_BRAKE', rng, null, 'PARLIAMENT');
  assert(w.society.media.viralHeat === undefined && w.society.media.socialViralTemp >= beforeViral, 'R1-12: proposePattern updates socialViralTemp without phantom viralHeat');
  assert(w.economy.bondYield10Y === undefined && Number.isFinite(beforeYield), 'R1-12: Zero phantom world.economy.bondYield10Y');
}

// 3. R1-13 & R1-14: Human Core positive reasonTh, 6D relations (respect/fear), loyaltyToOffice & unfrozen 3 drives
{
  const w = TH26.createWorld(20260314);
  const rng = new TH26.SeededRNG(20260314);
  const npc = w.npcById[w.parliament.pmNpcId];
  // Negative relBias on chosen option must NOT attribute choice to personal relations
  TH26.Mind.updateRelation(npc, 'TEST_ENEMY', 'ศัตรู', { warmth: -90, trust: -90, respect: -80, grudge: 90, fear: 0 });
  const decNeg = TH26.Mind.evaluateOptions(w, npc, 'TEST_REASON', [
    { id: 'ONLY', label: 'จำใจเลือก', baseScore: 100, targetId: 'TEST_ENEMY', relationSign: 1, values: { order: 1.0 }, risk: 5 }
  ], rng);
  assert(!decNeg.reasonTh.includes('ความสัมพันธ์และบุญคุณความแค้น'), `R1-13: Negative relBias not falsely attributed (${decNeg.reasonTh})`);

  // Comparative risk avoidance branch reachable
  npc.mind.traits.caution = 95;
  const decSafe = TH26.Mind.evaluateOptions(w, npc, 'TEST_RISK', [
    { id: 'SAFE', label: 'ทางเลือกปลอดภัย', baseScore: 80, risk: 5 },
    { id: 'RISKY', label: 'ทางเลือกเสี่ยงสูง', baseScore: 10, risk: 95 }
  ], rng);
  assert(decSafe.reasonTh.includes('ความรอบคอบและการประเมินความเสี่ยง'), `R1-13: Comparative risk-avoidance reasonTh reachable (${decSafe.reasonTh})`);

  // R1-14: 6D eviction keeps high-respect/fear relation; 3 drives move off initial value over 12 months
  for (let i = 0; i < 18; i++) {
    TH26.Mind.updateRelation(npc, 'LOW_' + i, 'คนทั่วไป ' + i, { warmth: 10 });
  }
  TH26.Mind.updateRelation(npc, 'HIGH_RESPECT', 'ผู้ใหญ่ที่เคารพ', { respect: 95, fear: 80 });
  assert(npc.mind.relations.some((r) => r.targetId === 'HIGH_RESPECT'), 'R1-14: 6D relation eviction retains high respect/fear entry');

  const initBel = npc.mind.drives.belonging.deficit;
  const initAut = npc.mind.drives.autonomy.deficit;
  const initPur = npc.mind.drives.purpose.deficit;
  let moved3 = 0;
  for (let m = 0; m < 12; m++) TH26.Mind.tickMindMonthly(w, rng);
  if (npc.mind.drives.belonging.deficit !== initBel) moved3++;
  if (npc.mind.drives.autonomy.deficit !== initAut) moved3++;
  if (npc.mind.drives.purpose.deficit !== initPur) moved3++;
  assert(moved3 >= 2, `R1-14: Unfrozen belonging/autonomy/purpose drives evolve dynamically (${moved3}/3 moved)`);
}

// 4. R2-03, R2-04, R2-06, R2-11, R2-12: Sovereign, BOT Mandate, AgingRelief, Anti-Toggle Exploit, Global Contagion
{
  const w = TH26.createWorld(20260320);
  const rng = new TH26.SeededRNG(20260320);

  // R2-03: GOV_SUBORDINATE caps BOT independenceScore <= 45
  w.pillars.bot.independenceScore = 88;
  TH26.Sovereign.setPolicyRegime(w, 'botMandate', 'GOV_SUBORDINATE', rng);
  TH26.stepPillarsMonthly(w, rng);
  assert(w.pillars.bot.independenceScore <= 45, `R2-03: GOV_SUBORDINATE enforces independenceScore <= 45 (got ${w.pillars.bot.independenceScore})`);

  // R2-04: Toggle exploit eliminated (SOE_GRID & agingWorkforceStrain NOT mutated on toggle!)
  const strainBefore = w.clusters.agingWorkforceStrain;
  const gridSoe = w.clusters.soes.find((s) => s.id === 'SOE_GRID');
  const gridProfitBefore = gridSoe.profitB;
  TH26.Sovereign.setPolicyRegime(w, 'retirementAge', 65, rng);
  TH26.Sovereign.setPolicyRegime(w, 'retirementAge', 60, rng);
  TH26.Sovereign.setPolicyRegime(w, 'gridAccessMode', 'FULL_DEREGULATED', rng);
  TH26.Sovereign.setPolicyRegime(w, 'gridAccessMode', 'SINGLE_BUYER', rng);
  assert(w.clusters.agingWorkforceStrain === strainBefore && gridSoe.profitB === gridProfitBefore, 'R2-04: Zero toggle exploits on agingWorkforceStrain & SOE_GRID');

  // R2-06: POLICY_REGIME_CHANGED listener reacted to VAT hike
  const midGrp = w.society.groups.find((g) => g.id === 'middle');
  const midBefore = midGrp.approval;
  TH26.Sovereign.setPolicyRegime(w, 'vatRatePct', 10, rng);
  assert(midGrp.approval < midBefore, `R2-06: POLICY_REGIME_CHANGED listener hits middle-class approval on VAT 10% (${midBefore} -> ${midGrp.approval})`);

  // R2-11: avgDebtCouponPct moves with 4-decimal precision (no 25bps deadband)
  w.economy.avgDebtCouponPct = 2.65;
  w.sovereign.bondYield10YPct = 2.75; // 10bps diff -> previously frozen by round2!
  TH26.stepEconomyMonthly(w, rng);
  assert(w.economy.avgDebtCouponPct !== 2.65, `R2-11: avgDebtCouponPct moves on 10bps spread via round4 (2.65 -> ${w.economy.avgDebtCouponPct})`);

  // R2-12: US_FED_HIKE appended at index 18 (preserving UI indices 0,5,8!) & boosts globalRateSpread
  assert(TH26.EXTERNAL_EVENTS[0].id === 'ME_WAR_OIL' && TH26.EXTERNAL_EVENTS[5].id === 'CHN_TOURISM_BOOM' && TH26.EXTERNAL_EVENTS[8].id === 'JPN_EV_INVEST', 'R2-12: EXTERNAL_EVENTS indices 0/5/8 preserved for Edit Hub');
  const fedHike = TH26.EXTERNAL_EVENTS.find((e) => e.id === 'US_FED_HIKE');
  assert(!!fedHike && TH26.EXTERNAL_EVENTS[TH26.EXTERNAL_EVENTS.length - 1].id === 'US_FED_HIKE', 'R2-12: US_FED_HIKE appended at end of EXTERNAL_EVENTS');
  TH26.applyExternalEvent(w, fedHike);
  assert((w.external.globalRateSpread || 0) > 0.2, `R2-12: US_FED_HIKE raises globalRateSpread (${w.external.globalRateSpread})`);
}

// 5. R2-05/R4-11, R2-07, R2-08, R2-09, R2-10: Megaprojects stockPrice fix, Basin Water Mitigation, CBAM, Songkran, Tourism Hubs
{
  const w = TH26.createWorld(20260325);
  const rng = new TH26.SeededRNG(20260325);

  // R2-05/R4-11: launchMegaproject updates corp.price & fairPrice with ZERO corp.stockPrice
  const proj = TH26.Megaprojects.launch(w, 'MP_HSR_3AIRPORTS', rng);
  const contractor = w.economy.corporations.find((c) => c.id === proj.contractorId);
  assert(contractor && contractor.stockPrice === undefined && contractor.govContractBoost > 0, `R2-05/R4-11: Megaproject launch boosts real corp.price/govContractBoost (${contractor ? contractor.ticker : '-'}) with zero stockPrice`);

  // R2-07: Basin-scoped flood mitigation (Chao Phraya shielded, Deep South 0%)
  w.megaprojects.completed.push({ templateId: 'MP_CHAOPHRAYA_FLOODWALL', routeProvs: ['BKK', 'AYA', 'NBI'] });
  const bkkMit = TH26.Megaprojects.getClimateMitigation(w, w.provinceById.BKK);
  const ylaMit = TH26.Megaprojects.getClimateMitigation(w, w.provinceById.YLA);
  assert(bkkMit.floodCutPct === 18 && ylaMit.floodCutPct === 0, `R2-07: Chao Phraya floodwall shields BKK (${bkkMit.floodCutPct}%) without leaking to Yala (${ylaMit.floodCutPct}%)`);

  // R2-08: EU_CBAM_PRESSURE mitigated 75% under CARBON_TAX_BORDER
  const cbamEv = TH26.EXTERNAL_EVENTS.find((e) => e.id === 'EU_CBAM_PRESSURE');
  w.external.exportDemandIndex = 100;
  TH26.Sovereign.setPolicyRegime(w, 'carbonPricing', 'CARBON_TAX_BORDER', rng);
  TH26.applyExternalEvent(w, cbamEv);
  assert(w.external.exportDemandIndex >= 97.5, `R2-08: CARBON_TAX_BORDER mitigates EU_CBAM export hit (-2 vs -8 -> ${w.external.exportDemandIndex})`);

  // R2-09: Songkran positive branch fires when CMI PM2.5 <= 105 (even if another North province > 105)
  w.provinceById.CMI.pm25 = 72;
  w.climate.peakPm25 = 135;
  w.tick = 100; // April 2026
  const softBefore = w.clusters.softPowerIndex;
  TH26.stepLivingClustersMonthly(w, rng);
  assert(w.clusters.softPowerIndex > softBefore, `R2-09: Songkran positive branch triggers when CMI PM2.5 <= 105 (${softBefore} -> ${w.clusters.softPowerIndex})`);

  // R2-10: PKT flood affects PKT tourism hub
  w.provinceById.PKT.floodSeverity = 80;
  const pktBefore = w.clusters.tourismHubs.PKT.idx;
  TH26.stepLivingClustersMonthly(w, rng);
  assert(w.clusters.tourismHubs.PKT.idx < pktBefore, `R2-10: PKT flood hits PKT tourismHub (${pktBefore} -> ${w.clusters.tourismHubs.PKT.idx})`);
}

// 6. R3-10, R3-11, R3-12: Spaceport Costs & Revenue Wiring, Cyber Decay + smeHit, Arms Quota/Cooldown
{
  const w = TH26.createWorld(20260330);
  const rng = new TH26.SeededRNG(20260330);

  // R3-12: Per-model cooldown blocks back-to-back spam of SAME arm, allows DIFFERENT arm
  const a1 = TH26.Defense.procureSystem(w, 'ARM_SUBMARINE_S26T', rng);
  const a2 = TH26.Defense.procureSystem(w, 'ARM_SUBMARINE_S26T', rng);
  const a3 = TH26.Defense.procureSystem(w, 'ARM_GRIPEN_E', rng);
  assert(!!a1 && a2 === null && !!a3, 'R3-12: Per-model cooldown blocks duplicate ARM_SUBMARINE_S26T spam while allowing distinct ARM_GRIPEN_E');
  assert(w.defense.armCounts.ARM_SUBMARINE_S26T === 1 && TH26.Defense.canProcureSystem(w, 'ARM_SUBMARINE_S26T').reason === 'COOLDOWN', 'R3-12: armCounts & canProcureSystem report COOLDOWN accurately');

  // R3-10: Spaceport & recon satellite incur real fiscal cost + operational spaceport boosts CPN GPP
  const debt0 = w.economy.publicDebtPct + (w.economy.pendingDebtDelta || 0);
  TH26.SpaceCyber.launchReconSatellite(w, rng);
  TH26.SpaceCyber.startOrAdvanceSpaceport(w, rng);
  const debt1 = w.economy.publicDebtPct + (w.economy.pendingDebtDelta || 0);
  assert(debt1 > debt0 && w.spaceCyber.spaceportSpentB >= 15, `R3-10: Recon sat + Spaceport incur real fiscal cost (debt ${debt0.toFixed(4)} -> ${debt1.toFixed(4)}, spent=${w.spaceCyber.spaceportSpentB}B)`);

  // R3-11: High cyberShield decays naturally instead of pinning at 96
  w.spaceCyber.cyberShield = 92;
  w.spaceCyber.lastCyberTick = w.tick; // skip incident roll to isolate natural decay
  TH26.SpaceCyber.stepMonthly(w, rng);
  assert(w.spaceCyber.cyberShield < 92, `R3-11: cyberShield decays realistically from 92 -> ${w.spaceCyber.cyberShield}`);
}

// 7. 10-Year Organic Multi-System Check + Bit-Exact Save/Load
{
  const w = TH26.createWorld(20260399);
  for (let d = 0; d < 3650; d++) TH26.stepDay(w);
  const jA = TH26.serializeWorld(w);
  const wReload = TH26.deserializeWorld(jA);
  const jB = TH26.serializeWorld(wReload);
  assert(jA === jB, 'Wave 3: Post-10Y Save/Load is 100% bit-exact (exactJson)');
  assert(w.parliament.senateBlockedBills > 0, `R1-12: Organic 10Y senateBlockedBills tracked (${w.parliament.senateBlockedBills})`);
  assert(w.spaceCyber.cyberShield < 95, `R3-11: 10Y cyberShield stays unpinned (${w.spaceCyber.cyberShield}/100)`);
  assert(!w.economy.corporations.some((c) => c.stockPrice !== undefined), 'R2-05/R4-11: Zero corp.stockPrice across 22 corps after 10Y');
  assert(w.society.media.viralHeat === undefined && w.economy.bondYield10Y === undefined, 'R1-12: Zero phantom viralHeat / bondYield10Y after 10Y');
}

console.log(`\n=== v1.0.3 WAVE 3 SUMMARY: ${passed} PASS / ${failed} FAIL ===`);
if (failed > 0) process.exit(1);
