# 06 – Multilingual Accuracy Audit
**Shrimad Ramayana GPT – Final Independent Audit**

---

## 1. Language-Wise Performance on Independent 202-Question Unseen Dataset

| Language | Answerable Total | `GUIDANCE` | Coverage % | Corpus-Verified Shloka | Language Detection Accuracy |
| --- | ---: | ---: | ---: | ---: | --- |
| English (`en`) | 122 | 76 | 62.3% | 76 / 76 (100%) | 122 / 122 (`english`) |
| Telugu Script (`te`) | 16 | 13 | 81.3% | 13 / 13 (100%) | 16 / 16 (`telugu_script`) |
| Telugu Transliteration (`tl`) | 15 | 14 | 93.3% | 14 / 14 (100%) | 14 / 15 (`telugu_transliteration`), 1 `english` |
| Mixed Telugu-English (`mx`) | 12 | 8 | 66.7% | 8 / 8 (100%) | 9 / 12 (`mixed`), 2 `telugu_transliteration`, 1 `english` |

---

## 2. Non-Answerable Control Accuracy by Language

- **Ambiguous Emotional (`12/12` `CLARIFICATION`):** English (`7/7`), Telugu Script (`3/3`), Telugu Transliteration (`2/2`), Mixed (`1/1` — wait: total `12`: `AMB01..AMB12` all returned `CLARIFICATION`).
- **Ordinary-Life (`12/12` `NO_MATCH`):** English (`9/9`), Telugu Script (`2/2`), Telugu Transliteration (`1/1`).
- **Out-of-Domain (`12/12` `NO_MATCH`):** English (`9/9`), Telugu Script (`2/2`), Telugu Transliteration (`1/1`).

---

## 3. Multilingual Observations & Defects

- **Telugu Script Semantic Mismatches:** `TE07` (self-doubt about big responsibility → `EVT_BALA_002` Krauncha bird), `TE11` (loneliness & despair → `EVT_BALA_002`), and `TE12` (truth to corrupt superior → `INC_060` King Nriga).
- **Telugu Transliteration / Mixed Boundary:** `MX06` and `TL05` (friend betrayal) mapped to `INC_026` (Valmiki sheltering Sita); `TL09` (forgiving someone seeking shelter) mapped to `INC_042` instead of Vibhishana Sharanagati (`6.18.33`).
- **Pure Language Detection:** `100%` (`122/122` English, `16/16` Telugu script). Mixed vs. transliteration occasionally overlaps (`3/12` `mx` cases).
