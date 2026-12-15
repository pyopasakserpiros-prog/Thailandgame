# THAILAND 2026 — Addendum B
## Ghost Contracts, Shadow Counter-Evolution & Generational Memory (module contract)

**Depends on:** `21_evolution_strata.js` (`stocks`, `residues`, `scars`, forked RNG, ops) and `22_great_power_pressure.js` (`alignment`, `fired`).  
**New file:** `src/engine/23_shadow_society_and_memory.js` → `TH26.ShadowMemory`.  
**Call site:** `09` `stepDay` calendar month, **after** `Evolution.stepMonthly` and `Pressure.stepMonthly`.  
**Audience:** coding agent. English ids. Thai chronicle and UI.  
**Observer-first:** zero main-UI action buttons; NPCs and society evolve autonomously. Edit Hub gets 3 experiment triggers only.

---

## 0. Why this addendum exists (three blind spots in `21_` + `22_`)

1. **Governments die, but their 30-year contracts don't:** In `22_great_power_pressure.js`, switching camps applies `strandedKit` and `sanctionsFrom`, but ignores long-term legal/fiscal obligations (take-or-pay PPAs, 30-year port/rail leases, debt covenants) signed by a dead or ousted PM. In real politics, the hardest trap is inheriting a rival's signature.
2. **Society doesn't freeze when the cabinet stalls:** In `21_evolution_strata.js`, `spark` depends on ministers, PMs, and SET CEOs. If Thailand enters `PH_BUREAU_STALL` or coalition gridlock for 8 years, nothing moves. In reality, when the state stalls, citizens and local capital **evolve around the state** (off-grid solar, informal digital credit, underground skill guilds, community water networks) — quietly hollowing out state tax capacity and SOE monopolies without a single bill passing Parliament.
3. **Generations forget — or overcorrect:** In `03_human_core.js`, new NPCs are drawn from static `MIND_PRESETS`. A cohort of young MPs entering Parliament after a 2032 energy rationing crisis or a border war should carry a **generational imprint** in their `ideology6` and `redLines`, and aging `BAAN_YAI` / `TYCOON` dynasties should face real succession splits.

---

## 1. State schema (compact, ≤ 4 KB at 100y)

Appended under `world.evolution.shadow` inside `ensureState`:

```js
world.evolution.shadow = {
  contracts: [],         // max 6 active long-term "ghost" contracts
  shadowNodes: [],       // max 6 active off-state counter-evolutions
  traumas: [],           // max 4 national generational imprints
  dynastyEvents: 0,      // counter for soak & pacing
  narrativeGap: 0        // 0..100: gap between official chapter title and raw 2569 truth
};
```

### 1.1 Contract record (`contracts[]`, max 6)
```js
{
  id,                    // 'CTR_' + tick + '_' + kind
  kind,                  // 'ENERGY_PPA' | 'CORRIDOR_LEASE' | 'DEBT_COVENANT' | 'BASE_PROTOCOL' | 'DIGITAL_LOCK'
  patronBloc,            // 'USA'|'CHN'|'JPN_KOR'|'EU'|'ME'|'ASEAN'|null
  signedTick,
  expiresTick,           // signedTick + 365 * (10..30)
  signedByNpcId,
  signedPartyId,
  annualBurdenB,         // fiscal or SOE drag per year (clamped 5..60)
  status                 // 'ACTIVE' | 'RENEGOTIATED' | 'REPUDIATED'
}
```

### 1.2 Shadow Node record (`shadowNodes[]`, max 6)
```js
{
  id,                    // one of the 6 SH_* ids in §3
  sinceTick,
  strength,              // 0..100, grows while state is stalled/high-informal
  locusProvId,           // nullable; derived from prov.evo, never hardcoded
  stateResponse          // 'UNADDRESSED' | 'COOPTED' | 'CRACKED_DOWN'
}
```

### 1.3 Generational Trauma record (`traumas[]`, max 4)
```js
{
  id,                    // 'TRM_DEBT_CRASH' | 'TRM_WAR_SCAR' | 'TRM_GRID_DARK' | 'TRM_GHOST_CYNICISM' | 'TRM_SURVEILLANCE'
  tick,
  decayTick,             // lasts 25 years (9,125 days)
  axisNudge,             // e.g. { national: +12, authority: -10 } applied to newly spawned NPCs age < 40
  redLineHint            // optional redLine probabilistically added to new MPs/ministers
}
```

---

## 2. Pillar 1 — Ghost Contracts & Dead-PM Debt

### 2.1 How a contract is born (zero new triggers — piggybacks `15_` and `22_`)
Whenever `22_great_power_pressure.js` commits `TAKE_RAIL`, `TAKE_PORT`, `YEN_LOAN`, `CN_FINANCE`, `ME_CONTRACT`, `YES_ROTATION`, `US_STACK`, or `CN_STACK` (or `15_` signs a PPP megaproject), push 1 `Contract` into `shadow.contracts` (if `< 6`).

### 2.2 When a contract haunts a new government
Checked quarterly if `contracts.length > 0` and the **sitting PM is NOT `signedByNpcId`** (and `signedPartyId !== pm.partyId`), AND any of:
- `publicDebtPct >= 66`, OR
- `alignment.posture` has flipped away from `patronBloc`, OR
- contract age ≥ 4 years and `govStability < 52`.

The sitting PM evaluates **3 options via `TH26.Mind.evaluateOptions`** (forked RNG):

| Option | Mind fit | Immediate effect | Lasting structural consequence |
|---|---|---|---|
| **`HONOR_CONTRACT`** (กลืนเลือดทำตามสัญญาเดิม) | `integrity↑`, `caution↑`, `TECHNOCRAT` | `trust` +2, `patronBloc` relation stable, **but** PM's own voter groups approval −3 and module `17` promise grade penalty −4 ("ทรยศคำสัญญาหาเสียง") | Fiscal drag (`annualBurdenB`) continues; reinforces `PH_TRUST_COLLAPSE` if repeated twice |
| **`RENEGOTIATE`** (ขอเจรจาปรับเงื่อนไข) | `socialAttunement↑`, `MFA/MOF competence ≥ 65` | Success roll (`0.35 + (mfaComp - 50) * 0.01`, clamped 0.15–0.80): on success cuts `annualBurdenB` by 40% (`status = 'RENEGOTIATED'`); on failure `patronBloc` access −4 and contract stays active | Safe middle ground, but failure fuels nationalist opposition |
| **`REPUDIATE_TEAR_UP`** (ฉีกสัญญากลางสภา) | `national↑`, `aggression↑`, `POPULIST` | Immediate domestic approval bump +5 (`national`-high provinces +7), `annualBurdenB` drops to 0 (`status = 'REPUDIATED'`) | **ISDS / Arbitration backlash:** 12 months later, `publicDebtPct += 0.8..1.8` (settlement/seizure cost), `fdiQuality −8`, `patronBloc` access −18 for 10 years, scar `SC_CONTRACT_REPUDIATED` |

---

## 3. Pillar 2 — Shadow Counter-Evolution (Society Evolves Around a Stalled State)

**Trigger rule:** Checked every 6 months. A shadow node can spark **without any minister or bill** when state capacity lags reality for ≥ 24 consecutive months:

| ID | Thai Name | State Failure Trigger | What Society Builds on Its Own | State Reaction Fork (`Mind.evaluateOptions` after 36m) |
|---|---|---|---|---|
| `SH_OFFGRID_SOLAR_COOP` | เครือข่ายโซลาร์นอกกริด | `gridAccessMode === 'SINGLE_BUYER'` AND `ftRateBaht >= 4.5` for 24m | Citizens/SMEs bypass `SOE_GRID`: `gridTransition` rises +0.3/m organically, **but** `SOE_GRID.evoProfitBias −4` and `energyFundDebtB` climbs | `COOPT_LEGALIZE` (forces `TPA_PILOT` + prosumer boom) / `CRACKDOWN_TAX` (police raids, `middle` approval −6) / `IGNORE` (`SOE_GRID` spirals) |
| `SH_COMMUNITY_CREDIT_CRYPTO` | สหกรณ์เครดิตและเงินชุมชนดิจิทัล | `householdDebtPct >= 88` AND `smeHealth < 46` for 24m | Local SMEs/villages build informal digital credit rings: `smeHealth` flow +2, **but** `BANK` margin −2 and `informal` +5 | `COOPT_LEGALIZE` (open banking / community fintech) / `CRACKDOWN_TAX` (AMLO freeze, SME panic) / `IGNORE` (risk of `SC_COOP_COLLAPSE`) |
| `SH_LOCAL_WATER_SYNDICATE` | สหกรณ์ผันน้ำและบาดาลชุมชน | `climate.droughtIndex >= 7` twice in 5y without `MP_MEKONG_WATER_GRID` | Farmers build shared private reservoirs/groundwater pumps: `agriResilience` +3 short-term, **but** accelerates subsidence (`SC_LOST_LAND` risk) and cross-province water fights | `COOPT_LEGALIZE` (basin water compact) / `CRACKDOWN_TAX` (farmer revolt) / `IGNORE` (inter-provincial conflict) |
| `SH_UNDERGROUND_SKILL_GUILD` | สำนักฝีมือและรีสกิลนอกระบบ | `PH_BUREAU_STALL` active OR `dwell` without `EDU_TECH_REFORM` ≥ 60m while `TECH`/`AUTO_EV` margins > 12 | Private bootcamps & diaspora mentors bypass MOE: `cohortPipe` skill slot gets +6 organically even while MOE decays! | `COOPT_LEGALIZE` (national credential recognition, `tfp` +3) / `CRACKDOWN_TAX` (bureaucrats defend degree monopoly, `youth` −5) / `IGNORE` (`degree` loses political value) |
| `SH_GREY_BORDER_AUTONOMY` | เขตเศรษฐกิจเงาชายแดน | `greyCapitalIndex >= 60` AND `border` province `pull < 40` | Border `BAAN_YAI` + cross-border capital run self-contained logistics: local `gppShareMul 1.02`, **but** `trust` −4 and arms `GP_GREY_EXTRADITE` gate | `COOPT_LEGALIZE` (SEZ formalization) / `CRACKDOWN_TAX` (clan war + `govStability` −4) / `IGNORE` (sticky `SC_GREY_HUB`) |
| `SH_MUTUAL_CARE_NETWORK` | เครือข่ายดูแลผู้สูงวัยระดับตำบล | `agingWorkforceStrain >= 65` AND `publicDebtPct >= 68` (state cannot fund care) | Temples, local volunteers, and PAOs build mutual-aid eldercare: trims effective aging drag by `−0.03/m`, **but** raises local `decentral` demand | `COOPT_LEGALIZE` (devolved care grants) / `CRACKDOWN_TAX` (rare; bureaucratic turf war) / `IGNORE` (sharp urban-rural care gap) |

---

## 4. Pillar 3 — Generational Memory & Dynasty Succession Splits

### 4.1 National Generational Imprints (`traumas[]`)
Triggered automatically when a major scar/crisis occurs:
- `war.status === 'BELLIGERENT'` ends with `casualtyIndex >= 35` → **`TRM_WAR_SCAR`** (new NPCs age < 40 get `national +10` OR `redLine: 'NEVER_JOIN_FOREIGN_WAR'` split by personality).
- `publicDebtPct >= 74` or `SC_BANK_SCARE` → **`TRM_DEBT_CRASH`** (new NPCs get `caution +10`, `welfare -8`).
- `PH_WATCH_STATE` commits → **`TRM_SURVEILLANCE`** (new `youth`-adjacent NPCs polarize: `authority -14` on reformers, `+10` on security cadres).
- `PH_GHOST_PROJECT` fires ≥ 2 times → **`TRM_GHOST_CYNICISM`** (new NPCs start with `reformDrive -8`, `cunning +8`).

Hook in `03_human_core.js` (`createMind` / `spawnReplacement`): read `world.evolution.shadow.traumas` if present and apply small bounded nudges (`±14` max) to newly spawned NPCs. Zero impact on `v1.0.0` when `shadow` is absent.

### 4.2 Dynasty & Conglomerate Succession (`Dynasty Split`)
Checked annually for any provincial `clan` with `power >= 72` (head age ≥ 72) or SET `corp` CEO (age ≥ 72), capped at 1 event per 24 months:
1. **`CONSOLIDATE_HEIR` (45%):** Heir inherits smoothly; `clan.power` stays high (`clientelism` reinforced).
2. **`FACTION_FRACTURE` (35%):** Two heirs split the province/firm — `clan.power −18`, one heir defects to a rival party (uses existing floor-crossing logic), opening the province to programmatic politics.
3. **`REFORMER_DEFECTOR` (20%):** The young heir returns from abroad with `TECHNOCRAT`/`REFORMER` preset, publicly breaks with `BAAN_YAI` patronage (`clientelism −12`), and sparks a `PH_DECENTRAL_CAPACITY` or `PH_SUPPLIER_WEB` venture!

---

## 5. Pillar 4 — Dual-Narrative History (`Official vs. 2569 Raw Truth`)

Inside the existing `เทียบปี 2569` (`data-chron-sub="strata"`) sub-tab — **zero new top-level tabs**:

- Compute `narrativeGap = clamp((watch - glass) + (PH_MEDIA_CAPTURE ? 25 : 0) + (PH_TRUST_COLLAPSE ? 20 : 0), 0, 100)`.
- When `narrativeGap < 40`: `chapters[]` displays normally.
- When `narrativeGap >= 40`: each chapter card renders a **split header**:
  - **ประกาศทางการ (Official State Narrative):** e.g., *«ยุคแห่งเสถียรภาพและความมั่นคงอันยั่งยืน»*
  - **ความจริงจากฐานปี 2569 (Raw Telemetry):** *«ความจริง: `tfp -8` · `twoSpeed +24` · `trust 29` · ซากโครงการ 4 แห่ง»* + badge **`⚠ ช่องว่างความจริง {narrativeGap}%`**
- Also add two compact collapsible `<details>` blocks inside `เทียบปี 2569`:
  1. **สัญญาผูกพันข้ามสมัย (`contracts[]`)** — showing who signed it, remaining years, annual burden, and status.
  2. **วิวัฒนาการนอกระบบ (`shadowNodes[]`)** — showing where citizens/capital bypassed the state.

### God-Sandbox (Edit Hub only, 3 buttons)
- `ปลุกสัญญาผี (ทดลอง)` → triggers contract review on oldest active contract.
- `จุดวิวัฒนาการนอกระบบ (ทดลอง)` → spawns one eligible `SH_*` node.
- `สลับทายาทตระกูล (ทดลอง)` → forces one `Dynasty Split` event.

---

## 6. Acceptance Tests (`M1–M12`)

| # | Pass Condition |
|---|---|
| M1 | Signing `TAKE_RAIL` or `ME_CONTRACT` in `22_` appends 1 contract to `shadow.contracts` (`length <= 6`). |
| M2 | Changing PM to another party triggers contract evaluation via `Mind.evaluateOptions` (not random); `REPUDIATE_TEAR_UP` adds delayed ISDS debt & lowers `fdiQuality`. |
| M3 | 24m of `SINGLE_BUYER` + `ftRateBaht >= 4.5` sparks `SH_OFFGRID_SOLAR_COOP` with zero bills passed. |
| M4 | `SH_UNDERGROUND_SKILL_GUILD` raises `cohortPipe` skill slot even while `PH_BUREAU_STALL` is active. |
| M5 | State reaction (`COOPT_LEGALIZE` vs `CRACKDOWN_TAX`) updates `stateResponse` and fires Thai chronicle naming the deciding NPC. |
| M6 | Active `TRM_WAR_SCAR` nudges `ideology6`/`redLines` of newly spawned NPCs without modifying existing elders. |
| M7 | `Dynasty Split` (`FACTION_FRACTURE`) reduces `clan.power` without deleting the province or breaking `400` seats. |
| M8 | `narrativeGap >= 40` renders both official and raw-truth lines in `เทียบปี 2569`; no 16th `.nav-btn`. |
| M9 | Forked RNG isolation: `ShadowMemory.stepMonthly` never mutates `world.rngState`. |
| M10 | Caps enforced across 20y soak: `contracts <= 6`, `shadowNodes <= 6`, `traumas <= 4`, `0 NaN`. |
| M11 | Save delta of `world.evolution.shadow` ≤ `4 KB` at 100y. |
| M12 | Old `v1.0.0` / `v1.1.0` save loads cleanly via `ensureState` with empty `shadow` and zero exceptions. |

---

## 7. Patch Cut (`v1.3.0`, after `21_` + `22_` stabilize)
1. Wire `23_shadow_society_and_memory.js` in `09` and `tools/build.js` after `22_`.
2. Ship **Ghost Contracts** + **Dual-Narrative UI** first (highest drama, lowest risk).
3. Enable all **6 Shadow Counter-Evolution nodes** + **Generational Imprints** + **Dynasty Splits**.
4. Verify `npm run build && npm run check && npm test` + `M1–M12` + 20y soak.
