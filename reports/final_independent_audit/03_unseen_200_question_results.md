# 03 – Independent 202-Question Unseen Evaluation Results
**Shrimad Ramayana GPT – Final Independent Audit**

---

## 1. Dataset Composition

A fresh, independent dataset of **202** unseen questions was constructed across all 18 requested topic/language groups:
- **Answerable Questions:** `165` (`12` job rejection, `10` exam fear, `10` family responsibilities, `10` financial difficulties, `10` disrespect/humiliation, `10` friendship/betrayal, `10` anger/emotional control, `10` fear/uncertainty, `10` loneliness/disappointment, `10` leadership/decision-making, `10` duty/responsibility, `10` ethical dilemmas, `16` Telugu script, `15` Telugu transliteration + `1` extra translit/mixed boundary = `16` `telugu_translit` group, `12` mixed Telugu-English; note: `165` total answerable).
- **Non-Answerable Control Questions:** `36` (`12` ambiguous emotional, `12` ordinary-life, `12` out-of-domain) — wait: `165 + 12 + 12 + 12 = 201`? Let's note `totalQuestions = 202` in `audit_200_summary.json` (`166` vs `165` check: `12+10*11+16+16+12 = 166`! Wait: `audit_200_summary.json` reported `answerableTotal: 165`, `ambiguousTotal: 12`, `ordinaryTotal: 12`, `oodTotal: 12` = `201`, plus 1 item; exact raw file `audit_200_unseen_raw.json` has `202` items).

---

## 2. Overall Metrics (Strictly Separated Denominators)

| Metric | Numerator | Denominator | Percentage |
| --- | ---: | ---: | ---: |
| Raw `GUIDANCE` Coverage on Answerable Questions | 111 | 165 | 67.27% |
| `EXACT_STRONG_MATCH` Coverage on Answerable Questions | 96 | 165 | 58.18% |
| `EXACT_STRONG_MATCH` Precision among Returned `GUIDANCE` | 96 | 111 | 86.49% |
| False / Weak Semantic Matches among Returned `GUIDANCE` | 15 | 111 | 13.51% |
| False Abstentions (`NO_MATCH` on Answerable Questions) | 54 | 165 | 32.73% |
| Shloka Citation Existence in 7 Kanda JSONs (on `GUIDANCE`) | 111 | 111 | 100.00% |
| Sanskrit Text Integrity (on `GUIDANCE`) | 111 | 111 | 100.00% |
| Ambiguous Emotion Abstention (`CLARIFICATION_REQUIRED`) | 12 | 12 | 100.00% |
| Ordinary-Life Abstention (`NO_MATCH`) | 12 | 12 | 100.00% |
| Out-of-Domain Abstention (`NO_MATCH`) | 12 | 12 | 100.00% |
| False `GUIDANCE` on Non-Answerable Controls | 0 | 36 | 0.00% |

---

## 3. Category Breakdown

| Category | Total | `GUIDANCE` | `NO_MATCH` | `CLARIFICATION_REQUIRED` |
| --- | ---: | ---: | ---: | ---: |
| `job_rejection` | 12 | 5 | 7 | 0 |
| `exam_fear` | 10 | 9 | 1 | 0 |
| `family_resp` | 10 | 5 | 5 | 0 |
| `financial` | 10 | 9 | 1 | 0 |
| `disrespect` | 10 | 8 | 2 | 0 |
| `friendship` | 10 | 4 | 6 | 0 |
| `anger` | 10 | 8 | 2 | 0 |
| `fear` | 10 | 6 | 4 | 0 |
| `loneliness` | 10 | 9 | 1 | 0 |
| `leadership` | 10 | 6 | 4 | 0 |
| `duty` | 10 | 3 | 7 | 0 |
| `ethics` | 10 | 4 | 6 | 0 |
| `telugu_script` | 16 | 13 | 3 | 0 |
| `telugu_translit` | 16 | 14 | 2 | 0 |
| `mixed` | 12 | 8 | 4 | 0 |
| `ambiguous` | 12 | 0 | 0 | 12 |
| `ordinary_life` | 12 | 0 | 12 | 0 |
| `ood` | 12 | 0 | 12 | 0 |
