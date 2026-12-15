# Final Compliance & Retrieval Quality Audit — Shrimad Valmiki Ramayana GPT

**Date:** 2026-12-03  
**Supporting Artifacts:**
- [duplicate_keys_audit.json](file:///d:/ramayana-gpt/reports/duplicate_keys_audit.json)
- [seven_kanda_corpus_coverage.json](file:///d:/ramayana-gpt/reports/seven_kanda_corpus_coverage.json)
- [deep_search_vs_legacy_evaluation.json](file:///d:/ramayana-gpt/reports/deep_search_vs_legacy_evaluation.json)
- [unseen_105_compliance_eval.json](file:///d:/ramayana-gpt/reports/unseen_105_compliance_eval.json)

---

## 1. Embedding Constraint Audit

- **Finding:** The repository **does** contain a local dense-embedding component introduced prior to Deep Search V2:
  - Package: `@huggingface/transformers@^4.3.2` ([package.json](file:///d:/ramayana-gpt/package.json))
  - Model: `Xenova/multilingual-e5-small` (384-dim vectors)
  - Index file: `data/embeddings/incident_e5_index.json`
  - Code: `loadE5VectorIndex()`, `embedQueryE5()`, `searchDenseE5()` in [hybrid-search.ts](file:///d:/ramayana-gpt/lib/phase2/hybrid-search.ts), plus `cosineSimilarity()` in [embeddings.ts](file:///d:/ramayana-gpt/lib/embeddings.ts)
- **Constraint Assessment:**
  - If the strict **"no embeddings / no vector databases / no RAG"** constraint is enforced literally, `searchDenseE5()` + `incident_e5_index.json` violates the no-embeddings restriction (even though it runs locally without an external vector database or external LLM RAG).
- **Backward-Compatible Non-Embedding Alternative Implemented:**
  - Added `useDenseE5?: boolean` to `runDeepSearchPipeline()` in [deep-search-engine.ts](file:///d:/ramayana-gpt/lib/search/deep-search-engine.ts) and `disableEmbeddings?: boolean` / `RAMAYANA_NO_EMBEDDINGS=true` in [route.ts](file:///d:/ramayana-gpt/app/api/ask/route.ts).
  - When `useDenseE5=false`, Deep Search V2 executes **zero embeddings and zero vector similarity**, relying exclusively on:
    1. Stage A–B: Multilingual NLU + Multi-query semantic expansion
    2. Stage C: Exhaustive 7-Kanda parallel **BM25F + TF-IDF + Phrase** + Structured Metadata search
    3. Stage E: **Reciprocal Rank Fusion (RRF)**
    4. Stage F–G: 12-dimension relevance + relationship-coherence gates + local trained **MLP Cross-Encoder** (`models/ramayana_ml_models_v1.json`) + adaptive second-pass search.
  - Verified in [deep_search_engine.test.ts](file:///d:/ramayana-gpt/tests/deep_search_engine.test.ts) and benchmarked on 105 unseen questions below.

---

## 2. Seven-Kanda Completeness & 61 Duplicate Keys Audit

From [duplicate_keys_audit.json](file:///d:/ramayana-gpt/reports/duplicate_keys_audit.json):
- **Total `(sarg, shloka)` collisions across the 7 JSON files:** `61`
  - `4_kishkindhakanda.json`: **`35`** collisions — **100% identical text** (`exactTextMatch: 35`). These are genuine duplicate source records.
  - `3_aranyakanda.json`: **`26`** collisions (`34:1`–`34:26`) — **distinct Shloka texts** (`differentText: 26`). In the source JSON, two different Sargas (Sarga 24 battle omens and Sarga 34 Shurpanakha–Ravana dialogue) share `sarg: 34`.
- **Defect Caught & Fixed:**
  - Previously, deduplicating solely by `${sarg}:${shloka}` excluded those **26 distinct verses** (`22,742 - 61 = 22,681`).
  - Updated [deep-search-engine.ts](file:///d:/ramayana-gpt/lib/search/deep-search-engine.ts) to deduplicate by `${sarg}:${shloka}:${text}`, preserving all **26 distinct Aranya Sarga 34 verses** while excluding only the **35 genuine duplicates** (`22,742 - 35 = 22,707` unique Shlokas across `636` Sargas and `7` Kandas).
- **Important Indexing Distinction:**
  - `sargaDocsByKanda` indexes all `636` Sargas / `22,707` unique Shlokas across all 7 Kandas for corpus coverage, while `searchSevenKandasBM25F` searches `incidentsByKanda` (the verified incident KB across all 7 Kandas) so unverified raw verses are never fabricated into stories.

---

## 3. Evaluation Quality Audit (30-Question Golden Set)

Inspecting [evaluate-deep-search-vs-legacy.ts](file:///d:/ramayana-gpt/scripts/evaluate-deep-search-vs-legacy.ts) and [deep_search_vs_legacy_evaluation.json](file:///d:/ramayana-gpt/reports/deep_search_vs_legacy_evaluation.json):
- **Relevant incidents:** Manually established prior to execution (`GLD01`–`GLD30`, `27` answerable + `3` negative controls).
- **Recall@10 caveat:** `poolIds` was taken from `deepSearchDiagnostics.topRerankedCandidates` (which caps output diagnostics at `slice(0, 8)`), so the reported `96.30%` (`26/27`) reflects `Recall@8` on the 30-question golden set — **and must NOT be extrapolated to arbitrary unseen questions**, as demonstrated by the 105-question unseen evaluation below.
- **Source verification:** Every returned incident is verified against the 7 Kanda JSONs via `verifyIncidentAgainstSource` and `validateShlokaIntegrity`; `shlokaVerifiedRate = 1.0` (`100%`).

---

## 4. Runtime Integration Audit

- **Default Activation Status:** In [route.ts](file:///d:/ramayana-gpt/app/api/ask/route.ts), `useDeepSearch` is **opt-in by default** (`process.env.RAMAYANA_DEEP_SEARCH === "true"` or `body.enableDeepSearch === true`), keeping legacy `runPhase2Pipeline` as default unless explicitly enabled.
- **Fallback & Compatibility:**
  - `enableDeepSearch: false` cleanly invokes `runPhase2Pipeline`.
  - Any runtime exception inside `runDeepSearchPipeline` is caught and falls back cleanly to `runPhase2Pipeline`.
  - Existing API response fields (`success`, `answer`, `phase3Answer`, `phase2Analysis`, `retrievalMeta`) remain 100% backward-compatible.

---

## 5. Additional 105-Question Unseen Evaluation

Evaluated **105 genuinely new unseen questions** (`U001`–`U105`: leadership, administration, career confusion, job rejection, exam fear, future fear, family, relationships, communication, decision-making, ethics, Telugu transliteration, Telugu script, plus 5 negative controls) in [unseen_105_compliance_eval.json](file:///d:/ramayana-gpt/reports/unseen_105_compliance_eval.json):

| Metric | Legacy (`runPhase2Pipeline`) | Deep Search V2 (No Embeddings) | Deep Search V2 (With `e5-small`) |
| --- | ---: | ---: | ---: |
| Guidance Returned (`100` answerable) | `69 / 100` | `70 / 100` | `70 / 100` |
| Retrieval Recall in Pool (`topReranked`) | `39.00%` | **`64.00%`** | **`69.00%`** |
| Top-3 Relevant Story Recall (`Recall@3`) | `39.00%` | `37.00%` | `36.00%` |
| Precision on Guided Answers | `56.52%` | `52.86%` | `51.43%` |
| MRR | `0.3200` | **`0.3764`** | **`0.4145`** |
| Shloka Relevance (`VERIFIED_RELEVANT_SHLOKA`) | `92.75%` | **`97.14%`** | **`100.00%`** |
| Telugu Recall@3 (`25` TE questions) | `48.00%` | `48.00%` | `44.00%` |
| Incorrect `NO_MATCH` Rate | `31.00%` | `30.00%` | `30.00%` |
| False Acceptance Rate (`5` controls) | `0.00%` (`0/5`) | `0.00%` (`0/5`) | `0.00%` (`0/5`) |

### Remaining Defects Identified Honestly
1. **NLP `situationType` Bottleneck (`30%` `NO_MATCH` on unseen paraphrases):** Even when Deep Search V2 recovers the right incident into the candidate pool (`64%–69%` vs `39%` legacy), `evaluateIncidentEvidenceGate` + `classifyCandidate` rejects candidates when `understandQuestion()` falls back to `general_life_confusion` on unseen phrasings (`U001`, `U002`, `U005`, `U006`, `U007`, `U012`, `U013`, `U016`, `U020`, `U024`, `U076`, `U091`).
2. **Top-3 Reranking Precision (`51%–56%`):** On broad unseen queries, `RecallInPool` improved strongly (`+25` to `+30` points), but Top-3 reranking still needs stronger incident-level discrimination over generic Ayodhya/Yuddha candidates.

---

## 6. Post-Edit Verification & Source Integrity

- **Targeted Vitest (`api.test.ts`, `deep_search_engine.test.ts`, `phase_exact_match_hybrid_ml.test.ts`):** `3 / 3` files passed (`17 / 17` tests) after the final edit.
- **TypeScript (`tsc --noEmit`):** Exited `0`.
- **Production Build (`next build`):** Exited `0`.
- **7-Kanda JSON SHA-256 Hashes:** All 7 original files in `data/ValmikiRamayana/` remain completely unmodified.
