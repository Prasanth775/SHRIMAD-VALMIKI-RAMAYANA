# Seven-Kanda English & Telugu Translation Completion Audit

Generated: 2026-12-13T07:18:09.722Z

## A & B. Original Source & Unique Canonical Coordinate Counts
- Total Raw Sanskrit Records: **22742**
- Total Unique Canonical Coordinates: **22681**
- Duplicate Coordinate Occurrences Preserved: **61** (Aranya: 26, Kishkindha: 35)

## C–H. English & Telugu Coverage (Persisted Actuals)
- **English:** Approved=56, Pending Review=16, Unavailable=22670 (0.247% approved of unique)
- **Telugu:** Approved=56, Pending Review=16, Unavailable=22670 (0.247% approved of unique)
- **Both Translations Present (Approved + Pending):** 72 (Both Approved: 56)
- **Failed Records:** 0

## J. Kanda-Wise Completion
- **Bala Kanda** (74 Sargas): raw=2173, unique=2173, dups=0 | EN approved=9, TE approved=9, pending_review=1, unavailable=2163
- **Ayodhya Kanda** (119 Sargas): raw=4307, unique=4307, dups=0 | EN approved=15, TE approved=15, pending_review=1, unavailable=4291
- **Aranya Kanda** (74 Sargas): raw=2447, unique=2421, dups=26 | EN approved=10, TE approved=10, pending_review=0, unavailable=2437
- **Kishkindha Kanda** (65 Sargas): raw=2369, unique=2334, dups=35 | EN approved=8, TE approved=8, pending_review=4, unavailable=2357
- **Sundara Kanda** (68 Sargas): raw=2810, unique=2810, dups=0 | EN approved=7, TE approved=7, pending_review=3, unavailable=2800
- **Yuddha Kanda** (125 Sargas): raw=5173, unique=5173, dups=0 | EN approved=6, TE approved=6, pending_review=1, unavailable=5166
- **Uttara Kanda** (111 Sargas): raw=3463, unique=3463, dups=0 | EN approved=1, TE approved=1, pending_review=6, unavailable=3456

## K. Missing Coordinates
- Total records missing English or Telugu: **22670** (full list saved to `reports/seven_kanda_missing_coordinates.txt`)

## M. Original Seven JSON SHA-256 Verification
- All Seven Hashes Match Baseline: **true**
- `1_balakanda.json`: `802991887DC781979AF03FAE3ED7530AB71BD06EEEB5D29BD7E3E6D6778CA4CE`
- `2_ayodhyakanda.json`: `E018A3611CD7C3778A02B039C50A38C8AA6B76130A18183B8545B68BB41B2672`
- `3_aranyakanda.json`: `0D23F209CF9E6FDB26C3FBA283DBCDDA7EA13827C093EB1511F6CF502504A69B`
- `4_kishkindhakanda.json`: `4B7C1793ED1D2DC279D1EEAF9381B298629B1DFDD4F1187A1AAAA7BE7C3E24E3`
- `5_sundarakanda.json`: `DA0D824A5E644075DA9EA68A4BF298EAAD4E232A3775DE65FCB69C687017A358`
- `6_yudhhakanda.json`: `6BB98DC7B6B91A32A9DC155692182FE488A0A797FD34ECFD3289549E58232134`
- `7_uttarakanda.json`: `47950CF1235507E578AD40291C59DD837CE70C2D58E51F64BAF36875F9F02263`

## Q. Remaining Work & Local Limitations
- No local Sanskrit-to-English or Sanskrit-to-Telugu sentence translation model/engine exists in the project; existing verified local packs (56 approved, 16 explanatory_only, 7 pending_review) are preserved without fabrication, and remaining un-translated shlokas are explicitly marked unavailable.
- 22670 records remain marked unavailable because no local Sanskrit-to-English/Telugu sentence translation engine or verified verse dataset exists for them inside the project.
- 0% fabrication guarantee preserved: un-translated shlokas are never fabricated or auto-approved.