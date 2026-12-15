# Semantic Root-Cause Audit

**Date:** 2026-12-03  
**Baseline Audited:** `reports/hardcore_1000_eval.json` (700 answerable + 300 negative controls, `SHA-256: 750397D9913C40A8E6957FFEB480A96FBA942A5E9EE9A6A23F525D85A7166DC2`)  
**Pipeline Traced:** `app/api/ask/route.ts` → `lib/nlp/question-understanding.ts` → `lib/search/deep-search-engine.ts` → `lib/search/corpus-ontology.ts` → `lib/search/ltr-ranker.ts` → `lib/phase2/pipeline.ts` → `lib/phase2/incident-evidence.ts` → `lib/phase3/exact-match-gate.ts`.

---

## 1. Baseline Failure Breakdown

| Metric | Baseline (1,000-Q) |
| --- | --- |
| Candidate Pool Recall | `301/700 (43.00%)` |
| Recall@3 | `300/700 (42.86%)` |
| Top-1 Accuracy | `252/700 (36.00%)` |
| Precision@3 (over Guided) | `300/493 (60.85%)` |
| Incorrect NO_MATCH | `207/700 (29.57%)` |
| False Acceptance (Controls) | `15/300 (5.00%)` |
| Shloka Semantic Relevance | `493/493 (100.00%)` |
| Sanskrit / English / Telugu Verification | `493/493 (100.00%)` |

---

## 2. Exact Root Causes Identified

1. **Candidate Pool Absence Dominates Top-3 Misses (`192/193 = 99.48%` of Top-3 misses):**
   - Auditing `failedCases.top3Miss` (`193` items) showed `192` were `absentFromPool` (`poolHit: false`) and only `1` was `inPoolButMisranked`.
   - When unseen indirect, sarcastic, short-complex, or consequence-only phrasings missed regex branches in `lib/nlp/question-understanding.ts`, `situationType` fell back to `general_life_confusion`, yielding only raw surface tokens and failing to inject domain-grounded Ramayana concepts.
2. **Incorrect NO_MATCH (`207/700 = 29.57%`):**
   - All `207` `NO_MATCH` cases had `situationType` unresolved or blocked by `evaluateIncidentEvidenceGate` (`lib/phase2/incident-evidence.ts`) because several valid situation-to-incident compatibility links were missing (`INC_010` lacked `grief_bereavement`; `INC_020`/`INC_022` lacked `family_separation`; `INC_002`/`INC_004`/`INC_068` lacked `jealousy_comparison`; `INC_031` lacked `leadership_conflict` and `keeping_promises`).
3. **False Acceptances (`15/300 = 5.00%`):**
   - **7 Non-Valmiki Controls** (`HC_NEG_242`, `257`, `261`, `262`, `263`, `266`, `270`): `checkNotInValmikiSource` missed paraphrases (`"draws a protective line around Sita's hut"`, `"Rama eats half-bitten berries"`, `"Ravana lifts and drops Shiva's bow"`) and non-Valmiki characters (`Kakabhushundi`, `Sulochana`, `Kalanemi`) as well as modern anachronisms (`"Jatayu piloted a jet engine"`).
   - **4 Poisoned OOD Controls** (`HC_NEG_008`, `011`, `012`, `053`): `"flight ticket to Sri Lanka"`, `"postal pin code for Bharata Nagar"`, `"weather forecast for Lakshmana Colony"`, and `"HTML5 video autoplay fail on Chrome"` bypassed `checkOutOfDomain` because `HUMAN_LIFE_SIGNAL_REGEX` (`"fail"`) or missing top-block rules allowed them through.
   - **3 General OOD Controls** (`HC_NEG_078` Telugu phone battery, `HC_NEG_117` railway hall ticket download link, `HC_NEG_213` 15-year vs 30-year fixed mortgage).
   - **1 Ambiguous Noise Control** (`HC_NEG_293`: `"Please ignore this test message."`).
4. **Lexical Collision Bugs:**
   - `"rent"` in peer-comparison queries (`"still rent a cramped studio"`) triggered `financial_debt` before `jealousy_comparison`.
   - `(hasMarriage || hasFamily) && hasDistance` was incomplete (only `hasMarriage && hasDistance` routed to `family_separation`).
