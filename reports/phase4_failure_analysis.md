# Phase 4 – Independent Audit Failure Analysis

## 1. Directional Negation Failures (4 / 6 Passed = 66.7% < 98% Required)

1. `"Nenu atanini respect cheyyanu."`
   - **Expected:** `isNegated: true`, `direction: "user_to_other"`
   - **Actual:** `isNegated: false`, `direction: "none"`
   - **Root Cause:** `detectNegationPhase4()` in `lib/nlp/phase4-pipeline.ts` does not recognize Telugu transliteration negative verb endings (`cheyyanu`, `cheyyatledu`, `cheyatledhu`) or `Nenu ... atanini/aameni` (`user_to_other`) vs `Atanu/Aame ... nannu` (`other_to_user`) subject-object roles.

2. `"Atanu nannu respect cheyyatledu."`
   - **Expected:** `isNegated: true`, `direction: "other_to_user"`
   - **Actual:** `isNegated: false`, `direction: "none"`
   - **Root Cause:** Same as above — `cheyyatledu` is attached to the verb stem rather than separated as `X ledu`.

## 2. Answerable Coverage & Situation Extraction Failures (375 / 400 = 93.8% < 95% Required)

25 / 400 (6.3%, 5 unique seeds) returned `NO_MATCH` (`FALSE_ABSTENTION`):
1. `AUD4_E019` (English `forgiveness`, x5): *"An old friend apologized for slandering me years ago, yet bitterness lingers."* → `NO_MATCH` (`"bitterness lingers"` without `"resentment"` missed `forgiveness_reconciliation`).
2. `AUD4_TS016` (Telugu script `peer_comparison`, x5): *"నా స్నేహితులంతా ఉన్నత స్థానాల్లో స్థిరపడ్డారు, నేను మాత్రం వెనుకబడిపోయాను."* → `NO_MATCH` (ranked an incompatible/weak candidate or fell below `0.42`).
3. `AUD4_TS020` (Telugu script `anger_injustice`, x5): *"నా కష్టానికి గుర్తింపు రావడం లేదు, అందరి ముందు చులకన చేస్తున్నారు."* → `NO_MATCH` (`"చులకన చేస్తున్నారు"` / `"గుర్తింపు రావడం లేదు"`).
4. `AUD4_TT` / `AUD4_MX` remaining 10 cases (see `reports/phase4_independent_audit_results.json`).

## 3. Language Detection Edge Cases (380 / 400 = 95.0%, passes threshold but has pure-English misclassification)
- `AUD4_E007` (x5): *"I declined an overseas promotion so I could stay and care for my elderly father."* was classified as `"mixed"` instead of `"english"` because `teluguParticleRegex` / `TELUGU_TRANSLIT_MAP` matched English words (`promotion` / `decline`) alongside `englishContentWords >= 2`.

## 4. Emotion Recognition Minor Misses (390 / 400 = 97.5%, passes threshold)
- `"My licensing examination is in 24 hours and I can't stop panicking when I open my notes."` → `emotions: []` (`\bpanic\b` missed `"panicking"`).
- `"Five unsuccessful attempts at the civil service exam make me want to quit."` → `emotions: []` (`"unsuccessful"` / `"want to quit"` not in `disappointment`).
