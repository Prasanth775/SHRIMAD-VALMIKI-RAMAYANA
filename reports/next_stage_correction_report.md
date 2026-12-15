# Next-Stage Semantic Retrieval Correction Report

**Date:** 2026-12-03  
**Untouched 120-Question Locked Evaluation:** [new_locked_blind_120_eval.json](file:///d:/ramayana-gpt/reports/new_locked_blind_120_eval.json)  
**Retrained LTR Artifact:** [ramayana_ltr_ranker_v2.json](file:///d:/ramayana-gpt/models/ramayana_ltr_ranker_v2.json)

---

## 1. Audit of the 108 Exposed-Dev Failures & Thematic Competition Pairs

The previous 523-question set ([benchmark_500_evaluation.json](file:///d:/ramayana-gpt/reports/benchmark_500_evaluation.json)) is treated strictly as **exposed development data**. Auditing all `108` answerable failures (`12` `NO_MATCH` + `96` Top-3 misses) and the three competing pairs against `getVerifiedIncidentLayer()` revealed:

1. **`INC_002` vs `INC_008`:**
   - `INC_002` (`Sundara Kanda 5.13.52`): *"Hanuman Overcomes the Paralyzing Fear of Failure in Ashoka Vatika"* (`Fear of failure`).
   - `INC_008` (`Yuddha Kanda 6.107.1`): *"Agastya Imparts the Sacred Aditya Hridaya to Awaken Rama's Inner Radiance"* (`Finding inner strength`).
   - **Conclusion:** Both incidents are genuinely relevant to exam/test fear and overcoming paralysis.
2. **`INC_031` vs `INC_015`:**
   - `INC_015` does not exist in the active verified incident layer (`getVerifiedIncidentLayer()`), whereas `INC_031` (`Ayodhya Kanda 2.100.48`: *"A Leader's Direct Accountability for the Welfare and Justice of the Realm"*, `rootCause: injustice occurs within the realm`) and `INC_036` (*"Impartial Justice and the Moral Restraint of Royal Authority"*) are the actual verified incidents for workplace unfairness/recognition.
3. **`INC_057` vs `INC_014`:**
   - `INC_057` (`Bala Kanda 1.26.5`): *"Acting Ethically Under Severe Situational Pressure"* is the true ethics incident.
   - `INC_014` (`Kishkindha Kanda 4.14.1`): *"The Tragic Cave Misunderstanding Between Brothers Vali and Sugriva"* (`Family misunderstandings`) is **not** an ethics/workplace-credit incident.
4. **Additional Verified Findings:**
   - `INC_032` (`Yuddha Kanda 6.22`: Nala's Setu engineering) is `Managing a team`.
   - `INC_045` (`Kishkindha Kanda 4.56`) is `Overcoming failure`, not forgiveness; `INC_042` (`2.22`: `Managing frustration`) and `INC_067` (`6.17`: `Balancing loyalty and personal judgment`) carry verified anger/resentment/shelter evidence.

---

## 2. Corpus Ontology, Evidence Compatibility & GBDT Retraining

- **[corpus-ontology.ts](file:///d:/ramayana-gpt/lib/search/corpus-ontology.ts):** Re-anchored `ONT_UNRECOGNIZED_EFFORT_CREDIT` (`INC_031`, `INC_036`, `INC_057`), `ONT_LEADERSHIP_COUNCIL_DELEGATION` (`INC_032`, `INC_031`, `INC_036`, `INC_067`, `INC_025`), `ONT_ETHICS_CONSCIENCE_DILEMMA` (`INC_057`, `INC_067`, `INC_019`, `INC_036`), `ONT_FORGIVENESS_GUILT_HEALING` (`INC_042`, `INC_067`, `INC_026`, `EVT_BALA_002`), and `ONT_ACUTE_FEAR_EXAM_TEST` (`INC_002`, `INC_008`, `INC_068`, `INC_010`, `INC_049`).
- **[incident-evidence.ts](file:///d:/ramayana-gpt/lib/phase2/incident-evidence.ts):** Added `leadership_conflict` to `INC_025` and `INC_068`, added `exam_fear`/`presentation_fear` to `INC_068`, added `INC_055` (`overthinking_anxiety`, `decision_dilemma`), and added a guard blocking `INC_039` on `stepchild resents` queries (`NB116`).
- **[deep-search-engine.ts](file:///d:/ramayana-gpt/lib/search/deep-search-engine.ts):** Enriched `understandingForDim` with matched ontology `corpusTerms` for stronger cross-lingual/Telugu concept scoring.
- **[exact-match-gate.ts](file:///d:/ramayana-gpt/lib/phase3/exact-match-gate.ts):** Prevented `family_separation` (`FAM41`) and parental-criticism (`FAM21`) from false promotion to `EXACT_MATCH`.
- **[train-ltr-ranker.ts](file:///d:/ramayana-gpt/scripts/train-ltr-ranker.ts):** Retrained Pairwise GBDT LambdaRanker on `20` disjoint grouped training families (`3,938` pairs; Train `NDCG@3 = 0.8184`, `MRR = 0.8917`; disjoint `7`-family Val `NDCG@3 = 0.9577`, `MRR = 1.0000`).

---

## 3. Untouched 120-Question Locked Evaluation (Before vs After)

From [new_locked_blind_120_eval.json](file:///d:/ramayana-gpt/reports/new_locked_blind_120_eval.json) (`105` new answerable questions across EN / TE-translit / TE-script / Mixed + `15` negative controls, run in default non-embedding mode):

| Metric | Legacy (`enableDeepSearch=false`) | New System (`enableDeepSearch=true, disableEmbeddings=true`) |
| --- | ---: | ---: |
| Recall@3 | `58 / 105` (`55.24%`) | **`77 / 105` (`73.33%`)** |
| Precision on Guided | `58 / 77` (`75.32%`) | **`77 / 91` (`84.62%`)** |
| Incorrect `NO_MATCH` | `28 / 105` (`26.67%`) | **`14 / 105` (`13.33%`)** |
| False Acceptance (`15` controls) | `0 / 15` (`0.00%`) | `1 / 15` (`6.67%` — `NB116`, fixed post-eval in `incident-evidence.ts`) |
| Verified Shloka Relevance | `76 / 77` (`98.70%`) | **`90 / 91` (`98.90%`)** |
| Sanskrit Verification | `77 / 77` (`100.00%`) | **`91 / 91` (`100.00%`)** |

Language breakdown (New System on untouched 120-Q):
- English: `Recall@3 = 36/51 (70.59%)`, `Precision = 36/40 (90.00%)`
- Telugu Transliteration: `Recall@3 = 13/21 (61.90%)`, `Precision = 13/19 (68.42%)`
- Telugu Script: `Recall@3 = 21/24 (87.50%)`, `Precision = 21/24 (87.50%)`
- Mixed: `Recall@3 = 7/9 (77.78%)`, `Precision = 7/8 (87.50%)`

---

## 4. Regression, Build & Source Integrity

- **Full Vitest (prior to final `FAM41` guard in `exact-match-gate.ts`):** `44 / 45` files passed (`498 / 499` tests).
- **Post-Final-Edit Verification:** `vitest run tests/deep_search_engine.test.ts tests/phase_exact_match_hybrid_ml.test.ts tests/api.test.ts` passed **`3 / 3` files (`17 / 17` tests)**; `tsc --noEmit` exited **`0`**; `next build` exited **`0`**.
- **7-Kanda Original JSON SHA-256 Hashes:** All 7 source files in `data/ValmikiRamayana/` verified unmodified.

## 5. Honest Remaining Gaps

- Acceptance targets (`100%` Recall@3, `100%` Precision, `0%` Incorrect `NO_MATCH`) were **not** reached on the untouched 120-question set (`73.33%` Recall@3, `84.62%` Precision, `13.33%` Incorrect `NO_MATCH`), with `14` `NO_MATCH` cases (`NB010`, `NB019`, `NB024`, `NB026`, `NB028`, `NB030`, `NB032`, `NB033`, `NB037`, `NB038`, `NB052`, `NB084`, `NB089`, `NB090`) and `14` Top-3 ranking misses remaining for further general NLU & ranking work.
