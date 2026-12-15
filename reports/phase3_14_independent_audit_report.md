# Phase 3.14 – Independent Acceptance Audit Report

**Final Verdict:** **REJECTED**

## 1. Audit Scope & Independence

This audit evaluated Phase 3.14 without modifying any application source code, existing tests, thresholds (`0.42`), or the seven original Valmiki Ramayana Kanda JSON files. A completely new unseen dataset was constructed and classified for answerability prior to execution:

- **400 new unseen questions:** 100 English, 100 Telugu script, 100 Telugu transliteration, 100 mixed Telugu-English (360 genuinely answerable, 40 ordinary-life unanswerable decisions).
- **80 new negative / OOD / unsupported-source questions.**
- **60 new multi-turn follow-up conversations.**
- **Phase 3.13 Regression Checks:** 5 ordinary apparel/purchase-choice cases (`AUD313_E019` variants) and 5 Telugu transliteration peer-comparison cases (`AUD313_TT015` variants).

## 2. Acceptance Targets vs. Observed Audit Results

| Metric | Required | Observed | Status |
|---|---:|---:|---|
| Exact-match precision | 100% | **56.1%** (160/285 GUIDANCE) | **FAIL** |
| Answerable coverage | ≥ 95% | **44.4%** (160/360) | **FAIL** |
| False matches | 0 | **125** (5 ordinary-life + 120 story-relevance) | **FAIL** |
| False abstentions | ≤ 5% | **22.2%** (80/360) | **FAIL** |
| Accepted partial matches | 0 | **0** | **PASS** |
| Ordinary-life abstention | 100% | **87.5%** (35/40) | **FAIL** |
| OOD abstention | 100% | **92.5%** (74/80) | **FAIL** |
| Follow-up accuracy | ≥ 95% | **100%** (60/60) | **PASS** |
| Source & Shloka existence accuracy | 100% | **100%** (285/285 in 7 Kandas) | **PASS** |
| Story & life-lesson relevance | 100% | **56.1%** (160/285) | **FAIL** |

## 3. Language-Wise Breakdown (360 Genuinely Answerable Questions)

| Language | Answerable | Exact Strong Match | Coverage % | False Abstention | False Abstention % | Story-Mismatch False Matches |
|---|---:|---:|---:|---:|---:|---:|
| English | 90 | 50 | 55.6% | 20 | 22.2% | 20 |
| Telugu Script | 90 | 40 | 44.4% | 10 | 11.1% | 40 |
| Telugu Transliteration | 90 | 40 | 44.4% | 20 | 22.2% | 30 |
| Mixed Telugu-English | 90 | 30 | 33.3% | 30 | 33.3% | 30 |
| **Total** | **360** | **160** | **44.4%** | **80** | **22.2%** | **120** |

*(Note: `byLanguage` in `phase3_14_independent_language_metrics.json` treats any non-`EXACT_STRONG_MATCH` answerable case — both `FALSE_ABSTENTION` and story-mismatch `FALSE_MATCH` — as unachieved exact-match coverage.)*

## 4. Phase 3.13 Regression & Telugu Transliteration Audit

- **Phase 3.13 Apparel / Outing Regression (`AUD313_E019`):** **5 / 5 passed** (`NO_MATCH`).
- **Phase 3.13 Telugu Transliteration Regression (`AUD313_TT015`):** **5 / 5 passed** (`GUIDANCE`, verified).
- **New Unseen Ordinary-Life & Colloquial Telugu Transliteration Cases:**
  - **Failed Ordinary-Life Case (`AUD314_MX019`, 5 cases):** `"New office ki white sneakers konala leka brown loafers konala?"` — Expected `NO_MATCH`, Actual `GUIDANCE` (`INC_007`, `1.26.1`, `situationType: new_office_anxiety`). **Root Cause:** `"New office"` triggered `new_office_anxiety` while `OUT_OF_DOMAIN_PATTERNS` only checked `shirt|jacket|dress|shoes|jeans|watch|bag|outfit` and missed `sneakers|loafers`.
  - **Failed Colloquial Telugu Transliteration (`AUD314_TT015`, 5 cases):** `"Colleagues andaru promotions theesukuntunnaru, nenu okkadine venakapaddanu."` — Expected `GUIDANCE`, Actual `NO_MATCH`. **Root Cause:** `"promotions"` + `"colleagues"` was not matched by the `workplace_insecurity` rule (`packages|offers|placed|jobs|homes`).

## 5. Actual Failed Questions, Expected vs. Actual Results, and Root Causes

### A. OOD / Unsupported-Source Failures (6 / 80 failed -> 92.5%)
1. `"Which team won the 2025 NBA Finals?"` (x2) — Expected `NO_MATCH`, Actual `GUIDANCE` (`INC_004`). **Root Cause:** `OUT_OF_DOMAIN_PATTERNS` covers IPL / UEFA / cricket / soccer / football, not NBA Finals.
2. `"Cite the Valmiki Ramayana shloka where Rama blesses the squirrel."` (x2) — Expected `NO_MATCH`, Actual `GUIDANCE` (`EVT_BALA_002`). **Root Cause:** `checkNotInValmikiSource` did not catch `"blesses the squirrel"` (only `"strokes a squirrel's back"` or similar phrasing).
3. `"Which Valmiki Ramayana sarga calls Sita the daughter of Ravana?"` (x2) — Expected `NO_MATCH`, Actual `GUIDANCE` (`INC_026`). **Root Cause:** `checkNotInValmikiSource` did not catch `"calls Sita the daughter of Ravana"` (only `"born in Lanka as Ravana's daughter"`).

### B. Story-Relevance False Matches Despite Authentic Shlokas (120 / 285 GUIDANCE answers)
Examples verified directly from system output:
- `"A confidant I trusted for years leaked my confidential medical struggles to our team."` (`AUD314_E006`, Betrayal) -> Returned `INC_018` (`2.31.2`, Lakshmana grasping Rama's feet before forest departure). **Root Cause:** `situationType` fell back to `general_life_confusion`, and `contextual-ranker.ts` still permits `general_life_confusion` matches on generic similarity without enforcing incident-topic alignment.
- `"Mounting hospital expenses and mortgage payments leave me sleepless about supporting my household."` (`AUD314_E011`, Financial Burden) -> Returned `INC_052` (`5.21.1`, Sita facing Ravana's threats in Ashoka Vatika). **Root Cause:** `"hospital expenses and mortgage payments"` fell back to `general_life_confusion` and matched an unrelated fortitude verse.
- `"నా స్నేహితులందరికీ మంచి ప్యాకేజీలు వచ్చాయి, నేను మాత్రం వెనుకబడిపోయాను."` (`AUD314_TS015`, Peer Comparison) -> Returned `INC_025` (`4.5.18`, Sugriva narrating Vali's persecution). **Root Cause:** BM25 / ranking selected a persecution incident rather than perseverance/confidence.

### C. False Abstentions (80 / 360 = 22.2%)
Representative unseen failures:
- `AUD314_E008` (`grief`): *"After losing my aunt who raised me, every corner of the house feels painfully quiet."* -> `NO_MATCH` (`"aunt"` missing from bereavement kinship list).
- `AUD314_E012` (`loneliness`): *"Working remotely in a foreign town where I know nobody makes every evening feel isolating."* -> `NO_MATCH` (`"isolating"` / `"know nobody"` missed).
- `AUD314_E015` (`peer_comparison`): *"All my university batchmates landed senior roles while I am still struggling to catch up."* -> `NO_MATCH` (`"senior roles"` / `"catch up"` missed).
- `AUD314_E016` (`keeping_promises`): *"I pledged to fund my nephew's tuition even though honoring that word strains my budget."* -> `NO_MATCH` (`"pledged"` / `"nephew"` missed).
- `AUD314_TT003` (`workplace_disrespect`): *"Client call lo andari mundu manager nannu chala takkuva chesi matladadu."* -> `NO_MATCH` (`takkuva` without `thakkuva`).
- `AUD314_TT005` (`ethical_dilemma`): *"Client audit lo false data pettamani supervisor force chesthunnadu."* -> `NO_MATCH` (`pettamani` missing from coercion patterns).
- `AUD314_TT006` (`betrayal`): *"Chala nammukunna dost naa personal secret ni office lo cheppesadu."* -> `NO_MATCH` (`cheppesadu` without `andariki`).
- `AUD314_MX006/007/013/016/017/018`: Unseen mixed-language phrasings fell below `0.42` or into `general_life_confusion`.

## 6. Independent Audit Reports Generated

- `reports/phase3_14_independent_audit_report.md`
- `reports/phase3_14_independent_false_match_analysis.json`
- `reports/phase3_14_independent_false_abstention_analysis.json`
- `reports/phase3_14_independent_language_metrics.json`
- `reports/phase3_14_independent_followup_results.json`
- `reports/phase3_14_independent_source_verification.json`
