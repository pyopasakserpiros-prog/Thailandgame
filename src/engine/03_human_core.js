// ============================================================================
// 03_human_core.js — Human Core v3.3 (Fully Wired Decision Kernel & Lifecycle)
// Fixes: Exact +1/12 aging, NPC retirement/passing & succession, full wiring of
// ideology6/memories/relations/hubris/paranoia/fatigue/echoChamber/locks,
// highest-U Satisficing, and active NEVER_BETRAY_PARTY red line.
// ============================================================================
(function (root) {
  'use strict';

  const TH26 = (root.TH26 = root.TH26 || {});

  const MIND_TRAIT_KEYS = [
    'intelligence', 'cunning', 'empathy', 'selfRegulation', 'socialAttunement',
    'ambition', 'caution', 'integrity', 'aggression', 'loyaltyToOffice', 'reformDrive'
  ];

  const MIND_VALUE_KEYS = [
    'order', 'prosperity', 'glory', 'kin', 'justice', 'autonomy', 'ideology', 'legacy'
  ];

  const MIND_DRIVE_KEYS = [
    'security', 'wealth', 'honor', 'power', 'belonging', 'autonomy', 'purpose', 'vengeance'
  ];

  const IDEOLOGY_KEYS = ['econ', 'social', 'national', 'authority', 'welfare', 'decentral'];

  const RED_LINE_LABELS = {
    NEVER_TAKE_KICKBACK: 'ไม่รับเงินทอนหรือสินบนเด็ดขาด',
    NEVER_BETRAY_PARTY: 'ไม่แปรพักตร์เป็นงูเห่าทรยศพรรค',
    NEVER_ORDER_CRACKDOWN: 'ไม่สั่งใช้ความรุนแรงสลายการชุมนุม',
    NEVER_ABANDON_PROVINCE: 'ไม่ทอดทิ้งผลประโยชน์จังหวัดบ้านเกิด',
    NEVER_BETRAY_KIN: 'ไม่หักหลังตระกูลหรือผู้มีพระคุณ',
    NEVER_SELL_PUBLIC_ASSET: 'ไม่เอื้อทุนผูกขาดเอาเปรียบประชาชน'
  };

  const MIND_PRESETS = {
    BAAN_YAI: {
      label: 'สายบ้านใหญ่และอุปถัมภ์',
      traits: { cunning: 76, socialAttunement: 78, ambition: 72, loyaltyToOffice: 55, integrity: 46, reformDrive: 34 },
      values: { kin: 26, prosperity: 16, order: 14, glory: 12, autonomy: 12, justice: 6, ideology: 4, legacy: 10 },
      redLines: ['NEVER_BETRAY_KIN', 'NEVER_ABANDON_PROVINCE'],
      identity: ['patron', 'localist']
    },
    REFORMER: {
      label: 'สายปฏิรูปและอุดมการณ์',
      traits: { intelligence: 76, reformDrive: 84, integrity: 78, empathy: 70, caution: 46, cunning: 52 },
      values: { justice: 24, ideology: 22, autonomy: 14, prosperity: 12, legacy: 12, order: 6, kin: 4, glory: 6 },
      redLines: ['NEVER_TAKE_KICKBACK', 'NEVER_ORDER_CRACKDOWN', 'NEVER_BETRAY_PARTY'],
      identity: ['reformer', 'ideologue']
    },
    TECHNOCRAT: {
      label: 'สายเทคโนแครตและวินัยการคลัง',
      traits: { intelligence: 84, caution: 76, selfRegulation: 78, integrity: 74, aggression: 32, reformDrive: 62 },
      values: { prosperity: 26, order: 20, justice: 14, legacy: 14, autonomy: 8, ideology: 8, kin: 5, glory: 5 },
      redLines: ['NEVER_TAKE_KICKBACK'],
      identity: ['technocrat']
    },
    TYCOON: {
      label: 'สายเจ้าสัวและกลุ่มทุน',
      traits: { intelligence: 78, cunning: 82, ambition: 80, caution: 64, empathy: 42, integrity: 50 },
      values: { prosperity: 28, legacy: 18, kin: 18, order: 14, glory: 10, autonomy: 6, justice: 3, ideology: 3 },
      redLines: ['NEVER_BETRAY_KIN'],
      identity: ['merchant', 'patron']
    },
    BUREAUCRAT: {
      label: 'สายข้าราชการประจำ',
      traits: { caution: 78, loyaltyToOffice: 80, selfRegulation: 74, reformDrive: 38, intelligence: 68, integrity: 64 },
      values: { order: 28, legacy: 16, prosperity: 14, justice: 12, kin: 10, glory: 8, autonomy: 6, ideology: 6 },
      redLines: ['NEVER_ABANDON_PROVINCE', 'NEVER_BETRAY_PARTY'],
      identity: ['bureaucrat']
    },
    POPULIST: {
      label: 'สายประชานิยมและสื่อสารมวลชน',
      traits: { socialAttunement: 84, ambition: 78, cunning: 72, empathy: 64, caution: 44, reformDrive: 60 },
      values: { glory: 20, prosperity: 20, ideology: 14, autonomy: 12, justice: 12, order: 8, kin: 8, legacy: 6 },
      redLines: ['NEVER_ORDER_CRACKDOWN'],
      identity: ['populist', 'communicator']
    },
    WATCHDOG: {
      label: 'สายตรวจสอบและตุลาการ',
      traits: { intelligence: 78, integrity: 82, caution: 76, selfRegulation: 80, cunning: 58, ambition: 46 },
      values: { justice: 30, order: 24, legacy: 14, ideology: 10, autonomy: 8, prosperity: 6, kin: 4, glory: 4 },
      redLines: ['NEVER_TAKE_KICKBACK', 'NEVER_SELL_PUBLIC_ASSET'],
      identity: ['jurist', 'watchdog']
    }
  };

  const ALL_PRESET_KEYS = Object.keys(MIND_PRESETS);

  function normalizeValues(raw) {
    const out = {};
    let sum = 0;
    for (let i = 0; i < MIND_VALUE_KEYS.length; i++) {
      const k = MIND_VALUE_KEYS[i];
      out[k] = Math.max(1, Math.round(TH26.finiteNum(raw && raw[k], 12)));
      sum += out[k];
    }
    let acc = 0;
    const lastIdx = MIND_VALUE_KEYS.length - 1;
    for (let i = 0; i < lastIdx; i++) {
      const k = MIND_VALUE_KEYS[i];
      out[k] = Math.max(1, Math.round((out[k] / sum) * 100));
      acc += out[k];
    }
    const lastKey = MIND_VALUE_KEYS[lastIdx];
    let rem = 100 - acc;
    if (rem < 1) {
      let deficit = 1 - rem;
      while (deficit > 0) {
        let maxK = null;
        let maxV = 1;
        for (let i = 0; i < lastIdx; i++) {
          const k = MIND_VALUE_KEYS[i];
          if (out[k] > maxV) {
            maxV = out[k];
            maxK = k;
          }
        }
        if (!maxK) break;
        out[maxK] -= 1;
        deficit -= 1;
      }
      out[lastKey] = 1;
    } else {
      out[lastKey] = rem;
    }
    return out;
  }

  function createMind(rng, presetId, ideologyOverride) {
    const pKey = presetId && MIND_PRESETS[presetId] ? presetId : rng.pick(ALL_PRESET_KEYS);
    const preset = MIND_PRESETS[pKey];
    const traits = {};
    for (let i = 0; i < MIND_TRAIT_KEYS.length; i++) {
      const k = MIND_TRAIT_KEYS[i];
      const base = preset.traits[k] !== undefined ? preset.traits[k] : 55;
      traits[k] = Math.round(TH26.clamp(rng.gaussian(base, 11), 12, 98));
    }

    const rawVals = {};
    for (let i = 0; i < MIND_VALUE_KEYS.length; i++) {
      const k = MIND_VALUE_KEYS[i];
      const base = preset.values[k] !== undefined ? preset.values[k] : 12;
      rawVals[k] = Math.max(2, base + rng.int(-4, 4));
    }
    const values = normalizeValues(rawVals);

    const drives = {};
    for (let i = 0; i < MIND_DRIVE_KEYS.length; i++) {
      const k = MIND_DRIVE_KEYS[i];
      drives[k] = {
        weight: TH26.clamp(40 + rng.int(-15, 35), 10, 95),
        deficit: TH26.clamp(25 + rng.int(-10, 25), 5, 85)
      };
    }

    const ideology6 = {};
    for (let i = 0; i < IDEOLOGY_KEYS.length; i++) {
      const k = IDEOLOGY_KEYS[i];
      const base = ideologyOverride && ideologyOverride[k] !== undefined ? ideologyOverride[k] : rng.int(-65, 65);
      ideology6[k] = Math.round(TH26.clamp(base + rng.int(-12, 12), -100, 100));
    }

    return {
      v: 33,
      preset: pKey,
      traits,
      values,
      redLines: preset.redLines.slice(0, 3),
      identity: preset.identity.slice(0, 3),
      drives,
      ideology6,
      affect: {
        mood: rng.int(-10, 25),
        stress: rng.int(12, 36),
        hubris: rng.int(10, 35),
        paranoia: rng.int(8, 30),
        fatigue: rng.int(10, 30),
        confidence: rng.int(45, 75),
        integrityScar: 0
      },
      echoChamberPct: Math.round(TH26.clamp((100 - traits.socialAttunement) * 0.35 + rng.int(5, 20), 5, 75)),
      locks: {},
      memories: [],
      relations: [],
      log: []
    };
  }

  function deriveFacets(npc) {
    const m = npc.mind;
    const t = m.traits;
    const lockedInt = m.locks && m.locks.integrity !== undefined ? m.locks.integrity : null;
    const displayedEQ = Math.round((t.empathy + t.selfRegulation + t.socialAttunement) / 3);
    const effectiveIntegrity = lockedInt !== null
      ? Math.round(TH26.clamp(lockedInt, 0, 100))
      : Math.max(0, Math.round(t.integrity - (m.affect.integrityScar || 0)));
    const corruptionRisk = Math.round(TH26.clamp(
      (100 - effectiveIntegrity) * 0.55 + t.ambition * 0.25 + (m.drives.wealth.deficit || 20) * 0.2,
      2, 98
    ));
    const competence = Math.round(t.intelligence * 0.45 + t.selfRegulation * 0.25 + t.socialAttunement * 0.30);
    const presetObj = MIND_PRESETS[m.preset] || MIND_PRESETS.BAAN_YAI;
    return {
      displayedEQ,
      effectiveIntegrity,
      corruptionRisk,
      competence,
      archetypeLabel: presetObj.label
    };
  }

  function addMemory(world, npc, type, summaryTh, weight = 50, targetId = null, permanent = false) {
    if (!npc || !npc.mind) return;
    const mems = npc.mind.memories;
    mems.unshift({
      tick: world.tick,
      dateTh: TH26.tickToDateObj(world.tick).th,
      type,
      summaryTh,
      weight: TH26.clamp(weight, 10, 100),
      targetId,
      permanent: !!permanent
    });
    if (mems.length > 24) {
      let evictIdx = -1;
      let lowest = 9999;
      for (let i = mems.length - 1; i >= 0; i--) {
        if (!mems[i].permanent && mems[i].weight < lowest) {
          lowest = mems[i].weight;
          evictIdx = i;
        }
      }
      if (evictIdx >= 0) mems.splice(evictIdx, 1);
      else mems.pop();
    }
  }

  function nextNpcId(world, prefix) {
    if (!world) return `${prefix || 'NPC'}_0_1`;
    if (typeof world.nextNpcSeq !== 'number' || !Number.isFinite(world.nextNpcSeq)) {
      world.nextNpcSeq = (world.npcs ? world.npcs.length : 0) + 1000;
    }
    let id = '';
    do {
      world.nextNpcSeq++;
      id = `${prefix || 'NPC'}_${world.tick || 0}_${world.nextNpcSeq}`;
    } while (world.npcById && world.npcById[id]);
    return id;
  }

  function updateRelation(npc, targetId, targetName, deltas) {
    if (!npc || !npc.mind || !targetId) return;
    // Defensive normalization: never embed NPC objects in targetId
    let tid = targetId;
    let tname = targetName;
    if (typeof tid === 'object') {
      if (!tid.id) return;
      tname = (typeof targetName === 'string' && targetName) ? targetName : (tid.name || tid.id);
      tid = tid.id;
    }
    if (typeof tid !== 'string' || !tid || npc.id === tid) return;
    if (!deltas || typeof deltas !== 'object') return;
    const rels = npc.mind.relations;
    let rel = rels.find((r) => r.targetId === tid);
    if (!rel) {
      rel = { targetId: tid, targetName: tname || tid, warmth: 0, trust: 0, respect: 0, fear: 0, debt: 0, grudge: 0 };
      rels.push(rel);
    }
    if (typeof tname === 'string' && tname) rel.targetName = tname;
    if (deltas.warmth) rel.warmth = Math.round(TH26.clamp(rel.warmth + deltas.warmth, -100, 100));
    if (deltas.trust) rel.trust = Math.round(TH26.clamp(rel.trust + deltas.trust, -100, 100));
    if (deltas.respect) rel.respect = Math.round(TH26.clamp(rel.respect + deltas.respect, -100, 100));
    if (deltas.fear) rel.fear = Math.round(TH26.clamp(rel.fear + deltas.fear, 0, 100));
    if (deltas.debt) rel.debt = Math.round(TH26.clamp(rel.debt + deltas.debt, 0, 100));
    if (deltas.grudge) rel.grudge = Math.round(TH26.clamp(rel.grudge + deltas.grudge, 0, 100));
    if (rels.length > 16) {
      rels.sort((a, b) =>
        (Math.abs(b.warmth || 0) + Math.abs(b.trust || 0) + Math.abs(b.respect || 0) + (b.fear || 0) + (b.debt || 0) + (b.grudge || 0)) -
        (Math.abs(a.warmth || 0) + Math.abs(a.trust || 0) + Math.abs(a.respect || 0) + (a.fear || 0) + (a.debt || 0) + (a.grudge || 0))
      );
      rels.length = 16;
    }
  }

  // 9-Step Human Core Decision Kernel (Fully Wired)
  function evaluateOptions(world, npc, domain, options, rng) {
    if (!options || !options.length) return null;
    if (!npc || !npc.mind) return { chosen: options[0], reasonTh: 'ตัดสินใจตามสถานการณ์ปกติ', vetoed: [] };

    const m = npc.mind;
    const t = m.traits;
    const af = m.affect;
    const facets = deriveFacets(npc);

    // Step 4: Veto Before Utility (respects locks + effectiveIntegrity + redLines)
    const vetoed = [];
    const surviving = [];
    for (let i = 0; i < options.length; i++) {
      const opt = options[i];
      let vetoReason = null;
      if (opt.corrupt >= 60 && facets.effectiveIntegrity >= 72 && !(af.stress >= 82 && t.selfRegulation < 40 && !(m.locks && m.locks.integrity !== undefined))) {
        vetoReason = 'ขัดต่อความซื่อสัตย์สุจริต';
      }
      if (!vetoReason && opt.redLine && m.redLines.includes(opt.redLine) && !opt.survivalCritical) {
        vetoReason = `ละเมิดเส้นแดง: ${RED_LINE_LABELS[opt.redLine] || opt.redLine}`;
      }
      const optLabel = opt.label || opt.labelTh || opt.id || 'ทางเลือก';
      if (vetoReason) {
        vetoed.push({ id: opt.id, label: optLabel, reason: vetoReason });
      } else {
        surviving.push(opt);
      }
    }
    const pool = surviving.length ? surviving : options;

    // Step 5: Human Core v4.0 Utility Scoring (Normalized Values/Drives + All 11 Traits + Ideology6 + Relations + Memories + Affect)
    const scored = pool.map((opt) => {
      // Normalized Weighted Mean for Values (eliminates cardinality bias!)
      let valueFit = 0;
      if (opt.values) {
        let vSum = 0;
        let vW = 0;
        for (const k in opt.values) {
          const wv = Math.abs(opt.values[k]);
          vSum += (m.values[k] || 10) * opt.values[k];
          vW += wv;
        }
        if (vW > 0) valueFit = (vSum / vW) * 0.95;
      }
      // Normalized Weighted Mean for Drives (eliminates cardinality bias!)
      let drivePull = 0;
      if (opt.drives) {
        let dSum = 0;
        let dW = 0;
        for (const k in opt.drives) {
          const d = m.drives[k];
          if (d) {
            const wd = Math.abs(opt.drives[k]);
            dSum += (d.deficit / 100) * (d.weight / 100) * opt.drives[k] * 34;
            dW += wd;
          }
        }
        if (dW > 0) drivePull = dSum / dW;
      }
      // Ideology 6-axis alignment
      let ideoFit = 0;
      if (opt.axis && m.ideology6) {
        for (const k in opt.axis) {
          if (m.ideology6[k] !== undefined) {
            ideoFit += (m.ideology6[k] * opt.axis[k]) / 380;
          }
        }
      }
      // 6D Relation & Vengeance Drive influence (R1-14: includes respect & fear)
      let relBias = 0;
      if (opt.targetId && m.relations && m.relations.length) {
        const rel = m.relations.find((r) => r.targetId === opt.targetId);
        if (rel) {
          const dir = opt.relationSign !== undefined ? opt.relationSign : 1;
          const vengBoost = (m.drives && m.drives.vengeance && dir < 0 && rel.grudge > 20)
            ? (m.drives.vengeance.deficit / 100) * (rel.grudge / 100) * 14
            : 0;
          const fearTerm = dir < 0 ? -(rel.fear || 0) * 0.08 : (rel.fear || 0) * 0.04;
          relBias = dir * ((rel.warmth + rel.trust) * 0.08 + (rel.respect || 0) * 0.05 + rel.debt * 0.12 - rel.grudge * 0.16) + fearTerm + vengBoost;
        }
      }
      // Memory influence (trauma / betrayal / scandal / triumph — no random corruption boost from betrayal!)
      let memBias = 0;
      if (m.memories && m.memories.length) {
        for (let k = 0; k < Math.min(8, m.memories.length); k++) {
          const mem = m.memories[k];
          if (opt.targetId && mem.targetId === opt.targetId) {
            const sign = (mem.type === 'BETRAYAL' || mem.type === 'SCANDAL' || mem.type === 'RIVAL') ? -1 : 1;
            memBias += sign * (mem.weight / 100) * 6.5 * (opt.relationSign !== undefined ? opt.relationSign : 1);
          } else if (mem.type === 'SCANDAL' && opt.corrupt >= 50) {
            memBias -= 5.5;
          }
        }
      }
      // Awakened Traits (empathy, aggression, reformDrive, cunning, loyaltyToOffice — R1-14)
      let traitBias = 0;
      if (opt.compassion) traitBias += ((t.empathy || 55) - 50) * 0.14 * opt.compassion;
      if (opt.harsh) traitBias += ((t.aggression || 50) - 50) * 0.15 * opt.harsh - ((t.empathy || 55) - 50) * 0.11 * opt.harsh;
      if (opt.confront) traitBias += ((t.aggression || 50) - 50) * 0.14 * opt.confront;
      if (opt.reform) traitBias += ((t.reformDrive || 50) - 50) * 0.16 * opt.reform;
      if (opt.tactical || opt.corrupt >= 40) traitBias += ((t.cunning || 55) - 50) * 0.11;
      const loyDelta = (t.loyaltyToOffice || 55) - 50;
      if (opt.redLine === 'NEVER_BETRAY_PARTY' || opt.id === 'CROSS' || opt.id === 'MOVE_CLAN' || opt.id === 'MASS_DEFECT' || opt.id === 'PULL_OUT' || opt.id === 'THREATEN_COBRA') {
        traitBias -= loyDelta * 0.14;
      } else if (opt.id === 'STAY' || opt.id === 'STAY_CLAN' || opt.id === 'COOPERATE' || opt.id === 'NEGOTIATE_QUOTA' || opt.id === 'KEEP_MERIT' || opt.id === 'MERIT' || opt.id === 'CONSENSUS') {
        traitBias += loyDelta * 0.10;
      }
      if (opt.corrupt >= 55) traitBias -= loyDelta * 0.06;

      // Echo chamber reduces perceived risk; cunning tempers risk; hubris & confidence boost boldness; paranoia/fatigue add caution
      const echoDamp = 1 - (m.echoChamberPct || 20) * 0.004;
      const cunningRiskFactor = 1 - ((t.cunning || 55) - 50) * 0.003;
      const aggrRiskFactor = 1 - Math.max(0, (t.aggression || 50) - 60) * 0.004;
      const riskCost = (opt.risk || 0) * ((t.caution + (af.paranoia || 15) * 0.35) / 115) * 0.34 * echoDamp * cunningRiskFactor * aggrRiskFactor;
      const confPush = ((af.confidence || 55) - 55) * 0.10 * (opt.boldness || (opt.risk ? 0.45 : 0));
      const hubrisPush = ((af.hubris || 20) - 30) * 0.08 * (opt.boldness || (opt.risk ? 0.5 : 0));
      const fatigueDrag = ((af.fatigue || 20) > 65 && (opt.risk || 0) > 35) ? -4.5 : 0;
      const moodPush = (af.mood / 100) * (opt.boldness || 0) * 6.5 - (af.stress / 100) * (opt.risk || 0) * 0.14;
      const noise = rng.gaussian(0, 3.8);

      const U = (opt.baseScore || 30) + valueFit + drivePull + ideoFit + relBias + memBias + traitBias + confPush + hubrisPush + fatigueDrag - riskCost + moodPush + noise;
      return { opt, U, valueFit, drivePull, ideoFit, relBias, memBias, traitBias, riskCost, hubrisPush };
    });

    // Step 6 & 7: Universal Dynamic-Temperature Softmax (cautious/disciplined -> cooler/deliberate; impulsive/stressed -> warmer/volatile)
    const T = TH26.clamp(
      9.5 * (0.45 + 0.9 * (1 - (t.caution || 55) / 100)) * (0.55 + 0.8 * (1 - (t.selfRegulation || 55) / 100)) * (1 + (af.stress || 25) / 190),
      2.8, 32
    );
    let maxU = -1e9;
    for (let i = 0; i < scored.length; i++) if (scored[i].U > maxU) maxU = scored[i].U;
    let sumExp = 0;
    const weights = scored.map((s) => {
      const w = Math.exp((s.U - maxU) / T);
      sumExp += w;
      return w;
    });
    let roll = rng.next() * sumExp;
    let chosenObj = scored[scored.length - 1];
    for (let i = 0; i < scored.length; i++) {
      roll -= weights[i];
      if (roll <= 0) {
        chosenObj = scored[i];
        break;
      }
    }

    // Step 8: 7-Factor Positive-Attribution Explainable Thai reasonTh (R1-13)
    const c = chosenObj.opt;
    const chosenLabel = c.label || c.labelTh || c.id || 'ทางเลือก';
    let maxOtherRisk = 0;
    for (let i = 0; i < scored.length; i++) {
      if (scored[i] !== chosenObj && (scored[i].riskCost || 0) > maxOtherRisk) {
        maxOtherRisk = scored[i].riskCost || 0;
      }
    }
    const riskAvoidGain = Math.max(0, maxOtherRisk - (chosenObj.riskCost || 0));
    const reasonFactors = [
      { score: chosenObj.relBias > 4.0 ? chosenObj.relBias : 0, label: 'ความสัมพันธ์และบุญคุณความแค้นส่วนบุคคล' },
      { score: chosenObj.memBias > 3.0 ? chosenObj.memBias : 0, label: 'บทเรียนและความทรงจำฝังใจในอดีต' },
      { score: chosenObj.ideoFit > 3.5 ? chosenObj.ideoFit : 0, label: 'อุดมการณ์ทางการเมือง 6 แกน' },
      { score: chosenObj.traitBias > 3.5 ? chosenObj.traitBias : 0, label: 'อุปนิสัยส่วนตัวและสไตล์การตัดสินใจ' },
      { score: riskAvoidGain > 4.0 ? riskAvoidGain : 0, label: 'ความรอบคอบและการประเมินความเสี่ยงทางการเมือง' },
      { score: (chosenObj.drivePull > 4.5 && chosenObj.drivePull >= chosenObj.valueFit * 0.80) ? chosenObj.drivePull : 0, label: 'แรงขับภายในและความจำเป็นเฉพาะหน้า' }
    ];
    let dominant = 'ค่านิยมหลักและจุดยืนส่วนตัว';
    let bestReasonScore = 0;
    for (let i = 0; i < reasonFactors.length; i++) {
      if (reasonFactors[i].score > bestReasonScore) {
        bestReasonScore = reasonFactors[i].score;
        dominant = reasonFactors[i].label;
      }
    }
    const vetoNote = vetoed.length ? ` (ตัดทางเลือก "${vetoed[0].label}" เพราะ${vetoed[0].reason})` : '';
    const reasonTh = `เลือก "${chosenLabel}" โดยให้น้ำหนักกับ${dominant}${vetoNote}`;

    npc.humanThought = reasonTh;
    m.log.unshift({
      tick: world.tick,
      dateTh: TH26.tickToDateObj(world.tick).th,
      domain,
      chosen: chosenLabel,
      reasonTh,
      vetoedCount: vetoed.length
    });
    if (m.log.length > 14) m.log.length = 14;

    return { chosen: c, reasonTh, vetoed };
  }

  function injectAffect(npc, deltas) {
    if (!npc || !npc.mind) return;
    const af = npc.mind.affect;
    const locks = npc.mind.locks || {};
    if (deltas.mood) af.mood = Math.round(TH26.clamp(af.mood + deltas.mood, -100, 100));
    if (deltas.stress) af.stress = Math.round(TH26.clamp(af.stress + deltas.stress, 0, 100));
    if (deltas.hubris) af.hubris = Math.round(TH26.clamp(af.hubris + deltas.hubris, 0, 100));
    if (deltas.paranoia) af.paranoia = Math.round(TH26.clamp(af.paranoia + deltas.paranoia, 0, 100));
    if (deltas.fatigue) af.fatigue = Math.round(TH26.clamp(af.fatigue + deltas.fatigue, 0, 100));
    if (deltas.confidence) af.confidence = Math.round(TH26.clamp(af.confidence + deltas.confidence, 0, 100));
    // Respect integrity lock!
    if (deltas.integrityScar && locks.integrity === undefined) {
      af.integrityScar = Math.round(TH26.clamp((af.integrityScar || 0) + deltas.integrityScar, 0, 35));
    }
  }

  function tickMindMonthly(world, rng) {
    const usedNames = new Set(world.npcs.map((n) => n.name));
    const activeCasesLen = (world.corruption && world.corruption.activeCases) ? world.corruption.activeCases.length : 0;
    const govStab = world.parliament ? world.parliament.govStability : 55;
    const pmId = world.parliament ? world.parliament.pmNpcId : null;

    for (let i = 0; i < world.npcs.length; i++) {
      const npc = world.npcs[i];
      if (!npc.alive || !npc.mind) continue;

      // Exact +1/12 year per month
      npc.age = npc.age + (1 / 12);
      // Skip affect/drive/retirement churning for already-retired NPCs (prevents infinite re-retirement!)
      if (npc.retired) {
        if (npc.age >= 82 && rng.chance(0.04)) npc.alive = false;
        continue;
      }

      const af = npc.mind.affect;
      const t = npc.mind.traits;
      const cab = world.parliament && Array.isArray(world.parliament.cabinet) ? world.parliament.cabinet : [];
      let isCabMin = false;
      for (let c = 0; c < cab.length; c++) {
        if (cab[c] && cab[c].ministerId === npc.id) { isCabMin = true; break; }
      }
      const isInPower = npc.id === pmId || isCabMin;
      const isSeniorExec = isInPower || npc.roleType === 'GOVERNOR' || npc.roleType === 'BUREAUCRAT' || npc.roleType === 'SECURITY' || npc.roleType === 'BOT_REG';

      // Trait-anchored affect mean reversion (eliminates hubris=8 / paranoia=6 rounding fixed points!)
      const stressBase = 20 + (100 - (t.selfRegulation || 55)) * 0.28 + (isInPower ? 14 : 0) + (govStab < 45 ? 10 : 0);
      const fatigueBase = 24 + (isSeniorExec ? 16 : 0) + (npc.age >= 58 ? 14 : 0) + (af.stress > 55 ? 10 : 0);
      const moodBase = 6 + (isInPower ? 8 : -2) - (govStab < 45 ? 8 : 0);
      const hubrisBase = 16 + (t.ambition || 55) * 0.28 + (isInPower ? 18 : 0);
      const paranoiaBase = 14 + (100 - (t.integrity || 55)) * 0.18 + (activeCasesLen ? 9 : 0) + (govStab < 45 ? 7 : 0);
      const confBase = 48 + (isInPower ? 12 : 0) + ((t.intelligence || 55) - 50) * 0.16 + (af.mood || 0) * 0.12;

      af.stress = Math.round(TH26.clamp(af.stress * 0.84 + stressBase * 0.16 + rng.int(-4, 4), 5, 95));
      af.fatigue = Math.round(TH26.clamp(af.fatigue * 0.82 + fatigueBase * 0.18 + rng.int(-5, 6), 5, 95));
      af.mood = Math.round(TH26.clamp(af.mood * 0.85 + moodBase * 0.15 + rng.int(-6, 6), -90, 90));
      af.hubris = Math.round(TH26.clamp((af.hubris || 20) * 0.86 + hubrisBase * 0.14 + rng.int(-3, 4), 5, 95));
      af.paranoia = Math.round(TH26.clamp((af.paranoia || 15) * 0.86 + paranoiaBase * 0.14 + rng.int(-3, 4), 5, 95));
      af.confidence = Math.round(TH26.clamp((af.confidence || 55) * 0.86 + confBase * 0.14 + rng.int(-3, 3), 15, 95));

      // Balanced mean-reverting Drives (prevents pinning at 5 or 95)
      const dr = npc.mind.drives;
      if (dr) {
        const powerTarget = isInPower ? 30 : TH26.clamp(38 + (t.ambition || 55) * 0.45, 25, 82);
        const wealthTarget = TH26.clamp(32 + (100 - (t.integrity || 55)) * 0.45, 18, 82);
        const honorTarget = TH26.clamp(28 + (af.integrityScar || 0) * 2.2 + (t.integrity || 55) * 0.2, 15, 80);
        const secTarget = TH26.clamp(govStab < 48 ? 64 : 34 + (t.caution || 55) * 0.2, 18, 82);
        dr.power.deficit = Math.round(TH26.clamp(dr.power.deficit * 0.88 + powerTarget * 0.12 + rng.int(-3, 3), 8, 92));
        dr.wealth.deficit = Math.round(TH26.clamp(dr.wealth.deficit * 0.88 + wealthTarget * 0.12 + rng.int(-3, 3), 8, 92));
        dr.honor.deficit = Math.round(TH26.clamp(dr.honor.deficit * 0.88 + honorTarget * 0.12 + rng.int(-3, 3), 8, 92));
        dr.security.deficit = Math.round(TH26.clamp(dr.security.deficit * 0.88 + secTarget * 0.12 + rng.int(-3, 3), 8, 92));
        if (dr.vengeance) {
          const maxGrudge = (npc.mind.relations || []).reduce((mx, r) => Math.max(mx, r.grudge || 0), 0);
          const vengTarget = TH26.clamp(12 + maxGrudge * 0.55 + ((t.aggression || 50) - 50) * 0.25, 8, 88);
          dr.vengeance.deficit = Math.round(TH26.clamp(dr.vengeance.deficit * 0.88 + vengTarget * 0.12 + rng.int(-2, 2), 8, 90));
        }
        // R1-14: Unfreeze belonging, autonomy & purpose drives with trait/context mean reversion
        if (dr.belonging) {
          const belTarget = TH26.clamp(30 + (t.socialAttunement || 55) * 0.30 + (isInPower ? -8 : 10) + ((af.mood || 0) < 0 ? 10 : 0), 12, 86);
          dr.belonging.deficit = Math.round(TH26.clamp(dr.belonging.deficit * 0.88 + belTarget * 0.12 + rng.int(-2, 2), 8, 92));
        }
        if (dr.autonomy) {
          const autTarget = TH26.clamp(28 + (100 - (t.loyaltyToOffice || 55)) * 0.35 + (t.ambition || 55) * 0.25 + (isInPower ? -10 : 12), 12, 88);
          dr.autonomy.deficit = Math.round(TH26.clamp(dr.autonomy.deficit * 0.88 + autTarget * 0.12 + rng.int(-2, 2), 8, 92));
        }
        if (dr.purpose) {
          const purTarget = TH26.clamp(28 + (t.reformDrive || 55) * 0.38 + (t.integrity || 55) * 0.16 + (govStab < 48 ? 10 : 0), 12, 88);
          dr.purpose.deficit = Math.round(TH26.clamp(dr.purpose.deficit * 0.88 + purTarget * 0.12 + rng.int(-2, 2), 8, 92));
        }
      }

      // Natural Lifecycle: Retirement (age >= 72) & Natural Passing (age >= 78)
      if (npc.age >= 72) {
        const retireChance = npc.age >= 84 ? 0.14 : npc.age >= 78 ? 0.055 : 0.018;
        if (rng.chance(retireChance)) {
          const isPassing = npc.age >= 78 && rng.chance(0.45);
          handleNpcRetirementOrPassing(world, npc, isPassing, rng, usedNames);
        }
      }
    }
  }

  function handleNpcRetirementOrPassing(world, npc, isPassing, rng, usedNames) {
    const wasPm = !!(world.parliament && world.parliament.pmNpcId === npc.id);
    const wasCabinetMinister = !!(world.parliament && Array.isArray(world.parliament.cabinet) && world.parliament.cabinet.some((c) => c && c.ministerId === npc.id));
    npc.alive = !isPassing;
    npc.retired = true;
    const oldRole = npc.roleTitle || npc.roleType;
    const cleanOld = String(oldRole).replace(/^อดีต\s*/, '');
    npc.roleTitle = isPassing ? `ถึงแก่อนิจกรรม (อดีต${cleanOld})` : `วางมือทางการเมือง (อดีต${cleanOld})`;

    // 1. Party Leader Succession (exclude non-MP institutional/local/technocrat roles to prevent role collisions)
    const excludedLeaderRoles = new Set(['PAO', 'GOVERNOR', 'LOCAL_EXEC', 'TECHNOCRAT_MIN', 'WATCHDOG', 'JUDICIARY', 'SECURITY', 'BOT_REG', 'BUREAUCRAT', 'SPEAKER']);
    const ledParty = world.parties.find((p) => p.active && p.leaderId === npc.id);
    if (ledParty) {
      const candidates = world.npcs
        .filter((n) => n.alive && !n.retired && !n.disqualified && n.partyId === ledParty.id && n.id !== npc.id && !excludedLeaderRoles.has(n.roleType) && !(TH26.isNonParliamentaryRole && TH26.isNonParliamentaryRole(world, n)))
        .sort((a, b) => (deriveFacets(b).competence + b.mind.traits.ambition) - (deriveFacets(a).competence + a.mind.traits.ambition));
      let successor = candidates[0];
      if (!successor) {
        const nm = TH26.genThaiName(rng, null, usedNames);
        successor = {
          id: nextNpcId(world, 'NPC_SUC'),
          name: nm.name, gender: nm.gender, age: rng.int(36, 54),
          alive: true, roleType: 'LEADER', roleTitle: `หัวหน้า${ledParty.name}`,
          partyId: ledParty.id, provinceId: 'BKK',
          mind: createMind(rng, rng.pick(ALL_PRESET_KEYS), ledParty.ideology6),
          humanThought: `รับไม้ต่อนำทัพ${ledParty.name}`
        };
        if (TH26.assignNetworkTag) TH26.assignNetworkTag(successor, rng);
        if (TH26.CIVIL_SERVICE_GRADES) successor.civilGrade = Object.assign({ key: 'POLITICAL' }, TH26.CIVIL_SERVICE_GRADES.POLITICAL);
        world.npcs.push(successor);
        world.npcById[successor.id] = successor;
      }
      ledParty.leaderId = successor.id;
      successor.roleType = 'LEADER';
      successor.roleTitle = `หัวหน้า${ledParty.name}`;
      TH26.addChronicle(
        world, 'POLITICS',
        `เปลี่ยนผ่านผู้นำ${ledParty.name}: ${npc.name} ${isPassing ? 'ถึงแก่อนิจกรรม' : 'วางมือ'} — ${successor.name} ขึ้นรับไม้ต่อ`,
        `${npc.name} (อายุ ${Math.floor(npc.age)} ปี) ยุติบทบาททางการเมือง ที่ประชุมพรรคเลือก ${successor.name} ขึ้นเป็นหัวหน้าพรรคคนใหม่`,
        successor.id, 'major',
        `วงจรชีวิตนักการเมืองอายุ ${Math.floor(npc.age)} ปี`
      );
    }

    // 2. Constituency MP -> By-election replacement
    const seat = world.constituencies.find((c) => c.mpId === npc.id);
    if (seat && TH26.runByElection) {
      TH26.runByElection(world, seat, rng, isPassing ? 'สส.เดิมถึงแก่อนิจกรรม' : 'สส.เดิมลาออกวางมือ');
    }

    // 2b. PM or Cabinet Minister replacement (R1-01/R1-06: allocateCabinet sees prevPmId !== nextPmId & records pmHallOfFame)
    if ((wasPm || wasCabinetMinister) && TH26.allocateCabinet) {
      TH26.allocateCabinet(world, rng);
      if (TH26.syncSpeakersOnly) TH26.syncSpeakersOnly(world);
    }

    // Helper: spawn a clean replacement NPC preserving grade, provenance & networkTag
    const spawnReplacement = (prefix, ageMin, ageMax, roleTypeOverride, presetOverride) => {
      const nm = TH26.genThaiName(rng, null, usedNames);
      const rep = {
        id: nextNpcId(world, prefix || 'NPC_REP'),
        name: nm.name, gender: nm.gender, age: rng.int(ageMin || 44, ageMax || 58),
        alive: true, roleType: roleTypeOverride || npc.roleType, roleTitle: oldRole,
        partyId: npc.partyId || null, provinceId: npc.provinceId || 'BKK', corpId: npc.corpId || null,
        mind: createMind(rng, presetOverride || (npc.mind ? npc.mind.preset : rng.pick(ALL_PRESET_KEYS))),
        humanThought: `เข้ารับตำแหน่ง${oldRole}แทนคนเดิม`
      };
      if (npc.civilGrade) rep.civilGrade = Object.assign({}, npc.civilGrade);
      if (npc.appointment && TH26.makeAppMeta) {
        rep.appointment = TH26.makeAppMeta(npc.appointment.appointedBy, npc.appointment.processTh, npc.appointment.termYears || 4, world.tick);
      }
      if (TH26.assignNetworkTag) TH26.assignNetworkTag(rep, rng);
      world.npcs.push(rep);
      world.npcById[rep.id] = rep;
      return rep;
    };

    // 3. Universal Institutional Succession (Zero Zombies across ALL seats!)
    let replaced = false;
    const pr = world.provinceById ? world.provinceById[npc.provinceId] : null;
    if (pr && (pr.governorId === npc.id || pr.paoId === npc.id || (pr.clan && pr.clan.headNpcId === npc.id))) {
      const rep = spawnReplacement('NPC_LOC', 44, 57);
      if (pr.governorId === npc.id) { pr.governorId = rep.id; pr.governorName = rep.name; }
      if (pr.paoId === npc.id) { pr.paoId = rep.id; pr.paoName = rep.name; }
      if (pr.clan && pr.clan.headNpcId === npc.id) { pr.clan.headNpcId = rep.id; pr.clan.headName = rep.name; }
      replaced = true;
    }

    if (npc.corpId && world.economy && Array.isArray(world.economy.corporations)) {
      const corp = world.economy.corporations.find((c) => c.id === npc.corpId && c.ceoId === npc.id);
      if (corp) {
        const rep = spawnReplacement('NPC_CEO', 45, 58, 'TYCOON');
        corp.ceoId = rep.id;
        corp.ceoName = rep.name;
        replaced = true;
      }
    }

    if (world.corruption && Array.isArray(world.corruption.watchdogs)) {
      const wd = world.corruption.watchdogs.find((w) => w.chiefId === npc.id);
      if (wd) {
        const rep = spawnReplacement('NPC_WD', 50, 62, 'WATCHDOG');
        wd.chiefId = rep.id;
        wd.chiefName = rep.name;
        replaced = true;
      }
    }

    // 3a2. Security: Army Chief, Police Chief, 4 Army Area Commanders (BUG-02)
    if (world.security) {
      if (world.security.armyChiefId === npc.id) {
        const rep = spawnReplacement('NPC_SEC', 52, 58, 'SECURITY');
        world.security.armyChiefId = rep.id;
        world.security.armyChiefName = rep.name;
        replaced = true;
      }
      if (world.security.policeChiefId === npc.id) {
        const rep = spawnReplacement('NPC_SEC', 52, 58, 'SECURITY');
        world.security.policeChiefId = rep.id;
        world.security.policeChiefName = rep.name;
        replaced = true;
      }
      if (Array.isArray(world.security.armyAreas)) {
        for (let a = 0; a < world.security.armyAreas.length; a++) {
          if (world.security.armyAreas[a].commanderId === npc.id) {
            const rep = spawnReplacement('NPC_SEC', 50, 57, 'SECURITY');
            world.security.armyAreas[a].commanderId = rep.id;
            world.security.armyAreas[a].commanderName = rep.name;
            replaced = true;
          }
        }
      }
    }

    // 3b. Clusters: Pattaya Mayor & 6 SOE CEOs
    if (world.clusters) {
      if (world.clusters.pattayaMayorId === npc.id) {
        const rep = spawnReplacement('NPC_PAT', 42, 56, 'PAO');
        world.clusters.pattayaMayorId = rep.id;
        world.clusters.pattayaMayorName = rep.name;
        replaced = true;
      }
      if (Array.isArray(world.clusters.soes)) {
        for (let s = 0; s < world.clusters.soes.length; s++) {
          if (world.clusters.soes[s].ceoId === npc.id) {
            const rep = spawnReplacement('NPC_SOE', 46, 58, 'TYCOON');
            world.clusters.soes[s].ceoId = rep.id;
            world.clusters.soes[s].ceoName = rep.name;
            replaced = true;
          }
        }
      }
    }

    // 3c. Regulators (NBTC/ERC/TCCT/NHRC), Lobbies (JSCCIB/Consumer), Welfare (NHSO/SSO)
    if (world.regulatorsState) {
      const rw = world.regulatorsState;
      for (let r = 0; r < (rw.regulators || []).length; r++) {
        if (rw.regulators[r].chiefId === npc.id) {
          const rep = spawnReplacement('NPC_REG', 50, 60, 'BOT_REG');
          rw.regulators[r].chiefId = rep.id;
          rw.regulators[r].chiefName = rep.name;
          replaced = true;
        }
      }
      for (let l = 0; l < (rw.lobbies || []).length; l++) {
        if (rw.lobbies[l].chiefId === npc.id) {
          const rep = spawnReplacement('NPC_LBY', 46, 60, 'TYCOON');
          rw.lobbies[l].chiefId = rep.id;
          rw.lobbies[l].chiefName = rep.name;
          replaced = true;
        }
      }
      if (rw.welfare) {
        if (rw.welfare.nhsoChiefId === npc.id) {
          const rep = spawnReplacement('NPC_NHSO', 48, 57, 'BUREAUCRAT');
          rw.welfare.nhsoChiefId = rep.id;
          rw.welfare.nhsoChiefName = rep.name;
          replaced = true;
        }
        if (rw.welfare.ssoChiefId === npc.id) {
          const rep = spawnReplacement('NPC_SSO', 48, 57, 'BUREAUCRAT');
          rw.welfare.ssoChiefId = rep.id;
          rw.welfare.ssoChiefName = rep.name;
          replaced = true;
        }
      }
    }

    // 3d. Pillars: Senate Speaker, House Speaker, Opp Leader, Judiciary, BOT, Brass, Top Bureaucrats
    if (world.pillars) {
      const pil = world.pillars;
      if (pil.speakers) {
        if (pil.speakers.senateSpeakerId === npc.id) {
          const senateAlive = !world.constitution || world.constitution.senateSeats !== 0;
          if (senateAlive) {
            const rep = spawnReplacement('NPC_SENSPK', 54, 65, 'SPEAKER');
            pil.speakers.senateSpeakerId = rep.id;
            pil.speakers.senateSpeakerName = rep.name;
          } else {
            pil.speakers.senateSpeakerId = null;
            pil.speakers.senateSpeakerName = '';
          }
          replaced = true;
        }
        if (pil.speakers.houseSpeakerId === npc.id || pil.speakers.oppLeaderId === npc.id) {
          if (TH26.syncSpeakersOnly) TH26.syncSpeakersOnly(world);
          replaced = true;
        }
      }
      const pillarSlots = [
        [pil.judiciary, 'supremePresId', 'supremePresName', 'NPC_JUD'],
        [pil.judiciary, 'adminPresId', 'adminPresName', 'NPC_JUD'],
        [pil.judiciary, 'agId', 'agName', 'NPC_JUD'],
        [pil.judiciary, 'dsiId', 'dsiName', 'NPC_DSI'],
        [pil.bot, 'govId', 'govName', 'NPC_BOT'],
        [pil.bot, 'chairId', 'chairName', 'NPC_BOT'],
        [pil.brass, 'cdfId', 'cdfName', 'NPC_BRASS'],
        [pil.brass, 'navyId', 'navyName', 'NPC_BRASS'],
        [pil.brass, 'airId', 'airName', 'NPC_BRASS'],
        [pil.brass, 'nscId', 'nscName', 'NPC_NSC']
      ];
      for (let k = 0; k < pillarSlots.length; k++) {
        const [obj, idF, nmF, pref] = pillarSlots[k];
        if (obj && obj[idF] === npc.id) {
          const rep = spawnReplacement(pref, 51, 58);
          obj[idF] = rep.id;
          obj[nmF] = rep.name;
          replaced = true;
        }
      }
      for (let b = 0; b < (pil.bureaucrats || []).length; b++) {
        if (pil.bureaucrats[b].npcId === npc.id) {
          const rep = spawnReplacement('NPC_BUR', 52, 57, 'BUREAUCRAT');
          pil.bureaucrats[b].npcId = rep.id;
          pil.bureaucrats[b].name = rep.name;
          replaced = true;
        }
      }
    }
    // R1-15: Immediately rotate intra-party faction leader if retiring/passing NPC led a faction
    if (TH26.FactionsPromises && TH26.FactionsPromises.ensurePartyFactions && Array.isArray(world.parties)) {
      const ledFaction = world.parties.some((p) => p && p.active && Array.isArray(p.factions) && p.factions.some((f) => f && f.leaderId === npc.id));
      if (ledFaction) TH26.FactionsPromises.ensurePartyFactions(world, rng);
    }
    void replaced;
  }

  TH26.nextNpcId = nextNpcId;
  TH26.Mind = {
    TRAIT_KEYS: MIND_TRAIT_KEYS,
    VALUE_KEYS: MIND_VALUE_KEYS,
    DRIVE_KEYS: MIND_DRIVE_KEYS,
    IDEOLOGY_KEYS,
    RED_LINE_LABELS,
    PRESETS: MIND_PRESETS,
    ALL_PRESET_KEYS,
    createMind,
    deriveFacets,
    addMemory,
    updateRelation,
    evaluateOptions,
    injectAffect,
    tickMindMonthly
  };
})(typeof window !== 'undefined' ? window : globalThis);
