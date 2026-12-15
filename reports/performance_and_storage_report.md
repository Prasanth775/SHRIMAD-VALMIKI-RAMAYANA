# Performance and Storage Report
**Shrimad Valmiki Ramayana GPT**

---

## 1. Measured Latencies & Storage (`Xenova/multilingual-e5-small` + ML Reranker)
- **Vector Index File (`data/embeddings/incident_e5_index.json`):** `691 KB`, `73` incidents, `384`-dim float vectors (`version: 2.0.0`).
- **Index Construction Time (`scripts/build-e5-index.ts`):** `15,153 ms` (one-time build).
- **Trained ML Artifact (`models/ramayana_ml_models_v1.json`):** `v1.0.0`, `131 ms` training duration on `91` train / `24` val / `20` test rows.
- **Dense E5 Query Latency (`reports/embedding_benchmark_results.json`):** `16.79 ms/query` (after model load `2,600 ms`).
- **Full Hybrid RRF + ML Reranking Latency (`reports/hybrid_search_benchmark_results.json`):** `213.33 ms/query` average across `24` multilingual queries.
- **Concurrent API Benchmark (`tests/phase10-11-api-security.test.ts`):** Concurrent `/api/characters`, `/api/incidents`, and `/api/shlokas` completed in `< 1000 ms`.
