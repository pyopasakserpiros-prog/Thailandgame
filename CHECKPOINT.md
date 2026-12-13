# THAILAND 2026 — PROJECT CHECKPOINT

- **Current Version:** `v0.5.0` ("Grand Hardening, Data-Driven Constitution & Thai Observer Polish")
- **Last Verified:** 2026-12-13 (`npm run verify` + `npm run long-run` = **153/153 PASS, 0 FAIL** across 8 test suites; 5 seeds × 30Y + 12 seeds × 20Y)
- **Standalone Build:** `index.html` (514.9 KB, 100% offline single-file HTML)

## Module Architecture (14 Engine Modules + `src/ui.js`)
- `01`–`09`: Core RNG/Bus (`safeNum`/`safePct`), 77 Provinces/400 EC Seats, Human Core v3.3 (defensive schema & relation guards, unique `TH26.nextNpcId`, fatigue/affect balance), Data-Driven `world.constitution` + Parliament/20 Ministries (Hamilton Cabinet allocation, M.151 sitting-House PM vote, 5-yr Senate rotation), Elections/Living Clans, Macro Economy/SET-MarketCap Link/Cyclical Recessions/Debt70%, 7 Watchdogs (`SEC`/`AMLO` + `OMB` ผตผ. + realistic dismissal rate)/Media Decay/Organic Protests, External/Climate, Master Loop/Bit-Exact XSS-Hardened Save
- `10_deep_institutions.js`: 4 Army Areas (`ARMY1`–`ARMY4`), Army Chief (MOD), Police Chief (PMO), Sep Reshuffle Drama, Apr Conscription, Border Scam / Grey Capital ops
- `11_living_economy_clusters.js`: EEC (normalized) + Pattaya Special Mayor, 4 Regional Crops (dynamic `priceIdx`), 5 Tourism Hubs, 6 Giant SOEs (efficiency/fiscal link), 4-Month Ft Electricity Tariff (`ERC` connected), Songkran/Loy Krathong Soft Power (dynamic decay), Aging Workforce Strain (GDP feedback)
- `12_political_drama_backroom.js`: 6 Deep Bills (16 total, one-time reform deduplication), Quarterly Coalition Dinner Talks, Viral `#แบน<ticker>` + SEC oversight
- `13_pillars_judiciary_bot.js`: Thai Civil Service Classification (พ.ร.บ. 2551 แท่ง + เทียบซี vs การเมืองไม่มีซี), Appointment Provenance (`appointedBy`), Supreme/Admin Court, AG, DSI, Unified Bank of Thailand MPC loop (Taylor rule + Human Core), Speakers (`สภาล่ม`), 4 Armed Forces + NSC, 4 Permanent Secretaries/Technocrats (`เกียร์ว่าง`) & Sep MOI Governor promotion pipeline
- `14_regulators_welfare_lobby.js`: NBTC, ERC, TCCT (antitrust mergers), NHRC, JSCCIB (3 private lobbies), Consumer Council (active on mergers), NHSO (30-Baht cooldown + budget relief) & SSO (2.5T+ pension fund with 4-decimal dynamic tracking)
- `src/ui.js`: 15-Tab Warm Dark Gold/Amber Observer UI, 100% Thai-localized keys/traits/domains, DOM XSS-hardened numeric/style sinks, Thai IME-safe NPC search, dynamic 8-layer Map Legend, active Constitution bar, and 360px mobile-first responsive layout
