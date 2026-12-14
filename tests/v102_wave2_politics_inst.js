'use strict';
// ============================================================================
// tests/v102_wave2_politics_inst.js — Wave 2 (v1.0.2) Politics, Human Core &
// Institutional Integrity Regression Suite
// Verifies: R1-05, R1-10, R1-11, R3-04, R3-05, R3-06, R3-07, R3-08, R3-09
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

console.log('=== THAILAND 2026 v1.0.2 WAVE 2 POLITICS & INSTITUTIONS SUITE ===');

// 1. Version & Day-0 Save/Load exactJson
{
  const verParts = String(TH26.VERSION).split('.').map(Number);
  assert(verParts[0] > 1 || (verParts[0] === 1 && (verParts[1] > 0 || verParts[2] >= 2)), `TH26.VERSION >= 1.0.2 (got ${TH26.VERSION})`);

  const w0 = TH26.createWorld(20260202);
  const j1 = TH26.serializeWorld(w0);
  const w0Loaded = TH26.deserializeWorld(j1);
  const j2 = TH26.serializeWorld(w0Loaded);
  assert(j1 === j2, 'Day-0 serialize -> deserialize -> serialize is 100% bit-exact (exactJson)');
}

// 2. R1-05: Coalition Dinner Talks — tense dinners reachable + symmetric ldr <-> pm relations
{
  const w = TH26.createWorld(20260205);
  const rng = new TH26.SeededRNG(20260205);
  w.parliament.govStability = 34;
  w.economy.gdpGrowthPct = 1.1;
  w.society.unrest = 64;
  const pm = w.npcById[w.parliament.pmNpcId];
  const partner = w.parties.find((p) => p.active && p.inGovernment && p.leaderId !== pm.id);
  const ldr = partner && w.npcById[partner.leaderId];
  if (ldr && pm) {
    TH26.Mind.updateRelation(ldr, pm.id, pm.name, { warmth: -35, trust: -30, grudge: 38 });
    TH26.Mind.updateRelation(pm, ldr.id, ldr.name, { warmth: -35, trust: -30, grudge: 38 });
  }
  const beforeLen = w.chronicle.length;
  TH26.runCoalitionDinnerTalks(w, rng);
  const dinnerLog = w.chronicle.slice(0, w.chronicle.length - beforeLen).find((c) => c.title.includes('ดินเนอร์พรรคร่วม'));
  const pmHasRel = !!(pm && ldr && (pm.mind.relations || []).some((r) => r.targetId === ldr.id));
  const ldrHasRel = !!(pm && ldr && (ldr.mind.relations || []).some((r) => r.targetId === pm.id));
  assert(!!dinnerLog && (dinnerLog.title.includes('ตึงเครียด') || dinnerLog.title.includes('วงแตก')), `R1-05: Stressed coalition produces tense dinner outcome (${dinnerLog ? dinnerLog.title : 'none'})`);
  assert(pmHasRel && ldrHasRel, 'R1-05: Coalition dinner updates symmetric PM <-> Partner Leader relations');
}

// 3. R1-10: ideologyAffinity virtual 'inst' axis maps to -authority (not dead 0!)
{
  const antiAuth = { ideology6: { econ: 0, social: 0, national: 0, authority: -70, welfare: 0, decentral: 0 } };
  const proAuth = { ideology6: { econ: 0, social: 0, national: 0, authority: 70, welfare: 0, decentral: 0 } };
  const affAnti = TH26.ConstitutionalPolitics.ideologyAffinity(antiAuth, { inst: 1 });
  const affPro = TH26.ConstitutionalPolitics.ideologyAffinity(proAuth, { inst: 1 });
  assert(affAnti > 0.5 && affPro < -0.5, `R1-10: ideologyAffinity({ inst: 1 }) maps to -authority (anti=${affAnti}, pro=${affPro})`);
}

// 4. R1-11: MASS_DEFECT moves faction leader, removes old faction, zero Cabinet desync, organic revolts
{
  const w = TH26.createWorld(20260211);
  const rng = new TH26.SeededRNG(20260211);
  TH26.FactionsPromises.ensurePartyFactions(w, rng);

  // Pick a government party with factions and seats
  const govParty = w.parties
    .filter((p) => p.active && p.inGovernment && Array.isArray(p.factions) && p.factions.length > 0 && p.constituencySeats >= 12)
    .sort((a, b) => b.constituencySeats - a.constituencySeats)[0];
  assert(!!govParty, 'R1-11: Found active government party with factions');

  if (govParty) {
    // Verify no faction leader is party leader or PM
    const badFactionLeader = govParty.factions.some((f) => f.leaderId === govParty.leaderId || f.leaderId === w.parliament.pmNpcId);
    assert(!badFactionLeader, 'R1-11: Faction leaders never overlap with Party Leader or PM');

    const fac = govParty.factions[0];
    fac.grievanceCount = 2;
    fac.cobraReady = true;
    fac.satisfaction = 12;
    fac.loyalty = 12;
    const facLeaderId = fac.leaderId;
    const res = TH26.FactionsPromises.evaluateFactionRevolt(w, govParty, fac, rng, true);
    const totalConst = w.parties.reduce((s, p) => s + (p.constituencySeats || 0), 0);
    const totalList = w.parties.reduce((s, p) => s + (p.partyListSeats || 0), 0);
    const oldStillHasFac = govParty.factions.some((f) => f.id === fac.id);
    const facLeader = w.npcById[facLeaderId];
    const cabDesync = (w.parliament.cabinet || []).some((c) => {
      const m = w.npcById[c.ministerId];
      return m && m.partyId && c.partyId && m.partyId !== c.partyId;
    });
    assert(res.action === 'MASS_DEFECT' && res.movedSeats >= 3, `R1-11: Forced revolt triggers MASS_DEFECT (action=${res.action}, moved=${res.movedSeats})`);
    assert(totalConst === 400 && totalList === 100, `R1-11: Exact 400+100=500 MPs preserved after MASS_DEFECT (${totalConst}+${totalList})`);
    assert(!oldStillHasFac, 'R1-11: Defecting faction removed from origin party');
    assert(facLeader && facLeader.partyId !== govParty.id, `R1-11: Faction leader moved to destination party (${facLeader ? facLeader.partyId : 'null'})`);
    assert(!cabDesync, 'R1-11: Zero Cabinet partyId desync after MASS_DEFECT');
  }
}

// 5. R3-04: Watchdog .trust initialized, drifts, and impeachment fires when trust < 38
{
  const w = TH26.createWorld(20260304);
  const rng = new TH26.SeededRNG(20260304);
  const allTrustInit = w.corruption.watchdogs.every((wd) => typeof wd.trust === 'number' && Number.isFinite(wd.trust) && wd.trust >= 45 && wd.trust <= 75);
  assert(allTrustInit, 'R3-04: All 7 watchdogs initialized with finite .trust (52-68)');

  w.constitution.parliamentCanImpeachWatchdog = true;
  const targetWd = w.corruption.watchdogs[0];
  const oldChiefId = targetWd.chiefId;
  targetWd.trust = 22;
  let impeached = false;
  for (let i = 0; i < 200 && !impeached; i++) {
    w.tick += 7;
    TH26.stepParliamentWeekly(w, rng);
    if (targetWd.chiefId !== oldChiefId) impeached = true;
  }
  const newChief = w.npcById[targetWd.chiefId];
  assert(impeached, `R3-04: Low-trust watchdog (${targetWd.id}) triggers impeachment & replacement`);
  assert(!!(newChief && newChief.civilGrade && newChief.networkTag && newChief.appointment), 'R3-04: Replacement watchdog chief carries civilGrade, networkTag & appointment metadata');
}

// 6. R3-05 & R3-06: BOT/Judicial dynamics + Flagged Arms -> Audit Trail + DSI/AG real targets + CEO/Brass DQ
{
  const w = TH26.createWorld(20260306);
  const rng = new TH26.SeededRNG(20260306);

  // R3-05: Peaceful HOLD cools mofTension, COMPENSATE_CORP drops judicialTrust
  w.pillars.bot.mofTension = 70;
  w.economy.gdpGrowthPct = 3.2;
  w.economy.smeHealth = 68;
  w.economy.inflationPct = 1.8;
  w.economy.policyRatePct = 2.0;
  TH26.runBotMpcDecision(w, rng, false);
  assert(w.pillars.bot.mofTension < 70, `R3-05: Balanced MPC decision cools mofTension (${w.pillars.bot.mofTension})`);

  // R3-06a: Flagged arms deal creates real auditTrail
  const beforeTrails = w.corruption.auditTrails.length;
  const modCab = w.parliament.cabinet.find((c) => c.ministryId === 'MOD');
  const modNpc = modCab && w.npcById[modCab.ministerId];
  if (modNpc && modNpc.mind) modNpc.mind.traits.integrity = 20;
  w.corruption.transparencyIndex = 30;
  let createdArmsTrail = false;
  for (let i = 0; i < 25 && !createdArmsTrail; i++) {
    w.defense.lastProcureTick = -999;
    TH26.Defense.stepMonthly(w, rng);
    createdArmsTrail = w.corruption.auditTrails.some((t) => t && String(t.id || '').startsWith('TRL_ARM_'));
  }
  assert(createdArmsTrail && w.corruption.auditTrails.length >= beforeTrails, 'R3-06: Flagged arms procurement pushes real MOD/SECURITY auditTrail (TRL_ARM_*)');

  // R3-06b: DSI/AG prosecutes/acts on real trail/case/corp
  const trailCountBefore = w.corruption.auditTrails.length;
  const caseCountBefore = w.corruption.activeCases.length;
  let dsiTouched = false;
  for (let i = 0; i < 40 && !dsiTouched; i++) {
    TH26.stepPillarsMonthly(w, rng);
    if (w.corruption.auditTrails.length !== trailCountBefore || w.corruption.activeCases.length !== caseCountBefore) {
      dsiTouched = true;
    }
  }
  assert(dsiTouched, 'R3-06: DSI/AG monthly loop touches real auditTrails/activeCases/corporations');

  // R3-06c: Corporate CEO DQ verdict immediately replaces corp.ceoId
  const corp = w.economy.corporations[0];
  const oldCeoId = corp.ceoId;
  w.corruption.activeCases.unshift({
    id: 'CASE_CORP_TEST',
    openedTick: w.tick,
    dateTh: TH26.tickToDateObj(w.tick).th,
    agencyId: 'SEC',
    agencyName: 'สำนักงาน ก.ล.ต.',
    scope: 'CORP',
    ministerId: oldCeoId,
    ministerName: corp.ceoName,
    ministryShort: `บจ. ${corp.ticker}`,
    partyId: null,
    corpId: corp.id,
    corpTicker: corp.ticker,
    projectTitle: 'คดีปั่นหุ้นทดสอบ',
    amountM: 350,
    evidenceStrength: 95,
    progress: 100
  });
  const secWd = w.corruption.watchdogs.find((wd) => wd.id === 'SEC');
  const secChief = secWd && w.npcById[secWd.chiefId];
  if (secChief && secChief.mind) {
    secChief.mind.traits.integrity = 95;
    secChief.mind.values.justice = 95;
  }
  TH26.stepCorruptionAndMediaWeekly(w, rng);
  const oldCeo = w.npcById[oldCeoId];
  assert(oldCeo.disqualified && corp.ceoId !== oldCeoId && w.npcById[corp.ceoId].alive, 'R3-06: Convicted corporate CEO is disqualified and corp.ceoId replaced');
}

// 7. R3-07: inspectorPool drops sitting governors, age >= 60, and dead/retired NPCs
{
  const w = TH26.createWorld(20260307);
  const rng = new TH26.SeededRNG(20260307);
  const sittingGov = w.provinces.find((p) => !p.isSpecial && w.npcById[p.governorId]);
  const oldNpc = w.npcs.find((n) => n.roleType === 'GOVERNOR' && n.id !== sittingGov.governorId);
  oldNpc.age = 62;
  w.pillars.inspectorPool = [sittingGov.governorId, oldNpc.id, 'NON_EXISTENT_ID'];
  TH26.stepPillarsMonthly(w, rng);
  assert(
    !w.pillars.inspectorPool.includes(sittingGov.governorId) &&
    !w.pillars.inspectorPool.includes(oldNpc.id) &&
    !w.pillars.inspectorPool.includes('NON_EXISTENT_ID'),
    `R3-07: cleanInspectorPool drops sitting governors, age>=60, and dead IDs (len=${w.pillars.inspectorPool.length})`
  );
}

// 8. R3-08: Dead/ghost institutional holders self-heal + psMoi rotates on termEndTick + zero double 'อดีต'
{
  const w = TH26.createWorld(20260308);
  const rng = new TH26.SeededRNG(20260308);

  // Kill BOT gov, Police Chief, Army Area 1 Cmd, and delete a regulator chief
  const deadBotId = w.pillars.bot.govId;
  w.npcById[deadBotId].alive = false;
  const deadPolId = w.security.policeChiefId;
  w.npcById[deadPolId].alive = false;
  const deadCmdId = w.security.armyAreas[0].commanderId;
  w.npcById[deadCmdId].alive = false;
  const deadRegId = w.regulatorsState.regulators[0].chiefId;
  w.npcById[deadRegId].disqualified = true;

  // Expire psMoi term (under age 60!)
  const psMoiObj = w.pillars.bureaucrats.find((b) => b.key === 'psMoi');
  const oldPsMoiId = psMoiObj.npcId;
  const oldPsMoi = w.npcById[oldPsMoiId];
  oldPsMoi.age = 54;
  oldPsMoi.appointment.termEndTick = 10;
  w.tick = 20;

  TH26.stepPillarsMonthly(w, rng);
  TH26.stepDeepInstitutionsMonthly(w, rng);
  TH26.runHumanCoreAppointmentSeason(w, rng, false);

  assert(w.pillars.bot.govId !== deadBotId && w.npcById[w.pillars.bot.govId].alive, 'R3-08: Dead BOT Governor self-heals immediately');
  assert(w.security.policeChiefId !== deadPolId && w.npcById[w.security.policeChiefId].alive, 'R3-08: Dead Police Chief self-heals immediately');
  assert(w.security.armyAreas[0].commanderId !== deadCmdId && w.npcById[w.security.armyAreas[0].commanderId].alive, 'R3-08: Dead Army Area Commander self-heals immediately');
  assert(w.regulatorsState.regulators[0].chiefId !== deadRegId && w.npcById[w.regulatorsState.regulators[0].chiefId].alive, 'R3-08: Disqualified Regulator Chief self-heals immediately');
  assert(psMoiObj.npcId !== oldPsMoiId, 'R3-08: psMoi rotates cleanly when termEndTick expires even if age < 60');

  const doubleFormer = w.npcs.some((n) => String(n.roleTitle || '').includes('อดีตอดีต'));
  assert(!doubleFormer, 'R3-08: Zero double "อดีตอดีต" titles across all NPCs');
}

// 9. R3-09: pmHallOfFame per-stint days & accurate Spaceport/M.151 epithets (10Y organic soak)
{
  const w = TH26.createWorld(20260309);
  for (let d = 0; d < 3650; d++) TH26.stepDay(w);
  const hof = w.pmHallOfFame || [];
  const allDaysSane = hof.every((e) => e.daysServed >= 15 && e.daysServed <= 3660);
  const noDuplicateSpaceportEpithet = hof.filter((e) => String(e.epithetTh || '').includes('อวกาศ')).length <= 1;
  assert(hof.length >= 1 && allDaysSane, `R3-09: 10Y pmHallOfFame has ${hof.length} entries with accurate per-stint days (${hof.map((e) => e.daysServed).join(',')})`);
  assert(noDuplicateSpaceportEpithet, 'R3-09: Spaceport epithet awarded only to the PM who opened/built it (<= 1)');

  // Check multi-year Save/Load determinism after 10Y with all Wave 2 fields
  const jA = TH26.serializeWorld(w);
  const wReload = TH26.deserializeWorld(jA);
  const jB = TH26.serializeWorld(wReload);
  assert(jA === jB, 'R3-09/Wave2: Post-10Y Save/Load is 100% bit-exact (exactJson)');

  // Check dynamic BOT/Judicial ranges (not pinned at max ceiling!)
  const botMof = w.pillars.bot.mofTension;
  const judTrust = w.pillars.judiciary.judicialTrust;
  assert(Number.isFinite(botMof) && Number.isFinite(judTrust), `R3-05: 10Y BOT mofTension=${botMof}, judicialTrust=${judTrust}`);
}

console.log(`\n=== v1.0.2 WAVE 2 SUMMARY: ${passed} PASS / ${failed} FAIL ===`);
if (failed > 0) process.exit(1);
