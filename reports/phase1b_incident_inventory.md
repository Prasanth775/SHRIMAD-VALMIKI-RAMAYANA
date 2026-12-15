# Phase 1B — Source-Grounded Seven-Kanda Incident Inventory

## 1. Inventory Summary
- **Original Corpus:** 7 Kandas, 636 Sargas, 22,742 Shlokas
- **Existing VerifiedIncidentRecord Layer:** 78 entries (`67` `INC_*` + `11` `EVT_*`, including `5` unresolved gap placeholders)
- **Recovered Omitted `EVT_*` Events:** 16 records from `COMPREHENSIVE_SEVEN_KANDA_EVENTS` that were previously dropped due to `sourceRecordId` collisions
- **Source-Grounded Corpus Sarga Records (`CORPUS_K*_S*`):** 587 records covering all remaining uncovered Sargas with verified Sanskrit coordinates, shloka ranges, and Devanagari entity detection (with unavailable EN/TE prose explicitly marked `"Unavailable in local Sanskrit-only corpus"`)
- **Total Structured Records:** 681
- **Honest Coverage Note:** Every one of the 636 Sargas is now indexed and accounted for, but **only 49 Sargas** currently have full English/Telugu narrative & psychological incident metadata; the remaining **587 Sargas** have verified Sanskrit coordinates and character detection only, with narrative/translation fields explicitly marked unavailable in the local Sanskrit-only JSONs.

## 2. Gap Placeholder Resolution
- **INC_017** (CAT_017 — Responsibility towards children): UNRESOLVED_GAP — No direct parallel in local Valmiki Ramayana source; retained honestly as isGap: true
- **INC_064** (CAT_064 — Understanding different perspectives): UNRESOLVED_GAP — No direct parallel in local Valmiki Ramayana source; retained honestly as isGap: true
- **INC_071** (CAT_071 — Personal development): UNRESOLVED_GAP — No direct parallel in local Valmiki Ramayana source; retained honestly as isGap: true
- **INC_073** (CAT_073 — Developing wisdom): UNRESOLVED_GAP — No direct parallel in local Valmiki Ramayana source; retained honestly as isGap: true
- **INC_074** (CAT_074 — Time and responsibility management): UNRESOLVED_GAP — No direct parallel in local Valmiki Ramayana source; retained honestly as isGap: true

## 3. Recovered Omitted `EVT_*` Records
- **EVT_BALA_022** (Bala Kanda Sarga 22, Ref `1.22.13`): Young princes Rama and Lakshmana leave the royal comforts of the palace to undertake arduous spiritual and martial duties in the wilderness. [Verification: Verified]
- **EVT_BALA_026** (Bala Kanda Sarga 26, Ref `1.26.5`): Young Rama hesitates to strike Tataka because she is a woman, experiencing a moral conflict between chivalry and public duty. [Verification: Verified]
- **EVT_AYODHYA_019** (Ayodhya Kanda Sarga 19, Ref `2.19.1`): On the very morning of his anticipated coronation, Rama is unexpectedly ordered into fourteen years of harsh forest exile. [Verification: Verified]
- **EVT_AYODHYA_022** (Ayodhya Kanda Sarga 22, Ref `2.22.1`): Furious at the injustice of the cancelled coronation, Lakshmana threatens armed rebellion and revenge against Kaikeyi and Dasharatha. [Verification: Verified]
- **EVT_AYODHYA_100** (Ayodhya Kanda Sarga 100, Ref `2.100.15`): Bharata arrives at Chitrakuta to plead with Rama; Rama inquires into every facet of Bharata's administrative and ethical governance. [Verification: Verified]
- **EVT_ARANYA_010** (Aranya Kanda Sarga 10, Ref `3.10.3`): Sita expresses tender concern that carrying weapons in the forest might incite unnecessary hostility; Rama clarifies his sacred promise. [Verification: Verified]
- **EVT_ARANYA_037** (Aranya Kanda Sarga 37, Ref `3.37.2`): Ravana demands that Maricha assist in abducting Sita; Maricha risks his life to deliver an honest, unvarnished warning against the folly. [Verification: Verified]
- **EVT_KISHKINDHA_001** (Kishkindha Kanda Sarga 1, Ref `4.1.121`): Arriving at lake Pampa during blooming springtime, Rama collapses in overwhelming grief and despair over the separation from Sita. [Verification: Verified]
- **EVT_KISHKINDHA_018** (Kishkindha Kanda Sarga 18, Ref `4.18.18`): Struck by Rama's concealed arrow, dying Vali reproaches Rama, questioning the justice and chivalry of shooting an opponent from cover. [Verification: Verified]
- **EVT_KISHKINDHA_066** (Kishkindha Kanda Sarga 66, Ref `4.66.7`): Faced with the terrifying 100-yojana ocean crossing to Lanka, the entire Vanara search party sits despondent, while capable Hanuman remains silent. [Verification: Verified]
- **EVT_SUNDARA_011** (Sundara Kanda Sarga 11, Ref `5.11.41`): While searching for Sita through Ravana's palace at night, Hanuman observes sleeping women in the royal harem, causing him acute concern about sensory impurity. [Verification: Verified]
- **EVT_SUNDARA_013** (Sundara Kanda Sarga 13, Ref `5.13.52`): Having searched Lanka extensively without finding Sita, Hanuman is overwhelmed by acute anxiety, catastrophic worst-case thoughts, and thoughts of suicide. [Verification: Verified]
- **EVT_SUNDARA_052** (Sundara Kanda Sarga 52, Ref `5.52.13`): Furious at Hanuman's blunt warnings, Ravana orders the captured envoy immediately executed in violating universal ethical norms. [Verification: Verified]
- **EVT_YUDDHA_018** (Yuddha Kanda Sarga 18, Ref `6.18.3`): Vibhishana abandons Ravana and seeks asylum at Rama's camp; the Vanara generals suspect a treacherous Trojan horse and advise executing him. [Verification: Verified]
- **EVT_YUDDHA_022** (Yuddha Kanda Sarga 22, Ref `6.22.45`): The vast ocean bars the army's march to Lanka; after Rama's three-day fast, the Ocean God reveals that architect Nala can build the bridge. [Verification: Verified]
- **EVT_YUDDHA_111** (Yuddha Kanda Sarga 112, Ref `6.112.26`): After Ravana is slain, grieving Vibhishana hesitates to perform funeral rites for his sinful brother who engaged in cruel adharma. [Verification: Verified]
