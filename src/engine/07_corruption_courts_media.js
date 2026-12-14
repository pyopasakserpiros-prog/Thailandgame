// ============================================================================
// 07_corruption_courts_media.js — Corruption (Ministers, Governors, PAOs, CEOs),
// All 5 Independent Agencies (Human Core Verdicts), Fake News vs Media Trust,
// 8 Citizen Groups & PM Human-Core Protest Responses
// ============================================================================
(function (root) {
  'use strict';

  const TH26 = (root.TH26 = root.TH26 || {});

  const CITIZEN_GROUPS_TEMPLATE = [
    { id: 'farmer', name: 'เกษตรกรและภาคการเกษตร', sharePct: 20 },
    { id: 'labor', name: 'แรงงานโรงงานและบริการ', sharePct: 20 },
    { id: 'elderly', name: 'ผู้สูงอายุและผู้เกษียณ (สังคมสูงวัย)', sharePct: 19 },
    { id: 'middle', name: 'มนุษย์เงินเดือนชั้นกลาง', sharePct: 14 },
    { id: 'sme', name: 'ผู้ประกอบการ SME และพ่อค้าแม่ค้า', sharePct: 11 },
    { id: 'youth', name: 'คนรุ่นใหม่และนักศึกษา', sharePct: 11 },
    { id: 'bureaucrat', name: 'ข้าราชการและรัฐวิสาหกิจ', sharePct: 3 },
    { id: 'tycoon', name: 'กลุ่มทุนใหญ่และนักลงทุน', sharePct: 2 }
  ];

  const INDEPENDENT_AGENCIES = [
    { id: 'ECT', name: 'คณะกรรมการการเลือกตั้ง (กกต.)', focus: 'เลือกตั้ง ใบแดง-ใบเหลือง และคดียุบพรรค' },
    { id: 'NACC', name: 'คณะกรรมการ ป.ป.ช.', focus: 'ไต่สวนคดีทุจริตและเงินทอน' },
    { id: 'SAO', name: 'สำนักงานการตรวจเงินแผ่นดิน (สตง.)', focus: 'ตรวจสอบงบประมาณแผ่นดิน' },
    { id: 'CC', name: 'ศาลรัฐธรรมนูญ', focus: 'วินิจฉัยสถานะรัฐมนตรีและคดียุบพรรค' },
    { id: 'OMB', name: 'ผู้ตรวจการแผ่นดิน (ผตผ.)', focus: 'ตรวจสอบความไม่เป็นธรรมจากการใช้อำนาจรัฐและคำร้องประชาชน' },
    { id: 'SEC', name: 'สำนักงาน ก.ล.ต.', focus: 'กำกับดูแลตลาดหุ้น SET และการปั่นหุ้น/ธรรมาภิบาลบริษัทจดทะเบียน' },
    { id: 'AMLO', name: 'สำนักงาน ปปง.', focus: 'ตรวจสอบเส้นทางเงินฟอกเงินและทุนสีเทาชายแดน' }
  ];

  function pushAuditTrailCapped(world, trail) {
    if (!world || !world.corruption || !Array.isArray(world.corruption.auditTrails)) return;
    const list = world.corruption.auditTrails;
    list.push(trail);
    while (list.length > 35) {
      // R3-01: Always evict oldest exposed/null tombstone first so trails never permanently clog!
      const expIdx = list.findIndex((t) => !t || t.exposed);
      if (expIdx >= 0) {
        list.splice(expIdx, 1);
        continue;
      }
      // INST-04: When all entries are unexposed, drop lowest-amount unexposed trail
      let dropIdx = -1;
      let minAmt = Infinity;
      for (let i = 0; i < list.length; i++) {
        if ((list[i].amountM || 0) < minAmt) {
          minAmt = list[i].amountM || 0;
          dropIdx = i;
        }
      }
      if (dropIdx >= 0) list.splice(dropIdx, 1);
      else list.shift();
    }
  }

  function checkProjectKickback(world, bill, rng) {
    const cab = world.parliament.cabinet.find((c) => c.ministryId === bill.ministry) || world.parliament.cabinet[0];
    if (!cab) return;
    const minister = world.npcById[cab.ministerId];
    if (!minister || !minister.mind) return;

    const decision = TH26.Mind.evaluateOptions(world, minister, 'CORRUPTION', [
      {
        id: 'CLEAN',
        label: 'ดำเนินการจัดซื้อจัดจ้างโปร่งใสตามระเบียบ',
        baseScore: 44 + world.corruption.transparencyIndex * 0.25,
        values: { justice: 1.2, legacy: 0.9, order: 0.7 },
        drives: { honor: 1.1 },
        risk: 10
      },
      {
        id: 'KICKBACK',
        label: 'เรียกรับเงินทอนโครงการเข้ากองทุนลับพรรค',
        baseScore: 28 + (bill.effects.corruptionSurface || 0.4) * 28,
        values: { prosperity: 0.9, kin: 0.8 },
        drives: { wealth: 1.5, power: 1.0 },
        risk: 52,
        corrupt: 82,
        redLine: 'NEVER_TAKE_KICKBACK'
      }
    ], rng);

    if (decision.chosen.id === 'KICKBACK') {
      // FIX P2: Exact millions THB unit (costB * 1000 * 0.8%-2.5% contract skim)
      const skimM = Math.max(25, Math.round(bill.costB * 1000 * rng.float(0.008, 0.024)));
      const party = world.parties.find((p) => p.id === cab.partyId);
      if (party) party.fundsM = Math.round(TH26.clamp(party.fundsM + Math.min(180, skimM * 0.12), 0, 500));
      world.corruption.transparencyIndex = TH26.round1(TH26.clamp(world.corruption.transparencyIndex - 1.8, 15, 88));
      TH26.Mind.injectAffect(minister, { integrityScar: 8, paranoia: 7 });
      TH26.Mind.addMemory(world, minister, 'KICKBACK', `รับเงินทอนโครงการ ${bill.title} ราว ${skimM} ล้านบาท`, 85, null, false);

      const corp = rng.pick(world.economy.corporations);
      if (corp) corp.govContractBoost += 0.008;
      pushAuditTrailCapped(world, {
        id: 'TRL_' + world.tick + '_' + rng.int(10, 99),
        tick: world.tick,
        dateTh: TH26.tickToDateObj(world.tick).th,
        scope: 'MINISTRY',
        ministryId: cab.ministryId,
        ministryShort: cab.short,
        ministerId: minister.id,
        ministerName: minister.name,
        partyId: cab.partyId,
        corpId: corp ? corp.id : null,
        corpTicker: corp ? corp.ticker : null,
        projectTitle: bill.title,
        amountM: skimM,
        evidenceStrength: Math.round(TH26.clamp(45 + (100 - world.corruption.transparencyIndex) * 0.25 + rng.int(0, 28), 35, 95)),
        exposed: false
      });
    }
  }

  function checkLocalAndCorpCorruption(world, rng) {
    // Broadened corruption: Governors, PAO Presidents, and Big Corp procurement
    if (!rng.chance(0.16)) return;
    const prov = rng.pick(world.provinces);
    const actor = rng.chance(0.55) && prov.paoId ? world.npcById[prov.paoId] : world.npcById[prov.governorId];
    if (!actor || !actor.alive || !actor.mind) return;

    const dec = TH26.Mind.evaluateOptions(world, actor, 'LOCAL_PROCUREMENT', [
      { id: 'CLEAN', label: 'คุมงบก่อสร้างท้องถิ่นตามราคากลาง', baseScore: 48 + world.corruption.transparencyIndex * 0.2, values: { justice: 1.1, order: 0.8 }, risk: 8 },
      { id: 'SKIM', label: 'ล็อกสเปกงบถนนและโครงการท้องถิ่น', baseScore: 30, values: { kin: 1.0, prosperity: 0.9 }, drives: { wealth: 1.4, power: 0.9 }, risk: 48, corrupt: 76, redLine: 'NEVER_TAKE_KICKBACK' }
    ], rng);

    if (dec.chosen.id === 'SKIM') {
      const skimM = rng.int(18, 160);
      const corp = rng.pick(world.economy.corporations);
      world.corruption.transparencyIndex = TH26.round1(TH26.clamp(world.corruption.transparencyIndex - 1.2, 15, 88));
      TH26.Mind.injectAffect(actor, { integrityScar: 6, paranoia: 6 });
      pushAuditTrailCapped(world, {
        id: 'TRL_LOC_' + world.tick + '_' + rng.int(10, 99),
        tick: world.tick,
        dateTh: TH26.tickToDateObj(world.tick).th,
        scope: 'LOCAL',
        ministryId: 'MOI',
        ministryShort: `ท้องถิ่น ${prov.name}`,
        ministerId: actor.id,
        ministerName: actor.name,
        partyId: actor.partyId || null,
        corpId: corp ? corp.id : null,
        corpTicker: corp ? corp.ticker : null,
        projectTitle: `โครงการจัดซื้อจัดจ้างและก่อสร้าง จ.${prov.name}`,
        amountM: skimM,
        evidenceStrength: rng.int(42, 88),
        exposed: false
      });
    }
  }

  function stepCorruptionAndMediaWeekly(world, rng) {
    // 0. Natural gentle drift of transparencyIndex, weekly scandalHeat decay (INST-02) & Local corruption check
    world.corruption.transparencyIndex = TH26.round1(TH26.clamp(
      world.corruption.transparencyIndex + (54 - world.corruption.transparencyIndex) * 0.008, 15, 88
    ));
    // R3-04: Weekly organic trust drift across all 7 watchdogs (unlocks Check the Watchdogs)
    if (Array.isArray(world.corruption.watchdogs)) {
      const tIdx = world.corruption.transparencyIndex;
      const fakeHeat = (world.society && world.society.media && world.society.media.fakeNewsHeat) || 25;
      const activeList = world.corruption.activeCases || [];
      for (let wi = 0; wi < world.corruption.watchdogs.length; wi++) {
        const wd = world.corruption.watchdogs[wi];
        if (!wd) continue;
        const ch = world.npcById[wd.chiefId];
        const effInt = (ch && ch.mind) ? TH26.Mind.deriveFacets(ch).effectiveIntegrity : 60;
        const scar = (ch && ch.mind && ch.mind.affect) ? (ch.mind.affect.integrityScar || 0) : 0;
        const staleCases = activeList.filter((c) => c && c.agencyId === wd.id && (world.tick - (c.openedTick || 0)) > 42).length;
        const isLoyalist = !!(ch && ch.appointment && ch.appointment.selectionStyle && ch.appointment.selectionStyle.includes('สายตรง'));
        const wdTrustTarget = TH26.clamp(
          32 + effInt * 0.34 + (tIdx - 50) * 0.35 - scar * 0.6 - staleCases * 5 - (isLoyalist ? 10 : 0) - Math.max(0, fakeHeat - 45) * 0.18,
          18, 86
        );
        const curT = TH26.finiteNum(wd.trust, 58);
        wd.trust = TH26.round1(TH26.clamp(curT * 0.94 + wdTrustTarget * 0.06, 10, 95));
      }
    }
    const cabList = (world.parliament && world.parliament.cabinet) || [];
    for (let c = 0; c < cabList.length; c++) {
      if (cabList[c] && cabList[c].scandalHeat > 0) {
        cabList[c].scandalHeat = TH26.round1(Math.max(0, cabList[c].scandalHeat - 1.5));
      }
    }
    checkLocalAndCorpCorruption(world, rng);

    // 1. SONNET FEATURE: Fake News vs Investigative Media Trust Loop (R3-15)
    const med = world.society.media;
    const elecSurge = world.election.active ? 11.5 : 1.5;
    const ncSurge = world.parliament.activeNoConfidence ? 7.5 : 0;
    med.fakeNewsHeat = TH26.round1(TH26.clamp(
      (med.fakeNewsHeat || 25) * 0.87 + elecSurge + ncSurge + world.corruption.activeCases.length * 2.4 + rng.float(-3, 5),
      5, 95
    ));
    const trustTarget = TH26.clamp(62 + (med.investigativeStrength - 55) * 0.25 - Math.max(0, med.fakeNewsHeat - 40) * 0.45, 24, 84);
    med.mediaTrust = TH26.round1(TH26.clamp((med.mediaTrust || 62) * 0.92 + trustTarget * 0.08 + rng.float(-1.0, 1.0), 22, 86));
    med.socialViralTemp = Math.round(TH26.clamp((med.socialViralTemp || 48) * 0.90 + (42 + world.corruption.activeCases.length * 6 + world.society.activeProtests.length * 10) * 0.10 + rng.float(-2, 2), 18, 95));
    if (med.fakeNewsHeat > 72 && rng.chance(0.18)) {
      TH26.addChronicle(
        world, 'SOCIETY',
        `พายุข่าวปลอม/IO ป่วนโซเชียล! (ความร้อนแรง ${med.fakeNewsHeat}/100)`,
        `ข่าวบิดเบือนแพร่สะพัดกดดันความเชื่อมั่นสื่อลงเหลือ ${med.mediaTrust}% สร้างความสับสนในหมู่ประชาชน`,
        null, 'minor', 'ความขัดแย้งทางการเมืองและข่าวลือช่วงวิกฤต'
      );
    }

    // 2. Investigative Media & All 7 Independent Agencies uncover Audit Trails (R3-14 live suspect & ECT routing)
    const activeSuspectIds = new Set((world.corruption.activeCases || []).map((c) => c && c.ministerId).filter(Boolean));
    for (let ti = world.corruption.auditTrails.length - 1; ti >= 0; ti--) {
      const tr = world.corruption.auditTrails[ti];
      const mNpc = tr && tr.ministerId ? world.npcById[tr.ministerId] : null;
      if (!tr || tr.exposed || (tr.ministerId && (!mNpc || !mNpc.alive || mNpc.retired || mNpc.disqualified))) {
        world.corruption.auditTrails.splice(ti, 1);
      }
    }
    const unexposed = world.corruption.auditTrails.filter((t) => !t.exposed && (!t.ministerId || !activeSuspectIds.has(t.ministerId)));
    if (unexposed.length > 0 && world.corruption.activeCases.length < 6) {
      const detectChance = TH26.clamp(0.10 + world.corruption.transparencyIndex * 0.003 + med.investigativeStrength * 0.0022, 0.12, 0.48);
      if (rng.chance(detectChance)) {
        const trail = rng.pick(unexposed);
        trail.exposed = true;
        const tIdx = world.corruption.auditTrails.indexOf(trail);
        if (tIdx >= 0) world.corruption.auditTrails.splice(tIdx, 1);
        const nearElection = Boolean((world.election && world.election.active) || (world.election && world.election.voteTick > 0 && (world.tick - world.election.voteTick) <= 90));
        let agency;
        if (nearElection && trail.scope === 'MINISTRY' && rng.chance(0.28)) {
          agency = INDEPENDENT_AGENCIES[0]; // ECT (กกต.)
        } else if (trail.scope === 'SECURITY') {
          agency = rng.pick([INDEPENDENT_AGENCIES[1], INDEPENDENT_AGENCIES[6]]); // NACC / AMLO
        } else if (trail.scope === 'CORP') {
          agency = rng.pick([INDEPENDENT_AGENCIES[5], INDEPENDENT_AGENCIES[6]]); // SEC / AMLO
        } else if (trail.scope === 'LOCAL') {
          agency = rng.pick([INDEPENDENT_AGENCIES[1], INDEPENDENT_AGENCIES[2], INDEPENDENT_AGENCIES[4], INDEPENDENT_AGENCIES[6]]); // NACC / SAO / OMB / AMLO
        } else if (trail.corpId && rng.chance(0.45)) {
          agency = rng.pick([INDEPENDENT_AGENCIES[5], INDEPENDENT_AGENCIES[6]]); // SEC / AMLO
        } else if (trail.amountM >= 450 && rng.chance(0.32)) {
          agency = INDEPENDENT_AGENCIES[6]; // AMLO (ปปง.)
        } else {
          agency = rng.pick([INDEPENDENT_AGENCIES[1], INDEPENDENT_AGENCIES[2], INDEPENDENT_AGENCIES[6]]); // NACC / SAO / AMLO
        }
        // NEW-04: Only add scandalHeat if the SAME minister is still sitting in that ministry!
        const cab = world.parliament.cabinet.find((c) => c.ministryId === trail.ministryId && c.ministerId === trail.ministerId);
        if (cab && trail.scope === 'MINISTRY') cab.scandalHeat = TH26.clamp(cab.scandalHeat + 45, 0, 100);

        const caseObj = {
          id: 'CASE_' + world.tick + '_' + rng.int(10, 99),
          openedTick: world.tick,
          dateTh: TH26.tickToDateObj(world.tick).th,
          agencyId: agency.id,
          agencyName: agency.name,
          scope: trail.scope || 'MINISTRY',
          ministerId: trail.ministerId,
          ministerName: trail.ministerName,
          ministryShort: trail.ministryShort,
          partyId: trail.partyId,
          corpId: trail.corpId,
          corpTicker: trail.corpTicker,
          projectTitle: trail.projectTitle,
          amountM: trail.amountM,
          evidenceStrength: trail.evidenceStrength || 60,
          progress: 25
        };
        world.corruption.activeCases.unshift(caseObj);

        if (trail.corpId) {
          const corp = world.economy.corporations.find((c) => c.id === trail.corpId);
          if (corp) corp.scandalPenalty += 0.022;
        }
        world.parliament.govStability = TH26.round1(TH26.clamp(world.parliament.govStability - 5, 8, 96));
        world.bus.emit('SCANDAL_EXPOSED', world, { caseObj, trail }, rng);

        TH26.addChronicle(
          world, 'SCANDAL',
          `แฉเงินทอน ${trail.amountM.toLocaleString()} ล้าน! ${agency.name} สอบ ${trail.ministerName} (${trail.ministryShort})`,
          `สื่อสืบสวนและองค์กรอิสระแกะรอยพบความผิดปกติใน "${trail.projectTitle}"${trail.corpTicker ? ` พาดพิง ${trail.corpTicker}` : ''} น้ำหนักหลักฐาน ${caseObj.evidenceStrength}/100`,
          trail.ministerId, 'headline',
          `ร่องรอยเงินทอนจากการจัดซื้อจัดจ้าง (ความโปร่งใส ${world.corruption.transparencyIndex}%)`
        );
      }
    }

    // 3. Progress Active Cases — Resolved via Watchdog Chief's Human Core (NOT flat rng.chance!)
    for (let i = world.corruption.activeCases.length - 1; i >= 0; i--) {
      const cs = world.corruption.activeCases[i];
      cs.progress += rng.int(14, 28);
      if (cs.progress >= 100) {
        world.corruption.activeCases.splice(i, 1);
        const wdObj = world.corruption.watchdogs.find((w) => w.id === cs.agencyId) || world.corruption.watchdogs[0];
        const chief = wdObj ? world.npcById[wdObj.chiefId] : null;
        const evStr = cs.evidenceStrength || 60;
        const dec = TH26.Mind.evaluateOptions(world, chief, 'WATCHDOG_VERDICT', [
          {
            id: 'GUILTY',
            label: 'ชี้มูลความผิด — พ้นตำแหน่งและตัดสิทธิ์ทางการเมือง',
            baseScore: 20 + evStr * 0.46 + (world.corruption.transparencyIndex - 50) * 0.12,
            values: { justice: 1.1, order: 0.7 },
            drives: { honor: 0.8 },
            targetId: cs.ministerId,
            relationSign: -1,
            risk: evStr < 55 ? 36 : 18
          },
          {
            id: 'DISMISS',
            label: 'ยกคำร้อง — หลักฐานยังไม่เพียงพอตามมาตรฐานศาล',
            baseScore: 52 - evStr * 0.34,
            values: { order: 0.9, justice: evStr < 58 ? 0.9 : 0.2, kin: 0.5 },
            drives: { security: 0.7 },
            targetId: cs.ministerId,
            relationSign: 1,
            risk: evStr > 76 ? 42 : 16,
            corrupt: evStr > 78 ? 64 : 15
          }
        ], rng);

        const guilty = dec.chosen.id === 'GUILTY';
        if (wdObj) {
          const curTr = TH26.finiteNum(wdObj.trust, 58);
          let trDelta = 0;
          if (guilty) {
            trDelta = evStr >= 65 ? 2.5 : evStr >= 55 ? 1.0 : -5.5;
          } else {
            trDelta = evStr >= 75 ? -9.0 : evStr >= 65 ? -7.0 : evStr >= 55 ? -2.0 : 2.0;
          }
          wdObj.trust = TH26.round1(TH26.clamp(curTr + trDelta, 10, 95));
        }
        cs.verdictTh = guilty ? 'ชี้มูลความผิด — พ้นตำแหน่งและตัดสิทธิ์' : 'ยกคำร้อง — หลักฐานไม่เพียงพอ';
        cs.closedDateTh = TH26.tickToDateObj(world.tick).th;
        cs.reasonTh = dec.reasonTh;
        world.corruption.archiveCases.unshift(cs);
        if (world.corruption.archiveCases.length > 25) world.corruption.archiveCases.length = 25;

        if (guilty) {
          const mNpc = world.npcById[cs.ministerId];
          if (mNpc) {
            mNpc.disqualified = true;
            mNpc.roleTitle = 'อดีตผู้ดำรงตำแหน่ง (ถูกตัดสิทธิ์)';
            TH26.Mind.injectAffect(mNpc, { mood: -45, stress: 35 });
            TH26.Mind.addMemory(world, mNpc, 'SCANDAL', `ถูก${cs.agencyName}ชี้มูลความผิดและตัดสิทธิ์`, 95, chief ? chief.id : null, true);
          }
          const restrictDissolve = !!(world.constitution && world.constitution.partyDissolutionRestricted);
          world.parliament.govStability = TH26.round1(TH26.clamp(world.parliament.govStability - (restrictDissolve ? 4.5 : 7), 8, 96));
          TH26.addChronicle(
            world, 'SCANDAL',
            `มติชี้มูลผิด! ${cs.ministerName} พ้นเก้าอี้จากคดีเงินทอน ${cs.ministryShort}`,
            `${cs.agencyName} (${chief ? chief.name : ''}) มีมติชี้มูลความผิด (${dec.reasonTh}) ส่งผลให้พ้นตำแหน่งและถูกตัดสิทธิ์ทันที${restrictDissolve ? ' (คุ้มครองตัวพรรคการเมืองตาม รธน. ห้ามยุบพรรค)' : ''}`,
            cs.ministerId, 'headline',
            `หลักฐาน ${cs.evidenceStrength}/100 ผ่านการวินิจฉัยของ ${cs.agencyName}`
          );
          // BUG-06: Replace disqualified party leader of ANY active party immediately!
          const excludedLeaderRoles = new Set(['PAO', 'GOVERNOR', 'TECHNOCRAT_MIN', 'WATCHDOG', 'JUDICIARY', 'SECURITY', 'BOT_REG', 'BUREAUCRAT', 'SPEAKER']);
          const ledParty = world.parties.find((p) => p.active && p.leaderId === cs.ministerId);
          if (ledParty) {
            const cands = world.npcs
              .filter((n) => n.alive && !n.retired && !n.disqualified && n.partyId === ledParty.id && n.id !== cs.ministerId && !excludedLeaderRoles.has(n.roleType))
              .sort((a, b) => TH26.Mind.deriveFacets(b).competence - TH26.Mind.deriveFacets(a).competence);
            let newLdr = cands[0];
            if (!newLdr) {
              const usedN = new Set(world.npcs.map((n) => n.name));
              const nm = TH26.genThaiName(rng, null, usedN);
              newLdr = {
                id: TH26.nextNpcId ? TH26.nextNpcId(world, 'NPC_LDR_DQ') : ('NPC_LDR_DQ_' + world.tick),
                name: nm.name, gender: nm.gender, age: rng.int(38, 54),
                alive: true, roleType: 'LEADER', roleTitle: `หัวหน้า${ledParty.name}`,
                partyId: ledParty.id, provinceId: 'BKK',
                mind: TH26.Mind.createMind(rng, rng.pick(TH26.Mind.ALL_PRESET_KEYS), ledParty.ideology6),
                humanThought: `ขึ้นนำทัพ${ledParty.name}หลังหัวหน้าพรรคเดิมถูกตัดสิทธิ์`
              };
              if (TH26.assignNetworkTag) TH26.assignNetworkTag(newLdr, rng);
              if (TH26.CIVIL_SERVICE_GRADES) newLdr.civilGrade = Object.assign({ key: 'POLITICAL' }, TH26.CIVIL_SERVICE_GRADES.POLITICAL);
              world.npcs.push(newLdr);
              world.npcById[newLdr.id] = newLdr;
            }
            ledParty.leaderId = newLdr.id;
            newLdr.roleType = 'LEADER';
            newLdr.roleTitle = `หัวหน้า${ledParty.name}`;
          }
          // Immediately vacate & replace ANY disqualified incumbent (zero disqualified officials left seated!)
          const mpSeat = world.constituencies.find((c) => c.mpId === cs.ministerId);
          if (mpSeat && TH26.runByElection) {
            TH26.runByElection(world, mpSeat, rng, `สส.เดิมถูก${cs.agencyName}ชี้มูลตัดสิทธิ์`);
          }
          if (mNpc) {
            const usedNames = new Set(world.npcs.map((n) => n.name));
            const spawnCleanRep = (prefix, ageMin, ageMax, rt, title) => {
              const nm = TH26.genThaiName(rng, null, usedNames);
              const rep = {
                id: TH26.nextNpcId ? TH26.nextNpcId(world, prefix) : (prefix + '_' + world.tick),
                name: nm.name, gender: nm.gender, age: rng.int(ageMin, ageMax),
                alive: true, roleType: rt, roleTitle: title,
                partyId: mNpc.partyId || null, provinceId: mNpc.provinceId || 'BKK',
                mind: TH26.Mind.createMind(rng, rng.pick(TH26.Mind.ALL_PRESET_KEYS)),
                humanThought: `เข้ารับตำแหน่ง${title}แทนผู้ถูกตัดสิทธิ์`
              };
              if (mNpc.civilGrade) rep.civilGrade = Object.assign({}, mNpc.civilGrade);
              if (TH26.assignNetworkTag) TH26.assignNetworkTag(rep, rng);
              if (TH26.makeAppMeta) {
                const origBy = (mNpc.appointment && mNpc.appointment.appointedBy) || 'แต่งตั้งแทนตำแหน่งว่างจากคำวินิจฉัยองค์กรอิสระ';
                rep.appointment = TH26.makeAppMeta(origBy, 'แต่งตั้งแทนผู้ดำรงตำแหน่งเดิมที่ถูกองค์กรอิสระชี้มูลตัดสิทธิ์', 4, world.tick);
              }
              world.npcs.push(rep);
              world.npcById[rep.id] = rep;
              return rep;
            };
            for (let pi = 0; pi < world.provinces.length; pi++) {
              const pr = world.provinces[pi];
              if (pr.governorId === mNpc.id) {
                const isElGov = TH26.isElectedGovernorProvince ? TH26.isElectedGovernorProvince(world, pr) : pr.isSpecial;
                const govTitle = pr.isSpecial ? 'ผู้ว่าราชการกรุงเทพมหานคร' : isElGov ? `ผู้ว่าราชการจังหวัด${pr.name} (เลือกตั้งโดยตรง)` : `ผู้ว่าราชการจังหวัด${pr.name} (มท.)`;
                const rep = spawnCleanRep('NPC_GOV_DQ', 48, 56, 'GOVERNOR', govTitle);
                if (TH26.CIVIL_SERVICE_GRADES) {
                  const gk = isElGov ? 'POLITICAL' : 'S2_C10';
                  rep.civilGrade = Object.assign({ key: gk }, TH26.CIVIL_SERVICE_GRADES[gk]);
                }
                pr.governorId = rep.id; pr.governorName = rep.name;
              }
              if (pr.paoId === mNpc.id) {
                const rep = spawnCleanRep('NPC_PAO_DQ', 42, 56, 'PAO', `นายก อบจ.${pr.name}`);
                pr.paoId = rep.id; pr.paoName = rep.name;
              }
              if (pr.clan && pr.clan.headNpcId === mNpc.id) {
                const rep = spawnCleanRep('NPC_CLAN_DQ', 38, 54, 'CLAN_HEAD', `ผู้นำบ้านใหญ่${pr.clan.familyName} (${pr.name})`);
                rep.partyId = pr.clan.partyId;
                pr.clan.headNpcId = rep.id; pr.clan.headName = rep.name;
              }
            }
            if (world.security) {
              if (world.security.armyChiefId === mNpc.id) {
                const rep = spawnCleanRep('NPC_ARMY_DQ', 55, 58, 'SECURITY', 'ผู้บัญชาการทหารบก (ผบ.ทบ.)');
                world.security.armyChiefId = rep.id; world.security.armyChiefName = rep.name;
              }
              if (world.security.policeChiefId === mNpc.id) {
                const rep = spawnCleanRep('NPC_POL_DQ', 54, 58, 'SECURITY', 'ผู้บัญชาการตำรวจแห่งชาติ (ผบ.ตร.)');
                world.security.policeChiefId = rep.id; world.security.policeChiefName = rep.name;
              }
              for (let ai = 0; ai < (world.security.armyAreas || []).length; ai++) {
                if (world.security.armyAreas[ai].commanderId === mNpc.id) {
                  const rep = spawnCleanRep('NPC_CMD_DQ', 54, 58, 'SECURITY', `แม่ทัพ${world.security.armyAreas[ai].name}`);
                  world.security.armyAreas[ai].commanderId = rep.id; world.security.armyAreas[ai].commanderName = rep.name;
                }
              }
            }
            // R3-06: Replace disqualified Brass Chiefs & Corporate CEOs cleanly
            if (world.pillars && world.pillars.brass) {
              const br = world.pillars.brass;
              const brassSlots = [
                ['cdfId', 'cdfName', 'ผู้บัญชาการทหารสูงสุด (ผบ.ทสส.)', 'MILITARY'],
                ['navyId', 'navyName', 'ผู้บัญชาการทหารเรือ (ผบ.ทร.)', 'MILITARY'],
                ['airId', 'airName', 'ผู้บัญชาการทหารอากาศ (ผบ.ทอ.)', 'MILITARY'],
                ['nscId', 'nscName', 'เลขาธิการสภาความมั่นคงแห่งชาติ (สมช.)', 'S2_C11']
              ];
              for (let bi = 0; bi < brassSlots.length; bi++) {
                const [idF, nmF, bTitle, bGrade] = brassSlots[bi];
                if (br[idF] === mNpc.id) {
                  const rep = spawnCleanRep('NPC_BRASS_DQ', 54, 58, bGrade === 'MILITARY' ? 'SECURITY' : 'BUREAUCRAT', bTitle);
                  if (TH26.CIVIL_SERVICE_GRADES) rep.civilGrade = Object.assign({ key: bGrade }, TH26.CIVIL_SERVICE_GRADES[bGrade]);
                  if (TH26.makeAppMeta) rep.appointment = TH26.makeAppMeta('สภากลาโหม/ครม. แต่งตั้งแทนผู้ถูกตัดสิทธิ์', 'แต่งตั้งแทนตำแหน่งว่างจากคำวินิจฉัยองค์กรอิสระ', 2, world.tick);
                  br[idF] = rep.id; br[nmF] = rep.name;
                }
              }
            }
            if (world.economy && Array.isArray(world.economy.corporations)) {
              for (let ci = 0; ci < world.economy.corporations.length; ci++) {
                const corp = world.economy.corporations[ci];
                if (corp && corp.ceoId === mNpc.id) {
                  const rep = spawnCleanRep('NPC_CEO_DQ', 44, 58, 'TYCOON', `ประธานเจ้าหน้าที่บริหาร ${corp.name}`);
                  rep.partyId = null;
                  rep.corpId = corp.id;
                  corp.ceoId = rep.id; corp.ceoName = rep.name;
                }
              }
            }
          }
          if (cs.ministerId === world.parliament.pmNpcId) {
            if (world.election && world.election.active) {
              // R3-09: Let allocateCabinet see prevPmId !== nextPmId so disqualified PM is recorded in pmHallOfFame!
              TH26.allocateCabinet(world, rng);
              const actingPm = world.npcById[world.parliament.pmNpcId];
              if (actingPm && actingPm.alive && !actingPm.disqualified) {
                actingPm.roleTitle = 'รักษาการนายกรัฐมนตรี';
              }
            } else {
              const con = world.constitution || (TH26.Constitution ? TH26.Constitution.createDefault() : { m151DissolvesHouse: false });
              if (!con.m151DissolvesHouse && TH26.electNewPmInSittingHouse) {
                const ok = TH26.electNewPmInSittingHouse(world, rng, cs.ministerId, `${cs.agencyName}วินิจฉัยให้นายกรัฐมนตรีพ้นจากตำแหน่ง`);
                if (!ok) {
                  TH26.allocateCabinet(world, rng);
                  TH26.startElectionCampaign(world, rng, `${cs.agencyName}วินิจฉัยให้นายกรัฐมนตรีพ้นจากตำแหน่ง!`);
                }
              } else {
                TH26.allocateCabinet(world, rng);
                TH26.startElectionCampaign(world, rng, `${cs.agencyName}วินิจฉัยให้นายกรัฐมนตรีพ้นจากตำแหน่ง!`);
              }
            }
          } else if (cs.scope === 'MINISTRY') {
            TH26.allocateCabinet(world, rng);
          }
        } else {
          // INST-02: Dismissed case relieves scandalHeat on the accused minister!
          const clearedCab = (world.parliament.cabinet || []).find((c) => c && c.ministerId === cs.ministerId);
          if (clearedCab) clearedCab.scandalHeat = TH26.round1(Math.max(0, (clearedCab.scandalHeat || 0) - 35));
          TH26.addChronicle(
            world, 'SCANDAL',
            `${cs.agencyName} ยกคำร้องคดี ${cs.ministerName} (หลักฐานไม่พอ)`,
            `คดีตรวจสอบโครงการ "${cs.projectTitle}" ยุติลง (${dec.reasonTh}) แต่ยังสร้างกระแสวิจารณ์ในสังคม`,
            cs.ministerId, 'major',
            `น้ำหนักหลักฐานไม่เพียงพอต่อการชี้มูล`
          );
        }
      }
    }

    // 4. Update 8 Citizen Groups & Organic Protests with PM Human-Core Response
    stepCitizenGroupsAndProtests(world, rng);

    // 5. Wave 4 Living Thai Social Media, Trending #Hashtags, National Sports & Multi-Category Newsroom
    MediaEngine.stepWeekly(world, rng);
  }

  function stepCitizenGroupsAndProtests(world, rng) {
    const eco = world.economy;
    const ext = world.external;
    const dev = eco.development;

    let weightedSum = 0;
    for (let i = 0; i < world.society.groups.length; i++) {
      const g = world.society.groups[i];
      let target = 52;
      if (g.id === 'farmer') target += (dev.climate - 50) * 0.35 - (eco.inflationPct - 2.0) * 3.5 - world.climate.droughtIndex * 0.28 - world.climate.floodIndex * 0.35;
      if (g.id === 'labor') target += (eco.gdpGrowthPct - 2.2) * 3.5 - (eco.inflationPct - 2.0) * 4.2 - (eco.unemploymentPct - 1.6) * 4.5;
      if (g.id === 'middle') target += (eco.gdpGrowthPct - 2.4) * 3 - (eco.householdDebtPct - 82) * 0.42 - world.corruption.activeCases.length * 4.0;
      if (g.id === 'sme') {
        const ftRate = world.clusters ? (world.clusters.ftRateBaht || 4.18) : 4.18;
        target += (eco.smeHealth - 55) * 0.72 - (ftRate - 4.18) * 6.5;
      }
      if (g.id === 'tycoon') {
        // v0.5.2: Compare SET against 1-year rolling average instead of static 1350
        let avgSet1Y = 1350;
        if (eco.setHistory && eco.setHistory.length >= 4) {
          const slice = eco.setHistory.slice(-24);
          let sumS = 0;
          for (let si = 0; si < slice.length; si++) sumS += (slice[si].val || 1350);
          avgSet1Y = sumS / slice.length;
        }
        const setRelPct = ((eco.setIndex - avgSet1Y) / Math.max(200, avgSet1Y)) * 100;
        target += setRelPct * 0.95 + (eco.gdpGrowthPct - 2.2) * 4.0;
      }
      if (g.id === 'youth') target += (dev.education - 50) * 0.35 + (world.corruption.transparencyIndex - 50) * 0.38 - world.corruption.activeCases.length * 4.5;
      if (g.id === 'elderly') target += (dev.health - 50) * 0.42 - (eco.inflationPct - 2.0) * 3;
      if (g.id === 'bureaucrat') target += (world.parliament.govStability - 52) * 0.30 + (dev.fiscal - 55) * 0.25;

      const mediaPenalty = (world.society.media.fakeNewsHeat || 25) > 65 ? -3 : 0;
      target = TH26.clamp(target + (ext.oilPriceUsd > 95 ? -4 : 0) + mediaPenalty, 15, 90);
      g.approval = TH26.round1(TH26.clamp(g.approval * 0.84 + target * 0.16 + rng.float(-1.4, 1.4), 10, 95));
      weightedSum += g.approval * (g.sharePct / 100);
    }

    world.society.overallApproval = TH26.round1(weightedSum);

    const localFiscalShare = (world.constitution && typeof world.constitution.localFiscalSharePct === 'number') ? world.constitution.localFiscalSharePct : 30;
    const localExtra = Math.max(0, localFiscalShare - 30);
    let provUnrestSum = 0;
    for (let i = 0; i < world.provinces.length; i++) {
      const pr = world.provinces[i];
      const localPenalty = pr.floodSeverity * 0.16 + pr.droughtSeverity * 0.13 + (pr.pm25 > 75 ? 6 : 0);
      const localLift = !pr.isSpecial ? localExtra * 0.05 : 0;
      pr.approval = TH26.round1(TH26.clamp(pr.approval * 0.82 + (world.society.overallApproval - localPenalty + localLift) * 0.18 + rng.float(-1.5, 1.5), 10, 94));
      pr.unrest = TH26.round1(TH26.clamp(100 - pr.approval - 18 + localPenalty * 0.6, 2, 95));
      provUnrestSum += pr.unrest;
    }
    // R2-06: Weekly national unrest convergence toward 77-province baseline + active protests - emergency decree cooling
    const avgProvUnrest = provUnrestSum / Math.max(1, world.provinces.length);
    const protestPush = world.society.activeProtests.length * 6.5;
    const decreeCool = (world.defense && world.defense.emergencyDecreeDaysLeft > 0) ? -6 : 0;
    const targetNatUnrest = TH26.clamp(avgProvUnrest * 0.72 + protestPush + decreeCool, 8, 92);
    world.society.unrest = TH26.round1(TH26.clamp(TH26.finiteNum(world.society.unrest, 18) * 0.88 + targetNatUnrest * 0.12, 5, 95));

    // Spawn organic protest if any non-tycoon group approval < 43 (tycoon responds with capital caution, not street protests!)
    const tycoonG = world.society.groups.find((g) => g.id === 'tycoon');
    if (tycoonG && tycoonG.approval < 43 && (world.tick - (world.society.lastTycoonWarnTick || -999)) >= 180 && rng.chance(0.25)) {
      world.society.lastTycoonWarnTick = world.tick;
      const prevSet = eco.setIndex || 1350;
      eco.setIndex = TH26.round1(TH26.clamp(prevSet * 0.994, TH26.LIMITS.SET_MIN, TH26.LIMITS.SET_MAX));
      eco.setChangePct = TH26.round2(((eco.setIndex - prevSet) / Math.max(1, prevSet)) * 100);
      ext.fdiIndex = TH26.round1(TH26.clamp(TH26.finiteNum(ext.fdiIndex, 100) - 1.8, 45, 165));
      TH26.addChronicle(
        world, 'ECONOMY',
        'ภาคธุรกิจและนักลงทุนชะลอการลงทุน! กังวลความเชื่อมั่นตลาดทุนและเสถียรภาพ',
        `ความพอใจกลุ่มทุนใหญ่และนักลงทุนลดลงเหลือ ${tycoonG.approval}% กดดันดัชนี SET และบรรยากาศ FDI`,
        null, 'minor', 'ความเชื่อมั่นนักลงทุนและกลุ่มทุนใหญ่ต่ำกว่าเกณฑ์ 43%'
      );
    }

    const decreeOn = !!(world.defense && world.defense.emergencyDecreeDaysLeft > 0);
    const angryGroups = world.society.groups.filter((g) => g.id !== 'tycoon' && g.approval < 43);
    if (angryGroups.length > 0 && world.society.activeProtests.length < 3 && rng.chance(decreeOn ? 0.05 : 0.16)) {
      const g = rng.pick(angryGroups);
      // v0.5.2: Spread protests realistically across 7 distressed/hub provinces instead of only BKK
      let prov = world.provinceById.BKK;
      if (g.id === 'farmer') {
        prov = rng.pick(world.provinces.filter((p) => p.region === 'NORTHEAST' || p.region === 'NORTH' || p.region === 'SOUTH'));
      } else if (g.id === 'labor') {
        const labHubs = ['CBI', 'RYG', 'SPK', 'AYA', 'PTE', 'SKN', 'BKK'].map((id) => world.provinceById[id]).filter(Boolean);
        prov = rng.pick(labHubs);
      } else {
        const topUnrest = world.provinces.slice().sort((a, b) => (b.unrest || 0) - (a.unrest || 0)).slice(0, 7);
        const hubs = ['BKK', 'CMI', 'KKN', 'NMA', 'SKA', 'CBI', 'PKT'].map((id) => world.provinceById[id]).filter(Boolean);
        prov = rng.chance(0.55) && topUnrest.length ? rng.pick(topUnrest) : rng.pick(hubs);
      }
      if (!world.society.activeProtests.some((p) => p.groupId === g.id)) {
        const protest = {
          id: 'PROT_' + world.tick,
          startTick: world.tick,
          dateTh: TH26.tickToDateObj(world.tick).th,
          groupId: g.id,
          groupName: g.name,
          provinceId: prov.id,
          provinceName: prov.name,
          intensity: Math.round(TH26.clamp((48 - g.approval) * 2.2, 22, 92)),
          daysActive: 0,
          responded: false
        };
        world.society.activeProtests.unshift(protest);
        world.parliament.govStability = TH26.round1(TH26.clamp(world.parliament.govStability - 5, 8, 96));
        TH26.addChronicle(
          world, 'SOCIETY',
          `ม็อบ${g.name} รวมตัวประท้วงที่${prov.name}!`,
          `ความพอใจของกลุ่ม${g.name}ดิ่งลงเหลือ ${g.approval}% เรียกร้องให้รัฐบาลเร่งแก้ปัญหา (ความร้อนแรง ${protest.intensity}/100)`,
          null, 'major',
          `ความพอใจกลุ่ม${g.name}ต่ำกว่าเกณฑ์ 43%`
        );
      }
    }

    // PM Human Core Response to active protests (Negotiate / Concede / Crackdown respecting NEVER_ORDER_CRACKDOWN!)
    const pm = world.npcById[world.parliament.pmNpcId];
    let groupApprovalsDirty = false;
    for (let i = world.society.activeProtests.length - 1; i >= 0; i--) {
      const pt = world.society.activeProtests[i];
      pt.daysActive += 7;
      const g = world.society.groups.find((x) => x.id === pt.groupId);

      if (!pt.responded && pt.daysActive >= 14 && pm && pm.alive) {
        pt.responded = true;
        const dec = TH26.Mind.evaluateOptions(world, pm, 'PROTEST_RESPONSE', [
          {
            id: 'NEGOTIATE',
            label: 'ตั้งคณะกรรมการเจรจาและรับข้อเสนอ',
            baseScore: 44,
            values: { justice: 0.9, order: 0.8 },
            drives: { honor: 0.7 },
            compassion: 1.0,
            axis: { social: 0.7, authority: -0.5 },
            risk: 18
          },
          {
            id: 'CONCEDE',
            label: 'อนุมัติงบเยียวยาเร่งด่วนตอบรับข้อเรียกร้อง',
            baseScore: 38,
            values: { prosperity: 0.9, kin: 0.6 },
            drives: { belonging: 0.9 },
            compassion: 1.2,
            axis: { welfare: 0.9 },
            risk: 28
          },
          {
            id: 'CRACKDOWN',
            label: 'สั่งควบคุมพื้นที่และสลายการชุมนุมเด็ดขาด',
            baseScore: 28 + (pt.intensity * 0.34),
            values: { order: 1.4 },
            drives: { power: 1.3 },
            harsh: 1.3,
            confront: 1.1,
            axis: { authority: 1.0, social: -0.7 },
            boldness: 1.0,
            risk: 44,
            redLine: 'NEVER_ORDER_CRACKDOWN'
          }
        ], rng);

        if (dec.chosen.id === 'CONCEDE') {
          if (g) { g.approval = TH26.round1(TH26.clamp(g.approval + 9, 10, 95)); groupApprovalsDirty = true; }
          TH26.addPublicDebtDelta(world, 0.35);
          world.society.activeProtests.splice(i, 1);
          TH26.addChronicle(world, 'SOCIETY', `รัฐบาลยอมถอยอนุมัติมาตรการเยียวยา — ม็อบ${pt.groupName}ยุติชุมนุม`, `${pm.name} ตัดสินใจตอบรับข้อเรียกร้อง (${dec.reasonTh})`, pm.id, 'major', 'การตัดสินใจตอบรับข้อเรียกร้องของนายกรัฐมนตรี');
          continue;
        } else if (dec.chosen.id === 'CRACKDOWN') {
          world.society.activeProtests.splice(i, 1);
          if (g) { g.approval = TH26.round1(TH26.clamp(g.approval - 8, 10, 95)); groupApprovalsDirty = true; }
          const youth = world.society.groups.find((x) => x.id === 'youth');
          if (youth) { youth.approval = TH26.round1(TH26.clamp(youth.approval - 10, 10, 95)); groupApprovalsDirty = true; }
          world.parliament.govStability = TH26.round1(TH26.clamp(world.parliament.govStability - 9, 8, 96));
          TH26.addChronicle(world, 'SOCIETY', `ตึงเครียด! รัฐบาลสั่งสลายการชุมนุมกลุ่ม${pt.groupName} ที่${pt.provinceName}`, `${pm.name} เลือกใช้มาตรการเด็ดขาด (${dec.reasonTh}) กดดันคะแนนนิยมคนรุ่นใหม่และเสถียรภาพรัฐบาล`, pm.id, 'headline', 'คำสั่งควบคุมพื้นที่ของนายกรัฐมนตรี');
          continue;
        } else {
          if (g) { g.approval = TH26.round1(TH26.clamp(g.approval + 4, 10, 95)); groupApprovalsDirty = true; }
        }
      }

      if (decreeOn) {
        pt.intensity = Math.max(10, pt.intensity - 6);
      }

      if ((g && g.approval > 46) || pt.daysActive > 49 || rng.chance(decreeOn ? 0.35 : 0.18)) {
        world.society.activeProtests.splice(i, 1);
        TH26.addChronicle(
          world, 'SOCIETY',
          `การชุมนุมของกลุ่ม${pt.groupName} ที่${pt.provinceName} ยุติลงแล้ว`,
          `ผู้ชุมนุมสลายตัวหลังยื่นข้อเรียกร้องครบ ${pt.daysActive} วัน`,
          null, 'minor', 'ความตึงเครียดคลี่คลายหลังเจรจา'
        );
      }
    }
    if (groupApprovalsDirty) {
      let wSum = 0;
      for (let i = 0; i < world.society.groups.length; i++) {
        wSum += world.society.groups[i].approval * (world.society.groups[i].sharePct / 100);
      }
      world.society.overallApproval = TH26.round1(wSum);
    }
  }

  // ============================================================================
  // LIVING THAI SOCIAL MEDIA, TRENDING #HASHTAGS, NATIONAL SPORTS & NEWSROOM
  // Every report is computed from live simulation metrics AND applies real effects!
  // ============================================================================
  const SOCIAL_PAGES = [
    { id: 'JUBTA', name: 'เพจจับตาทำเนียบ', handle: '@JubTaThamniab', avatar: '🏛️', badge: 'เกาะติดการเมือง', category: 'POLITICS', verified: true },
    { id: 'SALARY_SME', name: 'เพจมนุษย์เงินเดือน & SME 2026', handle: '@SalarySME26', avatar: '💼', badge: 'ปากท้อง & SME', category: 'ECONOMY', verified: true },
    { id: 'SIAN_HOON', name: 'เพจเซียนหุ้นกระดานทอง', handle: '@SianHoonSET', avatar: '📈', badge: 'ตลาดทุน SET', category: 'ECONOMY', verified: true },
    { id: 'WEATHER_77', name: 'เพจฝุ่น-ฝน-ไฟ 77 จังหวัด', handle: '@ThaiWeather77', avatar: '🌤️', badge: 'ภูมิภาค & ภัยพิบัติ', category: 'SOCIETY', verified: true },
    { id: 'CHAE_KADEE', name: 'เพจแฉทุนเทา & คดีดัง', handle: '@ChaeKadee26', avatar: '🕵️', badge: 'ขุดคุ้ย & เช็กชัวร์', category: 'FACTCHECK', verified: true },
    { id: 'CHEER_THAI', name: 'เพจเชียร์ไทยสปอร์ตคลับ', handle: '@CheerThaiSport', avatar: '⚽', badge: 'กีฬา & Soft Power', category: 'SPORTS', verified: true },
    { id: 'TREND_PULSE', name: 'เพจกระแสโซเชียลไทย', handle: '@ThaiTrendPulse', avatar: '🔥', badge: 'ไวรัล & โซเชียล', category: 'SOCIETY', verified: true }
  ];
  const PAGE_BY_ID = Object.create(null);
  SOCIAL_PAGES.forEach((p) => { PAGE_BY_ID[p.id] = p; });

  const NEWS_CATEGORIES = [
    { id: 'ALL', label: '📰 หน้าแรก (ทั้งหมด)' },
    { id: 'POLITICS', label: '🏛️ การเมือง' },
    { id: 'ECONOMY', label: '📈 เศรษฐกิจ & หุ้น' },
    { id: 'SPORTS', label: '⚽ กีฬา & Soft Power' },
    { id: 'SOCIETY', label: '🌤️ สังคม & ภัยพิบัติ' },
    { id: 'WORLD_SEC', label: '🌍 ต่างประเทศ & ความมั่นคง' },
    { id: 'FACTCHECK', label: '🛡️ เช็กชัวร์ / Fact Check' }
  ];

  const NEWS_OUTLETS = [
    { id: 'SIAM_NEWS', name: 'สยามนิวส์ออนไลน์', category: 'POLITICS', categoryTh: 'การเมือง' },
    { id: 'PRACHA_ECON', name: 'ประชาเศรษฐกิจเดลี่', category: 'ECONOMY', categoryTh: 'เศรษฐกิจ & หุ้น' },
    { id: 'THAI_SPORT', name: 'ไทยสปอร์ตทูเดย์', category: 'SPORTS', categoryTh: 'กีฬา & Soft Power' },
    { id: 'REGION_77', name: 'ภูมิภาคไทมส์ 77', category: 'SOCIETY', categoryTh: 'สังคม & ภัยพิบัติ' },
    { id: 'SEC_WORLD', name: 'ความมั่นคง & โลกรีพอร์ต', category: 'WORLD_SEC', categoryTh: 'ต่างประเทศ & ความมั่นคง' },
    { id: 'VERIFY_26', name: 'ศูนย์เช็กชัวร์ไทย (Verify 26)', category: 'FACTCHECK', categoryTh: 'เช็กชัวร์' }
  ];
  const OUTLET_BY_ID = Object.create(null);
  NEWS_OUTLETS.forEach((o) => { OUTLET_BY_ID[o.id] = o; });

  const SPORTS_TOURNAMENTS = [
    { id: 'FOOTBALL', tag: '#ช้างศึกทีมชาติ', event: 'ฟุตบอลชิงแชมป์อาเซียน/คัดเอเชีย', winTitle: 'ช้างศึกเฉือนเดือดคู่แข่งสุดมันส์ คว้าชัยสะใจแฟนบอลทั้งประเทศ', drawTitle: 'ช้างศึกเจ๊าเดือดท้ายเกม แบ่งแต้มสุดระทึกต่อหน้าแฟนบอล', lossTitle: 'ช้างศึกฟอร์มรูดพ่ายท้ายเกม ทัวร์ลงแท็กติกโค้ชยับ' },
    { id: 'VOLLEYBALL', tag: '#วอลเลย์บอลหญิงไทย', event: 'ลูกยางสาวไทยศึกเนชันส์ลีก', winTitle: 'นักตบสาวไทยพลิกล็อกโค่นทีมเต็ง 3-2 เซต เฮลั่นทั้งโซเชียล!', drawTitle: 'นักตบสาวไทยสู้สุดใจ 5 เซตเต็ม เกือบพลิกเชือดทีมแกร่งโลก', lossTitle: 'ลูกยางสาวไทยต้านไม่ไหวพ่าย 1-3 เซต ชาวเน็ตเสียงแตกแนะเร่งฟื้นฟอร์ม' },
    { id: 'BADMINTON', tag: '#แบดมินตันไทย', event: 'ขนไก่ทีมชาติศึกเวิลด์ทัวร์ซูเปอร์ซีรีส์', winTitle: 'ขนไก่ไทยเชือดมือวางผงาดคว้าแชมป์เวิลด์ทัวร์สำเร็จ!', drawTitle: 'ขนไก่ไทยจอดป้ายรอบรองฯ หลังดวลแรลลี่มาราธอน 3 เกมสุดสูสี', lossTitle: 'ขนไก่ไทยฟอร์มสะดุดตกรอบแรก พลาดแต้มสะสมอันดับโลก' },
    { id: 'MUAYTHAI', tag: '#มวยไทยSoftPower', event: 'ศึกมวยไทยชิงแชมป์โลก & เทศกาล Soft Power', winTitle: 'ทัพนักชกมวยไทยผงาดเวทีโลก ดันกระแส Soft Power ไทยพุ่งทะยาน!', drawTitle: 'ศึกมวยไทยนานาชาติคึกคัก เสมอกันสุดสูสีเรียกเสียงปรบมือลั่นเวที', lossTitle: 'นักชกไทยพ่ายคะแนนเฉียดฉิว แฟนมวยจี้ปรับเกณฑ์ให้คะแนน' },
    { id: 'ESPORTS', tag: '#อีสปอร์ตไทย', event: 'เอเชียนอีสปอร์ตแชมเปียนชิพ', winTitle: 'ทีมชาติอีสปอร์ตไทยเชือดคู่ปรับคว้าเหรียญทอง คนรุ่นใหม่แชร์ว่อนเน็ต!', drawTitle: 'ทัพอีสปอร์ตไทยคว้าอันดับ 3 ท่ามกลางเสียงเชียร์เจน Z', lossTitle: 'ทีมชาติอีสปอร์ตไทยพ่ายรอบชิงหวุดหวิด ดับฝันแชมป์สมัยใหม่' },
    { id: 'MULTISPORT', tag: '#ซีเกมส์เอเชียนเกมส์', event: 'มหกรรมกีฬาภูมิภาคและเอเชีย', winTitle: 'ทัพนักกีฬาไทยกวาดเหรียญทองทะลุเป้า ปลุกความหวังภาคท่องเที่ยว & กีฬา!', drawTitle: 'นักกีฬาไทยประคองอันดับเหรียญรางวัลตามเป้ากลางตาราง', lossTitle: 'ผลงานทัพกีฬาไทยต่ำกว่าเป้า กกท. เร่งทบทวนงบวิทยาศาสตร์การกีฬา' }
  ];

  function ensureMediaStreams(world) {
    if (!world) return null;
    if (!world.society) world.society = { overallApproval: 54, unrest: 18, groups: [], activeProtests: [], media: {} };
    if (!world.society.media || typeof world.society.media !== 'object') {
      world.society.media = { mainstreamBias: 0, investigativeStrength: 65, socialViralTemp: 48, fakeNewsHeat: 25, mediaTrust: 62 };
    }
    const m = world.society.media;
    if (!Array.isArray(m.trends)) m.trends = [];
    if (!Array.isArray(m.socialFeed)) m.socialFeed = [];
    if (!Array.isArray(m.newsroom)) m.newsroom = [];
    if (!Array.isArray(m.sportsLog)) m.sportsLog = [];
    if (typeof m.lastSportsTick !== 'number' || !Number.isFinite(m.lastSportsTick)) m.lastSportsTick = -40;
    if (typeof m.lastMediaChronicleId !== 'string') m.lastMediaChronicleId = '';
    if (typeof m.mediaSeq !== 'number' || !Number.isFinite(m.mediaSeq)) m.mediaSeq = 1;
    return m;
  }

  function nudgeCitizenGroup(world, groupId, delta) {
    const groups = world.society && Array.isArray(world.society.groups) ? world.society.groups : [];
    const g = groups.find((x) => x && x.id === groupId);
    if (g) g.approval = TH26.round1(TH26.clamp(TH26.finiteNum(g.approval, 52) + delta, 10, 95));
  }

  function getGroupApproval(world, groupId, fb = 52) {
    const groups = world.society && Array.isArray(world.society.groups) ? world.society.groups : [];
    const g = groups.find((x) => x && x.id === groupId);
    return g ? TH26.finiteNum(g.approval, fb) : fb;
  }

  function buildNetizenVoices(world, category, tone, rng) {
    const pick = (arr) => (rng ? rng.pick(arr) : arr[0]);
    const smeApp = getGroupApproval(world, 'sme', 52);
    const youthApp = getGroupApproval(world, 'youth', 52);
    const middleApp = getGroupApproval(world, 'middle', 52);
    const laborApp = getGroupApproval(world, 'labor', 52);

    if (category === 'SPORTS') {
      if (tone === 'POS') {
        return [
          pick(['แฟนกีฬาเจน Z: "เอาปากกามาวงเลยจังหวะนี้! ฟอร์มโหดมาก เชียร์ไทยสู้สุดใจ"', 'ชาวเน็ตสายเชียร์: "น้ำตาจะไหล เฮลั่นบ้านเลยวันนี้ Soft Power ของแทร่!"']),
          pick(['พ่อค้าตลาดนัด: "คืนนี้ร้านคึกคักแน่นอน บอลชนะคนออกมาฉลองกันเต็มซอย"'])
        ];
      }
      return [
        pick(['ชาวเน็ตเสียงแตก: "นักกีฬาสู้เต็มที่แล้ว แต่อยากให้สมาคมฯ ทบทวนแผนระยะยาวด้วย"', 'แฟนคลับกีฬา: "เสียดายมาก นัดหน้าเอาใหม่ ยังเกาะติดเชียร์เหมือนเดิม"'])
      ];
    }
    if (category === 'ECONOMY') {
      if (tone === 'POS' || (smeApp >= 56 && middleApp >= 55)) {
        return [
          pick(['มนุษย์เงินเดือน: "พอได้หายใจหายคอบ้างครับ ลุ้นให้ดัชนีหุ้นกับกำลังซื้อฟื้นยาวๆ"', 'ผู้ประกอบการ SME: "ออเดอร์เริ่มขยับแล้ว หวังว่าต้นทุนพลังงานจะทรงตัวแบบนี้"'])
        ];
      }
      return [
        pick([
          laborApp < 48 ? 'แรงงานโรงงาน: "ค่าครองชีพกับค่าน้ำค่าไฟขยับเร็วกว่าเงินเดือนอีก เหนื่อยใจเลย"' : 'เจ้าของร้าน SME: "ยอดขายยังตึงมือ แบกต้นทุนค่าไฟกับดอกเบี้ยไม่ค่อยไหวแล้ว"',
          'นักลงทุนรายย่อย: "นั่งเฝ้ากระดาน SET มือสั่น รอดูมาตรการพยุงความเชื่อมั่นจากคลัง-ธปท."'
        ])
      ];
    }
    if (category === 'SOCIETY') {
      return [
        pick(['คนในพื้นที่: "ออกนอกบ้านต้องสวมหน้ากากและเช็กเรดาร์ฝนทุกเช้า วอนส่วนกลางเร่งแก้เชิงโครงสร้าง"', 'ชาวเน็ตสายเกาะติด: "แชร์ว่อนทั้งจังหวัด ฝากหน่วยงานท้องถิ่นลงพื้นที่ด่วนเลย"'])
      ];
    }
    if (category === 'FACTCHECK') {
      return [
        pick(['ทีมอาสาเช็กชัวร์: "อย่าเพิ่งแชร์ต่อนะครับ เช็กตัวเลขต้นทางจากหน่วยงานรัฐและงบจริงก่อน"', 'ชาวเน็ตสายวิเคราะห์: "ช่วงนี้ IO ปั่นหนักจริง ขอบคุณที่เอาหลักฐานมาเทียบให้ดูชัดๆ"'])
      ];
    }
    if (youthApp < 46 || tone === 'NEG') {
      return [
        pick(['คนรุ่นใหม่บน X: "ชาวเน็ตเสียงแตกยับ จับตาดูโหวตในสภารอบนี้ อย่าให้มีดีลลับ!"', 'เสียงจากฐานเสียง: "เกาะติดไม่กะพริบตา ทัวร์ลงหนักขนาดนี้รัฐบาลจะชี้แจงยังไง?"'])
      ];
    }
    return [
      pick(['ชาวโซเชียล: "รอดูผลงานเป็นรูปธรรมมากกว่าคำแถลงครับ วัดกันที่ปากท้องและตัวเลขจริง"', 'ผู้สังเกตการณ์: "สถานการณ์การเมืองยังต้องจับตาใกล้ชิด เปลี่ยนขั้วได้ทุกเมื่อ"'])
    ];
  }

  function pushSocialPost(world, post, rng) {
    const med = ensureMediaStreams(world);
    const viral = TH26.finiteNum(med.socialViralTemp, 48);
    const mult = 0.7 + viral / 55;
    const baseLikes = rng ? rng.float(2.4, 18.5) : 6.2;
    const likesK = TH26.round1(baseLikes * mult * (post.heatBoost || 1.0));
    const repostsK = TH26.round1(likesK * (post.tone === 'NEG' ? 0.58 : 0.42));
    const commentsK = TH26.round1(likesK * (post.tone === 'NEG' ? 0.36 : 0.22));
    const page = PAGE_BY_ID[post.pageId] || SOCIAL_PAGES[0];
    const id = 'SOC_' + world.tick + '_' + (med.mediaSeq++);

    const entry = {
      id,
      tick: world.tick,
      dateTh: TH26.tickToDateObj(world.tick).th,
      pageId: page.id,
      pageName: page.name,
      handle: page.handle,
      avatar: page.avatar,
      badge: post.badge || page.badge,
      verified: post.verified !== undefined ? Boolean(post.verified) : page.verified,
      category: post.category || page.category,
      tone: post.tone || 'NEU',
      headline: post.headline,
      body: post.body,
      hashtags: Array.isArray(post.hashtags) ? post.hashtags.slice(0, 3) : [],
      netizenVoices: Array.isArray(post.netizenVoices) ? post.netizenVoices : buildNetizenVoices(world, post.category || page.category, post.tone || 'NEU', rng),
      likesK,
      repostsK,
      commentsK,
      sourceTh: post.sourceTh,
      impactTh: post.impactTh,
      npcId: post.npcId || null,
      provId: post.provId || null
    };
    med.socialFeed.unshift(entry);
    if (med.socialFeed.length > 24) med.socialFeed.length = 24;
    return entry;
  }

  function pushNewsArticle(world, art) {
    const med = ensureMediaStreams(world);
    const outlet = OUTLET_BY_ID[art.outletId] || NEWS_OUTLETS[0];
    const cat = art.category || outlet.category;
    const catMeta = NEWS_CATEGORIES.find((c) => c.id === cat) || NEWS_CATEGORIES[1];
    const id = 'NWS_' + world.tick + '_' + (med.mediaSeq++);
    const baseCred = TH26.finiteNum(med.mediaTrust, 62) * 0.6 + TH26.finiteNum(med.investigativeStrength, 65) * 0.4 - Math.max(0, TH26.finiteNum(med.fakeNewsHeat, 25) - 45) * 0.35;
    const credibilityPct = Math.round(TH26.clamp(art.credibilityPct != null ? art.credibilityPct : baseCred, 18, 96));

    const entry = {
      id,
      tick: world.tick,
      dateTh: TH26.tickToDateObj(world.tick).th,
      outletId: outlet.id,
      outletName: outlet.name,
      category: cat,
      categoryTh: catMeta.label.replace(/^[^\s]+\s/, ''),
      isBreaking: Boolean(art.isBreaking),
      headline: art.headline,
      lead: art.lead,
      sourceMetricTh: art.sourceMetricTh,
      impactTh: art.impactTh,
      credibilityPct,
      factStatus: art.factStatus || 'VERIFIED',
      npcId: art.npcId || null,
      provId: art.provId || null
    };
    med.newsroom.unshift(entry);
    if (med.newsroom.length > 30) med.newsroom.length = 30;
    return entry;
  }

  function computeLiveTrends(world, rng, applyFeedback) {
    const med = ensureMediaStreams(world);
    const eco = world.economy || {};
    const ext = world.external || {};
    const cl = world.clusters || {};
    const cli = world.climate || {};
    const parl = world.parliament || {};
    const con = world.constitution || {};
    const viral = TH26.finiteNum(med.socialViralTemp, 48);
    const beYear = String(TH26.tickToDateObj(world.tick).year + 543).slice(-2);

    const candidates = [];
    if (parl.activeNoConfidence) {
      const ev = TH26.finiteNum(parl.activeNoConfidence.evidenceScore, 55);
      candidates.push({
        tag: '#ซักฟอกรัฐบาล',
        category: 'POLITICS',
        sentiment: 'NEG',
        heatScore: Math.round(TH26.clamp(76 + ev * 0.2, 50, 99)),
        sourceTh: `คำนวณจากญัตติ ม.151 (${parl.activeNoConfidence.targetName}) หลักฐาน ${Math.round(ev)}/100`,
        impactTh: 'กดดันเสถียรภาพรัฐบาล -0.5 จุด • คะแนนนิยมเยาวชน/ชนชั้นกลาง -0.5%'
      });
    }
    if (world.election && world.election.active) {
      candidates.push({
        tag: `#เลือกตั้ง${beYear}`,
        category: 'POLITICS',
        sentiment: 'NEU',
        heatScore: Math.round(TH26.clamp(82 + (45 - (world.election.daysLeft || 0)) * 0.35, 60, 99)),
        sourceTh: `เหลืออีก ${world.election.daysLeft || 0} วันก่อนเข้าคูหาเลือกตั้ง สส. 500 เขต+บัญชี`,
        impactTh: 'ปลุกการมีส่วนร่วมทางการเมือง • แรงเหวี่ยงโพลรายวันขยับแรงขึ้น'
      });
    }
    if (world.society && Array.isArray(world.society.activeProtests) && world.society.activeProtests.length > 0) {
      const topP = world.society.activeProtests[0];
      candidates.push({
        tag: `#ม็อบ${String(topP.groupName || 'ประชาชน').split('และ')[0].slice(0, 14)}`,
        category: 'SOCIETY',
        sentiment: 'NEG',
        heatScore: Math.round(TH26.clamp(65 + TH26.finiteNum(topP.intensity, 40) * 0.32, 45, 98)),
        sourceTh: `การชุมนุมที่ จ.${topP.provinceName} ความร้อนแรง ${topP.intensity}/100 (${topP.daysActive} วัน)`,
        impactTh: 'ฉุดเสถียรภาพรัฐบาล -0.5 จุด • เพิ่มกระแสไวรัลโซเชียล +1.5 จุด'
      });
    }
    if (world.corruption && Array.isArray(world.corruption.activeCases) && world.corruption.activeCases.length > 0) {
      const topC = world.corruption.activeCases[0];
      candidates.push({
        tag: `#ตรวจสอบ${topC.agencyId || 'NACC'}`,
        category: 'FACTCHECK',
        sentiment: 'NEG',
        heatScore: Math.round(TH26.clamp(58 + world.corruption.activeCases.length * 8 + TH26.finiteNum(topC.evidenceStrength, 55) * 0.2, 45, 97)),
        sourceTh: `${world.corruption.activeCases.length} คดีทุจริตค้างสอบ (วงเงินสูงสุด ${topC.amountM} ล. • หลักฐาน ${topC.evidenceStrength}/100)`,
        impactTh: 'กดดันพรรคที่ถูกพาดพิง • กระตุ้นความสนใจภาคตรวจสอบ (+ความโปร่งใสเมื่อสื่อเกาะติด)'
      });
    }
    if (con && con.activeAmendment) {
      candidates.push({
        tag: con.activeAmendment.stage === 'REFERENDUM' ? '#ประชามติ77จังหวัด' : '#แก้รัฐธรรมนูญ',
        category: 'POLITICS',
        sentiment: 'NEU',
        heatScore: Math.round(TH26.clamp(56 + TH26.finiteNum(con.activeAmendment.publicHeat, 50) * 0.36, 40, 96)),
        sourceTh: `ร่าง "${con.activeAmendment.shortTitle}" (${con.activeAmendment.stageLabelTh})`,
        impactTh: 'เร่งความตื่นตัวเชิงโครงสร้าง 77 จังหวัดก่อนลงมติ/ประชามติ'
      });
    }
    const ftRate = TH26.finiteNum(cl.ftRateBaht, 4.18);
    if (ftRate >= 4.28 || ftRate <= 3.92) {
      const high = ftRate >= 4.28;
      candidates.push({
        tag: high ? '#ค่าไฟแพง' : '#ลดค่าไฟFt',
        category: 'ECONOMY',
        sentiment: high ? 'NEG' : 'POS',
        heatScore: Math.round(TH26.clamp(52 + Math.abs(ftRate - 4.10) * 45, 42, 95)),
        sourceTh: `อัตราค่าไฟ Ft จริงอยู่ที่ ${ftRate.toFixed(2)} บ./หน่วย | สุขภาพ SME ${eco.smeHealth}/100`,
        impactTh: high ? 'กดดันความพอใจกลุ่ม SME/แรงงาน -0.5%' : 'หนุนความพอใจกลุ่ม SME & มนุษย์เงินเดือน +0.5%'
      });
    }
    const setChg = TH26.finiteNum(eco.setChangePct, 0);
    if (Math.abs(setChg) >= 0.45) {
      const up = setChg > 0;
      candidates.push({
        tag: up ? '#หุ้นไทยพุ่ง' : '#หุ้นไทยดิ่ง',
        category: 'ECONOMY',
        sentiment: up ? 'POS' : 'NEG',
        heatScore: Math.round(TH26.clamp(50 + Math.abs(setChg) * 18, 40, 95)),
        sourceTh: `ดัชนี SET ปิด ${eco.setIndex} (${setChg >= 0 ? '+' : ''}${setChg}%) เทียบมูลค่าตลาด 22 บจ. ใหญ่`,
        impactTh: up ? 'หนุนแรงซื้อสินทรัพย์เสี่ยง +0.10% ต่อดัชนี SET' : 'กดดันจิตวิทยาการลงทุนในกระดาน -0.12% ต่อดัชนี SET'
      });
    }
    if (TH26.finiteNum(cli.peakPm25, 35) >= 55) {
      candidates.push({
        tag: '#ฝุ่นPM25',
        category: 'SOCIETY',
        sentiment: 'NEG',
        heatScore: Math.round(TH26.clamp(48 + (cli.peakPm25 - 45) * 0.55, 40, 96)),
        sourceTh: `ค่าฝุ่นสูงสุด ${cli.peakPm25} มคก./ลบ.ม. (นโยบายห้ามเผาอ้อย: ${cl.sugarcaneBurningBanned ? 'บังคับแล้ว' : 'ยังไม่บังคับ'})`,
        impactTh: 'กดดันคะแนนภาคเกษตร -0.4% • กระตุ้นงบสิ่งแวดล้อม +0.12 เมื่อความโปร่งใส ≥ 48'
      });
    }
    if (TH26.finiteNum(cli.floodIndex, 0) >= 16 || TH26.finiteNum(cli.droughtIndex, 0) >= 18) {
      const isFl = TH26.finiteNum(cli.floodIndex, 0) >= TH26.finiteNum(cli.droughtIndex, 0);
      candidates.push({
        tag: isFl ? '#น้ำท่วม77จังหวัด' : '#ภัยแล้งเกษตร',
        category: 'SOCIETY',
        sentiment: 'NEG',
        heatScore: Math.round(TH26.clamp(50 + Math.max(cli.floodIndex || 0, cli.droughtIndex || 0) * 0.65, 42, 97)),
        sourceTh: `ดัชนี${isFl ? 'น้ำท่วม ' + cli.floodIndex : 'ภัยแล้ง ' + cli.droughtIndex}/100 จากสภาพอากาศ 77 จังหวัด`,
        impactTh: 'ฉุดคะแนนความพอใจภาคเกษตร -0.4% และเพิ่มความต้องการงบเยียวยา'
      });
    }
    if (TH26.finiteNum(med.fakeNewsHeat, 25) >= 54) {
      candidates.push({
        tag: '#เช็กชัวร์ก่อนแชร์',
        category: 'FACTCHECK',
        sentiment: 'NEG',
        heatScore: Math.round(TH26.clamp(46 + (med.fakeNewsHeat - 40) * 0.65, 38, 94)),
        sourceTh: `ดัชนีข่าวปลอม/IO อยู่ที่ ${med.fakeNewsHeat}/100 | ความเชื่อมั่นสื่อ ${med.mediaTrust}/100`,
        impactTh: 'กดดันความเชื่อมั่นสื่อ หากไม่ถูกศูนย์เช็กชัวร์โต้กลับ'
      });
    }
    if (world.defense && world.defense.emergencyDecreeDaysLeft > 0) {
      candidates.push({
        tag: '#พ.ร.ก.ฉุกเฉิน',
        category: 'WORLD_SEC',
        sentiment: 'NEG',
        heatScore: Math.round(TH26.clamp(70 + world.defense.emergencyDecreeDaysLeft * 0.8, 55, 96)),
        sourceTh: `บังคับใช้ พ.ร.ก.ฉุกเฉิน เหลืออีก ${world.defense.emergencyDecreeDaysLeft} วัน`,
        impactTh: 'ชะลอม็อบถนน แต่เพิ่มแรงวิจารณ์เรื่องสิทธิเสรีภาพในกลุ่มคนรุ่นใหม่'
      });
    }
    if ((med.lastSportsTick || -40) >= 0 && (world.tick - med.lastSportsTick) <= 21 && med.sportsLog.length > 0) {
      const sp = med.sportsLog[0];
      candidates.push({
        tag: '#เชียร์ไทยสู้สุดใจ',
        category: 'SPORTS',
        sentiment: sp.result === 'LOSS' ? 'NEU' : 'POS',
        heatScore: sp.result === 'WIN' ? 76 : 62,
        sourceTh: `ผล ${sp.title}: ${sp.scoreTh} (คำนวณโอกาสชนะ ${sp.winProbPct}%)`,
        impactTh: sp.impactTh
      });
    }

    // Baseline state-computed trends so Top 6 is always rich & 100% engine-backed
    candidates.push(
      {
        tag: '#เสถียรภาพรัฐบาล',
        category: 'POLITICS',
        sentiment: TH26.finiteNum(parl.govStability, 60) >= 55 ? 'NEU' : 'NEG',
        heatScore: Math.round(TH26.clamp(38 + Math.max(0, 72 - TH26.finiteNum(parl.govStability, 60)) * 0.85, 32, 85)),
        sourceTh: `รัฐบาล ${parl.govSeats || 0} เสียง • เสถียรภาพ ${parl.govStability}% • ความพอใจรวม ${world.society ? world.society.overallApproval : 54}%`,
        impactTh: 'สะท้อนแรงกระเพื่อมการปรับ ครม. และโอกาสเกิดงูเห่าในสภา'
      },
      {
        tag: '#ปากท้องSME2569',
        category: 'ECONOMY',
        sentiment: TH26.finiteNum(eco.smeHealth, 55) >= 56 ? 'POS' : 'NEG',
        heatScore: Math.round(TH26.clamp(36 + Math.max(0, 68 - TH26.finiteNum(eco.smeHealth, 55)) * 0.85 + Math.max(0, (eco.inflationPct || 1.8) - 2) * 5, 30, 84)),
        sourceTh: `สุขภาพ SME ${eco.smeHealth}/100 | เงินเฟ้อ ${eco.inflationPct}% | หนี้ครัวเรือน ${eco.householdDebtPct}%`,
        impactTh: 'เชื่อมโยงความพอใจกลุ่ม SME/แรงงาน และการเคาะดอกเบี้ย กนง.'
      },
      {
        tag: '#กระดานSET26',
        category: 'ECONOMY',
        sentiment: setChg >= 0 ? 'POS' : 'NEG',
        heatScore: Math.round(TH26.clamp(35 + Math.abs(setChg) * 10 + (eco.gdpGrowthPct || 2.5) * 2, 28, 82)),
        sourceTh: `SET ${eco.setIndex} จุด | GDP โต ${eco.gdpGrowthPct}% | ดอกเบี้ย กนง. ${eco.policyRatePct}%`,
        impactTh: 'สะท้อนกระแสเงินทุนต่างชาติและผลตอบแทนตลาดทุนไทย'
      },
      {
        tag: '#SoftPowerไทย',
        category: 'SPORTS',
        sentiment: TH26.finiteNum(cl.softPowerIndex, 58) >= 60 ? 'POS' : 'NEU',
        heatScore: Math.round(TH26.clamp(34 + TH26.finiteNum(cl.softPowerIndex, 58) * 0.38, 28, 80)),
        sourceTh: `ดัชนี Soft Power ${cl.softPowerIndex || 58}/100 | ท่องเที่ยว ${ext.tourismIndex || 100}`,
        impactTh: 'ช่วยหนุนภาคท่องเที่ยว +0.4 จุด และเพิ่มความนิยมกลุ่มคนรุ่นใหม่ +0.5%'
      },
      {
        tag: '#ภูมิอากาศ77จังหวัด',
        category: 'SOCIETY',
        sentiment: TH26.finiteNum(cli.peakPm25, 35) > 50 ? 'NEG' : 'NEU',
        heatScore: Math.round(TH26.clamp(32 + TH26.finiteNum(cli.peakPm25, 35) * 0.25 + TH26.finiteNum(cli.floodIndex, 0) * 0.3, 26, 78)),
        sourceTh: `ฝุ่นสูงสุด ${cli.peakPm25 || 35} • ดัชนีท่วม ${cli.floodIndex || 0} • แล้ง ${cli.droughtIndex || 0}`,
        impactTh: 'สะท้อนแรงกดดันงบสิ่งแวดล้อมและรายได้ภาคเกษตรใน 77 จังหวัด'
      },
      {
        tag: '#ความโปร่งใสภาครัฐ',
        category: 'FACTCHECK',
        sentiment: (world.corruption && world.corruption.transparencyIndex >= 55) ? 'POS' : 'NEU',
        heatScore: Math.round(TH26.clamp(30 + Math.max(0, 62 - (world.corruption ? world.corruption.transparencyIndex : 50)) * 0.8, 26, 76)),
        sourceTh: `ดัชนีโปร่งใส ${world.corruption ? world.corruption.transparencyIndex : 50}/100 • คดีค้าง ${(world.corruption && world.corruption.activeCases ? world.corruption.activeCases.length : 0)} คดี`,
        impactTh: 'กำหนดโอกาสตรวจสอบร่องรอยเงินทอนขององค์กรอิสระทั้ง 7 แห่ง'
      }
    );

    const seen = new Set();
    const unique = [];
    for (let i = 0; i < candidates.length; i++) {
      if (!seen.has(candidates[i].tag)) {
        seen.add(candidates[i].tag);
        unique.push(candidates[i]);
      }
    }
    unique.sort((a, b) => b.heatScore - a.heatScore);
    const top6 = unique.slice(0, 6).map((t, idx) => {
      const jitter = rng ? rng.float(0.92, 1.08) : 1.0;
      const postCountK = TH26.round1(t.heatScore * (0.75 + viral / 75) * jitter * Math.max(0.65, 1.15 - idx * 0.08));
      return {
        rank: idx + 1,
        tag: t.tag,
        category: t.category,
        sentiment: t.sentiment,
        heatScore: t.heatScore,
        postCountK,
        sourceTh: t.sourceTh,
        impactTh: t.impactTh
      };
    });

    // REAL FEEDBACK LOOP FROM #1 TRENDING TOPIC (bounded safely so no ceiling pin)
    if (applyFeedback && top6[0]) {
      const t1 = top6[0];
      if (t1.category === 'POLITICS' && t1.sentiment === 'NEG') {
        parl.govStability = TH26.round1(TH26.clamp(TH26.finiteNum(parl.govStability, 60) - 0.5, 8, 96));
        nudgeCitizenGroup(world, 'youth', -0.5);
        nudgeCitizenGroup(world, 'middle', -0.5);
        med.socialViralTemp = Math.round(TH26.clamp(viral + 1.5, 18, 88));
      } else if (t1.category === 'ECONOMY' && t1.sentiment === 'NEG') {
        nudgeCitizenGroup(world, 'sme', -0.5);
        nudgeCitizenGroup(world, 'labor', -0.4);
        eco.setIndex = TH26.round1(TH26.clamp(eco.setIndex * 0.9988, TH26.LIMITS.SET_MIN, TH26.LIMITS.SET_MAX));
      } else if (t1.sentiment === 'POS') {
        nudgeCitizenGroup(world, 'middle', 0.5);
        nudgeCitizenGroup(world, 'youth', 0.5);
        if (t1.category === 'ECONOMY') {
          eco.setIndex = TH26.round1(TH26.clamp(eco.setIndex * 1.001, TH26.LIMITS.SET_MIN, TH26.LIMITS.SET_MAX));
        } else if (ext) {
          ext.tourismIndex = TH26.round1(TH26.clamp(TH26.finiteNum(ext.tourismIndex, 100) + 0.4, 45, 165));
        }
      } else if (t1.category === 'SOCIETY' && t1.sentiment === 'NEG') {
        nudgeCitizenGroup(world, 'farmer', -0.4);
        if (world.corruption && world.corruption.transparencyIndex >= 48 && eco.development) {
          eco.development.climate = TH26.round1(TH26.clamp(eco.development.climate + 0.12, 20, 94));
        }
      }
    }

    med.trends = top6;
    return top6;
  }

  function stepSportsTournament(world, rng, force) {
    const med = ensureMediaStreams(world);
    if (!force && (world.tick - (med.lastSportsTick || -40)) < 56) return null;
    med.lastSportsTick = world.tick;

    const eco = world.economy || {};
    const dev = eco.development || { education: 50, health: 62 };
    const ext = world.external || {};
    const cl = world.clusters || { softPowerIndex: 58 };
    const motsCab = (world.parliament && Array.isArray(world.parliament.cabinet))
      ? world.parliament.cabinet.find((c) => c && c.ministryId === 'MOTS') : null;
    const motsPerf = motsCab ? TH26.finiteNum(motsCab.performance, 55) : 55;
    const softP = TH26.finiteNum(cl.softPowerIndex, 58);

    const readinessScore = TH26.round1(dev.education * 0.30 + dev.health * 0.30 + softP * 0.25 + motsPerf * 0.15);
    const winProb = TH26.clamp(0.28 + (readinessScore - 50) * 0.0085, 0.22, 0.78);
    const winProbPct = Math.round(winProb * 100);
    const spSpec = rng.pick(SPORTS_TOURNAMENTS);

    const roll = rng.next();
    let result = 'LOSS';
    let headline = spSpec.lossTitle;
    let scoreTh = spSpec.id === 'VOLLEYBALL' ? 'พ่าย 1-3 เซต' : 'พ่ายคะแนน/สกอร์หวุดหวิด';
    let impactTh = '';

    if (roll < winProb) {
      result = 'WIN';
      headline = spSpec.winTitle;
      scoreTh = spSpec.id === 'VOLLEYBALL' ? 'ชนะสุดมันส์ 3-2 เซต' : spSpec.id === 'FOOTBALL' ? `เฉือนชนะ ${rng.int(1, 3)}-${rng.int(0, 1)}` : 'คว้าชัยชนะ/เหรียญทอง';
      const spAdd = softP > 82 ? 0.5 : 1.5;
      if (world.clusters) cl.softPowerIndex = TH26.round1(TH26.clamp(softP + spAdd, 25, 92));
      ext.tourismIndex = TH26.round1(TH26.clamp(TH26.finiteNum(ext.tourismIndex, 100) + 1.1, 45, 165));
      nudgeCitizenGroup(world, 'youth', 1.0);
      nudgeCitizenGroup(world, 'middle', 0.8);
      if (world.society) world.society.unrest = TH26.round1(TH26.clamp(TH26.finiteNum(world.society.unrest, 18) - 1.0, 5, 95));
      impactTh = `Soft Power +${spAdd} (เป็น ${cl.softPowerIndex}) • ท่องเที่ยว +1.1 • เยาวชน/ชนชั้นกลาง +1%`;
    } else if (roll < winProb + 0.16) {
      result = 'DRAW';
      headline = spSpec.drawTitle;
      scoreTh = spSpec.id === 'FOOTBALL' ? `เสมอ ${rng.int(1, 2)}-${rng.int(1, 2)}` : 'ผลงานเสมอตัวตามเป้า';
      const spAdd = softP > 82 ? 0.2 : 0.4;
      if (world.clusters) cl.softPowerIndex = TH26.round1(TH26.clamp(softP + spAdd, 25, 92));
      nudgeCitizenGroup(world, 'youth', 0.3);
      impactTh = `Soft Power +${spAdd} • ความนิยมคนรุ่นใหม่ +0.3%`;
    } else {
      result = 'LOSS';
      if (world.clusters) cl.softPowerIndex = TH26.round1(TH26.clamp(softP - 1.1, 25, 92));
      nudgeCitizenGroup(world, 'youth', -0.8);
      med.socialViralTemp = Math.round(TH26.clamp(TH26.finiteNum(med.socialViralTemp, 48) + 1.5, 18, 88));
      impactTh = `Soft Power -1.1 (เหลือ ${cl.softPowerIndex}) • เยาวชน -0.8% • ไวรัลวิจารณ์ +1.5`;
    }

    const formulaTh = `โอกาสชนะ ${winProbPct}% คำนวณจาก: การศึกษา ${dev.education} + สาธารณสุข ${dev.health} + Soft Power ${softP} + ผลงาน ก.ท่องเที่ยวฯ ${motsPerf}`;
    const logItem = {
      tick: world.tick,
      dateTh: TH26.tickToDateObj(world.tick).th,
      sportId: spSpec.id,
      title: spSpec.event,
      result,
      scoreTh,
      winProbPct,
      sourceFormulaTh: formulaTh,
      impactTh
    };
    med.sportsLog.unshift(logItem);
    if (med.sportsLog.length > 10) med.sportsLog.length = 10;

    pushNewsArticle(world, {
      outletId: 'THAI_SPORT',
      category: 'SPORTS',
      isBreaking: result === 'WIN',
      headline,
      lead: `${spSpec.event} (${scoreTh}) — ผลการแข่งขันสอดคล้องกับความพร้อมด้านวิทยาศาสตร์การกีฬาและดัชนี Soft Power ของประเทศ (${readinessScore}/100)`,
      sourceMetricTh: formulaTh,
      impactTh,
      credibilityPct: 88,
      factStatus: 'VERIFIED',
      npcId: motsCab ? motsCab.ministerId : null
    });

    pushSocialPost(world, {
      pageId: 'CHEER_THAI',
      category: 'SPORTS',
      tone: result === 'WIN' ? 'POS' : result === 'DRAW' ? 'NEU' : 'NEG',
      badge: result === 'WIN' ? '🏆 ชัยชนะทีมชาติ!' : result === 'LOSS' ? '💔 สรุปผลแข่งขัน' : '🤝 สู้สุดใจ',
      headline,
      body: `สรุปผล${spSpec.event}: ${scoreTh} | ด้านคนไทยในโลกออนไลน์แห่ติดแฮชแท็ก ${spSpec.tag} ถกผลงานการเตรียมทีมชาติและงบกีฬา`,
      hashtags: [spSpec.tag, '#เชียร์ไทยสู้สุดใจ', '#SoftPowerไทย'],
      heatBoost: result === 'WIN' ? 1.55 : 1.15,
      sourceTh: formulaTh,
      impactTh,
      npcId: motsCab ? motsCab.ministerId : null
    }, rng);

    return logItem;
  }

  function stepFactCheckAndInvestigativeLoop(world, rng) {
    const med = ensureMediaStreams(world);
    const activeCases = (world.corruption && world.corruption.activeCases) || [];

    // A. Investigative journalism digs into open corruption cases -> accelerates progress & transparency!
    if (activeCases.length > 0 && rng.chance(0.45)) {
      const topCase = activeCases[0];
      topCase.progress = Math.min(98, Math.round(TH26.finiteNum(topCase.progress, 25) + 3));
      world.corruption.transparencyIndex = TH26.round1(TH26.clamp(TH26.finiteNum(world.corruption.transparencyIndex, 50) + 0.4, 15, 88));
      const srcTxt = `ความแรงสื่อสืบสวน ${med.investigativeStrength}/100 แกะรอยหลักฐาน ${topCase.evidenceStrength}/100 (${topCase.agencyId})`;
      const impTxt = `เร่งความคืบหน้าคดี ${topCase.agencyId} +3% (เป็น ${topCase.progress}%) • ดัชนีโปร่งใส +0.4`;

      pushSocialPost(world, {
        pageId: 'CHAE_KADEE',
        category: 'FACTCHECK',
        tone: 'NEG',
        badge: '🕵️ เกาะติดคดีดัง',
        headline: `ขุดต่อไม่พัก! เปิดไทม์ไลน์เงินทอน ${topCase.amountM.toLocaleString()} ล้าน พาดพิง ${topCase.ministryShort}`,
        body: `เพจจี้ ${topCase.agencyName} เร่งสรุปสำนวนคดี ${topCase.ministerName} หลังสื่อสืบสวนพบข้อมูลจัดซื้อจัดจ้าง "${topCase.projectTitle}" เพิ่มเติม ชาวเน็ตเกาะติดแน่น!`,
        hashtags: [`#ตรวจสอบ${topCase.agencyId}`, '#แฉเงินทอน', '#เช็กชัวร์'],
        heatBoost: 1.4,
        sourceTh: srcTxt,
        impactTh: impTxt,
        npcId: topCase.ministerId || null
      }, rng);

      pushNewsArticle(world, {
        outletId: 'SIAM_NEWS',
        category: 'POLITICS',
        isBreaking: false,
        headline: `สื่อสืบสวนจี้ ${topCase.agencyName} เร่งปิดสำนวนคดี "${topCase.projectTitle}" วงเงิน ${topCase.amountM} ล.`,
        lead: `แรงกดดันจากรายงานเชิงลึกทำให้ความคืบหน้าการไต่สวน ${topCase.ministerName} ขยับสู่ ${topCase.progress}% ท่ามกลางการจับตาของภาคประชาชน`,
        sourceMetricTh: srcTxt,
        impactTh: impTxt,
        factStatus: 'VERIFIED',
        npcId: topCase.ministerId || null
      });
    }

    // B. Fake News vs Verify 26 Fact-Check Clash!
    const fakeHeat = TH26.finiteNum(med.fakeNewsHeat, 25);
    if (fakeHeat >= 48 || rng.chance(0.28)) {
      const verifyProb = TH26.clamp(
        0.35 + (TH26.finiteNum(med.investigativeStrength, 65) - 50) * 0.008 +
        (TH26.finiteNum(med.mediaTrust, 62) - 50) * 0.006 - (fakeHeat - 50) * 0.005,
        0.25, 0.85
      );
      const verifyPct = Math.round(verifyProb * 100);
      const isDebunked = rng.chance(verifyProb);

      if (isDebunked) {
        med.fakeNewsHeat = TH26.round1(TH26.clamp(fakeHeat - 4.2, 5, 95));
        med.mediaTrust = TH26.round1(TH26.clamp(TH26.finiteNum(med.mediaTrust, 62) + 1.0, 22, 84));
        med.socialViralTemp = Math.round(TH26.clamp(TH26.finiteNum(med.socialViralTemp, 48) - 2, 18, 88));
        const srcTxt = `โอกาสสกัดสำเร็จ ${verifyPct}% (สื่อสืบสวน ${med.investigativeStrength} + เชื่อมั่นสื่อ ${med.mediaTrust} vs ข่าวปลอม ${fakeHeat})`;
        const impTxt = `สกัดข่าวปลอม -4.2 จุด • ความเชื่อมั่นสื่อ +1.0% • ลดอุณหภูมิไวรัล -2`;

        pushNewsArticle(world, {
          outletId: 'VERIFY_26',
          category: 'FACTCHECK',
          isBreaking: false,
          headline: `เช็กชัวร์แล้ว! ข่าวลืออ้างวิกฤตการคลัง-ปรับ ครม. ว่อนโซเชียล "ไม่เป็นความจริง"`,
          lead: `ศูนย์เช็กชัวร์ไทยเทียบข้อมูลราชกิจจานุเบกษาและตัวเลขคลังจริง (หนี้สาธารณะ ${world.economy ? world.economy.publicDebtPct : 64}%) ยืนยันเป็นข่าวตัดต่อปลุกปั่น`,
          sourceMetricTh: srcTxt,
          impactTh: impTxt,
          credibilityPct: 91,
          factStatus: 'VERIFIED'
        });

        pushSocialPost(world, {
          pageId: 'TREND_PULSE',
          category: 'FACTCHECK',
          tone: 'NEU',
          badge: '✓ ชัวร์ก่อนแชร์',
          headline: `เบรกเอี๊ยด! แฉโพสต์ปั่นข่าวลือเศรษฐกิจที่แชร์ว่อนเน็ต ที่แท้ข้อมูลปลอม`,
          body: `เตือนชาวโซเชียลอย่าหลงเชื่อบัญชีอวตาร! ตัวเลขจริงและมติราชการไม่ตรงกับที่แชร์กันในไลน์กลุ่ม ช่วยกันรีพอร์ตลดทัวร์ลงผิดเป้าหมาย`,
          hashtags: ['#เช็กชัวร์ก่อนแชร์', '#ต้านข่าวปลอม'],
          heatBoost: 1.15,
          sourceTh: srcTxt,
          impactTh: impTxt
        }, rng);
      } else {
        med.mediaTrust = TH26.round1(TH26.clamp(TH26.finiteNum(med.mediaTrust, 62) - 1.4, 22, 84));
        med.fakeNewsHeat = TH26.round1(TH26.clamp(fakeHeat + 2.2, 5, 95));
        nudgeCitizenGroup(world, 'elderly', -0.5);
        nudgeCitizenGroup(world, 'middle', -0.4);
        const srcTxt = `กระแส IO รุนแรง ${fakeHeat}/100 เจาะเกราะตรวจสอบ (ความแม่นยำ ${verifyPct}%)`;
        const impTxt = `ความเชื่อมั่นสื่อ -1.4% • ข่าวปลอม +2.2 • ความพอใจผู้สูงอายุ/ชนชั้นกลาง -0.5%`;

        pushNewsArticle(world, {
          outletId: 'VERIFY_26',
          category: 'FACTCHECK',
          isBreaking: fakeHeat >= 70,
          headline: `เตือนภัย! คลิป-ข่าวบิดเบือน IO แพร่สะพัดเร็วกว่าการชี้แจง กดความเชื่อมั่นสื่อลงเหลือ ${med.mediaTrust}%`,
          lead: `ศูนย์เช็กชัวร์ไทยพบเครือข่ายปั่นแฮชแท็กพุ่งเป้ารัฐบาลและตลาดทุน สร้างความสับสนในโลกออนไลน์อย่างหนัก`,
          sourceMetricTh: srcTxt,
          impactTh: impTxt,
          credibilityPct: 76,
          factStatus: 'FAKE_IO'
        });

        pushSocialPost(world, {
          pageId: 'TREND_PULSE',
          category: 'FACTCHECK',
          tone: 'NEG',
          badge: '⚠️ ข่าวลือ/IO ว่อนเน็ต',
          verified: false,
          headline: `ว่อนเน็ต! ชาวเน็ตเสียงแตกหนักปมข่าวลือปลุกปั่น ยังไร้คำชี้แจงทางการ`,
          body: `ข่าวปลอมแพร่กระจายเร็วมากจนแยกจริง-เท็จยาก ความเชื่อมั่นต่อสื่อกระแสหลักถูกกดดันต่อเนื่อง`,
          hashtags: ['#ข่าวลือว่อนเน็ต', '#เช็กชัวร์ก่อนแชร์'],
          heatBoost: 1.35,
          sourceTh: srcTxt,
          impactTh: impTxt
        }, rng);
      }
    }
  }

  function stepRotatingBeats(world, rng) {
    const eco = world.economy || {};
    const cl = world.clusters || {};
    const cli = world.climate || {};
    const ext = world.external || {};
    const parl = world.parliament || {};
    const corps = Array.isArray(eco.corporations) ? eco.corporations : [];
    const corpsSorted = corps.slice().sort((a, b) => (b.changePct || 0) - (a.changePct || 0));
    const topGain = corpsSorted[0];
    const topDrop = corpsSorted[corpsSorted.length - 1];
    const setChg = TH26.finiteNum(eco.setChangePct, 0);
    const weekSlot = Math.floor(world.tick / 7) % 4;

    if (weekSlot === 0 || Math.abs(setChg) >= 0.8) {
      // Economy & Stock Market beat
      const isUp = setChg >= 0;
      const ft = TH26.finiteNum(cl.ftRateBaht, 4.18);
      const leaderCorp = isUp ? topGain : topDrop;
      const tickerNote = leaderCorp ? ` นำโดยหุ้น ${leaderCorp.ticker} (${leaderCorp.changePct >= 0 ? '+' : ''}${leaderCorp.changePct}%)` : '';
      const hl = isUp
        ? `หุ้นไทยดีดตัวปิด ${eco.setIndex} (+${setChg}%) นักลงทุนขานรับตัวเลขเศรษฐกิจ${tickerNote}`
        : `กระดานหุ้น SET ทรุดปิด ${eco.setIndex} (${setChg}%) กดดันจากดอกเบี้ย ${eco.policyRatePct}% และทุนต่างชาติ`;
      const srcTxt = `ดัชนี SET ${eco.setIndex} • GDP โต ${eco.gdpGrowthPct}% • ดอกเบี้ย ${eco.policyRatePct}% • ค่าไฟ Ft ${ft.toFixed(2)} บ.`;
      const impTxt = `สะท้อนความเชื่อมั่นกลุ่มทุนใหญ่ (${getGroupApproval(world, 'tycoon')}%) & SME (${eco.smeHealth}/100)`;

      pushNewsArticle(world, {
        outletId: 'PRACHA_ECON',
        category: 'ECONOMY',
        isBreaking: Math.abs(setChg) >= 1.4,
        headline: hl,
        lead: `ตลาดทุนไทยเคลื่อนไหวสอดคล้องกับมูลค่า 22 บจ. ใหญ่${tickerNote} ขณะที่ผู้ประกอบการ SME จับตาค่าไฟ Ft (${ft.toFixed(2)} บ./หน่วย) และอัตราเงินเฟ้อ ${eco.inflationPct}%`,
        sourceMetricTh: srcTxt,
        impactTh: impTxt,
        factStatus: 'VERIFIED',
        npcId: leaderCorp ? leaderCorp.ceoId : null
      });

      pushSocialPost(world, {
        pageId: isUp ? 'SIAN_HOON' : 'SALARY_SME',
        category: 'ECONOMY',
        tone: isUp ? 'POS' : 'NEG',
        headline: isUp ? `สแกนกระดาน SET ${eco.setIndex} จุด หุ้นใหญ่พยุงพอร์ตรายย่อย!` : `รายย่อย-SME กุมขมับ! ค่าไฟ Ft ${ft.toFixed(2)} บ. + หุ้นไทยปิด ${eco.setIndex}`,
        body: isUp
          ? `ตัวเด่นรอบสัปดาห์ยกให้ ${leaderCorp ? leaderCorp.ticker : 'SET50'} ที่ยังวิ่งตามปัจจัยพื้นฐานและสัญญาณ GDP โต ${eco.gdpGrowthPct}%`
          : `เสียงบ่นจากพ่อค้าแม่ค้าและมนุษย์เงินเดือนหนาหู ค่าครองชีพ (เงินเฟ้อ ${eco.inflationPct}%) กับหนี้ครัวเรือน ${eco.householdDebtPct}% ยังกดทับกำลังซื้อ`,
        hashtags: [isUp ? '#หุ้นไทยพุ่ง' : '#ปากท้องSME2569', '#กระดานSET26'],
        heatBoost: Math.abs(setChg) >= 1 ? 1.35 : 1.0,
        sourceTh: srcTxt,
        impactTh: impTxt,
        npcId: leaderCorp ? leaderCorp.ceoId : null
      }, rng);
    }

    if (weekSlot === 1 || TH26.finiteNum(cli.peakPm25, 35) >= 65 || TH26.finiteNum(cli.floodIndex, 0) >= 22) {
      // Regional Society / Climate beat
      const provs = Array.isArray(world.provinces) ? world.provinces : [];
      const worstPm = provs.slice().sort((a, b) => (b.pm25 || 0) - (a.pm25 || 0))[0];
      const worstFlood = provs.slice().sort((a, b) => (b.floodSeverity || 0) - (a.floodSeverity || 0))[0];
      const useFlood = worstFlood && (worstFlood.floodSeverity || 0) >= 20;
      const targetPr = useFlood ? worstFlood : worstPm;
      if (targetPr) {
        const headline = useFlood
          ? `แจ้งเตือน 77 จังหวัด! มวลน้ำจ่อท่วม จ.${targetPr.name} (ระดับ ${Math.round(targetPr.floodSeverity)}/100) ชาวบ้านจี้เร่งระบายน้ำ`
          : `ฝุ่น PM2.5 จ.${targetPr.name} พุ่งแตะ ${Math.round(targetPr.pm25)} มคก./ลบ.ม.! คนเมืองจี้บังคับใช้กฎหมายอากาศสะอาด`;
        const srcTxt = `ข้อมูล 77 จังหวัด: จ.${targetPr.name} PM2.5=${Math.round(targetPr.pm25)} | น้ำท่วม=${Math.round(targetPr.floodSeverity)} | พอใจพื้นที่ ${targetPr.approval}%`;
        const impTxt = `กดความพอใจ จ.${targetPr.name} (และผู้แทน/ผู้ว่าฯ ${targetPr.governorName || ''}) ตามระดับภัยพิบัติจริง`;

        pushNewsArticle(world, {
          outletId: 'REGION_77',
          category: 'SOCIETY',
          isBreaking: useFlood || targetPr.pm25 >= 85,
          headline,
          lead: `ผู้ว่าราชการจังหวัด ${targetPr.governorName || '-'} และท้องถิ่นเร่งรับมือผลกระทบต่อภาคเกษตรและท่องเที่ยวในพื้นที่ท่ามกลางแรงกดดันจากโซเชียล`,
          sourceMetricTh: srcTxt,
          impactTh: impTxt,
          factStatus: 'VERIFIED',
          npcId: targetPr.governorId || null,
          provId: targetPr.id
        });

        pushSocialPost(world, {
          pageId: 'WEATHER_77',
          category: 'SOCIETY',
          tone: (useFlood || targetPr.pm25 >= 65) ? 'NEG' : 'NEU',
          headline: `เช็กเรดาร์-ค่าฝุ่นวันนี้: จ.${targetPr.name} ${useFlood ? 'เฝ้าระวังน้ำท่วมหนัก' : `ค่าฝุ่น ${Math.round(targetPr.pm25)} มคก./ลบ.ม.`}`,
          body: `ลูกเพจในพื้นที่ส่งเสียงตรงกัน ขอให้เร่งแผนป้องกันน้ำท่วม-จัดการเผาเกษตรจริงจัง ไม่ปล่อยให้กระทบปอดและรายได้ท้องถิ่นซ้ำซาก`,
          hashtags: [useFlood ? '#น้ำท่วม77จังหวัด' : '#ฝุ่นPM25', '#อากาศ77จังหวัด'],
          sourceTh: srcTxt,
          impactTh: impTxt,
          npcId: targetPr.governorId || null,
          provId: targetPr.id
        }, rng);
      }
    }

    if (weekSlot === 2) {
      // Politics & Parliament beat
      const pm = world.npcById[parl.pmNpcId];
      const leadOpp = world.parties.filter((p) => p.active && !p.inGovernment).sort((a, b) => b.totalSeats - a.totalSeats)[0];
      const stab = TH26.finiteNum(parl.govStability, 60);
      const isFragile = parl.govSeats < 270 || stab < 52;
      const srcTxt = `สมดุลสภา ${parl.govSeats} vs ${parl.oppSeats} เสียง • เสถียรภาพ ${stab}% • นิยมรวม ${world.society ? world.society.overallApproval : 54}%`;
      const impTxt = isFragile ? 'เพิ่มความเสี่ยงเกมต่อรองมุ้งพรรคร่วม และญัตติซักฟอก ม.151' : 'หนุนการผ่านร่างกฎหมายหลักและเมกะโปรเจกต์ของรัฐบาล';

      pushNewsArticle(world, {
        outletId: 'SIAM_NEWS',
        category: 'POLITICS',
        isBreaking: false,
        headline: isFragile
          ? `ฝ่ายค้าน${leadOpp ? leadOpp.name : ''}เปิดฉากซัดรัฐบาลเสียงปริ่มน้ำ! จี้ ${pm ? pm.name : 'นายกฯ'} เร่งแก้ปัญหาปากท้อง`
          : `ทำเนียบมั่นใจเสถียรภาพ ${parl.govSeats} เสียงยังปึ้ก! เดินหน้าผลักดันวาระสภา & คุมเกมพรรคร่วม`,
        lead: `ดัชนีเสถียรภาพรัฐบาลล่าสุดอยู่ที่ ${stab}% ขณะที่สัดส่วนคะแนนนิยมประชาชนเฉลี่ยอยู่ที่ ${world.society ? world.society.overallApproval : 54}%`,
        sourceMetricTh: srcTxt,
        impactTh: impTxt,
        factStatus: 'VERIFIED',
        npcId: pm ? pm.id : null
      });

      pushSocialPost(world, {
        pageId: 'JUBTA',
        category: 'POLITICS',
        tone: isFragile ? 'NEG' : 'NEU',
        headline: isFragile ? `จับตาเก้าอี้ทำเนียบ! เสียงปริ่มน้ำ ${parl.govSeats} เสียง สะเทือนโควตาพรรคร่วม?` : `อัปเดตเกมสภาสัปดาห์นี้: รัฐบาล ${parl.govSeats} เสียง vs ฝ่ายค้าน ${parl.oppSeats} เสียง`,
        body: `ชาวเน็ตจับตาความเคลื่อนไหวของแกนนำพรรคและบ้านใหญ่หลังตัวเลขความพอใจเฉลี่ยของ 8 กลุ่มประชาชนอยู่ที่ ${world.society ? world.society.overallApproval : 54}%`,
        hashtags: ['#เสถียรภาพรัฐบาล', '#เกาะติดสภา'],
        sourceTh: srcTxt,
        impactTh: impTxt,
        npcId: pm ? pm.id : null
      }, rng);
    }

    if (weekSlot === 3) {
      // World & Security beat
      const blocs = Array.isArray(ext.blocs) ? ext.blocs.slice().sort((a, b) => (a.relation || 60) - (b.relation || 60)) : [];
      const tenseBloc = blocs[0];
      const sc = world.spaceCyber || { cyberShield: 58, satellitesActive: 1 };
      const df = world.defense || { readiness: 62 };
      const srcTxt = `น้ำมันดิบ $${ext.oilPriceUsd}/bbl • จีดีพีโลก ${ext.globalGrowthPct}% • พร้อมรบ ${df.readiness}% • เกราะไซเบอร์ ${sc.cyberShield}%`;
      const impTxt = `กระทบต้นทุนพลังงาน-ค่าไฟ Ft, FDI (${ext.fdiIndex}) และความมั่นคงชายแดน`;

      pushNewsArticle(world, {
        outletId: 'SEC_WORLD',
        category: 'WORLD_SEC',
        isBreaking: TH26.finiteNum(ext.oilPriceUsd, 78) >= 98,
        headline: `จับตาภูมิรัฐศาสตร์: น้ำมันโลก $${ext.oilPriceUsd}/bbl • ${tenseBloc ? `สัมพันธ์${tenseBloc.name} ${tenseBloc.relation}/100` : 'สมดุลมหาอำนาจ'} • เกราะไซเบอร์ ${sc.cyberShield}%`,
        lead: `กระทรวงการต่างประเทศ กห. และ สมช. ประเมินแรงกระเพื่อมการค้าโลก (GDP โลก ${ext.globalGrowthPct}%) ต่อการส่งออกและนักลงทุนต่างชาติในไทย`,
        sourceMetricTh: srcTxt,
        impactTh: impTxt,
        factStatus: 'VERIFIED'
      });
    }
  }

  function coverLatestChronicleEvents(world, rng) {
    const med = ensureMediaStreams(world);
    const list = Array.isArray(world.chronicle) ? world.chronicle : [];
    if (!list.length) return;
    const stopId = med.lastMediaChronicleId || '';
    const fresh = [];
    for (let i = 0; i < list.length && fresh.length < 2; i++) {
      if (list[i].id === stopId) break;
      if (list[i].tier === 'headline' || list[i].tier === 'major') fresh.push(list[i]);
    }
    med.lastMediaChronicleId = list[0].id;

    for (let i = fresh.length - 1; i >= 0; i--) {
      const ch = fresh[i];
      const cat = ch.category;
      let newsCat = 'POLITICS';
      let outletId = 'SIAM_NEWS';
      let pageId = 'JUBTA';
      let tag = '#ข่าวเด่นไทย';
      if (cat === 'ECONOMY') { newsCat = 'ECONOMY'; outletId = 'PRACHA_ECON'; pageId = 'SALARY_SME'; tag = '#เศรษฐกิจไทย'; }
      else if (cat === 'CLIMATE') { newsCat = 'SOCIETY'; outletId = 'REGION_77'; pageId = 'WEATHER_77'; tag = '#ภัยพิบัติ77จังหวัด'; }
      else if (cat === 'SOCIETY' || cat === 'PROTEST') { newsCat = 'SOCIETY'; outletId = 'REGION_77'; pageId = 'TREND_PULSE'; tag = '#กระแสสังคม'; }
      else if (cat === 'SECURITY' || cat === 'EXTERNAL') { newsCat = 'WORLD_SEC'; outletId = 'SEC_WORLD'; pageId = 'CHAE_KADEE'; tag = '#ความมั่นคงโลก'; }
      else if (cat === 'SCANDAL') { newsCat = 'POLITICS'; outletId = 'SIAM_NEWS'; pageId = 'CHAE_KADEE'; tag = '#แฉคดีดัง'; }
      else if (cat === 'ELECTION') { newsCat = 'POLITICS'; outletId = 'SIAM_NEWS'; pageId = 'JUBTA'; tag = '#เลือกตั้งไทย'; }

      pushNewsArticle(world, {
        outletId,
        category: newsCat,
        isBreaking: ch.tier === 'headline',
        headline: ch.title,
        lead: ch.detail,
        sourceMetricTh: ch.causeTh ? `เหตุปัจจัยจริงในเกม: ${ch.causeTh}` : `เหตุการณ์ระดับ ${ch.tier} จากกลไกจำลองในเกม`,
        impactTh: 'เชื่อมโยงค่าตัวเลขในกระดานการเมือง/เศรษฐกิจ/77 จังหวัดแบบเรียลไทม์',
        factStatus: 'VERIFIED',
        npcId: ch.actorId || null
      });

      if (ch.tier === 'headline') {
        pushSocialPost(world, {
          pageId,
          category: newsCat === 'WORLD_SEC' ? 'POLITICS' : newsCat,
          tone: cat === 'SCANDAL' || cat === 'PROTEST' || cat === 'CLIMATE' ? 'NEG' : 'NEU',
          badge: '🔥 ด่วนพาดหัวใหญ่',
          headline: ch.title,
          body: `${ch.detail} — โซเชียลแห่แชร์ว่อนและเกาะติดความเคลื่อนไหวจากทุกฝ่าย`,
          hashtags: [tag, '#เกาะติดสถานการณ์'],
          heatBoost: 1.55,
          sourceTh: ch.causeTh ? `ต้นตอเหตุการณ์: ${ch.causeTh}` : 'เหตุการณ์พาดหัวระดับชาติ',
          impactTh: 'ดึงความสนใจโซเชียล & กด/หนุนความนิยมกลุ่มประชาชนที่เกี่ยวข้อง',
          npcId: ch.actorId || null
        }, rng);
      }
    }
  }

  function makeMediaRng(world, rng) {
    const base = (rng && typeof rng.state === 'number') ? (rng.state >>> 0) : ((world.rngState >>> 0) || (world.seed >>> 0) || 20260101);
    const mixed = (base ^ Math.imul((world.tick | 0) + 17, 2654435761)) >>> 0;
    return new TH26.SeededRNG(mixed || 20260101);
  }

  function initMediaFeed(world, rng) {
    const med = ensureMediaStreams(world);
    const medRng = makeMediaRng(world, rng);
    med.socialFeed = [];
    med.newsroom = [];
    med.sportsLog = [];
    med.lastSportsTick = -35;
    med.mediaSeq = 1;
    med.lastMediaChronicleId = (world.chronicle && world.chronicle[0]) ? world.chronicle[0].id : '';

    computeLiveTrends(world, medRng, false);

    const parl = world.parliament || {};
    const eco = world.economy || {};
    const ext = world.external || {};
    const pm = world.npcById[parl.pmNpcId];
    const rank1 = world.parties.filter((p) => p.active).sort((a, b) => b.totalSeats - a.totalSeats)[0];
    const topCorp = (eco.corporations || []).slice().sort((a, b) => b.marketCapB - a.marketCapB)[0];
    const worstPmProv = (world.provinces || []).slice().sort((a, b) => (b.pm25 || 0) - (a.pm25 || 0))[0];
    const tenseBloc = (ext.blocs || []).slice().sort((a, b) => (a.relation || 60) - (b.relation || 60))[0];

    // Seed all 6 News Categories + 5 diverse Social Posts on Day 0 from REAL generated initial state!
    pushNewsArticle(world, {
      outletId: 'SIAM_NEWS', category: 'POLITICS', isBreaking: true,
      headline: `เปิดฉากปี 2569! ${pm ? pm.name : 'นายกฯ'} นำ${rank1 ? rank1.name : 'รัฐบาล'}คุมเสียง ${parl.govSeats} ที่นั่ง สู้ศึกฝ่ายค้าน ${parl.oppSeats} เสียง`,
      lead: `คณะรัฐมนตรี 20 กระทรวงเข้าปฏิบัติหน้าที่ท่ามกลางดัชนีเสถียรภาพ ${parl.govStability}% และความคาดหวังจากประชาชน 8 กลุ่ม (เฉลี่ย ${world.society.overallApproval}%)`,
      sourceMetricTh: `รัฐบาล ${parl.govSeats} เสียง | เสถียรภาพ ${parl.govStability}% | Seed #${world.seed}`,
      impactTh: 'กำหนดสมดุลการโหวต พ.ร.บ. และศึกซักฟอก ม.151 ตลอดปีงบประมาณ',
      factStatus: 'VERIFIED', npcId: pm ? pm.id : null
    });
    pushNewsArticle(world, {
      outletId: 'PRACHA_ECON', category: 'ECONOMY', isBreaking: false,
      headline: `เปิดศักราชตลาดทุน! ดัชนี SET เปิดที่ ${eco.setIndex} จุด นำทัพโดย ${topCorp ? topCorp.ticker : 'บจ.ใหญ่'} ลุ้น GDP โต ${eco.gdpGrowthPct}%`,
      lead: `นักวิเคราะห์จับตาอัตราดอกเบี้ย กนง. ${eco.policyRatePct}% ท่ามกลางภาระหนี้ครัวเรือน ${eco.householdDebtPct}% และความท้าทายของกลุ่ม SME (${eco.smeHealth}/100)`,
      sourceMetricTh: `SET ${eco.setIndex} จุด | GDP ${eco.gdpGrowthPct}% | หนี้สาธารณะ ${eco.publicDebtPct}%`,
      impactTh: 'เชื่อมโยงความมั่งคั่งตลาดทุนกับความพอใจกลุ่มทุนใหญ่และมนุษย์เงินเดือน',
      factStatus: 'VERIFIED', npcId: topCorp ? topCorp.ceoId : null
    });
    pushNewsArticle(world, {
      outletId: 'THAI_SPORT', category: 'SPORTS', isBreaking: false,
      headline: `เช็กความพร้อมทัพกีฬาไทยปี 2569! จับตา Soft Power (${world.clusters ? world.clusters.softPowerIndex : 58}/100) หนุนช้างศึก-ลูกยาง-มวยไทย`,
      lead: `สมรรถนะด้านการศึกษา (${eco.development ? eco.development.education : 50}) สาธารณสุข (${eco.development ? eco.development.health : 62}) และ Soft Power จะเป็นตัวชี้วัดโอกาสคว้าชัยในทัวร์นาเมนต์ระดับนานาชาติ`,
      sourceMetricTh: `สูตรโอกาสชนะคำนวณจาก: การศึกษา ${eco.development ? eco.development.education : 50} + สุขภาพ ${eco.development ? eco.development.health : 62} + Soft Power ${world.clusters ? world.clusters.softPowerIndex : 58}`,
      impactTh: 'ผลการแข่งขันจริงทุก 8 สัปดาห์จะปรับ Soft Power, ท่องเที่ยว และคะแนนคนรุ่นใหม่',
      factStatus: 'VERIFIED'
    });
    pushNewsArticle(world, {
      outletId: 'REGION_77', category: 'SOCIETY', isBreaking: false,
      headline: `สำรวจ 77 จังหวัดรับปีใหม่! เฝ้าระวังฝุ่น PM2.5 จ.${worstPmProv ? worstPmProv.name : 'กทม.'} แตะ ${worstPmProv ? worstPmProv.pm25 : 55} มคก./ลบ.ม.`,
      lead: `ภูมิภาคไทมส์รายงานดัชนีคุณภาพอากาศและความพึงพอใจรายจังหวัด พร้อมจับตางบพัฒนาพื้นที่และพลังบ้านใหญ่ทั้ง 77 จังหวัด`,
      sourceMetricTh: `ค่าฝุ่นสูงสุด 77 จว.: จ.${worstPmProv ? worstPmProv.name : 'กทม.'} = ${worstPmProv ? worstPmProv.pm25 : 55}`,
      impactTh: 'ฝุ่น PM2.5 สูงกระทบคะแนนพื้นที่ ภาคเกษตร และดัชนีท่องเที่ยวโดยตรง',
      factStatus: 'VERIFIED', npcId: worstPmProv ? worstPmProv.governorId : null, provId: worstPmProv ? worstPmProv.id : null
    });
    pushNewsArticle(world, {
      outletId: 'SEC_WORLD', category: 'WORLD_SEC', isBreaking: false,
      headline: `มอนิเตอร์ 6 ขั้วมหาอำนาจปี 2569: น้ำมันดิบโลกเปิด $${ext.oilPriceUsd}/bbl • จับตา${tenseBloc ? tenseBloc.name : 'ภูมิรัฐศาสตร์'}`,
      lead: `ความสัมพันธ์การทูต ดัชนีส่งออก (${ext.exportDemandIndex}) และเกราะป้องกันไซเบอร์ (${world.spaceCyber ? world.spaceCyber.cyberShield : 58}/100) เชื่อมโยงตรงต่อต้นทุนพลังงานและ FDI ของไทย`,
      sourceMetricTh: `น้ำมันโลก $${ext.oilPriceUsd}/bbl | GDP โลก ${ext.globalGrowthPct}% | ดัชนี FDI ${ext.fdiIndex}`,
      impactTh: 'ราคาน้ำมันโลกที่เปลี่ยนแปลงจะกระทบเงินเฟ้อ ค่าไฟ Ft และห่วงโซ่ส่งออก',
      factStatus: 'VERIFIED'
    });
    pushNewsArticle(world, {
      outletId: 'VERIFY_26', category: 'FACTCHECK', isBreaking: false,
      headline: `ศูนย์เช็กชัวร์เปิดระบบตรวจสอบปี 2569: วัดระดับความเชื่อมั่นสื่อไทยเริ่มต้น ${med.mediaTrust}% (ข่าวปลอม ${med.fakeNewsHeat}/100)`,
      lead: `เมื่อเกิดกระแส IO หรือข่าวบิดเบือน ศูนย์เช็กชัวร์จะเทียบข้อมูลจริงจากฐานข้อมูลรัฐสภา คลัง และ องค์กรอิสระทั้ง 7 แห่ง`,
      sourceMetricTh: `สื่อสืบสวน ${med.investigativeStrength}/100 | ความเชื่อมั่นสื่อ ${med.mediaTrust}% | IO ${med.fakeNewsHeat}/100`,
      impactTh: 'การตรวจสอบสำเร็จจะลดข่าวปลอมและฟื้นความเชื่อมั่นสื่อในโลกเกมจริง',
      factStatus: 'VERIFIED'
    });

    // Seed 5 authentic initial social posts
    pushSocialPost(world, {
      pageId: 'JUBTA', category: 'POLITICS', tone: 'NEU',
      headline: `ส่องขุมกำลังรัฐบาลใหม่ 2569: ${rank1 ? rank1.name : 'แกนนำ'} คุม ${parl.govSeats} เสียง เก้าอี้รัฐมนตรีลงตัวหรือยัง?`,
      body: `เปิดเทอมการเมืองวันแรก ชาวโซเชียลจับตา ${pm ? pm.name : 'นายกฯ'} จะประคองเสถียรภาพ (${parl.govStability}%) และดีลมุ้งการเมืองในพรรคร่วมไปได้ตลอดรอดฝั่งหรือไม่`,
      hashtags: ['#เสถียรภาพรัฐบาล', '#เกาะติดสภา'],
      sourceTh: `เสียงรัฐบาล ${parl.govSeats} vs ฝ่ายค้าน ${parl.oppSeats} | เสถียรภาพ ${parl.govStability}%`,
      impactTh: 'สะท้อนแรงกดดันต่อมุ้งการเมืองและตลาดดูด สส.',
      npcId: pm ? pm.id : null
    }, medRng);
    pushSocialPost(world, {
      pageId: 'SIAN_HOON', category: 'ECONOMY', tone: 'POS',
      headline: `เปิดกระดาน SET ปีม้า 2569 ที่ ${eco.setIndex} จุด! ตัวท็อป ${topCorp ? topCorp.ticker : 'SET50'} มาร์เก็ตแคป ${topCorp ? Math.round(topCorp.marketCapB) : 500} พันล้าน`,
      body: `นักลงทุนรายย่อยรอดูทิศทางดอกเบี้ย กนง. ${eco.policyRatePct}% และแผนขับเคลื่อนเศรษฐกิจ SME (${eco.smeHealth}/100) ช่วงไตรมาสแรก`,
      hashtags: ['#กระดานSET26', '#ปากท้องSME2569'],
      sourceTh: `SET ${eco.setIndex} | หุ้นนำ ${topCorp ? topCorp.ticker : '-'} ราคา ${topCorp ? topCorp.price.toFixed(2) : '-'} บ.`,
      impactTh: 'ความเคลื่อนไหวตลาดหุ้นส่งผลต่อความพอใจกลุ่มทุนใหญ่และชนชั้นกลาง',
      npcId: topCorp ? topCorp.ceoId : null
    }, medRng);
    pushSocialPost(world, {
      pageId: 'WEATHER_77', category: 'SOCIETY', tone: worstPmProv && worstPmProv.pm25 >= 58 ? 'NEG' : 'NEU',
      headline: `เช้าวันแรกปี 2569! เช็กค่าฝุ่น PM2.5 จ.${worstPmProv ? worstPmProv.name : 'กทม.'} อยู่ที่ ${worstPmProv ? worstPmProv.pm25 : 55} มคก./ลบ.ม.`,
      body: `เพจติดตามสภาพอากาศ 77 จังหวัดรายงานค่าฝุ่นและสุขภาพเศรษฐกิจระดับจังหวัดแบบเรียลไทม์ พร้อมจุดปักหมุดภัยแล้ง-น้ำท่วมตลอดทั้งปี`,
      hashtags: ['#ฝุ่นPM25', '#อากาศ77จังหวัด'],
      sourceTh: `วัดจริงจากฐานข้อมูล จ.${worstPmProv ? worstPmProv.name : 'กทม.'}: PM2.5=${worstPmProv ? worstPmProv.pm25 : 55}`,
      impactTh: 'ดัชนีภัยพิบัติรายจังหวัดส่งผลต่อ GPP ท้องถิ่นและคะแนนนิยมในพื้นที่',
      npcId: worstPmProv ? worstPmProv.governorId : null, provId: worstPmProv ? worstPmProv.id : null
    }, medRng);
    pushSocialPost(world, {
      pageId: 'CHEER_THAI', category: 'SPORTS', tone: 'POS',
      headline: `เปิดปฏิทินเชียร์ไทย 2569! ช้างศึก-ลูกยางสาว-ขนไก่-อีสปอร์ต เตรียมลุยศึกใหญ่ทั้งปี`,
      body: `แฟนกีฬารอเกาะติด! ผลงานทีมชาติในปีนี้แปรผันตรงกับงบพัฒนาการศึกษา สุขภาพ และดัชนี Soft Power (${world.clusters ? world.clusters.softPowerIndex : 58}/100) ของไทยจริงในเกม`,
      hashtags: ['#เชียร์ไทยสู้สุดใจ', '#SoftPowerไทย'],
      sourceTh: `ความพร้อมชาติ: Soft Power ${world.clusters ? world.clusters.softPowerIndex : 58} | การศึกษา ${eco.development ? eco.development.education : 50}`,
      impactTh: 'ผลแข่งจริงสร้างแรงกระเพื่อมต่อท่องเที่ยวและความนิยมคนรุ่นใหม่',
      npcId: null
    }, medRng);
    const firstWd = world.corruption && Array.isArray(world.corruption.watchdogs) ? world.corruption.watchdogs[0] : null;
    pushSocialPost(world, {
      pageId: 'CHAE_KADEE', category: 'FACTCHECK', tone: 'NEU',
      headline: `ตั้งการ์ดต้านโกงปี 2569! เปิดดัชนีความโปร่งใส ${world.corruption ? world.corruption.transparencyIndex : 50}/100 พร้อมจับตาองค์กรอิสระ 7 แห่ง`,
      body: `เพจพร้อมเกาะติดจัดซื้อจัดจ้าง 20 กระทรวงและท้องถิ่น 77 จังหวัด หากมีร่องรอยเงินทอนหรือข่าวลือ IO สามารถตรวจสอบหลักฐานเทียบระบบได้ทันที`,
      hashtags: ['#ความโปร่งใสภาครัฐ', '#เช็กชัวร์ก่อนแชร์'],
      sourceTh: `ความโปร่งใส ${world.corruption ? world.corruption.transparencyIndex : 50}/100 | สื่อสืบสวน ${med.investigativeStrength}/100`,
      impactTh: 'ช่วยตรวจสอบหลักฐานและเร่งความคืบหน้าคดีทุจริตเมื่อมีเหตุการณ์เกิดขึ้น',
      npcId: firstWd ? firstWd.chiefId : null
    }, medRng);
  }

  function stepWeekly(world, rng) {
    ensureMediaStreams(world);
    const medRng = makeMediaRng(world, rng);
    computeLiveTrends(world, medRng, true);
    stepSportsTournament(world, medRng, false);
    stepFactCheckAndInvestigativeLoop(world, medRng);
    coverLatestChronicleEvents(world, medRng);
    stepRotatingBeats(world, medRng);
  }

  const MediaEngine = {
    SOCIAL_PAGES,
    NEWS_OUTLETS,
    NEWS_CATEGORIES,
    ensureMediaStreams,
    initMediaFeed,
    stepWeekly,
    stepSportsTournament,
    computeLiveTrends
  };

  TH26.CITIZEN_GROUPS_TEMPLATE = CITIZEN_GROUPS_TEMPLATE;
  TH26.INDEPENDENT_AGENCIES = INDEPENDENT_AGENCIES;
  TH26.MediaEngine = MediaEngine;
  TH26.checkProjectKickback = checkProjectKickback;
  TH26.pushAuditTrailCapped = pushAuditTrailCapped;
  TH26.stepCorruptionAndMediaWeekly = stepCorruptionAndMediaWeekly;
})(typeof window !== 'undefined' ? window : globalThis);
