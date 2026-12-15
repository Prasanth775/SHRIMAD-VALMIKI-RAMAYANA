# Phase 3.10 – Exact Strong Match Architecture

## Pipeline Flow (Zero RAG / Zero Embeddings / Zero Vector DB)
1. **Language Detection & Context-Preserving Normalization (`lib/nlp/question-understanding.ts`):**
   - Unicode NFC normalization, OOD scoping (including React Hooks, Python, SQL, Kubernetes), and non-Valmiki boundary checks (`checkNotInValmikiSource()`).
2. **Intent & Situation Extraction (`lib/nlp/question-understanding.ts`, `lib/nlp/intent-profile.ts`):**
   - Structured `QuestionUnderstanding` + `IntentProfile` over `${query} ${parsed.normalized}`.
3. **Seven-Kanda Dynamic Retrieval (`lib/phase2/dynamic-retrieval.ts`):**
   - BM25 + TF-IDF + N-gram + Phrase + Fuzzy + Concept + Devanagari root matching across `data/ValmikiRamayana/*.json`.
4. **12-Dimension Relevance & Strict Exact Ranking (`lib/phase2/relevance-analyzer.ts`, `contextual-ranker.ts`):**
   - Only `DIRECT_MATCH` and `STRONG_THEMATIC_MATCH` with `lifePrincipleRelevance >= 0.22` and `situationSimilarity >= 0.25` pass. `PARTIAL_MATCH` is rejected.
5. **Exact Strong Match Validator & Answer Generator (`lib/phase3/response-validator.ts`, `answer-generator.ts`, `iast.ts`, `followup-handler.ts`):**
   - Verifies all 8 dimensions + 7-Kanda Shloka existence + IAST + separation notice before returning `EXACT_STRONG_MATCH`, or abstains with `NO_MATCH`.
