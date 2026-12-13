// ============================================================================
// ui.js — THAILAND 2026 v0.2.0 Mobile-First Observer UI & God-Sandbox
// Features: Warm Gold/Amber Theme, Interactive SVG 77-Province Map with BMR
// Zoom Inset + Hover Tooltips + บ้านใหญ่ Layer, 4-Sparkline KPI Grid,
// Focus-Preserving Partial Updates (fixes P1 #8), Strict XSS Escaping (fixes
// P1 #6), Autosave (localStorage), Auto-Pause on Headlines, Chronicle Tier
// Filter + "ทำไม?" Causal Trace, and Upgraded Edit Hub with Undo + Log.
// ============================================================================
(function (root) {
  'use strict';

  const TH26 = root.TH26;
  const esc = TH26.escapeHtml;
  const sColor = TH26.safeColor;
  const sId = TH26.safeId;
  const num = (v, fb = 0) => (TH26.safeNum ? TH26.safeNum(v, fb) : (Number.isFinite(Number(v)) ? Number(v) : fb));
  const pct = (v, fb = 0) => (TH26.safePct ? TH26.safePct(v, fb) : Math.max(0, Math.min(100, num(v, fb))));
  const fmtInt = (v, fb = 0) => Math.round(num(v, fb)).toLocaleString();
  const fmtFix = (v, d = 2, fb = 0) => num(v, fb).toFixed(d);
  const AUTOSAVE_KEY = 'TH26_AUTOSAVE_V020';

  const ARMY_AREA_TH = {
    ARMY1: 'กองทัพภาคที่ 1 (กลาง/ตะวันออก)',
    ARMY2: 'กองทัพภาคที่ 2 (อีสาน)',
    ARMY3: 'กองทัพภาคที่ 3 (เหนือ)',
    ARMY4: 'กองทัพภาคที่ 4 (ใต้)'
  };
  const CLUSTER_TH = {
    EEC: 'เขตเศรษฐกิจพิเศษ EEC',
    TOURISM_HUB: 'ศูนย์กลางท่องเที่ยวหลัก',
    FRUIT_EAST: 'คลัสเตอร์ผลไม้ตะวันออก',
    RUBBER_PALM: 'คลัสเตอร์ยางพารา-ปาล์มใต้',
    SUGARCANE_BELT: 'คลัสเตอร์อ้อย-น้ำตาล',
    RICE_GENERAL: 'เกษตรข้าวและเศรษฐกิจทั่วไป'
  };
  const TRAIT_LABELS_TH = {
    intelligence: 'สติปัญญา/วิเคราะห์',
    cunning: 'ไหวพริบ/เล่ห์เหลี่ยม',
    empathy: 'ความเห็นอกเห็นใจ',
    selfRegulation: 'การควบคุมตนเอง',
    socialAttunement: 'เข้าใจกระแสสังคม',
    ambition: 'ความทะเยอทะยาน',
    caution: 'ความรอบคอบ',
    integrity: 'ความซื่อสัตย์สุจริต',
    aggression: 'ความเด็ดขาด/แข็งกร้าว',
    loyaltyToOffice: 'ภักดีต่อสถาบัน/หน้าที่',
    reformDrive: 'แรงผลักดันปฏิรูป'
  };
  const DOMAIN_LABELS_TH = {
    LEGISLATION: 'เสนอกฎหมาย/สภา',
    OPPOSITION_STRATEGY: 'ยุทธศาสตร์ฝ่ายค้าน',
    COALITION_LOYALTY: 'ความภักดีพรรคร่วม',
    CLAN_DEFECTION: 'บ้านใหญ่ย้ายขั้ว',
    FLOOR_CROSS: 'งูเห่า/ย้ายพรรค',
    FISCAL_CEILING_70: 'วินัยการคลัง/เพดานหนี้',
    CORRUPTION: 'ทุจริต/ผลประโยชน์ทับซ้อน',
    LOCAL_PROCUREMENT: 'จัดซื้อจัดจ้างท้องถิ่น',
    WATCHDOG_VERDICT: 'วินิจฉัยองค์กรอิสระ',
    PROTEST_RESPONSE: 'รับมือการชุมนุม',
    DISASTER_RELIEF: 'บรรเทาสาธารณภัย',
    POLICE_RESHUFFLE: 'โผแต่งตั้งตำรวจ',
    MILITARY_RESHUFFLE: 'โผแต่งตั้งกองทัพ',
    GREY_CAPITAL_OP: 'ปราบทุนเทา/ชายแดน',
    FT_ELECTRICITY: 'เคาะค่าไฟ Ft',
    BOT_MPC_RATE: 'ดอกเบี้ยนโยบาย กนง.',
    ADMIN_COURT_RULING: 'คำพิพากษาศาลปกครอง',
    DSI_SPECIAL_CASE: 'คดีพิเศษ DSI',
    AG_PROSECUTION: 'สั่งฟ้องอัยการสูงสุด',
    POLITICAL_TRANSFER: 'โยกย้ายข้าราชการระดับสูง',
    APPEAL_UNFAIR_TRANSFER: 'ร้องเพิกถอนคำสั่งย้าย',
    ANTITRUST_MERGER: 'ชี้ขาดดีลควบรวมผูกขาด',
    APPOINT_PS_MOI: 'แต่งตั้งปลัด มท.',
    APPOINT_GOVERNORS: 'แต่งตั้งผู้ว่าฯ 76 จังหวัด',
    APPOINT_BOT_GOV: 'แต่งตั้งผู้ว่าฯ ธปท.',
    APPOINT_BOT_CHAIR: 'แต่งตั้งประธานบอร์ด ธปท.',
    APPOINT_DSI: 'แต่งตั้งอธิบดี DSI',
    APPOINT_CDF: 'แต่งตั้ง ผบ.สส.',
    APPOINT_NAVY: 'แต่งตั้ง ผบ.ทร.',
    APPOINT_AIR: 'แต่งตั้ง ผบ.ทอ.',
    APPOINT_NSC: 'แต่งตั้งเลขาฯ สมช.'
  };
  function formatDomainTh(domain) {
    const key = String(domain || '');
    if (DOMAIN_LABELS_TH[key]) return DOMAIN_LABELS_TH[key];
    if (key.startsWith('APPOINT_')) return 'แต่งตั้งโยกย้ายผู้บริหาร';
    return key || 'การตัดสินใจทั่วไป';
  }

  const state = {
    world: null,
    playing: false,
    speed: 1,
    timer: null,
    autoPauseHeadline: false,
    activeTab: 'map',
    mapLayer: 'party', // party | clan | approval | sme | flood | pm25
    mapZoom: 1,
    selectedProvinceId: 'BKK',
    selectedNpcId: null,
    npcSearch: '',
    npcRoleFilter: 'ALL',
    chronicleFilter: 'ALL',
    chronicleTier: 'ALL', // ALL | headline | major
    undoStack: []
  };

  function $(id) { return document.getElementById(id); }

  function init() {
    // Try restoring autosave cleanly
    let loaded = null;
    try {
      const saved = root.localStorage && root.localStorage.getItem(AUTOSAVE_KEY);
      if (saved) loaded = TH26.deserializeWorld(saved);
    } catch (_) { loaded = null; }

    state.world = loaded || TH26.createWorld(20260101);
    state.selectedNpcId = state.world.parliament.pmNpcId;
    if ($('inpSeed')) $('inpSeed').value = String(state.world.seed);
    bindGlobalControls();
    setSpeed(state.speed);
    renderAll(true);
  }

  function saveAutosave() {
    try {
      if (root.localStorage) {
        root.localStorage.setItem(AUTOSAVE_KEY, TH26.serializeWorld(state.world));
      }
    } catch (_) { /* ignore quota errors */ }
  }

  function bindGlobalControls() {
    $('btnPlay').onclick = togglePlay;
    $('btnSpd1').onclick = () => setSpeed(1);
    $('btnSpd5').onclick = () => setSpeed(5);
    $('btnSpd15').onclick = () => setSpeed(15);
    $('btnStep30').onclick = () => { stepSafe(30); saveAutosave(); renderAll(true); };
    $('btnStep365').onclick = () => { stepSafe(365); saveAutosave(); renderAll(true); };

    $('btnAutoPause').onclick = () => {
      state.autoPauseHeadline = !state.autoPauseHeadline;
      $('btnAutoPause').textContent = state.autoPauseHeadline ? '⏸️ พักข่าวใหญ่: เปิด' : '⏸️ พักข่าวใหญ่: ปิด';
      $('btnAutoPause').classList.toggle('active', state.autoPauseHeadline);
    };

    $('btnNewWorld').onclick = () => {
      if (!confirm('ต้องการสร้างโลกปี 2026 ใหม่ใช่ไหม? (ความคืบหน้าปัจจุบันจะถูกแทนที่)')) return;
      stopPlay();
      const rawSeed = ($('inpSeed') && $('inpSeed').value.trim()) || '';
      const nextSeed = rawSeed && rawSeed !== String(state.world.seed) ? rawSeed : ((Date.now() & 0xfffffff) ^ ((state.world.seed * 31) & 0xfffffff));
      state.world = TH26.createWorld(nextSeed);
      state.selectedProvinceId = 'BKK';
      state.selectedNpcId = state.world.parliament.pmNpcId;
      state.undoStack = [];
      if ($('inpSeed')) $('inpSeed').value = String(state.world.seed);
      saveAutosave();
      renderAll(true);
    };

    $('btnSave').onclick = () => {
      const blob = new Blob([TH26.serializeWorld(state.world)], { type: 'application/json' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `thailand2026_seed${state.world.seed}_day${state.world.tick}.json`;
      a.click();
    };

    $('inpLoadFile').onchange = (e) => {
      const f = e.target.files[0];
      if (!f) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          stopPlay();
          state.world = TH26.deserializeWorld(reader.result);
          state.undoStack = [];
          state.selectedNpcId = state.world.parliament.pmNpcId;
          if (!state.world.provinceById[state.selectedProvinceId]) state.selectedProvinceId = 'BKK';
          if ($('inpSeed')) $('inpSeed').value = String(state.world.seed);
          saveAutosave();
          renderAll(true);
        } catch (err) {
          alert('ไม่สามารถโหลดไฟล์เซฟได้: ' + err.message);
        } finally {
          e.target.value = '';
        }
      };
      reader.readAsText(f);
    };

    document.querySelectorAll('.nav-btn').forEach((btn) => {
      btn.onclick = () => {
        state.activeTab = btn.dataset.tab;
        document.querySelectorAll('.nav-btn').forEach((b) => b.classList.toggle('active', b === btn));
        renderAll(true);
      };
    });

    // Global delegated click handler for clickable NPCs, Provinces, Watchlist, and Map layers
    $('mainView').addEventListener('click', (e) => {
      const npcLink = e.target.closest('[data-npc]');
      if (npcLink) {
        e.preventDefault();
        state.selectedNpcId = sId(npcLink.dataset.npc);
        state.activeTab = 'npcs';
        document.querySelectorAll('.nav-btn').forEach((b) => b.classList.toggle('active', b.dataset.tab === 'npcs'));
        renderAll(true);
        return;
      }
      const provNode = e.target.closest('[data-prov]');
      if (provNode) {
        state.selectedProvinceId = sId(provNode.dataset.prov);
        if (state.activeTab !== 'map') {
          state.activeTab = 'map';
          document.querySelectorAll('.nav-btn').forEach((b) => b.classList.toggle('active', b.dataset.tab === 'map'));
        }
        renderAll(true);
        return;
      }
      const layerBtn = e.target.closest('[data-layer]');
      if (layerBtn) {
        state.mapLayer = layerBtn.dataset.layer;
        renderAll(true);
        return;
      }
      const watchBtn = e.target.closest('[data-watch-npc]');
      if (watchBtn) {
        toggleWatch('npcIds', sId(watchBtn.dataset.watchNpc));
        renderAll(true);
        return;
      }
      const watchProvBtn = e.target.closest('[data-watch-prov]');
      if (watchProvBtn) {
        toggleWatch('provinceIds', sId(watchProvBtn.dataset.watchProv));
        renderAll(true);
        return;
      }
    });
  }

  function stepSafe(days) {
    try {
      const prevHeadTick = state.world.lastHeadlineTick;
      TH26.stepDays(state.world, days);
      if (state.autoPauseHeadline && state.playing && state.world.lastHeadlineTick > prevHeadTick) {
        stopPlay();
      }
    } catch (err) {
      stopPlay();
      alert('หยุดการจำลองอัตโนมัติเนื่องจากพบข้อผิดพลาด: ' + err.message);
    }
  }

  function toggleWatch(listKey, id) {
    const arr = state.world.watchlist[listKey];
    const idx = arr.indexOf(id);
    if (idx >= 0) arr.splice(idx, 1);
    else arr.push(id);
  }

  function togglePlay() {
    if (state.playing) stopPlay();
    else startPlay();
  }

  function startPlay() {
    state.playing = true;
    $('btnPlay').textContent = '⏸️ พัก';
    clearInterval(state.timer);
    state.timer = setInterval(() => {
      stepSafe(state.speed);
      if (state.world.tick % 30 === 0) saveAutosave();
      // FIX P1 #8: Never clobber focused search inputs / selects during Play!
      const ae = document.activeElement;
      const isTyping = ae && (ae.tagName === 'INPUT' || ae.tagName === 'SELECT' || ae.tagName === 'TEXTAREA');
      renderHeader();
      if (!isTyping) renderActiveTab();
    }, 350);
  }

  function stopPlay() {
    state.playing = false;
    $('btnPlay').textContent = '▶️ เล่น';
    clearInterval(state.timer);
    state.timer = null;
  }

  function setSpeed(s) {
    state.speed = s;
    ['btnSpd1', 'btnSpd5', 'btnSpd15'].forEach((id) => $(id).classList.remove('active'));
    $(s === 1 ? 'btnSpd1' : s === 5 ? 'btnSpd5' : 'btnSpd15').classList.add('active');
  }

  function getParty(id) {
    return state.world.parties.find((p) => p.id === id) || null;
  }

  function renderHeader() {
    const w = state.world;
    const dt = TH26.tickToDateObj(w.tick);
    const pm = w.npcById[w.parliament.pmNpcId];
    $('hdrDate').textContent = dt.th;
    $('hdrVer').textContent = 'v' + String(w.version || TH26.VERSION).replace(/[<>]/g, '');
    $('hdrGov').innerHTML = `รัฐบาล <b>${num(w.parliament.govSeats)}</b> / ฝ่ายค้าน <b>${num(w.parliament.oppSeats)}</b> | นายกฯ: <b>${esc(pm ? pm.name : '-')}</b> | เสถียรภาพ <b>${pct(w.parliament.govStability)}%</b>`;
    const setChg = num(w.economy.setChangePct);
    const sc = setChg >= 0 ? 'pos' : 'neg';
    $('hdrSet').innerHTML = `SET <b>${num(w.economy.setIndex)}</b> (<span class="${sc}">${setChg >= 0 ? '+' : ''}${setChg}%</span>) | GDP <b>${num(w.economy.gdpGrowthPct)}%</b> | หนี้ <b>${num(w.economy.publicDebtPct)}%</b>`;
    $('hdrApproval').innerHTML = `ความพอใจ <b>${pct(w.society.overallApproval)}%</b>${w.election.active ? ` | <span class="badge b-head">🗳️ เลือกตั้งอีก ${num(w.election.daysLeft)} วัน</span>` : ''}`;
    $('hdrMedia').innerHTML = `ความเชื่อมั่นสื่อ <b>${pct(w.society.media.mediaTrust)}%</b> | ข่าวปลอม <b>${pct(w.society.media.fakeNewsHeat)}</b>`;
  }

  function renderAll(forceFull) {
    renderHeader();
    if (forceFull) renderActiveTab();
  }

  function renderActiveTab() {
    const t = state.activeTab;
    const el = $('mainView');
    const prevScroll = el.scrollTop;
    if (t === 'map') renderMapTab(el);
    else if (t === 'parliament') renderParliamentTab(el);
    else if (t === 'elections') renderElectionsTab(el);
    else if (t === 'economy') renderEconomyTab(el);
    else if (t === 'clusters') renderClustersTab(el);
    else if (t === 'society') renderSocietyTab(el);
    else if (t === 'security') renderSecurityTab(el);
    else if (t === 'pillars') renderPillarsTab(el);
    else if (t === 'regulators') renderRegulatorsTab(el);
    else if (t === 'corruption') renderCorruptionTab(el);
    else if (t === 'external') renderExternalTab(el);
    else if (t === 'npcs') renderNpcsTab(el);
    else if (t === 'chronicle') renderChronicleTab(el);
    else if (t === 'watchlist') renderWatchlistTab(el);
    else if (t === 'edit') renderEditTab(el);
    el.scrollTop = prevScroll;
  }

  // Reusable Mini SVG Sparkline (Sonnet 4-KPI Style!)
  function renderSparkSvg(series, color, w = 220, h = 44) {
    const pts = (series || []).slice(-80);
    if (pts.length < 2) return `<svg class="spark-mini" viewBox="0 0 ${w} ${h}"></svg>`;
    const vals = pts.map((p) => p.val);
    const min = Math.min(...vals);
    const max = Math.max(...vals);
    const span = Math.max(0.01, max - min);
    const poly = pts.map((p, i) => {
      const x = ((i / (pts.length - 1)) * (w - 8) + 4).toFixed(1);
      const y = (h - 5 - ((p.val - min) / span) * (h - 10)).toFixed(1);
      return `${x},${y}`;
    }).join(' ');
    return `<svg class="spark-mini" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none">
      <polyline fill="none" stroke="${sColor(color)}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" points="${poly}"/>
    </svg>`;
  }

  function renderFourKpiSparkGrid(w) {
    const eco = w.economy;
    return `<div class="kpi-4grid">
      <div class="kpi"><div class="kpi-l">GDP โต</div><div class="kpi-v">${num(eco.gdpGrowthPct)}%</div>${renderSparkSvg(eco.gdpHistory, '#f59e0b')}</div>
      <div class="kpi"><div class="kpi-l">ดัชนี SET</div><div class="kpi-v">${num(eco.setIndex)}</div>${renderSparkSvg(eco.setHistory, '#34d399')}</div>
      <div class="kpi"><div class="kpi-l">เงินเฟ้อ</div><div class="kpi-v">${num(eco.inflationPct)}%</div>${renderSparkSvg(eco.inflationHistory, '#f87171')}</div>
      <div class="kpi"><div class="kpi-l">นิยมรัฐบาล</div><div class="kpi-v">${pct(w.society.overallApproval)}%</div>${renderSparkSvg(eco.approvalHistory, '#38bdf8')}</div>
    </div>`;
  }

  // ============================================================================
  // TAB 1: INTERACTIVE SVG THAILAND 77-PROVINCE MAP + BMR INSET + CLAN LAYER
  // ============================================================================
  function geoToSvg(lon, lat) {
    const x = 32 + ((lon - 97.2) / (105.9 - 97.2)) * 376;
    const y = 26 + ((20.6 - lat) / (20.6 - 5.4)) * 560;
    return [Number(x.toFixed(1)), Number(y.toFixed(1))];
  }

  function getProvinceFillColor(w, pr) {
    if (state.mapLayer === 'party') {
      const seats = w.constituencies.filter((c) => c.provinceId === pr.id);
      const tally = {};
      seats.forEach((s) => { tally[s.partyId] = (tally[s.partyId] || 0) + 1; });
      const topId = Object.keys(tally).sort((a, b) => tally[b] - tally[a])[0];
      const p = getParty(topId);
      return p ? sColor(p.color) : '#64748b';
    }
    if (state.mapLayer === 'clan') {
      const p = pr.clan ? getParty(pr.clan.partyId) : null;
      return p ? sColor(p.color) : '#f59e0b';
    }
    if (state.mapLayer === 'approval') return pr.approval >= 60 ? '#10b981' : pr.approval >= 45 ? '#f59e0b' : '#ef4444';
    if (state.mapLayer === 'sme') return pr.smeHealth >= 60 ? '#38bdf8' : pr.smeHealth >= 45 ? '#a855f7' : '#ef4444';
    if (state.mapLayer === 'flood') return pr.floodSeverity > 35 ? '#2563eb' : pr.floodSeverity > 12 ? '#38bdf8' : '#334155';
    if (state.mapLayer === 'army') {
      const aid = TH26.getProvinceArmyArea ? TH26.getProvinceArmyArea(pr.region) : 'ARMY1';
      return aid === 'ARMY1' ? '#f59e0b' : aid === 'ARMY2' ? '#10b981' : aid === 'ARMY3' ? '#38bdf8' : '#f43f5e';
    }
    if (state.mapLayer === 'cluster') {
      const cid = TH26.getProvinceCluster ? TH26.getProvinceCluster(pr.id) : 'RICE_GENERAL';
      const cm = { EEC: '#f59e0b', TOURISM_HUB: '#ec4899', FRUIT_EAST: '#a855f7', RUBBER_PALM: '#10b981', SUGARCANE_BELT: '#f97316', RICE_GENERAL: '#64748b' };
      return cm[cid] || '#64748b';
    }
    return pr.pm25 > 90 ? '#dc2626' : pr.pm25 > 55 ? '#f97316' : '#22c55e';
  }

  function buildThailandSvg(w) {
    const outlinePts = TH26.THAILAND_OUTLINE_GEO.map(([lo, la]) => geoToSvg(lo, la).join(',')).join(' ');
    const phuketPts = TH26.PHUKET_OUTLINE_GEO.map(([lo, la]) => geoToSvg(lo, la).join(',')).join(' ');
    const bmrSet = new Set(TH26.BMR_IDS || []);

    const nodes = w.provinces.map((pr) => {
      const [x, y] = geoToSvg(pr.lon, pr.lat);
      const fill = getProvinceFillColor(w, pr);
      const r = state.mapLayer === 'clan'
        ? Math.max(4.5, Math.min(11, 3 + (pr.clan ? pr.clan.power : 40) / 11))
        : Math.max(4.5, Math.min(12, 3.8 + Math.sqrt(pr.seats) * 1.45));
      const isSel = pr.id === state.selectedProvinceId;
      const clanTxt = pr.clan ? ` | ${pr.clan.familyName} (พลัง ${pr.clan.power})` : '';
      const tip = `${pr.name} (${pr.seats} เขต) | พอใจ ${pr.approval}%${clanTxt}`;
      return `<g class="prov-node" data-prov="${sId(pr.id)}">
        <title>${esc(tip)}</title>
        <circle cx="${x}" cy="${y}" r="${Math.max(11, r + 5)}" fill="transparent" />
        <circle cx="${x}" cy="${y}" r="${r.toFixed(1)}" fill="${fill}" stroke="${isSel ? '#ffffff' : '#0d0b08'}" stroke-width="${isSel ? 2.6 : 1}" />
        ${isSel ? `<circle cx="${x}" cy="${y}" r="${(r + 4.5).toFixed(1)}" fill="none" stroke="#fbbf24" stroke-width="1.8" />` : ''}
      </g>`;
    }).join('');

    // BMR Zoom Inset Box (makes BKK/NBI/PTE/SPK/NPT/SKN super easy to tap on 360px mobile!)
    const bmrCoords = [
      { id: 'PTE', x: 358, y: 40 },
      { id: 'NBI', x: 350, y: 74 },
      { id: 'NPT', x: 294, y: 82 },
      { id: 'BKK', x: 358, y: 112 },
      { id: 'SKN', x: 312, y: 132 },
      { id: 'SPK', x: 396, y: 138 }
    ];
    const bmrNodes = bmrCoords.map((pos) => {
      const pr = w.provinceById[pos.id];
      if (!pr) return '';
      const fill = getProvinceFillColor(w, pr);
      const isSel = pr.id === state.selectedProvinceId;
      return `<g class="prov-node" data-prov="${sId(pr.id)}">
        <title>${esc(pr.name)} (${pr.seats} เขต)</title>
        <circle cx="${pos.x}" cy="${pos.y}" r="14" fill="${fill}" stroke="${isSel ? '#ffffff' : '#0d0b08'}" stroke-width="${isSel ? 2.4 : 1.2}" />
        <text x="${pos.x}" y="${pos.y + 3.5}" text-anchor="middle" fill="#0d0b08" font-size="8.5" font-weight="800">${esc(pr.id)}</text>
      </g>`;
    }).join('');

    return `<svg class="map-svg" viewBox="0 0 440 612">
      <rect width="440" height="612" fill="#0a0806" />
      <polygon points="${outlinePts}" fill="#1a150e" stroke="#4a3d2b" stroke-width="1.8" />
      <polygon points="${phuketPts}" fill="#1a150e" stroke="#4a3d2b" stroke-width="1.4" />
      ${nodes}
      <g>
        <rect x="268" y="10" width="160" height="156" rx="9" fill="#14100a" stroke="#574832" stroke-width="1.2" />
        <text x="278" y="25" fill="#fbbf24" font-size="10" font-weight="700">ขยาย กทม.-ปริมณฑล</text>
        ${bmrNodes}
      </g>
    </svg>`;
  }

  function renderMapTab(el) {
    const w = state.world;
    const pr = w.provinceById[state.selectedProvinceId] || w.provinces[0];
    const seats = w.constituencies.filter((c) => c.provinceId === pr.id);
    const gov = w.npcById[pr.governorId];
    const pao = pr.paoId ? w.npcById[pr.paoId] : null;
    const paoParty = pr.paoPartyId ? getParty(pr.paoPartyId) : null;
    const clanParty = pr.clan ? getParty(pr.clan.partyId) : null;
    const isWatched = w.watchlist.provinceIds.includes(pr.id);

    const layerBtns = [
      ['party', 'สีพรรค สส.'], ['clan', '👑 บ้านใหญ่'], ['army', '🛡️ กองทัพภาค'],
      ['cluster', '🏭 คลัสเตอร์'], ['approval', 'ความพอใจ'],
      ['sme', 'สุขภาพ SME'], ['flood', 'น้ำท่วม'], ['pm25', 'ฝุ่น PM2.5']
    ].map(([k, lbl]) => `<button class="btn-sm ${state.mapLayer === k ? 'active' : ''}" data-layer="${k}">${lbl}</button>`).join('');

    function buildMapLegend() {
      if (state.mapLayer === 'party' || state.mapLayer === 'clan') {
        return w.parties.filter((p) => p.active).sort((a, b) => num(b.totalSeats) - num(a.totalSeats)).slice(0, 7)
          .map((p) => `<span><i class="dot" style="background:${sColor(p.color)}"></i>${esc(p.name)} (${num(p.totalSeats)})</span>`).join('');
      }
      if (state.mapLayer === 'army') {
        return [['#f59e0b', ARMY_AREA_TH.ARMY1], ['#10b981', ARMY_AREA_TH.ARMY2], ['#38bdf8', ARMY_AREA_TH.ARMY3], ['#f43f5e', ARMY_AREA_TH.ARMY4]]
          .map(([c, l]) => `<span><i class="dot" style="background:${c}"></i>${esc(l)}</span>`).join('');
      }
      if (state.mapLayer === 'cluster') {
        return [['#f59e0b', CLUSTER_TH.EEC], ['#ec4899', CLUSTER_TH.TOURISM_HUB], ['#a855f7', CLUSTER_TH.FRUIT_EAST], ['#10b981', CLUSTER_TH.RUBBER_PALM], ['#f97316', CLUSTER_TH.SUGARCANE_BELT], ['#64748b', CLUSTER_TH.RICE_GENERAL]]
          .map(([c, l]) => `<span><i class="dot" style="background:${c}"></i>${esc(l)}</span>`).join('');
      }
      if (state.mapLayer === 'approval') {
        return '<span><i class="dot" style="background:#10b981"></i>พอใจสูง (≥60%)</span><span><i class="dot" style="background:#f59e0b"></i>ปานกลาง (45–59%)</span><span><i class="dot" style="background:#ef4444"></i>ไม่พอใจ (&lt;45%)</span>';
      }
      if (state.mapLayer === 'sme') {
        return '<span><i class="dot" style="background:#38bdf8"></i>SME แข็งแรง (≥60)</span><span><i class="dot" style="background:#a855f7"></i>ปานกลาง (45–59)</span><span><i class="dot" style="background:#ef4444"></i>เปราะบาง (&lt;45)</span>';
      }
      if (state.mapLayer === 'flood') {
        return '<span><i class="dot" style="background:#2563eb"></i>น้ำท่วมหนัก (&gt;35)</span><span><i class="dot" style="background:#38bdf8"></i>เฝ้าระวัง (13–35)</span><span><i class="dot" style="background:#334155"></i>ปกติ (≤12)</span>';
      }
      return '<span><i class="dot" style="background:#dc2626"></i>ฝุ่นวิกฤต (&gt;90)</span><span><i class="dot" style="background:#f97316"></i>เริ่มมีผลกระทบ (56–90)</span><span><i class="dot" style="background:#22c55e"></i>อากาศดี (≤55)</span>';
    }
    const legendHtml = buildMapLegend();
    const armyAreaKey = (TH26.getProvinceArmyArea && TH26.getProvinceArmyArea(pr.region)) || 'ARMY1';
    const clusterKey = (TH26.getProvinceCluster && TH26.getProvinceCluster(pr.id)) || 'RICE_GENERAL';

    const seatRows = seats.map((s) => {
      const p = getParty(s.partyId);
      return `<tr>
        <td>เขต ${num(s.districtNo)}</td>
        <td><a href="#" data-npc="${sId(s.mpId)}">${esc(s.mpName)}</a></td>
        <td><i class="dot" style="background:${p ? sColor(p.color) : '#888'}"></i>${esc(p ? p.name : '-')}</td>
      </tr>`;
    }).join('');

    el.innerHTML = `${renderFourKpiSparkGrid(w)}
    <div class="grid-map">
      <div class="card">
        <div class="toolbar">
          <h3>แผนที่ประเทศไทย 77 จังหวัด (400 เขต)</h3>
          <div style="display:flex;flex-wrap:wrap;gap:4px">${layerBtns}</div>
        </div>
        <div class="map-svg-wrap">${buildThailandSvg(w)}</div>
        <div class="legend-bar">${legendHtml}</div>
        <div class="muted" style="font-size:11px;margin-top:4px">เอาเมาส์ชี้เพื่อดูข้อมูลย่อ • คลิกจังหวัดหรือกรอบขยายปริมณฑลเพื่อเจาะลึก สส. และบ้านใหญ่</div>
      </div>

      <div class="card">
        <div class="toolbar">
          <h3>จ.${esc(pr.name)} <span class="badge">${esc(TH26.REGIONS[pr.region].name)}</span></h3>
          <button class="btn-sm ${isWatched ? 'active' : ''}" data-watch-prov="${sId(pr.id)}">${isWatched ? '★ ติดตามอยู่' : '☆ ติดตามจังหวัด'}</button>
        </div>
        <div class="kpi-row">
          <div class="kpi"><div class="kpi-l">ประชากร</div><div class="kpi-v">${fmtFix(num(pr.popK) / 1000, 2)} ล้าน</div></div>
          <div class="kpi"><div class="kpi-l">GPP จังหวัด</div><div class="kpi-v">${fmtInt(pr.gppB)} พันล.</div></div>
          <div class="kpi"><div class="kpi-l">ความพอใจ</div><div class="kpi-v">${pct(pr.approval)}%</div></div>
          <div class="kpi"><div class="kpi-l">ฝุ่น / น้ำท่วม</div><div class="kpi-v">${num(pr.pm25)} / ${pct(pr.floodSeverity)}</div></div>
        </div>

        <div class="subbox">
          <div><b>ผู้ว่าราชการจังหวัด:</b> ${gov ? `<a href="#" data-npc="${sId(gov.id)}">${esc(gov.name)}</a>` : '-'} <span class="badge">${pr.isSpecial ? 'ข้าราชการการเมือง (เลือกตั้ง กทม. • ไม่มีซี)' : 'ข้าราชการประจำ มท. (บริหารสูง S2 / เทียบซี 10)'}</span></div>
          <div><b>นายก อบจ.:</b> ${pao ? `<a href="#" data-npc="${sId(pao.id)}">${esc(pao.name)}</a> <span class="badge" style="border-color:${paoParty ? sColor(paoParty.color) : '#666'}">${esc(paoParty ? paoParty.name : 'อิสระ')}</span>` : '<span class="muted">ปกครองส่วนท้องถิ่นรูปแบบพิเศษ (กทม.)</span>'}</div>
          ${pr.id === 'CBI' && w.clusters && w.clusters.pattayaMayorId ? `<div><b>🏖️ นายกเมืองพัทยา (รูปแบบพิเศษ):</b> <a href="#" data-npc="${sId(w.clusters.pattayaMayorId)}">${esc(w.clusters.pattayaMayorName)}</a></div>` : ''}
          ${pr.clan ? `<div><b>👑 บ้านใหญ่ประจำจังหวัด:</b> ${esc(pr.clan.familyName)} (<a href="#" data-npc="${sId(pr.clan.headNpcId)}">${esc(pr.clan.headName)}</a>) • พลัง <b>${pct(pr.clan.power)}/100</b> • หนุน <span class="badge" style="border-color:${clanParty ? sColor(clanParty.color) : '#888'}">${esc(clanParty ? clanParty.name : '-')}</span></div>` : ''}
          <div><b>🛡️ เขตความมั่นคง &amp; คลัสเตอร์:</b> <span class="badge">${esc(ARMY_AREA_TH[armyAreaKey] || armyAreaKey)}</span> <span class="badge">${esc(CLUSTER_TH[clusterKey] || clusterKey)}</span></div>
        </div>

        <h4 style="margin-top:8px">รายชื่อ สส. เขตจังหวัด${esc(pr.name)} (${seats.length} เขต)</h4>
        <div class="table-wrap"><table><thead><tr><th>เขต</th><th>สมาชิกสภาผู้แทนราษฎร</th><th>สังกัดพรรค</th></tr></thead><tbody>${seatRows}</tbody></table></div>
      </div>
    </div>`;
  }

  // ============================================================================
  // TAB 2: PARLIAMENT & 20 MINISTRIES
  // ============================================================================
  function renderParliamentTab(el) {
    const w = state.world;
    const nc = w.parliament.activeNoConfidence;
    const cabRows = w.parliament.cabinet.map((c) => {
      const p = getParty(c.partyId);
      return `<tr>
        <td><b>${esc(c.short)}</b> ${c.isPM ? '<span class="badge b-head">นายกฯ</span>' : ''}<div class="muted" style="font-size:11px">${esc(c.ministryName)}</div></td>
        <td><a href="#" data-npc="${sId(c.ministerId)}">${esc(c.ministerName)}</a></td>
        <td><i class="dot" style="background:${p ? sColor(p.color) : '#888'}"></i>${esc(p ? p.name : '-')}</td>
        <td>${pct(c.performance)}</td>
        <td class="${num(c.scandalHeat) > 25 ? 'neg' : ''}">${pct(c.scandalHeat)}</td>
      </tr>`;
    }).join('');

    const billRows = w.parliament.recentBills.map((b) => `<tr>
      <td>${esc(b.dateTh)}</td>
      <td>${esc(b.title)}</td>
      <td>${num(b.yesVotes)}-${num(b.noVotes)}</td>
      <td>${num(b.senateYes)}/${num(w.constitution && w.constitution.senateSeats, 200)}</td>
      <td class="${b.passed ? 'pos' : 'neg'}">${esc(b.statusTh)}</td>
    </tr>`).join('') || '<tr><td colspan="5" class="muted">ยังไม่มีร่างกฎหมายเข้าสภา</td></tr>';

    const debateRows = w.parliament.debateHistory.map((d) => `<tr>
      <td>${esc(d.dateTh)}</td><td>${esc(d.type)}</td><td>${d.isPM ? '👑 ' : ''}${esc(d.targetName)}</td>
      <td>ไม่ไว้วางใจ ${num(d.noConfVotes)} / ไว้วางใจ ${num(d.confVotes)}</td>
      <td class="${d.ousted ? 'neg' : 'pos'}">${d.ousted ? 'พ้นตำแหน่ง!' : 'รอดมติ'}</td>
    </tr>`).join('') || '<tr><td colspan="5" class="muted">ยังไม่มีประวัติซักฟอก ม.151</td></tr>';

    const ch = w.constitution || (TH26.Constitution && TH26.Constitution.createDefault());
    const chBar = ch ? `<div class="subbox" style="margin-bottom:10px"><b>📜 ${esc(ch.charterName)}</b> • สส. ${num(ch.constituencySeats, 400)} เขต + ${num(ch.partyListSeats, 100)} บัญชีรายชื่อ (วาระ ${num(ch.houseTermYears, 4)} ปี) • สว. ${num(ch.senateSeats, 200)} คน (วาระ ${num(ch.senateTermYears, 5)} ปี) • แก้ไข รธน. แล้ว <b>${(ch.amendmentHistory || []).length}</b> ครั้ง</div>` : '';
    el.innerHTML = `${chBar}${nc ? `<div class="alert-box"><b>🔥 กำลังอยู่ในศึกอภิปรายไม่ไว้วางใจ (ม.151)!</b> เป้าหมาย: <b>${nc.isPM ? 'นายกรัฐมนตรี ' : ''}${esc(nc.targetName)}</b> | น้ำหนักหลักฐาน ${pct(nc.evidenceScore)}/100 | ลงมติวันที่ ${esc(TH26.tickToDateObj(num(nc.voteTick)).th)}</div>` : ''}
    <div class="grid-2">
      <div class="card">
        <h3>คณะรัฐมนตรี 20 กระทรวง (รวมสำนักนายกฯ)</h3>
        <div class="table-wrap"><table><thead><tr><th>กระทรวง</th><th>รัฐมนตรี</th><th>โควตาพรรค</th><th>ผลงาน</th><th>แผลฉาว</th></tr></thead><tbody>${cabRows}</tbody></table></div>
      </div>
      <div class="card">
        <h3>การพิจารณาร่างกฎหมาย &amp; งบประมาณประจำปี (สส. 500 + สว. 200)</h3>
        <div class="table-wrap" style="max-height:220px"><table><thead><tr><th>วันที่</th><th>ร่างกฎหมาย</th><th>สส.</th><th>สว.</th><th>ผล</th></tr></thead><tbody>${billRows}</tbody></table></div>
        <h3 style="margin-top:12px">ประวัติศึกซักฟอก (ม.151)</h3>
        <div class="table-wrap" style="max-height:170px"><table><thead><tr><th>วันที่</th><th>ประเภท</th><th>เป้าหมาย</th><th>คะแนน</th><th>ผลลัพธ์</th></tr></thead><tbody>${debateRows}</tbody></table></div>
      </div>
    </div>`;
  }

  // ============================================================================
  // TAB 3: ELECTIONS, PARTIES & FLOOR CROSSING / CLAN DEFECTIONS
  // ============================================================================
  function renderElectionsTab(el) {
    const w = state.world;
    const elObj = w.election;
    const partyRows = w.parties.filter((p) => p.active).sort((a, b) => b.totalSeats - a.totalSeats).map((p) => {
      const ldr = w.npcById[p.leaderId];
      return `<tr>
        <td><i class="dot" style="background:${sColor(p.color)}"></i><b>${esc(p.name)}</b></td>
        <td>${ldr ? `<a href="#" data-npc="${sId(ldr.id)}">${esc(ldr.name)}</a>` : '-'}</td>
        <td><span class="badge ${p.inGovernment ? 'b-gov' : 'b-opp'}">${p.inGovernment ? 'รัฐบาล' : 'ฝ่ายค้าน'}</span></td>
        <td><b>${num(p.totalSeats)}</b> (${num(p.constituencySeats)}+${num(p.partyListSeats)})</td>
        <td>${elObj.active ? pct(elObj.polls[p.id]) : pct(p.popularity)}%</td>
        <td>${num(p.fundsM)} ล.</td>
      </tr>`;
    }).join('');

    const crossRows = w.parliament.floorCrossings.map((f) => `<tr>
      <td>${esc(f.dateTh)}</td>
      <td><a href="#" data-npc="${sId(f.mpId)}">${esc(f.mpName)}</a></td>
      <td>${esc(f.provinceName)} (${esc(f.districtNo)})</td>
      <td>${esc(f.fromParty)} → <b>${esc(f.toParty)}</b></td>
    </tr>`).join('') || '<tr><td colspan="4" class="muted">ยังไม่มีงูเห่าหรือบ้านใหญ่ย้ายขั้ว</td></tr>';

    const histRows = elObj.history.map((h) => `<tr>
      <td>ครั้งที่ ${num(h.electionNo)}</td><td>${esc(h.dateTh)}</td><td><b>${esc(h.winnerName)}</b> (${num(h.winnerSeats)})</td><td>${esc(h.coalitionStr)}</td>
    </tr>`).join('') || '<tr><td colspan="4" class="muted">ยังไม่มีการเลือกตั้งใหม่ตั้งแต่ ม.ค. 2569</td></tr>';

    el.innerHTML = `${elObj.active ? `<div class="alert-box"><b>🗳️ อยู่ระหว่างหาเสียงเลือกตั้ง 45 วัน!</b> เหตุผล: ${esc(elObj.reasonTh)} | เหลืออีก <b>${num(elObj.daysLeft)} วัน</b> (เข้าคูหา ${esc(TH26.tickToDateObj(num(elObj.voteTick)).th)})</div>` : ''}
    <div class="grid-2">
      <div class="card">
        <h3>พรรคการเมืองไทยทั้งหมด (${w.parties.filter((p) => p.active).length} พรรค)</h3>
        <div class="table-wrap"><table><thead><tr><th>พรรค</th><th>หัวหน้าพรรค</th><th>สถานะ</th><th>ที่นั่ง (เขต+ปาร์ตี้ลิสต์)</th><th>โพล/นิยม</th><th>ทุนพรรค</th></tr></thead><tbody>${partyRows}</tbody></table></div>
      </div>
      <div class="card">
        <h3>ตลาดดูด สส. / งูเห่า &amp; บ้านใหญ่ย้ายขั้ว</h3>
        <div class="table-wrap" style="max-height:190px"><table><thead><tr><th>วันที่</th><th>บุคคล/บ้านใหญ่</th><th>พื้นที่</th><th>การย้ายขั้ว</th></tr></thead><tbody>${crossRows}</tbody></table></div>
        <h3 style="margin-top:12px">ประวัติผลการเลือกตั้ง</h3>
        <div class="table-wrap" style="max-height:170px"><table><thead><tr><th>รอบ</th><th>วันที่</th><th>พรรคอันดับ 1</th><th>รัฐบาลผสม</th></tr></thead><tbody>${histRows}</tbody></table></div>
      </div>
    </div>`;
  }

  // ============================================================================
  // TAB 4: ECONOMY, 4-SPARKLINE KPI GRID & SET STOCK MARKET
  // ============================================================================
  function renderEconomyTab(el) {
    const w = state.world;
    const eco = w.economy;
    const dev = eco.development;

    const corpRows = eco.corporations.slice().sort((a, b) => b.marketCapB - a.marketCapB).map((c) => `<tr>
      <td><b>${esc(c.ticker)}</b></td>
      <td>${esc(c.name)}<div class="muted" style="font-size:11px">${esc(c.sectorName)}</div></td>
      <td><a href="#" data-npc="${sId(c.ceoId)}">${esc(c.ceoName)}</a></td>
      <td>${fmtFix(c.price, 2)}</td>
      <td class="${num(c.changePct) >= 0 ? 'pos' : 'neg'}">${num(c.changePct) >= 0 ? '+' : ''}${num(c.changePct)}%</td>
      <td>${fmtInt(c.marketCapB)} พันล.</td>
    </tr>`).join('');

    const devBars = [
      ['โครงสร้างพื้นฐาน', dev.infra], ['อุตสาหกรรม S-Curve', dev.industry],
      ['การศึกษาและทักษะ', dev.education], ['สาธารณสุข', dev.health],
      ['ภูมิอากาศ/จัดการน้ำ', dev.climate], ['เสถียรภาพการคลัง', dev.fiscal]
    ].map(([l, v]) => `<div class="bar-row"><span>${esc(l)}</span><div class="bar-bg"><div class="bar-fg" style="width:${pct(v)}%"></div></div><b>${pct(v)}</b></div>`).join('');

    el.innerHTML = `${renderFourKpiSparkGrid(w)}
    <div class="kpi-row">
      <div class="kpi"><div class="kpi-l">GDP รวม</div><div class="kpi-v">${num(eco.gdpTrillionThb)} ล้านล้าน</div></div>
      <div class="kpi"><div class="kpi-l">ดอกเบี้ย กนง.</div><div class="kpi-v">${fmtFix(eco.policyRatePct, 2)}%</div></div>
      <div class="kpi"><div class="kpi-l">ว่างงาน</div><div class="kpi-v">${num(eco.unemploymentPct)}%</div></div>
      <div class="kpi"><div class="kpi-l">สุขภาพ SME</div><div class="kpi-v">${pct(eco.smeHealth)}/100</div></div>
      <div class="kpi"><div class="kpi-l">หนี้สาธารณะ</div><div class="kpi-v">${num(eco.publicDebtPct)}% GDP</div></div>
      <div class="kpi"><div class="kpi-l">หนี้ครัวเรือน</div><div class="kpi-v">${num(eco.householdDebtPct)}% GDP</div></div>
    </div>
    <div class="grid-2">
      <div class="card">
        <h3>ดัชนีพัฒนาประเทศ 6 แกน (ระยะยาว)</h3>
        <div class="bar-list">${devBars}</div>
        <h4 style="margin-top:12px">ภาพรวมบริษัทจดทะเบียนเด่น (ราคาเทียบตั้งต้น)</h4>
        <div class="pill-wrap">
          ${eco.corporations.slice(0, 10).map((c) => {
            const diff = (((c.price - c.openPrice) / Math.max(1, c.openPrice)) * 100).toFixed(1);
            return `<span class="pill" data-npc="${sId(c.ceoId)}">${esc(c.ticker)} <b class="${diff >= 0 ? 'pos' : 'neg'}">${diff >= 0 ? '+' : ''}${diff}%</b></span>`;
          }).join('')}
        </div>
      </div>
      <div class="card">
        <h3>กระดานหุ้นบริษัทใหญ่ (${eco.corporations.length} บริษัท)</h3>
        <div class="table-wrap"><table><thead><tr><th>ย่อ</th><th>บริษัท / อุตสาหกรรม</th><th>ซีอีโอ</th><th>ราคา</th><th>วัน</th><th>มาร์เก็ตแคป</th></tr></thead><tbody>${corpRows}</tbody></table></div>
      </div>
    </div>`;
  }


  // ============================================================================
  // TAB 4B: LIVING ECONOMIC CLUSTERS, SOEs, FT ELECTRICITY & SOFT POWER (v0.3.0)
  // ============================================================================
  function renderClustersTab(el) {
    const w = state.world;
    const cl = w.clusters;
    if (!cl) { el.innerHTML = '<div class="card">ไม่พบข้อมูลคลัสเตอร์เศรษฐกิจ</div>'; return; }

    const cropList = Object.values(cl.crops || {}).map((c) => `<div class="bar-row">
      <span>${esc(c.name)}</span>
      <div class="bar-bg"><div class="bar-fg" style="width:${pct(c.health)}%"></div></div>
      <b>${pct(c.health)}%</b>
    </div>`).join('');

    const hubList = Object.values(cl.tourismHubs || {}).map((h) => `<div class="bar-row">
      <span>${esc(h.name)}</span>
      <div class="bar-bg"><div class="bar-fg" style="width:${pct(Math.round(num(h.idx) * 0.6))}%"></div></div>
      <b>${num(h.idx)}</b>
    </div>`).join('');

    const soeRows = (cl.soes || []).map((s) => `<tr>
      <td><b>${esc(s.name)}</b></td>
      <td class="muted">${esc(s.sector)}</td>
      <td><a href="#" data-npc="${sId(s.ceoId)}">${esc(s.ceoName)}</a></td>
      <td class="${num(s.profitB) >= 0 ? 'pos' : 'neg'}">${num(s.profitB) >= 0 ? '+' : ''}${num(s.profitB)} พันล.</td>
      <td>${pct(s.efficiency)}%</td>
    </tr>`).join('');

    el.innerHTML = `
      <div class="kpi-row">
        <div class="kpi"><div class="kpi-l">ดัชนี EEC (ชลบุรี-ระยอง-ฉะเชิงเทรา)</div><div class="kpi-v">${pct(cl.eecIndex)}/100</div></div>
        <div class="kpi"><div class="kpi-l">ค่าไฟฟ้า Ft ปัจจุบัน</div><div class="kpi-v">${fmtFix(cl.ftRateBaht, 2)} บ./หน่วย</div></div>
        <div class="kpi"><div class="kpi-l">หนี้กองทุนพลังงาน</div><div class="kpi-v ${num(cl.energyFundDebtB) > 130 ? 'neg' : ''}">${num(cl.energyFundDebtB)} พันล.</div></div>
        <div class="kpi"><div class="kpi-l">Soft Power ไทย</div><div class="kpi-v pos">${pct(cl.softPowerIndex)}/100</div></div>
        <div class="kpi"><div class="kpi-l">แรงกดดันสังคมสูงวัย</div><div class="kpi-v">${pct(cl.agingWorkforceStrain)}%</div></div>
      </div>
      <div class="grid-2">
        <div class="card">
          <h3>🌾 เกษตรกรรม 4 ภูมิภาค &amp; นโยบายเผาอ้อย</h3>
          <div class="subbox">สถานะ พ.ร.บ. ห้ามเผาอ้อย: <span class="badge ${cl.sugarcaneBurningBanned ? 'b-gov' : ''}">${cl.sugarcaneBurningBanned ? 'บังคับใช้แล้ว (ลดฝุ่น PM2.5)' : 'ยังไม่ได้บังคับใช้'}</span></div>
          <div class="bar-list">${cropList}</div>
          <h3 style="margin-top:14px">✈️ 5 เมืองศูนย์กลางท่องเที่ยวหลัก</h3>
          <div class="bar-list">${hubList}</div>
        </div>
        <div class="card">
          <h3>🏢 6 รัฐวิสาหกิจยักษ์ใหญ่ของชาติ (SOEs)</h3>
          <div class="table-wrap"><table><thead><tr><th>รัฐวิสาหกิจ</th><th>สาขา</th><th>ผู้ว่าการ / ซีอีโอ</th><th>กำไร/ขาดทุน</th><th>ประสิทธิภาพ</th></tr></thead><tbody>${soeRows}</tbody></table></div>
          <div class="subbox" style="margin-top:10px">
            <b>🏖️ เขตปกครองพิเศษเมืองพัทยา (เชื่อม EEC):</b> นายกเมืองพัทยา <a href="#" data-npc="${sId(cl.pattayaMayorId)}">${esc(cl.pattayaMayorName)}</a>
          </div>
        </div>
      </div>`;
  }

  // ============================================================================
  // TAB 5B: DEEP SECURITY INSTITUTIONS, 4 ARMY AREAS & GREY CAPITAL (v0.3.0)
  // ============================================================================
  function renderSecurityTab(el) {
    const w = state.world;
    const sec = w.security;
    if (!sec) { el.innerHTML = '<div class="card">ไม่พบข้อมูลความมั่นคง</div>'; return; }

    const areaRows = (sec.armyAreas || []).map((a) => `<tr>
      <td><b>${esc(a.name)}</b></td>
      <td class="muted">${esc(a.hq)}</td>
      <td><a href="#" data-npc="${sId(a.commanderId)}">${esc(a.commanderName)}</a></td>
      <td>${pct(a.securityScore)}/100</td>
      <td class="${num(a.borderAlert) > 60 ? 'neg' : ''}">${pct(a.borderAlert)}%</td>
    </tr>`).join('');

    const opRows = (sec.recentOps || []).slice(0, 12).map((o) => `<div class="subbox">
      <div class="muted" style="font-size:11px">${esc(o.dateTh)} • <span class="badge">${esc(o.type === 'CRACKDOWN' ? 'กวาดล้างจริงจัง' : 'ผลประโยชน์ทับซ้อน')}</span></div>
      <div>${esc(o.summary)}</div>
    </div>`).join('') || '<div class="muted">ยังไม่มีบันทึกปฏิบัติการชายแดน/ทุนเทาล่าสุด</div>';

    el.innerHTML = `
      <div class="kpi-row">
        <div class="kpi"><div class="kpi-l">ความเชื่อใจพลเรือน-กองทัพ</div><div class="kpi-v">${pct(sec.civilMilitaryTrust)}/100</div></div>
        <div class="kpi"><div class="kpi-l">ความเชื่อมั่นตำรวจ (ตร.)</div><div class="kpi-v">${pct(sec.policeTrust)}/100</div></div>
        <div class="kpi"><div class="kpi-l">ดัชนีทุนเทา/สแกมเมอร์</div><div class="kpi-v ${num(sec.greyCapitalIndex) > 60 ? 'neg' : 'pos'}">${pct(sec.greyCapitalIndex)}/100</div></div>
        <div class="kpi"><div class="kpi-l">ระบบเกณฑ์ทหาร</div><div class="kpi-v">${sec.voluntaryConscriptionPassed ? 'สมัครใจ 100%' : 'เกณฑ์ปกติ (เม.ย.)'}</div></div>
      </div>
      <div class="grid-2">
        <div class="card">
          <h3>🎖️ ผู้บัญชาการเหล่าทัพ &amp; 4 กองทัพภาค</h3>
          <div class="subbox">
            <div><b>ผู้บัญชาการทหารบก (ผบ.ทบ. — ขึ้นตรง กห.):</b> <a href="#" data-npc="${sId(sec.armyChiefId)}">${esc(sec.armyChiefName)}</a></div>
            <div><b>ผู้บัญชาการตำรวจแห่งชาติ (ผบ.ตร. — ขึ้นตรง นร.):</b> <a href="#" data-npc="${sId(sec.policeChiefId)}">${esc(sec.policeChiefName)}</a></div>
            <div class="muted" style="font-size:11px;margin-top:3px">โผแต่งตั้งโยกย้ายประจำปี (เกษียณอายุราชการ 60 ปี) เกิดขึ้นทุกเดือนกันยายน</div>
          </div>
          <div class="table-wrap"><table><thead><tr><th>กองทัพภาค</th><th>ที่ตั้ง บก.</th><th>แม่ทัพภาค</th><th>ความมั่นคง</th><th>เตือนภัยชายแดน</th></tr></thead><tbody>${areaRows}</tbody></table></div>
        </div>
        <div class="card">
          <h3>🕵️ ปฏิบัติการชายแดน &amp; กวาดล้างทุนเทา</h3>
          <div style="max-height:420px;overflow-y:auto">${opRows}</div>
        </div>
      </div>`;
  }


  // ============================================================================
  // TAB 5C: JUDICIARY, BANK OF THAILAND, SPEAKERS, 4 FORCES & BUREAUCRACY (v0.4.0)
  // ============================================================================
  function renderPillarsTab(el) {
    const w = state.world;
    const pil = w.pillars;
    if (!pil) { el.innerHTML = '<div class="card">ไม่พบข้อมูลเสาหลักรัฐและตุลาการ</div>'; return; }

    const appOf = (id) => {
      const n = w.npcById[id];
      return (n && n.appointment && n.appointment.appointedBy) ? n.appointment.appointedBy : '-';
    };
    const rowOf = (role, id, name) => `<tr>
      <td><b>${esc(role)}</b></td>
      <td>${id ? `<a href="#" data-npc="${sId(id)}">${esc(name || (w.npcById[id] && w.npcById[id].name) || '-')}</a>` : '-'}</td>
      <td class="muted" style="font-size:11px">${esc(appOf(id))}</td>
    </tr>`;

    const judBotRows = [
      rowOf('ผู้ว่าการ ธปท. (แบงก์ชาติ)', pil.bot.govId, pil.bot.govName),
      rowOf('ประธานบอร์ด ธปท.', pil.bot.chairId, pil.bot.chairName),
      rowOf('ประธานศาลฎีกา', pil.judiciary.supremePresId, pil.judiciary.supremePresName),
      rowOf('ประธานศาลปกครองสูงสุด', pil.judiciary.adminPresId, pil.judiciary.adminPresName),
      rowOf('อัยการสูงสุด (อสส.)', pil.judiciary.agId, pil.judiciary.agName),
      rowOf('อธิบดี DSI', pil.judiciary.dsiId, pil.judiciary.dsiName)
    ].join('');

    const brassBurRows = [
      rowOf('ประธานสภาผู้แทนราษฎร', pil.speakers.houseSpeakerId, pil.speakers.houseSpeakerName),
      rowOf('ประธานวุฒิสภา', pil.speakers.senateSpeakerId, pil.speakers.senateSpeakerName),
      rowOf('ผู้นำฝ่ายค้านในสภาฯ', pil.speakers.oppLeaderId, pil.speakers.oppLeaderName),
      rowOf('ผู้บัญชาการทหารสูงสุด (ผบ.สส.)', pil.brass.cdfId, pil.brass.cdfName),
      rowOf('ผู้บัญชาการทหารเรือ (ผบ.ทร.)', pil.brass.navyId, pil.brass.navyName),
      rowOf('ผู้บัญชาการทหารอากาศ (ผบ.ทอ.)', pil.brass.airId, pil.brass.airName),
      rowOf('เลขาธิการ สมช.', pil.brass.nscId, pil.brass.nscName)
    ].concat((pil.bureaucrats || []).map((b) => rowOf(b.title, b.npcId, b.name))).join('');

    const rulingRows = (pil.judiciary.recentRulings || []).slice(0, 8).map((r) => `<div class="subbox">
      <div class="muted" style="font-size:11px">${esc(r.dateTh)} • <span class="badge">${esc(r.court)}</span></div>
      <div>${esc(r.summary)}</div>
    </div>`).join('') || '<div class="muted">ยังไม่มีคำพิพากษาหรือคดีพิเศษล่าสุด</div>';

    el.innerHTML = `
      <div class="kpi-row">
        <div class="kpi"><div class="kpi-l">ดอกเบี้ยนโยบาย กนง.</div><div class="kpi-v">${fmtFix(w.economy.policyRatePct, 2)}%</div></div>
        <div class="kpi"><div class="kpi-l">ความตึงเครียดคลัง-ธปท.</div><div class="kpi-v ${num(pil.bot.mofTension) > 55 ? 'neg' : ''}">${pct(pil.bot.mofTension)}/100</div></div>
        <div class="kpi"><div class="kpi-l">ความเชื่อมั่นตุลาการ/อัยการ</div><div class="kpi-v">${pct(pil.judiciary.judicialTrust)}/100</div></div>
        <div class="kpi"><div class="kpi-l">เหตุการณ์สภาล่มสะสม</div><div class="kpi-v">${num(pil.speakers.quorumCollapses)} ครั้ง</div></div>
      </div>
      <div class="grid-2">
        <div class="card">
          <h3>⚖️ ธปท. &amp; เสาหลักตุลาการ/อัยการ (พร้อมที่มาผู้แต่งตั้ง)</h3>
          <div class="table-wrap"><table><thead><tr><th>ตำแหน่ง</th><th>ผู้ดำรงตำแหน่ง</th><th>ที่มา / ผู้แต่งตั้ง</th></tr></thead><tbody>${judBotRows}</tbody></table></div>
          <h4 style="margin-top:12px">คำพิพากษาศาลปกครอง &amp; คดีพิเศษ DSI/อสส.</h4>
          <div style="max-height:200px;overflow-y:auto">${rulingRows}</div>
        </div>
        <div class="card">
          <h3>🏛️ ประมุขรัฐสภา, 4 เหล่าทัพ &amp; ปลัดกระทรวง/เทคโนแครต</h3>
          <div class="table-wrap"><table><thead><tr><th>ตำแหน่ง</th><th>ผู้ดำรงตำแหน่ง</th><th>ที่มา / ผู้แต่งตั้ง</th></tr></thead><tbody>${brassBurRows}</tbody></table></div>
        </div>
      </div>`;
  }

  // ============================================================================
  // TAB 5D: ECONOMIC REGULATORS, JSCCIB LOBBY & WELFARE FUNDS (v0.4.0)
  // ============================================================================
  function renderRegulatorsTab(el) {
    const w = state.world;
    const rw = w.regulatorsState;
    if (!rw) { el.innerHTML = '<div class="card">ไม่พบข้อมูลองค์กรกำกับดูแลและกองทุน</div>'; return; }

    const regRows = (rw.regulators || []).map((r) => `<tr>
      <td><b>${esc(r.name)}</b></td>
      <td><a href="#" data-npc="${sId(r.chiefId)}">${esc(r.chiefName)}</a></td>
      <td class="muted" style="font-size:11px">${esc(r.appointedBy)}</td>
      <td>${pct(r.credibility)}/100</td>
    </tr>`).join('');

    const lobbyRows = (rw.lobbies || []).map((lb) => `<tr>
      <td><b>${esc(lb.name)}</b></td>
      <td><a href="#" data-npc="${sId(lb.chiefId)}">${esc(lb.chiefName)}</a></td>
      <td class="muted" style="font-size:11px">${esc(lb.appointedBy)}</td>
    </tr>`).join('');

    const mergerRows = (rw.recentMergerRulings || []).slice(0, 8).map((m) => `<div class="subbox">
      <div class="muted" style="font-size:11px">${esc(m.dateTh)} • <span class="badge">${esc(m.agency)}</span></div>
      <div>${esc(m.summary)}</div>
    </div>`).join('') || '<div class="muted">ยังไม่มีคำชี้ขาดดีลควบรวมทุนใหญ่ล่าสุด</div>';

    const nhsoNpc = w.npcById[rw.welfare.nhsoChiefId];
    const ssoNpc = w.npcById[rw.welfare.ssoChiefId];

    el.innerHTML = `
      <div class="kpi-row">
        <div class="kpi"><div class="kpi-l">สภาพคล่อง รพ.รัฐ (สปสช. 30 บาท)</div><div class="kpi-v ${num(rw.welfare.nhsoHospitalLiquidity) < 46 ? 'neg' : 'pos'}">${pct(rw.welfare.nhsoHospitalLiquidity)}%</div></div>
        <div class="kpi"><div class="kpi-l">กองทุนประกันสังคม (สปส.)</div><div class="kpi-v">${fmtFix(rw.welfare.ssoFundTrillionThb, 2)} ล้านล.</div></div>
        <div class="kpi"><div class="kpi-l">ผลตอบแทนกองทุน สปส.</div><div class="kpi-v ${num(rw.welfare.ssoReturnPct) < 1.5 ? 'neg' : 'pos'}">${num(rw.welfare.ssoReturnPct)}%/ปี</div></div>
        <div class="kpi"><div class="kpi-l">ดีลควบรวมที่พิจารณา</div><div class="kpi-v">${(rw.recentMergerRulings || []).length} คดี</div></div>
      </div>
      <div class="grid-2">
        <div class="card">
          <h3>📡 องค์กรกำกับดูแลเศรษฐกิจ &amp; กสม. (พร้อมผู้แต่งตั้ง)</h3>
          <div class="table-wrap"><table><thead><tr><th>องค์กร</th><th>ประธาน</th><th>ที่มา / ผู้แต่งตั้ง</th><th>เชื่อมั่น</th></tr></thead><tbody>${regRows}</tbody></table></div>
          <h4 style="margin-top:12px">คำชี้ขาดดีลควบรวม &amp; ผูกขาด (กขค. / กสทช.)</h4>
          <div style="max-height:200px;overflow-y:auto">${mergerRows}</div>
        </div>
        <div class="card">
          <h3>🤝 กกร. (3 สถาบันเอกชน) &amp; สภาองค์กรของผู้บริโภค</h3>
          <div class="table-wrap"><table><thead><tr><th>สถาบัน</th><th>ประธาน</th><th>ที่มา / ผู้เลือกตั้ง</th></tr></thead><tbody>${lobbyRows}</tbody></table></div>
          <h3 style="margin-top:12px">🏥 กองทุนสวัสดิการมหึมา (บัตรทอง &amp; ประกันสังคม)</h3>
          <div class="subbox">
            <div><b>เลขาธิการ สปสช. (บัตรทอง 30 บาท):</b> <a href="#" data-npc="${sId(rw.welfare.nhsoChiefId)}">${esc(rw.welfare.nhsoChiefName)}</a></div>
            <div class="muted" style="font-size:11px">ที่มา: ${esc(nhsoNpc && nhsoNpc.appointment ? nhsoNpc.appointment.appointedBy : '-')}</div>
          </div>
          <div class="subbox">
            <div><b>เลขาธิการสำนักงานประกันสังคม (สปส.):</b> <a href="#" data-npc="${sId(rw.welfare.ssoChiefId)}">${esc(rw.welfare.ssoChiefName)}</a></div>
            <div class="muted" style="font-size:11px">ที่มา: ${esc(ssoNpc && ssoNpc.appointment ? ssoNpc.appointment.appointedBy : '-')}</div>
          </div>
        </div>
      </div>`;
  }

  // ============================================================================
  // TAB 5: 8 CITIZEN GROUPS, FAKE NEWS / MEDIA TRUST & PROTESTS
  // ============================================================================
  function renderSocietyTab(el) {
    const w = state.world;
    const med = w.society.media;
    const grpBars = w.society.groups.map((g) => `<div class="bar-row">
      <span>${esc(g.name)} (${pct(g.sharePct)}%)</span>
      <div class="bar-bg"><div class="bar-fg" style="width:${pct(g.approval)}%;background:${pct(g.approval) < 40 ? '#ef4444' : pct(g.approval) > 62 ? '#10b981' : '#f59e0b'}"></div></div>
      <b>${pct(g.approval)}%</b>
    </div>`).join('');

    const protRows = w.society.activeProtests.map((p) => `<div class="alert-box">
      <b>📢 ม็อบ${esc(p.groupName)}</b> ที่ จ.${esc(p.provinceName)} | ความร้อนแรง <b>${pct(p.intensity)}/100</b> | ชุมนุมมาแล้ว ${num(p.daysActive)} วัน
    </div>`).join('') || '<div class="subbox muted">ไม่มีการชุมนุมประท้วงขนาดใหญ่ในขณะนี้</div>';

    el.innerHTML = `<div class="grid-2">
      <div class="card">
        <h3>ความพึงพอใจของประชาชน 8 กลุ่ม (เฉลี่ย ${pct(w.society.overallApproval)}%)</h3>
        <div class="bar-list">${grpBars}</div>
      </div>
      <div class="card">
        <h3>การชุมนุมประท้วง &amp; ระบบนิเวศสื่อ-ข่าวปลอม</h3>
        ${protRows}
        <div class="kpi-row" style="margin-top:10px">
          <div class="kpi"><div class="kpi-l">ความเชื่อมั่นสื่อ</div><div class="kpi-v">${pct(med.mediaTrust)}/100</div></div>
          <div class="kpi"><div class="kpi-l">ความแรงข่าวปลอม/IO</div><div class="kpi-v ${num(med.fakeNewsHeat) > 60 ? 'neg' : ''}">${pct(med.fakeNewsHeat)}/100</div></div>
          <div class="kpi"><div class="kpi-l">พลังสื่อสืบสวน</div><div class="kpi-v">${pct(med.investigativeStrength)}/100</div></div>
          <div class="kpi"><div class="kpi-l">กระแสไวรัลโซเชียล</div><div class="kpi-v">${pct(med.socialViralTemp)}/100</div></div>
        </div>
      </div>
    </div>`;
  }

  // ============================================================================
  // TAB 6: CORRUPTION & 5 INDEPENDENT AGENCIES
  // ============================================================================
  function renderCorruptionTab(el) {
    const w = state.world;
    const wdRows = w.corruption.watchdogs.map((wd) => `<tr>
      <td><b>${esc(wd.name)}</b><div class="muted" style="font-size:11px">${esc(wd.focus)}</div></td>
      <td><a href="#" data-npc="${sId(wd.chiefId)}">${esc(wd.chiefName)}</a></td>
    </tr>`).join('');

    const activeRows = w.corruption.activeCases.map((c) => `<tr>
      <td>${esc(c.dateTh)}</td>
      <td>${esc(c.agencyName)}</td>
      <td><a href="#" data-npc="${sId(c.ministerId)}">${esc(c.ministerName)}</a> (${esc(c.ministryShort)})</td>
      <td>${fmtInt(c.amountM)} ล.</td>
      <td>หลักฐาน ${pct(c.evidenceStrength)} | ${pct(c.progress)}%</td>
    </tr>`).join('') || '<tr><td colspan="5" class="muted">ไม่มีคดีทุจริตที่กำลังไต่สวนอยู่</td></tr>';

    const archRows = w.corruption.archiveCases.map((c) => `<tr>
      <td>${esc(c.closedDateTh)}</td>
      <td><a href="#" data-npc="${sId(c.ministerId)}">${esc(c.ministerName)}</a></td>
      <td>${esc(c.agencyName)}</td>
      <td class="${c.verdictTh.includes('ชี้มูล') ? 'neg' : 'muted'}">${esc(c.verdictTh)}</td>
    </tr>`).join('') || '<tr><td colspan="4" class="muted">ยังไม่มีประวัติคำวินิจฉัย</td></tr>';

    el.innerHTML = `<div class="grid-2">
      <div class="card">
        <h3>องค์กรอิสระและศาลรัฐธรรมนูญ (ดัชนีโปร่งใส ${pct(w.corruption.transparencyIndex)}/100)</h3>
        <div class="table-wrap"><table><thead><tr><th>หน่วยงาน / บทบาท</th><th>ประธาน (ใช้สมอง Human Core วินิจฉัย)</th></tr></thead><tbody>${wdRows}</tbody></table></div>
      </div>
      <div class="card">
        <h3>คดีทุจริตและเงินทอนที่กำลังไต่สวน (${w.corruption.activeCases.length})</h3>
        <div class="table-wrap" style="max-height:190px"><table><thead><tr><th>เปิดคดี</th><th>หน่วยงาน</th><th>ผู้ถูกสอบ</th><th>วงเงิน</th><th>ความคืบหน้า</th></tr></thead><tbody>${activeRows}</tbody></table></div>
        <h3 style="margin-top:12px">ประวัติคำวินิจฉัยที่ผ่านมา</h3>
        <div class="table-wrap" style="max-height:170px"><table><thead><tr><th>ปิดคดี</th><th>บุคคล</th><th>หน่วยงาน</th><th>ผลคำวินิจฉัย</th></tr></thead><tbody>${archRows}</tbody></table></div>
      </div>
    </div>`;
  }

  // ============================================================================
  // TAB 7: EXTERNAL WORLD (6 BLOCS / 18 EVENTS) & THAI CLIMATE
  // ============================================================================
  function renderExternalTab(el) {
    const w = state.world;
    const ext = w.external;
    const blocRows = ext.blocs.map((b) => `<tr>
      <td><b>${esc(b.name)}</b><div class="muted" style="font-size:11px">${esc(b.statusTh)}</div></td>
      <td><b>${pct(b.relation)}/100</b></td>
    </tr>`).join('');

    const evRows = ext.recentEvents.map((ev) => `<div class="subbox">
      <div class="muted" style="font-size:11px">${esc(ev.dateTh)} • ${esc(ev.bloc)}</div>
      <b>${esc(ev.title)}</b>
      <div style="font-size:12px">${esc(ev.detail)}</div>
    </div>`).join('') || '<div class="muted">ยังไม่มีเหตุการณ์ช็อกใหญ่จากต่างประเทศ</div>';

    el.innerHTML = `<div class="kpi-row">
      <div class="kpi"><div class="kpi-l">น้ำมันดิบโลก</div><div class="kpi-v">${num(ext.oilPriceUsd)}/bbl</div></div>
      <div class="kpi"><div class="kpi-l">GDP โลก</div><div class="kpi-v">${num(ext.globalGrowthPct)}%</div></div>
      <div class="kpi"><div class="kpi-l">ดัชนีท่องเที่ยว</div><div class="kpi-v">${num(ext.tourismIndex)}</div></div>
      <div class="kpi"><div class="kpi-l">ดัชนี FDI / ส่งออก</div><div class="kpi-v">${num(ext.fdiIndex)} / ${num(ext.exportDemandIndex)}</div></div>
      <div class="kpi"><div class="kpi-l">น้ำท่วม / แล้ง / PM2.5</div><div class="kpi-v">${num(w.climate.floodIndex)} / ${num(w.climate.droughtIndex)} / ${num(w.climate.peakPm25)}</div></div>
    </div>
    <div class="grid-2">
      <div class="card"><h3>6 ขั้วมหาอำนาจ &amp; ความสัมพันธ์การทูต</h3><div class="table-wrap"><table><thead><tr><th>ขั้วอำนาจ</th><th>ความสัมพันธ์</th></tr></thead><tbody>${blocRows}</tbody></table></div></div>
      <div class="card"><h3>เหตุการณ์โลกที่ส่งผลต่อไทย</h3><div style="max-height:360px;overflow-y:auto">${evRows}</div></div>
    </div>`;
  }

  // ============================================================================
  // TAB 8: NPC DIRECTORY & HUMAN CORE MIND INSPECTOR
  // ============================================================================
  function buildNpcListHtml(w, selectedId) {
    const q = state.npcSearch.trim().toLowerCase();
    const list = w.npcs.filter((n) => {
      if (state.npcRoleFilter !== 'ALL' && n.roleType !== state.npcRoleFilter) return false;
      if (q && !n.name.toLowerCase().includes(q) && !(n.roleTitle || '').toLowerCase().includes(q)) return false;
      return true;
    }).slice(0, 70);
    const rows = list.map((n) => `<tr class="${selectedId && n.id === selectedId ? 'row-sel' : ''}">
      <td><a href="#" data-npc="${sId(n.id)}">${esc(n.name)}</a> ${!n.alive ? '🕯️' : n.retired ? '🪑' : ''}</td>
      <td class="muted">${esc(n.roleTitle)}</td>
      <td>${Math.floor(num(n.age))}</td>
    </tr>`).join('') || '<tr><td colspan="3" class="muted">ไม่พบบุคคลที่ตรงเงื่อนไข</td></tr>';
    return { list, rows };
  }

  function renderNpcsTab(el) {
    const w = state.world;
    const { list, rows } = buildNpcListHtml(w, state.selectedNpcId);
    const npc = w.npcById[state.selectedNpcId] || list[0] || w.npcs[0];
    const facets = npc && npc.mind ? TH26.Mind.deriveFacets(npc) : null;
    const party = npc && npc.partyId ? getParty(npc.partyId) : null;
    const isWatched = npc && w.watchlist.npcIds.includes(npc.id);

    const traitBars = npc && npc.mind ? Object.keys(npc.mind.traits).map((k) => `<div class="bar-row">
      <span>${esc(TRAIT_LABELS_TH[k] || k)}</span><div class="bar-bg"><div class="bar-fg" style="width:${pct(npc.mind.traits[k])}%"></div></div><b>${pct(npc.mind.traits[k])}</b>
    </div>`).join('') : '';

    const logRows = npc && npc.mind && npc.mind.log.length ? npc.mind.log.map((lg) => `<div class="subbox">
      <div class="muted" style="font-size:11px">${esc(lg.dateTh)} • ${esc(formatDomainTh(lg.domain))}</div>
      <div>${esc(lg.reasonTh)}</div>
    </div>`).join('') : '<div class="muted">ยังไม่มีบันทึกการตัดสินใจสำคัญ</div>';

    const relRows = npc && npc.mind && npc.mind.relations.length ? npc.mind.relations.slice(0, 6).map((r) => `<div class="muted" style="font-size:12px">
      • <a href="#" data-npc="${sId(r.targetId)}">${esc(r.targetName)}</a>: ไว้ใจ ${num(r.trust)} | อบอุ่น ${num(r.warmth)} | แค้น ${pct(r.grudge)}
    </div>`).join('') : '<div class="muted" style="font-size:12px">ยังไม่มีความสัมพันธ์พิเศษ</div>';

    el.innerHTML = `<div class="grid-2">
      <div class="card">
        <div class="toolbar">
          <h3>ทำเนียบบุคคล (${w.npcs.length} คน)</h3>
          <div class="npc-filter-row">
            <input id="inpNpcSearch" class="input-sm" placeholder="ค้นหาชื่อ/ตำแหน่ง..." value="${esc(state.npcSearch)}" />
            <select id="selNpcRole" class="input-sm">
              <option value="ALL" ${state.npcRoleFilter === 'ALL' ? 'selected' : ''}>ทุกตำแหน่ง</option>
              <option value="LEADER" ${state.npcRoleFilter === 'LEADER' ? 'selected' : ''}>หัวหน้าพรรค</option>
              <option value="MP" ${state.npcRoleFilter === 'MP' ? 'selected' : ''}>สส. เขต</option>
              <option value="TECHNOCRAT_MIN" ${state.npcRoleFilter === 'TECHNOCRAT_MIN' ? 'selected' : ''}>รมว.คนนอก</option>
              <option value="SPEAKER" ${state.npcRoleFilter === 'SPEAKER' ? 'selected' : ''}>ประธานสภา/วุฒิฯ</option>
              <option value="GOVERNOR" ${state.npcRoleFilter === 'GOVERNOR' ? 'selected' : ''}>ผู้ว่าฯ</option>
              <option value="PAO" ${state.npcRoleFilter === 'PAO' ? 'selected' : ''}>นายก อบจ.</option>
              <option value="TYCOON" ${state.npcRoleFilter === 'TYCOON' ? 'selected' : ''}>ซีอีโอ</option>
              <option value="WATCHDOG" ${state.npcRoleFilter === 'WATCHDOG' ? 'selected' : ''}>องค์กรอิสระ</option>
              <option value="SECURITY" ${state.npcRoleFilter === 'SECURITY' ? 'selected' : ''}>กองทัพ/ตำรวจ</option>
              <option value="JUDICIARY" ${state.npcRoleFilter === 'JUDICIARY' ? 'selected' : ''}>ตุลาการ/อัยการ</option>
              <option value="BOT_REG" ${state.npcRoleFilter === 'BOT_REG' ? 'selected' : ''}>ธปท./กำกับดูแล</option>
              <option value="BUREAUCRAT" ${state.npcRoleFilter === 'BUREAUCRAT' ? 'selected' : ''}>ปลัด/เทคโนแครต</option>
            </select>
          </div>
        </div>
        <div class="table-wrap"><table><thead><tr><th>ชื่อ-นามสกุล</th><th>ตำแหน่ง</th><th>อายุ</th></tr></thead><tbody id="npcTableBody">${rows}</tbody></table></div>
      </div>

      <div class="card">
        ${npc ? `
        <div class="toolbar">
          <h3>🧠 ${esc(npc.name)} <span class="badge">${Math.floor(num(npc.age))} ปี</span></h3>
          <button class="btn-sm ${isWatched ? 'active' : ''}" data-watch-npc="${sId(npc.id)}">${isWatched ? '★ ติดตามอยู่' : '☆ Watchlist'}</button>
        </div>
        <div class="subbox">
          <div><b>ตำแหน่ง:</b> ${esc(npc.roleTitle)} ${party ? `• <span class="badge" style="border-color:${sColor(party.color)}">${esc(party.name)}</span>` : ''}</div>
          ${npc.civilGrade ? `<div style="margin-top:3px"><b>🎖️ ประเภท/ระดับตำแหน่ง:</b> <span class="badge">${esc(npc.civilGrade.track)}</span> <span class="badge b-head">${esc(npc.civilGrade.code)} • ${esc(npc.civilGrade.cEquiv)}</span>${npc.networkTag ? ` <span class="badge">🔗 ${esc(npc.networkTag)}</span>` : ''}</div>` : (npc.networkTag ? `<div style="margin-top:3px"><b>🔗 สายรุ่น/เครือข่าย:</b> <span class="badge">${esc(npc.networkTag)}</span></div>` : '')}
          ${npc.appointment ? `<div style="margin-top:3px;color:#93c5fd"><b>📌 ที่มา / ผู้แต่งตั้ง:</b> ${esc(npc.appointment.appointedBy)}${npc.appointment.termYears ? ` (วาระ ${num(npc.appointment.termYears)} ปี)` : ''}${npc.appointment.appointerNpcId ? ` • ผู้เคาะชื่อ: <a href="#" data-npc="${sId(npc.appointment.appointerNpcId)}">${esc(npc.appointment.appointerNpcName)}</a> <span class="badge">${esc(npc.appointment.selectionStyle || '')}</span>` : ''}<div class="muted" style="font-size:11px">${esc(npc.appointment.processTh)}</div></div>` : ''}
          <div><b>สายตัวละคร:</b> ${esc(facets.archetypeLabel)} | <b>สมรรถนะ:</b> ${pct(facets.competence)} | <b>ซื่อสัตย์สุทธิ:</b> ${pct(facets.effectiveIntegrity)}${npc.mind.locks && npc.mind.locks.integrity !== undefined ? ' 🔒' : ''} | <b>เสี่ยงทุจริต:</b> ${pct(facets.corruptionRisk)}%</div>
          <div><b>สภาพจิตใจ:</b> อารมณ์ ${num(npc.mind.affect.mood)} | ความเครียด ${pct(npc.mind.affect.stress)} | ความลำพอง ${pct(npc.mind.affect.hubris)} | ห้องเสียงสะท้อน ${pct(npc.mind.echoChamberPct)}%</div>
          <div><b>เส้นแดง:</b> ${npc.mind.redLines.map((r) => esc(TH26.Mind.RED_LINE_LABELS[r] || r)).join(', ')}</div>
          <div style="margin-top:4px;color:var(--gold-hi)"><b>ความคิดล่าสุด:</b> "${esc(npc.humanThought)}"</div>
        </div>
        <h4>11 คุณลักษณะ (Human Core v3.3)</h4>
        <div class="bar-list">${traitBars}</div>
        <h4 style="margin-top:10px">ความสัมพันธ์ 6 มิติ</h4>
        <div class="subbox">${relRows}</div>
        <h4 style="margin-top:10px">บันทึกการตัดสินใจ</h4>
        <div style="max-height:170px;overflow-y:auto">${logRows}</div>
        ` : '<div class="muted">เลือกบุคคลจากด้านซ้าย</div>'}
      </div>
    </div>`;

    // Partial tbody update preserves Thai IME composition & caret without re-creating #inpNpcSearch!
    const inpSearch = $('inpNpcSearch');
    let composing = false;
    const refreshRowsOnly = () => {
      const tbody = $('npcTableBody');
      if (!tbody) return;
      tbody.innerHTML = buildNpcListHtml(state.world, state.selectedNpcId).rows;
    };
    inpSearch.addEventListener('compositionstart', () => { composing = true; });
    inpSearch.addEventListener('compositionend', (e) => {
      composing = false;
      state.npcSearch = e.target.value;
      refreshRowsOnly();
    });
    inpSearch.addEventListener('input', (e) => {
      state.npcSearch = e.target.value;
      if (!composing) refreshRowsOnly();
    });
    $('selNpcRole').onchange = (e) => { state.npcRoleFilter = e.target.value; refreshRowsOnly(); };
  }

  // ============================================================================
  // TAB 9: TIERED CHRONICLE WITH "ทำไม?" CAUSAL TRACE
  // ============================================================================
  function renderChronicleTab(el) {
    const w = state.world;
    const catMap = {
      ALL: 'ทั้งหมด', ELECTION: 'เลือกตั้ง', DEBATE: 'อภิปราย', SCANDAL: 'ทุจริต',
      POLITICS: 'การเมือง', PARLIAMENT: 'รัฐสภา', ECONOMY: 'เศรษฐกิจ',
      SOCIETY: 'สังคม', EXTERNAL: 'ต่างประเทศ', CLIMATE: 'ภัยพิบัติ', SYSTEM: 'ระบบ'
    };
    const cats = ['ALL', 'ELECTION', 'DEBATE', 'SCANDAL', 'POLITICS', 'PARLIAMENT', 'ECONOMY', 'SOCIETY', 'EXTERNAL', 'CLIMATE', 'SYSTEM'];
    const filtered = w.chronicle.filter((c) => {
      if (state.chronicleFilter !== 'ALL' && c.category !== state.chronicleFilter) return false;
      if (state.chronicleTier === 'headline' && c.tier !== 'headline') return false;
      if (state.chronicleTier === 'major' && c.tier !== 'headline' && c.tier !== 'major') return false;
      return true;
    }).slice(0, 90);

    el.innerHTML = `<div class="card">
      <div class="toolbar">
        <h3>📜 พงศาวดารประเทศไทย (${w.chronicle.length} เหตุการณ์)</h3>
        <div style="display:flex;flex-wrap:wrap;gap:4px">
          <button class="btn-sm ${state.chronicleTier === 'ALL' ? 'active' : ''}" data-ctier="ALL">ทุกระดับ</button>
          <button class="btn-sm ${state.chronicleTier === 'major' ? 'active' : ''}" data-ctier="major">ข่าวสำคัญ+</button>
          <button class="btn-sm ${state.chronicleTier === 'headline' ? 'active' : ''}" data-ctier="headline">🔥 พาดหัวใหญ่เท่านั้น</button>
        </div>
      </div>
      <div style="display:flex;flex-wrap:wrap;gap:4px;margin-bottom:8px">${cats.map((c) => `<button class="btn-sm ${state.chronicleFilter === c ? 'active' : ''}" data-cflt="${c}">${catMap[c] || c}</button>`).join('')}</div>
      <div style="max-height:520px;overflow-y:auto">
        ${filtered.map((c) => `<div class="subbox" style="${c.tier === 'headline' ? 'border-color:#f59e0b' : ''}">
          <div class="muted" style="font-size:11px">${esc(c.dateTh)} • <span class="badge ${c.tier === 'headline' ? 'b-head' : ''}">${esc(catMap[c.category] || c.category)}</span> ${c.actorId ? `• <a href="#" data-npc="${sId(c.actorId)}">ดูบุคคลที่เกี่ยวข้อง</a>` : ''}</div>
          <div><b>${esc(c.title)}</b></div>
          <div style="font-size:12px">${esc(c.detail)}</div>
          ${c.causeTh ? `<div class="cause-tag">🔎 ทำไมถึงเกิด: ${esc(c.causeTh)}</div>` : ''}
        </div>`).join('')}
      </div>
    </div>`;

    el.querySelectorAll('[data-cflt]').forEach((b) => { b.onclick = () => { state.chronicleFilter = b.dataset.cflt; renderChronicleTab(el); }; });
    el.querySelectorAll('[data-ctier]').forEach((b) => { b.onclick = () => { state.chronicleTier = b.dataset.ctier; renderChronicleTab(el); }; });
  }

  // ============================================================================
  // TAB 10: WATCHLIST
  // ============================================================================
  function renderWatchlistTab(el) {
    const w = state.world;
    const npcCards = w.watchlist.npcIds.map((id) => {
      const n = w.npcById[id];
      if (!n) return '';
      const f = TH26.Mind.deriveFacets(n);
      return `<div class="subbox">
        <div class="toolbar"><a href="#" data-npc="${sId(n.id)}"><b>${esc(n.name)}</b></a><button class="btn-sm" data-watch-npc="${sId(n.id)}">เอาออก</button></div>
        <div class="muted">${esc(n.roleTitle)} | ซื่อสัตย์สุทธิ ${pct(f.effectiveIntegrity)} | อารมณ์ ${num(n.mind.affect.mood)}</div>
        <div style="font-size:12px">"${esc(n.humanThought)}"</div>
      </div>`;
    }).join('') || '<div class="muted">ยังไม่มีบุคคลที่ติดตาม</div>';

    const provCards = w.watchlist.provinceIds.map((id) => {
      const p = w.provinceById[id];
      if (!p) return '';
      return `<div class="subbox">
        <div class="toolbar"><b data-prov="${sId(p.id)}" style="cursor:pointer">จ.${esc(p.name)}</b><button class="btn-sm" data-watch-prov="${sId(p.id)}">เอาออก</button></div>
        <div class="muted">GPP ${fmtInt(p.gppB)} พันล. | พอใจ ${pct(p.approval)}% | บ้านใหญ่ ${esc(p.clan ? p.clan.familyName : '-')} (${p.clan ? pct(p.clan.power) : 0})</div>
      </div>`;
    }).join('') || '<div class="muted">ยังไม่มีจังหวัดที่ติดตาม</div>';

    el.innerHTML = `<div class="grid-2">
      <div class="card"><h3>👁️ บุคคลที่กำลังติดตาม</h3>${npcCards}</div>
      <div class="card"><h3>📍 จังหวัดที่กำลังติดตาม</h3>${provCards}</div>
    </div>`;
  }

  // ============================================================================
  // TAB 11: GOD-SANDBOX EDIT HUB (WITH UNDO + ACTION LOG + WORKING LOCKS)
  // ============================================================================
  function pushUndo(label) {
    state.undoStack.unshift({ label, snap: TH26.serializeWorld(state.world) });
    if (state.undoStack.length > 8) state.undoStack.length = 8;
    state.world.editLog = state.world.editLog || [];
    state.world.editLog.unshift({ dateTh: TH26.tickToDateObj(state.world.tick).th, action: label });
    if (state.world.editLog.length > 20) state.world.editLog.length = 20;
  }

  function renderEditTab(el) {
    const w = state.world;
    const npc = w.npcById[state.selectedNpcId] || w.npcById[w.parliament.pmNpcId];
    const logHtml = (w.editLog || []).slice(0, 8).map((l) => `<div class="muted" style="font-size:11px">• [${esc(l.dateTh)}] ${esc(l.action)}</div>`).join('') || '<div class="muted" style="font-size:11px">ยังไม่มีประวัติการทดลอง</div>';

    el.innerHTML = `<div class="grid-2">
      <div class="card">
        <div class="toolbar">
          <h3>✏️ แทรกแซงสมอง NPC (God-Sandbox)</h3>
          <button class="btn-sm" id="edUndo" ${state.undoStack.length ? '' : 'disabled'}>↩️ Undo (${state.undoStack.length})</button>
        </div>
        <div class="subbox">เป้าหมายปัจจุบัน: <b>${esc(npc ? npc.name : '-')}</b> (${esc(npc ? npc.roleTitle : '-')}) — คลิกชื่อใครก็ได้ในเกมเพื่อเปลี่ยนเป้าหมาย</div>
        <div class="btn-stack">
          <button class="btn-act" id="edClean">✨ ล็อกความซื่อสัตย์ 96 (ป้องกันแผลศีลธรรมงอกใหม่)</button>
          <button class="btn-act" id="edCorrupt">😈 กดความซื่อสัตย์ 18 + เพิ่มความทะเยอทะยาน 95</button>
          <button class="btn-act" id="edMemory">🧠 ปลูกความทรงจำ "ถูกหักหลังทางการเมือง"</button>
          <button class="btn-act" id="edUnlock">🔓 ปลดล็อกค่าความซื่อสัตย์ทั้งหมด</button>
        </div>
        <h4 style="margin-top:12px">บันทึกการทดลอง God-Sandbox</h4>
        <div class="subbox">${logHtml}</div>
      </div>
      <div class="card">
        <h3>⚡ ทดลองยิงเหตุการณ์ระดับชาติ (Domino Triggers)</h3>
        <div class="btn-stack">
          <button class="btn-act" id="edElection">🗳️ สั่งยุบสภาเข้าสู่ฤดูเลือกตั้ง 45 วันทันที</button>
          <button class="btn-act" id="edM151">🔥 จุดชนวนศึกซักฟอก (ม.151) เป้านายกรัฐมนตรีทันที</button>
          <button class="btn-act" id="edOil">🛢️ จุดชนวนสงครามน้ำมันตะวันออกกลาง (+18$/bbl)</button>
          <button class="btn-act" id="edFlood">🌊 จำลองมหาอุทกภัยลุ่มน้ำเจ้าพระยา &amp; เหนือ</button>
          <button class="btn-act" id="edBoom">✈️ กระตุ้นคลื่นท่องเที่ยวและ FDI เข้าไทย</button>
          <button class="btn-act" id="edFakeNews">📱 ปล่อยพายุข่าวปลอม/IO ป่วนความเชื่อมั่นสื่อ</button>
          <button class="btn-act" id="edRateCut">🏦 ลดดอกเบี้ย กนง. ฉุกเฉิน -0.50% กระตุ้น SME</button>
          <button class="btn-act" id="edFtSpike">⚡ เรียกประชุมเคาะค่าไฟ Ft ฉุกเฉิน (ต้นทุนน้ำมันพุ่ง)</button>
          <button class="btn-act" id="edGreyOp">🕵️ สั่งปฏิบัติการกวาดล้างทุนเทา/สแกมเมอร์ชายแดนทันที</button>
          <button class="btn-act" id="edDinner">🍽️ จัดวงดินเนอร์พรรคร่วมรัฐบาล (วัดใจเสถียรภาพ)</button>
          <button class="btn-act" id="edSoftPower">🌊 จุดกระแส Soft Power มหาสงกรานต์บูม (+12 Soft Power)</button>
          <button class="btn-act" id="edBotClash">🏦 จุดชนวนศึกงัดข้อ รมว.คลัง vs ผู้ว่าฯ ธปท. (เคาะดอกเบี้ย กนง.)</button>
          <button class="btn-act" id="edAdminCourt">⚖️ ยื่นคดีสัมปทาน/ค่าโง่เมกะโปรเจกต์เข้าศาลปกครองสูงสุด</button>
          <button class="btn-act" id="edMerger">🛒 ทุนใหญ่ยื่นดีลควบรวม (ส่ง กขค. &amp; กสทช. ชี้ขาดผูกขาด!)</button>
          <button class="btn-act" id="edNhsoCrunch">🏥 วิกฤตงบบัตรทอง 30 บาท โรงพยาบาลรัฐขาดสภาพคล่อง</button>
          <button class="btn-act" id="edAppointSeason">📋 เปิดโผแต่งตั้ง ปลัด มท. (ซี 11) &amp; ผู้ว่าฯ ธปท. ทันที (ให้สมอง รมว. ตัดสินใจ!)</button>
          <button class="btn-act" id="edTransferPolitics">🔄 เกมโยกย้ายผู้ว่าฯ จังหวัดใหญ่ (ย้ายเนียน ซี 10 vs โดนศาลปกครองเพิกถอน!)</button>
        </div>
      </div>
    </div>`;

    $('edUndo').onclick = () => {
      const prev = state.undoStack.shift();
      if (!prev) return;
      state.world = TH26.deserializeWorld(prev.snap);
      saveAutosave();
      renderAll(true);
    };
    $('edClean').onclick = () => {
      if (!npc) return;
      pushUndo(`ล็อกความซื่อสัตย์ ${npc.name} = 96`);
      npc.mind.traits.integrity = 96; npc.mind.affect.integrityScar = 0; npc.mind.locks.integrity = 96;
      renderAll(true);
    };
    $('edCorrupt').onclick = () => {
      if (!npc) return;
      pushUndo(`ปรับสมอง ${npc.name} เป็นสายทะเยอทะยานเสี่ยงทุจริต`);
      delete npc.mind.locks.integrity; npc.mind.traits.integrity = 18; npc.mind.traits.ambition = 95;
      renderAll(true);
    };
    $('edMemory').onclick = () => {
      if (!npc) return;
      pushUndo(`ปลูกความทรงจำหักหลังให้ ${npc.name}`);
      TH26.Mind.addMemory(w, npc, 'BETRAYAL', 'ถูกพันธมิตรหักหลังกลางศึกสภา (แทรกแซงโดย God-Sandbox)', 95, w.parliament.pmNpcId, true);
      TH26.Mind.injectAffect(npc, { stress: 22, mood: -25, paranoia: 18 });
      renderAll(true);
    };
    $('edUnlock').onclick = () => {
      if (!npc) return;
      pushUndo(`ปลดล็อกความซื่อสัตย์ ${npc.name}`);
      npc.mind.locks = {};
      renderAll(true);
    };
    $('edElection').onclick = () => {
      if (w.parliament.activeNoConfidence) {
        alert('ไม่สามารถยุบสภาได้! ติดล็อกรัฐธรรมนูญ ม.151 ระหว่างญัตติอภิปรายไม่ไว้วางใจ');
        return;
      }
      pushUndo('สั่งยุบสภาเลือกตั้ง 45 วัน');
      const rng = new TH26.SeededRNG(w.rngState);
      TH26.startElectionCampaign(w, rng, 'ประกาศยุบสภา (God-Sandbox)');
      w.rngState = rng.state;
      renderAll(true);
    };
    $('edM151').onclick = () => {
      pushUndo('จุดชนวนศึกซักฟอก ม.151');
      const rng = new TH26.SeededRNG(w.rngState);
      const opp = w.parties.filter((p) => p.active && !p.inGovernment).sort((a, b) => b.totalSeats - a.totalSeats)[0];
      const oppLdr = opp ? w.npcById[opp.leaderId] : null;
      w.parliament.lastM151Year = 0;
      TH26.triggerNoConfidence(w, rng, opp, oppLdr, 'แทรกแซงโดย God-Sandbox');
      w.rngState = rng.state;
      renderAll(true);
    };
    $('edOil').onclick = () => { pushUndo('สงครามน้ำมันตะวันออกกลาง'); TH26.applyExternalEvent(w, TH26.EXTERNAL_EVENTS[0]); renderAll(true); };
    $('edFlood').onclick = () => {
      pushUndo('มหาอุทกภัยลุ่มน้ำหลัก');
      w.provinces.forEach((p) => { if (p.basin === 'CHAOPHRAYA' || p.basin === 'PING' || p.basin === 'NAN') p.floodSeverity = 78; });
      w.climate.floodIndex = 14.5;
      TH26.addChronicle(w, 'CLIMATE', 'วิกฤตมหาอุทกภัยลุ่มน้ำเจ้าพระยา-ปิง-น่าน! (God-Sandbox)', 'มวลน้ำมหาศาลไหลบ่าเข้าพื้นที่เศรษฐกิจและเกษตรกรรมภาคกลาง-เหนือ', null, 'headline', 'แทรกแซงจำลองภัยพิบัติโดย God-Sandbox');
      renderAll(true);
    };
    $('edBoom').onclick = () => { pushUndo('กระตุ้นท่องเที่ยวและ FDI'); TH26.applyExternalEvent(w, TH26.EXTERNAL_EVENTS[5]); TH26.applyExternalEvent(w, TH26.EXTERNAL_EVENTS[8]); renderAll(true); };
    $('edFakeNews').onclick = () => {
      pushUndo('ปล่อยพายุข่าวปลอม/IO');
      w.society.media.fakeNewsHeat = 88;
      w.society.media.mediaTrust = TH26.round1(Math.max(18, w.society.media.mediaTrust - 14));
      TH26.addChronicle(w, 'SOCIETY', 'พายุข่าวปลอม/IO ถล่มโซเชียลทั่วประเทศ! (God-Sandbox)', 'ความเชื่อมั่นสื่อดิ่งฮวบ สร้างความสับสนในกระแสสังคม', null, 'major', 'แทรกแซงโดย God-Sandbox');
      renderAll(true);
    };
    $('edRateCut').onclick = () => {
      pushUndo('ลดดอกเบี้ย กนง. -0.50%');
      w.economy.policyRatePct = TH26.round2(Math.max(0.5, w.economy.policyRatePct - 0.5));
      TH26.addChronicle(w, 'ECONOMY', `กนง. ลดดอกเบี้ยฉุกเฉินเหลือ ${w.economy.policyRatePct.toFixed(2)}% (God-Sandbox)`, 'กระตุ้นสภาพคล่อง SME และตลาดทุน', null, 'major', 'แทรกแซงโดย God-Sandbox');
      renderAll(true);
    };
    $('edFtSpike').onclick = () => {
      pushUndo('เรียกประชุมเคาะค่าไฟ Ft ฉุกเฉิน');
      w.external.oilPriceUsd = TH26.round1(Math.min(140, w.external.oilPriceUsd + 16));
      const rng = new TH26.SeededRNG(w.rngState);
      if (TH26.runFtElectricityDecision) TH26.runFtElectricityDecision(w, rng);
      w.rngState = rng.state;
      renderAll(true);
    };
    $('edGreyOp').onclick = () => {
      pushUndo('ปฏิบัติการกวาดล้างทุนเทาชายแดน');
      const rng = new TH26.SeededRNG(w.rngState);
      if (TH26.runBorderAndGreyCapitalOp) TH26.runBorderAndGreyCapitalOp(w, rng);
      w.rngState = rng.state;
      renderAll(true);
    };
    $('edDinner').onclick = () => {
      pushUndo('จัดวงดินเนอร์พรรคร่วมรัฐบาล');
      const rng = new TH26.SeededRNG(w.rngState);
      if (TH26.runCoalitionDinnerTalks) TH26.runCoalitionDinnerTalks(w, rng);
      w.rngState = rng.state;
      renderAll(true);
    };
    $('edSoftPower').onclick = () => {
      pushUndo('จุดกระแส Soft Power มหาสงกรานต์บูม');
      if (w.clusters) {
        w.clusters.softPowerIndex = TH26.round1(TH26.clamp(w.clusters.softPowerIndex + 12, 25, 98));
        Object.values(w.clusters.tourismHubs || {}).forEach((h) => { h.idx = TH26.round1(Math.min(170, h.idx + 10)); });
      }
      TH26.addChronicle(w, 'ECONOMY', 'กระแส Soft Power & มหาสงกรานต์ไทยบูมทั่วโลก! (God-Sandbox)', 'นักท่องเที่ยวและยอดส่งออกวัฒนธรรมพุ่งทะยานทั่ว 5 เมืองท่องเที่ยวหลัก', null, 'major', 'แทรกแซงโดย God-Sandbox');
      renderAll(true);
    };
    $('edBotClash').onclick = () => {
      pushUndo('ศึกงัดข้อ รมว.คลัง vs ผู้ว่าฯ ธปท.');
      const rng = new TH26.SeededRNG(w.rngState);
      if (TH26.runBotMpcDecision) TH26.runBotMpcDecision(w, rng, true);
      w.rngState = rng.state;
      renderAll(true);
    };
    $('edAdminCourt').onclick = () => {
      pushUndo('คดีสัมปทานเข้าศาลปกครองสูงสุด');
      const rng = new TH26.SeededRNG(w.rngState);
      if (TH26.runAdminCourtRuling) TH26.runAdminCourtRuling(w, rng);
      w.rngState = rng.state;
      renderAll(true);
    };
    $('edMerger').onclick = () => {
      pushUndo('ทุนใหญ่ยื่นดีลควบรวมเข้า กขค./กสทช.');
      const rng = new TH26.SeededRNG(w.rngState);
      if (TH26.runMergerAntitrustReview) TH26.runMergerAntitrustReview(w, rng);
      w.rngState = rng.state;
      renderAll(true);
    };
    $('edNhsoCrunch').onclick = () => {
      pushUndo('วิกฤตงบ สปสช. โรงพยาบาลรัฐขาดสภาพคล่อง');
      if (TH26.triggerNhsoHospitalCrunch) TH26.triggerNhsoHospitalCrunch(w);
      renderAll(true);
    };
    $('edAppointSeason').onclick = () => {
      pushUndo('เปิดโผแต่งตั้งปลัด มท. & ผู้ว่าฯ ธปท. ผ่านสมอง Human Core');
      const rng = new TH26.SeededRNG(w.rngState);
      if (TH26.runHumanCoreAppointmentSeason) TH26.runHumanCoreAppointmentSeason(w, rng, true);
      w.rngState = rng.state;
      renderAll(true);
    };
    $('edTransferPolitics').onclick = () => {
      pushUndo('จำลองเกมโยกย้ายผู้ว่าฯ (ย้ายเนียน vs ศาลปกครองเพิกถอน)');
      const rng = new TH26.SeededRNG(w.rngState);
      if (TH26.runPoliticalTransferOrSideline) TH26.runPoliticalTransferOrSideline(w, rng, true);
      w.rngState = rng.state;
      renderAll(true);
    };
  }

  root.addEventListener('DOMContentLoaded', init);
})(typeof window !== 'undefined' ? window : globalThis);
