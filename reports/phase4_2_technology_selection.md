# Phase 4.2 – Technology Selection & Evaluation Report
## SHRIMAD RAMAYANA GPT

## 1. Runtime & Architecture Assessment

The existing system is a **100% TypeScript / Next.js 14.2.35** application running on Node.js with zero Python runtime dependencies (`package.json`: `next`, `react`, `tsx`, `vitest`, `typescript`). All scriptural data resides in the seven local Valmiki Ramayana JSON files (`data/ValmikiRamayana/1_balakanda.json`–`7_uttarakanda.json`).

**Hard Architectural Constraints:**
- **Strictly Prohibited:** RAG, embeddings, vector databases, semantic vector search, external LLM APIs, hardcoded question-to-incident mappings, threshold lowering below `0.42`.
- **Runtime Principle:** Keep the entire NLP, retrieval, ML scoring, and 6-dimensional evidence validation pipeline in **native TypeScript** so there is zero external service latency, zero Python IPC fragility, and deterministic reproducibility across `next build` and `vitest`.

---

## 2. Technology Evaluation Matrix

### A. Advanced NLP

| Technology | Decision | Rationale & Responsibility |
| --- | --- | --- |
| **ICU / Unicode Normalization (`NFC` + Telugu-Latin canonicalization)** | **SELECTED** | Native `String.prototype.normalize("NFC")` + diacritic/zero-width normalization ensures consistent Telugu script (`\u0C00–\u0C7F`) and transliteration matching without external C++ ICU bindings. |
| **Indic NLP Library (Python)** | **REJECTED** | Requires a Python subprocess/IPC bridge in a pure TypeScript/Next.js app, violating the "no unnecessary external service" rule. Its Telugu normalization/tokenization responsibilities are handled natively in TypeScript. |
| **Telugu Morphological Analysis** | **SELECTED** | Native TypeScript Telugu suffix stripper & SOV inflection analyzer (verb tense/aspect/negation suffixes `-thunn`, `-ledhu`, `-kudadhu`, `-poy`, `-ches`, case postpositions `-lo`, `-ki`, `-tho`, `-valla`, `-gurinchi`). |
| **POS Tagging (Rule + Lexicon Heuristic)** | **SELECTED** | Lightweight TypeScript POS/role tagger identifying subjects, verbs, objects, and modal/negation auxiliaries for English & Telugu without heavyweight external models. |
| **Named Entity Recognition (NER)** | **SELECTED** | Deterministic Ramayana character/place NER + modern human role NER (`manager`, `colleague`, `father`, `mother`, `friend`, `co-founder`, etc.). |
| **Dependency Parsing (Clause & Role Extraction)** | **SELECTED** | Extracts subject–action–object–target triples and directional roles (who acted vs who suffered) for English SVO and Telugu SOV clauses. |
| **Coreference Resolution** | **SELECTED** | Resolves anaphora (`he`, `she`, `they`, `it`, `that`, `vaadu`, `athanu`, `vaallu`) across multi-sentence and follow-up turns. |
| **Negation Scope Detection** | **SELECTED** | Preserves Phase 4.1 directional negation (`actionPerformed` vs `actionNotPerformed`) across English & Telugu. |
| **Multilingual Sentence Segmentation** | **SELECTED** | Splits multi-sentence and mixed-language queries while preserving per-sentence language tags and clause boundaries. |

### B. Traditional Machine Learning (Non-Embedding)

| Technology | Decision | Rationale & Responsibility |
| --- | --- | --- |
| **TF-IDF Word N-grams (1–2 grams)** | **SELECTED** | Captures domain-specific unigrams and bigrams (`credit stealing`, `public insult`, `bereavement`, `loan debt`) cleanly in TypeScript. |
| **Character N-gram Features (3–5 grams)** | **SELECTED** | Handles Telugu transliteration spelling variants (`bhayam`/`bayam`, `udhogam`/`udyogam`, `avamanam`) and typos without embeddings. |
| **Calibrated Linear / Logistic Scoring** | **SELECTED** | Lightweight calibrated linear combination of lexical, morphological, and structural features for **Stage 1 candidate ranking only** (never used as final acceptance evidence). |
| **Linear SVM / Multinomial Naive Bayes** | **DEFERRED / NOT NEEDED SEPARATELY** | Redundant alongside calibrated TF-IDF + BM25 + N-gram linear scoring for Stage 1; using a standalone classifier to approve incidents is explicitly prohibited. |
| **Pairwise Learning-to-Rank** | **SELECTED (Conceptual Ranking)** | Used in Stage 1 candidate ordering by combining field-weighted BM25, TF-IDF, and character n-grams via RRF. |

### C. Information Retrieval (Non-RAG)

| Technology | Decision | Rationale & Responsibility |
| --- | --- | --- |
| **BM25 + TF-IDF + Field-Weighted Lexical Retrieval** | **SELECTED** | Weights `actualSituation`, `rootCause`, `characterActions`, and `valuesOrPrinciples` higher than generic `keywords` to stop keyword-only bleed. |
| **Character N-gram Retrieval** | **SELECTED** | Improves recall on misspelled English and variant Telugu transliteration tokens. |
| **Morphological & Verified Synonym Query Expansion** | **SELECTED** | Expands query tokens using verified linguistic morphology without injecting unrelated generic concepts. |
| **Reciprocal Rank Fusion (RRF)** | **SELECTED** | Fuses BM25, TF-IDF, and character n-gram ranks in Stage 1 candidate discovery; candidates are then passed to Stage 2 (never auto-approved). |
| **Candidate Deduplication & Context-Aware Ranking** | **SELECTED** | Deduplicates overlapping incident/sarga hits before Stage 2 validation. |

### D. Semantic Evidence Validation (Stage 2)

| Technology | Decision | Rationale & Responsibility |
| --- | --- | --- |
| **Non-Compensatory 6-Dimensional Evidence Gate** | **SELECTED** | Evaluates Situation, Conflict, Event, Character Action, Principle, and Shloka Alignment independently. Removes `intentScore >= 0.45` bypasses. |
| **Domain / Conflict Compatibility & Contradiction Check** | **SELECTED** | Verifies that the incident's actual event, conflict, and character actions genuinely match the user's dilemma; rejects generic keyword/emotion matches (`NO_MATCH`). |
| **Strict Threshold (`0.42`) & Source Verification** | **SELECTED** | Preserves the `0.42` threshold and 7-Kanda JSON verification unchanged. |
