# Phase 3.11 Exact Strong Match Architecture

## 1. Core Principles Preserved
- **Zero `PARTIAL_MATCH` Acceptance:** `classifyAndRankCandidates` (`lib/phase2/contextual-ranker.ts`) and `validatePhase3Response` (`lib/phase3/response-validator.ts`) reject all `PARTIAL_MATCH` and `UNRELATED` candidates as `NO_MATCH` / `INSUFFICIENT_EVIDENCE`.
- **Thresholds Unchanged:** `contextualScore >= 0.42`, `situationSimilarity >= 0.25`, `lifePrincipleRelevance >= 0.22`, `contradictionPenalty < 0.25`.
- **Non-RAG, Deterministic Architecture:** Uses only the seven original Valmiki Ramayana Kanda JSON files in `data/ValmikiRamayana/`, BM25 + 12-dimension semantic relevance + strict validator.

## 2. Phase 3.11 Semantic Recall & Multilingual Enhancements
- **Telugu Script & Mixed-Language Normalization (`lib/nlp/question-understanding.ts`):** Removed JS `\b` word-boundary bugs around Telugu Unicode (`\u0C00-\u0C7F`), separated `తప్పుడు పని` (unethical pressure) from `తప్పు` (past mistake/guilt), mapped `సామర్థ్యం` / `నమ్మకం కలగడం లేదు` to self-doubt rather than indecision, added `backstab` / `gurthimpu ravatledhu` / `thana peru tho` / `evaru matladaru` / `parents health baaledhu` / `kutumbanni nadipinchalo`, and expanded sports/trivia OOD coverage (`uefa`, `champions league`).
- **Fine-Grained Intent Extraction (`lib/nlp/intent-profile.ts`):** Added patterns for `FAMILY_RESPONSIBILITY` (caregiving & livelihood), `FINANCIAL_STRESS`, `WORKPLACE_UNETHICAL`, `PATIENCE_WAIT` (discipline/focus), `MORAL_DILEMMA_DUTY`, and `OVERTHINKING_RUMINATION`.
- **12-Dimension Relevance & Candidate Recall (`lib/phase2/relevance-analyzer.ts`, `lib/phase2/pipeline.ts`):** Added modern-to-Ramayana context synonyms, blended `contextSimilarity` when modern-only terms appear, expanded `emoMap`, filtered Telugu grammatical particles in `GENERIC_WORDS` to stop `tokenOverlap` denominator dilution, and broadened BM25 candidate discovery (`maxCandidates: 20`) prior to strict filtering.
