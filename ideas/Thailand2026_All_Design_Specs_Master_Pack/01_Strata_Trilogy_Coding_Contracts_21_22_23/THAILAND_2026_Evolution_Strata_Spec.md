# THAILAND 2026 — Strata Spec
## Irreversible National Evolution (engine contract for v1.1.0+)

**Audience:** the coding agent implementing `src/engine/21_evolution_strata.js` and the observer sub-tab.  
**Language:** English identifiers, Thai player-facing strings.  
**Status:** design contract. Do not invent a parallel country. Wire only into symbols that already exist in v1.0.0.  
**Not a tech tree.** Phenotypes are weighted hypotheses. No player picks a node. No party has a hidden buff.

This document is the implementation contract. If a later idea needs a new effect verb, add the verb to the ops list in §5. Do not special-case a story inside `stepMonthly`.

---

## 0. What is broken, in code

The country already compounds a scalar. `economy.gdpTrillionThb` grows with `gdpGrowthPct / 1200` every month (`06_economy_set_sme.js`). What does not change is **identity**. Rates and shares are pulled back toward the 2026 start.

| Existing symbol | File | Why the world looks the same in year 30 |
|---|---|---|
| `development.infra/industry/education/health/climate` | `06` `stepEconomyMonthly` | `dynDecay` subtracts ~0.26/month at 55, more above 68. Annual budget only adds `devInfra +1.2`. Axes breathe in a band. They are used as both "this year's effort" and "what the country is". |
| `provinces[i].baseGppShare` | `06` | `nextGpp = nextGpp * 0.985 + anchor * 0.015`. A local shock half-dies in ~4 years. Megaproject completion does `baseGppShare *= 1.035` once, then renormalizes. |
| `provinces[i].econType`, `popK`, `seats` | `02_thailand_geo_77.js`, written once in `09` `createWorld` | Never rewritten. Constituencies are born as `400` and stay that map. |
| `economy.corporations[]` length 22, `sectorId` | `06` `generateCorporations` | `fairPrice` scales with nominal GDP. No exit, no new line, no R&D. CEO `Mind` only moves `govContractBoost` / `scandalPenalty`, which decay in days (`*= 0.88 / 0.90`). |
| `clusters.eecIndex`, crop `health`, SOE `profitB`, `softPowerIndex` | `11` | AR(1) toward a 2026-like target. `softPowerIndex` decays toward 58. SOE profit blends back to `SOE_TEMPLATE[i].baseProfitB`. |
| `clusters.agingWorkforceStrain` | `11` | The only intentional ratchet (`+0.17/month`, mitigation ≤ 0.11). It is only a GDP drag, not a cohort. |
| `policyRegimes.*` | `18` | Discrete and persistent, but reversible next month. Effects are flow offsets (`growthOffset`, `ftOffset`, `agingRelief`). |
| `constitution.amendmentHistory` | `04` / `16` | True irreversible record, cap 24. Does not retag provinces or firms. |
| `megaprojects.completed`, `structuralGdpBoost` | `15` | Irreversible but capped (`structuralGdpBoost ≤ 0.85`). `megaprojects.cancelled` is initialized and never written. Failure leaves no scar. |
| `society.groups[].sharePct` | `07` template | Frozen: farmer 20, labor 20, elderly 19, middle 14, sme 11, youth 11, bureaucrat 3, tycoon 2. |
| `setHistory` and sibling histories | `06` | 160 points then `shift()` (~6.5 years). Observer cannot see a 30-year structural story. |
| `pmHallOfFame` | `20` | Epithets on people, cap 25. Not a national era. |
| `publicDebtPct` fiscal anchor | `06` | `(64 - publicDebtPct) * 0.015` rubber-bands the debt ratio. |

**Invariant to protect while fixing this:** 77 real province ids, constituency sum `400`, party-list `100`, senate `200`, ministries `20`, zero `Math.random()`, zero `NaN`, observer-first, fictional names, one `index.html`, seeded RNG.

**Do not "fix" identity by deleting mean-reversion.** Flow variables should keep breathing. Add a second layer that mean-reversion is not allowed to eat.

---

## 1. Expert requirements (what the engine must be able to reach)

These are not flavors. Each row is a real-world mechanism that this save file can already almost express, and currently cannot **keep**. The phenotype ids in §7 are the content. The primitives in §4–§6 are what you code.

### 1.1 Development economics

| ID | Mechanism | What it looks like in this sim | Primitive required |
|---|---|---|---|
| E1 | Structural transformation vs premature deindustrialization (Kuznets / Rodrik) | Sector mix of the 22 SET names changes, or services/tourism/property gain weight before industry `stock` rises | `corpRetag`, national `sectorWeight` derived from corps, stock `tfp` separate from `development.industry` |
| E2 | Enclave FDI vs linkage-deepening | `external.fdiIndex` can stay high while domestic supplier stock stays low (assembly), or the reverse | stock `fdiQuality` and `linkage` independent of `fdiIndex` |
| E3 | Middle-income trap as low TFP, not low GDP level | GDP level up, `tfp` flat, growth still mean-reverts | stock `tfp`; growth offset from `tfp` capped small |
| E4 | Zombie firms (Caballero) vs creative destruction | A corp `status: DISTRESSED` kept alive by bank margin and low `policyRatePct`, or allowed to stay distressed and free a line | `corpStatus`; bank sector margin feeds zombie stock |
| E5 | Hysteresis (Blanchard–Summers) | A ruined venture raises a floor on `unemploymentPct` or a ceiling on `smeHealth` that flow equilibrium only slowly eats | `setFloor` / `setCeiling` ops, not permanent +GDP |
| E6 | Debt overhang, two-speed macro | Exports and SET up while `householdDebtPct` pins domestic demand. Already partly true. Must be allowed to **widen**, not only oscillate | stock `twoSpeed` |
| E7 | Baumol / real-estate absorption | `PROP` margins and BKK `gpp` rise, `tfp` does not | phenotype weight, not a new ministry |
| E8 | Dutch disease (tourism or hot FDI) | Tourism hubs up, agri labor share down, a competitiveness stock worse | stock `competitiveness` (there is **no FX rate** in v1.0.0 — do not add a full FX model) |
| E9 | Policy complementarity (Milgrom–Roberts) | Vocational human-capital stock makes a battery line commit as industry; its absence mutates the same venture into assembly or a power-hungry data center | soft dot-product, never a hard prerequisite |
| E10 | Just-enough industrial policy failure | Moonshot venture with high glory / low competence burns fiscal stock and leaves a scar. Diffusion venture with a technocrat and long dwell raises `tfp` without a ribbon | two phenotype families, one spark function |
| E11 | CBAM-style external lock | `carbonPricing` dwell plus export exposure either raises `competitiveness` (adapted) or scars export crops/industry | dwell counter on `policyRegimes.carbonPricing` |
| E12 | Tariff wall freezes productivity | `tradeTariffMode: PROTECTIVE` raises `smeHealth` flow (already in `18`) and, if dwell is long, lowers `tfp` stock | dwell → stock, not a bigger flow offset |
| E13 | Demographic tax vs silver industry | `agingWorkforceStrain` keeps rising, but a late phenotype can turn part of it into demand (care, health private lines) without erasing the tax | cohort pipe + phenotype; do not zero the aging ratchet |
| E14 | Automation, routine-biased change | Labor share stable in headcount politics, wage/approval split inside `labor` | subshare split (§8), not a second country |
| E15 | Brain drain vs brain circulation | Same education stock, two exits: permanent loss vs remote-services residue that still needs housing and politics | two phenotypes, one stock `skill` |

### 1.2 Political economy and comparative politics

| ID | Mechanism | What it looks like here | Primitive |
|---|---|---|---|
| P1 | Critical juncture, not a menu (Kingdon window) | Commit chance is high only when momentum is high **and** fragility is low (post-crisis calm, long-lived minister). Stocks still accumulate outside the window | resolve formula §6 |
| P2 | Increasing returns / lock-in (Pierson) | After commit, a defender bloc fights reversal. Grid deregulation is a regime switch today; after prosumer residue it must be politically expensive to switch back | `defenderBind` + `regimeBias` |
| P3 | Veto players (Tsebelis) | SOE CEO, clan, tycoon subshare, senate group, watchdog, or faction can add `fragility`. They do not get a magic cancel button unless ruin conditions trip | fragility channels §6 |
| P4 | Short-termism from the 8-year PM clock | `parliament.pmTermsDays` near `constitution.pmTermLimitYears * 365` raises venture fragility | read existing field; do not add a new term system |
| P5 | Cabinet churn kills multi-year bets | Minister `npcId` change on the lead ministry adds fragility and can drop momentum | track `venture.leadNpcId` |
| P6 | Policy creates its own constituency | Every committed residue binds at least one defender and one loser. Losers can become a new protest repertoire or a share shift | `defender` / `loser` records |
| P7 | Clientelism vs programmatic capacity | `clan.power` can ratchet up (local capture) or down (programmatic residue). No party id is clientelist by label. `BAAN_YAI` preset and `clan.power` are the inputs | stock `clientelism` provincial |
| P8 | Bureaucratic autonomy, two faces | High `BUREAUCRAT` competence + low cabinet churn **stabilizes** incubation (momentum) or **stalls** reform (fragility) depending on `reformDrive` vs `caution` | both signs legal inside weights |
| P9 | Judicialization | High watchdog integrity + court stock makes EIA/expropriation ventures more likely to mutate or stall, and raises trust stock | read `corruption.transparencyIndex`, watchdog chief `Mind` |
| P10 | Democratic erosion without a scripted coup | `authority` ideology + security crisis + cyber module can commit a watch-state residue. A reformer coalition can commit a glass-state residue from the **same** digital-capacity stock | one stock `stateDigital`, two phenotypes |
| P11 | Emergency normalization | Repeated `proclaimEmergencyDecree` (module `19`) leaves a scar even after the decree ends | count on existing defense/emergency path; if the counter does not exist, add `evolution.emergencyMonths` only |
| P12 | Decentralization paradox | `LOCAL_DECENTRAL` dwell raises provincial `fiscalRoom` which then diverges: some provinces take off, some capture | provincial stocks, not one national buff |
| P13 | Census conflict | Seat math can be fair and still cause a political crisis because losers are real provinces and clans | `markSeatDirty` + chronicle + temporary unrest, algorithm stays symmetric |
| P14 | Cleavage drift (not a new ideology6) | Group `sharePct` and optional subshares move. Parties compete for the new weights through existing ideology distance. Do not add a party buff | §8 |
| P15 | Protest repertoire change | `society.activeProtests` already exist. A residue may set `protestStyle` on future protests spawned by `07`. Do not spawn a new protest system | tag field only |
| P16 | Senate occupational drift | `parliament.senateGroups[].seats` stay sum 200. A census year may nudge a few seats between occupational groups using the same shares as citizen groups | small, rare, sum-preserving |
| P17 | Coalition MOU fragility | Module `17` already tracks promises. A venture whose lead party is in government and whose promise grade is failing gets fragility. Do not read party name | hook `FactionsPromises` if the promise map exists; else skip |
| P18 | Symmetry | Any preset can lead any phenotype. A `TYCOON` energy minister can block prosumer transition; a `TYCOON` tech CEO can spark it. Weights use traits and sector, never `party.id` whitelist | tests in §12 |

### 1.3 Urban, demographic, climate, energy

| ID | Mechanism | Primitive |
|---|---|---|
| U1 | Agglomeration and secondary-city takeoff (Krugman). One or two provinces pull away. Not all "poor" provinces rise together | provincial `pull` stock; winner-take-most noise from forked RNG |
| U2 | Shrinking places. Out-migration + aging cuts `popK`, later seats, then a service spiral | conserve national `popK` except annual vital rates |
| U3 | Corridor vs bypassed town on the same megaproject `routeProvs` | overlay can be win or scar per province, not one buff for the whole route |
| U4 | Ghost infrastructure. Cancelled or stalled megaproject writes `megaprojects.cancelled` and a scar. Sunk debt is not refunded | fix the dead `cancelled` array |
| U5 | Housing cost disease in `BKK` can push `middle` outward and flip later electoral geography without a party buff | `popFlow` + `markSeatDirty` |
| U6 | Cohort lag 8–15 years. `development.education` / `health` are flows. They integrate into stocks that land in `cohortPipe[year+12]` | §4.5 |
| U7 | Fertility is an outcome, not a button. Housing stress, insecurity, and education can nudge `birthPulse` slightly. No baby boom. Thailand-like low fertility stays the base | clamp annual national pop growth to a narrow band |
| U8 | Selective migration. Skill stock leaves, or low-skill service migration into BKK / tourist hubs | `popFlow` carries a `skillBias` |
| U9 | Permanent land or trust loss. Salinity, lost floodplain, collapsed media trust: ratchet, slow rebuild | hysteresis class `SCAR` |
| U10 | Grid lock-in. `SINGLE_BUYER` → `TPA_PILOT` → `FULL_DEREGULATED` already exists as a reversible switch. Residues make reversal costly and can strand `SOE_GRID` / `SOE_OIL` | `soeRegime` |
| U11 | Gas-bridge becomes the destination. A "transition" phenotype mutates into fossil lock if prosumer stock is weak | `mutateInto` |
| U12 | Data centers raise `ft` structural pressure even when the project is "tech" | dark cost on that phenotype, not a surprise |
| U13 | Mekong water grid (existing `MP_MEKONG_WATER_GRID`) creates external leverage on a bloc, not free drought immunity | `externalLeverage` |
| U14 | Burn ban without income replacement vs burn ban with crop substitution. Same bill `CLEAN_AIR_ACT`, two phenotypes | weights on agri income stock |
| U15 | Climate maladaptation. Floodwall (`MP_CHAOPHRAYA_FLOODWALL`) cuts `floodSeverity` (already) and can raise moral hazard / asset concentration in the basin | dark cost |
| U16 | Grey-capital capture of a tourism hub (`security.greyCapitalIndex` already drives a tourism penalty in `11`) can become a **sticky identity**, not a one-month index dip | provincial residue |

### 1.4 What the experts jointly forbid

1. No tech tree, no era script, no "Thailand becomes Korea" flag.
2. No new top-level nav button. v1.0.0 locks **15** `.nav-btn`. Add a chronicle sub-tab only.
3. No full OLG microsimulation, no FX order book, no per-citizen agents. Sufficient statistics only.
4. Do not let structural offsets lift `gdpGrowthPct` target by more than **±0.60** combined. Identity changes; the growth ceiling barely moves. This keeps the 20-year soak from exploding.
5. Do not consume `world.rngState` inside the evolution step. Fork a sub-RNG (§6.1) or every old test stops being bit-stable even when evolution effects are zero.
6. Failure must write state. A venture that dies as a no-op is a bug.
7. Dark costs ship **on commit**, not only on ruin. Successful battery lines still displace old labor. Successful glass-state still hurts incumbent tycoons.

---

## 2. Three speeds

```
FLOW     existing monthly AR(1): dev.*, eecIndex, ftRate, approvals, SET, debt ratio
STOCK    slow integrals in world.evolution.stocks and provinces[i].evo
RESIDUE  rare crystallized records. These change labels, locks, scars, shares
```

Rule: `dynDecay` may touch FLOW only. A megaproject that today does `development.infra += 3.2` must also, or instead, add a STOCK bump. The +3.2 may stay as FLOW (it will be eaten). The STOCK bump is the memory.

`policyRegimes` stay the legal switch. Stocks and residues are the political-economic memory of how long the switch stayed on and who was hurt.

---

## 3. Module placement

New file: `src/engine/21_evolution_strata.js`  
Namespace: `TH26.Evolution`  
Call site: `09` `stepDay`, calendar-month block, **after** `Megaprojects.stepMonthly` and `Sovereign.stepMonthly`, **before** the function returns. Guard with `if (TH26.Evolution)`.

Also hook, without moving their RNG calls:

- `createWorld`: `TH26.Evolution.snapshotBaseline(world)` at the end.
- `deserializeWorld`: `TH26.Evolution.ensureState(world)` so old 1.0.0 saves boot with empty evolution, not a retroactive miracle. Do not backfill 20 years of residues on load.
- `15` `completeMegaproject` and the new cancel path: `TH26.Evolution.onMegaproject(world, proj, 'completed'|'cancelled'|'stalled')` if present. Keep existing numeric effects so v1.0 tests that still assert them keep passing until those tests are intentionally retargeted.
- `18` `setPolicyRegime`: no change required if evolution reads `policyRegimes` itself and counts dwell.
- `04` bill pass: evolution reads `parliament.recentBills`. Do not duplicate bill effects.

Version bump: world save `version` must become `1.1.0` when the module ships. Old saves sanitize forward.

---

## 4. State schema

`world.evolution` is one object. Caps are hard. If a push exceeds a cap, drop the oldest **non-scar** residue first; never drop an active scar silently — fold it into a single `scarSummary` count.

```js
world.evolution = {
  v: 1,
  baseline: { /* frozen at tick 0, see §4.1 */ },
  stocks: { /* national, §4.2 */ },
  dwell: { /* months the current regime option has been on */ },
  ventures: [],          // max 4
  residues: [],          // max 48
  scars: [],             // max 32, also mirrored as residues with status 'ruined' when useful
  chapters: [],          // max 12
  cohortPipe: [],        // length 16, §4.5
  firms: [],             // side ledger, max 8; SET array stays length 22 in v1.1
  groupsExtra: [],       // max 2 emergent citizen groups
  emergencyMonths: 0,
  lastCensusYear: 2026,
  seatDirty: false,
  protestStyle: null,    // short string id or null
  growthOffset: 0,       // derived each month, clamp ±0.60, fed into targetGrowth
  flags: {}              // boolean locks, e.g. gridReversalCostly
};
```

Provincial extension, only these fields, added in `ensureState` for all 77:

```js
pr.evo = {
  overlay: null,         // string id or null
  overlaySinceTick: 0,
  scar: null,            // string id or null
  pull: 0,               // 0..100 agglomeration
  clientelism: 0,        // seeded from clan.power once, then stock
  fiscalRoom: 0,
  skillBias: 0,          // migration selectivity, -1..1
  popDeltaK: 0           // running delta; pr.popK itself moves, national sum conserved
};
```

Corp extension:

```js
c.evo = {
  lineId: c.sectorId,    // starts equal to sectorId; phenotype may change lineId and even sectorId
  status: 'ACTIVE',      // ACTIVE | DISTRESSED | MUTATED | ZOMBIE
  rdMomentum: 0
};
```

Do **not** add these by spreading giant histories onto every NPC.

### 4.1 `baseline` (write once)

Store numbers and ids, not object references:

- `tick0DateTh`, `gdpTrillionThb`, `publicDebtPct`, `householdDebtPct`, `agingWorkforceStrain`
- `policyRegimes` copy of the eight keys
- `sectorWeight`: map of 8 `CORP_SECTORS` ids → count of corps (usually 22/8 pattern, not always even if generation changes)
- `groupShare`: the eight `sharePct`
- `provinces`: `{ id, popK, seats, econType, gppShare }` for 77
- `gridAccessMode`, `ftRateBaht`

Never update `baseline` after snapshot. Observer UI diffs against it.

### 4.2 National stocks (0–100 unless noted)

Initialize from the live world at snapshot so a rich seed does not start at a fake 50. Then they move slowly.

| Stock | Seed from | Moves when | Hysteresis |
|---|---|---|---|
| `tfp` | `development.industry` and `education` | dwell of `EDU_TECH_REFORM`, technocrat months, corp R&D, **minus** long `PROTECTIVE` tariff, **minus** zombie share | slow both ways |
| `linkage` | `clusters.eecIndex` scaled | supplier-web phenotypes, enclave phenotypes (negative) | ratchet up easier than down |
| `fdiQuality` | 50 | greenfield phenotype vs hot-money phenotype; not a copy of `external.fdiIndex` | two-way |
| `competitiveness` | 50 | CBAM adapt, Dutch disease, tourism overshoot | two-way |
| `twoSpeed` | from `householdDebtPct - 80` | export boom while HH debt high | sticky while HH debt > 85 |
| `skill` | `development.education` | cohort pipe when it matures; brain drain reduces it | lag 8–15y |
| `healthStock` | `development.health` | `AGING_WELFARE`, MOPH competence | lag into aging and `elderly` share |
| `gridTransition` | 0 if `SINGLE_BUYER`, 40 if `TPA_PILOT`, 70 if `FULL_DEREGULATED` | dwell of grid mode, `MP_SMART_GRID_SOLAR`, `ENERGY_LIBERAL` | reversal costly after prosumer residue |
| `agriResilience` | mean crop health | water projects, burn-exit, climate-smart; land-loss scar ratchets down | scar ratchet |
| `stateDigital` | `MDES` relevant dev + cyber shield if module 20 present | cloud megaproject, cyber incidents, digital tax dwell | shared input to glass and watch |
| `glass` | `transparencyIndex` | `ANTI_CORRUPT_OPEN`, watchdog integrity, reformer dwell | two-way until residue |
| `watch` | 100 - media trust, plus security stress | cyber + `authority` + emergency months | two-way until residue |
| `informal` | `100 - smeHealth` * 0.4 + grey index * 0.2 | platform tax overshoot, watch-state, formalization phenotype | sticky |
| `softPowerStock` | `clusters.softPowerIndex` | MCUL / MOTS dwell + creative overlay. **Do not** replace the festival flow index | ratchet up; scandal can cut |
| `clientelismN` | mean `clan.power` | local capture vs programmatic residues | provincial stock is the real one; this is the national mean |
| `trust` | `society.media.mediaTrust` | glass residue up, watch residue and media capture down | collapse is a scar; rebuild ≤ 0.15/month |
| `birthPulse` | 50 | housing stress down, insecurity down; clamp so national pop does not boom | very slow |

Provincial `clientelism` seeds once: `clan.power` mapped into 0–100. After that, `clan.power` remains the **flow** the old modules read. When a residue commits, write both: stock and a small permanent nudge to `clan.power` (clamp 20–92, the range `createWorld` already uses).

### 4.3 Dwell

Every calendar month, for each key in `policyRegimes` (`vatRatePct`, `carbonPricing`, `tradeTariffMode`, `gridAccessMode`, `retirementAge`, `digitalPlatformTax`, `foreignLeaseYears`, `botMandate`):

- if value changed vs last month, set `dwell[key] = 1`
- else `dwell[key] += 1`

Also count months since these one-time bills were passed, if present in `recentBills` or a small set you record the first time you see them: `ENERGY_LIBERAL`, `ANTI_CORRUPT_OPEN`, `LOCAL_DECENTRAL`, `CLEAN_AIR_ACT`, `EDU_TECH_REFORM`.

Dwell is an input. It is not itself a phenotype.

### 4.4 Side ledger `firms` (v1.1 does not change SET length)

`economy.corporations.length` stays **22** through v1.1 so existing assertions hold. Mutations retag `sectorId` / `evo.lineId` / `evo.status` on those 22 objects.

`evolution.firms[]` records births and deaths as **narrative + weight** only:

```js
{ id, nameTh, sectorId, status: 'BORN'|'ABSORBED'|'DEAD', tick, hostCorpId }
```

In v1.2 a later patch may promote a `BORN` firm into the SET array inside a new length band (20–26) and update tests in the same patch. Do not do that in v1.1.

### 4.5 Cohort pipe

National, not 77×ages. Length 16. Each slot:

```js
{ skill, health, sizeIndex } // all ~50 at start, sizeIndex 50 means "normal cohort"
```

Each January (`tickToDateObj` month flips to 1):

1. Shift the pipe forward one year (index 0 is "enters the labor market this year").
2. Write a new slot at the far end (year +15) from this year's flows:
   - `skill` integrates `development.education` and MOE minister competence this year
   - `health` integrates `development.health`
3. The slot that exits into the present:
   - moves national `skill` stock
   - if `skill` is very low, adds fragility to industry ventures (lost cohort)
   - nudges `agingWorkforceStrain` by a **small** extra, positive or negative. Do not replace the existing `+0.17` ratchet in v1.1; add a ±0.05 modifier only. Larger coupling waits until v1.3 tests are ready.

Vital rates, once a year, national:

- `popK` sum across 77 changes by a clamp of about **-0.3% to +0.4%**. Default slightly negative or flat, consistent with a low `birthPulse`.
- Redistribute with `popFlow` separately; internal migration must sum to ~0.

### 4.6 Residues, scars, chapters

```js
residue = {
  id,                 // 'RS_' + tick + '_' + phenotypeId
  phenotypeId,
  status,             // committed | mutated | ruined | stalled
  tick, dateTh,
  locus,              // { kind: 'CORP'|'PROVINCE'|'CLUSTER'|'NATION'|'SOE', id }
  labelTh,
  darkTh,             // one sentence, the price
  stocksTouched,      // small map of deltas actually applied
  defender,           // { kind, id, axis } axis is an ideology6 key or a group id
  loser,
  chronicleSeq
}
```

Chapter (§9) is derived. Do not author chapter text as a quest line.

---

## 5. Op vocabulary (the only verbs)

Phenotype rows may only emit these ops. If a story needs a new verb, stop and add it here first.

| Op | Effect | Hard clamp |
|---|---|---|
| `stockDelta` | add to a national stock | per op ±8; result 0–100 |
| `stockFloor` / `stockCeil` | hysteresis | never raise a floor above 80 or drop a ceil below 20 in one op |
| `corpRetag` | set `evo.lineId`, optionally `sectorId`, `evo.status` | one corp per op; sector must be an existing `CORP_SECTORS` id |
| `corpRd` | add `evo.rdMomentum` | 0–100 |
| `provinceOverlay` | set `evo.overlay` | one province per op |
| `provinceScar` | set `evo.scar` | sticky; a new scar replaces only if severity is higher |
| `gppShareMul` | multiply `baseGppShare` then renormalize all 77 to sum 1 | factor in `[0.97, 1.06]` |
| `popFlow` | move `popK` between provinces | annual sum of absolute moves ≤ 0.4% of national pop; each province `popK` floor 80 |
| `nudgeClan` | add to `clan.power` | result in `[20, 92]` |
| `markSeatDirty` | set `evolution.seatDirty = true` | reapportion only at election start, §8.3 |
| `groupShareDelta` | add to `society.groups[].sharePct` | each op per group ±1.5; **deltas must sum to 0**; each group floor 0.5 |
| `spawnGroup` | add to `groupsExtra` and rescale all shares to sum 100 | max 2 extras ever; see §8.1 |
| `soeRegime` | set a string on `clusters.soes[i].evoRegime` | does not delete the SOE |
| `regimeBias` | add a lobby weight the next `18` regime decision should see | store on `evolution.flags.lobby[key][option]`; `18` must be patched to add that weight into `evaluateOptions` baseScore, symmetric, clamp ±12 |
| `externalLeverage` | add to one bloc's tension or relation if `08` already has a numeric relation field; if the only API is `TH26.getBlocRelation`, store leverage on `evolution.flags.blocLeverage[blocId]` and let `08` read it if you touch that file in the same patch | ±10 |
| `flowNudge` | one-shot add to an existing flow (`gdpGrowthPct`, `inflationPct`, `smeHealth`, `unemploymentPct`, `transparencyIndex`, `greyCapitalIndex`, `ftRateBaht`) | tiny: growth ±0.15, inflation ±0.2, sme ±3, unemp ±0.2, transparency ±2, grey ±3, Ft ±0.08 |
| `growthStock` | recompute `evolution.growthOffset` from stocks, not a permanent add | final offset clamp ±0.60 inside `targetGrowth` in `06` |
| `defenderBind` | fill residue.defender / loser | required on every committed or mutated residue |
| `chronicle` | `TH26.addChronicle` | severity `minor` / `major` / `headline` only |
| `flag` | boolean lock, e.g. `gridReversalCostly` | — |
| `style` | set `evolution.protestStyle` | one active style; new style overwrites |

`growthStock` formula, v1.1, keep it boring:

```
growthOffset = clamp(
    (tfp - 55) * 0.004
  + (linkage - 50) * 0.003
  + (competitiveness - 50) * 0.003
  - (twoSpeed - 40) * 0.002
  - (informal - 40) * 0.002
, -0.60, 0.60)
```

Add `growthOffset` inside the existing `targetGrowth` sum in `stepEconomyMonthly`. Do not change the `-4.2..5.8` clamp in v1.1.

---

## 6. Spark, incubate, resolve

### 6.1 Forked RNG

```js
function evoRng(world) {
  // DO NOT copy world.rngState in or out.
  const salt = (world.tick * 997) ^ (world.seed * 131);
  const rng = new TH26.SeededRNG(salt >>> 0);
  return rng;
}
```

Use this for phenotype draws and mutation coin-flips only. If `SeededRNG` signature differs, match `01_core_rng_bus.js` exactly. The point is isolation from `world.rngState`.

### 6.2 Monthly order inside `Evolution.stepMonthly`

1. `ensureState`
2. update dwell (§4.3)
3. integrate stocks from flows by tiny amounts (±0.4/month typical, see weights below). This is the "rain becomes silt" step, and it happens even with zero ventures.
4. age ventures: momentum, fragility, pressure vector
5. maybe spark one new venture if `ventures.length < 4`
6. resolve any venture that is due
7. January-only: cohort shift, vital rates, census check
8. derive `growthOffset`, overlays that expired do not exist (overlays do not expire)
9. chapter check (§9)
10. chronicle at most **one** evolution headline per month. Lesser beats become `minor` or are skipped. The chronicle cap in the core must not be flooded.

Stock integration examples (all clamp 0–100):

- `tfp += (development.education - 55) * 0.01 + (development.industry - 55) * 0.008` minus `0.05` if `tradeTariffMode == PROTECTIVE` and `dwell.tradeTariffMode > 24`
- `gridTransition` eases 0.3/month toward the regime's anchor (0 / 40 / 70), plus 0.4 if `ENERGY_LIBERAL` is on the books
- `stateDigital += 0.15` if cyber shield or cloud megaproject completed, else `+= (dwell of digital tax > 0 ? 0.05 : 0)`
- `trust` mean-reverts toward `mediaTrust` by 0.1 unless a trust scar floor exists

Keep v1.1 integration this small. Phenotype commits are the jumps.

### 6.3 Spark score

Once per month, score each **domain** in §7 (not each phenotype):

```
actor = best relevant NPC this month (minister of domain, else PM, else a CEO in the domain's sector)
facets = TH26.Mind.deriveFacets(actor)

spark =
    0.30 * (facets.competence / 100)
  + 0.20 * (actor.mind.traits.ambition / 100)
  + 0.15 * (actor.mind.traits.reformDrive / 100)
  + 0.20 * dwell01(domain)          // 0 at 0 months, 1 at 36+
  + 0.15 * crisis01(domain)         // domain-specific, 0..1
  + 0.15 * surplus01(domain)        // corp margin or SOE profit vs template
  - 0.20 * fragilityNow             // election, no-confidence, debt above ceiling
```

If `spark > 0.62` and `evoRng.chance(0.18)` and no active venture in that domain: open one.

Opening picks a phenotype **inside the domain** by softmax over posterior (§6.5) with temperature `0.35`. Store it as the venture's hypothesis. It can still mutate later.

Venture record:

```js
{
  id, domain, phenotypeId, tickStarted,
  locus, leadNpcId, leadMinistryId,
  momentum,          // 0..100 starts ~25
  fragility,         // 0..100 starts ~30
  months, maxMonths, // max 18..72 from phenotype
  pressure: {},      // running vector, keys are stock ids + 'crisis' + 'incumbent'
  status: 'open'
}
```

### 6.4 How momentum and fragility move (universal, not per story)

Momentum +1.5 to +4 when any of these happened since last month:

- lead NPC unchanged and `competence ≥ 65`
- a domain bill exists in `recentBills` this year
- a megaproject on the locus is in `CONSTRUCTION` or `COMPLETED`
- a complementary stock (phenotype row) is ≥ 60
- `govStability ≥ 60` and no active no-confidence

Fragility +2 to +8 when:

- lead ministry's minister npc id changed
- `election.active`
- `publicDebtPct >= constitutionalDebtCeilingPct` (default 70, or `constitution.constitutionalDebtCeilingPct`)
- lead ministry `scandalHeat > 38` (same threshold `15` already uses)
- `pmTermsDays` of current PM > 0.75 * term limit years * 365
- a veto actor's score is high (§6.6)
- `govStability < 45`

Momentum and fragility both decay 1 point on a quiet month so dead ventures do not sit at 99 forever.

### 6.5 Posterior and mutation

```
posterior(ph) =
    ph.prior
  + dot(ph.weights, normalizedStocksAndPressure)
  + sum(ph.complement, stocks) * 0.15
  - sum(ph.conflict, residuesPresent) * 0.20
```

At resolve, let `H` be the hypothesis and `B` the best posterior in the same domain.

- if `B.id != H.id` and `posterior(B) > posterior(H) + 0.08` → outcome `mutated` into `B`
- else if commit bar met → `committed` as `H`
- else if ruin bar met → `ruined`
- else if `months >= maxMonths` → `stalled` (still a scar, milder)

Commit bar: `months >= ph.minMonths` AND `momentum >= 68` AND `fragility <= 42`  
Ruin bar: `fragility >= 78` OR (`months >= minMonths` AND `momentum < 35` AND lead NPC changed ≥ 2 times)

Stalled op set is the phenotype's `onRuin` scaled by 0.5, and status `stalled`. Always write a residue. Always chronicle in Thai.

### 6.6 Veto actor score

Generic. Do not hardcode "energy tycoons always win".

```
veto = 0
if SOE in domain has CEO preset TYCOON or BUREAUCRAT and soe.profit would fall under this phenotype:
  veto += 0.3 * (ceo ambition / 100)
if a corp in the threatened sector has margin > 18 and CEO integrity < 55:
  veto += 0.2
if provincial clan.power > 70 and phenotype overlay threatens local cash (agri ban, anti-grey):
  veto += 0.2
if mean ideology of cabinet on the opposed axis (phenotype.vetoAxis) is beyond ±40 in the opposed direction:
  veto += 0.2
```

Veto adds fragility. It does not delete the venture. A high-competence, long-dwell technocrat can still commit through veto; that is the juncture.

### 6.7 Defender and loser (required)

Every phenotype row names:

- `defender`: who gains a reason to keep it (group id, SOE id, or sector id)
- `loser`: who gains a reason to fight it

`regimeBias` then makes the **next** autonomous regime roll in `18` slightly prefer the option that defends the residue. Cap ±12 to `baseScore`. A later government can still reverse a regime; it is just costlier, and reversal itself is a new spark with its own losers (policy feedback).

---

## 7. Phenotype catalog

**How to read a row.** `prior` is the softmax base, not a lock. `weights` are stock ids that raise posterior. `complement` stocks help commit as *this* id; if they are low, mutation into `mutateInto` is likely. `dark` always applies on commit and on mutate. `ruin` is the scar id from §7.8. Patch column: ship the row's data in that patch; the schema must accept all rows from v1.1 even if the catalog file only contains P1 rows at first.

Domains: `INDUSTRY`, `SPACE`, `DEMO`, `ENERGY`, `AGRI`, `STATE`, `CLEAVAGE`, `EXTERNAL`, `ORDER`, `SECURITY`.

### 7.1 INDUSTRY

| id | patch | locus | prior | weights ↑ | complement | mutateInto | dark on success | ruin scar | 3rd order |
|---|---|---|---|---|---|---|---|---|---|
| `PH_ASSEMBLY_ENCLAVE` | P1 | CORP in `AUTO_EV` or `TECH` | 0.16 | `fdiIndex` flow, `foreignLeaseYears` 50/99, low `linkage` | — | `PH_SUPPLIER_WEB` if `linkage≥60` | `gppShareMul` on EEC provs `1.03`; `linkage` −4; labor loser | `SC_WHITE_ELEPHANT` | seats later drift to EEC; domestic SME approval falls; growth offset stays small because `tfp` did not rise |
| `PH_SUPPLIER_WEB` | P2 | CLUSTER EEC | 0.10 | `linkage`, `tfp`, `EDU` dwell, MOIND competence | `skill` | `PH_ASSEMBLY_ENCLAVE` if `skill<40` | SME in `FOOD`/`AUTO_EV` margins up; incumbent family firms in low-skill lines distressed | `SC_HALF_BUILT_PARK` | a real industrial class; `labor` subshare `industrial` rises; clientelism in that province can fall |
| `PH_BATTERY_LINE` | P1 | CORP `AUTO_EV` | 0.12 | `rdMomentum`, `eecIndex`, `gridTransition`, MHESI/MOIND competence | `skill`, `gridTransition` | `PH_DATA_CENTER_HOG` if `gridTransition<35` | old ICE-like line inside same sector loses margin; `labor` loser in non-EEC auto provinces if any; Ft **dark** `+0.04` structural via `clusters.structuralFtOffset` clamp | `SC_RD_BURN` | if skill pipe is empty 12y later, enclave mutation of the *next* venture becomes more likely (`conflict` on `tfp`) |
| `PH_DATA_CENTER_HOG` | P1 | CORP `TECH` | 0.10 | `stateDigital`, FDI, low grid | — | `PH_BATTERY_LINE` if grid and skill high | `structuralFtOffset` +0.10; `SOE_GRID` regime `STRAINED`; middle-class loser (bills) | `SC_POWER_SCANDAL` | energy politics flips for a decade; prosumer phenotype gets a higher prior |
| `PH_FOOD_FUNCTIONAL` | P2 | CORP `FOOD` | 0.08 | export index, `agriResilience`, MOAC/MOC | `agriResilience` | `PH_MONOCULTURE_RISK` | traditional millers inside FOOD lose margin; farmer winner only if priceIdx stays high | `SC_EXPORT_REJECTION` | CBAM/food-standard external phenotype becomes available with higher prior |
| `PH_ZOMBIE_CONGLOMERATE` | P1 | CORP any with falling margin | 0.14 | high `householdDebtPct`, bank `profitMarginPct`, low policy rate, CEO `cunning` | — | `PH_CREATIVE_DESTRUCTION` if `botMandate==INDEPENDENT` and bank integrity high | `twoSpeed` +6; `tfp` −3; public debt not directly up (banks carry it) | `SC_BANK_SCARE` | SET looks fine, employment hysteresis floor +0.3 unemp; reformers campaign on it later with no party buff |
| `PH_CREATIVE_DESTRUCTION` | P2 | NATION | 0.08 | `tfp`, watchdog integrity, `botMandate` not `GOV_SUBORDINATE` | `trust` | `PH_ZOMBIE_CONGLOMERATE` | 1–2 corps `DISTRESSED` (pick lowest margin, forked RNG); unemployment flow nudge +0.2 once; `tfp` +4 | `SC_POLITICAL_BAILOUT` | loser labor + tycoon split; cleavage `industrial` vs `technical` |
| `PH_AUTO_SOFTWARE` | P2 | CORP `AUTO_EV` | 0.07 | `stateDigital`, `skill`, TECH margin | `skill` | `PH_ASSEMBLY_ENCLAVE` | `MOL` loser if automation; `youth`/`technical` defender | `SC_RD_BURN` | routine labor subshare declines |
| `PH_BANK_DETACH` | P2 | CORP `BANK` | 0.09 | `twoSpeed`, high policy rate, household debt | — | `PH_ZOMBIE_CONGLOMERATE` if rate cuts and integrity low | SME flow already hurt by rates; this residue **keeps** SME stock pressure via `stockCeil` on a derived `smeCeiling` flag read by nothing except `smeHealth` target −2 | `SC_BANK_SCARE` | credit phenotype for SME bills gets a defender in `sme` and a loser in `BANK` |
| `PH_SILVER_INDUSTRY` | P3 | CORP `RETAIL` or new line on existing | 0.06 | `agingWorkforceStrain>60`, `healthStock`, MSDHS/MOPH | `healthStock` | `PH_CARE_BURDEN` | young taxpayer loser; `elderly` defender | `SC_CARE_SCANDAL` | `elderly` share politics harden; retirementAge 65 easier to defend |
| `PH_AUTOMATION_POLARIZE` | P2 | NATION industry | 0.07 | `tfp`, `skill`, TECH | `skill` | `PH_ASSEMBLY_ENCLAVE` | `groupShareDelta` labor −0.4, middle +0.2, tycoon +0.2; protest style `anti_automation` | `SC_LABOR_SHOCK` | census-year urban seats more valuable; factory provinces if `pull` low start shrinking |
| `PH_REALESTATE_ABSORB` | P2 | CORP `PROP` + BKK | 0.11 | low `tfp`, high FDI **quality low**, `foreignLeaseYears≥50`, BKK governor/PAO `TYCOON` | — | `PH_HOUSING_SQUEEZE` | `tfp` −2; BKK `gppShareMul` 1.04; `middle` loser | `SC_BUBBLE_SCAR` | internal migration of priced-out middle; later seat dirty |

### 7.2 SPACE (geography — domain name `SPACE`, not the space program)

| id | patch | locus | prior | weights ↑ | mutateInto | dark | ruin | 3rd order |
|---|---|---|---|---|---|---|---|---|
| `PH_SECONDARY_TAKEOFF` | P2 | one non-BKK province with `pull` already top-5 | 0.10 | `pull`, PAO competence, overlay empty, megaproject completed on it | `PH_ENCLAVE_SEZ` if `linkage<40` | other provinces with similar `econType` get **no** buff (winner-take-most); housing stress local | `SC_WHITE_ELEPHANT` | `markSeatDirty`; clan may weaken if programmatic, or strengthen if PAO is `BAAN_YAI` |
| `PH_SHRINKING_PROVINCE` | P2 | province, low pull, high aging, repeated disaster | 0.12 | out-migration, `aging`, disaster severity | `PH_BORDER_SECURITY_LOCK` if in `FRONTIER_NORTH_WEST` ids `CMI,CRI,MHS,TAK,KRI` and security stress | `popFlow` out; `seats` candidate to lose 1 at next census; service approval down | `SC_SERVICE_COLLAPSE` | clan politics intensify (`nudgeClan` +); national story splits "Bangkok did this" |
| `PH_CORRIDOR_WIN` | P2 | a province on a **completed** megaproject route | 0.12 | project completed, local `smeHealth` | `PH_BYPASSED` for a *different* province on same route that has low SME | land expropriation memory: unrest scar already possible from `15`; add `middle`/`farmer` loser if `overrunPct>15` | `SC_EXPROPRIATION_GRUDGE` | electoral map follows the rail, not the party |
| `PH_BYPASSED` | P2 | province on route with low local SME after completion | 0.10 | route completed, local gpp share did not rise | `PH_SHRINKING_PROVINCE` | resentment protest style `left_behind` | `SC_LEFT_BEHIND` | regional bargaining inside coalition via existing faction module, no new party type |
| `PH_GHOST_PROJECT` | P1 | cancelled/stalled megaproject | 0.20 if a project just failed, else 0 | stall, scandalHeat, EIA loss | — (this is the failure sink) | debt already spent stays; `provinceScar`; approval −; `nudgeClan` + if compensation was denied | this **is** a scar row: `SC_GHOST` | cynicism stock: next venture in same ministry starts with fragility +8 |
| `PH_OVERTURISM` | P2 | a `tourismHubs` key | 0.09 | hub idx high 24 months, `softPower` flow high, MOTS | `PH_GREY_TOURISM` if `greyCapitalIndex>60` | `competitiveness` −3 (Dutch); agri labor drawn away; water/waste as `dev.climate` flow −1 once | `SC_TOURISM_BACKLASH` | housing + cultural protest; MCUL can spark soft-power institution as response |
| `PH_GREY_TOURISM` | P2 | hub province | 0.08 | `greyCapitalIndex`, low watchdog | `PH_FORMALIZE` if glass residue exists | security + MFA friction; `trust` −4; hub index can stay **high** (the point) | `SC_GREY_HUB` | sticky identity; crackdowns raise then lower grey, politics of the hub change for years |
| `PH_HOUSING_SQUEEZE` | P2 | `BKK` | 0.10 | `PH_REALESTATE_ABSORB` present or PROP margin, `middle` approval falling | `PH_SECONDARY_TAKEOFF` in a nearby id (`PTE`,`NBI`,`SPK`,`AYA`) | `popFlow` to those provinces; BKK `middle` approval stays soft | `SC_RENT_POLITICS` | seat dirty; Bangkok electoral geography thins without any ideology buff |
| `PH_UNI_STICKY` | P3 | province with econType containing `edu` or a university-weight you assign to `CMI`,`KKN`,`NMA`,`PTE` only as **eligible locus list**, not a guaranteed win | 0.05 | `skill`, MHESI, youth approval | `PH_BRAIN_DRAIN` if competitiveness and wages low | local housing dark cost | `SC_CAMPUS_BUBBLE` | brain circulation more likely later |
| `PH_BORDER_GATEWAY` | P2 | a frontier province id from module `19` `FRONTIER_ZONES` | 0.07 | trade open, low conflict, MFA/MOC | low security stress | `externalLeverage` on the neighbor bloc slightly **down** (more dependence either way — store as leverage +) | `SC_BORDER_STALL` | security phenotype competes next year |
| `PH_BORDER_SECURITY_LOCK` | P2 | same locus | 0.08 | readiness high, crisis, `authority` | — | gateway if crisis dwell ends and trade open | informal +; gateway prior − | `SC_MILITARIZED_BORDER` | province missed the trade window; shrinking more likely |
| `PH_ENCLAVE_SEZ` | P2 | province with completed industrial mega | 0.09 | FDI high, `linkage` low, lease ≥ 50 | `linkage` flips it toward supplier web | local `sme` loser; GPP up; skill does not stick | `SC_ENCLAVE` | political defender is the concession corp, loser is PAO voters |

Eligible-locus lists are **filters so ids exist in the 77**, not destinations. Posterior still decides.

### 7.3 DEMO

| id | patch | prior | weights ↑ | mutateInto | dark | ruin | note |
|---|---|---|---|---|---|---|---|
| `PH_SKILL_REPLACES_QTY` | P3 | 0.08 | cohort exit `skill≥65`, `birthPulse` low | `PH_LOST_COHORT` | smaller youth share, higher middle/technical | `SC_TRAINING_WASTE` | does not increase headcount |
| `PH_LOST_COHORT` | P3 | 0.10 | cohort exit `skill<40`, education flow was high 12y ago but churn killed stock | `PH_SKILL_REPLACES_QTY` | industry ventures +fragility for 5y via flag | `SC_LOST_COHORT` | the lag made visible in UI |
| `PH_HEALTHY_AGING` | P3 | 0.07 | `healthStock`, `retirementAge≥63`, MOPH | `PH_CARE_BURDEN` if debt high and welfare bill unfunded | pension/SSO pressure: read `14` and nudge contribution stress if that field exists; else `publicDebt` flow +0.1 once and a stock floor on aging strain so it does not fall more than 4 | `SC_HOSPITAL_STRESS` | do not delete `agingWorkforceStrain` |
| `PH_CARE_BURDEN` | P3 | 0.09 | aging > 65, healthStock < 50, debt high | `PH_SILVER_INDUSTRY` | `elderly` defender, `youth` loser, protest `care_politics` | `SC_CARE_SCANDAL` | share delta elderly +0.6, youth −0.3, labor −0.3 |
| `PH_BRAIN_DRAIN` | P3 | 0.08 | `skill` high, `competitiveness` low, `trust` low, housing squeeze | `PH_BRAIN_CIRCULATION` if `stateDigital` high and soft power high | `skill` −5; `youth` approval − | `SC_EMPTY_LABS` | selective `popFlow` skillBias negative |
| `PH_BRAIN_CIRCULATION` | P3 | 0.05 | `stateDigital`, `softPowerStock`, remote-capable TECH margin | `PH_BRAIN_DRAIN` | housing dark in hubs; `informal` if visa/tax regime is `EXEMPT` and grey high | `SC_PLATFORM_SCAM` | not a population boom; a stock |
| `PH_FERTILITY_EROSION` | P3 | 0.08 | housing squeeze residue, insecurity, high education | `PH_FERTILITY_STABILIZE` | `birthPulse` −6; aging ratchet gets +0.02/month modifier | `SC_EMPTY_SCHOOL` | cap so pop path stays inside annual band |
| `PH_FERTILITY_STABILIZE` | P3 | 0.04 | housing relief, `trust`, MSDHS dwell, healthy aging | erosion | small `birthPulse` +4 only | — | still not a boom |
| `PH_SELECTIVE_MIGRATION` | P2 | 0.11 | takeoff + shrinking both present | — | national skill can rise in the winner and fall in the loser at the same time | `SC_HOLLOW_PROVINCE` | `popFlow` is the commit |

### 7.4 ENERGY

| id | patch | prior | weights ↑ | mutateInto | dark | ruin |
|---|---|---|---|---|---|---|
| `PH_PROSUMER_GRID` | P3 | 0.10 | `gridTransition≥55`, `ENERGY_LIBERAL`, MOEN competence, `MP_SMART_GRID` done | `PH_GAS_BRIDGE_LOCK` | `SOE_GRID` regime `UNBUNDLED` (profit template no longer the whole story — blend target shifts −8 from `baseProfitB` via a field `soe.evoProfitBias`); oil-sector corp loser; `regimeBias` defends `FULL_DEREGULATED`; flag `gridReversalCostly` | `SC_GRID_RIOT` |
| `PH_GAS_BRIDGE_LOCK` | P3 | 0.09 | `SOE_OIL` profit high, carbon `NONE` or `VOLUNTARY`, low grid stock | `PH_PROSUMER_GRID` | Ft may fall short-run (flow) while `gridTransition` stock **stalls**; later CBAM hurts | `SC_GAS_CONTRACT` |
| `PH_STRANDED_SOE` | P3 | 0.07 | prosumer residue, `SOE_GRID` or `SOE_OIL` | — | public debt via SOE loss: the existing monthly SOE profit sum already touches debt in `11`; set `evoProfitBias` negative and let that formula work | `SC_SOE_BAILOUT` |
| `PH_ENERGY_POVERTY_SPLIT` | P3 | 0.08 | Ft high, `middle` and `labor` approval low, industry Ft dark costs present | `PH_PROSUMER_GRID` | protest `tariff`; SME defender of subsidy, fiscal loser | `SC_SUBSIDY_TRAP` (energy fund debt already modeled — push `energyFundDebtB` + via existing clamp) |
| `PH_MEKONG_LEVERAGE` | P3 | 0.06 | `MP_MEKONG_WATER_GRID` completed | `PH_CITY_VS_RICE` | `externalLeverage` + on the relevant bloc; drought mitigation stays (module 15) but a flag `droughtPolitics` makes agri phenotype veto higher | `SC_WATER_CONFLICT` |
| `PH_JUST_TRANSITION_FAIL` | P3 | 0.07 | carbon tax full, `agriResilience` low, energy corp margins down fast | `PH_CBAM_ADAPT` if `tfp` and `competitiveness` high | `farmer` + energy-labor loser; `trust` − | `SC_TRANSITION_RIOT` |

### 7.5 AGRI

| id | patch | prior | weights ↑ | mutateInto | dark | ruin |
|---|---|---|---|---|---|---|
| `PH_BURN_EXIT` | P3 | 0.08 | `CLEAN_AIR_ACT`, `sugarcaneBurningBanned` or equivalent flag you set when the act passes, agri income ok | `PH_BURN_BAN_POOR` | mill/sugar corp loser; urban `middle` defender (air) | `SC_CROP_SHOCK` |
| `PH_BURN_BAN_POOR` | P3 | 0.10 | burn ban, crop priceIdx low, `clan.power` high in `SUGARCANE_BELT` | `PH_BURN_EXIT` if price support bill and resilience high | `farmer` approval structural via share not just flow: loser flag; PM2.5 may still improve (keep `11` burn logic) | `SC_RURAL_FURY` |
| `PH_MONOCULTURE_RISK` | P3 | 0.08 | one crop priceIdx dominates 24 months | `PH_CLIMATE_SMART` | export earnings up, resilience − | `SC_CROP_SHOCK` |
| `PH_CLIMATE_SMART` | P3 | 0.06 | `agriResilience`, MOAC technocrat, water project | `PH_CONTRACT_CAPTURE` | slow, no ribbon; `tfp` +2; farmer defender only if not captured | `SC_PILOT_FAD` |
| `PH_LAND_LOSS` | P2 | 0.07 | repeated flood or drought severity in a basin (`pr.basin`) above 60 for 3 seasons | — | `agriResilience` floor down; `popFlow` out; **do not** delete the province | `SC_LOST_LAND` |
| `PH_CONTRACT_CAPTURE` | P3 | 0.07 | FOOD corp margin high, farmer approval volatile | `PH_CLIMATE_SMART` | farmer loser, FOOD defender, `clientelism` + | `SC_CONTRACT_RIOT` |
| `PH_CITY_VS_RICE` | P3 | 0.07 | BKK/central floodwall done, drought in rice provinces, same water year | `PH_MEKONG_LEVERAGE` | zero-sum political water; both sides get defenders | `SC_WATER_CONFLICT` |

### 7.6 STATE

| id | patch | prior | weights ↑ | mutateInto | dark | ruin |
|---|---|---|---|---|---|---|
| `PH_GLASS_STATE` | P3 | 0.08 | `stateDigital`, `glass`, `ANTI_CORRUPT_OPEN`, watchdog integrity, reformer or technocrat | `PH_HYBRID_STATE` | tycoon loser, `transparencyIndex` flow +3 once, `regimeBias` toward open procurement, corruption surface if you can read it | `SC_LEAKED_STATE` |
| `PH_WATCH_STATE` | P3 | 0.08 | `stateDigital`, `watch`, emergencyMonths, `authority` ideology of PM, cyber incidents | `PH_HYBRID_STATE` | `youth` and `middle` trust down, `informal` +5, grey may fall **or** hide (roll): either `greyCapitalIndex` −4 or `informal` +4 | `SC_WATCH_BACKLASH` |
| `PH_HYBRID_STATE` | P3 | 0.12 | both glass and watch stocks mid, security crisis and a reform bill both recent | — | budgets look open, security does not; defenders exist on **both** sides so reversal is messy | `SC_CYNICISM` |
| `PH_TRUST_COLLAPSE` | P2 | 0.09 | scandal cluster, media capture, broken promises from module `17` | `PH_GLASS_STATE` only if a long technocrat window follows | `trust` floor 25; all venture fragility +5 for 24 months via flag `cynicismWindow` | this is the scar `SC_CYNICISM` |
| `PH_JUDICIAL_VETO` | P3 | 0.07 | watchdog competence, `MOJ`, many EIA fights in `15` | — | megaproject momentum slower (fragility + on `SPACE` and `ENERGY` ventures); `trust` +3 | `SC_DOCKET_STALL` |
| `PH_BUREAU_AUTONOMY` | P2 | 0.08 | same minister or same **perm-sec flavor**: use minister preset `BUREAUCRAT` and low churn | `PH_BUREAU_STALL` if `reformDrive<45` | good: venture momentum +2/month while they hold; dark: loser is the PM who cannot pivot | `SC_STALL` |
| `PH_BUREAU_STALL` | P2 | 0.08 | `caution` high, `reformDrive` low, dwell of *attempted* bills that failed (if you can see failed bills; else cabinet churn low + no bills) | `PH_BUREAU_AUTONOMY` | sparks fizzle; stocks still integrate slowly | `SC_STALL` |
| `PH_EMERGENCY_NORMAL` | P3 | 0.06 | `emergencyMonths≥6` cumulative | `PH_WATCH_STATE` | flag makes the next security decision in `19` slightly prefer hard options via `regimeBias`-like hook only if you touch `19`; else store flag and chronicle | `SC_EMERGENCY_HABIT` |
| `PH_DECENTRAL_CAPACITY` | P2 | 0.08 | `LOCAL_DECENTRAL` passed, PAO competence high in a province | `PH_LOCAL_CAPTURE` if PAO preset `BAAN_YAI` and integrity low | provincial `fiscalRoom` +; divergence across 77 is the point | `SC_LOCAL_WASTE` |
| `PH_LOCAL_CAPTURE` | P2 | 0.10 | decentral on, `clan.power` high, integrity low | `PH_DECENTRAL_CAPACITY` | `nudgeClan` +; local overlay may be a construction scar not a takeoff | `SC_LOCAL_WASTE` |
| `PH_DEBT_BRAKE_LOCK` | P3 | 0.05 | constitution already has debt brake (`constitutionalDebtCeilingPct ≤ 65`) | — | growth flow lower in slumps (already partly true); defender technocrats, loser welfare groups | `SC_AUSTERITY_POLITICS` |
| `PH_WATCHDOG_CAPTURE` | P3 | 0.06 | watchdog chief integrity scar high (`affect.integrityScar`), tycoon relations | `PH_TRUST_COLLAPSE` | `glass` stock −6; ventures of type anti-corrupt get fragility | `SC_CAPTURED_WATCHDOG` |

### 7.7 CLEAVAGE, EXTERNAL, ORDER, SECURITY

**CLEAVAGE** (these mostly call `groupShareDelta` / `spawnGroup`):

| id | patch | prior | effect sketch | dark |
|---|---|---|---|---|
| `PH_PLATFORM_PRECARIAT` | P3 | 0.07 | spawn group `platform` from `labor`+`youth` | protest `platform`; SME and platform-corp (use TECH or RETAIL) on opposite sides |
| `PH_CARE_BLOC` | P3 | 0.06 | spawn `care` from `elderly`+`labor` if silver or care-burden residue exists | fiscal loser `middle` |
| `PH_TECHNICAL_MIDDLE` | P3 | 0.06 | subshare inside `middle`, or spawn `technical` if `skill≥60` and automation residue | old `labor` loser |
| `PH_LABOR_SPLIT` | P2 | 0.08 | do **not** spawn; set subshares `industrial` / `routine` on `labor` summing to that group's share | two protest styles can alternate |
| `PH_CLIENT_REINFORCE` | P2 | 0.09 | national `clientelismN` +; no group spawn | programmatic phenotype later needs a higher spark |
| `PH_PROGRAMMATIC` | P3 | 0.05 | `clientelismN` −; needs `trust` and glass or bureau autonomy | clans are losers; short-term PAO unrest |
| `PH_CENSUS_CONFLICT` | P2 | 0.15 **only in a census year if seatDirty** | no economic stock; unrest + chronicle + protest `seats` | the algorithm stays fair |

**EXTERNAL:**

| id | patch | prior | weights | dark |
|---|---|---|---|---|
| `PH_CBAM_ADAPT` | P3 | 0.07 | `carbonPricing` dwell ≥ 18 at `CARBON_TAX_BORDER`, `tfp` | domestic emitter corps loser; `competitiveness` +5 |
| `PH_CBAM_LOSS` | P3 | 0.08 | carbon regime none, bloc relation on a high-standard bloc low, FOOD/AUTO exposed | `competitiveness` −5; farmer+industry loser |
| `PH_FDI_GREENFIELD` | P2 | 0.08 | `fdiQuality`, lease years, `linkage` | enclave risk if linkage low — prefer mutate to enclave |
| `PH_FDI_HOT` | P2 | 0.09 | `fdiIndex` high, `fdiQuality` low, `botMandate` not independent | sudden-stop later: one-shot `fdiIndex` flow is owned by `08`; you may `flowNudge` a scar that sets `stockCeil` on `fdiQuality` and a 6-month fragility spike. Do not rewrite `08`'s whole external model |
| `PH_TOURISM_DUTCH` | P3 | 0.08 | overtourism residue or hub idx extreme | `competitiveness` −; agri `popFlow` toward hubs |
| `PH_VENDOR_LOCK` | P3 | 0.06 | module `19` procurement from one bloc repeated (count vendors if the field exists; else count chronicles / active contracts) | next procurement venture fragility unless it matches the lock; `externalLeverage` + |
| `PH_TWO_SPEED` | P2 | 0.12 | export and tourism up, `householdDebtPct>88` for 12 months | `twoSpeed` +8; `middle` loser; SET can still rise |

**ORDER** (informal and culture):

| id | patch | prior | effect |
|---|---|---|---|
| `PH_SOFTPOWER_INSTITUTION` | P3 | 0.07 | `softPowerStock` +8; defender MCUL/MOTS; dark: overtourism prior + |
| `PH_INFORMAL_DEEPEN` | P3 | 0.09 | `informal` +6; tax capacity down via `growthOffset` already; grey may be the source |
| `PH_FORMALIZE` | P3 | 0.06 | glass + SME credit bill; `informal` −5; dark: short SME pain if they cannot comply, `smeHealth` flow −2 once |
| `PH_MEDIA_CAPTURE` | P3 | 0.07 | `trust` −6; investigative strength if stored on `society.media` −; watch phenotype prior + |

**SECURITY** (hooks `19` and `20`, do not reimplement them):

| id | patch | prior | effect |
|---|---|---|---|
| `PH_OFFSET_INDUSTRY` | P3 | 0.05 | a defense buy (existing catalog) plus MOIND technocrat raises `linkage` +3 in a heavy sector; dark: `watchdog` loser, scandal fragility on that corp |
| `PH_SPACE_NICHE` | P3 | 0.05 | spaceport `OPERATIONAL` (module 20) and `tfp` → `TECH` retag chance on one corp; dark small |
| `PH_SPACE_ELEPHANT` | P2 | 0.08 | spaceport stalled or cost high, low tfp | scar `SC_WHITE_ELEPHANT` on `CPN` |
| `PH_CYBER_INDUSTRY` | P3 | 0.06 | cyber shield high, glass ≥ watch | `stateDigital` +; TECH momentum |
| `PH_CYBER_TO_WATCH` | P3 | 0.07 | cyber incidents + authority | feeds `PH_WATCH_STATE` posterior; not a second cyber system |

That is **74 phenotypes**. Implement them as data. P1 is 6 rows plus the ghost sink. Ship P1 as real logic; P2/P3 rows may exist in the catalog behind `minVersion` so the softmax never draws them until that patch flips the flag. Do not draw a phenotype whose ops touch a field you have not wired.

---

## 7.8 Scar ids (failure is content)

Each scar sets `province.evo.scar` and/or a national flag, plus one chronicle line.

| id | Sticky effect |
|---|---|
| `SC_GHOST` | province scar, ministry cynicism +8 fragility for 36 months |
| `SC_WHITE_ELEPHANT` | gppShareMul 0.98 once, approval flow down, clan + |
| `SC_HALF_BUILT_PARK` | overlay `ruin_park`, linkage − |
| `SC_RD_BURN` | corp status DISTRESSED, `tfp` −2 |
| `SC_POWER_SCANDAL` | Ft bias +0.06, trust − |
| `SC_BANK_SCARE` | twoSpeed +, unemployment floor +0.2 for 24 months (flow nudge once per year, not a new solver) |
| `SC_POLITICAL_BAILOUT` | clientelism +, tfp − |
| `SC_EXPORT_REJECTION` | competitiveness −, that corp margin flow down |
| `SC_LABOR_SHOCK` | protest style `anti_automation` for 18 months |
| `SC_BUBBLE_SCAR` | PROP corp status, middle approval |
| `SC_EXPROPRIATION_GRUDGE` | province unrest bias |
| `SC_LEFT_BEHIND` | pull −, protest `left_behind` |
| `SC_SERVICE_COLLAPSE` | shrinking deepens |
| `SC_TOURISM_BACKLASH` | hub prior down |
| `SC_GREY_HUB` | overlay `grey_hub` sticky |
| `SC_RENT_POLITICS` | protest `rent` |
| `SC_ENCLAVE` | linkage ceil |
| `SC_BORDER_STALL` / `SC_MILITARIZED_BORDER` | gateway prior − |
| `SC_CAMPUS_BUBBLE` | local housing |
| `SC_HOLLOW_PROVINCE` | pop floor pressure |
| `SC_LOST_COHORT` / `SC_TRAINING_WASTE` / `SC_EMPTY_LABS` / `SC_EMPTY_SCHOOL` | cohort flags |
| `SC_HOSPITAL_STRESS` / `SC_CARE_SCANDAL` | health stock −, elderly politics |
| `SC_GRID_RIOT` / `SC_SUBSIDY_TRAP` / `SC_GAS_CONTRACT` / `SC_SOE_BAILOUT` | energy |
| `SC_WATER_CONFLICT` / `SC_LOST_LAND` / `SC_CROP_SHOCK` / `SC_RURAL_FURY` / `SC_CONTRACT_RIOT` / `SC_PILOT_FAD` | agri |
| `SC_LEAKED_STATE` / `SC_WATCH_BACKLASH` / `SC_CYNICISM` / `SC_DOCKET_STALL` / `SC_STALL` / `SC_EMERGENCY_HABIT` / `SC_LOCAL_WASTE` / `SC_AUSTERITY_POLITICS` / `SC_CAPTURED_WATCHDOG` | state |
| `SC_TRANSITION_RIOT` | both energy and trust |

A province shows the worst scar in the observer map, not the average of all history.

---

## 8. Groups, subshares, seats

### 8.1 Emergent groups

Max **2** for the whole save. Templates, not free invention:

| id | labelTh | spawned from | floor share after spawn |
|---|---|---|---|
| `platform` | แรงงานแพลตฟอร์มและกิ๊ก | labor, youth | 2.0 |
| `care` | แรงงานดูแลผู้สูงอายุ | labor, elderly | 2.0 |
| `technical` | ชนชั้นเทคนิคและวิชาชีพเมือง | middle, youth | 2.0 |

Spawn subtracts proportionally from the named parents so sum of all shares including the original 8 is **100**. Existing systems that `find` a group by id must tolerate an unknown id (skip, do not crash). Approval target in `07` for a new group: start from the average of parents, then the phenotype says which bills help them. If `07` has no branch for the id, add a generic branch: approval moves with `overallApproval` plus one stock the template names (`informal` for platform, `healthStock` for care, `skill` for technical). No ideology gift.

If a fourth spawn would be required, convert it into a **subshare** instead.

### 8.2 Subshares

On a group, optional `subshares: [{ id, pct }]` summing to `sharePct`. v1.2 uses this for `labor` (`industrial` / `routine`) and `tycoon` (`incumbent` / `newcapital`). Tycoon is 2% of the country and must not be a monolith: energy incumbents and tech CEOs already exist as different corps. Subshares let them lobby on opposite sides of `PH_PROSUMER_GRID` without a new citizen group.

`07` approval can stay on the parent. Lobby veto reads subshares.

### 8.3 Seats

Only when an election **starts** (`05`), if `seatDirty` or if `date.year - lastCensusYear >= 10`:

1. Apportion 400 seats by `popK`, Hamilton method, each province at least 1. BKK may change by at most 2 from its current seats per census; every other province by at most 1. If Hamilton disagrees with the cap, satisfy the cap first, then Hamilton on the remainder. Sum must be 400.
2. Rebuild `constituencies` **only** for provinces whose seat count changed: add or remove the highest district number. New MP via the same NPC factory `09` already uses (`genThaiName`, `Mind.createMind`). Removed MP becomes a normal retired-from-seat NPC, not deleted if still referenced.
3. Call existing `recountSeats`.
4. Chronicle in Thai naming the provinces that gained and lost. This chronicle **is** `PH_CENSUS_CONFLICT` if any clan in a losing province has `power ≥ 65`; unrest bump is national and small (+2), not a collapse.
5. Clear `seatDirty`. Set `lastCensusYear`.

Do not touch seats mid-term. Party-list 100 is unchanged.

Senate nudge (P3, optional): move at most 2 seats between `senateGroups` whose theme matches a share change, sum stays 200. Skip if the group objects do not have stable ids you can round-trip in save/load. If unsure, skip senate in v1.2 and leave a TODO. Do not break the 200 invariant.

---

## 9. Chapters (era is a function)

Let `D` be the L1 distance between a fixed vector now vs `baseline`:

```
tfp, linkage, gridTransition, informal, trust, clientelismN,
twoSpeed, skill, agriResilience, stateDigital, softPowerStock
```

Normalize each component to 0–1 before summing. Also add `0.15` per committed residue that still has a defender (cap +1.5).

| D | chapter band |
|---|---|
| < 1.2 | no chapter (still the 2569 basin) |
| ≥ 1.2 | open chapter band `DRIFT` |
| ≥ 2.4 | band `TURN` |
| ≥ 3.6 | band `OTHER COUNTRY` |

When the band increases, push one chapter:

```js
{
  tick, dateTh, band,
  titleTh,   // composed, not a fixed enum of "Era III"
  topResidueIds: [id, id]
}
```

`titleTh` template, fill with the top two residue `labelTh`:

- DRIFT: `ยุคที่ประเทศเริ่มคลาดจากปี 2569: {a} และ {b}`
- TURN: `ยุคเปลี่ยนรูป: {a} แต่ราคาคือ {b}`
- OTHER: `คนละประเทศกับปี 2569: {a} / {b}`

If the top residue is a scar, the title must include the price, not a victory word. Cap 12 chapters. Never retcon a title after the fact.

`pmHallOfFame` entries written after a chapter exists should copy `chapterTitleTh` onto the hall row if you touch module `20`. If you do not touch it in that patch, the observer UI joins on tick ranges instead.

---

## 10. Observer UI

New chronicle sub-tab, sibling of `data-chron-sub="powerweb"`:

- Attribute: `data-chron-sub="strata"`
- Label: `เทียบปี 2569`
- Do not add a 16th `.nav-btn`.

Four blocks, Thai labels:

1. **Delta strip** vs `baseline`: GDP level, public debt, aging strain, grid mode, informal stock, trust, chapter title, three live residues. Do not put GDP-growth or inflation here; those already have sparklines and they mean-revert on purpose.
2. **Map of overlays and scars** for 77 provinces. Color by `evo.overlay` / `evo.scar`, with a legend in Thai. Not by GPP. Click → the residue's chronicle line.
3. **Strata stones** along years: committed / mutated / ruined. This is not a tree. No arrows that imply prerequisites. A tooltip shows defender, loser, dark cost.
4. **Corp board**: 22 rows, `baseline` sector vs `sectorId` + `evo.lineId` + `evo.status`. Under it, the cohort pipe as a 16-step strip: "what entered school / training" vs "what reaches work now".

Empty state, before any residue, must still render the delta strip and the sentence:

`ประเทศยังอยู่ในแอ่งปี 2569 — โครงสร้างยังไม่ตกผลึก`

so the player understands the absence.

Mobile: the existing 360px layout. Stones wrap. No new canvas dependency. Inline SVG is already used in the power web; match that style if a chart is needed.

### God sandbox only

Inside the existing Edit Hub, not the main tabs:

| Button labelTh | Call |
|---|---|
| ปล่อยประกายโครงสร้าง | `Evolution.debugSpark(world, domainId)` |
| เร่งงานโครงสร้าง | `Evolution.debugAdvance(world, ventureId, months)` |
| แช่แข็งตะกอน | sets `evolution.flags.frozen` which `stepMonthly` respects |
| ล้างตะกอน (ทดลอง) | clears ventures, residues, scars, chapters; does **not** reset baseline or popK; chronicle a warning |

These four are the only new clicks. Default observer path uses none of them.

---

## 11. Worked resolutions (the pattern, not extra systems)

### W1 — Battery line mutates into a data center

- Spark domain `INDUSTRY`. Hypothesis `PH_BATTERY_LINE` because a TECH/AUTO CEO has high ambition and EEC index is hot.
- 30 months pass. `gridTransition` stays ~20 because `gridAccessMode` never left `SINGLE_BUYER` and `skill` cohort has not arrived.
- Posterior of `PH_DATA_CENTER_HOG` overtakes. Status `mutated`.
- Ops: corp retag line `DATA_CENTER` sector stays `TECH`; `structuralFtOffset` +0.10; SOE grid `evoProfitBias` −6; defender = that corp; loser = `middle`; chronicle headline in Thai naming the firm ticker (dynamic, never a hardcoded real firm).
- 2nd order: next month Ft decision in `11` sees a higher fair Ft. SME approval dips through the existing Ft path.
- 3rd order: `PH_PROSUMER_GRID` prior effectively rises because `weights` include the pain. A glass-state is **not** auto-started. A watch-state might be, if cyber and authority are already high. The engine does not choose a moral ending.

### W2 — Megaproject dies as a ghost

- `15` stalls: scandalHeat, delays, election. You add a cancel when `delayMonths` accumulated > 18 or minister ruin-bar matches the venture bar. Push onto `megaprojects.cancelled` (currently never written).
- Evolution opens `PH_GHOST_PROJECT` on those `routeProvs` (one scar on the lead province, a lighter scar on the others).
- Debt is not refunded. `baseGppShare` is not multiplied up. Clan power nudges up if compensation was the PUSH_THROUGH branch.
- For 36 months, new ventures whose `leadMinistryId` equals the dead project's lead ministry start at fragility 38 instead of 30.
- Observer map shows the scar in 2575 even if GDP growth that year was fine.

### W3 — Fair census, real losers

- Ten years of `popFlow` from a shrinking northeast province into a corridor province. National pop almost flat.
- Election start. Hamilton + caps move 1 seat. Sum is 400. `recountSeats` agrees.
- Clan power in the losing province ≥ 65 → `PH_CENSUS_CONFLICT` residue, protest style `seats`, no change to the algorithm, no buff to the clan's party.
- The party that held the seat may lose it next election through the existing vote code because the seat is gone, not because a coefficient was edited.

### W4 — Same digital stock, two states

- `stateDigital` is 70 after cloud megaproject + cyber module.
- Window A: PM preset REFORMER, `ANTI_CORRUPT_OPEN` on the books, watchdog integrity high, emergencyMonths 0 → `PH_GLASS_STATE`.
- Window B, different seed: PM ideology `authority` high, emergencyMonths 8, cyber incidents this year → `PH_WATCH_STATE`.
- Window C: both pressures recent → `PH_HYBRID_STATE`, which is the modal real-world outcome and must not be treated as a bug.
- Defenders differ. Reversal is a new venture, not a toggle in the debug menu (debug may still force it).

### W5 — Lost cohort

- Years 0–4: `EDU_TECH_REFORM` passes, education flow hits 70, then six PM changes and the flow decays under `dynDecay` back to the high 50s.
- The pipe still carries a weak slot because integration only happened during the short dwell.
- Year 12: slot exits. `PH_LOST_COHORT` can commit even though "we passed education reform" is in the chronicle. The UI strip is what makes this legible.
- Industry spark that year draws `PH_ASSEMBLY_ENCLAVE` more often than `PH_SUPPLIER_WEB`. That is complementarity, not a script.

### W6 — Two-speed success

- Tourism and export residues commit. GDP level is visibly above baseline. `householdDebtPct` never left the high 80s because `06` anchors it.
- `PH_TWO_SPEED` commits because that divergence persisted 12 months.
- Dark: `middle` loser, `twoSpeed` stock up, growth offset does **not** jump. The observer delta strip shows a richer country and a worse split. If the strip only showed GDP, this residue would look like a bug. Design the strip so it does not.

---

## 12. Acceptance scenarios

A seeded long run (forked RNG, so the exact year will move) must be **capable** of the following without a one-off event function. Add a test that forces the relevant stocks and calls `resolveVenture` directly so you do not need a 40-year dice roll in CI.

| # | Scenario | Pass condition |
|---|---|---|
| S1 | Assembly enclave | one corp line retagged or flagged enclave; `linkage` not higher than start; EEC gpp share up; growth offset < 0.15 |
| S2 | Supplier web | `linkage` up; at least one SME-side effect; a loser exists |
| S3 | Zombie macro | at least one corp `ZOMBIE` or `DISTRESSED`; SET index did not collapse to the clamp floor; `tfp` not up |
| S4 | Ghost rail | `megaprojects.cancelled.length ≥ 1`; province scar; debt not reversed |
| S5 | Winner and bypass on one route | two different overlays or scars on two provinces that share a `routeProvs` |
| S6 | Shrinking province | some `popK` down, some up, national sum within vital-rate band; seats unchanged until election |
| S7 | Census | after forced `popK` skew and election start, sum of seats is 400, each province ≥ 1, no province jumps more than its cap |
| S8 | Glass vs watch | same `stateDigital`, two different residues under two different actor fixtures |
| S9 | Hybrid | both pressures → `PH_HYBRID_STATE`, not a crash and not a forced glass win |
| S10 | Burn fork | same `CLEAN_AIR_ACT`, high vs low farmer income → `PH_BURN_EXIT` vs `PH_BURN_BAN_POOR` |
| S11 | Prosumer lock | after commit, `regimeBias` for `FULL_DEREGULATED` is > 0 and `gridReversalCostly` is true |
| S12 | Gas lock | low grid stock mutates a transition hypothesis into `PH_GAS_BRIDGE_LOCK` |
| S13 | Lost cohort | pipe slot written weak, resolved 12 steps later, assembly posterior > supplier posterior |
| S14 | Two-speed | GDP above baseline and `twoSpeed` residue both true |
| S15 | Grey hub | tourism index not crushed, `trust` down, overlay `grey_hub` |
| S16 | Local capture vs capacity | same `LOCAL_DECENTRAL`, two PAO fixtures → two phenotypes |
| S17 | Emergent group | shares sum 100, original groups still findable, unknown id does not throw in `07` |
| S18 | Chapter | forcing stocks across a band writes one Thai title and does not write a second title the same month |
| S19 | Symmetry | swapping a minister from party A to an identical Mind on party B does not change posterior |
| S20 | RNG isolation | running evolution for 365 days does not change `world.rngState` relative to a build with the evolution call removed, **if** evolution writes no world RNG. (If a hook inside `15` adds a cancel flip that uses the main RNG, that is a separate, documented delta.) |
| S21 | Soak | 12 seeds × 20y, 0 NaN, seats 400, groups sum ~100, `corporations.length === 22` on v1.1, residues ≤ 48, ventures ≤ 4 |
| S22 | Old save | a v1.0.0 serialize passed through `deserializeWorld` gains empty evolution and the next month does not throw |

---

## 13. Patch cut

### v1.1.0 — memory exists

Ship:

- file `21`, schema, baseline, dwell, stocks integration (small), forked RNG
- venture loop
- P1 phenotypes only: `PH_ASSEMBLY_ENCLAVE`, `PH_BATTERY_LINE`, `PH_DATA_CENTER_HOG`, `PH_ZOMBIE_CONGLOMERATE`, `PH_GHOST_PROJECT`, plus scar writes
- cancel path that finally pushes `megaprojects.cancelled`
- `growthOffset` wired into `06` with the ±0.60 clamp
- chronicle sub-tab `เทียบปี 2569`
- debug buttons in Edit Hub
- tests S1, S3, S4, S8 fixtures can wait, but S19, S20, S21, S22 ship now
- do not change seat counts, do not change corp array length, do not spawn groups

P2/P3 catalog entries may be present in a `CATALOG` array with `patch: 2` and excluded from the softmax until a constant `EVOLUTION_CONTENT = 1`.

### v1.2.0 — geography remembers

- provincial overlays, `popFlow`, seat reapportion, census conflict
- P2 rows: spatial, selective migration, creative destruction, real estate, housing, grey tourism, decentral capture/capacity, bureau autonomy/stall, two-speed, FDI quality, labor subshares, trust collapse
- `firms` ledger may promote into SET only in this patch, with tests updated in the same patch
- scenarios S2, S5, S6, S7, S15, S16

### v1.3.0 — lags and double edges

- cohort pipe fully coupled to aging modifier and to posteriors
- P3 rows: demo, energy, agri, glass/watch/hybrid, cleavages, CBAM, vendor lock, soft power, informal, defense/space hooks
- emergent groups
- chapter titles bound to PM hall if you touch `20`
- scenarios S10–S14, S17, S18

Do not start v1.2 content inside the v1.1 step function "while you are there".

---

## 14. Files you may touch, and how

| File | Allowed change |
|---|---|
| `src/engine/21_evolution_strata.js` | new |
| `src/engine/09_world_gen_loop_save.js` | call step; snapshot; sanitize |
| `src/engine/06_economy_set_sme.js` | add `growthOffset` into `targetGrowth` only |
| `src/engine/15_megaprojects_spatial_engine.js` | write `cancelled`; optional notify |
| `src/engine/18_sovereign_markets_reforms.js` | add lobby weight ±12 into the existing regime `evaluateOptions` |
| `src/engine/11_living_economy_clusters.js` | optional read of `soe.evoProfitBias` inside the profit blend |
| `src/engine/05_elections_campaigns.js` | census reapportion at election start only, v1.2 |
| `src/engine/07_corruption_courts_media.js` | generic approval branch for extra group ids, v1.3 |
| `src/ui.js` | one sub-tab + edit-hub buttons |
| `tools/build.js` | include `21_` in the bundle order **after** `20_` |
| tests | new `tests/v110_strata.js`; do not weaken seat/NaN assertions |

Do not retune `dynDecay`, the SET fundamental anchor, or the debt rubber band in v1.1. Those are FLOW. The new layer is beside them.

If `11` reads `evoProfitBias`, keep the blend stable when the field is missing so old saves and tests match.

---

## 15. Rejections (do not build these)

- A tech tree UI, a "choose national strategy" button, or a player budget screen.
- A scripted era list: `ERA_TIGER`, `ERA_NORDIC`, `ERA_CRISIS`.
- Per-person agents, a 5-year age × 77 matrix, or a baht order book.
- Copying `fdiIndex` into `fdiQuality` every month. Then the second variable is a lie.
- Letting residues add +0.5 GDP growth each. You will hit the 6.2 clamp and call it a destiny.
- Party-id switches. If a test can detect the party id from residuals after controlling for `Mind` and seats, the test fails the design.
- English strings in the chronicle or the new sub-tab.
- `Math.random()`.
- Deleting mean-reversion from `06` or `11`.
- Retroactive residues on 1.0.0 save load.
- More than one evolution headline per month.
- A 16th top-level tab.

---

## 16. Glossary for the implementer

| Word in this spec | Means |
|---|---|
| Flow | A number the existing monthly code already pulls toward a target |
| Stock | A slow number in `world.evolution` that `dynDecay` must not subtract |
| Residue | A permanent record that an identity changed, including failures |
| Phenotype | A data row, not a quest. A hypothesis the resolver can abandon |
| Spark | A score that may open a venture. Not a player action |
| Window | A month where momentum is high and fragility is low. Stocks still move when the window is shut |
| Dark cost | Ops that run on success, not only on failure |
| Defender / loser | The policy-feedback handles. Required fields |
| Overlay | Province label layered on top of static `econType`. Do not delete `econType` |
| Scar | Overlay with a negative sticky effect |
| Complement | A stock that raises this phenotype's posterior. Absence raises a sibling. Never a hard lock |
| Chapter | Derived title when distance from the 2569 baseline crosses a band |
| Forked RNG | `SeededRNG` that does not read or write `world.rngState` |

---

## 17. First coding steps (do these in order)

1. Add `21_evolution_strata.js` with `ensureState`, `snapshotBaseline`, `evoRng`, empty `stepMonthly`.
2. Wire it in `09` and in `tools/build.js` order. Confirm `npm test` is unchanged to the assertion, because step is a no-op until content is on. Confirm RNG isolation test S20.
3. Add dwell + the small stock integrals. Still no ventures. Soak 20y for NaN and for "growthOffset is 0 until you wire it".
4. Wire `growthOffset` at 0. Then implement venture open/resolve with **one** phenotype, `PH_GHOST_PROJECT`, fed by a new cancel path in `15`.
5. Add the five other P1 rows as data using only ops from §5.
6. Add the sub-tab against `baseline`, including the empty-state sentence.
7. Only then run the forced-resolution tests S1 and S3.

If step 2 changes old assertions, the evolution step is touching main-line RNG or main-line numbers. Stop and fix that before adding content.
