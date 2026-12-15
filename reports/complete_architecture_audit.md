# Complete Architecture Audit (Baseline)
**Shrimad Valmiki Ramayana GPT**

---

## 1. Executive Summary & Honest Baseline Reality

An end-to-end inspection of `d:\ramayana-gpt` confirms that the existing system is a **deterministic, rule-based, 7-Kanda grounded NLP + BM25/lexical retrieval + 12-dimension scoring pipeline** with `43/43` Vitest suites (`488/488` tests) passing, `0` TypeScript errors, and a working Next.js `14.2.35` application.

However, auditing against the **Complete Hybrid AI + Machine Learning Training + Exact Match Engine** requirements reveals the following concrete gaps:

1. **No Trained ML Models Exist:**
   - `scripts/train-or-prepare-model.ts` is an assessment script (`reports/training-report.json`) that rejected supervised fine-tuning on 10 legacy records.
   - `data/training/train.jsonl` contains only `35` legacy chat-completion JSONL rows (`val.jsonl` / `test.jsonl`), not a structured `(question, problem, root_cause, situation, incident_id, shloka_id, label, hard_negative)` dataset.
   - No trained Cross-Encoder reranker, Situation Compatibility classifier, Incident Relevance classifier, or Exact-Match Verification classifier exists.
2. **No Neural Multilingual Dense Vector Retrieval / RRF Exists:**
   - `lib/embeddings.ts` (`ramayana-semantic-local-v1`) uses a `256`-dimensional deterministic hash + character n-gram vectorizer (`generateLocalDenseVector`), not a pretrained multilingual neural embedding model (e.g., `multilingual-e5-small` or `bge-m3`).
   - `lib/phase2/dynamic-retrieval.ts` explicitly states: *"Zero RAG, zero embeddings, zero vector databases, zero external LLM APIs."* It uses BM25, TF-IDF, n-gram, phrase, fuzzy, concept, and contextual feature matching, without dense vector search or Reciprocal Rank Fusion (RRF).
3. **User-Facing `STRONG_THEMATIC_MATCH` Exposure:**
   - `lib/phase2/contextual-ranker.ts`, `lib/phase3/answer-generator.ts`, `app/api/ask/route.ts`, and `components/Phase3AnswerView.tsx` currently return and display `STRONG_THEMATIC_MATCH` as verified guidance alongside `DIRECT_MATCH`.
   - Under the new release gate, internal candidates (`DIRECT_CANDIDATE`, `THEMATIC_CANDIDATE`, `WEAK_CANDIDATE`, `REJECTED_CANDIDATE`) may be retained for analysis, **but user-facing guidance must only be `EXACT_MATCH` or a clear abstention (`NO_MATCH`, `CLARIFICATION`, `OUT_OF_DOMAIN`)**.

---

## 2. Existing Architecture Inventory

| Layer | Actual File Paths | Current Implementation |
| --- | --- | --- |
| **Source Corpus (Immutable)** | `data/ValmikiRamayana/1_balakanda.json` – `7_uttarakanda.json` | Authentic 7-Kanda Devanagari JSON corpus; verified untouched via SHA-256. |
| **NLP & Question Understanding** | `lib/nlp/question-understanding.ts`, `lib/nlp/intent-profile.ts`, `lib/nlp/phase4-pipeline.ts` | Multilingual detection (English, Telugu script, Telugu transliteration, mixed), OOD/ambiguity/non-Valmiki filters, situation & root-cause extraction. |
| **Incident Knowledge Base** | `lib/incidents/seven-kanda-index.ts`, `lib/incidents/comprehensive-seven-kanda-index.ts`, `lib/phase2/incident-understanding.ts` | Structured Valmiki Ramayana incidents with Kanda, Sarga, Shloka ranges, characters, story, and life lessons. |
| **Lexical Retrieval** | `lib/phase2/dynamic-retrieval.ts` | BM25, TF-IDF, n-grams, phrases, Levenshtein fuzzy, Devanagari concept roots, and contextual features across all 7 Kandas. |
| **Relevance & Ranking** | `lib/phase2/relevance-analyzer.ts`, `lib/phase2/contextual-ranker.ts`, `lib/phase2/incident-evidence.ts` | 12-dimension similarity scoring, contradiction penalty, `INCIDENT_COMPATIBLE_SITUATIONS` allowlist, and 4-tier classification (`DIRECT_MATCH`, `STRONG_THEMATIC_MATCH`, `PARTIAL_MATCH`, `UNRELATED`). |
| **Shloka & Source Verification** | `lib/phase2/source-verification.ts`, `lib/grounding/source-verifier.ts`, `lib/grounding/shloka-integrity.ts`, `lib/grounding/shloka-verification-engine.ts` | Verifies Kanda, Sarga, Shloka number, Devanagari word overlap against corpus, and translation provenance. |
| **Answer Generation & Validation** | `lib/phase3/answer-generator.ts`, `lib/phase3/response-validator.ts`, `lib/phase3/followup-handler.ts`, `lib/phase3/iast.ts` | Deterministic 8-section structured answer generation (`Phase3Answer`), IAST transliteration, follow-up handling. |
| **API & Frontend UI** | `app/api/ask/route.ts`, `app/api/incidents/route.ts`, `app/api/shlokas/route.ts`, `app/api/characters/route.ts`, `components/Phase3AnswerView.tsx` | Next.js App Router API endpoints (`POST /api/ask`) and React UI (`/`, `/answer`, `/explore`, `/library`). |
| **Legacy Embeddings / ML** | `lib/embeddings.ts`, `data/embeddings/dataset_embeddings.json`, `scripts/train-or-prepare-model.ts` | 256-dim deterministic hash vectorizer on 10 legacy records; no trained ML classifier or neural dense model. |

---

## 3. Baseline Verification State

- **Vitest Suite:** `43/43` files passed, `488/488` tests passed.
- **TypeScript (`npx tsc --noEmit`):** `0` errors.
- **Next.js Production Build (`npm run build`):** `0` errors (`12/12` static pages + API routes).
- **7-Kanda SHA-256 Hashes (Baseline):**
  - `1_balakanda.json`: `802991887DC781979AF03FAE3ED7530AB71BD06EEEB5D29BD7E3E6D6778CA4CE`
  - `2_ayodhyakanda.json`: `E018A3611CD7C3778A02B039C50A38C8AA6B76130A18183B8545B68BB41B2672`
  - `3_aranyakanda.json`: `0D23F209CF9E6FDB26C3FBA283DBCDDA7EA13827C093EB1511F6CF502504A69B`
  - `4_kishkindhakanda.json`: `4B7C1793ED1D2DC279D1EEAF9381B298629B1DFDD4F1187A1AAAA7BE7C3E24E3`
  - `5_sundarakanda.json`: `DA0D824A5E644075DA9EA68A4BF298EAAD4E232A3775DE65FCB69C687017A358`
  - `6_yudhhakanda.json`: `6BB98DC7B6B91A32A9DC155692182FE488A0A797FD34ECFD3289549E58232134`
  - `7_uttarakanda.json`: `47950CF1235507E578AD40291C59DD837CE70C2D58E51F64BAF36875F9F02263`

---

## 4. Target Architecture Plan

1. **Multilingual Neural Dense Retrieval + Vector Index:** Install `@huggingface/transformers` (ONNX Runtime in Node.js), benchmark `Xenova/multilingual-e5-small` vs `Xenova/paraphrase-multilingual-MiniLM-L12-v2` on English, Telugu script, Telugu transliteration, and mixed queries, and build a versioned local vector index over all verified incidents and corpus passages.
2. **Hybrid Search + RRF:** Combine enhanced BM25, dense multilingual vector search, and structured metadata search using Reciprocal Rank Fusion (RRF), benchmarking BM25-only vs Dense-only vs Multilingual-only vs Hybrid vs Hybrid + Reranking.
3. **Supervised ML Training Pipeline:** Construct a clean, leak-free training/validation/test dataset with authentic positives and hard negatives across all 4 languages; train and compare Logistic Regression, MLP Neural Classifier, and Cross-Encoder/Gradient-Boosted-style feature models for Situation Compatibility, Incident Relevance, and Exact-Match Verification; save versioned model artifacts under `models/`.
4. **Strict `EXACT_MATCH` Gate & API/UI Integration:** Enforce the 12-condition deterministic `EXACT_MATCH` gate so `POST /api/ask` and `Phase3AnswerView` only display `EXACT_MATCH` as verified guidance and cleanly return `NO_MATCH`, `CLARIFICATION`, or `OUT_OF_DOMAIN` otherwise.
