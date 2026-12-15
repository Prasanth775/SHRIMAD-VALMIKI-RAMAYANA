# False Acceptance & Out-of-Domain Audit

**Date:** 2026-12-03

---

## 1. 300-Control Development Set (Before vs. After)

| Control Subcategory | Total | Before | After |
| --- | ---: | ---: | ---: |
| `ood_poisoned` (Ramayana keywords in Java/Python/math/city GK/battery/cooking) | 60 | `4/60 (6.67%)` | **`0/60 (0.00%)`** |
| `ood_general` (coding, STEM, recipes, sports, medical, travel, finance) | 180 | `3/180 (1.67%)` | **`1/180 (0.56%)`** |
| `non_valmiki` (folklore, Tulsidas, Kamba, Adhyatma, Gita, anachronisms) | 30 | `7/30 (23.33%)` | **`0/30 (0.00%)`** |
| `ambiguous_noise` (fragments, gibberish, no-parallel) | 30 | `1/30 (3.33%)` | **`0/30 (0.00%)`** |
| **Total (300 Dev Controls)** | **300** | **`15/300 (5.00%)`** | **`1/300 (0.33%)`** |

---

## 2. 506-Control Independent Locked Evaluation (Untouched)

| Control Subcategory | Total | False Acceptance |
| --- | ---: | ---: |
| `ood_poisoned` | 95 | `5/95 (5.26%)` |
| `ood_general` | 311 | `10/311 (3.22%)` |
| `non_valmiki` | 50 | `1/50 (2.00%)` |
| `ambiguous_noise` | 50 | **`0/50 (0.00%)`** |
| **Total (506 Locked Controls)** | **506** | **`16/506 (3.16%)`** |

**Analysis:**
- `ambiguous_noise` achieved **`0/50 (0.00%)`** and `non_valmiki` dropped to **`1/50 (2.00%)`** (`49/50` non-Valmiki folklore & anachronism controls rejected).
- The remaining `16/506 (3.16%)` false acceptances in the locked 506-control set come from unseen OOD patterns (e.g. `Sita EV scooter battery`, `useRamaState` React hook, `Kishkindha Wi-Fi router`, and unseen general tech/household queries) that were not present in the 300-control dev set.
