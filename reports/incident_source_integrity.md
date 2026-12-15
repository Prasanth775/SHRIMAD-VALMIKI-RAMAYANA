# Phase 1 — Original Corpus & Incident Source Integrity Report

## 1. Original Seven-Kanda JSON SHA-256 Hashes
| File | Verified SHA-256 |
|---|---|
| `data/ValmikiRamayana/1_balakanda.json` | `802991887DC781979AF03FAE3ED7530AB71BD06EEEB5D29BD7E3E6D6778CA4CE` |
| `data/ValmikiRamayana/2_ayodhyakanda.json` | `E018A3611CD7C3778A02B039C50A38C8AA6B76130A18183B8545B68BB41B2672` |
| `data/ValmikiRamayana/3_aranyakanda.json` | `0D23F209CF9E6FDB26C3FBA283DBCDDA7EA13827C093EB1511F6CF502504A69B` |
| `data/ValmikiRamayana/4_kishkindhakanda.json` | `4B7C1793ED1D2DC279D1EEAF9381B298629B1DFDD4F1187A1AAAA7BE7C3E24E3` |
| `data/ValmikiRamayana/5_sundarakanda.json` | `DA0D824A5E644075DA9EA68A4BF298EAAD4E232A3775DE65FCB69C687017A358` |
| `data/ValmikiRamayana/6_yudhhakanda.json` | `6BB98DC7B6B91A32A9DC155692182FE488A0A797FD34ECFD3289549E58232134` |
| `data/ValmikiRamayana/7_uttarakanda.json` | `47950CF1235507E578AD40291C59DD837CE70C2D58E51F64BAF36875F9F02263` |

## 2. Incident Reference Verification Against Local Corpus
- Non-gap `VerifiedIncidentRecord` entries checked: **73**
- All referenced Shloka coordinates found in 7-Kanda JSONs: **73/73**
- Reference mismatches / missing coordinates: **0**
- All non-gap incident references resolve directly to real Shloka coordinates in `data/ValmikiRamayana/*.json`.
