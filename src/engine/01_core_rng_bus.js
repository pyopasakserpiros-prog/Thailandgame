// ============================================================================
// 01_core_rng_bus.js — SeededRNG, WorldEventBus, Sanitization, Constants &
// Expanded 100% Fictional Thai Name & Party Pools (Zero Real-Party Collisions)
// ============================================================================
(function (root) {
  'use strict';

  const TH26 = (root.TH26 = root.TH26 || {});
  TH26.VERSION = '1.1.0';
  TH26.LIMITS = {
    SET_MIN: 650,
    SET_MAX: 5200,
    DEBT_MIN: 38,
    DEBT_MAX: 95,
    FAIR_PRICE_MIN: 10,
    FAIR_PRICE_MAX: 550,
    TARGET_PRICE_MIN: 6,
    TARGET_PRICE_MAX: 750
  };
  TH26.BLOC_LABELS_TH = {
    USA: 'สหรัฐฯ',
    CHN: 'จีน',
    JPN_KOR: 'ญี่ปุ่น-เกาหลีใต้',
    EU: 'สหภาพยุโรป',
    ME: 'ตะวันออกกลาง',
    ASEAN: 'อาเซียน',
    RUS: 'รัสเซีย'
  };
  TH26.WATCHDOG_CHIEF_TITLES = {
    ECT: 'ประธาน กกต.',
    NACC: 'ประธาน ป.ป.ช.',
    SAO: 'ผู้ว่าการ สตง.',
    CC: 'ประธานศาลรัฐธรรมนูญ',
    OMB: 'ประธานผู้ตรวจการแผ่นดิน',
    SEC: 'เลขาธิการ ก.ล.ต.',
    AMLO: 'เลขาธิการ ปปง.'
  };
  TH26.SENATE_MODE_LABELS_TH = {
    OCCUPATIONAL_20_GROUPS: 'ระบบเลือกกันเอง 20 กลุ่มอาชีพ',
    DIRECT_PROVINCE: 'เลือกตั้งตรงระดับจังหวัด',
    MIXED: 'ระบบผสม'
  };
  TH26.START_YEAR = 2026;

  function clamp(v, lo, hi) {
    if (!Number.isFinite(v)) return lo;
    return v < lo ? lo : v > hi ? hi : v;
  }

  function finiteNum(v, fb = 0) {
    return Number.isFinite(v) ? v : fb;
  }

  function round1(v) {
    return Math.round(finiteNum(v, 0) * 10) / 10;
  }

  function round2(v) {
    return Math.round(finiteNum(v, 0) * 100) / 100;
  }

  function round4(v) {
    return Math.round(finiteNum(v, 0) * 10000) / 10000;
  }

  function addPublicDebtDelta(world, deltaPct) {
    if (!world || !world.economy || !Number.isFinite(deltaPct) || deltaPct === 0) return;
    const eco = world.economy;
    const lo = TH26.LIMITS ? TH26.LIMITS.DEBT_MIN : 38;
    const hi = TH26.LIMITS ? TH26.LIMITS.DEBT_MAX : 95;
    const acc = finiteNum(eco.pendingDebtDelta, 0) + deltaPct;
    const step = Math.trunc(acc * 10) / 10;
    if (step !== 0) {
      eco.publicDebtPct = round1(clamp(finiteNum(eco.publicDebtPct, 64) + step, lo, hi));
      eco.pendingDebtDelta = (eco.publicDebtPct === lo || eco.publicDebtPct === hi) ? 0 : round4(acc - step);
    } else {
      eco.pendingDebtDelta = round4(acc);
    }
  }

  // Strict XSS / HTML sanitization helpers (used in UI & deserializeWorld)
  function escapeHtml(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function safeColor(c, fallback = '#f59e0b') {
    const str = String(c || '').trim();
    return /^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/.test(str) ? str : fallback;
  }

  function safeId(id) {
    return String(id || '').replace(/[^a-zA-Z0-9_\-]/g, '');
  }

  function safeNum(v, fallback = 0, lo = -1e12, hi = 1e12) {
    const n = typeof v === 'number' ? v : Number(v);
    if (!Number.isFinite(n)) return fallback;
    return n < lo ? lo : n > hi ? hi : n;
  }

  function safePct(v, fallback = 0) {
    return safeNum(v, fallback, 0, 100);
  }

  function sanitizeStr(s, maxLen = 200) {
    return String(s == null ? '' : s).replace(/[<>]/g, '').slice(0, maxLen);
  }

  function getBlocObj(world, id) {
    if (!world || !world.external || !Array.isArray(world.external.blocs)) return null;
    for (let i = 0; i < world.external.blocs.length; i++) {
      if (world.external.blocs[i] && world.external.blocs[i].id === id) return world.external.blocs[i];
    }
    return null;
  }

  function getBlocRelation(world, id, fallback = 65) {
    const b = getBlocObj(world, id);
    return b && Number.isFinite(b.relation) ? b.relation : fallback;
  }

  function adjustBlocRelation(world, id, delta) {
    const b = getBlocObj(world, id);
    if (!b) return null;
    b.relation = round1(clamp(finiteNum(b.relation, 65) + finiteNum(delta, 0), 5, 98));
    return b.relation;
  }

  // Mulberry32 deterministic PRNG (zero native-random)
  class SeededRNG {
    constructor(seed) {
      let s = 20260101;
      if (typeof seed === 'number' && Number.isFinite(seed)) {
        s = (seed >>> 0) || 20260101;
      } else if (typeof seed === 'string' && seed.length > 0) {
        const trimmed = seed.trim();
        if (/^\d{1,10}$/.test(trimmed) && Number(trimmed) <= 0xffffffff) {
          s = (Number(trimmed) >>> 0) || 20260101;
        } else if (trimmed.length > 0) {
          let h = 2166136261 >>> 0;
          for (let i = 0; i < trimmed.length; i++) {
            h ^= trimmed.charCodeAt(i);
            h = Math.imul(h, 16777619) >>> 0;
          }
          s = h || 20260101;
        }
      }
      this.state = s >>> 0;
      this.initialSeed = this.state;
    }

    next() {
      this.state = (this.state + 0x6d2b79f5) >>> 0;
      let t = this.state;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    }

    int(min, max) {
      if (max <= min) return min;
      return min + Math.floor(this.next() * (max - min + 1));
    }

    float(min, max) {
      return min + this.next() * (max - min);
    }

    chance(p) {
      return this.next() < clamp(p, 0, 1);
    }

    pick(arr) {
      if (!arr || arr.length === 0) return null;
      return arr[Math.floor(this.next() * arr.length)];
    }

    shuffle(arr) {
      const a = arr.slice();
      for (let i = a.length - 1; i > 0; i--) {
        const j = Math.floor(this.next() * (i + 1));
        const tmp = a[i];
        a[i] = a[j];
        a[j] = tmp;
      }
      return a;
    }

    gaussian(mean = 0, std = 1) {
      const u1 = Math.max(1e-7, this.next());
      const u2 = this.next();
      const z = Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
      return mean + z * std;
    }
  }

  // Event Bus for real cross-system domino cascades
  class WorldEventBus {
    constructor() {
      this._handlers = Object.create(null);
    }
    on(topic, fn) {
      if (typeof fn !== 'function') return;
      if (!this._handlers[topic]) this._handlers[topic] = [];
      if (!this._handlers[topic].includes(fn)) {
        this._handlers[topic].push(fn);
      }
    }
    off(topic, fn) {
      const list = this._handlers[topic];
      if (!list || !list.length) return;
      const idx = list.indexOf(fn);
      if (idx >= 0) list.splice(idx, 1);
    }
    emit(topic, world, payload, rng) {
      const list = this._handlers[topic];
      if (!list || !list.length) return;
      for (let i = 0; i < list.length; i++) {
        list[i](world, payload, rng);
      }
    }
  }

  // Date helpers (starts 2026-01-01 / 1 ม.ค. 2569)
  const MONTH_DAYS = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  const MONTH_TH = [
    'ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.',
    'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'
  ];

  function isLeapYear(y) {
    return (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
  }

  function tickToDateObj(tick) {
    let rem = Math.max(0, Math.floor(finiteNum(tick, 0)));
    let year = TH26.START_YEAR;
    while (true) {
      const yDays = isLeapYear(year) ? 366 : 365;
      if (rem < yDays) break;
      rem -= yDays;
      year++;
    }
    let month = 1;
    for (let m = 0; m < 12; m++) {
      const mDays = m === 1 && isLeapYear(year) ? 29 : MONTH_DAYS[m];
      if (rem < mDays) {
        month = m + 1;
        break;
      }
      rem -= mDays;
    }
    const day = rem + 1;
    return {
      year,
      beYear: year + 543,
      month,
      day,
      iso: `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`,
      th: `${day} ${MONTH_TH[month - 1]} ${year + 543}`
    };
  }

  // 20 Official Thai Ministries (including Office of the Prime Minister)
  const MINISTRIES = [
    { id: 'PMO', name: 'สำนักนายกรัฐมนตรี', short: 'สำนักนายกฯ', grade: 'A', budgetShare: 0.05, focus: 'governance' },
    { id: 'MOF', name: 'กระทรวงการคลัง', short: 'คลัง', grade: 'A', budgetShare: 0.11, focus: 'fiscal' },
    { id: 'MOI', name: 'กระทรวงมหาดไทย', short: 'มหาดไทย', grade: 'A', budgetShare: 0.10, focus: 'regional' },
    { id: 'MOT', name: 'กระทรวงคมนาคม', short: 'คมนาคม', grade: 'A', budgetShare: 0.09, focus: 'infra' },
    { id: 'MOEN', name: 'กระทรวงพลังงาน', short: 'พลังงาน', grade: 'A', budgetShare: 0.03, focus: 'energy' },
    { id: 'MOC', name: 'กระทรวงพาณิชย์', short: 'พาณิชย์', grade: 'A', budgetShare: 0.03, focus: 'trade' },
    { id: 'MOAC', name: 'กระทรวงเกษตรและสหกรณ์', short: 'เกษตรฯ', grade: 'A', budgetShare: 0.07, focus: 'agri' },
    { id: 'MOE', name: 'กระทรวงศึกษาธิการ', short: 'ศึกษาฯ', grade: 'B', budgetShare: 0.12, focus: 'education' },
    { id: 'MOPH', name: 'กระทรวงสาธารณสุข', short: 'สาธารณสุข', grade: 'B', budgetShare: 0.10, focus: 'health' },
    { id: 'MOD', name: 'กระทรวงกลาโหม', short: 'กลาโหม', grade: 'A', budgetShare: 0.07, focus: 'security' },
    { id: 'MHESI', name: 'กระทรวงการอุดมศึกษา วิทยาศาสตร์ วิจัยและนวัตกรรม', short: 'อว.', grade: 'B', budgetShare: 0.05, focus: 'tech' },
    { id: 'MDES', name: 'กระทรวงดิจิทัลเพื่อเศรษฐกิจและสังคม', short: 'ดีอี', grade: 'B', budgetShare: 0.02, focus: 'digital' },
    { id: 'MOL', name: 'กระทรวงแรงงาน', short: 'แรงงาน', grade: 'B', budgetShare: 0.03, focus: 'labor' },
    { id: 'MOIND', name: 'กระทรวงอุตสาหกรรม', short: 'อุตสาหกรรม', grade: 'B', budgetShare: 0.02, focus: 'industry' },
    { id: 'MOTS', name: 'กระทรวงการท่องเที่ยวและกีฬา', short: 'ท่องเที่ยวฯ', grade: 'B', budgetShare: 0.02, focus: 'tourism' },
    { id: 'MNRE', name: 'กระทรวงทรัพยากรธรรมชาติและสิ่งแวดล้อม', short: 'ทส.', grade: 'B', budgetShare: 0.02, focus: 'climate' },
    { id: 'MFA', name: 'กระทรวงการต่างประเทศ', short: 'ต่างประเทศ', grade: 'B', budgetShare: 0.02, focus: 'foreign' },
    { id: 'MOJ', name: 'กระทรวงยุติธรรม', short: 'ยุติธรรม', grade: 'B', budgetShare: 0.02, focus: 'justice' },
    { id: 'MSDHS', name: 'กระทรวงการพัฒนาสังคมและความมั่นคงของมนุษย์', short: 'พม.', grade: 'C', budgetShare: 0.02, focus: 'welfare' },
    { id: 'MCUL', name: 'กระทรวงวัฒนธรรม', short: 'วัฒนธรรม', grade: 'C', budgetShare: 0.01, focus: 'culture' }
  ];

  // Expanded 100% Fictional Thai Name Pools (64M + 56F + 132 Surnames = 15,840+ unique full names)
  const THAI_FIRST_M = [
    'ธนกร', 'ปรมินทร์', 'กิตติพงศ์', 'วรเชษฐ์', 'สุรศักดิ์', 'อภิวัฒน์', 'ณัฐพล', 'ชัชวาล',
    'พีรพัฒน์', 'ธีรภัทร', 'จักรพันธ์', 'สมเกียรติ', 'วิศรุต', 'ปกรณ์', 'ภาณุพงศ์', 'อนุชา',
    'รังสรรค์', 'เกียรติศักดิ์', 'ดนัย', 'ภูริภัทร', 'ศุภชัย', 'เอกราช', 'ประเสริฐ', 'นพดล',
    'วุฒิชัย', 'ไกรสร', 'ทรงพล', 'เมธา', 'พิเชษฐ์', 'ชาญณรงค์', 'ก้องเกียรติ', 'อัครเดช',
    'บดินทร์', 'สิรภพ', 'จิรศักดิ์', 'พงศกร', 'วีระพงษ์', 'สุพจน์', 'ทศพล', 'มานพ',
    'คเชนทร์', 'ชนาธิป', 'เจษฎา', 'ธวัชชัย', 'นิรันดร์', 'ปฐมพงศ์', 'พัชรพล', 'ภานุวัฒน์',
    'รณกร', 'วชิรวิทย์', 'ศรัณย์', 'สรวิชญ์', 'หฤษฎ์', 'อธิป', 'อิทธิพล', 'อุดมศักดิ์',
    'กรวิชญ์', 'ฉัตรชัย', 'ติณณภพ', 'นที', 'ปรเมศวร์', 'พชร', 'ภูวดล', 'สัณห์'
  ];
  const THAI_FIRST_F = [
    'กนกวรรณ', 'ปิยะนุช', 'ชลธิชา', 'ณัฐธิดา', 'ศิริพร', 'อัญชลี', 'พิมพ์ชนก', 'วราภรณ์',
    'สุนิสา', 'นันทนา', 'อรุณี', 'ธัญญา', 'กมลชนก', 'พรทิพย์', 'รัตนาภรณ์', 'มณฑิรา',
    'ดารารัตน์', 'ภัทรวดี', 'สิริกัญญา', 'จุฑามาศ', 'ปวีณา', 'เขมจิรา', 'นิศาชล', 'ลลิตา',
    'วิภาวี', 'สุพัตรา', 'ชุติมา', 'นฤมล', 'เพ็ญนภา', 'แก้วตา', 'กรกนก', 'ขวัญชนก',
    'จินตนา', 'ชนิสรา', 'ญาดา', 'ณิชกานต์', 'ทิพวรรณ', 'นภาพร', 'ปานชีวา', 'พนิดา',
    'แพรวา', 'ภัคจิรา', 'มณีรัตน์', 'รุ่งทิวา', 'วรัญญา', 'ศศิธร', 'สโรชา', 'หทัยชนก',
    'อภิญญา', 'อิสริยา', 'เอมอร', 'กัญญารัตน์', 'จารุวรรณ', 'ธนพร', 'นันทิชา', 'เบญจมาศ'
  ];
  // Zero real political/historical/conglomerate family names
  const THAI_SURNAMES = [
    'รัตนไพศาล', 'อัครเดชากุล', 'ศรีสวัสดิ์พงศ์', 'ธนวัฒนากูล', 'บูรพาภิวัฒน์', 'เกียรติขจร',
    'มณีรัตน์สกุล', 'ปิยะวัฒน์', 'ชัยเจริญรุ่ง', 'นรินทร์เดชา', 'เลิศวิไลกุล', 'สหพัฒนพงศ์',
    'วิจิตรสุนทร', 'อมรินทร์กุล', 'พงศ์ไพโรจน์', 'ศศิธรสกุล', 'ไชยยันต์กุล', 'ภัทรพลากร',
    'สุนทรวาทิน', 'จันทร์กระจ่าง', 'อินทรประสิทธิ์', 'วรปัญญากุล', 'พลอยสุวรรณ', 'ทิพย์มณฑล',
    'นาควัชระ', 'แสงอรุณกิจ', 'ประชานุกูล', 'สมหวังเจริญ', 'รุ่งเรืองสกุล', 'กาญจนวิจิตร',
    'มหาวงศ์ตระกูล', 'สุรินทรเดช', 'ธรรมรักษ์สกุล', 'กิตติเมธี', 'ขจรเกียรติ', 'คงกระพัน',
    'งามสง่า', 'จรัสแสง', 'จินดาพงศ์', 'เจริญศิลป์', 'ฉัตรมงคลกิจ', 'ชินวรากูล',
    'ไชยชนะวงศ์', 'ณรงค์ฤทธิ์', 'ดาราฉาย', 'ตระการตา', 'ถาวรสุข', 'ทรงธรรมกิจ',
    'ทวีทรัพย์สิน', 'ธนบดีสกุล', 'นภาลัย', 'นิติธรรมกุล', 'บุญมีทรัพย์', 'บัวขาวสกุล',
    'ประทีปทอง', 'ปานทองคำ', 'ผาสุกเจริญ', 'พนาวัลย์', 'พรหมลิขิตกิจ', 'พิทักษ์ธารา',
    'พิพัฒน์ผล', 'เพชรรัตน์สกุล', 'ไพบูลย์สุข', 'ภาณุมาศ', 'ภูมิพัฒนากูล', 'มกราคมกิจ',
    'มิตรภาพสกุล', 'เมธาวีพงศ์', 'ยศยิ่งยง', 'ยอดสุวรรณ', 'ระพีพัฒน์', 'รักษ์แผ่นดิน',
    'เรืองรองสกุล', 'ลัดดาวัลย์', 'ลิขิตธรรม', 'วงศ์ตะวัน', 'วรโชติสกุล', 'วัฒนพิบูลย์',
    'วิริยะพงศ์', 'วีระเดชากุล', 'ศิริโชติ', 'ศุภมิตรสกุล', 'สงวนศักดิ์', 'สมบูรณากูล',
    'สหโชคชัย', 'สันติภาพกุล', 'สายชลเจริญ', 'สิงห์ทองคำ', 'สีหราชสกุล', 'สุขุมวิทกุล',
    'สุจริตพงศ์', 'สุทธินันท์', 'สุริยงค์', 'แสงสุวรรณ', 'โสภณพานิชย์กิจ', 'หิรัญพฤกษ์',
    'อนันตชัยกุล', 'อภิรักษ์สกุล', 'อรุณสวัสดิ์', 'อัศวเมธี', 'อินทนิลสกุล', 'อุดมทรัพย์',
    'เอกชัยพงศ์', 'โอภาสสกุล', 'กมลรัตน์', 'กฤตยาภรณ์', 'ก้องภพสกุล', 'คชสารสกุล',
    'คุ้มครองธรรม', 'งอกงามกิจ', 'จงรักดี', 'จตุรพรสกุล', 'ชลธารสกุล', 'ชูเกียรติพงศ์',
    'โชติช่วงสกุล', 'ฐิติพรสกุล', 'ณัฐวุฒิกุล', 'ดุลยภาพสกุล', 'เดชอุดมกิจ', 'ตรีรัตนากูล',
    'เทพประทานกิจ', 'ธำรงเกียรติ', 'นพคุณสกุล', 'นันทวัฒน์', 'บวรศักดิ์กิจ', 'ปทุมมาสกุล',
    'ปราการสกุล', 'พงษ์พิสุทธิ์', 'พูนทรัพย์สกุล', 'ไพรวัลย์สกุล', 'ภิญโญสกุล', 'มงคลชัยสกุล'
  ];

  // Strictly Fictional Party Generator (0 real EC party names, 0 tautological duplicates)
  const PARTY_PREFIXES = [
    'พรรคตะวัน', 'พรรครุ่งอรุณ', 'พรรคมหานคร', 'พรรคสยาม', 'พรรคบูรพา', 'พรรคธารา',
    'พรรคแผ่นดิน', 'พรรคสมดุล', 'พรรครวมใจ', 'พรรคก้าวทัน', 'พรรคนำทาง', 'พรรคสายลม',
    'พรรคสร้างสรรค์', 'พรรคพิทักษ์', 'พรรคเครือข่าย', 'พรรคประชาคม', 'พรรคยุทธศาสตร์', 'พรรคเอกภาพ'
  ];
  const PARTY_SUFFIXES = [
    'ก้าวสยาม', 'รุ่งเรือง', 'ยั่งยืน', 'สุวรรณภูมิ', 'สามัคคี', 'ปวงชน',
    'ธรรมาภิบาล', 'นวัตกรรม', 'ไพบูลย์', 'อิสระไทย', 'มั่งคั่ง', 'ศิวิไลซ์',
    'เพื่อถิ่นไทย', 'วิวัฒน์', 'ประชารัฐธรรม', 'มั่นคงไทย', 'เสรีสยาม', 'สหไทย'
  ];
  const REAL_PARTY_BLOCKLIST = new Set([
    'พรรคพลังธรรม', 'พรรคชาติพัฒนา', 'พรรคเศรษฐกิจใหม่', 'พรรคอนาคตใหม่',
    'พรรคเพื่อไทย', 'พรรคก้าวไกล', 'พรรคประชาชน', 'พรรคภูมิใจไทย',
    'พรรคประชาธิปัตย์', 'พรรคพลังประชารัฐ', 'พรรครวมไทยสร้างชาติ', 'พรรคชาติไทยพัฒนา',
    'พรรคไทยสร้างไทย', 'พรรคประชาชาติ', 'พรรคเสรีรวมไทย', 'พรรคกล้าธรรม'
  ]);

  const PARTY_COLORS = [
    '#f59e0b', '#ef4444', '#38bdf8', '#10b981', '#a855f7', '#ec4899',
    '#14b8a6', '#eab308', '#f97316', '#6366f1', '#84cc16', '#fb7185'
  ];

  function genThaiName(rng, fixedSurname, usedFullNames, femaleProb) {
    const fProb = typeof femaleProb === 'number' ? clamp(femaleProb, 0, 1) : 0.44;
    for (let attempt = 0; attempt < 25; attempt++) {
      const isFemale = rng.chance(fProb);
      const first = isFemale ? rng.pick(THAI_FIRST_F) : rng.pick(THAI_FIRST_M);
      const last = fixedSurname || rng.pick(THAI_SURNAMES);
      const full = `${first} ${last}`;
      if (!usedFullNames || !usedFullNames.has(full)) {
        if (usedFullNames) usedFullNames.add(full);
        return { name: full, firstName: first, surname: last, gender: isFemale ? 'F' : 'M' };
      }
    }
    const isFemale = rng.chance(fProb);
    const first = isFemale ? rng.pick(THAI_FIRST_F) : rng.pick(THAI_FIRST_M);
    const last = fixedSurname || rng.pick(THAI_SURNAMES);
    return { name: `${first} ${last}`, firstName: first, surname: last, gender: isFemale ? 'F' : 'M' };
  }

  function genPartyName(rng, usedSet) {
    for (let i = 0; i < 120; i++) {
      const pre = rng.pick(PARTY_PREFIXES);
      const suf = rng.pick(PARTY_SUFFIXES);
      const preStem = pre.replace(/^พรรค/, '');
      if (suf.includes(preStem) || preStem.includes(suf)) continue;
      const cand = pre + suf;
      if (REAL_PARTY_BLOCKLIST.has(cand)) continue;
      if (!usedSet || !usedSet.has(cand)) {
        if (usedSet) usedSet.add(cand);
        return cand;
      }
    }
    const fallback = 'พรรครวมพลังวิวัฒน์สยาม';
    if (usedSet) usedSet.add(fallback);
    return fallback;
  }

  TH26.clamp = clamp;
  TH26.finiteNum = finiteNum;
  TH26.round1 = round1;
  TH26.round2 = round2;
  TH26.round4 = round4;
  TH26.addPublicDebtDelta = addPublicDebtDelta;
  TH26.escapeHtml = escapeHtml;
  TH26.safeColor = safeColor;
  TH26.safeId = safeId;
  TH26.safeNum = safeNum;
  TH26.safePct = safePct;
  TH26.sanitizeStr = sanitizeStr;
  TH26.getBlocObj = getBlocObj;
  TH26.getBlocRelation = getBlocRelation;
  TH26.adjustBlocRelation = adjustBlocRelation;
  TH26.SeededRNG = SeededRNG;
  TH26.WorldEventBus = WorldEventBus;
  TH26.tickToDateObj = tickToDateObj;
  TH26.MINISTRIES = MINISTRIES;
  TH26.THAI_SURNAMES = THAI_SURNAMES;
  TH26.PARTY_COLORS = PARTY_COLORS;
  TH26.REAL_PARTY_BLOCKLIST = REAL_PARTY_BLOCKLIST;
  TH26.genThaiName = genThaiName;
  TH26.genPartyName = genPartyName;
})(typeof window !== 'undefined' ? window : globalThis);
