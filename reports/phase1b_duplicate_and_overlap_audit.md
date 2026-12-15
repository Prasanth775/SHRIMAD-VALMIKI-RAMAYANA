# Phase 1B — Duplicate and Overlap Audit

## 1. Overlapping Primary Shloka References
Found **15** primary Shloka references shared across multiple incident/event IDs:

| Shloka Ref | Incident / Event IDs | Assessment |
|---|---|---|
| `4.66.7` | INC_006, EVT_KISHKINDHA_066 | Shared primary verse across distinct thematic/event entries; verify shloka specificity during Phase 4/6 |
| `5.13.52` | INC_002, INC_049, EVT_SUNDARA_013 | Shared primary verse across distinct thematic/event entries; verify shloka specificity during Phase 4/6 |
| `6.107.1` | INC_008, INC_048 | Shared primary verse across distinct thematic/event entries; verify shloka specificity during Phase 4/6 |
| `2.100.15` | INC_011, EVT_AYODHYA_100 | Shared primary verse across distinct thematic/event entries; verify shloka specificity during Phase 4/6 |
| `2.19.1` | INC_012, EVT_AYODHYA_019 | Shared primary verse across distinct thematic/event entries; verify shloka specificity during Phase 4/6 |
| `2.27.1` | INC_016, INC_062 | Shared primary verse across distinct thematic/event entries; verify shloka specificity during Phase 4/6 |
| `6.18.3` | INC_021, EVT_YUDDHA_018 | Shared primary verse across distinct thematic/event entries; verify shloka specificity during Phase 4/6 |
| `4.30.1` | INC_027, INC_050 | Shared primary verse across distinct thematic/event entries; verify shloka specificity during Phase 4/6 |
| `4.18.18` | INC_056, EVT_KISHKINDHA_018 | Shared primary verse across distinct thematic/event entries; verify shloka specificity during Phase 4/6 |
| `6.22.45` | INC_032, EVT_YUDDHA_022 | Shared primary verse across distinct thematic/event entries; verify shloka specificity during Phase 4/6 |
| `3.37.2` | INC_035, EVT_ARANYA_037 | Shared primary verse across distinct thematic/event entries; verify shloka specificity during Phase 4/6 |
| `5.11.1` | INC_069, INC_063 | Shared primary verse across distinct thematic/event entries; verify shloka specificity during Phase 4/6 |
| `2.109.13` | INC_053, EVT_AYODHYA_109 | Shared primary verse across distinct thematic/event entries; verify shloka specificity during Phase 4/6 |
| `1.26.5` | INC_057, EVT_BALA_026 | Shared primary verse across distinct thematic/event entries; verify shloka specificity during Phase 4/6 |
| `6.112.26` | INC_058, INC_066, EVT_YUDDHA_111 | Shared primary verse across distinct thematic/event entries; verify shloka specificity during Phase 4/6 |

## 2. `sourceRecordId` Collision Audit (`getVerifiedIncidentLayer()`)
- `COMPREHENSIVE_SEVEN_KANDA_EVENTS` contains `27` entries, of which `16` were omitted by `getVerifiedIncidentLayer()` because `fromComprehensiveEvent()` keyed `map` by `categoryId || id`, colliding with curated `INC_*` records sharing the same `CAT_*` category ID.
- All `16` omitted `EVT_*` entries are documented in `reports/phase1b_incident_inventory.json` (`recoveredEvtRecords`).
