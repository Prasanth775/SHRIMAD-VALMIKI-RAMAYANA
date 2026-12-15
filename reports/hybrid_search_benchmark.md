# Hybrid Search Benchmark
**Shrimad Valmiki Ramayana GPT**

---

## 1. Retrieval Architecture
- **BM25 + Lexical Retrieval:** `lib/phase2/dynamic-retrieval.ts` (BM25, TF-IDF, bigrams/trigrams, phrase, Levenshtein fuzzy, Devanagari concept roots, contextual features).
- **Dense Multilingual Vector Retrieval:** `lib/phase2/hybrid-search.ts` (`searchDenseE5`) using `Xenova/multilingual-e5-small` (384-dim) over `data/embeddings/incident_e5_index.json` (`73` non-gap verified incidents).
- **Structured Metadata Search:** `lib/phase2/hybrid-search.ts` (`searchStructuredMetadata`) indexing Kanda, Sarga, Shloka references, characters, situation, root cause, and scriptural principles.
- **Hybrid Ranking (RRF) & ML Reranking:** `fuseRankingsRRF` (`k = 60`, weights: `bm25 = 1.0`, `dense_e5 = 1.2`, `metadata = 0.7`) followed by `scoreWithMLReranker` (`lib/phase2/ml-reranker.ts`, `models/ramayana_ml_models_v1.json`).

## 2. Benchmark Results (`24` Multilingual Queries: 6 EN, 6 TE, 6 TL, 6 MX)
Source: `reports/hybrid_search_benchmark_results.json` (`scripts/benchmark-hybrid-search.ts`).

| Method | Recall@1 | Recall@3 | Recall@5 | MRR |
| --- | ---: | ---: | ---: | ---: |
| `bm25_only` | `0.7083` | `0.9167` | `1.0000` | `0.8222` |
| `dense_e5_only` | `0.5000` | `0.8333` | `0.9167` | `0.6886` |
| `metadata_only` | `0.2083` | `0.3333` | `0.4583` | `0.2972` |
| `hybrid_rrf` | `0.7500` | `0.8750` | `0.8750` | `0.8223` |
| **`hybrid_rrf_plus_ml_reranker`** | **`0.7917`** | **`0.9583`** | **`0.9583`** | **`0.8788`** |

- **Average End-to-End Hybrid+ML Latency:** `213.33 ms/query`.
- **Key Finding:** Hybrid RRF improves `Recall@1` over BM25-only (`0.7500` vs `0.7083`), and adding the trained ML reranker raises `Recall@1` to `0.7917`, `Recall@3` to `0.9583`, and `MRR` to `0.8788`.
