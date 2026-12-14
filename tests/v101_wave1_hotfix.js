'use strict';
// ============================================================================
// tests/v101_wave1_hotfix.js — Wave 1 (v1.0.1) Emergency Hotfix & Hardening Suite
// Verifies R1-01/02/03/04/06/07/08/09/15/16, R2-01/02, R3-01/02/03, R4-07/09/16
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

console.log('=== THAILAND 2026 v1.0.1 WAVE 1 EMERGENCY HOTFIX & HARDENING SUITE ===');

// 1. Version & R4-07 Numeric Seed Determinism
const verParts = String(TH26.VERSION).split('.').map(Number);
assert(verParts[0] > 1 || (verParts[0] === 1 && (verParts[1] > 0 || verParts[2] >= 1)), `TH26.VERSION >= 1.0.1 (got ${TH26.VERSION})`);
assert(new TH26.SeededRNG('20269999').initialSeed === 20269999, 'R4-07: Numeric string seed "20269999" parses to exact uint32 20269999');
assert(new TH26.SeededRNG('siam2026').initialSeed === new TH26.SeededRNG('siam2026').initialSeed && new TH26.SeededRNG('siam2026').initialSeed !== 20260101, 'R4-07: Alphanumeric seed hashes deterministically');

// 2. R1-03: Day-0 Save -> Load bit-exact determinism (rngState uint32 wrap)
{
  const wA = TH26.createWorld(20261011);
  const saved0 = TH26.serializeWorld(wA);
  const wB = TH26.deserializeWorld(saved0);
  const resaved0 = TH26.serializeWorld(wB);
  assert(saved0 === resaved0, 'R1-03: Day-0 exactJson Save->Load identity preserved');
  TH26.stepDays(wA, 180);
  TH26.stepDays(wB, 180);
  assert(wA.rngState === wB.rngState && wA.economy.setIndex === wB.economy.setIndex && wA.economy.publicDebtPct === wB.economy.publicDebtPct,
    `R1-03: Day-0 Save->Load +180d bit-exact determinism (rng=${wA.rngState}, SET=${wA.economy.setIndex})`);
}

// 3. R1-01 & R1-06: Non-leader PM retirement & Leader PM retirement -> no Zombie PM + recorded in pmHallOfFame
{
  const w = TH26.createWorld(20261012);
  const rng = new TH26.SeededRNG(20261012);
  const leadParty = w.parties.find((p) => p.id === w.parliament.pmPartyId);
  const leaderPmId = w.parliament.pmNpcId;
  const leaderPm = w.npcById[leaderPmId];
  TH26.stepDays(w, 20);
  // 3a. Retiring leader PM must be replaced AND recorded in pmHallOfFame
  const hallBefore = (w.pmHallOfFame || []).length;
  // Force retirement via tickMindMonthly (age 105 guarantees retirement check triggers)
  leaderPm.age = 105;
  for (let i = 0; i < 60 && !leaderPm.retired; i++) {
    TH26.Mind.tickMindMonthly(w, rng);
  }
  const newPm1 = w.npcById[w.parliament.pmNpcId];
  assert(leaderPm.retired && w.parliament.pmNpcId !== leaderPmId && newPm1 && newPm1.alive && !newPm1.retired, 'R1-01/R1-06: Retiring leader PM replaced with live non-retired PM');
  assert((w.pmHallOfFame || []).length > hallBefore && w.pmHallOfFame.some((h) => h.npcId === leaderPmId),
    `R1-06: Retiring leader PM recorded in pmHallOfFame (len=${(w.pmHallOfFame || []).length})`);

  // 3b. Non-leader PM retirement (party leader != pmNpcId) must ALSO replace PM cleanly (no Zombie PM!)
  const otherMp = w.npcs.find((n) => n.alive && !n.retired && !n.disqualified && n.partyId === leadParty.id && n.id !== leadParty.leaderId && !TH26.isNonParliamentaryRole(w, n));
  if (otherMp) {
    w.parliament.pmNpcId = otherMp.id;
    otherMp.age = 105;
    for (let i = 0; i < 60 && !otherMp.retired; i++) {
      TH26.Mind.tickMindMonthly(w, rng);
    }
    const pmAfter = w.npcById[w.parliament.pmNpcId];
    assert(otherMp.retired && w.parliament.pmNpcId !== otherMp.id && pmAfter && pmAfter.alive && !pmAfter.retired,
      'R1-01: Retiring non-leader PM does not leave Zombie PM');
  } else {
    assert(false, 'R1-01: Could not find non-leader MP for test');
  }
}

// 4. R1-02: Election day replaces dead/retired/disqualified constituency MP even if same party wins
{
  const w = TH26.createWorld(20261013);
  const rng = new TH26.SeededRNG(20261013);
  const seat = w.constituencies[0];
  const oldMp = w.npcById[seat.mpId];
  const sameParty = w.parties.find((p) => p.id === seat.partyId);
  oldMp.disqualified = true;
  oldMp.roleTitle = 'ถูกตัดสิทธิ์ทางการเมือง';
  // Give same party overwhelming poll dominance so it wins seat[0] again
  w.parties.forEach((p) => { p.popularity = p.id === sameParty.id ? 92 : 1; p.fundsM = p.id === sameParty.id ? 900 : 1; });
  TH26.startElectionCampaign(w, rng, 'ทดสอบ R1-02', true);
  TH26.resolveElectionDay(w, rng);
  const newMp = w.npcById[seat.mpId];
  assert(seat.mpId !== oldMp.id && newMp && newMp.alive && !newMp.retired && !newMp.disqualified,
    'R1-02: Disqualified incumbent MP replaced even when same party retains seat');
  assert(!String(oldMp.roleTitle || '').includes('อดีต สส.'), 'R1-02: Disqualified MP roleTitle not overwritten with อดีต สส.');
}

// 5. R1-07 / R1-08 / R1-09: Non-parliamentary roles (Speaker/LOCAL_EXEC/PAO) & banned/term-limited NPCs blocked from PM & Cabinet
{
  const w = TH26.createWorld(20261014);
  const rng = new TH26.SeededRNG(20261014);
  const leadParty = w.parties.find((p) => p.id === w.parliament.pmPartyId);
  const origLeader = w.npcById[leadParty.leaderId];
  origLeader.ministerBanUntilTick = w.tick + 730;
  TH26.allocateCabinet(w, rng);
  const newPm = w.npcById[w.parliament.pmNpcId];
  assert(w.parliament.pmNpcId !== origLeader.id && newPm && !TH26.isNonParliamentaryRole(w, newPm),
    'R1-09: M.151 banned party leader cannot serve as PM');
  const houseSpkId = w.pillars && w.pillars.speakers && w.pillars.speakers.houseSpeakerId;
  const cabHasForbidden = w.parliament.cabinet.some((c) => {
    const n = w.npcById[c.ministerId];
    return !n || !n.alive || n.retired || n.disqualified || (n.ministerBanUntilTick && w.tick < n.ministerBanUntilTick) || (c.ministerId === houseSpkId) || TH26.isNonParliamentaryRole(w, n);
  });
  assert(!cabHasForbidden, 'R1-07/R1-08: Zero Speakers, LOCAL_EXEC, PAO, Governors, or banned NPCs in Cabinet');
}

// 6. R2-01 & R2-02: Unified debt accumulator (fractional megaproject/arms bumps accumulate; no silent 86% clamp cut)
{
  const w = TH26.createWorld(20261015);
  const rng = new TH26.SeededRNG(20261015);
  w.economy.publicDebtPct = 64.0;
  w.economy.pendingDebtDelta = 0;
  // Procure several arms systems whose individual bumps are < 0.05pp (previously truncated to 0.0!)
  const startDebt = w.economy.publicDebtPct + (w.economy.pendingDebtDelta || 0);
  TH26.Defense.procureSystem(w, 'ARM_GRIPEN_E', rng);
  TH26.Defense.procureSystem(w, 'ARM_F16_BLOCK70', rng);
  TH26.Defense.procureSystem(w, 'ARM_SUB_S26T', rng);
  const endDebt = w.economy.publicDebtPct + (w.economy.pendingDebtDelta || 0);
  assert(endDebt > startDebt + 0.05, `R2-01: Arms procurement genuinely increases public debt (${startDebt.toFixed(3)} -> ${endDebt.toFixed(3)})`);

  // Verify high debt (91.5%) is NOT silently truncated down to 86% by 11_living_economy_clusters
  w.economy.publicDebtPct = 91.5;
  w.economy.pendingDebtDelta = 0;
  TH26.stepLivingClustersMonthly(w, rng);
  assert(w.economy.publicDebtPct >= 90.0 && w.economy.publicDebtPct <= 95.0,
    `R2-02: High debt crisis (91.5%) survives clusters monthly step without 86% truncation (got ${w.economy.publicDebtPct}%)`);
}

// 7. R3-01: pushAuditTrailCapped evicts exposed tombstones instead of dropping new unexposed trails
{
  const w = TH26.createWorld(20261016);
  w.corruption.auditTrails = [];
  for (let i = 0; i < 35; i++) {
    w.corruption.auditTrails.push({ id: 'EXP_' + i, amountM: 500, exposed: true });
  }
  TH26.pushAuditTrailCapped(w, { id: 'FRESH_BIG', amountM: 99999, exposed: false });
  assert(w.corruption.auditTrails.length === 35 && w.corruption.auditTrails.some((t) => t.id === 'FRESH_BIG'),
    'R3-01: New unexposed audit trail survives when 35 exposed tombstones are present');
}

// 8. R3-02: Emergency Decree 90d cooldown, finite society.unrest, and reachable organic frontier skirmishes
{
  const w = TH26.createWorld(20261017);
  const rng = new TH26.SeededRNG(20261017);
  assert(Number.isFinite(w.society.unrest) && w.society.unrest === 18, `R3-02/R2-06: world.society.unrest initialized cleanly (${w.society.unrest})`);
  const ok1 = TH26.Defense.proclaimEmergencyDecree(w, rng, 'ทดสอบครั้งแรก');
  TH26.stepDays(w, 15); // 14d decree ends on day 14
  const ok2 = TH26.Defense.proclaimEmergencyDecree(w, rng, 'ทดสอบซ้ำใน 90 วัน');
  assert(ok1 === true && ok2 === false, `R3-02: 90-day Emergency Decree cooldown enforced (ok1=${ok1}, ok2=${ok2})`);
  assert(Number.isFinite(w.society.unrest), `R3-02: world.society.unrest remains finite after decree (${w.society.unrest})`);

  // Multi-seed 15Y check that organic frontier skirmishes actually trigger
  let skirmishSeeds = 0;
  for (const s of [20261021, 20261022, 20261023]) {
    const ws = TH26.createWorld(s);
    TH26.stepDays(ws, 365 * 15);
    if (ws.defense && ws.defense.lastSkirmishTick >= 0) skirmishSeeds++;
  }
  assert(skirmishSeeds >= 2, `R3-02: Frontier skirmishes organically reachable across seeds (${skirmishSeeds}/3 seeds triggered)`);
}

// 9. R1-04 / R1-16 / R3-03 / R4-09: Prototype Pollution, Partial Save Sub-Objects, & lastMpcMonth Self-Heal
{
  const w = TH26.createWorld(20261018);
  const raw = JSON.parse(TH26.serializeWorld(w));
  raw.pillars = {};
  raw.regulatorsState = {};
  raw.security = {};
  raw.defense = { frontiers: [null, {}, null], procurementLog: [null] };
  raw.spaceCyber = { cyberLog: [null] };
  raw.pmHallOfFame = [null, { npcId: 'NPC_1', name: '<script>x</script>', partyName: '<b>P</b>', epithetTh: '<img>E', daysServed: 120, endDateTh: '1 ม.ค. 2570' }];
  delete raw.society.media;
  delete raw.watchlist;
  delete raw.megaprojects;
  raw.chronicleSeq = 'bad';
  raw.constitution.charterName = '<svg onload=1>รัฐธรรมนูญ';
  const poisonedStr = JSON.stringify(raw).replace('{', '{"__proto__":{"polluted":true},');

  let survived = false;
  let loaded = null;
  try {
    loaded = TH26.deserializeWorld(poisonedStr);
    // Also poison lastMpcMonth to future value and verify self-heal on re-deserialize
    loaded.pillars.bot.lastMpcMonth = 999999;
    loaded = TH26.deserializeWorld(TH26.serializeWorld(loaded));
    TH26.stepDays(loaded, 95);
    survived = true;
  } catch (err) {
    console.error('  Partial save test crashed:', err);
  }
  assert(survived, 'R3-03/R1-04/R4-09: Poisoned partial save ({} pillars/regulators/security, missing media/watchlist/megaprojects, null elements) survives +95d');
  assert(!({}).polluted && !Object.prototype.polluted, 'R4-09: Prototype pollution blocked by JSON.parse reviver');
  assert(loaded && loaded.constitution && !loaded.constitution.charterName.includes('<'), 'R1-16: constitution.charterName sanitized cleanly');
  assert(loaded && loaded.pmHallOfFame.every((h) => h && !h.name.includes('<')), 'R3-03/R4-09: pmHallOfFame null entries filtered & XSS stripped');
  const dtNow = TH26.tickToDateObj(loaded.tick);
  const curMonthIdx = dtNow.year * 12 + dtNow.month;
  assert(loaded && loaded.pillars && loaded.pillars.bot && loaded.pillars.bot.lastMpcMonth <= curMonthIdx,
    `R3-03: Future lastMpcMonth clamped and MPC resumed (lastMpcMonth=${loaded.pillars.bot.lastMpcMonth}, cur=${curMonthIdx})`);
}

console.log(`=== v1.0.1 WAVE 1 RESULT: ${passed}/${passed + failed} PASS, ${failed} FAIL ===`);
if (failed > 0) process.exit(1);
