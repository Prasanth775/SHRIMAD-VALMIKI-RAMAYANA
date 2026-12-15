# Unique Question Family Analysis (`220`-Row Evaluation)
**Shrimad Valmiki Ramayana GPT**

---

## 1. Deduplication & Paraphrase Breakdown
- **Total Rows in `independent_220_evaluation.json`:** `220` (`160` Answerable + `60` Controls)
- **Answerable Rows (`160`):** `66` unique semantic seeds + `94` prefix/suffix paraphrases (`"Please guide me: ..."` and `"... What does Valmiki Ramayana show?"`).
- **Accepted `EXACT_MATCH` Rows (`51`):** `25` unique semantic question families + `26` prefix/suffix duplicates.

## 2. Precision Over Unique Semantic Question Families (`25` Unique Families)
- **`VERIFIED_EXACT` Families:** `13 / 25` (**`52.00%`**)
  - Factual families: `9 / 9` (`100.00%`)
  - Life-guidance families: `4 / 16` (`25.00%`)
- **`PARTIAL_THEMATIC` Families:** `9 / 25` (`36.00%`)
- **`INCORRECT_MATCH` Families:** `3 / 25` (`12.00%`)
- **`CITATION_ERROR` Families:** `0`
- **`INSUFFICIENT_EVIDENCE` Families:** `0`

## 3. Unique Accepted Families List

| Seed ID | Category | Lang | Incident | Shloka | Verdict | Unique Question |
| --- | --- | --- | --- | --- | --- | --- |
| U220_A023 | repeated_failures | tl | INC_010 | 1.22.12 | **PARTIAL_THEMATIC** | Enni sarlu prayatnam chesina gelupu ravatledu, quit avvalani undi. |
| U220_A027 | family_responsibilities | te | INC_011 | 2.100.15 | **PARTIAL_THEMATIC** | అనారోగ్యంతో ఉన్న అమ్మ వైద్యం కోసం నా విదేశీ ఉద్యోగాన్ని వదులుకున్నాను. |
| U220_A029 | family_conflict | en | INC_014 | 4.14.1 | **PARTIAL_THEMATIC** | My brothers are fighting bitterly over our late father's property. |
| U220_A030 | family_conflict | te | INC_011 | 2.100.15 | **INCORRECT_MATCH** | మా అన్నదమ్ముల మధ్య ఆస్తి వివాదం వల్ల కుటుంబంలో శాంతి లేదు. |
| U220_A032 | friendship_conflict | en | INC_013 | 2.22.2 | **VERIFIED_EXACT** | How do I resolve a painful misunderstanding with my brother? |
| U220_A037 | disrespect | en | EVT_BALA_076 | 1.76.6 | **PARTIAL_THEMATIC** | Someone insulted me publicly in a meeting and rage is clouding my judgment. |
| U220_A038 | anger | en | INC_042 | 2.22.3 | **VERIFIED_EXACT** | Outbursts of sudden anger are hurting the people I love most. |
| U220_A039 | anger | tl | INC_042 | 2.22.3 | **VERIFIED_EXACT** | Kopam vachinappudu naa maatalu adupu lo undatledhu. |
| U220_A040 | fear | en | INC_011 | 2.100.15 | **PARTIAL_THEMATIC** | I am paralyzed by fear of failing the major responsibility entrusted to me. |
| U220_A041 | grief | en | INC_046 | 4.1.1 | **PARTIAL_THEMATIC** | Grief after my grandfather passed away leaves me unable to focus on my duties. |
| U220_A042 | grief | te | EVT_BALA_002 | 1.2.15 | **INCORRECT_MATCH** | మా తాతయ్య మరణించిన బాధతో నేను ఏ పని చేయలేకపోతున్నాను. |
| U220_A045 | loneliness | te | INC_026 | 7.49.1 | **PARTIAL_THEMATIC** | మాట్లాడటానికి ఒక్క మనిషి కూడా లేక ఏకాకిగా బాధపడుతున్నాను. |
| U220_A047 | financial_issues | te | INC_011 | 2.100.15 | **PARTIAL_THEMATIC** | అప్పుల భారం వల్ల కుటుంబ పోషణ చాలా కష్టంగా మారింది. |
| U220_A053 | keeping_promises | tl | INC_054 | 2.112.26 | **VERIFIED_EXACT** | Ichina maata nilabettukovadaniki chala kashtam vastondi, em cheyali? |
| U220_A054 | discipline | en | INC_010 | 1.22.12 | **PARTIAL_THEMATIC** | I keep abandoning my study routine and wasting hours on distractions. |
| U220_A057 | factual | en | FACT_JANAKA | 1.66.13 | **VERIFIED_EXACT** | Who was Sita's father in Valmiki Ramayana? |
| U220_A058 | factual | en | FACT_KAUSALYA | 1.18.8 | **VERIFIED_EXACT** | Who was Rama's mother in Valmiki Ramayana? |
| U220_A059 | factual | te | FACT_DASHARATHA | 1.18.8 | **VERIFIED_EXACT** | శ్రీరాముని తండ్రి ఎవరు? |
| U220_A060 | factual | en | FACT_WHY_SRI_RAMA_ACCEPTED_FOURTEEN_YEARS_OF_FOREST_EXILE | 2.19.22 | **VERIFIED_EXACT** | Why did Rama accept fourteen years of exile in Ayodhya Kanda? |
| U220_A061 | factual | en | FACT_ADITYA_HRIDAYA_TRANSMISSION | 6.107.1 | **VERIFIED_EXACT** | Who taught Aditya Hridaya to Rama on the battlefield? |
| U220_A062 | factual | en | INC_032 | 6.22.45 | **VERIFIED_EXACT** | Who built the oceanic bridge Setu to Lanka in Yuddha Kanda? |
| U220_A063 | factual | en | EVT_ARANYA_051 | 3.50.21 | **VERIFIED_EXACT** | How did Jatayu try to save Sita from Ravana in Aranya Kanda? |
| U220_A064 | factual | en | INC_068 | 4.66.1 | **VERIFIED_EXACT** | Who reminded Hanuman of his latent strength in Kishkindha Kanda? |
| U220_A066 | factual | en | INC_026 | 7.49.1 | **VERIFIED_EXACT** | Who sheltered Sita on the banks of the Tamasa river in Uttara Kanda? |
| U220_A109 | guilt | en | INC_060 | 7.53.1 | **INCORRECT_MATCH** | Please guide me: Guilt over my past harsh words haunts me even after I apologized. |