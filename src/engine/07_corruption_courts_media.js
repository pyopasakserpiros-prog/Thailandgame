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
      world.corruption.auditTrails.push({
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
      if (world.corruption.auditTrails.length > 35) world.corruption.auditTrails.shift();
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
      world.corruption.auditTrails.push({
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
      if (world.corruption.auditTrails.length > 35) world.corruption.auditTrails.shift();
    }
  }

  function stepCorruptionAndMediaWeekly(world, rng) {
    // 0. Natural gentle drift of transparencyIndex & Local corruption check
    world.corruption.transparencyIndex = TH26.round1(TH26.clamp(
      world.corruption.transparencyIndex + (54 - world.corruption.transparencyIndex) * 0.008, 15, 88
    ));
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
        // Route across ALL 7 oversight agencies including SEC (ก.ล.ต.) & AMLO (ปปง.)!
        let agency;
        if (trail.corpId && rng.chance(0.45)) {
          agency = rng.pick([INDEPENDENT_AGENCIES[5], INDEPENDENT_AGENCIES[6]]);
        } else if (trail.amountM >= 450 && rng.chance(0.32)) {
          agency = INDEPENDENT_AGENCIES[6]; // AMLO (ปปง.)
        } else if (trail.scope === 'LOCAL') {
          agency = rng.pick([INDEPENDENT_AGENCIES[1], INDEPENDENT_AGENCIES[2], INDEPENDENT_AGENCIES[4], INDEPENDENT_AGENCIES[6]]);
        } else {
          agency = rng.pick([INDEPENDENT_AGENCIES[0], INDEPENDENT_AGENCIES[1], INDEPENDENT_AGENCIES[2], INDEPENDENT_AGENCIES[3], INDEPENDENT_AGENCIES[5], INDEPENDENT_AGENCIES[6]]);
        }
        const cab = world.parliament.cabinet.find((c) => c.ministryId === trail.ministryId);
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
          world.parliament.govStability = TH26.round1(TH26.clamp(world.parliament.govStability - 7, 8, 96));
          TH26.addChronicle(
            world, 'SCANDAL',
            `มติชี้มูลผิด! ${cs.ministerName} พ้นเก้าอี้จากคดีเงินทอน ${cs.ministryShort}`,
            `${cs.agencyName} (${chief ? chief.name : ''}) มีมติชี้มูลความผิด (${dec.reasonTh}) ส่งผลให้พ้นตำแหน่งและถูกตัดสิทธิ์ทันที`,
            cs.ministerId, 'headline',
            `หลักฐาน ${cs.evidenceStrength}/100 ผ่านการวินิจฉัยของ ${cs.agencyName}`
          );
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
                const rep = spawnCleanRep('NPC_GOV_DQ', 48, 56, 'GOVERNOR', pr.isSpecial ? 'ผู้ว่าราชการกรุงเทพมหานคร' : `ผู้ว่าราชการจังหวัด${pr.name} (มท.)`);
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
          }
          if (cs.ministerId === world.parliament.pmNpcId) {
            const con = world.constitution || (TH26.Constitution ? TH26.Constitution.createDefault() : { m151DissolvesHouse: false });
            if (!con.m151DissolvesHouse && TH26.electNewPmInSittingHouse) {
              const ok = TH26.electNewPmInSittingHouse(world, rng, cs.ministerId, `${cs.agencyName}วินิจฉัยให้นายกรัฐมนตรีพ้นจากตำแหน่ง`);
              if (!ok) TH26.startElectionCampaign(world, rng, `${cs.agencyName}วินิจฉัยให้นายกรัฐมนตรีพ้นจากตำแหน่ง!`);
            } else {
              TH26.startElectionCampaign(world, rng, `${cs.agencyName}วินิจฉัยให้นายกรัฐมนตรีพ้นจากตำแหน่ง!`);
            }
          } else if (cs.scope === 'MINISTRY') {
            TH26.allocateCabinet(world, rng);
          }
        } else {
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
      if (g.id === 'sme') target += (eco.smeHealth - 55) * 0.65 - (eco.policyRatePct - 1.50) * 4.2;
      if (g.id === 'tycoon') target += (eco.setIndex - 1350) * 0.025 + (eco.gdpGrowthPct - 2.2) * 4;
      if (g.id === 'youth') target += (dev.education - 50) * 0.35 + (world.corruption.transparencyIndex - 50) * 0.38 - world.corruption.activeCases.length * 4.5;
      if (g.id === 'elderly') target += (dev.health - 50) * 0.42 - (eco.inflationPct - 2.0) * 3;
      if (g.id === 'bureaucrat') target += (world.parliament.govStability - 52) * 0.30 + (dev.fiscal - 55) * 0.25;

      const mediaPenalty = (world.society.media.fakeNewsHeat || 25) > 65 ? -3 : 0;
      target = TH26.clamp(target + (ext.oilPriceUsd > 95 ? -4 : 0) + mediaPenalty, 15, 90);
      g.approval = TH26.round1(TH26.clamp(g.approval * 0.84 + target * 0.16 + rng.float(-1.4, 1.4), 10, 95));
      weightedSum += g.approval * (g.sharePct / 100);
    }

    world.society.overallApproval = TH26.round1(weightedSum);

    for (let i = 0; i < world.provinces.length; i++) {
      const pr = world.provinces[i];
      const localPenalty = pr.floodSeverity * 0.16 + pr.droughtSeverity * 0.13 + (pr.pm25 > 75 ? 6 : 0);
      pr.approval = TH26.round1(TH26.clamp(pr.approval * 0.82 + (world.society.overallApproval - localPenalty) * 0.18 + rng.float(-1.5, 1.5), 10, 94));
      pr.unrest = TH26.round1(TH26.clamp(100 - pr.approval - 18 + localPenalty * 0.6, 2, 95));
    }

    // Spawn organic protest if any group approval < 47 (or severe inflation/unrest)
    const angryGroups = world.society.groups.filter((g) => g.approval < 43);
    if (angryGroups.length > 0 && world.society.activeProtests.length < 3 && rng.chance(0.16)) {
      const g = rng.pick(angryGroups);
      const prov = g.id === 'farmer'
        ? rng.pick(world.provinces.filter((p) => p.region === 'NORTHEAST' || p.region === 'NORTH' || p.region === 'SOUTH'))
        : world.provinceById.BKK;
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
            risk: 18
          },
          {
            id: 'CONCEDE',
            label: 'อนุมัติงบเยียวยาเร่งด่วนตอบรับข้อเรียกร้อง',
            baseScore: 38,
            values: { prosperity: 0.9, kin: 0.6 },
            drives: { belonging: 0.9 },
            risk: 28
          },
          {
            id: 'CRACKDOWN',
            label: 'สั่งควบคุมพื้นที่และสลายการชุมนุมเด็ดขาด',
            baseScore: 22 + (pt.intensity * 0.25),
            values: { order: 1.4 },
            drives: { power: 1.3 },
            boldness: 1.0,
            risk: 62,
            redLine: 'NEVER_ORDER_CRACKDOWN'
          }
        ], rng);

        if (dec.chosen.id === 'CONCEDE') {
          if (g) g.approval = TH26.round1(TH26.clamp(g.approval + 9, 10, 95));
          world.economy.publicDebtPct = TH26.round1(TH26.clamp(world.economy.publicDebtPct + 0.35, 42, 94));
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

      if ((g && g.approval > 46) || pt.daysActive > 49 || rng.chance(0.18)) {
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
  TH26.stepCorruptionAndMediaWeekly = stepCorruptionAndMediaWeekly;
})(typeof window !== 'undefined' ? window : globalThis);
