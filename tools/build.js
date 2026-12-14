// tools/build.js — Compiles src/engine/*.js + src/ui.js into standalone offline index.html
'use strict';

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const ROOT = path.resolve(__dirname, '..');
const ENGINE_DIR = path.join(ROOT, 'src', 'engine');
const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
const APP_VER = String(pkg.version || '1.0.1');
const engineFiles = fs.readdirSync(ENGINE_DIR).filter((f) => f.endsWith('.js')).sort();

function escapeInlineScript(code) {
  return code
    .replace(/\r\n/g, '\n')
    .replace(/<\/script/gi, '<\\/script')
    .replace(/<!--/g, '<\\!--');
}

function sha256Source(text) {
  return "'sha256-" + crypto.createHash('sha256').update(text, 'utf8').digest('base64') + "'";
}

const engineBundle = escapeInlineScript(
  engineFiles
    .map((f) => `/* === ${f} === */\n` + fs.readFileSync(path.join(ENGINE_DIR, f), 'utf8'))
    .join('\n\n')
);
const uiCode = escapeInlineScript(fs.readFileSync(path.join(ROOT, 'src', 'ui.js'), 'utf8'));
const engineScriptBody = `\n${engineBundle}\n`;
const uiScriptBody = `\n${uiCode}\n`;
const cspContent = [
  "default-src 'none'",
  `script-src ${sha256Source(engineScriptBody)} ${sha256Source(uiScriptBody)}`,
  "style-src 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self' data:",
  "connect-src 'none'",
  "object-src 'none'",
  "base-uri 'none'",
  "form-action 'none'"
].join('; ');

const html = `<!DOCTYPE html>
<html lang="th">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<meta http-equiv="Content-Security-Policy" content="${cspContent}" />
<title>THAILAND 2026 — Living Nation Sandbox (v${APP_VER})</title>
<style>
  /* Warm Dark Gold/Amber Observer Theme (Inspired by Sonnet + TH26 Deep Sandbox) */
  :root {
    --bg:#0d0b08; --panel:#16120c; --card:#1f1911; --card2:#261f15;
    --border:#382e20; --text:#f5efe4; --muted:#a69880;
    --gold:#f59e0b; --gold-hi:#fbbf24; --accent:#38bdf8;
    --pos:#34d399; --neg:#f87171;
  }
  * { box-sizing:border-box; }
  body { margin:0; font-family:system-ui,-apple-system,"Sarabun","Noto Sans Thai",sans-serif; background:var(--bg); color:var(--text); font-size:13px; line-height:1.45; }
  a { color:var(--gold-hi); text-decoration:none; }
  a:hover { text-decoration:underline; }
  header { position:sticky; top:0; z-index:25; background:rgba(17,14,10,0.96); border-bottom:1px solid var(--border); padding:8px 10px; backdrop-filter:blur(8px); }
  .hdr-top { display:flex; flex-wrap:wrap; align-items:center; justify-content:space-between; gap:8px; max-width:1480px; margin:0 auto; }
  .brand { display:flex; flex-wrap:wrap; align-items:center; gap:7px; font-weight:800; font-size:14px; color:var(--gold-hi); }
  .logo { background:linear-gradient(135deg,#d97706,#f59e0b); padding:3px 7px; border-radius:6px; font-size:11px; color:#110d07; font-weight:800; }
  .time-bar { display:flex; flex-wrap:wrap; align-items:center; gap:4px; }
  .btn, .btn-sm, .nav-btn, .btn-act { border:1px solid var(--border); background:var(--card); color:var(--text); border-radius:7px; cursor:pointer; font-size:12px; padding:5px 9px; transition:background .15s, border-color .15s; }
  .btn:hover, .btn-sm:hover, .nav-btn:hover, .btn-act:hover { background:var(--card2); border-color:#574832; }
  .btn:disabled, .btn-sm:disabled, .btn-act:disabled { opacity:0.45; cursor:not-allowed; pointer-events:none; }
  .btn-play { background:linear-gradient(135deg,#d97706,#f59e0b); border-color:#fbbf24; color:#110d07; font-weight:800; }
  .btn.active, .btn-sm.active, .nav-btn.active { background:var(--gold); border-color:var(--gold-hi); color:#110d07; font-weight:800; }
  .watch-star { min-width:32px; min-height:32px; padding:2px 6px; display:inline-flex; align-items:center; justify-content:center; flex-shrink:0; }
  .arms-row-btn { flex-shrink:0; }
  .hdr-stats { display:flex; flex-wrap:wrap; gap:10px; font-size:12px; color:var(--muted); margin-top:6px; max-width:1480px; margin-left:auto; margin-right:auto; }
  .nav-bar { display:flex; flex-wrap:wrap; gap:5px; padding:8px 10px; background:#120f0a; border-bottom:1px solid var(--border); max-width:1480px; margin:0 auto; }
  main { max-width:1480px; margin:0 auto; padding:10px; }
  .card { background:var(--panel); border:1px solid var(--border); border-radius:11px; padding:12px; min-width:0; max-width:100%; }
  .grid-map { display:grid; grid-template-columns:minmax(0, 560px) minmax(0, 1fr); gap:12px; align-items:start; }
  .grid-2 { display:grid; grid-template-columns:minmax(0, 1fr) minmax(0, 1fr); gap:12px; }
  @media (max-width: 900px) { .grid-map, .grid-2, .soc-layout, .news-grid { grid-template-columns:1fr; } }
  .npc-filter-row { display:flex; flex-wrap:wrap; gap:5px; align-items:center; }
  .npc-filter-row #inpNpcSearch { flex:1 1 140px; min-width:0; }
  .npc-filter-row #selNpcRole { flex:1 1 120px; min-width:0; max-width:100%; }
  .toolbar { display:flex; flex-wrap:wrap; justify-content:space-between; align-items:center; gap:6px; margin-bottom:8px; }
  .kpi-row { display:grid; grid-template-columns:repeat(auto-fit,minmax(130px,1fr)); gap:8px; margin-bottom:10px; }
  .kpi-4grid { display:grid; grid-template-columns:repeat(2, 1fr); gap:8px; margin-bottom:10px; }
  @media (min-width: 900px) { .kpi-4grid { grid-template-columns:repeat(4, 1fr); } }
  .kpi { background:var(--card); border:1px solid var(--border); border-radius:9px; padding:9px 10px; min-width:0; }
  .kpi-l { font-size:11px; color:var(--muted); }
  .kpi-v { font-size:15px; font-weight:800; margin-top:2px; color:var(--text); }
  .subbox { background:var(--card); border:1px solid var(--border); border-radius:9px; padding:9px 11px; margin-bottom:8px; min-width:0; }
  .alert-box { background:rgba(239,68,68,0.14); border:1px solid #ef4444; border-radius:9px; padding:10px; margin-bottom:10px; min-width:0; }
  .table-wrap { overflow-x:auto; max-height:430px; overflow-y:auto; }
  table { width:100%; border-collapse:collapse; font-size:12px; }
  th, td { text-align:left; padding:6px 8px; border-bottom:1px solid var(--border); }
  th { position:sticky; top:0; background:var(--panel); color:var(--muted); font-weight:600; z-index:2; }
  .row-sel { background:rgba(245,158,11,0.16); }
  .dot { display:inline-block; width:9px; height:9px; border-radius:50%; margin-right:5px; vertical-align:middle; }
  .badge { display:inline-block; padding:2px 7px; border-radius:999px; font-size:11px; background:var(--card2); border:1px solid var(--border); color:var(--text); }
  .b-gov { background:rgba(16,185,129,0.18); border-color:#10b981; color:#6ee7b7; }
  .b-opp { background:rgba(249,115,22,0.18); border-color:#f97316; color:#fdba74; }
  .b-head { background:rgba(245,158,11,0.22); border-color:#f59e0b; color:#fde68a; font-weight:700; }
  .pos { color:var(--pos); } .neg { color:var(--neg); } .muted { color:var(--muted); }
  .legend-bar { display:flex; flex-wrap:wrap; gap:8px; margin-top:8px; font-size:11px; }
  .input-sm { background:#0a0806; border:1px solid var(--border); color:var(--text); border-radius:6px; padding:4px 8px; font-size:12px; }
  .bar-list { display:flex; flex-direction:column; gap:7px; }
  .bar-row { display:grid; grid-template-columns:155px 1fr 44px; align-items:center; gap:8px; font-size:12px; }
  .bar-bg { background:#0a0806; height:10px; border-radius:999px; overflow:hidden; border:1px solid var(--border); }
  .bar-fg { background:linear-gradient(90deg,#d97706,#fbbf24); height:100%; border-radius:999px; }
  .spark-mini { width:100%; height:44px; display:block; margin-top:4px; }
  .sparkline { width:100%; height:96px; background:#0a0806; border-radius:8px; border:1px solid var(--border); }
  .btn-stack { display:flex; flex-direction:column; gap:8px; }
  .btn-act { text-align:left; padding:9px 11px; font-weight:600; }
  .pill-wrap { display:flex; flex-wrap:wrap; gap:6px; margin-top:6px; }
  .pill { display:inline-flex; align-items:center; gap:4px; padding:3px 9px; border-radius:999px; font-size:11px; background:var(--card2); border:1px solid var(--border); cursor:pointer; }
  .pill:hover { border-color:var(--gold); }
  .map-svg-wrap { position:relative; background:#0a0806; border-radius:9px; border:1px solid var(--border); overflow:hidden; }
  .map-svg { width:100%; height:auto; display:block; user-select:none; }
  .prov-node { cursor:pointer; transition:opacity .12s; }
  .prov-node:hover { opacity:0.85; }
  .cause-tag { font-size:11px; color:#fcd34d; margin-top:3px; opacity:0.9; }
  h2, h3, h4 { margin:0 0 8px 0; color:var(--text); }

  /* Living Thai Social Media & Newsroom Windows (v1.0.4) */
  .soc-layout { display:grid; grid-template-columns:minmax(0, 300px) minmax(0, 1fr); gap:12px; align-items:start; }
  .trend-item { background:var(--card); border:1px solid var(--border); border-radius:9px; padding:8px 10px; margin-bottom:7px; cursor:pointer; transition:border-color .15s, background .15s; }
  .trend-item:hover, .trend-item.active { border-color:var(--gold); background:var(--card2); }
  .trend-top { display:flex; justify-content:space-between; align-items:center; gap:6px; }
  .trend-tag { font-weight:800; color:var(--gold-hi); font-size:13px; }
  .social-card { background:var(--card); border:1px solid var(--border); border-radius:10px; padding:11px; margin-bottom:9px; }
  .social-head { display:flex; justify-content:space-between; align-items:flex-start; gap:8px; margin-bottom:6px; }
  .social-page { display:flex; align-items:center; gap:8px; min-width:0; }
  .social-avatar { width:34px; height:34px; border-radius:50%; background:var(--card2); border:1px solid var(--border); display:flex; align-items:center; justify-content:center; font-size:16px; flex-shrink:0; }
  .social-voices { background:#110e09; border-left:2px solid var(--gold); border-radius:0 7px 7px 0; padding:6px 9px; margin:7px 0; font-size:11.5px; color:#e5dccb; }
  .social-stats { display:flex; flex-wrap:wrap; gap:10px; font-size:11px; color:var(--muted); margin-top:6px; align-items:center; }
  .hashtag { display:inline-block; background:rgba(56,189,248,0.12); border:1px solid rgba(56,189,248,0.35); color:#7dd3fc; border-radius:999px; padding:1px 8px; font-size:11px; cursor:pointer; margin-right:4px; margin-top:3px; }
  .hashtag:hover { border-color:var(--gold); color:var(--gold-hi); }
  .source-strip { background:rgba(56,189,248,0.08); border:1px solid rgba(56,189,248,0.25); border-radius:7px; padding:5px 8px; font-size:11px; color:#bae6fd; margin-top:6px; }
  .impact-strip { background:rgba(52,211,153,0.08); border:1px solid rgba(52,211,153,0.28); border-radius:7px; padding:5px 8px; font-size:11px; color:#a7f3d0; margin-top:4px; }
  .news-ticker { background:linear-gradient(90deg, rgba(239,68,68,0.20), rgba(245,158,11,0.12)); border:1px solid rgba(239,68,68,0.55); border-radius:9px; padding:7px 11px; margin-bottom:10px; display:flex; align-items:center; gap:8px; flex-wrap:wrap; font-size:12px; }
  .news-hero { background:linear-gradient(135deg, #241b10, #19130b); border:1px solid var(--gold); border-radius:11px; padding:12px; margin-bottom:10px; }
  .news-grid { display:grid; grid-template-columns:minmax(0, 1fr) minmax(0, 1fr); gap:10px; }
  .news-card { background:var(--card); border:1px solid var(--border); border-radius:10px; padding:10px; display:flex; flex-direction:column; justify-content:space-between; }
  .news-meta { display:flex; flex-wrap:wrap; justify-content:space-between; align-items:center; gap:6px; font-size:11px; margin-bottom:5px; }
  .verify-ok { background:rgba(16,185,129,0.16); border-color:#10b981; color:#6ee7b7; }
  .verify-warn { background:rgba(245,158,11,0.18); border-color:#f59e0b; color:#fde68a; }
  .verify-fake { background:rgba(239,68,68,0.18); border-color:#ef4444; color:#fca5a5; }

  @media (max-width: 600px) {
    body { overflow-x:hidden; }
    header { position:static; padding:6px 8px; }
    .hdr-top { gap:6px; }
    .hdr-stats { gap:6px; font-size:11px; margin-top:4px; }
    main { padding:8px; }
    .card { padding:10px; }
    .btn, .btn-sm, .nav-btn { min-height:36px; padding:6px 10px; }
    .nav-bar { flex-wrap:nowrap; overflow-x:auto; -webkit-overflow-scrolling:touch; scrollbar-width:none; padding:6px 20px 6px 8px; mask-image:linear-gradient(to right,#000 90%,transparent 100%); -webkit-mask-image:linear-gradient(to right,#000 90%,transparent 100%); }
    .nav-bar::-webkit-scrollbar { display:none; }
    .nav-btn { flex:0 0 auto; white-space:nowrap; }
    .npc-filter-row { width:100%; }
    .bar-row { grid-template-columns:116px 1fr 44px; gap:6px; font-size:11px; }
  }
</style>
</head>
<body>
  <header>
    <div class="hdr-top">
      <div class="brand">
        <span class="logo">TH26</span>
        <span>THAILAND 2026</span>
        <span class="badge" id="hdrVer">v${APP_VER}</span>
        <span class="badge" id="hdrDate">1 ม.ค. 2569</span>
      </div>
      <div class="time-bar">
        <button class="btn btn-play" id="btnPlay">▶️ เล่น</button>
        <button class="btn active" id="btnSpd1">1x</button>
        <button class="btn" id="btnSpd5">5x</button>
        <button class="btn" id="btnSpd15">15x</button>
        <button class="btn" id="btnStep30">+30D</button>
        <button class="btn" id="btnStep365">+1Y</button>
        <button class="btn" id="btnAutoPause" title="พักอัตโนมัติเมื่อเกิดข่าวใหญ่ระดับพาดหัว">⏸️ พักข่าวใหญ่: ปิด</button>
        <input class="input-sm" id="inpSeed" style="width:88px" title="ใส่ Seed ตัวเลขหรือข้อความ" placeholder="Seed..." />
        <button class="btn" id="btnNewWorld" title="สร้างโลกปี 2026 ตาม Seed (หรือสุ่มใหม่)">🎲 สร้างโลก</button>
        <button class="btn" id="btnSave">💾 Save</button>
        <label class="btn" style="display:inline-block">📂 Load<input type="file" id="inpLoadFile" accept=".json" style="display:none" /></label>
      </div>
    </div>
    <div class="hdr-stats">
      <span id="hdrGov">รัฐบาล / ฝ่ายค้าน</span>
      <span id="hdrSet">SET</span>
      <span id="hdrApproval">ความพอใจ</span>
      <span id="hdrMedia">สื่อ/ข่าวปลอม</span>
    </div>
  </header>

  <nav class="nav-bar">
    <button class="nav-btn active" data-tab="map">🗺️ แผนที่ 77 จังหวัด</button>
    <button class="nav-btn" data-tab="parliament">🏛️ สภา &amp; ครม.</button>
    <button class="nav-btn" data-tab="elections">🗳️ เลือกตั้ง &amp; พรรค</button>
    <button class="nav-btn" data-tab="economy">📈 เศรษฐกิจ &amp; หุ้น</button>
    <button class="nav-btn" data-tab="clusters">🏭 คลัสเตอร์ &amp; พลังงาน</button>
    <button class="nav-btn" data-tab="society">👥 ประชาชน &amp; สื่อ</button>
    <button class="nav-btn" data-tab="security">🛡️ ความมั่นคง &amp; 4 ภาค</button>
    <button class="nav-btn" data-tab="pillars">⚖️ ตุลาการ &amp; แบงก์ชาติ</button>
    <button class="nav-btn" data-tab="regulators">🏛️ กำกับดูแล &amp; กองทุน</button>
    <button class="nav-btn" data-tab="corruption">🕵️ ทุจริต &amp; องค์กรอิสระ</button>
    <button class="nav-btn" data-tab="external">🌐 โลก &amp; ภัยพิบัติ</button>
    <button class="nav-btn" data-tab="npcs">👤 บุคคล &amp; ผ่าสมอง</button>
    <button class="nav-btn" data-tab="chronicle">📜 พงศาวดาร</button>
    <button class="nav-btn" data-tab="watchlist">👁️ Watchlist</button>
    <button class="nav-btn" data-tab="edit">✏️ Edit Hub</button>
  </nav>

  <main id="mainView"></main>

<script>${engineScriptBody}</script>
<script>${uiScriptBody}</script>
</body>
</html>
`;

fs.writeFileSync(path.join(ROOT, 'index.html'), html, 'utf8');
console.log(`Built index.html (${(Buffer.byteLength(html, 'utf8') / 1024).toFixed(1)} KB) from ${engineFiles.length} engine modules + ui.js`);
