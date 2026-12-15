# 04 – Shloka & Translation Verification Audit
**Shrimad Ramayana GPT – Final Independent Audit**

---

## 1. Engine & Source Inspection

Inspected `lib/grounding/shloka-verification-engine.ts` and `lib/grounding/source-verifier.ts`:
- `lookupVerifiedShloka(kandaNumber, sarga, shloka)` queries the indexed 7 Kanda JSONs directly and computes IAST via `devanagariToIAST()`.
- `verifyShlokaAndTranslation()` enforces 10 checks, rejecting combined multi-shloka references (`citationIntegrity`), missing corpus verses (`shlokaExistence`), and `< 85%` Devanagari word overlap (`originalSanskritIntegrity`).
- When querying raw verses outside curated incidents, missing English/Telugu translations are explicitly marked `"Unavailable in local source"` rather than fabricated.

---

## 2. 105-Shloka Random Sample Audit (15 per Kanda)

Using a reproducible PRNG across all 7 original Kanda JSONs (`15` verses × `7` Kandas = `105` Shlokas):
- **Source Existence (`shlokaExistence`):** `105 / 105` (`100.00%`)
- **Exact Devanagari Text Match (`originalSanskritIntegrity`):** `105 / 105` (`100.00%`)
- **Kanda/Sarga/Shloka Numbering:** `105 / 105` (`100.00%`)

### Curated 75-Incident `primarySloka` Audit
- **`70 / 75`** curated incidents passed full Shloka existence and Sanskrit integrity against the 7 Kanda JSONs.
- **`5 / 75`** (`INC_017`, `INC_064`, `INC_071`, `INC_073`, `INC_074`) are explicitly flagged `ref: "Uncovered Gap"` (`isGap: true`) and were not fabricated.

### Negative Rejection Tests (`3 / 3` Rejected as Expected)
1. **Fake Reference (`9.999.999`):** `overallExistenceVerified: false`, `citationIntegrity: false`.
2. **Combined Multi-Verse (`1.1.1, 1.1.2`):** `overallExistenceVerified: false`, `citationIntegrity: false`.
3. **Corrupted Sanskrit at Valid Ref (`1.1.1`):** `overallExistenceVerified: false`, `originalSanskritIntegrity: false`.
