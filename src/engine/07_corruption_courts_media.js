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

    // 1. SONNET FEATURE: Fake News vs Investigative Media Trust Loop
    const med = world.society.media;
    med.fakeNewsHeat = TH26.round1(TH26.clamp(
      (med.fakeNewsHeat || 25) * 0.90 + (world.election.active ? 7 : 1.5) + world.corruption.activeCases.length * 1.8 + rng.float(-3, 4),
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

    // 2. Investigative Media & All 5 Independent Agencies uncover Audit Trails
    const unexposed = world.corruption.auditTrails.filter((t) => !t.exposed);
    if (unexposed.length > 0 && world.corruption.activeCases.length < 6) {
      const detectChance = TH26.clamp(0.10 + world.corruption.transparencyIndex * 0.003 + med.investigativeStrength * 0.0022, 0.12, 0.48);
      if (rng.chance(detectChance)) {
        const trail = rng.pick(unexposed);
        trail.exposed = true;
        const tIdx = world.corruption.auditTrails.indexOf(trail);
        if (tIdx >= 0) world.corruption.auditTrails.splice(tIdx, 1);
        // BUG-11 & NEW-12: Strict agency jurisdiction routing (never send procurement/border bribery to ECT or CC!)
        let agency;
        if (trail.scope === 'SECURITY') {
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
            baseScore: 18 + evStr * 0.48 + (world.corruption.transparencyIndex - 50) * 0.12,
            values: { justice: 1.1, order: 0.7 },
            drives: { honor: 0.8 },
            targetId: cs.ministerId,
            relationSign: -1,
            risk: evStr < 55 ? 36 : 18
          },
          {
            id: 'DISMISS',
            label: 'ยกคำร้อง — หลักฐานยังไม่เพียงพอตามมาตรฐานศาล',
            baseScore: 56 - evStr * 0.36,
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

    // Spawn organic protest if any group approval < 43 (suppressed during active 14-day Emergency Decree)
    const decreeOn = !!(world.defense && world.defense.emergencyDecreeDaysLeft > 0);
    const angryGroups = world.society.groups.filter((g) => g.approval < 43);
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
          `ความพอใจกลุ่ม${g.name}ต่ำกว่าเกณฑ์ 40%`
        );
      }
    }

    // PM Human Core Response to active protests (Negotiate / Concede / Crackdown respecting NEVER_ORDER_CRACKDOWN!)
    const pm = world.npcById[world.parliament.pmNpcId];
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
            baseScore: 22 + (pt.intensity * 0.25),
            values: { order: 1.4 },
            drives: { power: 1.3 },
            harsh: 1.3,
            confront: 1.1,
            axis: { authority: 1.0, social: -0.7 },
            boldness: 1.0,
            risk: 62,
            redLine: 'NEVER_ORDER_CRACKDOWN'
          }
        ], rng);

        if (dec.chosen.id === 'CONCEDE') {
          if (g) g.approval = TH26.round1(TH26.clamp(g.approval + 9, 10, 95));
          TH26.addPublicDebtDelta(world, 0.35);
          world.society.activeProtests.splice(i, 1);
          TH26.addChronicle(world, 'SOCIETY', `รัฐบาลยอมถอยอนุมัติมาตรการเยียวยา — ม็อบ${pt.groupName}ยุติชุมนุม`, `${pm.name} ตัดสินใจตอบรับข้อเรียกร้อง (${dec.reasonTh})`, pm.id, 'major', 'การตัดสินใจตอบรับข้อเรียกร้องของนายกรัฐมนตรี');
          continue;
        } else if (dec.chosen.id === 'CRACKDOWN') {
          world.society.activeProtests.splice(i, 1);
          if (g) g.approval = TH26.round1(TH26.clamp(g.approval - 8, 10, 95));
          const youth = world.society.groups.find((x) => x.id === 'youth');
          if (youth) youth.approval = TH26.round1(TH26.clamp(youth.approval - 10, 10, 95));
          world.parliament.govStability = TH26.round1(TH26.clamp(world.parliament.govStability - 9, 8, 96));
          TH26.addChronicle(world, 'SOCIETY', `ตึงเครียด! รัฐบาลสั่งสลายการชุมนุมกลุ่ม${pt.groupName} ที่${pt.provinceName}`, `${pm.name} เลือกใช้มาตรการเด็ดขาด (${dec.reasonTh}) กดดันคะแนนนิยมคนรุ่นใหม่และเสถียรภาพรัฐบาล`, pm.id, 'headline', 'คำสั่งควบคุมพื้นที่ของนายกรัฐมนตรี');
          continue;
        } else {
          if (g) g.approval = TH26.round1(TH26.clamp(g.approval + 4, 10, 95));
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
  }

  TH26.CITIZEN_GROUPS_TEMPLATE = CITIZEN_GROUPS_TEMPLATE;
  TH26.INDEPENDENT_AGENCIES = INDEPENDENT_AGENCIES;
  TH26.checkProjectKickback = checkProjectKickback;
  TH26.pushAuditTrailCapped = pushAuditTrailCapped;
  TH26.stepCorruptionAndMediaWeekly = stepCorruptionAndMediaWeekly;
})(typeof window !== 'undefined' ? window : globalThis);
