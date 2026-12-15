# Embedding Model Evaluation
**Shrimad Valmiki Ramayana GPT**

---

## 1. Models Evaluated
Source: `reports/embedding_benchmark_results.json` (`scripts/benchmark-embeddings.ts`, `73` non-gap verified incidents, `24` multilingual queries).

1. `ramayana-semantic-local-v1` (256-dim deterministic hash + n-gram baseline in `lib/embeddings.ts`)
2. `Xenova/multilingual-e5-small` (384-dim ONNX transformer via `@huggingface/transformers`, raw query)
3. `Xenova/multilingual-e5-small` + `normalizeMultilingualText` (384-dim ONNX transformer with Tenglish normalization)
4. `Xenova/paraphrase-multilingual-MiniLM-L12-v2` (attempted; skipped due to HuggingFace CDN `ConnectTimeoutError` / `ECONNRESET`)

## 2. Quantitative Comparison

| Model | Dim | Load (ms) | Index (ms) | Avg Query (ms) | R@1 | R@3 | R@5 | MRR |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| `ramayana-semantic-local-v1` (hash) | 256 | 0 | 39 | 0.50 | 0.5000 | 0.7083 | 0.7500 | 0.6098 |
| `Xenova/multilingual-e5-small` (raw) | 384 | 1834 | 8407 | 11.13 | 0.3750 | 0.6667 | 0.7083 | 0.5240 |
| **`Xenova/multilingual-e5-small` (+ norm)** | **384** | **2600** | **8433** | **16.79** | **0.4583** | **0.8333** | **0.8750** | **0.6396** |

- **Per-Language Breakdown (`Xenova/multilingual-e5-small` + norm):**
  - English (`en`): `R@1 = 5/6`, `R@3 = 6/6`, `R@5 = 6/6`
  - Telugu script (`te`): `R@1 = 0/6`, `R@3 = 4/6`, `R@5 = 4/6`
  - Telugu transliteration (`tl`): `R@1 = 2/6`, `R@3 = 5/6` (up from `1/6` raw!), `R@5 = 5/6`
  - Mixed (`mx`): `R@1 = 4/6`, `R@3 = 5/6`, `R@5 = 6/6`
- **Selected Production Vector Index:** `Xenova/multilingual-e5-small` (`384`-dim) saved at `data/embeddings/incident_e5_index.json` (`73` items, `691 KB`, `15,153 ms` build time).
