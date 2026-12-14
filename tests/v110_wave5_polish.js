'use strict';
// ============================================================================
// tests/v110_wave5_polish.js — Wave 5 (v1.1.0) Final Realism, Localization & Polish Suite
// ============================================================================
const fs = require('fs');
const path = require('path');
const http = require('http');
const { spawn } = require('child_process');

const ROOT = path.resolve(__dirname, '..');
const ENGINE_DIR = path.join(ROOT, 'src', 'engine');
const engineFiles = fs.readdirSync(ENGINE_DIR).filter((f) => f.endsWith('.js'))
  .sort((a, b) => (parseInt(a, 10) || 0) - (parseInt(b, 10) || 0) || a.localeCompare(b));
for (const f of engineFiles) require(path.join(ENGINE_DIR, f));

const TH26 = globalThis.TH26;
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

async function run() {
  console.log('=== THAILAND 2026 v1.1.0 WAVE 5 FINAL POLISH & REALISM SUITE ===');

  const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');

  // 1. Version, BLOC_LABELS_TH RUS, safeColor strictness & Official Watchdog Titles
  assert(TH26.VERSION === '1.1.0' && pkg.version === '1.1.0', `Version bumped to 1.1.0 (TH26=${TH26.VERSION}, pkg=${pkg.version})`);
  assert(TH26.BLOC_LABELS_TH && TH26.BLOC_LABELS_TH.RUS === 'รัสเซีย', 'BLOC_LABELS_TH includes RUS -> รัสเซีย');
  assert(
    TH26.safeColor('#abc') === '#abc' &&
    TH26.safeColor('#abcd') === '#abcd' &&
    TH26.safeColor('#aabbcc') === '#aabbcc' &&
    TH26.safeColor('#aabbccdd') === '#aabbccdd' &&
    TH26.safeColor('#12345') === '#f59e0b' &&
    TH26.safeColor('#1234567') === '#f59e0b',
    'safeColor strictly accepts 3/4/6/8-digit hex and rejects 5/7-digit malformed hex'
  );

  const w0 = TH26.createWorld(20261100);
  const saoChief = w0.npcById[w0.corruption.watchdogs.find((x) => x.id === 'SAO').chiefId];
  const secChief = w0.npcById[w0.corruption.watchdogs.find((x) => x.id === 'SEC').chiefId];
  const amloChief = w0.npcById[w0.corruption.watchdogs.find((x) => x.id === 'AMLO').chiefId];
  const cdfNpc = w0.npcById[w0.pillars.brass.cdfId];
  assert(
    saoChief && saoChief.roleTitle === 'ผู้ว่าการ สตง.' &&
    secChief && secChief.roleTitle === 'เลขาธิการ ก.ล.ต.' &&
    amloChief && amloChief.roleTitle === 'เลขาธิการ ปปง.' &&
    cdfNpc && cdfNpc.roleTitle.includes('ผบ.ทสส.'),
    'Official Thai institutional titles unified (ผู้ว่าการ สตง., เลขาธิการ ก.ล.ต./ปปง., ผบ.ทสส.)'
  );

  // 2. Day-0 77-Province GPP matches National GDP * 1000 & all baseGppShare > 0
  const sumGpp0 = w0.provinces.reduce((s, p) => s + p.gppB, 0);
  const targetGdpB = w0.economy.gdpTrillionThb * 1000;
  const gppDiffPct = Math.abs(sumGpp0 - targetGdpB) / targetGdpB * 100;
  assert(
    gppDiffPct < 0.5 && w0.provinces.every((p) => typeof p.baseGppShare === 'number' && p.baseGppShare > 0),
    `Day-0 77-province GPP normalized to GDP (${sumGpp0.toFixed(1)}B vs ${targetGdpB.toFixed(1)}B, diff=${gppDiffPct.toFixed(3)}%)`
  );

  // 3. Sovereign AAA/AA+ unlock, Rating before Yield & Transient 12-month VAT CPI Shock
  const wSov = TH26.createWorld(20261105);
  wSov.sovereign.creditRating = 'AA+';
  wSov.sovereign.lastRatingTick = 30;
  wSov.tick = 120;
  wSov.economy.publicDebtPct = 39;
  wSov.economy.gdpGrowthPct = 5.5;
  wSov.economy.development = { infra: 90, industry: 90, education: 90, health: 90, climate: 90, fiscal: 92 };
  wSov.corruption.transparencyIndex = 86;
  wSov.parliament.govStability = 88;
  const rngSov = new TH26.SeededRNG(wSov.rngState);
  TH26.Sovereign.stepMonthly(wSov, rngSov);
  assert(
    wSov.sovereign.creditRating === 'AAA' &&
    wSov.sovereign.history[0] &&
    wSov.sovereign.history[0].rating === 'AAA' &&
    wSov.sovereign.history[0].yieldPct === wSov.sovereign.bondYield10YPct,
    `Sovereign AAA reachable & upgrade history logs post-upgrade yield (${wSov.sovereign.history[0] && wSov.sovereign.history[0].yieldPct}%)`
  );

  const rngVat = new TH26.SeededRNG(1234);
  TH26.Sovereign.setPolicyRegime(wSov, 'vatRatePct', 10, rngVat);
  const effShock = TH26.Sovereign.getEffects(wSov);
  for (let m = 0; m < 12; m++) TH26.Sovereign.stepMonthly(wSov, rngVat);
  const effPostVat = TH26.Sovereign.getEffects(wSov);
  assert(
    effShock.inflationOffset > effPostVat.inflationOffset && effPostVat.inflationOffset === 0,
    `VAT 10% inflation shock fades after 12 months (start=${effShock.inflationOffset}, after12m=${effPostVat.inflationOffset})`
  );

  // 4. NHSO Crunch drops liquidity even below 36% (zero sign inversion!)
  const wNhso = TH26.createWorld(20261110);
  wNhso.regulatorsState.welfare.nhsoHospitalLiquidity = 32.0;
  TH26.triggerNhsoHospitalCrunch(wNhso);
  assert(
    wNhso.regulatorsState.welfare.nhsoHospitalLiquidity < 32.0 &&
    wNhso.regulatorsState.welfare.nhsoHospitalLiquidity >= 22.0,
    `NHSO crunch strictly drops liquidity from 32.0% -> ${wNhso.regulatorsState.welfare.nhsoHospitalLiquidity}% (no sign inversion)`
  );

  // 5. All 6 SOEs react & FRUIT_EAST crop reacts to Rayong/Chanthaburi flood/drought
  const wCl = TH26.createWorld(20261115);
  wCl.provinceById.RYG.floodSeverity = 85;
  wCl.provinceById.CTI.droughtSeverity = 85;
  wCl.provinceById.TRT.floodSeverity = 85;
  const fruitBefore = wCl.clusters.crops.fruit.health;
  wCl.external.oilPriceUsd = 135;
  const oilSoeBefore = wCl.clusters.soes.find((s) => s.id === 'SOE_OIL').profitB;
  const rngCl = new TH26.SeededRNG(555);
  for (let m = 0; m < 6; m++) TH26.stepLivingClustersMonthly(wCl, rngCl);
  const oilSoeAfter = wCl.clusters.soes.find((s) => s.id === 'SOE_OIL').profitB;
  assert(wCl.clusters.crops.fruit.health < fruitBefore, `FRUIT_EAST disasters reduce fruit crop health (${fruitBefore} -> ${wCl.clusters.crops.fruit.health})`);
  assert(oilSoeAfter > oilSoeBefore, `SOE_OIL profits respond positively to high oil price (${oilSoeBefore} -> ${oilSoeAfter})`);

  // 6. Security gender-name alignment over 10-year simulation
  const wSec = TH26.createWorld(20261120);
  TH26.stepDays(wSec, 3650);
  const firstM = new Set([
    'ธนกร', 'ปรมินทร์', 'กิตติพงศ์', 'วรเชษฐ์', 'สุรศักดิ์', 'อภิวัฒน์', 'ณัฐพล', 'ชัชวาล',
    'พีรพัฒน์', 'ธีรภัทร', 'จักรพันธ์', 'สมเกียรติ', 'วิศรุต', 'ปกรณ์', 'ภาณุพงศ์', 'อนุชา',
    'รังสรรค์', 'เกียรติศักดิ์', 'ดนัย', 'ภูริภัทร', 'ศุภชัย', 'เอกราช', 'ประเสริฐ', 'นพดล',
    'วุฒิชัย', 'ไกรสร', 'ทรงพล', 'เมธา', 'พิเชษฐ์', 'ชาญณรงค์', 'ก้องเกียรติ', 'อัครเดช',
    'บดินทร์', 'สิรภพ', 'จิรศักดิ์', 'พงศกร', 'วีระพงษ์', 'สุพจน์', 'ทศพล', 'มานพ',
    'คเชนทร์', 'ชนาธิป', 'เจษฎา', 'ธวัชชัย', 'นิรันดร์', 'ปฐมพงศ์', 'พัชรพล', 'ภานุวัฒน์',
    'รณกร', 'วชิรวิทย์', 'ศรัณย์', 'สรวิชญ์', 'หฤษฎ์', 'อธิป', 'อิทธิพล', 'อุดมศักดิ์',
    'กรวิชญ์', 'ฉัตรชัย', 'ติณณภพ', 'นที', 'ปรเมศวร์', 'พชร', 'ภูวดล', 'สัณห์'
  ]);
  const secMismatches = wSec.npcs.filter((n) => n.roleType === 'SECURITY' && ((n.gender === 'M' && !firstM.has(n.name.split(' ')[0])) || (n.gender === 'F' && firstM.has(n.name.split(' ')[0]))));
  assert(secMismatches.length === 0, `Zero gender-name mismatches across SECURITY NPCs after 10Y (found ${secMismatches.length})`);

  // 7. SOFT_POWER_FUND oneTime, non-tycoon street protests, reachable CRACKDOWN & BLATANT_PURGE copy
  const spBill = TH26.BILL_CATALOG.find((b) => b.id === 'SOFT_POWER_FUND');
  assert(Boolean(spBill && spBill.oneTime === true), 'SOFT_POWER_FUND marked oneTime: true');

  const wProt = TH26.createWorld(20261125);
  wProt.society.groups.forEach((g) => { if (g.id === 'tycoon') g.approval = 20; else g.approval = 75; });
  for (let w = 0; w < 12; w++) TH26.stepDays(wProt, 7);
  assert(!wProt.society.activeProtests.some((p) => p.groupId === 'tycoon'), 'Tycoon group expresses caution via market/FDI, never spawns street protests');

  // Authoritarian PM crackdown test
  const wCr = TH26.createWorld(20261130);
  const crPm = wCr.npcById[wCr.parliament.pmNpcId];
  crPm.mind.redLines = [];
  crPm.mind.traits.aggression = 95;
  crPm.mind.traits.empathy = 10;
  crPm.mind.traits.caution = 10;
  crPm.mind.ideology6.authority = 90;
  crPm.mind.ideology6.social = -70;
  wCr.society.activeProtests = [{ id: 'PROT_T', startTick: 0, dateTh: '1 ม.ค. 2569', groupId: 'youth', groupName: 'คนรุ่นใหม่', provinceId: 'BKK', provinceName: 'กรุงเทพมหานคร', intensity: 90, daysActive: 14, responded: false }];
  TH26.stepCorruptionAndMediaWeekly(wCr, new TH26.SeededRNG(77));
  assert(wCr.chronicle.some((c) => c.title.includes('สลายการชุมนุม')), 'Authoritarian PM without crackdown red-line can choose CRACKDOWN under intense unrest');

  // NHSO/SSO fixed S2_C10 grade + No "ย้ายเนียนรอดศาล" on BLATANT_PURGE uphold check
  assert(
    w0.npcById[w0.regulatorsState.welfare.nhsoChiefId].civilGrade.key === 'S2_C10' &&
    w0.npcById[w0.regulatorsState.welfare.ssoChiefId].civilGrade.key === 'S2_C10',
    'NHSO & SSO chiefs initialized at fixed S2_C10 grade matching rotation'
  );
  assert(
    wCr.chronicle.every((c) => !(c.title.includes('ย้ายเนียนรอดศาล') && c.detail.includes('สายตรง'))) &&
    TH26.runPoliticalTransferOrSideline.toString().includes('ยกฟ้องคดีย้ายฟ้าผ่า'),
    'Transfer court ruling cleanly separates lateral NEAT_SIDELINE vs BLATANT_PURGE chronicle wording'
  );

  // 8. Built HTML Localization & UI Polish checks
  assert(
    html.includes('ผบ.ทสส.') &&
    !html.includes('ผบ.สส.') &&
    html.includes('+30 วัน') &&
    html.includes('+1 ปี') &&
    !html.includes('ท่าอวกาศยานภาคใต้ (TH_SPACEPORT_SOUTH)') &&
    html.includes('อัตรากำไร') &&
    html.includes('renderSparkSvg'),
    'Built index.html includes localized Thai Chrome labels, ผบ.ทสส., profitMarginPct column & no raw TH_SPACEPORT_SOUTH leak'
  );

  // 9. dev_server.js GET/HEAD 200 & POST 405 smoke test
  const port = 4179;
  const srvProc = spawn(process.execPath, [path.join(ROOT, 'tools', 'dev_server.js')], {
    env: Object.assign({}, process.env, { PORT: String(port), HOST: '127.0.0.1' }),
    stdio: ['ignore', 'pipe', 'pipe']
  });
  await new Promise((resolve) => {
    let settled = false;
    srvProc.stdout.on('data', (d) => { if (!settled && String(d).includes('running')) { settled = true; resolve(); } });
    setTimeout(() => { if (!settled) { settled = true; resolve(); } }, 2000);
  });
  const reqStatus = (method) => new Promise((resolve) => {
    const rq = http.request({ host: '127.0.0.1', port, path: '/', method }, (res) => {
      res.resume();
      res.on('end', () => resolve(res.statusCode));
    });
    rq.on('error', () => resolve(0));
    rq.end();
  });
  const getSt = await reqStatus('GET');
  const headSt = await reqStatus('HEAD');
  const postSt = await reqStatus('POST');
  srvProc.kill('SIGTERM');
  assert(getSt === 200 && headSt === 200 && postSt === 405, `dev_server.js enforces HTTP GET=200 (${getSt}), HEAD=200 (${headSt}), POST=405 (${postSt})`);

  // 10. Bit-Exact Save/Load Determinism after Wave 5
  const wA = TH26.createWorld(20261199);
  TH26.stepDays(wA, 365);
  const wB = TH26.deserializeWorld(TH26.serializeWorld(wA));
  TH26.stepDays(wA, 365);
  TH26.stepDays(wB, 365);
  assert(TH26.serializeWorld(wA) === TH26.serializeWorld(wB), 'Save/Load +365d bit-exact determinism preserved in v1.1.0');

  console.log(`\n=== WAVE 5 SUMMARY: ${passed} passed, ${failed} failed ===`);
  if (failed > 0) process.exit(1);
}

run().catch((err) => {
  console.error('Wave 5 test error:', err);
  process.exit(1);
});
