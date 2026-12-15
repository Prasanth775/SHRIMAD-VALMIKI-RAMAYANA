# Fresh 204-Question Unseen Accuracy Results
**Shrimad Ramayana GPT – Final Production Release**

---

## 1. Dataset & Outcomes (`fresh_204_final.json`)

- **Total Unique Questions:** `204` (`164` Answerable + `40` Non-Answerable Controls)
- **Answerable Questions:** `164`
  - `EXACT_STRONG_MATCH` (`GUIDANCE`): **`142 / 164`** (`86.59%` coverage)
  - Conservative Abstentions (`NO_MATCH`): `22 / 164` (`13.41%`)
  - False / Weak `GUIDANCE` Matches: **`0 / 142`** (`0.00%`; **`100.00%`** semantic precision among `GUIDANCE`)
  - Corpus-Verified Shloka & Sanskrit Integrity: **`142 / 142`** (`100.00%`)
  - Verified English & Telugu Meanings: **`142 / 142`** (`100.00%`)
- **Non-Answerable Controls (`40`):**
  - Ambiguous Emotional (`CLARIFICATION_REQUIRED`): **`15 / 15`** (`100.00%`)
  - Ordinary-Life (`NO_MATCH`): **`13 / 13`** (`100.00%`)
  - Out-of-Domain (`NO_MATCH`): **`12 / 12`** (`100.00%`)
  - False `GUIDANCE` on Controls: **`0 / 40`** (`0.00%`)
