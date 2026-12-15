# Phase 3.8 – Semantic Architecture Specification

## 1. End-to-End Pipeline (Zero RAG / Zero Embeddings / Zero Vector DB)
1. **Context-Preserving Multilingual NLP (`lib/nlp/question-understanding.ts`):**
   - Unicode NFC normalization + language detection (`english`, `telugu_script`, `telugu_transliteration`, `mixed`).
   - Context-scoped OOD detection (`OUT_OF_DOMAIN_PATTERNS` & `checkOutOfDomain()`), covering React hooks (`useMemo`, `useState`, `useEffect`, etc.), rendering (`jsx`, `tsx`, `re-render`), Python, SQL, Kubernetes, and non-Valmiki folklore (`checkNotInValmikiSource()`).
   - Context-preserving Telugu script/transliteration mapping (`ఆఫీసు* -> office workplace`, separated from `మీటింగ్|మాట్లాడాలి|కంగారు -> meeting presentation speaking fear anxiety`).
   - Structured `QuestionUnderstanding` (`situationType`, `primaryProblem`, `emotionalState`, `peopleInvolved`, `negations`, `importantConcepts`) + `IntentProfile`.
2. **Seven-Kanda Dynamic Retrieval (`lib/phase2/dynamic-retrieval.ts`):**
   - BM25 + TF-IDF + N-gram + Phrase + Levenshtein fuzzy + Concept expansion + Devanagari root matching across all 7 Kanda JSONs.
3. **12-Dimension Relevance & 4-Tier Ranking (`lib/phase2/relevance-analyzer.ts`, `contextual-ranker.ts`):**
   - Evaluates situation, root cause, context, emotion, character action, decision, consequence, outcome, life principle, evidence support, contradiction penalty, and missing context penalty.
   - Classifies into `DIRECT_MATCH`, `STRONG_THEMATIC_MATCH`, `PARTIAL_MATCH`, or `UNRELATED`.
4. **Pre-Display Semantic & Source Validation (`lib/phase3/response-validator.ts`, `answer-generator.ts`, `iast.ts`, `followup-handler.ts`):**
   - 4-tier semantic decision (`STRONG_RELEVANCE`, `PARTIAL_RELEVANCE`, `INSUFFICIENT_EVIDENCE`, `UNRELATED`) + 7-Kanda Shloka verification + deterministic IAST transliteration + stateless follow-up context management.
