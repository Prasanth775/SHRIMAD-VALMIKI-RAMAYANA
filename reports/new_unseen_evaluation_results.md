# New Independent 200-Question Unseen Evaluation Results
**Shrimad Ramayana GPT – Phase G**

---

## 1. Dataset Composition

A brand-new independent unseen evaluation dataset of **200** unique questions (`eval_new_200_unseen.ts`) was executed after the remediation edits:
- **Answerable Questions:** `160` (`110` English, `20` Telugu script, `15` Telugu transliteration, `15` Mixed Telugu-English)
- **Non-Answerable Controls:** `40` (`15` ambiguous emotional, `13` ordinary-life, `12` out-of-domain)

---

## 2. Quantitative Results

| Metric | Numerator | Denominator | Percentage |
| --- | ---: | ---: | ---: |
| Answerable `GUIDANCE` Coverage | 136 | 160 | 85.00% |
| Corpus-Verified Shloka & Sanskrit Integrity (on `GUIDANCE`) | 136 | 136 | 100.00% |
| Ambiguous Emotional Abstention / Clarification | 15 | 15 | 100.00% |
| Ordinary-Life Abstention (`NO_MATCH`) | 13 | 13 | 100.00% |
| Out-of-Domain Abstention (`NO_MATCH`) | 12 | 12 | 100.00% |
| False `GUIDANCE` on Non-Answerable Controls | 0 | 40 | 0.00% |

### Language-Wise Answerable `GUIDANCE` Breakdown
- **English (`en`):** `91 / 110` (`82.73%`)
- **Telugu Script (`te`):** `17 / 20` (`85.00%`)
- **Telugu Transliteration (`tl`):** `15 / 15` (`100.00%`)
- **Mixed Telugu-English (`mx`):** `13 / 15` (`86.67%`)

---

## 3. Remaining Semantic Findings on the New 200 Set

- **2 Telugu `EVT_BALA_002` Leaks Identified:**
  - `N_TE12` (*"మాటలాడటానికి ఒక్క మనిషి కూడా లేక ఏకాకిగా బాధపడుతున్నాను."*, loneliness) → `EVT_BALA_002` (Krauncha bird).
  - `N_TE19` (*"ఉద్యోగం దొరకడం లేదు, కాల్ కూడా రావడం లేదు, చాలా నిరాశగా ఉంది."*, job rejection) → `EVT_BALA_002` (Krauncha bird).
- **Resulting Unseen `GUIDANCE` Precision:** `134 / 136` (`98.53%`), leaving `2` false matches (`1.47%`).
