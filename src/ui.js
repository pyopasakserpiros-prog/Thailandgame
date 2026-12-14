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
    APPOINT_CDF: 'แต่งตั้ง ผบ.ทสส.',
    APPOINT_NAVY: 'แต่งตั้ง ผบ.ทร.',
    APPOINT_AIR: 'แต่งตั้ง ผบ.ทอ.',
    APPOINT_NSC: 'แต่งตั้งเลขาฯ สมช.',
    SENATE_CONFIRM_AG: 'วุฒิสภารับรองอัยการสูงสุด',
    SENATE_CONFIRM_ADMIN: 'วุฒิสภารับรองตุลาการศาลปกครอง',
    JUDICIAL_MERIT: 'พิจารณาแต่งตั้งตุลาการ',
    ADMIN_COURT_TRANSFER: 'ศาลปกครองวินิจฉัยคดีโยกย้าย',
    PROPOSE_AMENDMENT: 'เสนอร่างแก้ไขรัฐธรรมนูญ',
    VOTE_AMENDMENT: 'ลงมติร่างแก้ไขรัฐธรรมนูญ',
    CC_AMENDMENT_REVIEW: 'ศาล รธน. วินิจฉัยร่างแก้ รธน.',
    FACTION_REVOLT: 'มุ้งการเมืองกดดัน/ย้ายพรรค',
    PROPOSE_MEGAPROJECT: 'อนุมัติเมกะโปรเจกต์ชาติ',
    MEGAPROJECT_EIA: 'ชี้ขาดข้อพิพาท EIA/เวนคืน',
    POLICY_REGIME_SHIFT: 'ปรับนโยบายโครงสร้างประเทศ',
    DEFENSE_PROCUREMENT: 'จัดซื้อยุทโธปกรณ์กลาโหม',
    BORDER_CRISIS: 'รับมือวิกฤตชายแดน',
    SPACE_PROGRAM: 'ยุทธศาสตร์อวกาศแห่งชาติ',
    CYBER_RESPONSE: 'รับมือภัยคุกคามไซเบอร์'
  };
  const REG_SHORT_TH = {
    NBTC: 'กสทช.',
    TCCT: 'กขค.'
  };
  function formatDomainTh(domain) {
    const key = String(domain || '');
    if (DOMAIN_LABELS_TH[key]) return DOMAIN_LABELS_TH[key];
    if (key.startsWith('APPOINT_')) return 'แต่งตั้งโยกย้ายผู้บริหาร';
    return key || 'การตัดสินใจทั่วไป';
  }
  function provLabel(w, provOrId) {
    if (!provOrId) return '-';
    const pr = (typeof provOrId === 'string')
      ? ((w && w.provinceById && w.provinceById[provOrId]) || { id: provOrId, name: provOrId })
      : provOrId;
    if (pr.id === 'BKK' || pr.name === 'กรุงเทพมหานคร') return pr.name || 'กรุงเทพมหานคร';
    return 'จ.' + (pr.name || pr.id);
  }
  function routeLabel(w, ids) {
    return (Array.isArray(ids) ? ids : []).map((pid) => provLabel(w, pid)).join(' → ');
  }

  const state = {
    world: null,
    playing: false,
    speed: 1,
    timer: null,
    autoPauseHeadline: false,
    activeTab: 'map',
    lastRenderedTab: null,
    scrollMemory: {},
    mapLayer: 'party', // party | clan | army | cluster | approval | sme | flood | drought | pm25 | referendum
    parlSubTab: 'overview', // overview | constitution
    elecSubTab: 'overview', // overview | factions
    clusterSubTab: 'overview', // overview | megaprojects
    econSubTab: 'overview', // overview | sovereign
    secSubTab: 'overview', // overview | defense | space
    socSubTab: 'social', // social | news | groups
    chronSubTab: 'feed', // feed | powerweb
    socialTagFilter: 'ALL',
    socialCatFilter: 'ALL',
    newsCatFilter: 'ALL',
    selectedAmendPatternId: '',
    selectedProvinceId: 'BKK',
    selectedNpcId: null,
    npcSearch: '',
    npcRoleFilter: 'ALL',
    npcPage: 0,
    chronicleFilter: 'ALL',
    chronicleTier: 'ALL', // ALL | headline | major
    undoStack: [],
    quotaWarned: false
  };

  function $(id) { return document.getElementById(id); }

  function init() {
    // Try restoring autosave cleanly; remove corrupted autosave key on parse/schema error (R4-16)
    let loaded = null;
    try {
      const saved = root.localStorage && root.localStorage.getItem(AUTOSAVE_KEY);
      if (saved) loaded = TH26.deserializeWorld(saved);
    } catch (_) {
      loaded = null;
      try { if (root.localStorage) root.localStorage.removeItem(AUTOSAVE_KEY); } catch (_2) {}
    }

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
        state.quotaWarned = false;
      }
    } catch (_) {
      if (!state.quotaWarned) {
        state.quotaWarned = true;
        alert('พื้นที่ Autosave ในเบราว์เซอร์เต็ม แนะนำกดปุ่มบันทึกเพื่อดาวน์โหลดไฟล์เซฟสำรองไว้บนเครื่อง');
      }
    }
  }

  function bindGlobalControls() {
    $('btnPlay').onclick = togglePlay;
    $('btnSpd1').onclick = () => setSpeed(1);
    $('btnSpd5').onclick = () => setSpeed(5);
    $('btnSpd15').onclick = () => setSpeed(15);
    $('btnStep30').onclick = () => { if (stepSafe(30)) saveAutosave(); renderAll(true); };
    $('btnStep365').onclick = () => { if (stepSafe(365)) saveAutosave(); renderAll(true); };

    $('btnAutoPause').onclick = () => {
      state.autoPauseHeadline = !state.autoPauseHeadline;
      $('btnAutoPause').textContent = state.autoPauseHeadline ? '⏸️ พักข่าวใหญ่: เปิด' : '⏸️ พักข่าวใหญ่: ปิด';
      $('btnAutoPause').classList.toggle('active', state.autoPauseHeadline);
    };

    $('btnNewWorld').onclick = () => {
      if (!confirm('ต้องการสร้างโลกปี พ.ศ. 2569 ใหม่ใช่ไหม? (ความคืบหน้าปัจจุบันจะถูกแทนที่)')) return;
      stopPlay();
      const rawSeed = ($('inpSeed') && $('inpSeed').value.trim()) || '';
      const parsedSeed = (/^\d{1,10}$/.test(rawSeed) && Number(rawSeed) <= 0xffffffff)
        ? ((Number(rawSeed) >>> 0) || 20260101)
        : rawSeed;
      const nextSeed = rawSeed && rawSeed !== String(state.world.seed)
        ? parsedSeed
        : (((Date.now() & 0xfffffff) ^ (Math.imul(state.world.seed | 0, 31) & 0xfffffff)) || 20260102);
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
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `thailand2026_seed${state.world.seed}_day${state.world.tick}.json`;
      a.click();
      setTimeout(() => { try { URL.revokeObjectURL(url); } catch (_) {} }, 1000);
    };

    $('inpLoadFile').onchange = (e) => {
      const f = e.target.files[0];
      if (!f) return;
      if (f.size > 20 * 1024 * 1024) {
        alert('ไฟล์เซฟมีขนาดใหญ่เกิน 20 MB');
        e.target.value = '';
        return;
      }
      const reader = new FileReader();
      reader.onerror = () => {
        alert('ไม่สามารถอ่านไฟล์เซฟได้');
        e.target.value = '';
      };
      reader.onload = () => {
        try {
          stopPlay();
          state.world = TH26.deserializeWorld(reader.result);
          state.undoStack = [];
          state.selectedNpcId = state.world.parliament.pmNpcId;
          if (!state.world.provinceById[state.selectedProvinceId]) {
            state.selectedProvinceId = state.world.provinceById.BKK ? 'BKK' : ((state.world.provinces[0] && state.world.provinces[0].id) || 'BKK');
          }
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
        const npcId = sId(npcLink.dataset.npc);
        if (!npcId) return;
        state.selectedNpcId = npcId;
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
      const watchPartyBtn = e.target.closest('[data-watch-party]');
      if (watchPartyBtn) {
        toggleWatch('partyIds', sId(watchPartyBtn.dataset.watchParty));
        renderAll(true);
        return;
      }
      const watchCorpBtn = e.target.closest('[data-watch-corp]');
      if (watchCorpBtn) {
        toggleWatch('corpIds', sId(watchCorpBtn.dataset.watchCorp));
        renderAll(true);
        return;
      }
      const parlSubBtn = e.target.closest('[data-parl-sub]');
      if (parlSubBtn) {
        state.parlSubTab = parlSubBtn.dataset.parlSub === 'constitution' ? 'constitution' : 'overview';
        renderAll(true);
        return;
      }
      const elecSubBtn = e.target.closest('[data-elec-sub]');
      if (elecSubBtn) {
        state.elecSubTab = elecSubBtn.dataset.elecSub === 'factions' ? 'factions' : 'overview';
        renderAll(true);
        return;
      }
      const facRevoltBtn = e.target.closest('[data-fac-revolt]');
      if (facRevoltBtn && TH26.FactionsPromises && state.world && !state.world.election.active) {
        const [pId, fId] = String(facRevoltBtn.dataset.facRevolt || '').split('|');
        const pObj = state.world.parties.find((p) => p.id === pId);
        const fObj = pObj && Array.isArray(pObj.factions) ? pObj.factions.find((fc) => fc.id === fId) : null;
        if (pObj && fObj) {
          pushUndo('ทดสอบมุ้งการเมือง ' + fObj.name);
          const rng = new TH26.SeededRNG(1);
          rng.state = state.world.rngState >>> 0;
          TH26.FactionsPromises.evaluateFactionRevolt(state.world, pObj, fObj, rng, false);
          state.world.rngState = rng.state >>> 0;
          saveAutosave();
          renderAll(true);
        }
        return;
      }
      const refMapBtn = e.target.closest('[data-open-ref-map]');
      if (refMapBtn) {
        state.mapLayer = 'referendum';
        state.activeTab = 'map';
        document.querySelectorAll('.nav-btn').forEach((b) => b.classList.toggle('active', b.dataset.tab === 'map'));
        renderAll(true);
        return;
      }
      const amendTrigBtn = e.target.closest('[data-propose-amend]');
      if (amendTrigBtn) {
        const sel = document.getElementById('selAmendPattern');
        const patId = sel ? sel.value : '';
        if (patId && TH26.ConstitutionalPolitics && state.world && !state.world.election.active) {
          state.selectedAmendPatternId = patId;
          const prevSnap = TH26.serializeWorld(state.world);
          const rng = new TH26.SeededRNG(1);
          rng.state = state.world.rngState >>> 0;
          const pmId = state.world.parliament && state.world.parliament.pmNpcId;
          const created = TH26.ConstitutionalPolitics.proposePattern(state.world, patId, rng, pmId, 'PARLIAMENT');
          state.world.rngState = rng.state >>> 0;
          if (created) {
            const patObj = TH26.ConstitutionalPolitics.PATTERN_BY_ID && TH26.ConstitutionalPolitics.PATTERN_BY_ID[patId];
            pushUndoSnap('เสนอร่างแก้ รธน. ' + (patObj ? patObj.shortTitle : patId), prevSnap);
            saveAutosave();
          }
          renderAll(true);
        }
        return;
      }
      const cSubBtn = e.target.closest('[data-cluster-sub]');
      if (cSubBtn) {
        state.clusterSubTab = cSubBtn.dataset.clusterSub;
        renderActiveTab();
        return;
      }
      const secSubBtn = e.target.closest('[data-sec-sub]');
      if (secSubBtn) {
        state.secSubTab = secSubBtn.dataset.secSub;
        renderActiveTab();
        return;
      }
      const socSubBtn = e.target.closest('[data-soc-sub]');
      if (socSubBtn) {
        const sub = socSubBtn.dataset.socSub;
        state.socSubTab = (sub === 'news' || sub === 'groups') ? sub : 'social';
        renderActiveTab();
        return;
      }
      const socTagBtn = e.target.closest('[data-soc-tag]');
      if (socTagBtn) {
        const tg = socTagBtn.dataset.socTag || 'ALL';
        state.socialTagFilter = (tg !== 'ALL' && state.socialTagFilter === tg) ? 'ALL' : tg;
        state.socSubTab = 'social';
        renderActiveTab();
        return;
      }
      const socCatBtn = e.target.closest('[data-soc-cat]');
      if (socCatBtn) {
        state.socialCatFilter = socCatBtn.dataset.socCat || 'ALL';
        renderActiveTab();
        return;
      }
      const newsCatBtn = e.target.closest('[data-news-cat]');
      if (newsCatBtn) {
        state.newsCatFilter = newsCatBtn.dataset.newsCat || 'ALL';
        renderActiveTab();
        return;
      }
      const jumpSocBtn = e.target.closest('[data-jump-soc]');
      if (jumpSocBtn) {
        const sub = jumpSocBtn.dataset.jumpSoc;
        state.socSubTab = (sub === 'news' || sub === 'groups') ? sub : 'social';
        state.activeTab = 'society';
        document.querySelectorAll('.nav-btn').forEach((b) => b.classList.toggle('active', b.dataset.tab === 'society'));
        renderAll(true);
        return;
      }
      const npcPageBtn = e.target.closest('[data-npc-page]');
      if (npcPageBtn) {
        const dir = npcPageBtn.dataset.npcPage;
        if (dir === 'prev') state.npcPage = Math.max(0, state.npcPage - 1);
        else if (dir === 'next') state.npcPage = state.npcPage + 1;
        else state.npcPage = Math.max(0, Math.floor(num(dir, 0)));
        renderActiveTab();
        return;
      }
      const chronSubBtn = e.target.closest('[data-chron-sub]');
      if (chronSubBtn) {
        state.chronSubTab = chronSubBtn.dataset.chronSub;
        renderActiveTab();
        return;
      }
      const cfltBtn = e.target.closest('[data-cflt]');
      if (cfltBtn) {
        state.chronicleFilter = cfltBtn.dataset.cflt;
        renderActiveTab();
        return;
      }
      const ctierBtn = e.target.closest('[data-ctier]');
      if (ctierBtn) {
        state.chronicleTier = ctierBtn.dataset.ctier;
        renderActiveTab();
        return;
      }
      const procBtn = e.target.closest('[data-procure-arm]');
      if (procBtn && TH26.Defense) {
        const armId = procBtn.dataset.procureArm;
        const chk = TH26.Defense.canProcureSystem ? TH26.Defense.canProcureSystem(state.world, armId) : { ok: true };
        if (!chk.ok) { renderAll(true); return; }
        const armObj = (TH26.Defense.ARMS_CATALOG || []).find((a) => a.id === armId);
        pushUndo('จัดซื้อยุทโธปกรณ์ ' + (armObj ? armObj.name : armId));
        const rng = new TH26.SeededRNG(1); rng.state = state.world.rngState >>> 0;
        const procured = TH26.Defense.procureSystem(state.world, armId, rng);
        state.world.rngState = rng.state >>> 0;
        if (procured) saveAutosave();
        renderAll(true);
        return;
      }
      const emgBtn = e.target.closest('[data-proclaim-emergency]');
      if (emgBtn && TH26.Defense) {
        pushUndo('ประกาศ พ.ร.ก. ฉุกเฉิน 14 วัน');
        const rng = new TH26.SeededRNG(1); rng.state = state.world.rngState >>> 0;
        TH26.Defense.proclaimEmergencyDecree(state.world, rng, 'คำสั่งทดลอง God-Sandbox');
        state.world.rngState = rng.state >>> 0;
        saveAutosave(); renderAll(true);
        return;
      }
      const satBtn = e.target.closest('[data-launch-sat]');
      if (satBtn && TH26.SpaceCyber) {
        pushUndo('ปล่อยดาวเทียมสอดแนมแห่งชาติ');
        const rng = new TH26.SeededRNG(1); rng.state = state.world.rngState >>> 0;
        TH26.SpaceCyber.launchReconSatellite(state.world, rng);
        state.world.rngState = rng.state >>> 0;
        saveAutosave(); renderAll(true);
        return;
      }
      const spBtn = e.target.closest('[data-start-spaceport]');
      if (spBtn && TH26.SpaceCyber) {
        pushUndo('อนุมัติโครงการท่าอวกาศยานภาคใต้');
        const rng = new TH26.SeededRNG(1); rng.state = state.world.rngState >>> 0;
        TH26.SpaceCyber.startOrAdvanceSpaceport(state.world, rng);
        state.world.rngState = rng.state >>> 0;
        saveAutosave(); renderAll(true);
        return;
      }
      const eSubBtn = e.target.closest('[data-econ-sub]');
      if (eSubBtn) {
        state.econSubTab = eSubBtn.dataset.econSub;
        renderActiveTab();
        return;
      }
      const regimeBtn = e.target.closest('[data-cycle-regime]');
      if (regimeBtn) {
        const key = regimeBtn.dataset.cycleRegime;
        const spec = TH26.Sovereign && TH26.Sovereign.POLICY_SPECS && TH26.Sovereign.POLICY_SPECS[key];
        if (spec && state.world.policyRegimes) {
          const cur = state.world.policyRegimes[key];
          const idx = spec.options.indexOf(cur);
          const nextVal = spec.options[(idx + 1) % spec.options.length];
          pushUndo('ปรับนโยบาย ' + spec.labelTh);
          const rng = new TH26.SeededRNG(1);
          rng.state = state.world.rngState >>> 0;
          const pmId = state.world.parliament && state.world.parliament.pmNpcId;
          TH26.Sovereign.setPolicyRegime(state.world, key, nextVal, rng, pmId);
          state.world.rngState = rng.state >>> 0;
          saveAutosave();
          renderAll(true);
        }
        return;
      }
      const launchMegaBtn = e.target.closest('[data-launch-mega]');
      if (launchMegaBtn) {
        const tplId = launchMegaBtn.dataset.launchMega;
        if (TH26.Megaprojects && TH26.Megaprojects.launch) {
          const prevSnap = TH26.serializeWorld(state.world);
          const rng = new TH26.SeededRNG(1);
          rng.state = state.world.rngState >>> 0;
          const pmId = state.world.parliament && state.world.parliament.pmNpcId;
          const created = TH26.Megaprojects.launch(state.world, tplId, rng, pmId);
          state.world.rngState = rng.state >>> 0;
          if (created) {
            const tplObj = TH26.Megaprojects.TEMPLATE_BY_ID && TH26.Megaprojects.TEMPLATE_BY_ID[tplId];
            pushUndoSnap('อนุมัติเมกะโปรเจกต์ชาติ ' + (tplObj ? tplObj.shortName : tplId), prevSnap);
            saveAutosave();
          }
          renderAll(true);
        }
        return;
      }
    });
  }

  function stepSafe(days) {
    try {
      const count = Math.max(0, Math.floor(Number(days) || 0));
      const prevHeadTick = state.world.lastHeadlineTick;
      if (state.autoPauseHeadline && count > 1) {
        for (let i = 0; i < count; i++) {
          TH26.stepDay(state.world);
          if (state.world.lastHeadlineTick > prevHeadTick) {
            stopPlay();
            saveAutosave();
            break;
          }
        }
      } else {
        TH26.stepDays(state.world, count);
        if (state.autoPauseHeadline && state.playing && state.world.lastHeadlineTick > prevHeadTick) {
          stopPlay();
          saveAutosave();
        }
      }
      return true;
    } catch (err) {
      stopPlay();
      alert('หยุดการจำลองอัตโนมัติเนื่องจากพบข้อผิดพลาด: ' + err.message);
      return false;
    }
  }

  function getWatchList(w, listKey) {
    return (w && w.watchlist && Array.isArray(w.watchlist[listKey])) ? w.watchlist[listKey] : [];
  }

  function toggleWatch(listKey, id) {
    if (!state.world.watchlist) state.world.watchlist = { npcIds: [], provinceIds: [], partyIds: [], corpIds: [] };
    if (!Array.isArray(state.world.watchlist[listKey])) state.world.watchlist[listKey] = [];
    const arr = state.world.watchlist[listKey];
    const idx = arr.indexOf(id);
    if (idx >= 0) arr.splice(idx, 1);
    else arr.push(id);
    saveAutosave();
  }

  function togglePlay() {
    if (state.playing) stopPlay();
    else startPlay();
  }

  function startPlay() {
    state.playing = true;
    $('btnPlay').textContent = '⏸️ พัก';
    clearTimeout(state.timer);
    const scheduleNextTick = () => {
      if (!state.playing) return;
      state.timer = setTimeout(() => {
        if (!state.playing) return;
        const prevTick = state.world.tick;
        const stepAmt = state.autoPauseHeadline ? 1 : state.speed;
        if (!stepSafe(stepAmt)) {
          renderHeader();
          return;
        }
        if (Math.floor(prevTick / 30) !== Math.floor(state.world.tick / 30)) saveAutosave();
        // FIX P1 #8: Never clobber focused search inputs / selects during Play!
        const ae = document.activeElement;
        const isTyping = ae && (ae.tagName === 'INPUT' || ae.tagName === 'SELECT' || ae.tagName === 'TEXTAREA');
        renderHeader();
        if (!isTyping) renderActiveTab();
        scheduleNextTick();
      }, 350);
    };
    scheduleNextTick();
  }

  function stopPlay() {
    state.playing = false;
    $('btnPlay').textContent = '▶️ เล่น';
    clearTimeout(state.timer);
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

  function getScrollKey(tab) {
    if (tab === 'parliament') return tab + ':' + state.parlSubTab;
    if (tab === 'elections') return tab + ':' + state.elecSubTab;
    if (tab === 'economy') return tab + ':' + state.econSubTab;
    if (tab === 'clusters') return tab + ':' + state.clusterSubTab;
    if (tab === 'security') return tab + ':' + state.secSubTab;
    if (tab === 'society') return tab + ':' + state.socSubTab;
    if (tab === 'chronicle') return tab + ':' + state.chronSubTab;
    return tab + ':main';
  }

  function renderActiveTab() {
    const t = state.activeTab;
    const key = getScrollKey(t);
    const el = $('mainView');
    const sameKey = state.lastRenderedTab === key;
    if (state.lastRenderedTab) {
      const boxEls = el.querySelectorAll('.table-wrap, [data-scroll-box]');
      const boxScrolls = [];
      boxEls.forEach((b) => boxScrolls.push({ top: b.scrollTop || 0, left: b.scrollLeft || 0 }));
      state.scrollMemory[state.lastRenderedTab] = {
        mainTop: el.scrollTop || 0,
        winY: typeof root.scrollY === 'number' ? root.scrollY : 0,
        boxes: boxScrolls
      };
    }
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

    if (sameKey && state.scrollMemory[key]) {
      const mem = state.scrollMemory[key];
      el.scrollTop = mem.mainTop || 0;
      const boxEls = el.querySelectorAll('.table-wrap, [data-scroll-box]');
      boxEls.forEach((b, i) => {
        if (mem.boxes[i]) {
          b.scrollTop = mem.boxes[i].top;
          b.scrollLeft = mem.boxes[i].left;
        }
      });
      if (mem.winY > 0 && typeof root.scrollTo === 'function') root.scrollTo(0, mem.winY);
    } else {
      el.scrollTop = 0;
    }
    state.lastRenderedTab = key;
  }

  // Reusable Mini SVG Sparkline (R4-19: renders clean Day-0 baseline & filters non-finite points)
  function renderSparkSvg(series, color, w = 220, h = 44) {
    const pts = (series || []).filter((p) => p && typeof p.val === 'number' && Number.isFinite(p.val)).slice(-80);
    if (pts.length === 0) return `<svg class="spark-mini" viewBox="0 0 ${w} ${h}"></svg>`;
    const col = sColor(color);
    if (pts.length === 1) {
      const midY = (h / 2).toFixed(1);
      return `<svg class="spark-mini" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none">
        <line x1="4" y1="${midY}" x2="${w - 4}" y2="${midY}" stroke="${col}" stroke-width="2" stroke-dasharray="4,3" opacity="0.7" />
        <circle cx="${w - 6}" cy="${midY}" r="3.2" fill="${col}" />
      </svg>`;
    }
    const vals = pts.map((p) => p.val);
    const min = Math.min(...vals);
    const max = Math.max(...vals);
    const rawSpan = max - min;
    const midY = (h / 2).toFixed(1);
    if (rawSpan < 0.001) {
      return `<svg class="spark-mini" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none">
        <line x1="4" y1="${midY}" x2="${w - 4}" y2="${midY}" stroke="${col}" stroke-width="2" />
        <circle cx="${w - 6}" cy="${midY}" r="3.2" fill="${col}" />
      </svg>`;
    }
    const poly = pts.map((p, i) => {
      const x = ((i / (pts.length - 1)) * (w - 8) + 4).toFixed(1);
      const y = (h - 5 - ((p.val - min) / rawSpan) * (h - 10)).toFixed(1);
      return `${x},${y}`;
    }).join(' ');
    return `<svg class="spark-mini" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none">
      <polyline fill="none" stroke="${col}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" points="${poly}"/>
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

  function getProvinceFillColor(w, pr, constituenciesByProv) {
    if (state.mapLayer === 'party') {
      const seats = (constituenciesByProv && constituenciesByProv[pr.id]) || w.constituencies.filter((c) => c.provinceId === pr.id);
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
    if (state.mapLayer === 'drought') return pr.droughtSeverity > 35 ? '#d97706' : pr.droughtSeverity > 15 ? '#fbbf24' : '#334155';
    if (state.mapLayer === 'army') {
      const aid = TH26.getProvinceArmyArea ? TH26.getProvinceArmyArea(pr.region) : 'ARMY1';
      return aid === 'ARMY1' ? '#f59e0b' : aid === 'ARMY2' ? '#10b981' : aid === 'ARMY3' ? '#38bdf8' : '#f43f5e';
    }
    if (state.mapLayer === 'cluster') {
      const cid = TH26.getProvinceCluster ? TH26.getProvinceCluster(pr.id) : 'RICE_GENERAL';
      const cm = { EEC: '#f59e0b', TOURISM_HUB: '#ec4899', FRUIT_EAST: '#a855f7', RUBBER_PALM: '#10b981', SUGARCANE_BELT: '#f97316', RICE_GENERAL: '#64748b' };
      return cm[cid] || '#64748b';
    }
    if (state.mapLayer === 'referendum') {
      const ref = w.constitution && w.constitution.lastReferendum;
      const pRef = ref && ref.provinces && ref.provinces[pr.id];
      if (!pRef) return '#334155';
      return pRef.yesPct >= 60 ? '#10b981' : pRef.yesPct > 50 ? '#34d399' : pRef.yesPct >= 40 ? '#f97316' : '#ef4444';
    }
    return pr.pm25 > 90 ? '#dc2626' : pr.pm25 > 55 ? '#f97316' : '#22c55e';
  }

  function buildThailandSvg(w) {
    const outlinePts = TH26.THAILAND_OUTLINE_GEO.map(([lo, la]) => geoToSvg(lo, la).join(',')).join(' ');
    const phuketPts = TH26.PHUKET_OUTLINE_GEO.map(([lo, la]) => geoToSvg(lo, la).join(',')).join(' ');
    const constituenciesByProv = Object.create(null);
    for (let i = 0; i < w.constituencies.length; i++) {
      const c = w.constituencies[i];
      if (!constituenciesByProv[c.provinceId]) constituenciesByProv[c.provinceId] = [];
      constituenciesByProv[c.provinceId].push(c);
    }
    const mpState = w.megaprojects;
    const renderCorridor = (proj, isCompleted) => {
      const pts = (proj.routeProvs || []).map((pid) => {
        const p = w.provinceById[pid];
        return p ? geoToSvg(p.lon, p.lat).join(',') : null;
      }).filter(Boolean).join(' ');
      if (!pts || (proj.routeProvs || []).length < 2) return '';
      const col = sColor(proj.color || '#f59e0b');
      const dash = isCompleted ? '' : ' stroke-dasharray="5,3"';
      const sw = isCompleted ? '2.8' : '2.1';
      const op = isCompleted ? '0.88' : '0.78';
      return `<polyline class="mega-corridor" points="${pts}" fill="none" stroke="${col}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round"${dash} opacity="${op}"><title>${esc(proj.shortName || proj.name)} (${isCompleted ? 'เปิดใช้งานแล้ว' : esc(proj.phaseLabelTh || proj.phase)})</title></polyline>`;
    };
    const corridorLines = mpState ? [
      ...(mpState.completed || []).map((p) => renderCorridor(p, true)),
      ...(mpState.active || []).map((p) => renderCorridor(p, false))
    ].join('') : '';

    const nodes = w.provinces.map((pr) => {
      const [x, y] = geoToSvg(pr.lon, pr.lat);
      const fill = getProvinceFillColor(w, pr, constituenciesByProv);
      const r = state.mapLayer === 'clan'
        ? Math.max(4.5, Math.min(11, 3 + (pr.clan ? pr.clan.power : 40) / 11))
        : Math.max(4.5, Math.min(12, 3.8 + Math.sqrt(pr.seats) * 1.45));
      const isSel = pr.id === state.selectedProvinceId;
      const clanTxt = pr.clan ? ` | ${pr.clan.familyName} (พลัง ${pr.clan.power})` : '';
      const tip = `${pr.name} (${pr.seats} เขต) | พอใจ ${pr.approval}%${clanTxt}`;
      return `<g class="prov-node" data-prov="${sId(pr.id)}">
        <title>${esc(tip)}</title>
        <circle cx="${x}" cy="${y}" r="${Math.max(16, r + 8)}" fill="transparent" />
        <circle cx="${x}" cy="${y}" r="${r.toFixed(1)}" fill="${fill}" stroke="${isSel ? '#ffffff' : '#0d0b08'}" stroke-width="${isSel ? 2.6 : 1}" />
        ${isSel ? `<circle cx="${x}" cy="${y}" r="${(r + 4.5).toFixed(1)}" fill="none" stroke="#fbbf24" stroke-width="1.8" />` : ''}
      </g>`;
    }).join('');

    // R4-03: BMR Zoom Inset Box in Gulf of Thailand (x=268, y=420 — never overlaps Isan!)
    const bmrCoords = [
      { id: 'PTE', x: 358, y: 450 },
      { id: 'NBI', x: 350, y: 484 },
      { id: 'NPT', x: 294, y: 492 },
      { id: 'BKK', x: 358, y: 522 },
      { id: 'SKN', x: 312, y: 542 },
      { id: 'SPK', x: 396, y: 548 }
    ];
    const bmrNodes = bmrCoords.map((pos) => {
      const pr = w.provinceById[pos.id];
      if (!pr) return '';
      const fill = getProvinceFillColor(w, pr, constituenciesByProv);
      const isSel = pr.id === state.selectedProvinceId;
      return `<g class="prov-node" data-prov="${sId(pr.id)}">
        <title>${esc(pr.name)} (${pr.seats} เขต)</title>
        <circle cx="${pos.x}" cy="${pos.y}" r="22" fill="transparent" />
        <circle cx="${pos.x}" cy="${pos.y}" r="14" fill="${fill}" stroke="${isSel ? '#ffffff' : '#0d0b08'}" stroke-width="${isSel ? 2.4 : 1.2}" />
        <text x="${pos.x}" y="${pos.y + 3.5}" text-anchor="middle" fill="#f5efe4" paint-order="stroke" stroke="#0d0b08" stroke-width="2.6" font-size="10" font-weight="800">${esc(pr.id)}</text>
      </g>`;
    }).join('');

    return `<svg class="map-svg" viewBox="0 0 440 612">
      <rect width="440" height="612" fill="#0a0806" />
      <polygon points="${outlinePts}" fill="#1a150e" stroke="#4a3d2b" stroke-width="1.8" />
      <polygon points="${phuketPts}" fill="#1a150e" stroke="#4a3d2b" stroke-width="1.4" />
      <g class="mega-corridors">${corridorLines}</g>
      ${nodes}
      <g>
        <rect x="268" y="420" width="160" height="156" rx="9" fill="#14100a" stroke="#574832" stroke-width="1.2" />
        <text x="278" y="435" fill="#fbbf24" font-size="10.5" font-weight="700">ขยาย กทม.-ปริมณฑล</text>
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
    const isWatched = getWatchList(w, 'provinceIds').includes(pr.id);

    const layerBtns = [
      ['party', 'สีพรรค สส.'], ['clan', '👑 บ้านใหญ่'], ['army', '🛡️ กองทัพภาค'],
      ['cluster', '🏭 คลัสเตอร์'], ['approval', 'ความพอใจ'],
      ['sme', 'สุขภาพ SME'], ['flood', 'น้ำท่วม'], ['drought', 'ภัยแล้ง'], ['pm25', 'ฝุ่น PM2.5'], ['referendum', '🗳️ ผลประชามติ']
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
      if (state.mapLayer === 'drought') {
        return '<span><i class="dot" style="background:#d97706"></i>ภัยแล้งหนัก (&gt;35)</span><span><i class="dot" style="background:#fbbf24"></i>เริ่มแล้ง (16–35)</span><span><i class="dot" style="background:#334155"></i>ปกติ (≤15)</span>';
      }
      if (state.mapLayer === 'referendum') {
        const ref = w.constitution && w.constitution.lastReferendum;
        if (!ref) return '<span class="muted">ยังไม่มีผลประชามติระดับประเทศ (รอสภาผ่านร่างแก้ รธน. วาระ 3)</span>';
        return `<span><b>${esc(ref.shortTitle)}</b> (ทั่วประเทศ ${pct(ref.nationalYesPct)}%)</span><span><i class="dot" style="background:#10b981"></i>เห็นชอบสูง (≥60%)</span><span><i class="dot" style="background:#34d399"></i>เห็นชอบ (&gt;50%)</span><span><i class="dot" style="background:#f97316"></i>ไม่เห็นชอบ (40–50%)</span><span><i class="dot" style="background:#ef4444"></i>คว่ำหนัก (&lt;40%)</span>`;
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
          <h3>${esc(provLabel(w, pr))} <span class="badge">${esc(TH26.REGIONS[pr.region].name)}</span></h3>
          <button class="btn-sm ${isWatched ? 'active' : ''}" data-watch-prov="${sId(pr.id)}">${isWatched ? '★ ติดตามอยู่' : '☆ ติดตามจังหวัด'}</button>
        </div>
        <div class="kpi-row">
          <div class="kpi"><div class="kpi-l">ประชากร</div><div class="kpi-v">${fmtFix(num(pr.popK) / 1000, 2)} ล้านคน</div></div>
          <div class="kpi"><div class="kpi-l">GPP จังหวัด</div><div class="kpi-v">${fmtInt(pr.gppB)} พันล.</div></div>
          <div class="kpi"><div class="kpi-l">ความพอใจ</div><div class="kpi-v">${pct(pr.approval)}%</div></div>
          <div class="kpi"><div class="kpi-l">ฝุ่น / ท่วม / แล้ง</div><div class="kpi-v">${num(pr.pm25)} / ${pct(pr.floodSeverity)} / ${pct(pr.droughtSeverity)}</div></div>
        </div>

        <div class="subbox">
          ${(() => {
            const isElGov = TH26.isElectedGovernorProvince ? TH26.isElectedGovernorProvince(w, pr) : pr.isSpecial;
            const govBadge = pr.isSpecial
              ? 'ข้าราชการการเมือง (เลือกตั้ง กทม. • ไม่มีซี)'
              : isElGov
                ? 'ข้าราชการการเมือง (เลือกตั้งโดยตรง • ไม่มีซี)'
                : 'ข้าราชการประจำ มท. (บริหารสูง S2 / เทียบซี 10)';
            return `<div><b>ผู้ว่าราชการจังหวัด:</b> ${gov ? `<a href="#" data-npc="${sId(gov.id)}">${esc(gov.name)}</a>` : '-'} <span class="badge">${govBadge}</span></div>`;
          })()}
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

    const senSeatsCount = num(w.constitution && w.constitution.senateSeats, 200);
    const billRows = w.parliament.recentBills.map((b) => `<tr>
      <td>${esc(b.dateTh)}</td>
      <td>${esc(b.title)}</td>
      <td>${num(b.yesVotes)}-${num(b.noVotes)}</td>
      <td>${senSeatsCount > 0 ? `${num(b.senateYes)}/${senSeatsCount}` : '<span class="muted">สภาเดี่ยว</span>'}</td>
      <td class="${b.passed ? 'pos' : 'neg'}">${esc(b.statusTh)}</td>
    </tr>`).join('') || '<tr><td colspan="5" class="muted">ยังไม่มีร่างกฎหมายเข้าสภา</td></tr>';

    const debateRows = w.parliament.debateHistory.map((d) => `<tr>
      <td>${esc(d.dateTh)}</td><td>${esc(d.type)}</td><td>${d.isPM ? '👑 ' : ''}${esc(d.targetName)}</td>
      <td>ไม่ไว้วางใจ ${num(d.noConfVotes)} / ไว้วางใจ ${num(d.confVotes)}</td>
      <td class="${d.ousted ? 'neg' : 'pos'}">${d.ousted ? 'พ้นตำแหน่ง!' : 'รอดมติ'}</td>
    </tr>`).join('') || '<tr><td colspan="5" class="muted">ยังไม่มีประวัติซักฟอก ม.151</td></tr>';

    const ch = w.constitution || (TH26.Constitution && TH26.Constitution.createDefault());
    const actAm = ch && ch.activeAmendment;
    const subTabBar = `<div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:10px">
      <button class="btn-sm ${state.parlSubTab === 'overview' ? 'active' : ''}" data-parl-sub="overview">🏛️ ครม. &amp; ร่างกฎหมาย</button>
      <button class="btn-sm ${state.parlSubTab === 'constitution' ? 'active' : ''}" data-parl-sub="constitution">📜 รัฐธรรมนูญ &amp; ประชามติ${actAm ? ' (กำลังพิจารณา!)' : ''}</button>
    </div>`;

    if (state.parlSubTab === 'constitution' && ch) {
      const senModeLabel = ch.senateSeats === 0
        ? 'สภาเดี่ยว (ยุบ สว. แล้ว)'
        : (ch.senateSelectionMode === 'DIRECT_ELECTION' ? 'เลือกตั้งโดยตรง 77 จังหวัด' : 'เลือกกันเอง 20 กลุ่มอาชีพ');
      const govModeLabel = ch.electedGovernorMode === 'ALL_76'
        ? 'เลือกตั้งผู้ว่าฯ ครบ 76 จังหวัด'
        : ch.electedGovernorMode === 'TIER1_15' ? 'นำร่องเลือกตั้งผู้ว่าฯ 15 จว.เศรษฐกิจ' : 'แต่งตั้งจากส่วนกลาง (ยกเว้น กทม.)';
      const formulaLabel = ch.electoralFormula === 'MMP' ? 'จัดสรรปันส่วนผสม (MMP Top-up)' : 'ระบบคู่ขนาน (Parallel 400+100)';

      let activeBox = '<div class="subbox muted">ขณะนี้ยังไม่มีร่างแก้ไขเพิ่มเติมรัฐธรรมนูญค้างพิจารณาในรัฐสภา (พรรคการเมืองและภาคประชาชนจะเสนอขึ้นเองตามเงื่อนไขการเมือง)</div>';
      if (actAm) {
        const s1 = actAm.stage1Votes;
        const s3 = actAm.stage3Votes;
        const ccTxt = actAm.ccReviewStatus === 'ALLOWED' ? 'ศาล รธน. ยกคำร้อง (เดินหน้าต่อได้)'
          : actAm.ccReviewStatus === 'REQUIRE_REFERENDUM' ? 'ศาล รธน. ชี้ขาดให้ทำประชามติ 77 จังหวัด'
          : 'ยังไม่ยื่นตีความ';
        activeBox = `<div class="alert-box" style="margin-bottom:10px">
          <div><b>📜 ร่างแก้ รธน. ที่กำลังพิจารณา: ${esc(actAm.title)}</b></div>
          <div style="margin-top:4px;font-size:12px">ผู้เสนอ: <b>${esc(actAm.proposerLabel)}</b> • สถานะ: <span class="badge b-head">${esc(actAm.stageLabelTh)}</span> • ศาล รธน.: ${esc(ccTxt)}</div>
          ${s1 ? `<div style="margin-top:4px;font-size:12px">ผลวาระ 1: สส. ${num(s1.houseYes)}/${num(s1.houseYes + s1.houseNo)} (เกณฑ์ ${num(s1.houseNeed)})${s1.activeSenSeats > 0 ? ` | สว. ${num(s1.senateYes)}/${num(s1.activeSenSeats)} (เกณฑ์ ${num(s1.senNeed)})` : ''}</div>` : ''}
          ${s3 ? `<div style="margin-top:4px;font-size:12px">ผลวาระ 3: สส. ${num(s3.houseYes)}/${num(s3.houseYes + s3.houseNo)}${s3.activeSenSeats > 0 ? ` | สว. ${num(s3.senateYes)}/${num(s3.activeSenSeats)}` : ''} | ฝ่ายค้าน ${num(s3.oppYes)}</div>` : ''}
          ${actAm.stage === 'REFERENDUM' ? `<div style="margin-top:4px;font-size:12px"><b>🗳️ นับถอยหลังประชามติ 77 จังหวัด: เหลือ ${num(actAm.referendumDaysLeft)} วัน</b> (โพลคาดการณ์เห็นชอบ ${pct(actAm.referendumPollYesPct)}%)</div>` : ''}
        </div>`;
      }

      const lastRef = ch.lastReferendum;
      const refBox = lastRef
        ? `<div class="subbox" style="margin-top:10px">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
              <div><b>🗳️ ผลประชามติล่าสุด (${esc(lastRef.dateTh)}): ${esc(lastRef.shortTitle)}</b></div>
              <button class="btn-sm" data-open-ref-map="1">🗺️ ดูแผนที่ 77 จังหวัด</button>
            </div>
            <div style="margin-top:4px;font-size:12px">เห็นชอบทั่วประเทศ <b class="${lastRef.passed ? 'pos' : 'neg'}">${pct(lastRef.nationalYesPct)}%</b> (ไม่เห็นชอบ ${pct(lastRef.nationalNoPct)}%) • ผู้มาใช้สิทธิ์ ${pct(lastRef.nationalTurnoutPct)}% • เห็นชอบนำ <b>${num(lastRef.yesProvinces)}</b> จว. / ไม่เห็นชอบนำ <b>${num(lastRef.noProvinces)}</b> จว. • ผล: <b class="${lastRef.passed ? 'pos' : 'neg'}">${lastRef.passed ? 'ผ่านประชามติ!' : 'คว่ำร่างแก้ไข'}</b></div>
          </div>`
        : '<div class="subbox muted" style="margin-top:10px">ยังไม่มีประวัติการจัดทำประชามติ 77 จังหวัด</div>';

      const histRows = (ch.amendmentHistory || []).map((a) => `<tr>
        <td>${esc(a.dateTh)}</td><td><b>${esc(a.title)}</b></td><td class="pos">ประกาศใช้แล้ว</td>
      </tr>`).join('') || '<tr><td colspan="3" class="muted">ยังไม่มีการแก้ไขรัฐธรรมนูญสำเร็จ</td></tr>';

      const attRows = (ch.amendmentAttempts || []).map((a) => `<tr>
        <td>${esc(a.dateTh)}</td><td>${esc(a.title)}</td><td>${esc(a.proposerLabel || '-')}</td>
        <td class="${a.passed ? 'pos' : 'neg'}">${a.passed ? 'ผ่านบังคับใช้' : esc(a.stageFailed || 'ตกไป')}</td>
      </tr>`).join('') || '<tr><td colspan="4" class="muted">ยังไม่มีประวัติญัตติขอแก้รัฐธรรมนูญ</td></tr>';

      const allPats = (TH26.ConstitutionalPolitics && TH26.ConstitutionalPolitics.PATTERNS) || [];
      const availPats = allPats.filter((p) => !p.isAlreadyActive(ch));
      const curSelPat = availPats.some((p) => p.id === state.selectedAmendPatternId) ? state.selectedAmendPatternId : (availPats[0] ? availPats[0].id : '');
      state.selectedAmendPatternId = curSelPat;
      const patOpts = availPats.map((p) => `<option value="${esc(p.id)}" ${p.id === curSelPat ? 'selected' : ''}>[${esc(p.categoryTh)}] ${esc(p.shortTitle)}${p.requiresReferendum ? ' (ประชามติ)' : ''}</option>`).join('');
      const sandboxBox = availPats.length ? `<div class="subbox" style="margin-top:10px">
        <div style="font-size:12px;margin-bottom:6px"><b>⚡ โหมดทดลองผู้สังเกตการณ์ (God-Sandbox):</b> ทดลองยื่นร่างแก้รัฐธรรมนูญเข้าสู่วาระที่ 1 ทันที</div>
        <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center">
          <select id="selAmendPattern" class="input-sm" style="flex:1;min-width:200px">${patOpts}</select>
          <button class="btn-sm" data-propose-amend="1" ${actAm || w.election.active ? 'disabled' : ''}>📜 เสนอร่างเข้าสภา</button>
        </div>
      </div>` : '';

      el.innerHTML = `${subTabBar}${activeBox}
      <div class="grid-2">
        <div class="card">
          <h3>📜 โครงสร้างรัฐธรรมนูญที่บังคับใช้อยู่ปัจจุบัน</h3>
          <div class="kpi-row" style="margin-top:8px">
            <div class="kpi"><div class="kpi-l">สูตรเลือกตั้ง (500 สส.)</div><div class="kpi-v" style="font-size:13px">${esc(formulaLabel)}</div></div>
            <div class="kpi"><div class="kpi-l">เกณฑ์ขั้นต่ำ / E-Vote</div><div class="kpi-v" style="font-size:13px">${num(ch.partyListThresholdPct, 0)}% / ${ch.digitalVotingEnabled ? 'เปิดใช้' : 'ปกติ'}</div></div>
            <div class="kpi"><div class="kpi-l">วุฒิสภา (${num(ch.senateSeats, 200)} คน)</div><div class="kpi-v" style="font-size:13px">${esc(senModeLabel)}</div></div>
            <div class="kpi"><div class="kpi-l">วาระสภา / เพดานนายกฯ</div><div class="kpi-v" style="font-size:13px">${num(ch.houseTermYears, 4)} ปี / ${ch.pmTermLimitYears === 0 ? 'ไม่จำกัด' : num(ch.pmTermLimitYears, 8) + ' ปี'}</div></div>
            <div class="kpi"><div class="kpi-l">ผู้ว่าราชการจังหวัด</div><div class="kpi-v" style="font-size:13px">${esc(govModeLabel)}</div></div>
            <div class="kpi"><div class="kpi-l">ภาษีท้องถิ่น / เพดานหนี้</div><div class="kpi-v" style="font-size:13px">${num(ch.localFiscalSharePct, 30)}% / ${num(ch.constitutionalDebtCeilingPct, 70)}% GDP</div></div>
            <div class="kpi"><div class="kpi-l">ม.151 / เลือกนายกฯ ตรง</div><div class="kpi-v" style="font-size:13px">${ch.constructiveM151 ? 'เชิงสร้างสรรค์' : 'ปกติ'} / ${ch.directPmElection ? 'เลือกตรง' : 'สภาเลือก'}</div></div>
            <div class="kpi"><div class="kpi-l">ยุบพรรค / ถอดถอนองค์กรอิสระ</div><div class="kpi-v" style="font-size:13px">${ch.partyDissolutionRestricted ? 'จำกัดเฉพาะ กก.บห.' : 'ปกติ'} / ${ch.parliamentCanImpeachWatchdog ? 'ถอดถอนได้' : 'ไม่ได้'}</div></div>
          </div>
          ${refBox}
          ${sandboxBox}
        </div>
        <div class="card">
          <h3>ทำเนียบการแก้ไขรัฐธรรมนูญที่บังคับใช้แล้ว (${(ch.amendmentHistory || []).length})</h3>
          <div class="table-wrap" style="max-height:190px"><table><thead><tr><th>วันที่</th><th>สาระสำคัญที่แก้ไข</th><th>สถานะ</th></tr></thead><tbody>${histRows}</tbody></table></div>
          <h3 style="margin-top:12px">ประวัติญัตติแก้รัฐธรรมนูญทั้งหมด (3 วาระ &amp; ประชามติ)</h3>
          <div class="table-wrap" style="max-height:210px"><table><thead><tr><th>วันที่</th><th>ร่างแก้ไข</th><th>ผู้เสนอ</th><th>ผลลัพธ์</th></tr></thead><tbody>${attRows}</tbody></table></div>
        </div>
      </div>`;
      const selAm = $('selAmendPattern');
      if (selAm) selAm.onchange = (ev) => { state.selectedAmendPatternId = ev.target.value; };
      return;
    }

    const chBar = ch ? `<div class="subbox" style="margin-bottom:10px"><b>📜 ${esc(ch.charterName)}</b> • สส. ${num(ch.constituencySeats, 400)} เขต + ${num(ch.partyListSeats, 100)} บัญชีรายชื่อ (${ch.electoralFormula === 'MMP' ? 'MMP' : 'คู่ขนาน'}, วาระ ${num(ch.houseTermYears, 4)} ปี) • สว. ${num(ch.senateSeats, 200)} คน (วาระ ${num(ch.senateTermYears, 5)} ปี) • แก้ไข รธน. แล้ว <b>${(ch.amendmentHistory || []).length}</b> ครั้ง</div>` : '';
    el.innerHTML = `${subTabBar}${chBar}${nc ? `<div class="alert-box"><b>🔥 กำลังอยู่ในศึกอภิปรายไม่ไว้วางใจ (ม.151)!</b> เป้าหมาย: <b>${nc.isPM ? 'นายกรัฐมนตรี ' : ''}${esc(nc.targetName)}</b> | น้ำหนักหลักฐาน ${pct(nc.evidenceScore)}/100 | ลงมติวันที่ ${esc(TH26.tickToDateObj(num(nc.voteTick)).th)}</div>` : ''}
    <div class="grid-2">
      <div class="card">
        <h3>คณะรัฐมนตรี 20 กระทรวง (รวมสำนักนายกฯ)</h3>
        <div class="table-wrap"><table><thead><tr><th>กระทรวง</th><th>รัฐมนตรี</th><th>โควตาพรรค</th><th>ผลงาน</th><th>แผลฉาว</th></tr></thead><tbody>${cabRows}</tbody></table></div>
      </div>
      <div class="card">
        <h3>การพิจารณาร่างกฎหมาย &amp; งบประมาณประจำปี (${senSeatsCount > 0 ? `สส. 500 + สว. ${senSeatsCount}` : 'สภาเดี่ยว 500 สส.'})</h3>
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
    const watchedParties = getWatchList(w, 'partyIds');
    const partyRows = w.parties.filter((p) => p.active).sort((a, b) => b.totalSeats - a.totalSeats).map((p) => {
      const ldr = w.npcById[p.leaderId];
      const isWp = watchedParties.includes(p.id);
      return `<tr>
        <td><button class="btn-sm watch-star ${isWp ? 'active' : ''}" style="margin-right:4px" data-watch-party="${sId(p.id)}" title="ติดตามพรรค">${isWp ? '★' : '☆'}</button><i class="dot" style="background:${sColor(p.color)}"></i><b>${esc(p.name)}</b></td>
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

    const elecSubBar = `<div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:10px">
      <button class="btn-sm ${state.elecSubTab === 'overview' ? 'active' : ''}" data-elec-sub="overview">🗳️ พรรคการเมือง &amp; ตลาดดูด</button>
      <button class="btn-sm ${state.elecSubTab === 'factions' ? 'active' : ''}" data-elec-sub="factions">🧩 มุ้งในพรรค &amp; สัญญา</button>
    </div>`;

    if (state.elecSubTab === 'factions') {
      const mou = w.parliament && w.parliament.coalitionMou;
      const pork = w.parliament && w.parliament.lastPorkSummary;
      const mouBox = mou
        ? `<div class="${mou.crossIdeology ? 'alert-box' : 'subbox'}" style="margin-bottom:10px">
            <b>🤝 สัตยาบัน MOU รัฐบาล (${esc(mou.dateTh)}):</b> พรรคร่วม ${esc((mou.partnerNames || []).join(' + '))} • ระยะห่างอุดมการณ์ <b>${num(mou.ideologyGap)}</b> จุด
            ${mou.crossIdeology ? ` • <span class="neg"><b>จับมือข้ามขั้ว!</b> (แรงต้านฐานเสียงเหลือ ${num(mou.backlashMonthsLeft)} เดือน)</span>` : ' • <span class="pos">อุดมการณ์ไปในทิศทางเดียวกัน</span>'}
            ${pork ? ` • <b>งบลงพื้นที่ล่าสุด (${esc(pork.dateTh)}):</b> จัดสรร ${num(pork.totalPorkB)} พันล้าน ให้ ${num(pork.boostedProvs)} จังหวัดฐานเสียง` : ''}
          </div>`
        : '';

      const facRows = [];
      w.parties.filter((p) => p.active && Array.isArray(p.factions) && p.factions.length).sort((a, b) => b.totalSeats - a.totalSeats).forEach((p) => {
        p.factions.forEach((fc) => {
          const satCls = num(fc.satisfaction) < 42 ? 'neg' : num(fc.satisfaction) >= 65 ? 'pos' : '';
          facRows.push(`<tr>
            <td><i class="dot" style="background:${sColor(p.color)}"></i><b>${esc(p.name)}</b></td>
            <td>${esc(fc.name)}${fc.cobraReady ? ' <span class="badge b-head">งูเห่าพร้อม!</span>' : ''}</td>
            <td><a href="#" data-npc="${sId(fc.leaderId)}">${esc(fc.leaderName)}</a></td>
            <td><b>${num(fc.seatCount)}</b></td>
            <td>${p.inGovernment ? `${num(fc.actualMinisters)}/${num(fc.quotaMinisters)}` : '<span class="muted">ฝ่ายค้าน</span>'}</td>
            <td class="${satCls}">${pct(fc.satisfaction)}% / ${pct(fc.loyalty)}%</td>
            <td><button class="btn-sm" data-fac-revolt="${sId(p.id)}|${sId(fc.id)}" ${elObj.active ? 'disabled' : ''}>⚡ ทดสอบ</button></td>
          </tr>`);
        });
      });

      const statusLabel = (st) => st === 'KEPT' ? '<span class="pos">ทำสำเร็จ!</span>'
        : st === 'BROKEN' ? '<span class="neg">ผิดสัญญา (1.6x)</span>'
        : st === 'BLOCKED_EXTERNALLY' ? '<span class="muted">ถูกสกัดนอกสภา (30%)</span>'
        : 'กำลังติดตาม';

      const pledgeRows = ((w.parliament && w.parliament.activePledges) || []).map((pl) => `<tr>
        <td><b>${esc(pl.partyName)}</b></td>
        <td>${esc(pl.title)}</td>
        <td>${esc(TH26.tickToDateObj(num(pl.deadlineTick)).th)}</td>
        <td>${statusLabel(pl.status)}</td>
      </tr>`).join('') || '<tr><td colspan="4" class="muted">ยังไม่มีคำสัญญาหาเสียงที่กำลังติดตาม</td></tr>';

      const plHistRows = ((w.parliament && w.parliament.pledgeHistory) || []).slice(0, 12).map((h) => `<tr>
        <td>${esc(h.dateTh)}</td><td>${esc(h.partyName)}</td><td>${esc(h.title)}</td><td>${statusLabel(h.status)}</td>
      </tr>`).join('') || '<tr><td colspan="4" class="muted">ยังไม่มีประวัติประเมินคำสัญญา</td></tr>';

      el.innerHTML = `${elecSubBar}${mouBox}
      <div class="grid-2">
        <div class="card">
          <h3>🧩 มุ้งการเมืองในพรรค (พรรคตั้งแต่ 35 สส. ขึ้นไป)</h3>
          <div class="table-wrap"><table><thead><tr><th>พรรค</th><th>ชื่อมุ้ง</th><th>แกนนำมุ้ง</th><th>เสียง</th><th>โควตา ครม.</th><th>พอใจ/ภักดี</th><th>ทดลอง</th></tr></thead><tbody>${facRows.join('') || '<tr><td colspan="7" class="muted">ไม่มีพรรคขนาดใหญ่ที่มีมุ้งการเมือง</td></tr>'}</tbody></table></div>
        </div>
        <div class="card">
          <h3>📋 สมุดพกคำสัญญาหาเสียง (โทษผิดสัญญา 1.6x | ถูกสกัดนอกสภา 30%)</h3>
          <div class="table-wrap" style="max-height:200px"><table><thead><tr><th>พรรค</th><th>นโยบายที่หาเสียงไว้</th><th>เส้นตาย 2 ปี</th><th>สถานะ</th></tr></thead><tbody>${pledgeRows}</tbody></table></div>
          <h3 style="margin-top:12px">ประวัติการทวงสัญญา &amp; ผลลัพธ์</h3>
          <div class="table-wrap" style="max-height:180px"><table><thead><tr><th>วันที่</th><th>พรรค</th><th>นโยบาย</th><th>ผล</th></tr></thead><tbody>${plHistRows}</tbody></table></div>
        </div>
      </div>`;
      return;
    }

    el.innerHTML = `${elecSubBar}${elObj.active ? `<div class="alert-box"><b>🗳️ อยู่ระหว่างหาเสียงเลือกตั้ง 45 วัน!</b> เหตุผล: ${esc(elObj.reasonTh)} | เหลืออีก <b>${num(elObj.daysLeft)} วัน</b> (เข้าคูหา ${esc(TH26.tickToDateObj(num(elObj.voteTick)).th)})</div>` : ''}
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
    if (TH26.Sovereign && TH26.Sovereign.ensureState) TH26.Sovereign.ensureState(w);
    const eco = w.economy;
    const dev = eco.development;
    const sv = w.sovereign || { bondYield10YPct: 2.55, creditRating: 'BBB+', outlook: 'STABLE', bidToCover: 2.15, foreignHoldingPct: 16.5, history: [] };
    const econSubBar = `<div class="toolbar" style="margin-bottom:10px;gap:6px;flex-wrap:wrap">
      <button class="btn-sm ${state.econSubTab === 'overview' ? 'active' : ''}" data-econ-sub="overview">📈 ภาพรวมเศรษฐกิจ &amp; หุ้น SET</button>
      <button class="btn-sm ${state.econSubTab === 'sovereign' ? 'active' : ''}" data-econ-sub="sovereign">📊 พันธบัตร &amp; นโยบายโครงสร้าง (เรตติ้ง ${esc(sv.creditRating)})</button>
    </div>`;
    if (state.econSubTab === 'sovereign') {
      renderSovereignRegimesSubTab(el, econSubBar);
      return;
    }

    const watchedCorps = getWatchList(w, 'corpIds');
    const corpRows = eco.corporations.slice().sort((a, b) => b.marketCapB - a.marketCapB).map((c) => {
      const isWc = watchedCorps.includes(c.id);
      return `<tr>
      <td><button class="btn-sm watch-star ${isWc ? 'active' : ''}" style="margin-right:4px" data-watch-corp="${sId(c.id)}" title="ติดตามหุ้น">${isWc ? '★' : '☆'}</button><b>${esc(c.ticker)}</b></td>
      <td>${esc(c.name)}<div class="muted" style="font-size:11px">${esc(c.sectorName)}</div></td>
      <td><a href="#" data-npc="${sId(c.ceoId)}">${esc(c.ceoName)}</a></td>
      <td>${fmtFix(c.price, 2)} บ.</td>
      <td class="${num(c.changePct) >= 0 ? 'pos' : 'neg'}">${num(c.changePct) >= 0 ? '+' : ''}${num(c.changePct)}%</td>
      <td>${fmtFix(c.profitMarginPct, 1)}%</td>
      <td>${fmtInt(c.marketCapB)} พันล.</td>
    </tr>`;
    }).join('');

    const devBars = [
      ['โครงสร้างพื้นฐาน', dev.infra], ['อุตสาหกรรม S-Curve', dev.industry],
      ['การศึกษาและทักษะ', dev.education], ['สาธารณสุข', dev.health],
      ['ภูมิอากาศ/จัดการน้ำ', dev.climate], ['เสถียรภาพการคลัง', dev.fiscal]
    ].map(([l, v]) => `<div class="bar-row"><span>${esc(l)}</span><div class="bar-bg"><div class="bar-fg" style="width:${pct(v)}%"></div></div><b>${pct(v)}</b></div>`).join('');

    el.innerHTML = `${econSubBar}${renderFourKpiSparkGrid(w)}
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
        <h4 style="margin-top:12px">ภาพรวมบริษัทจดทะเบียนเด่น 10 อันดับ (ราคาเทียบตั้งต้น)</h4>
        <div class="pill-wrap">
          ${eco.corporations.slice().sort((a, b) => b.marketCapB - a.marketCapB).slice(0, 10).map((c) => {
            const rawDiff = ((c.price - c.openPrice) / Math.max(1, c.openPrice)) * 100;
            const diffVal = Math.abs(rawDiff) < 0.05 ? 0 : rawDiff;
            const diffStr = diffVal.toFixed(1);
            return `<span class="pill" data-npc="${sId(c.ceoId)}">${esc(c.ticker)} <b class="${diffVal >= 0 ? 'pos' : 'neg'}">${diffVal >= 0 ? '+' : ''}${diffStr}%</b></span>`;
          }).join('')}
        </div>
      </div>
      <div class="card">
        <h3>กระดานหุ้นบริษัทใหญ่ (${eco.corporations.length} บริษัท)</h3>
        <div class="table-wrap"><table><thead><tr><th>ย่อ</th><th>บริษัท / อุตสาหกรรม</th><th>ซีอีโอ</th><th>ราคา</th><th>วัน</th><th>อัตรากำไร</th><th>มาร์เก็ตแคป</th></tr></thead><tbody>${corpRows}</tbody></table></div>
      </div>
    </div>`;
  }

  function renderSovereignRegimesSubTab(el, econSubBar) {
    const w = state.world;
    if (TH26.Sovereign && TH26.Sovereign.ensureState) TH26.Sovereign.ensureState(w);
    const eco = w.economy;
    const sv = w.sovereign || { bondYield10YPct: 2.55, creditRating: 'BBB+', outlook: 'STABLE', bidToCover: 2.15, foreignHoldingPct: 16.5, history: [] };
    const pr = w.policyRegimes || {};
    const specs = (TH26.Sovereign && TH26.Sovereign.POLICY_SPECS) || {};
    const eff = (TH26.Sovereign && TH26.Sovereign.getEffects) ? TH26.Sovereign.getEffects(w) : { taxReliefMonthly: 0, growthOffset: 0, fdiOffset: 0, exportOffset: 0, ftOffset: 0 };

    const outlookTh = sv.outlook === 'POSITIVE' ? 'เชิงบวก (Positive)' : sv.outlook === 'NEGATIVE' ? 'เชิงลบ (Negative)' : 'มีเสถียรภาพ (Stable)';
    const ratingCls = ['AAA', 'AA+', 'AA', 'AA-', 'A+', 'A', 'A-'].includes(sv.creditRating) ? 'pos' : ['BBB-', 'BB+'].includes(sv.creditRating) ? 'neg' : '';

    const regimeRows = Object.keys(specs).map((k) => {
      const sp = specs[k];
      const cur = pr[k];
      const lbl = (sp.labels && sp.labels[cur]) ? sp.labels[cur] : String(cur);
      return `<tr>
        <td><b>${esc(sp.labelTh)}</b></td>
        <td><span class="badge">${esc(lbl)}</span></td>
        <td><button class="btn-sm" data-cycle-regime="${sId(k)}">🔄 สลับนโยบาย (God-Sandbox)</button></td>
      </tr>`;
    }).join('');

    const histRows = (sv.history || []).slice(0, 12).map((h) => `<tr>
      <td>${esc(h.dateTh)}</td>
      <td><b class="${h.change === 'UPGRADE' ? 'pos' : 'neg'}">${esc(h.rating)}</b></td>
      <td>${h.change === 'UPGRADE' ? '<span class="pos">ปรับเพิ่มอันดับ</span>' : '<span class="neg">หั่นอันดับ</span>'}</td>
      <td>${fmtFix(h.yieldPct, 2)}%</td>
      <td>${num(h.debtPct)}%</td>
    </tr>`).join('') || '<tr><td colspan="5" class="muted">ยังไม่มีการปรับเปลี่ยนอันดับความน่าเชื่อถือจากระดับเริ่มต้น</td></tr>';

    el.innerHTML = econSubBar + `
      <div class="kpi-row">
        <div class="kpi"><div class="kpi-l">เครดิตเรตติ้งประเทศไทย</div><div class="kpi-v ${ratingCls}">${esc(sv.creditRating)}</div><div class="muted" style="font-size:10px">${esc(outlookTh)}</div></div>
        <div class="kpi"><div class="kpi-l">บอนด์ยีลด์รัฐบาล 10 ปี</div><div class="kpi-v">${fmtFix(sv.bondYield10YPct, 2)}%</div></div>
        <div class="kpi"><div class="kpi-l">ดอกเบี้ยเฉลี่ยหนี้สาธารณะ</div><div class="kpi-v">${fmtFix(eco.avgDebtCouponPct || 2.65, 2)}%</div></div>
        <div class="kpi"><div class="kpi-l">Bid-to-Cover ประมูลพันธบัตร</div><div class="kpi-v ${num(sv.bidToCover) < 1.55 ? 'neg' : 'pos'}">${fmtFix(sv.bidToCover, 2)}x</div></div>
        <div class="kpi"><div class="kpi-l">สัดส่วนต่างชาติถือบอนด์</div><div class="kpi-v">${fmtFix(sv.foreignHoldingPct, 1)}%</div></div>
      </div>
      <div class="subbox" style="margin-bottom:10px">
        <b>ผลรวมเชิงโครงสร้างของ 8 คันโยก + เรตติ้งปัจจุบัน:</b>
        ดุลการคลังรายเดือน ${eff.taxReliefMonthly < -0.0005 ? '<span class="pos">' + fmtFix(-eff.taxReliefMonthly, 3) + '% ช่วยลดหนี้</span>' : eff.taxReliefMonthly > 0.0005 ? '<span class="neg">-' + fmtFix(eff.taxReliefMonthly, 3) + '% เพิ่มภาระหนี้</span>' : '<span>สมดุล (0.000%)</span>'} |
        GDP ${eff.growthOffset >= 0 ? '+' : ''}${fmtFix(eff.growthOffset, 2)}% |
        เงินเฟ้อ ${num(eff.inflationOffset) >= 0 ? '+' : ''}${fmtFix(eff.inflationOffset, 2)}% |
        FDI ${eff.fdiOffset >= 0 ? '+' : ''}${fmtFix(eff.fdiOffset, 1)} |
        ส่งออก ${eff.exportOffset >= 0 ? '+' : ''}${fmtFix(eff.exportOffset, 1)} |
        SME ${num(eff.smeOffset) >= 0 ? '+' : ''}${fmtFix(eff.smeOffset, 1)} |
        ค่าไฟ Ft ${eff.ftOffset >= 0 ? '+' : ''}${fmtFix(eff.ftOffset, 2)} บ. |
        ชะลอสูงวัย -${fmtFix(eff.agingRelief, 1)}%
      </div>
      <div class="grid-2">
        <div class="card">
          <h3>🎛️ 8 คันโยกนโยบายโครงสร้างประเทศ (Human Core &amp; God-Sandbox)</h3>
          <div class="table-wrap"><table><thead><tr><th>คันโยกนโยบาย</th><th>สถานะปัจจุบัน</th><th>ทดลองปรับ</th></tr></thead><tbody>${regimeRows}</tbody></table></div>
        </div>
        <div class="card">
          <h3>📜 ประวัติการจัดอันดับความน่าเชื่อถือไทย (Credit Rating History)</h3>
          <div class="table-wrap"><table><thead><tr><th>วันที่</th><th>อันดับ</th><th>ทิศทาง</th><th>ยีลด์ 10 ปี</th><th>หนี้/GDP</th></tr></thead><tbody>${histRows}</tbody></table></div>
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
    const mp = w.megaprojects || { active: [], completed: [], structuralGdpBoost: 0, floodMitigationPct: 0, droughtMitigationPct: 0 };
    const subBar = `<div class="toolbar" style="margin-bottom:10px;gap:6px;flex-wrap:wrap">
      <button class="btn-sm ${state.clusterSubTab === 'overview' ? 'active' : ''}" data-cluster-sub="overview">🏭 คลัสเตอร์ &amp; รัฐวิสาหกิจ</button>
      <button class="btn-sm ${state.clusterSubTab === 'megaprojects' ? 'active' : ''}" data-cluster-sub="megaprojects">🏗️ เมกะโปรเจกต์ชาติ (${(mp.active || []).length} สร้าง / ${(mp.completed || []).length} เสร็จ)</button>
    </div>`;
    if (state.clusterSubTab === 'megaprojects') {
      renderMegaprojectsSubTab(el, subBar);
      return;
    }

    const cropList = Object.values(cl.crops || {}).map((c) => `<div class="bar-row">
      <span>${esc(c.name)}</span>
      <div class="bar-bg"><div class="bar-fg" style="width:${pct(c.health)}%"></div></div>
      <b>${pct(c.health)}% • ราคา ${num(c.priceIdx, 100)}</b>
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

    el.innerHTML = subBar + `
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

  function renderMegaprojectsSubTab(el, subBar) {
    const w = state.world;
    const mp = w.megaprojects || { active: [], completed: [], structuralGdpBoost: 0, floodMitigationPct: 0, droughtMitigationPct: 0 };
    const ext = w.external || {};
    const cl = w.clusters || {};
    const catalog = (TH26.Megaprojects && TH26.Megaprojects.CATALOG) ? TH26.Megaprojects.CATALOG : [];
    const usedIds = new Set([...(mp.active || []).map((p) => p.templateId), ...(mp.completed || []).map((p) => p.templateId)]);
    const availTpls = catalog.filter((t) => !usedIds.has(t.id));

    const activeRows = (mp.active || []).map((p) => `<tr>
      <td><span style="display:inline-block;width:9px;height:9px;border-radius:50%;background:${sColor(p.color || '#f59e0b')};margin-right:5px"></span><b>${esc(p.shortName || p.name)}</b><div class="muted" style="font-size:11px">${esc(routeLabel(w, p.routeProvs))}</div></td>
      <td><span class="badge">${esc(p.phaseLabelTh || p.phase)}</span>${num(p.delayMonths) > 0 ? ` <span class="neg" style="font-size:11px">(ล่าช้า ${num(p.delayMonths)} ด.)</span>` : ''}</td>
      <td><div class="bar-bg"><div class="bar-fg" style="width:${pct(p.progressPct)}%"></div></div><div class="muted" style="font-size:11px">${fmtFix(p.progressPct, 1)}% (${num(p.monthsElapsed)}/${num(p.durationMonths)} ด.)</div></td>
      <td><b>${esc(p.contractorTicker || '-')}</b><div class="muted" style="font-size:11px">${esc(p.contractorName || '-')}</div></td>
      <td>${fmtFix(p.spentB, 1)} / ${fmtFix(p.budgetB, 1)} พันล.${num(p.overrunPct) > 0 ? ` <span class="neg">(+${num(p.overrunPct)}%)</span>` : ''}</td>
    </tr>`).join('') || '<tr><td colspan="5" class="muted">ยังไม่มีเมกะโปรเจกต์ที่กำลังก่อสร้างในขณะนี้ (รัฐบาลจะพิจารณาอนุมัติอัตโนมัติตามสมอง NPC และวินัยการคลัง)</td></tr>';

    const doneRows = (mp.completed || []).map((p) => `<div class="subbox">
      <div class="toolbar"><span><span style="display:inline-block;width:9px;height:9px;border-radius:50%;background:${sColor(p.color || '#10b981')};margin-right:5px"></span><b>${esc(p.name)}</b></span><span class="badge b-gov">เปิดใช้งานแล้ว</span></div>
      <div class="muted" style="font-size:11px">เส้นทาง: ${esc(routeLabel(w, p.routeProvs))} | ผู้รับเหมาหลัก: <b>${esc(p.contractorTicker || '-')}</b> | ใช้งบจริง ${fmtFix(p.spentB, 1)} พันล. (เสร็จ ${esc(p.completedDateTh || '-')})</div>
    </div>`).join('') || '<div class="muted">ยังไม่มีเมกะโปรเจกต์ที่ก่อสร้างแล้วเสร็จ</div>';

    const launchBtns = availTpls.map((t) => `<div class="subbox" style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
      <div><b>${esc(t.shortName)}</b> <span class="muted">(${num(t.costB)} พันล. • ${Math.round(num(t.durationMonths) / 12)} ปี • ${esc(routeLabel(w, t.routeProvs))})</span></div>
      <button class="btn-sm" data-launch-mega="${sId(t.id)}">🏗️ อนุมัติเริ่มโครงการ</button>
    </div>`).join('') || '<div class="muted">เมกะโปรเจกต์แห่งชาติครบทั้ง 12 โครงการแล้ว!</div>';

    el.innerHTML = subBar + `
      <div class="kpi-row">
        <div class="kpi"><div class="kpi-l">โบนัสศักยภาพ GDP ถาวร</div><div class="kpi-v pos">+${fmtFix(mp.structuralGdpBoost, 2)}%</div></div>
        <div class="kpi"><div class="kpi-l">โบนัส FDI เชิงโครงสร้าง</div><div class="kpi-v pos">+${fmtFix(ext.structuralFdiOffset, 1)}</div></div>
        <div class="kpi"><div class="kpi-l">โบนัสส่งออกเชิงโครงสร้าง</div><div class="kpi-v pos">+${fmtFix(ext.structuralExportOffset, 1)}</div></div>
        <div class="kpi"><div class="kpi-l">ลดต้นทุนค่าไฟ Ft ถาวร</div><div class="kpi-v pos">${fmtFix(cl.structuralFtOffset, 2)} บ.</div></div>
        <div class="kpi"><div class="kpi-l">ลดความรุนแรงน้ำท่วม/แล้ง</div><div class="kpi-v">-${num(mp.floodMitigationPct)}% / -${num(mp.droughtMitigationPct)}%</div></div>
      </div>
      <div class="card" style="margin-bottom:10px">
        <h3>🚧 เมกะโปรเจกต์ที่กำลังประมูล / เวนคืน EIA / ก่อสร้าง (${(mp.active || []).length} โครงการ)</h3>
        <div class="table-wrap"><table><thead><tr><th>โครงการ &amp; แนวเส้นทาง</th><th>สถานะ/เฟส</th><th>ความคืบหน้า</th><th>ผู้รับเหมา SET</th><th>งบที่ใช้ / วงเงิน</th></tr></thead><tbody>${activeRows}</tbody></table></div>
      </div>
      <div class="grid-2">
        <div class="card">
          <h3>🏛️ ทำเนียบเมกะโปรเจกต์ที่เปิดใช้งานจริงแล้ว (${(mp.completed || []).length}/12)</h3>
          ${doneRows}
        </div>
        <div class="card">
          <h3>⚡ อนุมัติเมกะโปรเจกต์ทันที (God-Sandbox / เลือกโครงการ)</h3>
          <div class="muted" style="font-size:11px;margin-bottom:8px">เส้นทางเมกะโปรเจกต์ที่กำลังสร้าง (เส้นประ) และเปิดใช้งานแล้ว (เส้นทึบ) จะแสดงบนแผนที่ 77 จังหวัดโดยอัตโนมัติ</div>
          ${launchBtns}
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
    const df = w.defense || { readiness: 62, arsenal: [], frontiers: [], emergencyDecreeDaysLeft: 0, nonAlignedVendors: { RUS: 62 }, procurementLog: [] };
    const sc = w.spaceCyber || { satellitesActive: 1, reconSatelliteLaunched: false, spaceportStatus: 'NOT_STARTED', spaceportProgressPct: 0, spaceRevenueB: 0, cyberShield: 58, infoWarfareMult: 1.04, cyberLog: [] };
    const secSubBar = `<div class="toolbar" style="margin-bottom:10px;gap:6px;flex-wrap:wrap">
      <button class="btn-sm ${state.secSubTab === 'overview' ? 'active' : ''}" data-sec-sub="overview">🛡️ ความมั่นคง &amp; 4 ภาค</button>
      <button class="btn-sm ${state.secSubTab === 'defense' ? 'active' : ''}" data-sec-sub="defense">⚔️ จัดซื้ออาวุธ &amp; ชายแดน (พร้อมรบ ${pct(df.readiness)}%)</button>
      <button class="btn-sm ${state.secSubTab === 'space' ? 'active' : ''}" data-sec-sub="space">🛰️ อวกาศ &amp; ไซเบอร์ (เกราะ ${pct(sc.cyberShield)}%)</button>
    </div>`;
    if (state.secSubTab === 'defense') { renderDefenseSubTab(el, secSubBar); return; }
    if (state.secSubTab === 'space') { renderSpaceCyberSubTab(el, secSubBar); return; }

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

    el.innerHTML = secSubBar + `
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
          <div data-scroll-box style="max-height:420px;overflow-y:auto">${opRows}</div>
        </div>
      </div>`;
  }

  function renderDefenseSubTab(el, secSubBar) {
    const w = state.world;
    const df = w.defense || { readiness: 62, arsenal: [], frontiers: [], emergencyDecreeDaysLeft: 0, nonAlignedVendors: { RUS: 62 }, procurementLog: [] };
    const catalog = (TH26.Defense && TH26.Defense.ARMS_CATALOG) || [];
    const vendorTh = (b) => ({ USA: 'สหรัฐฯ', CHN: 'จีน', EU: 'ยุโรป', JPN_KOR: 'ญี่ปุ่น-เกาหลีใต้', ASEAN: 'อาเซียน', RUS: 'รัสเซีย/นอกขั้ว' }[b] || (TH26.BLOC_LABELS_TH && TH26.BLOC_LABELS_TH[b]) || b);
    const frontierRows = (df.frontiers || []).map((f) => `<tr>
      <td><b>${esc(f.name)}</b><div class="muted" style="font-size:11px">${esc((f.provIds || []).map((pid) => (w.provinceById && w.provinceById[pid] ? w.provinceById[pid].name : pid)).join(', '))}</div></td>
      <td><div class="bar-bg"><div class="bar-fg" style="width:${pct(f.tension)}%"></div></div><b>${pct(f.tension)}%</b></td>
    </tr>`).join('');
    const logRows = (df.procurementLog || []).slice(0, 10).map((l) => `<tr>
      <td>${esc(l.dateTh)}</td><td><b>${esc(l.name)}</b></td><td>${esc(vendorTh(l.vendorBloc))}</td><td>${num(l.costB)} พันล.</td><td>${esc(l.buyerName)}${l.flagged ? ' <span class="neg">(จับตา)</span>' : ''}</td>
    </tr>`).join('') || '<tr><td colspan="5" class="muted">ยังไม่มีการจัดซื้ออาวุธใหม่</td></tr>';
    // R3-12: Display ALL 12 arms systems with quota badge & per-model cooldown state
    const buyBtns = catalog.map((a) => {
      const chk = (TH26.Defense && TH26.Defense.canProcureSystem)
        ? TH26.Defense.canProcureSystem(w, a.id)
        : { ok: true, reason: 'OK', owned: 0, maxQty: a.maxQty || 2, cooldownDaysLeft: 0 };
      const btnLabel = chk.reason === 'MAX_QUOTA' ? 'ครบโควตา'
        : chk.reason === 'COOLDOWN' ? `รอ ${num(chk.cooldownDaysLeft)} วัน`
        : (chk.owned > 0 ? 'ซื้อล็อตเพิ่ม' : 'ซื้อ');
      return `<div class="subbox" style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap">
        <span><b>${esc(a.name)}</b> <span class="muted">(${esc(vendorTh(a.vendorBloc))} • ${num(a.costB)} พันล.)</span> <span class="badge">${num(chk.owned)}/${num(chk.maxQty)}</span></span>
        <button class="btn-sm arms-row-btn" data-procure-arm="${sId(a.id)}" ${chk.ok ? '' : 'disabled'}>${esc(btnLabel)}</button>
      </div>`;
    }).join('');

    el.innerHTML = secSubBar + `
      <div class="kpi-row">
        <div class="kpi"><div class="kpi-l">ความพร้อมรบกองทัพไทย</div><div class="kpi-v pos">${pct(df.readiness)}/100</div></div>
        <div class="kpi"><div class="kpi-l">ยุทโธปกรณ์ในคลัง</div><div class="kpi-v">${(df.arsenal || []).length}/${catalog.length} แบบ</div></div>
        <div class="kpi"><div class="kpi-l">ความสัมพันธ์สายนอกขั้ว (รัสเซีย)</div><div class="kpi-v">${pct(df.nonAlignedVendors && df.nonAlignedVendors.RUS)}/100</div></div>
        <div class="kpi"><div class="kpi-l">พ.ร.ก. ฉุกเฉิน 14 วัน</div><div class="kpi-v ${num(df.emergencyDecreeDaysLeft) > 0 ? 'neg' : ''}">${num(df.emergencyDecreeDaysLeft) > 0 ? 'เหลือ ' + num(df.emergencyDecreeDaysLeft) + ' วัน' : 'ปกติ'}</div></div>
      </div>
      <div class="grid-2">
        <div class="card">
          <div class="toolbar"><h3>🚧 แนวชายแดน &amp; พ.ร.ก. ฉุกเฉิน</h3><button class="btn-sm" data-proclaim-emergency="1" ${num(df.emergencyDecreeDaysLeft) > 0 ? 'disabled' : ''}>🚨 ประกาศ พ.ร.ก. ฉุกเฉิน 14 วัน</button></div>
          <div class="table-wrap"><table><thead><tr><th>แนวชายแดน</th><th>ความตึงเครียด</th></tr></thead><tbody>${frontierRows}</tbody></table></div>
          <h4 style="margin-top:10px">ประวัติจัดหาอาวุธยุทโธปกรณ์</h4>
          <div class="table-wrap" style="max-height:200px"><table><thead><tr><th>วันที่</th><th>ระบบอาวุธ</th><th>ขั้ว</th><th>งบ</th><th>ผู้อนุมัติ</th></tr></thead><tbody>${logRows}</tbody></table></div>
        </div>
        <div class="card">
          <h3>⚔️ แค็ตตาล็อกจัดซื้อยุทโธปกรณ์ (${catalog.length} ระบบ • God-Sandbox)</h3>
          <div data-scroll-box style="max-height:460px;overflow-y:auto">${buyBtns}</div>
        </div>
      </div>`;
  }

  function renderSpaceCyberSubTab(el, secSubBar) {
    const w = state.world;
    const sc = w.spaceCyber || { satellitesActive: 1, reconSatelliteLaunched: false, spaceportStatus: 'NOT_STARTED', spaceportProgressPct: 0, spaceRevenueB: 0, spaceportSpentB: 0, cyberShield: 58, infoWarfareMult: 1.04, cyberLog: [] };
    const statusTh = sc.spaceportStatus === 'OPERATIONAL' ? 'เปิดใช้งานเชิงพาณิชย์แล้ว!' : sc.spaceportStatus === 'CONSTRUCTION' ? 'กำลังก่อสร้าง' : sc.spaceportStatus === 'PLANNING' ? 'กำลังศึกษาความเหมาะสม' : 'ยังไม่เริ่มโครงการ';
    const spProvName = provLabel(w, sc.spaceportProvId || 'CPN');
    const satCost = num(TH26.SpaceCyber && TH26.SpaceCyber.RECON_SATELLITE_COST_B, 9.5);
    const spTotal = num(TH26.SpaceCyber && TH26.SpaceCyber.SPACEPORT_TOTAL_COST_B, 75);
    const cLogs = (sc.cyberLog || []).filter(Boolean).map((c) => `<div class="subbox"><b>${esc(c.dateTh)}</b> — ${esc(c.title)} <span class="badge">${esc(c.outcome)}</span></div>`).join('') || '<div class="muted">ยังไม่มีเหตุการณ์โจมตีไซเบอร์ล่าสุด</div>';

    el.innerHTML = secSubBar + `
      <div class="kpi-row">
        <div class="kpi"><div class="kpi-l">ตัวคูณข่าวกรอง/ดาวเทียม</div><div class="kpi-v pos">${fmtFix(sc.infoWarfareMult, 2)}x</div></div>
        <div class="kpi"><div class="kpi-l">เกราะป้องกันไซเบอร์ชาติ</div><div class="kpi-v">${pct(sc.cyberShield)}/100</div></div>
        <div class="kpi"><div class="kpi-l">ดาวเทียมประจำการ</div><div class="kpi-v">${num(sc.satellitesActive)} ดวง</div></div>
        <div class="kpi"><div class="kpi-l">ท่าอวกาศยานภาคใต้</div><div class="kpi-v">${esc(statusTh)}</div></div>
        <div class="kpi"><div class="kpi-l">รายได้อุตสาหกรรมอวกาศ</div><div class="kpi-v pos">${fmtFix(sc.spaceRevenueB, 1)} พันล./ปี</div></div>
      </div>
      <div class="grid-2">
        <div class="card">
          <h3>🚀 ยุทธศาสตร์อวกาศไทย (ท่าอวกาศยานภาคใต้ &amp; ดาวเทียมสอดแนม)</h3>
          <div class="subbox">ความคืบหน้าท่าอวกาศยาน (${esc(spProvName)}): <div class="bar-bg"><div class="bar-fg" style="width:${pct(sc.spaceportProgressPct)}%"></div></div> <b>${fmtFix(sc.spaceportProgressPct, 1)}%</b> • ใช้งบสะสม <b>${fmtFix(sc.spaceportSpentB, 1)}</b> / ${num(spTotal)} พันล.</div>
          <div class="toolbar" style="margin-top:8px;gap:6px">
            <button class="btn-sm" data-launch-sat="1" ${sc.reconSatelliteLaunched ? 'disabled' : ''}>🛰️ ปล่อยดาวเทียมสอดแนม (${satCost} พันล.)</button>
            <button class="btn-sm" data-start-spaceport="1" ${sc.spaceportStatus !== 'NOT_STARTED' ? 'disabled' : ''}>🚀 เริ่มโครงการท่าอวกาศยานใต้ (${spTotal} พันล.)</button>
          </div>
        </div>
        <div class="card">
          <h3>🛡️ บันทึกเหตุการณ์สงครามไซเบอร์ (MDES &amp; สมช.)</h3>
          <div data-scroll-box style="max-height:360px;overflow-y:auto">${cLogs}</div>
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
      rowOf('ผู้บัญชาการทหารสูงสุด (ผบ.ทสส.)', pil.brass.cdfId, pil.brass.cdfName),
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
          <div data-scroll-box style="max-height:200px;overflow-y:auto">${rulingRows}</div>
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
      <div class="muted" style="font-size:11px">${esc(m.dateTh)} • <span class="badge">${esc(REG_SHORT_TH[m.agency] || m.agency)}</span></div>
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
          <div data-scroll-box style="max-height:200px;overflow-y:auto">${mergerRows}</div>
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
  // TAB 5: LIVING SOCIAL MEDIA WINDOW, MULTI-CATEGORY NEWSROOM & CITIZEN GROUPS
  // ============================================================================
  function renderMediaEntityLink(w, npcId, provId) {
    const bits = [];
    if (npcId && w.npcById[npcId]) {
      bits.push(`<a href="#" data-npc="${sId(npcId)}">👤 ${esc(w.npcById[npcId].name)}</a>`);
    }
    if (provId && w.provinceById[provId]) {
      bits.push(`<a href="#" data-prov="${sId(provId)}">📍 ${esc(provLabel(w, provId))}</a>`);
    }
    return bits.join(' • ');
  }

  function renderSocietyTab(el) {
    const w = state.world;
    if (TH26.MediaEngine) TH26.MediaEngine.ensureMediaStreams(w);
    const med = w.society.media;
    const activeSub = state.socSubTab || 'social';

    const subBar = `<div class="toolbar" style="margin-bottom:10px;gap:6px;flex-wrap:wrap">
      <div style="display:flex;gap:6px;flex-wrap:wrap">
        <button class="btn-sm ${activeSub === 'social' ? 'active' : ''}" data-soc-sub="social">📱 โลกโซเชียล (#เทรนด์ &amp; เพจ)</button>
        <button class="btn-sm ${activeSub === 'news' ? 'active' : ''}" data-soc-sub="news">📰 หน้าต่างข่าวสาร (${(med.newsroom || []).length})</button>
        <button class="btn-sm ${activeSub === 'groups' ? 'active' : ''}" data-soc-sub="groups">👥 กลุ่มประชาชน 8 กลุ่ม &amp; ม็อบ (${w.society.activeProtests.length})</button>
      </div>
    </div>`;

    const pulseKpis = `<div class="kpi-row">
      <div class="kpi"><div class="kpi-l">ความพอใจรวมประชาชน</div><div class="kpi-v">${pct(w.society.overallApproval)}%</div></div>
      <div class="kpi"><div class="kpi-l">ความเชื่อมั่นสื่อหลัก</div><div class="kpi-v ${num(med.mediaTrust) < 42 ? 'neg' : 'pos'}">${pct(med.mediaTrust)}/100</div></div>
      <div class="kpi"><div class="kpi-l">กระแสไวรัลโซเชียล</div><div class="kpi-v">${pct(med.socialViralTemp)}/100</div></div>
      <div class="kpi"><div class="kpi-l">ความแรงข่าวปลอม/IO</div><div class="kpi-v ${num(med.fakeNewsHeat) > 60 ? 'neg' : ''}">${pct(med.fakeNewsHeat)}/100</div></div>
      <div class="kpi"><div class="kpi-l">ม็อบที่กำลังชุมนุม</div><div class="kpi-v ${w.society.activeProtests.length > 0 ? 'neg' : ''}">${w.society.activeProtests.length} จุด</div></div>
    </div>`;

    if (activeSub === 'social') {
      const trends = Array.isArray(med.trends) ? med.trends : [];
      const feedAll = Array.isArray(med.socialFeed) ? med.socialFeed : [];
      const tagF = state.socialTagFilter || 'ALL';
      const catF = state.socialCatFilter || 'ALL';

      const filteredPosts = feedAll.filter((p) => {
        if (tagF !== 'ALL' && !(Array.isArray(p.hashtags) && p.hashtags.includes(tagF))) return false;
        if (catF !== 'ALL' && p.category !== catF) return false;
        return true;
      });

      const trendRows = trends.map((tr) => {
        const sentCls = tr.sentiment === 'POS' ? 'pos' : tr.sentiment === 'NEG' ? 'neg' : 'muted';
        const isAct = tagF === tr.tag;
        return `<div class="trend-item ${isAct ? 'active' : ''}" data-soc-tag="${esc(tr.tag)}">
          <div class="trend-top">
            <span class="trend-tag">#${num(tr.rank)} ${esc(tr.tag)}</span>
            <span class="badge ${tr.sentiment === 'NEG' ? 'verify-warn' : tr.sentiment === 'POS' ? 'verify-ok' : ''}">${fmtFix(tr.postCountK, 1)}K โพสต์</span>
          </div>
          <div class="${sentCls}" style="font-size:11px;margin-top:3px">ความร้อนแรง ${pct(tr.heatScore)}/100 • ${esc(tr.sourceTh)}</div>
          <div class="muted" style="font-size:10.5px;margin-top:2px">⚡ ${esc(tr.impactTh)}</div>
        </div>`;
      }).join('') || '<div class="muted">กำลังคำนวณกระแสแฮชแท็ก...</div>';

      const catBtns = [
        ['ALL', 'ทั้งหมด'], ['POLITICS', '🏛️ การเมือง'], ['ECONOMY', '📈 เศรษฐกิจ/หุ้น'],
        ['SPORTS', '⚽ กีฬา/Soft Power'], ['SOCIETY', '🌤️ สังคม/ภูมิภาค'], ['FACTCHECK', '🕵️ เช็กชัวร์']
      ].map(([k, lbl]) => `<button class="btn-sm ${catF === k ? 'active' : ''}" data-soc-cat="${k}">${lbl}</button>`).join('');

      const postCards = filteredPosts.map((p) => {
        const tagChips = (p.hashtags || []).map((tg) => `<span class="hashtag" data-soc-tag="${esc(tg)}">${esc(tg)}</span>`).join('');
        const voicesHtml = (p.netizenVoices && p.netizenVoices.length)
          ? `<div class="social-voices">${p.netizenVoices.map((v) => `<div>💬 ${esc(v)}</div>`).join('')}</div>` : '';
        const linkHtml = renderMediaEntityLink(w, p.npcId, p.provId);
        return `<div class="social-card">
          <div class="social-head">
            <div class="social-page">
              <div class="social-avatar">${esc(p.avatar || '📱')}</div>
              <div>
                <div><b>${esc(p.pageName)}</b> <span class="muted" style="font-size:11px">${esc(p.handle)}</span></div>
                <div class="muted" style="font-size:11px">${esc(p.dateTh)} • <span class="badge ${p.verified ? 'verify-ok' : 'verify-fake'}">${esc(p.badge)}</span></div>
              </div>
            </div>
            ${linkHtml ? `<div style="font-size:11px">${linkHtml}</div>` : ''}
          </div>
          <div style="font-weight:700;margin-bottom:3px">${esc(p.headline)}</div>
          <div style="font-size:12px">${esc(p.body)}</div>
          <div style="margin-top:4px">${tagChips}</div>
          ${voicesHtml}
          <div class="source-strip">📊 <b>แหล่งคำนวณจริง:</b> ${esc(p.sourceTh)}</div>
          <div class="impact-strip">⚡ <b>ผลกระทบในเกม:</b> ${esc(p.impactTh)}</div>
          <div class="social-stats">
            <span>❤️ ${fmtFix(p.likesK, 1)}K ถูกใจ</span>
            <span>🔁 ${fmtFix(p.repostsK, 1)}K รีโพสต์</span>
            <span>💬 ${fmtFix(p.commentsK, 1)}K คอมเมนต์</span>
          </div>
        </div>`;
      }).join('') || '<div class="subbox muted">ไม่พบโพสต์โซเชียลที่ตรงกับแฮชแท็กหรือหมวดที่เลือก (กดปุ่มล้างตัวกรองเพื่อดูทั้งหมด)</div>';

      el.innerHTML = `${subBar}${pulseKpis}
      <div class="soc-layout">
        <div class="card">
          <div class="toolbar">
            <h3>🔥 เทรนด์ไทยมาแรง (Top 6)</h3>
            ${tagF !== 'ALL' ? `<button class="btn-sm" data-soc-tag="ALL">ล้าง ${esc(tagF)}</button>` : ''}
          </div>
          <div class="muted" style="font-size:11px;margin-bottom:8px">คลิก #แฮชแท็ก เพื่อกรองฟีด • อันดับ 1 ส่งแรงสั่นสะเทือนสู่เสถียรภาพ/ตลาด/ความนิยมจริง</div>
          ${trendRows}
        </div>
        <div class="card">
          <div class="toolbar">
            <h3>📱 ฟีดเพจดังโซเชียลไทย (${filteredPosts.length}/${feedAll.length})</h3>
            <div style="display:flex;flex-wrap:wrap;gap:4px">${catBtns}</div>
          </div>
          <div data-scroll-box style="max-height:560px;overflow-y:auto">${postCards}</div>
        </div>
      </div>`;
      return;
    }

    if (activeSub === 'news') {
      const newsAll = Array.isArray(med.newsroom) ? med.newsroom : [];
      const catF = state.newsCatFilter || 'ALL';
      const cats = (TH26.MediaEngine && TH26.MediaEngine.NEWS_CATEGORIES) || [
        { id: 'ALL', label: '📰 หน้าแรก (ทั้งหมด)' },
        { id: 'POLITICS', label: '🏛️ การเมือง' },
        { id: 'ECONOMY', label: '📈 เศรษฐกิจ & หุ้น' },
        { id: 'SPORTS', label: '⚽ กีฬา & Soft Power' },
        { id: 'SOCIETY', label: '🌤️ สังคม & ภัยพิบัติ' },
        { id: 'WORLD_SEC', label: '🌍 ต่างประเทศ & ความมั่นคง' },
        { id: 'FACTCHECK', label: '🛡️ เช็กชัวร์ / Fact Check' }
      ];
      const filteredNews = newsAll.filter((a) => catF === 'ALL' || a.category === catF);
      const breakingArt = newsAll.find((a) => a.isBreaking) || newsAll[0];
      const leadArt = filteredNews[0] || null;
      const restNews = filteredNews.slice(1);

      const tickerHtml = breakingArt
        ? `<div class="news-ticker"><span class="badge verify-fake">⚡ ข่าวด่วนสด</span><b>${esc(breakingArt.outletName)}:</b><span>${esc(breakingArt.headline)}</span><span class="muted">(${esc(breakingArt.dateTh)})</span></div>`
        : '';

      const catBar = `<div style="display:flex;flex-wrap:wrap;gap:5px;margin-bottom:10px">${cats.map((c) => `<button class="btn-sm ${catF === c.id ? 'active' : ''}" data-news-cat="${esc(c.id)}">${esc(c.label)}</button>`).join('')}</div>`;

      const renderVerifyBadge = (art) => {
        if (art.factStatus === 'FAKE_IO') return `<span class="badge verify-fake">❌ ข่าวปลอม/IO • เชื่อมั่น ${pct(art.credibilityPct)}%</span>`;
        if (art.factStatus === 'MISLEADING') return `<span class="badge verify-warn">⚠️ ข้อมูลคลาดเคลื่อน • ${pct(art.credibilityPct)}%</span>`;
        return `<span class="badge verify-ok">✓ เช็กแหล่งจริงแล้ว • เชื่อมั่น ${pct(art.credibilityPct)}%</span>`;
      };

      const leadHtml = leadArt ? (() => {
        const lk = renderMediaEntityLink(w, leadArt.npcId, leadArt.provId);
        return `<div class="news-hero">
          <div class="news-meta">
            <span><span class="badge b-head">📌 ข่าวเด่นหมวด ${esc(leadArt.categoryTh)}</span> <b>${esc(leadArt.outletName)}</b> • ${esc(leadArt.dateTh)}</span>
            ${renderVerifyBadge(leadArt)}
          </div>
          <h3 style="margin:4px 0 6px 0;color:var(--gold-hi)">${esc(leadArt.headline)}</h3>
          <div style="font-size:12.5px">${esc(leadArt.lead)}</div>
          <div class="source-strip">📊 <b>แหล่งที่มา &amp; การคำนวณจริง:</b> ${esc(leadArt.sourceMetricTh)}</div>
          <div class="impact-strip">⚡ <b>ผลกระทบต่อโลกในเกม:</b> ${esc(leadArt.impactTh)}${lk ? ` • ${lk}` : ''}</div>
        </div>`;
      })() : '<div class="subbox muted">ยังไม่มีข่าวในหมวดที่เลือก (ลองกดเดินหน้าเวลา +30 วัน เพื่อติดตามข่าวใหม่)</div>';

      const cardsHtml = restNews.map((a) => {
        const lk = renderMediaEntityLink(w, a.npcId, a.provId);
        return `<div class="news-card">
          <div>
            <div class="news-meta">
              <span><b>${esc(a.outletName)}</b> <span class="badge">${esc(a.categoryTh)}</span></span>
              <span>${esc(a.dateTh)}</span>
            </div>
            <div style="margin-bottom:5px">${renderVerifyBadge(a)}</div>
            <div style="font-weight:700;font-size:13px;margin-bottom:4px">${esc(a.headline)}</div>
            <div style="font-size:12px;color:#e7dfd0">${esc(a.lead)}</div>
          </div>
          <div>
            <div class="source-strip">📊 ${esc(a.sourceMetricTh)}</div>
            <div class="impact-strip">⚡ ${esc(a.impactTh)}${lk ? ` • ${lk}` : ''}</div>
          </div>
        </div>`;
      }).join('');

      const spRows = (catF === 'ALL' || catF === 'SPORTS') && Array.isArray(med.sportsLog) && med.sportsLog.length
        ? `<div class="card" style="margin-top:10px">
            <h3>🏆 ผลแข่งขันกีฬาทีมชาติ &amp; Soft Power (คำนวณจริงจาก การศึกษา/สุขภาพ/Soft Power/รมว.ท่องเที่ยวฯ)</h3>
            <div class="table-wrap" style="max-height:200px"><table><thead><tr><th>วันที่</th><th>รายการ</th><th>สกอร์</th><th>โอกาสชนะจริง</th><th>ผลกระทบในเกม</th></tr></thead><tbody>${med.sportsLog.map((sp) => `<tr>
              <td>${esc(sp.dateTh)}</td>
              <td><b>${esc(sp.title)}</b></td>
              <td class="${sp.result === 'WIN' ? 'pos' : sp.result === 'LOSS' ? 'neg' : ''}">${esc(sp.scoreTh)}</td>
              <td>${pct(sp.winProbPct)}%</td>
              <td style="font-size:11px">${esc(sp.impactTh)}</td>
            </tr>`).join('')}</tbody></table></div>
          </div>`
        : '';

      el.innerHTML = `${subBar}${pulseKpis}${tickerHtml}
      <div class="card">
        <div class="toolbar">
          <h3>📰 หน้าต่างสำนักข่าวไทย (${filteredNews.length} รายงาน)</h3>
          <span class="muted" style="font-size:11px">ทุกพาดหัวอ้างอิงตัวเลขจำลองจริงและส่งผลย้อนกลับสู่เกม</span>
        </div>
        ${catBar}
        ${leadHtml}
        <div class="news-grid">${cardsHtml}</div>
      </div>${spRows}`;
      return;
    }

    const grpBars = w.society.groups.map((g) => `<div class="bar-row">
      <span>${esc(g.name)} (${pct(g.sharePct)}%)</span>
      <div class="bar-bg"><div class="bar-fg" style="width:${pct(g.approval)}%;background:${pct(g.approval) < 40 ? '#ef4444' : pct(g.approval) > 62 ? '#10b981' : '#f59e0b'}"></div></div>
      <b>${pct(g.approval)}%</b>
    </div>`).join('');

    const protRows = w.society.activeProtests.map((p) => `<div class="alert-box">
      <b>📢 ม็อบ${esc(p.groupName)}</b> ที่ ${esc(provLabel(w, p.provinceId || p.provinceName))} | ความร้อนแรง <b>${pct(p.intensity)}/100</b> | ชุมนุมมาแล้ว ${num(p.daysActive)} วัน
    </div>`).join('') || '<div class="subbox muted">ไม่มีการชุมนุมประท้วงขนาดใหญ่ในขณะนี้</div>';

    el.innerHTML = `${subBar}${pulseKpis}<div class="grid-2">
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
      <td class="${String(c.verdictTh || '').includes('ชี้มูล') ? 'neg' : 'muted'}">${esc(c.verdictTh || '-')}</td>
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
      <div class="muted" style="font-size:11px">${esc(ev.dateTh)} • ${esc((TH26.BLOC_LABELS_TH && TH26.BLOC_LABELS_TH[ev.bloc]) || ev.bloc)}</div>
      <b>${esc(ev.title)}</b>
      <div style="font-size:12px">${esc(ev.detail)}</div>
    </div>`).join('') || '<div class="muted">ยังไม่มีเหตุการณ์ช็อกใหญ่จากต่างประเทศ</div>';

    el.innerHTML = `<div class="kpi-row">
      <div class="kpi"><div class="kpi-l">น้ำมันดิบโลก</div><div class="kpi-v">$${fmtFix(ext.oilPriceUsd, 1)}/bbl</div></div>
      <div class="kpi"><div class="kpi-l">GDP โลก</div><div class="kpi-v">${num(ext.globalGrowthPct)}%</div></div>
      <div class="kpi"><div class="kpi-l">ดัชนีท่องเที่ยว</div><div class="kpi-v">${num(ext.tourismIndex)}</div></div>
      <div class="kpi"><div class="kpi-l">ดัชนี FDI / ส่งออก</div><div class="kpi-v">${num(ext.fdiIndex)} / ${num(ext.exportDemandIndex)}</div></div>
      <div class="kpi"><div class="kpi-l">น้ำท่วม / แล้ง / PM2.5</div><div class="kpi-v">${num(w.climate.floodIndex)} / ${num(w.climate.droughtIndex)} / ${num(w.climate.peakPm25)}</div></div>
    </div>
    <div class="grid-2">
      <div class="card"><h3>6 ขั้วมหาอำนาจ &amp; ความสัมพันธ์การทูต</h3><div class="table-wrap"><table><thead><tr><th>ขั้วอำนาจ</th><th>ความสัมพันธ์</th></tr></thead><tbody>${blocRows}</tbody></table></div></div>
      <div class="card"><h3>เหตุการณ์โลกที่ส่งผลต่อไทย</h3><div data-scroll-box style="max-height:360px;overflow-y:auto">${evRows}</div></div>
    </div>`;
  }

  // ============================================================================
  // TAB 8: NPC DIRECTORY & HUMAN CORE MIND INSPECTOR
  // ============================================================================
  function buildNpcListHtml(w, selectedId) {
    const q = state.npcSearch.trim().toLowerCase();
    const spk = w.pillars && w.pillars.speakers;
    const PAGE_SIZE = 50;
    const matched = w.npcs.filter((n) => {
      if (state.npcRoleFilter !== 'ALL') {
        if (state.npcRoleFilter === 'SPEAKER') {
          const isSpk = n.roleType === 'SPEAKER' || (spk && (n.id === spk.houseSpeakerId || n.id === spk.senateSpeakerId));
          if (!isSpk) return false;
        } else if (n.roleType !== state.npcRoleFilter) {
          return false;
        }
      }
      if (q && !n.name.toLowerCase().includes(q) && !(n.roleTitle || '').toLowerCase().includes(q)) return false;
      return true;
    });
    const total = matched.length;
    const maxPage = Math.max(0, Math.ceil(total / PAGE_SIZE) - 1);
    const page = Math.max(0, Math.min(state.npcPage || 0, maxPage));
    state.npcPage = page;
    const startIdx = page * PAGE_SIZE;
    const list = matched.slice(startIdx, startIdx + PAGE_SIZE);
    const rows = list.map((n) => `<tr class="${selectedId && n.id === selectedId ? 'row-sel' : ''}">
      <td><a href="#" data-npc="${sId(n.id)}">${esc(n.name)}</a> ${!n.alive ? '🕯️' : n.retired ? '🪑' : ''}</td>
      <td class="muted">${esc(n.roleTitle)}</td>
      <td>${Math.floor(num(n.age))}</td>
    </tr>`).join('') || '<tr><td colspan="3" class="muted">ไม่พบบุคคลที่ตรงเงื่อนไข</td></tr>';
    return { list, total, rows, page, maxPage, startIdx };
  }

  function renderNpcsTab(el) {
    const w = state.world;
    const { list, total, rows, page, maxPage, startIdx } = buildNpcListHtml(w, state.selectedNpcId);
    const npc = w.npcById[state.selectedNpcId] || list[0] || w.npcs[0];
    const facets = npc && npc.mind ? TH26.Mind.deriveFacets(npc) : null;
    const party = npc && npc.partyId ? getParty(npc.partyId) : null;
    const isWatched = npc && getWatchList(w, 'npcIds').includes(npc.id);

    const traitBars = npc && npc.mind && npc.mind.traits ? Object.keys(npc.mind.traits).map((k) => `<div class="bar-row">
      <span>${esc(TRAIT_LABELS_TH[k] || k)}</span><div class="bar-bg"><div class="bar-fg" style="width:${pct(npc.mind.traits[k])}%"></div></div><b>${pct(npc.mind.traits[k])}</b>
    </div>`).join('') : '';

    const logRows = npc && npc.mind && Array.isArray(npc.mind.log) && npc.mind.log.length ? npc.mind.log.filter(Boolean).map((lg) => `<div class="subbox">
      <div class="muted" style="font-size:11px">${esc(lg.dateTh)} • ${esc(formatDomainTh(lg.domain))}</div>
      <div>${esc(lg.reasonTh)}</div>
    </div>`).join('') : '<div class="muted">ยังไม่มีบันทึกการตัดสินใจสำคัญ</div>';

    const relRows = npc && npc.mind && Array.isArray(npc.mind.relations) && npc.mind.relations.length ? npc.mind.relations.filter(Boolean).slice(0, 6).map((r) => `<div class="muted" style="font-size:12px">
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
              <option value="LOCAL_EXEC" ${state.npcRoleFilter === 'LOCAL_EXEC' ? 'selected' : ''}>นายกเมืองพัทยา/ท้องถิ่นพิเศษ</option>
              <option value="CLAN_HEAD" ${state.npcRoleFilter === 'CLAN_HEAD' ? 'selected' : ''}>ผู้นำบ้านใหญ่</option>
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
        <div class="toolbar" style="margin-top:6px;margin-bottom:0">
          <div id="npcMatchNote" class="muted" style="font-size:11px">แสดง ${total ? `${startIdx + 1}–${startIdx + list.length}` : 0} จาก ${total} คน (หน้า ${page + 1}/${maxPage + 1})</div>
          <div style="display:flex;gap:4px">
            <button id="btnNpcPrev" class="btn-sm" data-npc-page="prev" ${page <= 0 ? 'disabled' : ''}>◀ ก่อนหน้า</button>
            <button id="btnNpcNext" class="btn-sm" data-npc-page="next" ${page >= maxPage ? 'disabled' : ''}>ถัดไป ▶</button>
          </div>
        </div>
      </div>

      <div class="card">
        ${npc ? `
        <div class="toolbar">
          <h3>🧠 ${esc(npc.name)} <span class="badge">${Math.floor(num(npc.age))} ปี</span></h3>
          <button class="btn-sm ${isWatched ? 'active' : ''}" data-watch-npc="${sId(npc.id)}">${isWatched ? '★ ติดตามอยู่' : '☆ ติดตาม'}</button>
        </div>
        <div class="subbox">
          <div><b>ตำแหน่ง:</b> ${esc(npc.roleTitle)} ${party ? `• <span class="badge" style="border-color:${sColor(party.color)}">${esc(party.name)}</span>` : ''}</div>
          ${npc.civilGrade ? `<div style="margin-top:3px"><b>🎖️ ประเภท/ระดับตำแหน่ง:</b> <span class="badge">${esc(npc.civilGrade.track)}</span> <span class="badge b-head">${esc(npc.civilGrade.code)} • ${esc(npc.civilGrade.cEquiv)}</span>${npc.networkTag ? ` <span class="badge">🔗 ${esc(npc.networkTag)}</span>` : ''}</div>` : (npc.networkTag ? `<div style="margin-top:3px"><b>🔗 สายรุ่น/เครือข่าย:</b> <span class="badge">${esc(npc.networkTag)}</span></div>` : '')}
          ${npc.appointment ? `<div style="margin-top:3px;color:#93c5fd"><b>📌 ที่มา / ผู้แต่งตั้ง:</b> ${esc(npc.appointment.appointedBy)}${npc.appointment.termYears ? ` (วาระ ${num(npc.appointment.termYears)} ปี)` : ''}${npc.appointment.appointerNpcId ? ` • ผู้เคาะชื่อ: <a href="#" data-npc="${sId(npc.appointment.appointerNpcId)}">${esc(npc.appointment.appointerNpcName)}</a> <span class="badge">${esc(npc.appointment.selectionStyle || '')}</span>` : ''}<div class="muted" style="font-size:11px">${esc(npc.appointment.processTh)}</div></div>` : ''}
          ${facets ? `<div><b>สายตัวละคร:</b> ${esc(facets.archetypeLabel)} | <b>สมรรถนะ:</b> ${pct(facets.competence)} | <b>ซื่อสัตย์สุทธิ:</b> ${pct(facets.effectiveIntegrity)}${npc.mind && npc.mind.locks && npc.mind.locks.integrity !== undefined ? ' 🔒' : ''} | <b>เสี่ยงทุจริต:</b> ${pct(facets.corruptionRisk)}%</div>` : ''}
          ${npc.mind ? `<div><b>สภาพจิตใจ:</b> อารมณ์ ${num(npc.mind.affect && npc.mind.affect.mood)} | ความเครียด ${pct(npc.mind.affect && npc.mind.affect.stress)} | ความลำพอง ${pct(npc.mind.affect && npc.mind.affect.hubris)} | ห้องเสียงสะท้อน ${pct(npc.mind.echoChamberPct)}%</div>
          <div><b>เส้นแดง:</b> ${(npc.mind.redLines || []).map((r) => esc(TH26.Mind.RED_LINE_LABELS[r] || r)).join(', ')}</div>` : ''}
          <div style="margin-top:4px;color:var(--gold-hi)"><b>ความคิดล่าสุด:</b> "${esc(npc.humanThought)}"</div>
        </div>
        <h4>11 คุณลักษณะ (Human Core v3.3)</h4>
        <div class="bar-list">${traitBars}</div>
        <h4 style="margin-top:10px">ความสัมพันธ์ 6 มิติ</h4>
        <div class="subbox">${relRows}</div>
        <h4 style="margin-top:10px">บันทึกการตัดสินใจ</h4>
        <div data-scroll-box style="max-height:170px;overflow-y:auto">${logRows}</div>
        ` : '<div class="muted">เลือกบุคคลจากด้านซ้าย</div>'}
      </div>
    </div>`;

    // Partial tbody update preserves Thai IME composition & caret without re-creating #inpNpcSearch!
    const inpSearch = $('inpNpcSearch');
    let composing = false;
    const refreshRowsOnly = () => {
      const tbody = $('npcTableBody');
      if (!tbody) return;
      const res = buildNpcListHtml(state.world, state.selectedNpcId);
      tbody.innerHTML = res.rows;
      const note = $('npcMatchNote');
      if (note) note.textContent = `แสดง ${res.total ? `${res.startIdx + 1}–${res.startIdx + res.list.length}` : 0} จาก ${res.total} คน (หน้า ${res.page + 1}/${res.maxPage + 1})`;
      const btnP = $('btnNpcPrev');
      const btnN = $('btnNpcNext');
      if (btnP) btnP.disabled = res.page <= 0;
      if (btnN) btnN.disabled = res.page >= res.maxPage;
    };
    inpSearch.addEventListener('compositionstart', () => { composing = true; });
    inpSearch.addEventListener('compositionend', (e) => {
      composing = false;
      state.npcSearch = e.target.value;
      state.npcPage = 0;
      refreshRowsOnly();
    });
    inpSearch.addEventListener('input', (e) => {
      state.npcSearch = e.target.value;
      state.npcPage = 0;
      if (!composing) refreshRowsOnly();
    });
    $('selNpcRole').onchange = (e) => { state.npcRoleFilter = e.target.value; state.npcPage = 0; refreshRowsOnly(); };
  }

  // ============================================================================
  // TAB 9: TIERED CHRONICLE WITH "ทำไม?" CAUSAL TRACE
  // ============================================================================
  function renderChronicleTab(el) {
    const w = state.world;
    const chronSubBar = `<div class="toolbar" style="margin-bottom:10px;gap:6px;flex-wrap:wrap">
      <div style="display:flex;gap:6px;flex-wrap:wrap">
        <button class="btn-sm ${state.chronSubTab === 'feed' ? 'active' : ''}" data-chron-sub="feed">📜 พงศาวดารข่าวสาร (${w.chronicle.length})</button>
        <button class="btn-sm ${state.chronSubTab === 'powerweb' ? 'active' : ''}" data-chron-sub="powerweb">🕸️ ผังใยอำนาจ &amp; ทำเนียบนายกฯ (${(w.pmHallOfFame || []).length})</button>
      </div>
      <div style="display:flex;gap:6px;flex-wrap:wrap">
        <button class="btn-sm" data-jump-soc="social">📱 เปิดโลกโซเชียล</button>
        <button class="btn-sm" data-jump-soc="news">📰 เปิดหน้าต่างข่าวสาร</button>
      </div>
    </div>`;
    if (state.chronSubTab === 'powerweb') {
      renderPowerWebAndHallTab(el, chronSubBar);
      return;
    }
    const catMap = {
      ALL: 'ทั้งหมด', ELECTION: 'เลือกตั้ง', DEBATE: 'อภิปราย', SCANDAL: 'ทุจริต',
      POLITICS: 'การเมือง', PARLIAMENT: 'รัฐสภา', LAW: 'กฎหมาย', ECONOMY: 'เศรษฐกิจ',
      SOCIETY: 'สังคม', PROTEST: 'ชุมนุม', SECURITY: 'ความมั่นคง', EXTERNAL: 'ต่างประเทศ', CLIMATE: 'ภัยพิบัติ', SYSTEM: 'ระบบ'
    };
    const cats = ['ALL', 'ELECTION', 'DEBATE', 'SCANDAL', 'POLITICS', 'PARLIAMENT', 'LAW', 'ECONOMY', 'SOCIETY', 'PROTEST', 'SECURITY', 'EXTERNAL', 'CLIMATE', 'SYSTEM'];
    const filtered = w.chronicle.filter((c) => {
      if (state.chronicleFilter !== 'ALL' && c.category !== state.chronicleFilter) return false;
      if (state.chronicleTier === 'headline' && c.tier !== 'headline') return false;
      if (state.chronicleTier === 'major' && c.tier !== 'headline' && c.tier !== 'major') return false;
      return true;
    }).slice(0, 90);

    el.innerHTML = chronSubBar + `<div class="card">
      <div class="toolbar">
        <h3>📜 พงศาวดารประเทศไทย (${w.chronicle.length} เหตุการณ์)</h3>
        <div style="display:flex;flex-wrap:wrap;gap:4px">
          <button class="btn-sm ${state.chronicleTier === 'ALL' ? 'active' : ''}" data-ctier="ALL">ทุกระดับ</button>
          <button class="btn-sm ${state.chronicleTier === 'major' ? 'active' : ''}" data-ctier="major">ข่าวสำคัญ+</button>
          <button class="btn-sm ${state.chronicleTier === 'headline' ? 'active' : ''}" data-ctier="headline">🔥 พาดหัวใหญ่เท่านั้น</button>
        </div>
      </div>
      <div style="display:flex;flex-wrap:wrap;gap:4px;margin-bottom:8px">${cats.map((c) => `<button class="btn-sm ${state.chronicleFilter === c ? 'active' : ''}" data-cflt="${c}">${catMap[c] || c}</button>`).join('')}</div>
      <div data-scroll-box style="max-height:520px;overflow-y:auto">
        ${filtered.map((c) => `<div class="subbox" style="${c.tier === 'headline' ? 'border-color:#f59e0b' : ''}">
          <div class="muted" style="font-size:11px">${esc(c.dateTh)} • <span class="badge ${c.tier === 'headline' ? 'b-head' : ''}">${esc(catMap[c.category] || c.category)}</span> ${c.actorId ? `• <a href="#" data-npc="${sId(c.actorId)}">ดูบุคคลที่เกี่ยวข้อง</a>` : ''}</div>
          <div><b>${esc(c.title)}</b></div>
          <div style="font-size:12px">${esc(c.detail)}</div>
          ${c.causeTh ? `<div class="cause-tag">🔎 ทำไมถึงเกิด: ${esc(c.causeTh)}</div>` : ''}
        </div>`).join('')}
      </div>
    </div>`;
  }

  function renderPowerWebAndHallTab(el, chronSubBar) {
    const w = state.world;
    const pm = w.npcById[w.parliament && w.parliament.pmNpcId];
    const br = (w.pillars && w.pillars.brass) || {};
    const botP = (w.pillars && w.pillars.bot) || {};
    const spk = (w.pillars && w.pillars.speakers) || {};
    const senActive = !w.constitution || w.constitution.senateSeats !== 0;
    const rawNodes = [
      { id: pm && pm.id, label: 'นายกฯ: ' + (pm ? pm.name.split(' ')[0] : '-'), x: 220, y: 145, col: '#f59e0b', r: 19 },
      { id: spk.oppLeaderId, label: 'ผู้นำฝ่ายค้าน', x: 75, y: 50, col: '#ef4444', r: 13 },
      { id: spk.houseSpeakerId, label: 'ประธานสภา', x: 162, y: 38, col: '#38bdf8', r: 12 },
      senActive ? { id: spk.senateSpeakerId, label: 'ประธาน สว.', x: 278, y: 38, col: '#a855f7', r: 12 } : null,
      { id: botP.govId, label: 'ผู้ว่าฯ ธปท.', x: 368, y: 50, col: '#10b981', r: 13 },
      { id: br.cdfId, label: 'ผบ.ทสส.', x: 75, y: 262, col: '#64748b', r: 12 },
      { id: w.security && w.security.armyChiefId, label: 'ผบ.ทบ.', x: 170, y: 282, col: '#22c55e', r: 12 },
      { id: w.security && w.security.policeChiefId, label: 'ผบ.ตร.', x: 270, y: 282, col: '#3b82f6', r: 12 },
      { id: br.nscId, label: 'เลขาฯ สมช.', x: 365, y: 262, col: '#eab308', r: 12 }
    ].filter(Boolean);
    const cabMins = (w.parliament && w.parliament.cabinet ? w.parliament.cabinet.slice(1, 5) : []);
    cabMins.forEach((c, idx) => {
      rawNodes.push({ id: c.ministerId, label: 'รมว.' + c.short, x: 55 + idx * 108, y: 102, col: '#fbbf24', r: 11 });
    });
    const WD_SHORT_TH = { ECT: 'กกต.', NACC: 'ป.ป.ช.', SAO: 'สตง.', CC: 'ศาล รธน.', OMB: 'ผตผ.', SEC: 'ก.ล.ต.', AMLO: 'ปปง.' };
    const wds = (w.corruption && w.corruption.watchdogs ? w.corruption.watchdogs.slice(0, 3) : []);
    wds.forEach((wd, idx) => {
      rawNodes.push({ id: wd.chiefId, label: WD_SHORT_TH[wd.id] || wd.short || wd.name.slice(0, 8), x: 92 + idx * 128, y: 205, col: '#ec4899', r: 11 });
    });

    const lines = rawNodes.slice(1).map((n) => `<line x1="220" y1="145" x2="${n.x}" y2="${n.y}" stroke="#475569" stroke-width="1.2" opacity="0.65" />`).join('');
    const svgNodes = rawNodes.map((n) => {
      const npcAttr = n.id ? ` data-npc="${sId(n.id)}"` : '';
      return `<g class="prov-node"${npcAttr} style="cursor:${n.id ? 'pointer' : 'default'}">
        <circle cx="${n.x}" cy="${n.y}" r="${Math.max(18, n.r + 5)}" fill="transparent" />
        <circle cx="${n.x}" cy="${n.y}" r="${n.r}" fill="${n.col}" stroke="#0d0b08" stroke-width="1.8" />
        <text x="${n.x}" y="${n.y + n.r + 12}" text-anchor="middle" fill="#f5efe4" paint-order="stroke" stroke="#0d0b08" stroke-width="2.6" font-size="10.5" font-weight="600">${esc(n.label)}</text>
      </g>`;
    }).join('');

    const hallRows = (w.pmHallOfFame || []).filter(Boolean).map((h, idx) => `<tr>
      <td>${idx + 1}</td>
      <td><a href="#" data-npc="${sId(h.npcId)}"><b>${esc(h.name)}</b></a></td>
      <td>${esc(h.partyName)}</td>
      <td><span class="badge b-head">${esc(h.epithetTh)}</span></td>
      <td>${num(h.daysServed)} วัน (${esc(h.endDateTh)})</td>
    </tr>`).join('') || '<tr><td colspan="5" class="muted">ยังไม่มีอดีตนายกรัฐมนตรีในทำเนียบ (บันทึกอัตโนมัติเมื่อมีการเปลี่ยนตัวนายกฯ)</td></tr>';

    el.innerHTML = chronSubBar + `<div class="grid-2">
      <div class="card">
        <h3>🕸️ ผังใยอำนาจการเมืองไทย (คลิกโหนดเพื่อส่องสมอง NPC)</h3>
        <svg viewBox="0 0 440 315" style="width:100%;background:#0a0806;border-radius:8px;border:1px solid #3f3422">${lines}${svgNodes}</svg>
      </div>
      <div class="card">
        <h3>🏛️ ทำเนียบนายกรัฐมนตรี &amp; ฉายาประจำยุค</h3>
        <div class="table-wrap"><table><thead><tr><th>#</th><th>นายกรัฐมนตรี</th><th>พรรค</th><th>ฉายาประจำยุค</th><th>วาระ</th></tr></thead><tbody>${hallRows}</tbody></table></div>
      </div>
    </div>`;
  }

  // ============================================================================
  // TAB 10: WATCHLIST
  // ============================================================================
  function renderWatchlistTab(el) {
    const w = state.world;
    if (w.watchlist) {
      w.watchlist.npcIds = (w.watchlist.npcIds || []).filter((id) => !!w.npcById[id]);
      w.watchlist.provinceIds = (w.watchlist.provinceIds || []).filter((id) => !!w.provinceById[id]);
      w.watchlist.partyIds = (w.watchlist.partyIds || []).filter((id) => !!getParty(id));
      w.watchlist.corpIds = (w.watchlist.corpIds || []).filter((id) => !!(w.economy && w.economy.corporations && w.economy.corporations.some((c) => c.id === id)));
    }
    const npcCards = getWatchList(w, 'npcIds').map((id) => {
      const n = w.npcById[id];
      if (!n) return '';
      const f = n.mind ? TH26.Mind.deriveFacets(n) : null;
      const mood = (n.mind && n.mind.affect) ? num(n.mind.affect.mood) : 0;
      return `<div class="subbox">
        <div class="toolbar"><a href="#" data-npc="${sId(n.id)}"><b>${esc(n.name)}</b></a><button class="btn-sm" data-watch-npc="${sId(n.id)}">เอาออก</button></div>
        <div class="muted">${esc(n.roleTitle)} | ซื่อสัตย์สุทธิ ${f ? pct(f.effectiveIntegrity) : '-'} | อารมณ์ ${mood}</div>
        <div style="font-size:12px">"${esc(n.humanThought)}"</div>
      </div>`;
    }).join('') || '<div class="muted">ยังไม่มีบุคคลที่ติดตาม</div>';

    const provCards = getWatchList(w, 'provinceIds').map((id) => {
      const p = w.provinceById[id];
      if (!p) return '';
      return `<div class="subbox">
        <div class="toolbar"><b data-prov="${sId(p.id)}" style="cursor:pointer">${esc(provLabel(w, p))}</b><button class="btn-sm" data-watch-prov="${sId(p.id)}">เอาออก</button></div>
        <div class="muted">GPP ${fmtInt(p.gppB)} พันล. | พอใจ ${pct(p.approval)}% | บ้านใหญ่ ${esc(p.clan ? p.clan.familyName : '-')} (${p.clan ? pct(p.clan.power) : 0})</div>
      </div>`;
    }).join('') || '<div class="muted">ยังไม่มีจังหวัดที่ติดตาม</div>';

    const partyCards = getWatchList(w, 'partyIds').map((id) => {
      const p = getParty(id);
      if (!p) return '';
      const stCls = !p.active ? '' : p.inGovernment ? 'b-gov' : 'b-opp';
      const stLbl = !p.active ? 'ถูกยุบ/ไม่เคลื่อนไหว' : p.inGovernment ? 'รัฐบาล' : 'ฝ่ายค้าน';
      return `<div class="subbox">
        <div class="toolbar"><span><i class="dot" style="background:${sColor(p.color)}"></i><b>${esc(p.name)}</b> <span class="badge ${stCls}">${stLbl}</span></span><button class="btn-sm" data-watch-party="${sId(p.id)}">เอาออก</button></div>
        <div class="muted">ที่นั่ง ${num(p.totalSeats)} (${num(p.constituencySeats)}+${num(p.partyListSeats)}) | นิยม ${pct(p.popularity)}% | ทุน ${num(p.fundsM)} ล.</div>
      </div>`;
    }).join('') || '<div class="muted">ยังไม่มีพรรคการเมืองที่ติดตาม (กด ☆ ในแท็บเลือกตั้ง &amp; พรรค)</div>';

    const corpCards = getWatchList(w, 'corpIds').map((id) => {
      const c = w.economy.corporations.find((x) => x.id === id);
      if (!c) return '';
      return `<div class="subbox">
        <div class="toolbar"><span><b>${esc(c.ticker)}</b> • ${esc(c.name)}</span><button class="btn-sm" data-watch-corp="${sId(c.id)}">เอาออก</button></div>
        <div class="muted">ราคา ${fmtFix(c.price, 2)} บ. (<span class="${num(c.changePct) >= 0 ? 'pos' : 'neg'}">${num(c.changePct) >= 0 ? '+' : ''}${num(c.changePct)}%</span>) | มาร์เก็ตแคป ${fmtInt(c.marketCapB)} พันล. | ซีอีโอ: <a href="#" data-npc="${sId(c.ceoId)}">${esc(c.ceoName)}</a></div>
      </div>`;
    }).join('') || '<div class="muted">ยังไม่มีบริษัทจดทะเบียนที่ติดตาม (กด ☆ ในแท็บเศรษฐกิจ &amp; หุ้น)</div>';

    el.innerHTML = `<div class="grid-2">
      <div class="card"><h3>👁️ บุคคลที่กำลังติดตาม</h3>${npcCards}</div>
      <div class="card"><h3>📍 จังหวัดที่กำลังติดตาม</h3>${provCards}</div>
    </div>
    <div class="grid-2" style="margin-top:10px">
      <div class="card"><h3>🏛️ พรรคการเมืองที่กำลังติดตาม</h3>${partyCards}</div>
      <div class="card"><h3>📈 หุ้น/บริษัทใหญ่ที่กำลังติดตาม</h3>${corpCards}</div>
    </div>`;
  }

  // ============================================================================
  // TAB 11: GOD-SANDBOX EDIT HUB (WITH UNDO + ACTION LOG + WORKING LOCKS)
  // ============================================================================
  function pushUndoSnap(label, snapStr) {
    const safeLbl = label || 'ปรับแก้สถานะโลก (God-Sandbox)';
    state.undoStack.unshift({ label: safeLbl, snap: snapStr });
    if (state.undoStack.length > 5) state.undoStack.length = 5;
    state.world.editLog = state.world.editLog || [];
    state.world.editLog.unshift({ dateTh: TH26.tickToDateObj(state.world.tick).th, action: safeLbl });
    if (state.world.editLog.length > 20) state.world.editLog.length = 20;
  }

  function pushUndo(label) {
    pushUndoSnap(label, TH26.serializeWorld(state.world));
  }

  function renderEditTab(el) {
    const w = state.world;
    const npc = w.npcById[state.selectedNpcId] || w.npcById[w.parliament.pmNpcId];
    const canEditNpc = !!(npc && npc.alive && npc.mind);
    const deadTag = (npc && !npc.alive) ? ' <span class="neg">(ถึงแก่อนิจกรรม)</span>' : '';
    const logHtml = (w.editLog || []).slice(0, 8).map((l) => `<div class="muted" style="font-size:11px">• [${esc(l.dateTh)}] ${esc(l.action)}</div>`).join('') || '<div class="muted" style="font-size:11px">ยังไม่มีประวัติการทดลอง</div>';

    const makeRng = () => {
      const r = new TH26.SeededRNG(1);
      r.state = (w.rngState >>> 0) || 1;
      return r;
    };
    const ensureLiveMind = (n) => {
      if (!n || !n.mind) return false;
      if (!n.alive) {
        alert('ไม่สามารถปรับแก้จิตใจบุคคลที่ถึงแก่อนิจกรรมแล้วได้');
        return false;
      }
      n.mind.locks = n.mind.locks || {};
      n.mind.traits = n.mind.traits || {};
      n.mind.affect = n.mind.affect || {};
      return true;
    };

    el.innerHTML = `<div class="grid-2">
      <div class="card">
        <div class="toolbar">
          <h3>✏️ แทรกแซงสมอง NPC (โหมดผู้สร้างโลก)</h3>
          <button class="btn-sm" id="edUndo" ${state.undoStack.length ? '' : 'disabled'}>↩️ ย้อนกลับ (${state.undoStack.length})</button>
        </div>
        <div class="subbox">เป้าหมายปัจจุบัน: <b>${esc(npc ? npc.name : '-')}</b>${deadTag} (${esc(npc ? npc.roleTitle : '-')}) — คลิกชื่อใครก็ได้ในเกมเพื่อเปลี่ยนเป้าหมาย</div>
        <div class="btn-stack">
          <button class="btn-act" id="edClean" ${canEditNpc ? '' : 'disabled'}>✨ ล็อกความซื่อสัตย์ 96 (ป้องกันแผลศีลธรรมงอกใหม่)</button>
          <button class="btn-act" id="edCorrupt" ${canEditNpc ? '' : 'disabled'}>😈 กดความซื่อสัตย์ 18 + เพิ่มความทะเยอทะยาน 95</button>
          <button class="btn-act" id="edMemory" ${canEditNpc ? '' : 'disabled'}>🧠 ปลูกความทรงจำ "ถูกหักหลังทางการเมือง"</button>
          <button class="btn-act" id="edUnlock" ${canEditNpc ? '' : 'disabled'}>🔓 ปลดล็อกค่าความซื่อสัตย์ทั้งหมด</button>
        </div>
        <h4 style="margin-top:12px">บันทึกการทดลอง God-Sandbox</h4>
        <div class="subbox">${logHtml}</div>
      </div>
      <div class="card">
        <h3>⚡ ทดลองยิงเหตุการณ์ระดับชาติ (Domino Triggers)</h3>
        <div class="btn-stack">
          <button class="btn-act" id="edElection">🗳️ สั่งยุบสภาเข้าสู่ฤดูเลือกตั้ง 45 วันทันที</button>
          <button class="btn-act" id="edM151">🔥 จุดชนวนศึกซักฟอก (ม.151) เป้านายกรัฐมนตรีทันที</button>
          <button class="btn-act" id="edOil">🛢️ จุดชนวนสงครามน้ำมันตะวันออกกลาง (+$18/bbl)</button>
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
      stopPlay();
      state.world = TH26.deserializeWorld(prev.snap);
      if (!state.world.npcById[state.selectedNpcId]) {
        state.selectedNpcId = state.world.parliament.pmNpcId;
      }
      if (!state.world.provinceById[state.selectedProvinceId]) {
        state.selectedProvinceId = state.world.provinceById.BKK ? 'BKK' : ((state.world.provinces[0] && state.world.provinces[0].id) || 'BKK');
      }
      if ($('inpSeed')) $('inpSeed').value = String(state.world.seed);
      saveAutosave();
      renderAll(true);
    };
    $('edClean').onclick = () => {
      if (!ensureLiveMind(npc)) return;
      pushUndo(`ล็อกความซื่อสัตย์ ${npc.name} = 96`);
      npc.mind.traits.integrity = 96; npc.mind.affect.integrityScar = 0; npc.mind.locks.integrity = 96;
      saveAutosave(); renderAll(true);
    };
    $('edCorrupt').onclick = () => {
      if (!ensureLiveMind(npc)) return;
      pushUndo(`ปรับสมอง ${npc.name} เป็นสายทะเยอทะยานเสี่ยงทุจริต`);
      delete npc.mind.locks.integrity; npc.mind.traits.integrity = 18; npc.mind.traits.ambition = 95;
      saveAutosave(); renderAll(true);
    };
    $('edMemory').onclick = () => {
      if (!ensureLiveMind(npc)) return;
      pushUndo(`ปลูกความทรงจำหักหลังให้ ${npc.name}`);
      let betrayerId = w.parliament.pmNpcId;
      if (!betrayerId || betrayerId === npc.id) {
        const opp = w.parties.filter((p) => p.active && !p.inGovernment).sort((a, b) => b.totalSeats - a.totalSeats)[0];
        const alt = (opp && opp.leaderId && opp.leaderId !== npc.id) ? opp.leaderId
          : (w.npcs.find((x) => x.alive && !x.retired && x.id !== npc.id) || {}).id || null;
        betrayerId = alt;
      }
      TH26.Mind.addMemory(w, npc, 'BETRAYAL', 'ถูกพันธมิตรหักหลังกลางศึกสภา (แทรกแซงโดย God-Sandbox)', 95, betrayerId, true);
      TH26.Mind.injectAffect(npc, { stress: 22, mood: -25, paranoia: 18 });
      saveAutosave(); renderAll(true);
    };
    $('edUnlock').onclick = () => {
      if (!ensureLiveMind(npc)) return;
      pushUndo(`ปลดล็อกความซื่อสัตย์ ${npc.name}`);
      npc.mind.locks = {};
      saveAutosave(); renderAll(true);
    };
    $('edElection').onclick = () => {
      if (w.parliament.activeNoConfidence) {
        alert('ไม่สามารถยุบสภาได้! ติดล็อกรัฐธรรมนูญ ม.151 ระหว่างญัตติอภิปรายไม่ไว้วางใจ');
        return;
      }
      if (w.election && w.election.active) {
        alert('ขณะนี้อยู่ระหว่างฤดูเลือกตั้ง 45 วันแล้ว');
        return;
      }
      pushUndo('สั่งยุบสภาเลือกตั้ง 45 วัน');
      const rng = makeRng();
      TH26.startElectionCampaign(w, rng, 'ประกาศยุบสภา (God-Sandbox)');
      w.rngState = rng.state >>> 0;
      saveAutosave(); renderAll(true);
    };
    $('edM151').onclick = () => {
      if (w.election && w.election.active) {
        alert('ไม่สามารถยื่นญัตติซักฟอก (ม.151) ได้ระหว่างฤดูเลือกตั้ง');
        return;
      }
      if (w.parliament.activeNoConfidence) {
        alert('มีญัตติอภิปรายไม่ไว้วางใจ (ม.151) ค้างพิจารณาในสภาอยู่แล้ว');
        return;
      }
      if (!w.parliament.cabinet || !w.parliament.cabinet.length) return;
      const opp = w.parties.filter((p) => p.active && !p.inGovernment).sort((a, b) => b.totalSeats - a.totalSeats)[0];
      if (!opp) {
        alert('ไม่มีพรรคฝ่ายค้านที่พร้อมยื่นญัตติซักฟอก');
        return;
      }
      pushUndo('จุดชนวนศึกซักฟอก ม.151');
      const rng = makeRng();
      const oppLdr = w.npcById[opp.leaderId] || null;
      w.parliament.lastM151Year = 0;
      TH26.triggerNoConfidence(w, rng, opp, oppLdr, 'แทรกแซงโดย God-Sandbox');
      w.rngState = rng.state >>> 0;
      saveAutosave(); renderAll(true);
    };
    $('edOil').onclick = () => { pushUndo('สงครามน้ำมันตะวันออกกลาง'); TH26.applyExternalEvent(w, TH26.EXTERNAL_EVENTS[0]); saveAutosave(); renderAll(true); };
    $('edFlood').onclick = () => {
      pushUndo('มหาอุทกภัยลุ่มน้ำหลัก');
      w.provinces.forEach((p) => { if (p.basin === 'CHAOPHRAYA' || p.basin === 'PING' || p.basin === 'NAN') p.floodSeverity = 78; });
      w.climate = w.climate || { floodIndex: 0, droughtIndex: 0, peakPm25: 35 };
      const floodSum = w.provinces.reduce((s, p) => s + (p.floodSeverity || 0), 0);
      w.climate.floodIndex = TH26.round1(floodSum / Math.max(1, w.provinces.length));
      TH26.addChronicle(w, 'CLIMATE', 'วิกฤตมหาอุทกภัยลุ่มน้ำเจ้าพระยา-ปิง-น่าน! (God-Sandbox)', 'มวลน้ำมหาศาลไหลบ่าเข้าพื้นที่เศรษฐกิจและเกษตรกรรมภาคกลาง-เหนือ', null, 'headline', 'แทรกแซงจำลองภัยพิบัติโดย God-Sandbox');
      saveAutosave(); renderAll(true);
    };
    $('edBoom').onclick = () => { pushUndo('กระตุ้นท่องเที่ยวและ FDI'); TH26.applyExternalEvent(w, TH26.EXTERNAL_EVENTS[5]); TH26.applyExternalEvent(w, TH26.EXTERNAL_EVENTS[8]); saveAutosave(); renderAll(true); };
    $('edFakeNews').onclick = () => {
      pushUndo('ปล่อยพายุข่าวปลอม/IO');
      w.society.media.fakeNewsHeat = 88;
      w.society.media.mediaTrust = TH26.round1(Math.max(18, w.society.media.mediaTrust - 14));
      TH26.addChronicle(w, 'SOCIETY', 'พายุข่าวปลอม/IO ถล่มโซเชียลทั่วประเทศ! (God-Sandbox)', 'ความเชื่อมั่นสื่อดิ่งฮวบ สร้างความสับสนในกระแสสังคม', null, 'major', 'แทรกแซงโดย God-Sandbox');
      saveAutosave(); renderAll(true);
    };
    $('edRateCut').onclick = () => {
      if (w.economy.policyRatePct <= 0.75) {
        alert('อัตราดอกเบี้ยนโยบายอยู่ที่ระดับต่ำสุด 0.75% แล้ว');
        return;
      }
      pushUndo('ลดดอกเบี้ย กนง. -0.50%');
      w.economy.policyRatePct = TH26.round2(Math.max(0.75, w.economy.policyRatePct - 0.5));
      TH26.addChronicle(w, 'ECONOMY', `กนง. ลดดอกเบี้ยฉุกเฉินเหลือ ${w.economy.policyRatePct.toFixed(2)}% (God-Sandbox)`, 'กระตุ้นสภาพคล่อง SME และตลาดทุน', null, 'major', 'แทรกแซงโดย God-Sandbox');
      saveAutosave(); renderAll(true);
    };
    $('edFtSpike').onclick = () => {
      pushUndo('เรียกประชุมเคาะค่าไฟ Ft ฉุกเฉิน');
      w.external.oilPriceUsd = TH26.round1(Math.min(140, w.external.oilPriceUsd + 16));
      const rng = makeRng();
      if (TH26.runFtElectricityDecision) TH26.runFtElectricityDecision(w, rng);
      w.rngState = rng.state >>> 0;
      saveAutosave(); renderAll(true);
    };
    $('edGreyOp').onclick = () => {
      pushUndo('ปฏิบัติการกวาดล้างทุนเทาชายแดน');
      const rng = makeRng();
      if (TH26.runBorderAndGreyCapitalOp) TH26.runBorderAndGreyCapitalOp(w, rng);
      w.rngState = rng.state >>> 0;
      saveAutosave(); renderAll(true);
    };
    $('edDinner').onclick = () => {
      pushUndo('จัดวงดินเนอร์พรรคร่วมรัฐบาล');
      const rng = makeRng();
      if (TH26.runCoalitionDinnerTalks) TH26.runCoalitionDinnerTalks(w, rng);
      w.rngState = rng.state >>> 0;
      saveAutosave(); renderAll(true);
    };
    $('edSoftPower').onclick = () => {
      pushUndo('จุดกระแส Soft Power มหาสงกรานต์บูม');
      if (w.clusters) {
        w.clusters.softPowerIndex = TH26.round1(TH26.clamp(w.clusters.softPowerIndex + 12, 25, 98));
        Object.values(w.clusters.tourismHubs || {}).forEach((h) => { h.idx = TH26.round1(Math.min(170, h.idx + 10)); });
      }
      TH26.addChronicle(w, 'ECONOMY', 'กระแส Soft Power & มหาสงกรานต์ไทยบูมทั่วโลก! (God-Sandbox)', 'นักท่องเที่ยวและยอดส่งออกวัฒนธรรมพุ่งทะยานทั่ว 5 เมืองท่องเที่ยวหลัก', null, 'major', 'แทรกแซงโดย God-Sandbox');
      saveAutosave(); renderAll(true);
    };
    $('edBotClash').onclick = () => {
      pushUndo('ศึกงัดข้อ รมว.คลัง vs ผู้ว่าฯ ธปท.');
      const rng = makeRng();
      if (TH26.runBotMpcDecision) TH26.runBotMpcDecision(w, rng, true);
      w.rngState = rng.state >>> 0;
      saveAutosave(); renderAll(true);
    };
    $('edAdminCourt').onclick = () => {
      pushUndo('คดีสัมปทานเข้าศาลปกครองสูงสุด');
      const rng = makeRng();
      if (TH26.runAdminCourtRuling) TH26.runAdminCourtRuling(w, rng);
      w.rngState = rng.state >>> 0;
      saveAutosave(); renderAll(true);
    };
    $('edMerger').onclick = () => {
      pushUndo('ทุนใหญ่ยื่นดีลควบรวมเข้า กขค./กสทช.');
      const rng = makeRng();
      if (TH26.runMergerAntitrustReview) TH26.runMergerAntitrustReview(w, rng);
      w.rngState = rng.state >>> 0;
      saveAutosave(); renderAll(true);
    };
    $('edNhsoCrunch').onclick = () => {
      pushUndo('วิกฤตงบ สปสช. โรงพยาบาลรัฐขาดสภาพคล่อง');
      if (TH26.triggerNhsoHospitalCrunch) TH26.triggerNhsoHospitalCrunch(w);
      saveAutosave(); renderAll(true);
    };
    $('edAppointSeason').onclick = () => {
      pushUndo('เปิดโผแต่งตั้งปลัด มท. & ผู้ว่าฯ ธปท. ผ่านสมอง Human Core');
      const rng = makeRng();
      if (TH26.runHumanCoreAppointmentSeason) TH26.runHumanCoreAppointmentSeason(w, rng, true);
      w.rngState = rng.state >>> 0;
      saveAutosave(); renderAll(true);
    };
    $('edTransferPolitics').onclick = () => {
      pushUndo('จำลองเกมโยกย้ายผู้ว่าฯ (ย้ายเนียน vs ศาลปกครองเพิกถอน)');
      const rng = makeRng();
      if (TH26.runPoliticalTransferOrSideline) TH26.runPoliticalTransferOrSideline(w, rng, true);
      w.rngState = rng.state >>> 0;
      saveAutosave(); renderAll(true);
    };
  }

  root.addEventListener('DOMContentLoaded', init);
})(typeof window !== 'undefined' ? window : globalThis);
