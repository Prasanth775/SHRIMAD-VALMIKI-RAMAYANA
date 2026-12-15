# Shrimad Ramayana GPT — Complete Technical Root-Cause Audit

**Audit Date:** 2026-11-30  
**Scope:** End-to-end audit of Question Understanding, NLP, Intent Classification, Retrieval, Relevance Ranking, Shloka Matching & Verification, English/Telugu Translations, Life Lesson Generation, Cross-Validation, Abstention, API Integration, Frontend, and Test Suite.  
**Strict Constraints Verified:**
- Local Seven-Kanda JSON files in `data/ValmikiRamayana/` remain unmodified (SHA-256 baseline recorded).
- Zero RAG, zero embeddings, zero vector databases in active Phase 1/2/3 pipelines (legacy `lib/embeddings.ts` and `data/embeddings/dataset_embeddings.json` exist on disk but are unused by active retrieval).

---

## 1. Executive Summary

Although all 446 existing Vitest tests and `tsc --noEmit` pass at baseline, **the test suite primarily validates response structure, non-empty fields, and broad categorical checks rather than semantic relevance, shloka-to-story accuracy, or translation fidelity**.

Running a 15-query real-world diagnostic against `generatePhase3Answer` revealed severe, systemic defects:
1. **Unrelated Story Matches Promoted to `STRONG_THEMATIC_MATCH`**:
   - *"I am stressed about paying my monthly rent and debts"* → returned `INC_041` (*Rama Disarms Parashurama's Wrath*, `1.76.7`, `STRONG_THEMATIC_MATCH`, score `0.4591`).
   - *"My manager is taking credit for my work and I feel angry"* → returned `INC_058` (*Rama Orders Honorable Rites for Fallen Ravana*, `6.111.1`, `STRONG_THEMATIC_MATCH`, score `0.4472`).
   - *"I keep comparing myself with my colleagues and feel insecure"* → misclassified as *"Leadership and team morale challenges"* and returned `INC_032` (*Construction of Setu by Nala*, `6.22.45`).
   - *"My father and I are having constant arguments about my career choice"* → misclassified as *"Career rejections, unemployment, and professional uncertainty"* (ignoring the father-child conflict) and returned `EVT_BALA_042` (*Bhagiratha's tapas*).
   - *"I am nervous about giving a presentation in my new office"* → returned `NO_MATCH` despite relevant self-confidence/stage-composure incidents (e.g., `INC_001` Jambavan awakening Hanuman) existing in the corpus.
2. **Shloka-to-Story & Sanskrit-to-Translation Mismatches (44/70 Incidents Flagged)**:
   - 8 Shloka references are duplicated across 17 incidents (`5.11.1` used 3 times; `4.66.7`, `5.13.52`, `6.107.1`, `2.27.1`, `4.30.1`, `4.1.1`, `6.111.1` used twice each).
   - Many incidents blindly cite verse `.1` (the opening verse of a Sarga) rather than the actual verse where the incident or teaching occurs (e.g., `INC_058` claims Ravana's funeral rites at `6.111.1`, which is actually Matali speaking to Rama before Ravana is slain).
   - Multiple incidents have `englishMeaning` and `teluguMeaning` that translate a **different** verse or inject narrative summary not present in the cited Sanskrit text (e.g., `INC_006` at `4.66.7` has the Sanskrit of `4.66.7` paired with the English/Telugu translation of a later verse mentioning Vishnu's Trivikrama stride; `INC_032` at `6.22.45` has the Ocean's speech to Rama paired with a summary of Nala building the bridge).
3. **Architecture Fragmentation in `/api/ask`**:
   - `app/api/ask/route.ts` runs three separate pipelines (`runPhase2Pipeline`, `generatePhase3Answer`, and `searchRamayanaRanked` + `generateRamayanaAnswer`), and only syncs legacy `answer` with `phase3Answer` when `answer.kanda !== topP3.kandaName`. If both pick the same Kanda, `answer` and `phase3Answer` can contradict each other.

---

## 2. Baseline Source Integrity (SHA-256 Hashes)

Recorded before any code changes:
- `1_balakanda.json` (2,173 verses): `802991887DC781979AF03FAE3ED7530AB71BD06EEEB5D29BD7E3E6D6778CA4CE`
- `2_ayodhyakanda.json` (4,307 verses): `E018A3611CD7C3778A02B039C50A38C8AA6B76130A18183B8545B68BB41B2672`
- `3_aranyakanda.json` (2,447 rows, 2,421 unique): `0D23F209CF9E6FDB26C3FBA283DBCDDA7EA13827C093EB1511F6CF502504A69B`
- `4_kishkindhakanda.json` (2,369 rows, 2,334 unique): `4B7C1793ED1D2DC279D1EEAF9381B298629B1DFDD4F1187A1AAAA7BE7C3E24E3`
- `5_sundarakanda.json` (2,810 verses): `DA0D824A5E644075DA9EA68A4BF298EAAD4E232A3775DE65FCB69C687017A358`
- `6_yudhhakanda.json` (5,173 verses): `6BB98DC7B6B91A32A9DC155692182FE488A0A797FD34ECFD3289549E58232134`
- `7_uttarakanda.json` (3,463 verses): `47950CF1235507E578AD40291C59DD837CE70C2D58E51F64BAF36875F9F02263`

---

## 3. Module-by-Module Audit

| Module | File(s) | Identified Problems & Root Causes | Priority |
|---|---|---|---|
| **Question Understanding & NLP** | `lib/nlp/question-understanding.ts`, `lib/nlp/intent-profile.ts` | 1. `actualProblem` uses a brittle `if/else if` chain where `career` precedes `family` (causing father-child career arguments to lose family conflict context) and `colleague`/`team` collapses peer comparison into leadership.<br>2. Does not cleanly separate fear subtypes (exam vs workplace vs presentation vs failure vs general), loneliness subtypes (isolation vs betrayal vs rejection vs separation), or anger subtypes (frustration vs disrespect vs injustice vs disappointment).<br>3. `checkOutOfDomain` misses device/hardware queries like `"My laptop battery is draining fast"`. | **P0** |
| **Story Retrieval & Relevance** | `lib/phase2/dynamic-retrieval.ts`, `lib/phase2/relevance-analyzer.ts`, `lib/phase2/contextual-ranker.ts` | 1. `tokenOverlap()` normalizes by `Math.max(2, Math.min(aTokens.length, 4))`, so matching just 2 generic words yields `1.0` similarity.<br>2. `classifyCandidate()` promotes any candidate with `contextualScore >= 0.38` to `STRONG_THEMATIC_MATCH` without requiring conflict/situation/principle alignment.<br>3. Missing hard-negative checks for financial debt vs Parashurama's wrath, credit-stealing vs Ravana's rites, peer comparison vs Setu construction, etc. | **P0** |
| **Shloka Index & Grounding** | `lib/incidents/seven-kanda-index.ts`, `lib/incidents/comprehensive-seven-kanda-index.ts` | 1. 44/70 non-gap incidents use `.1` opening verses or have character/entity mismatches between `sanskrit` and `englishMeaning`.<br>2. 8 Shloka refs are duplicated across 17 incidents.<br>3. Several `englishMeaning` / `teluguMeaning` fields paraphrase the story or translate adjacent verses rather than the cited Sanskrit Shloka. | **P0** |
| **Shloka Verification** | `lib/phase2/source-verification.ts` | 1. Only verifies `supportingShlokaEvidence[0]`, ignoring additional shlokas.<br>2. Does not verify Shloka-to-Story alignment, Shloka-to-Question relevance, or Sanskrit-to-Translation consistency (e.g., entity/concept parity).<br>3. `explanation-engine.ts` overwrites all `supportingShlokas[i].sanskrit` with `exactSourceSanskrit` of index 0. | **P0** |
| **Translation Engine** | `lib/phase2/incident-understanding.ts`, `lib/phase2/explanation-engine.ts`, `lib/nlp/shloka-explainer.ts` | 1. Does not separate literal/curated translation provenance (`Published/Local Source` vs `AI-Generated Rendering`).<br>2. Word-by-word meaning (`shloka-explainer.ts`) is not surfaced in `Phase3IncidentCard`.<br>3. Mismatched English/Telugu translations in `seven-kanda-index.ts` corrupt downstream lessons. | **P0** |
| **Life Lesson & Answer Generation** | `lib/phase3/answer-generator.ts`, `lib/phase2/explanation-engine.ts` | 1. Does not enforce strict derivation order (`Shloka → Verified Translation → Context → Core Principle → Life Lesson → Modern Application`).<br>2. Does not clearly separate `Scriptural Message`, `Story Context`, `Modern Life Application`, and `Practical Guidance` in `Phase3IncidentCard`. | **P1** |
| **Cross-Validation & Abstention** | `lib/phase2/pipeline.ts`, `lib/phase3/answer-generator.ts` | 1. No unified cross-validation gate verifying all 10 components together before output.<br>2. When a candidate fails shloka/translation/lesson consistency, the system does not reject and fall back to the next valid candidate or abstain cleanly. | **P0** |
| **API & Legacy Sync** | `app/api/ask/route.ts` | 1. Calls `runPhase2Pipeline` twice (directly and via `generatePhase3Answer`).<br>2. Syncs legacy `answer` with `phase3Answer` only on `kanda` mismatch rather than incident/shloka mismatch. | **P1** |
| **Test Suite** | `tests/phase3.test.ts`, `tests/regression-100.test.ts`, etc. | Tests check structure (`responseType`, non-empty strings) instead of semantic relevance, shloka-to-translation fidelity, and abstention on unrelated matches. | **P1** |

---

## 4. Proposed Corrections & Regression Risks

1. **Phase 2 (Problem Understanding)**: Refactor `question-understanding.ts` and `intent-profile.ts` to extract structured `situationType`, `conflictType`, `underlyingCause`, `expectedGuidance`, and `contextualDetails` without brittle single-branch overrides; expand out-of-domain and Telugu/transliteration coverage.
   - *Risk:* Existing tests expecting specific `actualProblem` strings; mitigate by preserving `primaryProblem`/`actualProblem` compatibility while enriching structured fields.
2. **Phase 3 & 8 (Story Retrieval & Ranking)**: Fix `tokenOverlap` normalization (use proper precision/recall F1 over content tokens), require multi-dimensional conflict + situation + principle alignment for `STRONG_THEMATIC_MATCH`, add contradiction/mismatch rules, and calibrate thresholds on an independent benchmark.
   - *Risk:* Legitimate matches dropping below threshold; mitigate by tuning and testing across all existing + new benchmark cases.
3. **Phase 4 & 5 (Shloka Verification & Translation Accuracy)**:
   - Audit and fix mismatched Shloka references and English/Telugu translations in `seven-kanda-index.ts` against the exact 7-Kanda JSONs.
   - Upgrade `source-verification.ts` to verify *every* supporting shloka, verify surrounding Sarga context, verify Sanskrit-to-Translation entity/concept consistency, and independently score Shloka-to-Question relevance.
   - Separate Original Sanskrit, English Translation (with provenance), Telugu Translation, Word-by-Word Meaning (from `shloka-explainer.ts`), and Contextual Explanation.
4. **Phase 6 & 7 (Life Lesson & Cross-Validation)**:
   - Enforce `Shloka → Verified Translation → Context → Core Principle → Life Lesson → Modern Application` and add a `crossValidateAnswer()` gate in Phase 2/3 that rejects inconsistent candidates, tries alternatives, or abstains.
5. **Phase 9, 10, 11**:
   - Standardize abstention message, unify `app/api/ask/route.ts` so `runPhase2Pipeline` is not duplicated and `answer` never diverges from `phase3Answer`, build a new ground-truth benchmark dataset, run all regression + build + hash checks, and write final reports.
