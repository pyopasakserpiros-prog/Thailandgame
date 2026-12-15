# THAILAND 2026 — Addendum A
## Great-Power Pressure (module contract)

**Depends on:** `21_evolution_strata.js` schema (`residues`, `flags`, forked RNG, ops).  
**New file:** `src/engine/22_great_power_pressure.js` → `TH26.Pressure`.  
**Call site:** `09` `stepDay` calendar month, **after** `stepExternalAndClimateMonthly` and `Evolution.stepMonthly`.  
**Audience:** coding agent. English ids. Thai chronicle and UI.  
**Observer-first:** the sitting NPC government decides. No main-UI button that forces the player to pick a bloc. Edit Hub may force a crisis or an option for experiments only.

This addendum exists because module `08` cannot represent a lasting alignment.

| What `08` does today | Why a "choice of camp" dies |
|---|---|
| 18 `EXTERNAL_EVENTS`, ~22% per month, `applyExternalEvent` | One-shot flow bumps (`fdi`, `export`, `oil`). Same shape every world. |
| `b.relation += (68 - b.relation) * 0.06` every month | Any relation shock mean-reverts to **68**. A historic choice is gone in about two years. |
| No decision | Nobody in the cabinet accepts or refuses. MFA competence only adds a tiny symmetric `mfaDelta`. |
| Blocs | `USA`, `CHN`, `JPN_KOR`, `EU`, `ME`, `ASEAN`, plus `defense.nonAlignedVendors.RUS`. Do not add a new country. |

---

## 1. What this module is

Some worlds get a war demand. Some get an economic handshake. Some get a sanctions order, a port-access ask, a chip embargo, or nothing kinetic at all. The deck is rolled at world birth from the forked RNG. A crisis **not in the deck never fires**, unless it is a single follow-on queued by a previous choice.

When a crisis fires, the PM's `Mind.evaluateOptions` picks one option that same month. The option writes an **alignment residue**. Alignment changes the *target* relations revert toward. It does not delete `08`.

### 1.1 Postures (the "lines")

A posture is not a party and not a bloc. Any party can land on any posture if its Mind, cabinet, and the offer line up. No `party.id` whitelist.

| posture id | labelTh | Plain meaning | Who is structurally pulled |
|---|---|---|---|
| `HEDGE` | สายกลาง (ไผ่) | Refuse an exclusive camp. Keep both markets. | Nobody locked. Both patrons distrust a little. |
| `OPEN_LIBERAL` | สายโลกเสรี | Rules, standards, and security of the US–EU–Japan/Korea set. | Access up: `USA`, `EU`, `JPN_KOR`. Access down: `CHN`. |
| `STATE_CAMP` | สายโลกสังคมนิยม (ค่ายรัฐนำ) | State-led camp. **Not a new USSR bloc.** Binds the economy to `CHN`, warms `RUS` vendor, lobbies domestic regimes toward SOE protection, welfare, and a less independent BOT. | Access up: `CHN`. Access down: `USA` and `EU`. |
| `FORTRESS` | สายป้อม (ชาตินิยมไม่ฝักใฝ่) | Armed neutrality. Buy security, refuse bases and foreign wars. | All great-power access slightly down. `ASEAN` flat. Readiness up. |
| `ASEAN_FIRST` | สายอาเซียนนำ | Regional deal only. Decline both camps. | `ASEAN` access up. Great powers not locked. |
| `MERCANTILE` | สายพ่อค้า | Take the money, dodge the flag. No blood. | `fdiIndex` up, `fdiQuality` down, corruption surface up. |
| `ENERGY_CLIENT` | สายพลังงาน | Oil and tanker insurance decide the vote. | `ME` access up. Foreign policy follows whoever insures the ships. |

`STATE_CAMP` is the socialist-world line the design asked for, mapped onto blocs that already exist. Do not invent a seventh country. Do not make this posture a flat buff: it must be able to deepen industry **or** trap the country in cheap imports, sanctions, and a watch-state, depending on stocks.

Every posture has a dark cost. `OPEN_LIBERAL` is not the good ending. `HEDGE` is not the coward ending. `STATE_CAMP` is not a morality flag.

---

## 2. State

```js
world.evolution.pressure = {
  deck: [],            // 5 crisis ids, rolled once at snapshot
  fired: [],           // { id, tick, optionId, posture }
  active: null,        // never left open across months; decision is same-month
  followOn: null,      // one queued crisis id + earliest tick, or null
  cooldownUntilTick: 0,
  firedCount: 0
};

world.evolution.alignment = {
  posture: 'HEDGE',    // start
  patron: null,        // bloc id or null
  rival: null,
  lock: 0,             // 0..100, sticky
  access: {            // persistent add to 08 targets, see §4
    USA: 0, CHN: 0, JPN_KOR: 0, EU: 0, ME: 0, ASEAN: 0
  },
  war: {
    status: 'NONE',    // NONE | BELLIGERENT | NONBELLIGERENT | NEUTRAL_DECLARED
    untilTick: 0,
    patron: null,
    rival: null,
    casualtyIndex: 0   // 0..100, not a population delete
  },
  sanctionsFrom: null, // bloc id currently punishing Thailand, or null
  sinceTick: 0
};
```

Caps: `firedCount` hard max **8** per save (follow-ons count). `lock` does not reset when the PM changes. A later crisis can spend lock down or flip patron; flipping is expensive (§5).

Seed `alignment.access` all zeros and `posture: 'HEDGE'` even if bloc relations in `08` start at their template values (USA 68, CHN 74, JPN_KOR 82, EU 66, ME 64, ASEAN 72). Those template numbers stay. Alignment is the new layer.

---

## 3. Deck: different worlds, different crises

At `Evolution.snapshotBaseline` (or `Pressure.rollDeck` called from it), forked RNG draws **5** crises from the catalog in §6.

Rules:

1. Draw without replacement.
2. Weights are the `deckWeight` on each row.
3. **At most one** crisis whose `band === 'KINETIC'` (war join, base access, frontier passage). Most seeds therefore never fight. A seed that draws the kinetic card still needs the gate (§6) before it fires. Deck membership is not destiny.
4. **At most one** crisis whose `band === 'SANCTION'`.
5. The other three or four slots are `ECONOMIC`, `RESOURCE`, or `SECURITY` (non-kinetic).
6. Store the five ids on `pressure.deck`. Do not reroll on load.

Monthly fire check, only if `firedCount < 8` and `tick >= cooldownUntilTick` and `war.status` is `NONE` or the crisis is allowed during war (only `GP_COURTSHIP` follow-on is):

```
next = first deck id not in fired, in deck order
if followOn is due and followOn.id not fired: next = followOn
if gate(next) is false: skip this month (do not burn the card)
else if evoRng.chance(0.08): fire next
```

`0.08` per month when the gate is open means a gated crisis usually arrives within a few years, not every month. Cooldown after a fire: **18 months** (`tick + 540`). Kinetic cooldown: **36 months**.

If the gate never opens, that card stays unfired forever. That is a valid world: the pressure was in the deck and history never lit it.

Do not use `world.rngState` for the deck or the fire roll. Same forked-RNG rule as strata (`SeededRNG` salted by `seed ^ tick ^ 0x50524553`).

---

## 4. How a choice changes the country (the part `08` must learn)

### 4.1 Patch `08` reversion target

Today every bloc is pulled to 68. Replace the constant with:

```js
function relationTarget(world, blocId) {
  const a = world.evolution && world.evolution.alignment;
  const bias = a && a.access ? (a.access[blocId] || 0) : 0;
  // bias is about -30..+30. Scale so the anchor moves, but stays inside 20..94.
  return TH26.clamp(68 + bias * 0.55, 28, 90);
}
```

In the monthly loop, use `(relationTarget(world, b.id) - b.relation) * 0.06` instead of `(68 - b.relation) * 0.06`. MFA delta stays. Noise stays.

One-shot `relDelta` from old `EXTERNAL_EVENTS` still applies. It now fades toward the **alignment anchor**, not toward 68. That is the whole point.

### 4.2 Patch `08` flow targets

Where `fdiTarget`, `exportTarget`, `tourismTarget`, `cheapTarget` are built, add:

```js
const acc = (id) => (alignment.access[id] || 0);
fdiTarget     += acc('JPN_KOR') * 0.18 + acc('USA') * 0.16 + acc('CHN') * 0.12 + acc('EU') * 0.10;
exportTarget  += acc('USA') * 0.14 + acc('EU') * 0.18 + acc('CHN') * 0.12 + acc('ASEAN') * 0.16;
tourismTarget += acc('CHN') * 0.20 + acc('EU') * 0.10 + acc('ASEAN') * 0.08;
cheapTarget   += Math.max(0, acc('CHN')) * 0.22;          // open door to CHN = more cheap imports
if (alignment.sanctionsFrom) {
  exportTarget -= 18;
  fdiTarget    -= 14;
}
if (alignment.war.status === 'BELLIGERENT') {
  tourismTarget -= 22;
  fdiTarget     -= 8;
}
```

Keep the existing clamps. Do not add a second FX model.

### 4.3 What each posture writes (baseline package)

Every option in §6 names a posture. Apply that posture's package, then the option's extra ops. Recompute `access` from the package; do not stack packages forever. A new posture **replaces** `access`, then adds the option extras once as residues.

| posture | access (replaces) | lock set | stocks / flags | dark, always |
|---|---|---|---|---|
| `HEDGE` | all 0, except patron and rival of *this* crisis get `+6` and `-6` | lock = max(lock, 15) but cap this write at 25 | flag `hedgeCount += 1` | If `hedgeCount >= 3`, next crisis fragility +10 and both patrons' access extra −4. Repeated bamboo reads as evasion. |
| `OPEN_LIBERAL` | USA +22, EU +18, JPN_KOR +16, CHN −20, ASEAN +4, ME 0 | lock = max(lock, 55) | `fdiQuality` +6, `regimeBias` carbon toward at least `VOLUNTARY`, glass-state prior + (flag `liberalConditionality`) | China-linked agri export and tourism flow down via access. SME hurt if they lived on `cheapImport`. Nationalist unrest +3. `PH_CBAM_ADAPT` posterior up, `PH_CBAM_LOSS` up if `tfp` is low. |
| `STATE_CAMP` | CHN +24, USA −18, EU −14, JPN_KOR −8, ASEAN +6, ME +4 | lock = max(lock, 55) | `linkage` +3 **only if** `skill >= 50`, else `linkage` −2 and flag `enclaveRisk`. Lobby: `botMandate` toward `GOV_SUBORDINATE` ±8, `tradeTariffMode` not auto-set. SOE `evoProfitBias` +4 (protected). `RUS` vendor +6. Watch-state prior + if option says `digitalClause`. Welfare: `elderly`/`labor` approval +2 once. | `cheapImportPressure` structural via access. EU market fragile. `PH_ASSEMBLY_ENCLAVE` more likely than `PH_SUPPLIER_WEB` when skill is low. `newcapital` tycoon subshare is the loser; rail/energy incumbent is the defender. Youth approval −3 if `digitalClause`. |
| `FORTRESS` | USA −8, CHN −8, EU −6, JPN_KOR −4, ASEAN +2, ME −2 | lock = max(lock, 35) | `defense.readiness` +4 (clamp 25..98). Debt flow +0.25 once. `tourismIndex` −6 once. Flag `conscriptionMood` for 24 months: youth approval −1 per quarter, national-high provinces approval +2. | Economy smaller. `PH_EMERGENCY_NORMAL` easier if they also decree. Officer/clan politics: `clientelismN` +2. |
| `ASEAN_FIRST` | ASEAN +18, others 0 | lock = min(lock, 20) this write does not raise lock above 30 | border export flavor: `exportDemandIndex` +4 once. Grey-crackdown prior up if the option is cooperative. | When a kinetic gate is true later, this posture does **not** stop spillover. Frontier tension +4. You are regionally clean and exposed. |
| `MERCANTILE` | the paying bloc +20, the other −10, rest 0 | lock = 40 | `fdiIndex` +8 once, `fdiQuality` −6, `transparencyIndex` −2, `twoSpeed` +4 | No war join on this option (if the crisis is kinetic, mercantile is not offered). Later `SANCTION` gate becomes easier (`flags.soldDualUse = true`). |
| `ENERGY_CLIENT` | ME +20, patron of the tanker deal +10, rival −8 | lock = 45 | oil target in `08` extra −6 (cheaper oil) while lock holds. Ft dark −0.06 once. | If `ME` relation later falls below 40, Ft and inflation shock +0.4 once and chronicle "ประกันเรือถูกถอน". Foreign vote is no longer yours. |

Domestic lobby after the package (policy feedback, same ±12 cap as strata):

- `OPEN_LIBERAL` defender: group `middle`, sector `TECH`, bloc USA/EU. Loser: group `farmer` if crisis touched China agri, sector `FOOD` China-linked, high-`national` senators.
- `STATE_CAMP` defender: group `labor`, SOE rail/energy, `elderly`. Loser: group `sme`, `youth` if digital clause, sector `TECH` that sells to US/EU.
- `HEDGE` defender: MFA-type `BUREAUCRAT` / `TECHNOCRAT`. Loser: none permanent, but `hedgeCount` makes the next patron offer worse.
- `FORTRESS` defender: group `bureaucrat`, MOD brass. Loser: group `youth`, sector `TOURISM`.
- `MERCANTILE` defender: group `tycoon`. Loser: `trust`.

Write one residue `RS_ALIGN_*` with `status: 'committed'`, defender, loser, `labelTh`, `darkTh`. One headline chronicle that month. Evolution's own headline cap still applies: if both systems want a headline, pressure wins and strata downgrades to `major`.

### 4.4 Switching camp later

If a new choice's posture differs from `alignment.posture` and `lock >= 40`:

- `lock` falls by 15 but not below 20 (you cannot snap back to a blank slate).
- One-shot pain: `fdiIndex` −6, `govStability` −4, chronicle `พลิกขั้วท่ามกลางสัญญาเก่า`.
- Vendor scar: if `defense.arsenal` contains a system whose `vendorBloc` is the **old patron** (map `RUS` via `nonAlignedVendors`), set flag `strandedKit` for 5 years. `19` procure from the new patron still works; readiness gain of new buys is ×0.6 while the flag is on (training, spares, politics). Do not delete the old weapons.
- A `STATE_CAMP` → `OPEN_LIBERAL` flip sets `sanctionsFrom = 'CHN'` for 12 months (tourism and agri). The reverse sets `sanctionsFrom = 'USA'` for 12 months (TECH and finance). `HEDGE` → anything does not sanction. `FORTRESS` → a camp does not sanction; it just spends lock.

---

## 5. Who decides

Same month the crisis fires. No player card.

**Decider:** `parliament.pmNpcId`. If the PM is missing, MFA minister, then MOD minister.

**Voters in the score, not in the click:** build `TH26.Mind.evaluateOptions` options from the crisis row. Each option's `baseScore` starts at the row's `base`, then add:

```
+ ideologyFit(pm, option)          // §5.1
+ (option.patron ? getBlocRelation(patron) - 60) * 0.15 : 0
- (option.rival  ? getBlocRelation(rival)  - 60) * 0.10 : 0
+ traitFit                                         // §5.2
+ redLineBlock                                     // large negative, not a hard skip, unless the red line is absolute
+ brassFit                                         // §5.3
+ groupPressure                                    // §5.4, small
- switchPain                                       // §4.4, if this option flips posture and lock>=40, −12
```

Then call `evaluateOptions` as usual so personality, risk, and memories still matter. The formula above is the `baseScore` you pass in, not a bypass of Human Core.

Chronicle must name the PM, the option `labelTh`, and one sentence of `reasonTh` from the Mind result. Also name the rejected option with the second-highest score in the detail line, so the observer sees the road not taken.

### 5.1 Ideology fit (symmetric, axis only)

`ideology6` keys: `econ`, `social`, `national`, `authority`, `welfare`, `decentral`. Values −100..100. Positive `econ` means more market, negative means more state-directed. That sign convention matches how bills already use `axis.econ` (a positive bill axis is market-friendly infrastructure; check the bill before assuming). **Implement fit as an explicit table, do not guess the sign from the word "econ".**

| option posture | add to baseScore |
|---|---|
| `OPEN_LIBERAL` | `econ * 0.08 + social * 0.06 - national * 0.04` |
| `STATE_CAMP` | `-econ * 0.08 + welfare * 0.07 + national * 0.03` |
| `HEDGE` | `+8` if `abs(national) < 35` and PM preset is `TECHNOCRAT` or `BUREAUCRAT`, else `+3` |
| `FORTRESS` | `national * 0.09 + authority * 0.05 - social * 0.04` |
| `ASEAN_FIRST` | `decentral * 0.05 + national * 0.04` |
| `MERCANTILE` | `econ * 0.07 + (100 - integrity) * 0.05` using `deriveFacets` |
| `ENERGY_CLIENT` | `+6` if `welfare > 20` (cost of living) else `+2` |

Preset nudges, stacked, clamp the total ideology contribution to ±18:

| preset | nudge |
|---|---|
| `TECHNOCRAT` | HEDGE +6, OPEN_LIBERAL +4, FORTRESS −4 |
| `REFORMER` | OPEN_LIBERAL +6, war-join options −8, STATE_CAMP −2 |
| `TYCOON` | MERCANTILE +8, war-join −6 |
| `POPULIST` | whichever option has the largest immediate `approval` bump +6 |
| `BAAN_YAI` | ASEAN_FIRST +5, any option that hurts their `provinceId` border trade −8 |
| `BUREAUCRAT` | HEDGE +6, FORTRESS +2 |
| `WATCHDOG` | rarely PM; if they are, OPEN_LIBERAL +4 and any `digitalClause` −6 |

### 5.2 Traits

- `caution` high → HEDGE and NONBELLIGERENT up, BELLIGERENT down.
- `aggression` high → BELLIGERENT and FORTRESS up.
- `integrity` low → MERCANTILE up.
- `loyaltyToOffice` high → do not flip posture if lock ≥ 40 (extra −6 on flip options).
- `reformDrive` high → OPEN_LIBERAL standards (CBAM adapt) up, pure cash down.

### 5.3 Brass and MFA

Read MFA minister and MOD minister if present. Read `pillars.brass` commander if the option is kinetic.

- If MFA preset is `TECHNOCRAT` and option is `HEDGE`, +4.
- If MOD exists and option is `BELLIGERENT` or a US/CN arms-side option matching the **highest** `getVendorRelation` among USA/CHN/EU/RUS, +5.
- If brass commander `NEVER_ORDER_CRACKDOWN` is on the decider and the option is `BELLIGERENT`, −15.
- If the PM's winner is kinetic and MOD's implied favorite differs, do not override the PM. Set `flags.brassGrudge = 12` months. While it is on, `govStability` −2 once and frontier tension +3.

### 5.4 Groups (small, so they color the choice without owning it)

Add at most ±6 total from groups:

- `youth` approval < 40 and option is war-join → −4.
- `farmer` approval < 45 and option's rival is `CHN` and crisis touches agri → −4.
- `sme` approval < 45 and option is `STATE_CAMP` on a trade crisis → −3 (cheap imports).
- `tycoon` approval > 60 and option is `MERCANTILE` → +3.
- `labor` approval < 40 and option is `OPEN_LIBERAL` on a sanctions crisis that closes factories → −3.

---

## 6. Crisis catalog

Each world draws 5. Columns: gate, options, what changes. Ops use strata verbs plus the alignment writes in §4. `base` is the evaluateOptions start before §5.

Bands: `KINETIC`, `SANCTION`, `ECONOMIC`, `RESOURCE`, `SECURITY`.

### 6.1 `GP_CHIP_EMBARGO` — ECONOMIC — deckWeight 1.3

**Gate:** a `TECH` or `AUTO_EV` corp exists (always) AND (`getBlocRelation(USA) - getBlocRelation(CHN)`) absolute gap ≥ 12 OR `cheapImportPressure ≥ 55`.  
**Squeeze:** USA demands export-control compliance; China demands continued market access. Not a war.

| option | posture | base | Lasting result | Dark |
|---|---|---|---|---|
| `US_STACK` | `OPEN_LIBERAL` | 36 | `fdiQuality` +8. One TECH corp `rdMomentum` +15. Flag `exportControl`. `PH_DATA_CENTER_HOG` posterior up. China access via package. | Agri/tourism to China down. SME components that re-export to China: that corp margin −4. Nationalist chronicle. |
| `CN_STACK` | `STATE_CAMP` | 36 | China tourism and rail-export access up. `linkage` rule from package. Flag `digitalClause` **on**. | US/EU TECH buyers dry up: `competitiveness` −4. Watch-state prior +. Secondary-sanction gate becomes easier. |
| `DUAL_USE_HEDGE` | `HEDGE` | 42 | Both access moves small (§4.3). Flag `dualUse`. | **Fake hedge risk:** if `lock` later exceeds 50, fire follow-on `GP_SANCTIONS_SECONDARY` even if it was not in the deck. Firms stay exposed to both rules: one TECH corp `status = DISTRESSED` with probability 0.4 on the forked RNG. |
| `THAI_STACK` | `FORTRESS` | 28 | No patron. `tfp` +2 only if `skill ≥ 55` and MHESI minister competence ≥ 65. Else `tfp` −1 and scar `SC_RD_BURN` on that attempt. | Slow, expensive, no FDI boom. The "other line": sovereign stack, not a camp. |

### 6.2 `GP_RAIL_OR_PORT` — ECONOMIC — deckWeight 1.2

**Gate:** no completed `MP_HSR_NONGKHAI` **or** no completed `MP_LAEM_CHABANG_P3` (at least one corridor still open) AND `publicDebtPct < 78`.  
**Squeeze:** China offers rail finance; Japan/Korea offer port and factory finance. Economic handshake, not troops.

| option | posture | base | Lasting result | Dark |
|---|---|---|---|---|
| `TAKE_RAIL` | `STATE_CAMP` | 40 | Queue a bias so the next autonomous megaproject roll in `15` prefers `MP_HSR_NONGKHAI` (+20 to its implicit weight if you add a `flags.megaBias[templateId]` read in `15`). Agri `export` access China + extra 6. Isan provinces on that route `pull` +6. | Debt +0.4. `foreignLeaseYears` lobby toward 50. Enclave if skill low. Expropriation unrest risk stays inside `15`. |
| `TAKE_PORT` | `OPEN_LIBERAL` | 40 | `flags.megaBias.MP_LAEM_CHABANG_P3` or `MP_HSR_3AIRPORTS`. `fdiQuality` +5. EEC `linkage` +4 if education stock ≥ 50. | China rail card does not come back for 8 years (`flags.railOfferDead`). Fruit exporters to China lose the upside. |
| `TAKE_BOTH` | `MERCANTILE` | 34 | Both biases +8, not +20. `transparencyIndex` −3. `twoSpeed` +3. | Both patrons angry within 12 months: access of USA and CHN both −6 extra. Corruption case chance via existing watchdog if integrity low. This is the greedy handshake. |
| `TAKE_NEITHER` | `HEDGE` or `FORTRESS` if `national > 40` else `HEDGE` | 32 | No corridor bias. `fiscal` pride chronicle. | The offer does not return. If debt is already high this is fine; if `eecIndex < 55` the country simply misses the window (`competitiveness` −2). |

### 6.3 `GP_CBAM_ULTIMATUM` — ECONOMIC — deckWeight 1.1

**Gate:** `EU` relation ≥ 50 AND (`carbonPricing` is `NONE` OR a `FOOD`/`ENERGY`/`AUTO_EV` corp margin > 10).  
**Squeeze:** Brussels, not a battlefield.

| option | posture | base | Lasting result | Dark |
|---|---|---|---|---|
| `ADAPT` | `OPEN_LIBERAL` | 38 | `regimeBias` carbon `CARBON_TAX_BORDER` +10. `PH_CBAM_ADAPT` if `tfp` ok, else the adapt still hurts SME for 3 years (`smeHealth` flow −3 once, `agriResilience` +4). | Energy SOE and heavy exporters are losers. Farmer protest if burn-ban not paired with income. |
| `DEFY_SELL_EAST` | `STATE_CAMP` | 36 | EU access extra −10. China/ASEAN access extra +6. `PH_CBAM_LOSS` residue if EU share of export mattered (always write the residue; magnitude follows). | Locked out of the standards market for as long as the posture holds. |
| `SLOW_HEDGE` | `HEDGE` | 40 | Carbon lobby only to `VOLUNTARY`. EU access −4, not −14. | EU may reroll this crisis as a follow-on in 24 months if `carbonPricing` still `NONE` (`followOn = GP_CBAM_ULTIMATUM` is allowed to refire **once**). |

### 6.4 `GP_WAR_MARITIME` — KINETIC — deckWeight 0.55

**Gate:** `oilPriceUsd ≥ 100` OR (`ME` relation ≤ 45) OR (abs(USA−CHN relation) ≥ 25 AND `defense.readiness ≥ 50`).  
**Squeeze:** a sea-lane war that does not take place on the Thai map. A camp asks Thailand to join, or to stay strictly neutral, or to escort under a flag.

This is the "some worlds, we have to decide about a war" card. Joining is not HOI4. Use the war clock in §7.

| option | posture | war.status | base | Lasting result | Dark |
|---|---|---|---|---|---|
| `JOIN_US_COALITION` | `OPEN_LIBERAL` | `BELLIGERENT` patron USA rival CHN | 30 | §7 clock. USA access +10 extra. Vendor bias: next `19` procure prefers `vendorBloc USA`. | Tourism collapse via §4.2. Youth unrest. `casualtyIndex` rises. Rival China sanctions 18 months. Neutrality is politically dead for 10 years (`lock` at least 70). |
| `JOIN_CN_SIDE` | `STATE_CAMP` | `BELLIGERENT` patron CHN rival USA | 28 | §7 clock. China access +10. `RUS` vendor +8. | US/EU sanctions 18 months (`sanctionsFrom = USA`). TECH distress. Middle-class capital flight flavor: `fdiQuality` −8. |
| `NONBELLIGERENT_ACCESS` | `OPEN_LIBERAL` if patron chosen is USA, else `STATE_CAMP` | `NONBELLIGERENT` | 36 | No casualty clock. Patron access +8, rival −12. Flag `basePolitics` 5 years: `PH_WATCH_STATE` prior +4, protest style `bases`. | Rival punishes trade anyway, at half sanction strength (`exportTarget` −9, not −18). Nationalists and liberals both protest, different provinces. |
| `STRICT_NEUTRAL` | `FORTRESS` if `national > 30` else `HEDGE` | `NEUTRAL_DECLARED` | 40 | No bases. Readiness +3. ASEAN_FIRST package is **not** auto-applied; add ASEAN access +6 only. | If arsenal already contains the rival's kits and the patron's kits, set `war.status` note `NEUTRAL_VIOLATED` in the residue text and apply **half sanctions from both** for 12 months. Fake neutrality is the worst economic line. |
| `ASEAN_CONVOY` | `ASEAN_FIRST` | `NONBELLIGERENT` with patron `ASEAN` | 34 | ASEAN access +10. No great-power lock increase. Small readiness +2. | Oil still spikes (the war is real): do not cancel `08` oil shock. You escorted rice, you did not stop the war. |

Do not offer `MERCANTILE` here.

### 6.5 `GP_WAR_FRONTIER` — KINETIC — deckWeight 0.45

**Gate:** a frontier in `defense.frontiers` has `tension ≥ 60` AND `ASEAN` relation ≤ 55. Prefer the zone that is already hot (`FRONTIER_NORTH_WEST`, `BORDER_EAST`, or `DEEP_SOUTH_MARITIME`).  
**Squeeze:** spillover on the actual map. A great power (the one with higher relation between USA and CHN; if ASEAN tension is the story, the ask is "passage and bases", not "invade a neighbor") asks for passage, a forward depot, or Thai troops on the Thai side of the border only.

Fighting stays **inside Thai frontier provinces already in the zone**. Do not conquer a foreign capital. Do not add new provinces.

| option | posture | war.status | base | Lasting result | Dark |
|---|---|---|---|---|---|
| `TROOPS_ON_BORDER` | `FORTRESS` | `BELLIGERENT` patron none, rival none, local | 34 | §7 but `casualtyIndex` grows slower (+4/month not +8). Zone tension −6. `clan.power` in those provinces +4 if relief is funded, −6 if not. | `PH_BORDER_SECURITY_LOCK` posterior up, `PH_BORDER_GATEWAY` down for 10 years. Pop does not get deleted; approval and `pull` of those provinces fall. |
| `GRANT_PASSAGE` | posture of the asking bloc (`OPEN_LIBERAL` if USA, `STATE_CAMP` if CHN) | `NONBELLIGERENT` | 32 | Patron access +12. Rival −14. Zone tension +8 (the war got closer). | Protest `bases`. The other camp's sanction risk. Border trade − for 2 years. |
| `CLOSE_BORDER` | `FORTRESS` | `NEUTRAL_DECLARED` | 38 | Tension +4 then −2 per month for 6 months. Informal trade and `greyCapitalIndex` +5 (smugglers). | `farmer` and border `BAAN_YAI` losers. Gateway phenotype delayed. |
| `ASEAN_BUFFER` | `ASEAN_FIRST` | `NONE` | 36 | ASEAN access +8. Tension −4 if ASEAN relation > 60, else −1. | If tension ≥ 75 this option can **fail forward**: forked RNG `chance(0.35)` upgrades the residue to a scar `SC_BORDER_STALL` and +1 month of emergency-decree pressure (`evolution.emergencyMonths += 1`). Failure is content. |

### 6.6 `GP_SANCTIONS_SECONDARY` — SANCTION — deckWeight 0.9

**Gate:** `abs(access.USA - access.CHN) ≥ 10` OR flag `dualUse` OR flag `soldDualUse` OR `lock ≥ 40`.  
**Squeeze:** one camp demands you enforce their sanctions list on the other.

| option | posture | base | Lasting result | Dark |
|---|---|---|---|---|
| `COMPLY` | keep current posture if it matches the demander, else flip to theirs | 34 | `sanctionsFrom` stays null. Rival access −16. One corp in the rival's favorite sector (`CHN`→`FOOD` or `AUTO_EV`, `USA`→`TECH` or `BANK`) takes `scandalPenalty` equivalent: margin −5 and `govContractBoost` cleared. | Factories and farms tied to the rival fire `labor` approval −4. |
| `DEFY` | flip toward the **target** of the sanctions (if USA demands, DEFY leans `STATE_CAMP`) | 32 | Demander becomes `sanctionsFrom` for 18 months. Rival access +8. | §4.2 sanction multipliers. `trust` −3. Elite split: tycoon subshares lobby opposite ways. |
| `QUIET_NONENFORCE` | `HEDGE` | 40 | Paper compliance: transparency −2, rival access −4, demander access −6. Flag `hedgeCount`. | If `hedgeCount >= 3`, this option is treated as DEFY by the demander anyway (apply half sanctions). The third quiet hedge is how bamboo snaps. |

### 6.7 `GP_BASE_ACCESS` — KINETIC — deckWeight 0.5

**Gate:** any great-power relation ≥ 75 AND `defense.readiness ≥ 45` AND not already `basePolitics`.  
**Squeeze:** rotational aircraft or port calls. Not a war by itself, but it is kinetic-band because it occupies the one kinetic deck slot.

| option | posture | base | Lasting result | Dark |
|---|---|---|---|---|
| `YES_ROTATION` | camp of the asker | 33 | Patron +14, rival −12. `readiness` +3. Flag `basePolitics` 8 years. | Protest style `bases`. Tourism in the host province (pick `Sattahip`-weight as `CBI` or `RYG` if navy, `KORAT`-weight as `NMA` if air — use those province ids only as loci, not as scripted destiny) approval −4, local `pull` +2 (jobs). |
| `HUMANITARIAN_ONLY` | `HEDGE` | 40 | Patron +4, rival −4. No flag. | Next time this patron's offer, baseScore −6 (they remember). |
| `NO` | `FORTRESS` | 36 | Patron −10. `FORTRESS` package. | If the patron was your top FDI source (`JPN_KOR` or `USA` or `CHN` by access), `fdiIndex` −8 once. |

### 6.8 `GP_DEBT_HANDSHAKE` — ECONOMIC — deckWeight 1.0

**Gate:** `publicDebtPct ≥ 64` OR `sovereign.creditRating` is `BBB` or worse (use the existing scale in `18`).  
**Squeeze:** concessional finance with strings. Japan/Korea versus China. Not troops.

| option | posture | base | Lasting result | Dark |
|---|---|---|---|---|
| `YEN_LOAN` | `OPEN_LIBERAL` | 38 | Debt flow −0.3 once (relief) then the project bias toward port/rail-Japan. `fdiQuality` +3. | Policy conditionality: lobby `botMandate` toward `INDEPENDENT` and carbon `VOLUNTARY`. Populist PMs hate this; that is already in the score. |
| `CN_FINANCE` | `STATE_CAMP` | 38 | Debt flow −0.35 once. Rail bias. Flag `collateralPolitics` if `foreignLeaseYears` lobby also moves to 50. | If the linked megaproject later scars (`SC_GHOST`), residue upgrades to "หนี้ยังอยู่ รางไม่มี" and China access −8, `trust` −4. |
| `NO_NEW_DEBT` | `FORTRESS` if austerity ideology (`econ > 20` and `welfare < 0`) else `HEDGE` | 34 | No cash. `govStability` −2 if `gdpGrowthPct < 2`. | The squeeze can return as follow-on once if rating falls another notch. |
| `IMF_FLAVOR` | `OPEN_LIBERAL` | 30 | Use EU+USA access +8, debt −0.2, `regimeBias` VAT toward 8 or 10 (+6), welfare groups −3 approval. | This is the "other liberal line": money with a fiscal straitjacket. `PH_DEBT_BRAKE_LOCK` posterior up. Do not create an IMF actor; it is a US/EU condition package. |

### 6.9 `GP_TOURISM_LEVER` — ECONOMIC — deckWeight 1.15

**Gate:** `tourismIndex ≥ 100` AND (`CHN` relation ≥ 60 OR a security scandal / `greyCapitalIndex ≥ 55`).  
**Squeeze:** visitor cutoff, or a travel advisory. Economic coercion.

| option | posture | base | Lasting result | Dark |
|---|---|---|---|---|
| `APPEASE_CN` | `STATE_CAMP` | 40 | Tourism access China restored (+10 tourism once, access CHN +8). | Political clause: `digitalClause` possible (50% if asker's relation > 80). `youth` −3. Grey hub may be tolerated: `greyCapitalIndex` +3. |
| `RIDE_WEST_ADVISORY` | `OPEN_LIBERAL` | 34 | EU/USA tourism +6, China −10. `PH_OVERTURISM` may flip toward higher-spend, lower-headcount. | Hotel SME in `CBI`/`PKT` pain if China was the volume. |
| `DIVERSIFY` | `ASEAN_FIRST` | 38 | ASEAN tourism +8, no camp lock. Soft-power stock +2 if `MCUL` performance is high. | Volume does not fully return. `tourismIndex` target −4 for 2 years. |
| `IGNORE` | `FORTRESS` | 28 | No deal. Tourism −12 once. | `MOTS` minister grudge. Recovery only through `softPowerStock`, which is slow. |

### 6.10 `GP_GREY_EXTRADITE` — SECURITY — deckWeight 1.0

**Gate:** `security.greyCapitalIndex ≥ 58` OR a frontier tension ≥ 55.  
**Squeeze:** USA, China, or ASEAN each want the compounds and the suspects. Pick whose process, or nobody's.

| option | posture | base | Lasting result | Dark |
|---|---|---|---|---|
| `HAND_TO_USA` | `OPEN_LIBERAL` | 34 | Grey −8. USA access +6. `trust` +2. | China access −6 if compounds were on their watch-list too. Border clan − if `BAAN_YAI` in the zone. |
| `HAND_TO_CHN` | `STATE_CAMP` | 34 | Grey −8. CHN access +6. | Watch-state prior + (`digitalClause`). Western `trust` in rule of law −2. |
| `ASEAN_JOINT` | `ASEAN_FIRST` | 40 | Grey −5. ASEAN +8. No extradition residue. | Smaller grey drop. A 0.3 chance the crackdown is cosmetic: grey back +3 in 6 months, scar `SC_GREY_HUB` if a tourism province was the locus. |
| `SOVEREIGN_REFUSE` | `FORTRESS` | 32 | No grey drop. `national` provinces approval +2. | Tourism advisory risk: queue `GP_TOURISM_LEVER` as follow-on if not fired. Grey keeps rising on the existing `10` formula. |

### 6.11 `GP_ENERGY_CHOKE` — RESOURCE — deckWeight 0.95

**Gate:** `oilPriceUsd ≥ 95` OR `clusters.energyFundDebtB ≥ 140` OR `ftRateBaht ≥ 4.6`.  
**Squeeze:** ME supply plus a great power that insures or blocks tankers.

| option | posture | base | Lasting result | Dark |
|---|---|---|---|---|
| `ME_CONTRACT` | `ENERGY_CLIENT` | 40 | §4.3 energy package. Oil −8 once. | Foreign vote follows the insurer. If that insurer is USA, access USA +6 and CHN −4 on top. If the insurer is not in a camp, only ME moves. |
| `JOIN_BUYERS_CLUB` | `OPEN_LIBERAL` | 34 | US/EU/JP access +6. Oil −3 only. Carbon lobby +4. | More expensive than the ME contract. Industry Ft still tight. |
| `STATE_OIL_CHANNEL` | `STATE_CAMP` | 34 | CHN or RUS channel: `RUS` vendor +5, oil −5, ME access +4. | Sanctions risk flag `soldDualUse` if USA relation already < 50. |
| `SUBSIDIZE_ALONE` | `HEDGE` | 36 | No patron. `energyFundDebtB` +25 (existing clamp). Approval +2 short. | `PH_SUBSIDY_TRAP` / `SC_SUBSIDY_TRAP` posterior up. The middle path that buys time with fiscal scar. |

### 6.12 `GP_DIGITAL_SPLIT` — SECURITY — deckWeight 1.0

**Gate:** `evolution.stocks.stateDigital ≥ 40` OR cloud / 6G megaproject completed OR cyber shield ≥ 50 (read module `20` if present; if the field name differs, use whatever `20` already stores — do not invent a parallel cyber model).  
**Squeeze:** ban the other camp's stack, or accept a national network.

| option | posture | base | Lasting result | Dark |
|---|---|---|---|---|
| `WESTERN_STACK` | `OPEN_LIBERAL` | 36 | `stateDigital` +4. Glass prior +. China apps narrative: tourism payment friction, China access −6. | `PH_DATA_CENTER_HOG` up. SME platforms that used the other stack: approval −. |
| `STATE_STACK` | `STATE_CAMP` | 36 | `stateDigital` +4. `digitalClause` on. Watch prior +. | `PH_CYBER_TO_WATCH` up, `PH_CYBER_INDUSTRY` down unless `glass ≥ watch`. |
| `THAI_SOVEREIGN_NET` | `FORTRESS` | 30 | `stateDigital` +2 only if MDES competence ≥ 65, else +0 and debt +0.2. | The other "สายอื่น": expensive, slow, neither camp's cloud. `tfp` digital does not jump. |
| `REFUSE_BAN` | `HEDGE` | 40 | No ban. Both access −3. | `dualUse` flag. Split-stack firms pay compliance twice: one TECH margin −3. |

### 6.13 `GP_MEKONG_WATER` — RESOURCE — deckWeight 0.8

**Gate:** `MP_MEKONG_WATER_GRID` is active or completed, OR `climate.droughtIndex ≥ 8` in a year when Isan drought season has fired.  
**Squeeze:** upstream finance and data versus downstream neighbors.

| option | posture | base | Lasting result | Dark |
|---|---|---|---|---|
| `UPSTREAM_DEAL` | `STATE_CAMP` | 36 | Drought mitigation stays (module `15`). `externalLeverage` on CHN + as in strata. Agri export China +4. | `PH_MEKONG_LEVERAGE` and `PH_CITY_VS_RICE` posteriors up. ASEAN relation −6. |
| `DOWNSTREAM_PACT` | `ASEAN_FIRST` | 40 | ASEAN +10. No China leverage flag. Drought project, if any, loses the China financing bias. | Less water security if the mega was the only plan: `agriResilience` −3 when drought index is high that year. |
| `NATIONAL_RESERVOIR` | `FORTRESS` | 32 | No foreign lever. Small `agriResilience` +2. Debt +0.3. | Slow. Does not beat a severe drought year. |
| `HEDGE_TECH` | `HEDGE` | 34 | Data-sharing only. Leverage +2, not +10. ASEAN −2, CHN +2. | Nobody is satisfied. The water politics flag stays off. |

### 6.14 `GP_NEIGHBOR_RECOGNIZE` — SECURITY — deckWeight 0.7

**Gate:** `ASEAN` relation ≤ 50 OR a frontier tension ≥ 65.  
**Squeeze:** a neighbor breaks. Camps recognize different authorities. Thailand is asked to recognize one, close the border, or host talks. Not a Thai coup. Do not model a Thai military takeover here.

| option | posture | base | Lasting result | Dark |
|---|---|---|---|---|
| `RECOGNIZE_INCUMBENT` | `ASEAN_FIRST` | 38 | ASEAN +4. Border trade −6 for 12 months then +2 if tension falls. | Refuge pressure: frontier province `unrest` +4, `popFlow` tiny inward skillBias −0.2 (low-skill service), national pop cap still holds. |
| `RECOGNIZE_WITH_US` | `OPEN_LIBERAL` | 32 | USA +8, ASEAN −4. | Border clan loser. Anti-foreign protest if `national` cabinet is high: you already scored that. |
| `RECOGNIZE_WITH_CN` | `STATE_CAMP` | 32 | CHN +8, USA −6. | Same border pain, different patron. |
| `TALKS_ONLY` | `HEDGE` | 42 | No recognition residue. Tension −3. | 0.25 chance talks fail: tension +6, follow-on `GP_WAR_FRONTIER` **only if** that card is still unfired in the deck. Do not invent a war the deck excluded. |

### 6.15 Follow-on only: `GP_COURTSHIP` — ECONOMIC — not in the birth deck

Queued when a crisis was refused or strictly neutral and the **rival** of that crisis has relation ≥ 55. Earliest fire: 6 months later. One follow-on slot.

| option | posture | base | Result |
|---|---|---|---|
| `ACCEPT_COURTSHIP` | the rival's camp | 36 | Flip rules §4.4 apply. The rival becomes patron. |
| `DECLINE` | keep current | 40 | Rival access −4. No second courtship for 5 years. |

This is how a world that refused a war gets an economic handshake later, or doesn't.

---

## 7. War clock (limited on purpose)

If `war.status` becomes `BELLIGERENT`:

- Duration `evoRng.int(8, 18)` months, or `6–12` for frontier-only.
- Each month while active: `casualtyIndex += 8` (maritime/coalition) or `+4` (frontier), clamp 0..100. `readiness` −1.5 from wear and +0 if a procure happens in `19`. `tourismTarget` penalty stays. Debt +0.15 per month. `youth` approval −1.5. If PM `national` ideology > 20, `overallApproval` −0.4 instead of −1.5 (the country is split; do not move only one number — move youth **and** a small national bump on provinces with `clan.power > 60`: `approval +1`).
- `evolution.emergencyMonths += 1` each war month. That feeds `PH_EMERGENCY_NORMAL` and `PH_WATCH_STATE`. Do not auto-call `proclaimEmergencyDecree`; the existing defense AI may do that on its own. If it does during a war, chronicle links them.
- End: write residue `RS_WAR_EXIT`. `casualtyIndex` never fully resets; it decays 2 per year. While it is above 30, `FORTRESS` and veteran-style welfare bills get +4 baseScore (add that hook only in `04` if you touch bills; otherwise store flag `veteranMood` and let group `elderly`/`labor` approval sit +2 permanent via a one-time share-neutral approval bump).
- `lock` after a belligerent war is at least 70 for 10 years. `HEDGE` options in later crises take −10 baseScore during that window.
- Do not remove population. Do not add foreign provinces. Do not run battles.

`NONBELLIGERENT` has no casualty clock. It has a 5-year `basePolitics` or passage flag and the rival trade hit in the option row.

`NEUTRAL_DECLARED` ends the same month. The only scar is economic (violated neutrality) or the missed protection.

---

## 8. How this hits strata phenotypes

Do not duplicate those systems. Set flags and access; let posteriors move.

| After this choice | Phenotype that should get more likely | Phenotype that should get less likely |
|---|---|---|
| `OPEN_LIBERAL` + high `tfp` | `PH_CBAM_ADAPT`, `PH_FDI_GREENFIELD`, `PH_SUPPLIER_WEB`, `PH_GLASS_STATE` | `PH_CBAM_LOSS` |
| `OPEN_LIBERAL` + low `skill` | `PH_DATA_CENTER_HOG`, `PH_ASSEMBLY_ENCLAVE` | `PH_SUPPLIER_WEB` |
| `STATE_CAMP` + high `skill` | `PH_SUPPLIER_WEB` (China-linked), `PH_FOOD_FUNCTIONAL` | `PH_CBAM_ADAPT` |
| `STATE_CAMP` + low `skill` | `PH_ASSEMBLY_ENCLAVE`, `PH_INFORMAL_DEEPEN`, `PH_WATCH_STATE` if `digitalClause` | `PH_GLASS_STATE` |
| `FORTRESS` | `PH_BORDER_SECURITY_LOCK`, `PH_EMERGENCY_NORMAL` | `PH_OVERTURISM`, `PH_FDI_GREENFIELD` |
| `ASEAN_FIRST` | `PH_BORDER_GATEWAY`, `PH_FORMALIZE` if grey option was joint | `PH_VENDOR_LOCK` |
| `MERCANTILE` | `PH_FDI_HOT`, `PH_REALESTATE_ABSORB`, `PH_TWO_SPEED` | `PH_GLASS_STATE` |
| `ENERGY_CLIENT` | `PH_GAS_BRIDGE_LOCK`, `PH_SUBSIDY` path | `PH_PROSUMER_GRID` |
| Belligerent war | `PH_TRUST_COLLAPSE` or `PH_EMERGENCY_NORMAL` | cheap `HEDGE` for 10 years |
| Violated neutrality | `PH_FDI_HOT` down, sanctions scar | both greenfield and China-rail |
| Ghost project after `CN_FINANCE` | scar text upgrades, `PH_GHOST_PROJECT` | further `STATE_CAMP` lock (access CHN −8) |

---

## 9. Observer UI

No 16th `.nav-btn`.

Inside the strata sub-tab `เทียบปี 2569`, add a block **มติขั้วมหาอำนาจ**:

- Current `posture` as `labelTh`, patron, rival, `lock`, war status, `sanctionsFrom`.
- Deck: five cards, Thai names, state `ยังไม่เกิด / เกิดแล้ว / ประตูยังไม่เปิด`. The observer must see that **this world did not contain** the other crises. That is the point.
- Last decision: option taken, option rejected (second score), one dark sentence.
- Access six numbers vs the 2569 baseline (all zero). A sparkline is unnecessary; six signed integers are enough.

Empty copy, before any fire:

`สำรับความกดดันของโลกนี้มี 5 ใบ ยังไม่มีใบไหนถึงเงื่อนไข`

Edit Hub only:

| labelTh | call |
|---|---|
| เปิดวิกฤตขั้ว (ทดลอง) | `Pressure.debugFire(world, crisisId)` even if not in deck |
| บังคับมติ (ทดลอง) | `Pressure.debugChoose(world, crisisId, optionId)` skip Mind |
| ล้างสภาพขั้ว (ทดลอง) | reset `alignment` to hedge zeros; do not reset the deck |

---

## 10. Tests

| # | Pass |
|---|---|
| G1 | Two seeds can produce different `deck` arrays. A crisis absent from the deck does not fire across 20 years unless queued as the one follow-on. |
| G2 | A seed whose deck has no `KINETIC` id never sets `war.status` to `BELLIGERENT`. |
| G3 | After `OPEN_LIBERAL`, relation anchors: USA target > 68, CHN target < 68, and a 10-year run does not pull both back to 68 while lock > 40. |
| G4 | After `STATE_CAMP` with low skill, `linkage` does not rise. With high skill, it can. |
| G5 | Same crisis, two Mind fixtures (market/reformer vs welfare/state), choose different options. Party id swapped with Mind held constant does not change the choice. |
| G6 | `TAKE_BOTH` leaves both patrons' access lower within 12 months than `TAKE_RAIL` leaves China's. |
| G7 | Third `QUIET_NONENFORCE` applies half sanctions. |
| G8 | `STRICT_NEUTRAL` with a mixed arsenal (one USA kit and one CHN kit already in `arsenal`) sets a both-sides penalty. |
| G9 | Belligerent war never changes province count, never drops a `popK` below its floor via casualties, ends by `untilTick`, leaves `casualtyIndex > 0`. |
| G10 | Flip from `STATE_CAMP` to `OPEN_LIBERAL` at lock ≥ 40 sets `sanctionsFrom = CHN` and does not delete arsenal. |
| G11 | `GP_NEIGHBOR_RECOGNIZE` failed talks do not enqueue `GP_WAR_FRONTIER` if that id was not in the deck. |
| G12 | Forked RNG: pressure rolls do not move `world.rngState`. |
| G13 | Soak: 0 NaN, blocs stay inside 20–94, `firedCount ≤ 8`, no second active crisis. |
| G14 | Old save without `pressure` gets a deck rolled **once** on first load from `world.seed`, not from the clock, so reload is stable. |

---

## 11. Patch cut

Ship with **v1.2** if strata stocks exist, else the first patch after `21` is in.

Minimum slice inside that patch:

1. State, deck, fire gate, one crisis end-to-end: `GP_RAIL_OR_PORT` (economic handshake, four options).
2. `08` anchor patch (§4.1–4.2).
3. Residue + UI block.
4. Then `GP_WAR_MARITIME` and `GP_SANCTIONS_SECONDARY` so a kinetic world and a sanction world exist in the catalog even if a given seed draws neither.
5. Remaining catalog rows are data. Do not special-case them in `stepMonthly`.

`EXTERNAL_EVENTS` in `08` stay. They are weather. Pressure is the storm that asks for a decision.

---

## 12. Rejections

- A player popup "choose USA or China" on the main screen.
- A seventh country, a scripted ideology path, or a party buff for "the liberal party".
- Deleting mean-reversion. Move the target.
- A full war simulator, occupation, or population purge.
- Treating `STATE_CAMP` as morally bad or `OPEN_LIBERAL` as morally good in the numbers. Both need a dark column that actually runs.
- Firing every crisis in every world.
- Using `Math.random()` or the main `rngState` for the deck.
- English chronicle lines.

---

## 13. Glossary

| Term | Means |
|---|---|
| Deck | Five crisis ids rolled at birth. The rest of the catalog does not exist in that world. |
| Gate | A condition that must be true before a deck card can fire. |
| Posture | The lasting line: hedge, liberal order, state camp, fortress, ASEAN, mercantile, energy client. |
| Access | Per-bloc addend that moves the relation anchor and the FDI/export/tourism targets. |
| Lock | How costly it is to switch posture. Wars raise it. Hedges keep it low until the third evasion. |
| Follow-on | One extra crisis queued by a choice. Cannot smuggle in a war the deck excluded. |
| Kinetic | Occupies the single war/base slot in the deck. |
| Dark | The cost that runs on the option you took, not only on failure. |
