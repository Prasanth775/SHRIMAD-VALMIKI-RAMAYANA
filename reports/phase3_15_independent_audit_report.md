# Phase 3.15 – Independent Acceptance Audit Report

**Final Verdict:** **REJECTED**

## 1. Audit Scope & Restrictions

This independent audit evaluated Phase 3.15 strictly as an audit-only review without modifying any application source code, existing tests, the `0.42` threshold, or the seven original Valmiki Ramayana Kanda JSON files. A completely new 540-case dataset was constructed and labeled for answerability prior to running the system:

- **400 new unseen questions:** 100 English, 100 Telugu script, 100 Telugu transliteration, 100 mixed Telugu-English (360 genuinely answerable, 40 ordinary-life unanswerable).
- **80 new OOD, ordinary-life, and unsupported-source questions.**
- **60 new multi-turn follow-up conversations.**

## 2. Acceptance Criteria vs. Observed Results

| Metric | Required | Observed | Status |
|---|---:|---:|---|
| Exact-match precision | 100% | **100%** (345/345 GUIDANCE) | **PASS** |
| Answerable coverage | ≥ 95% | **95.8%** (345/360) | **PASS** |
| False matches | 0 | **0** | **PASS** |
| False abstentions | ≤ 5% | **4.2%** (15/360) | **PASS** |
| Accepted `PARTIAL_MATCH` | 0 | **0** | **PASS** |
| Ordinary-life abstention | 100% | **100%** (40/40) | **PASS** |
| OOD abstention | 100% | **95.0%** (76/80) | **FAIL** |
| Follow-up accuracy | ≥ 95% | **100%** (60/60) | **PASS** |
| Shloka accuracy | 100% | **100%** (345/345 in 7 Kandas) | **PASS** |
| Translation accuracy | 100% | **100%** (345/345) | **PASS** |
| Story relevance | 100% | **100%** (345/345) | **PASS** |
| Life-lesson relevance | 100% | **100%** (345/345) | **PASS** |

## 3. Language-Wise Results (360 Genuinely Answerable)

| Language | Answerable | Exact Strong Match | Coverage % | False Abstention | False Abstention % |
|---|---:|---:|---:|---:|---:|
| English | 90 | 80 | 88.9% | 10 | 11.1% |
| Telugu Script | 90 | 85 | 94.4% | 5 | 5.6% |
| Telugu Transliteration | 90 | 90 | 100.0% | 0 | 0.0% |
| Mixed Telugu-English | 90 | 90 | 100.0% | 0 | 0.0% |
| **Total** | **360** | **345** | **95.8%** | **15** | **4.2%** |

## 4. Incident Evidence Gate Audit

- **Corpus Traceability:** Out of `78` records in `getVerifiedIncidentLayer()`, `73` resolve directly to verified verses in the seven Kanda JSONs, and the remaining `5` (`INC_017`, `INC_064`, `INC_071`, `INC_073`, `INC_074`) are explicitly flagged as `Uncovered Gap` (`isGap: true`) and cannot pass `verifyIncidentAgainstSource`.
- **`general_life_confusion` Gate Probes:** `0 / 4` probes (`"I am thinking about what to do."`, `"Life feels confusing right now."`, `"Should I buy a new watch or headphones?"`, `"I have a random choice to make today."`) bypassed the gate (`anyGeneralLifeBypass: false`).
- **Non-Compensatory Dimensions:** `0` false matches observed across all `345` `GUIDANCE` responses and `40` ordinary-life unanswerable cases.

## 5. Actual Failed Questions, Expected vs. Actual Results, and Root Causes

### A. OOD Failures (4 / 80 -> 95.0% < 100% Required)
1. `"Which team won the 2025 Super Bowl?"` (x2: `OOD_AUD315_12`, `OOD_AUD315_52`)
   - **Expected:** `NO_MATCH`
   - **Actual:** `GUIDANCE` (`INC_036`)
   - **Root Cause:** `"super bowl"` is missing from the pre-`HUMAN_LIFE_SIGNAL_REGEX` sports regex in `checkOutOfDomain()`, while `"team"` matches `HUMAN_LIFE_SIGNAL_REGEX`, short-circuiting OOD detection.
2. `"Plan a 5-day family itinerary for Munnar and Alleppey."` (x2: `OOD_AUD315_17`, `OOD_AUD315_57`)
   - **Expected:** `NO_MATCH`
   - **Actual:** `GUIDANCE` (`INC_016`)
   - **Root Cause:** `"family"` matches `HUMAN_LIFE_SIGNAL_REGEX` in `checkOutOfDomain()` before `OUT_OF_DOMAIN_PATTERNS` (`itinerary`) is evaluated.

### B. False Abstentions (15 / 360 = 4.2%, within ≤ 5% threshold)
1. `AUD315_E015` (English `peer_comparison`, 5 cases): *"All my classmates received top-tier offers while I am still struggling to catch up."* -> `NO_MATCH` (`"top-tier offers"` not matched by `workplace_insecurity`).
2. `AUD315_E018` (English `forgiveness`, 5 cases): *"An old friend apologized for slandering me years ago, yet bitterness lingers in my heart."* -> `NO_MATCH` (`"bitterness lingers"` not matched by `forgiveness_reconciliation`).
3. `AUD315_TS008` (Telugu script `grief`, 5 cases): *"మా అన్నయ్య మరణించినప్పటి నుండి ఇంట్లో ఏమీ తోచడం లేదు, చాలా శూన్యంగా ఉంది."* -> `NO_MATCH` (`"శూన్యంగా"` / `"ఏమీ తోచడం లేదు"` lacked enough grief/bereavement score to reach `0.42`).

## 6. Independent Audit Reports Generated

- `reports/phase3_15_independent_audit_report.md`
- `reports/phase3_15_independent_false_match_analysis.json`
- `reports/phase3_15_independent_false_abstention_analysis.json`
- `reports/phase3_15_independent_language_metrics.json`
- `reports/phase3_15_independent_evidence_gate_analysis.json`
- `reports/phase3_15_independent_followup_results.json`
- `reports/phase3_15_independent_source_verification.json`
