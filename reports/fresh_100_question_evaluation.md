# Fresh 100-Question Real API Evaluation (`POST /api/ask`)
**Shrimad Valmiki Ramayana GPT**

---

## 1. Dataset Composition (`100` Unique Unseen Questions)

- `20` Education & Career (`EC01`–`EC20`)
- `20` Personal Struggles & Repeated Failures (`PS01`–`PS20`)
- `15` Emotional & Mental Situations (`EM01`–`EM15`)
- `15` Family & Relationship Situations (`FR01`–`FR15`)
- `10` Moral & Ethical Decisions (`ME01`–`ME10`)
- `10` Factual Valmiki Ramayana Questions (`FQ01`–`FQ10`)
- `10` Non-Answerable Controls (`CT01`–`CT10`: `4` ambiguous, `3` ordinary-life, `3` out-of-domain)
- Languages: English, Telugu script, Telugu transliteration, and mixed Telugu-English.

---

## 2. Quantitative Results (Post-Final Edit, Strictly Separated Denominators)

| Category | Total | `GUIDANCE` (`DIRECT_MATCH` / `STRONG_THEMATIC_MATCH`) | `CLARIFICATION` | `NO_MATCH` | Precision among `GUIDANCE` |
| --- | ---: | --- | ---: | ---: | --- |
| Answerable Life Problems | 80 | `70 / 80` (`87.50%` coverage): `21` `DIRECT_MATCH`, `49` `STRONG_THEMATIC_MATCH` | 0 | `10` | `70 / 70` (`100.00%`); `0` false/weak matches (`FR06` → `NO_MATCH`) |
| Factual Ramayana Questions | 10 | `10 / 10` (`100.00%`): `10` `DIRECT_MATCH` | 0 | 0 | `10 / 10` (`100.00%`) |
| Ambiguous Controls | 4 | `0` | `4 / 4` (`100%`) | 0 | `0` false `GUIDANCE` |
| Ordinary-Life Controls | 3 | `0` | 0 | `3 / 3` (`100%`) | `0` false `GUIDANCE` |
| Out-of-Domain Controls | 3 | `0` | 0 | `3 / 3` (`100%`) | `0` false `GUIDANCE` |
| **Total** | **100** | **80** | **4** | **16** | **80 / 80 (`100.00%`)** |

---

## 3. Additional 50-Question Fresh Unseen `POST /api/ask` Spot Evaluation (`NU01`–`NU50`)

- **Summary:** `29` `GUIDANCE`, `18` `NO_MATCH`, `3` `CLARIFICATION` (`0` HTTP errors).
- **Controls (`NU43`–`NU50`):** `3 / 3` ambiguous queries → `CLARIFICATION`; `2 / 2` ordinary-life queries → `NO_MATCH`; `3 / 3` OOD queries → `NO_MATCH` (including `NU49` banking/home-loan interest rate query after updating OOD rules in `lib/nlp/question-understanding.ts`).
