# Phase 3.12 Root Cause Analysis – Phase 3 Final 115 NO_MATCH & 12 Follow-Up Failures

## 1. Investigation of the 115 `NO_MATCH` Cases (23 Unique Templates)
1. **Implicit-Emotion & Natural Conversational Phrasing (15 templates):**
   - Queries describing physical anxiety (*"hands start shaking"*, *"గొంతు ఎండిపోతోంది"*, *"chest tightens"*, *"draw a blank"*), job search without offers (*"sent out forty resumes"*, *"చివరి రౌండ్లో వెనక్కి వచ్చాను"*), family dependency (*"tuition depends on my paycheck"*, *"అమ్మానాన్నల మందుల ఖర్చుల కోసం"*), betrayal (*"shared my confidential"*, *"venuka cheduga pracharam"*), financial bills (*"house rent and hospital bills"*, *"bank balance hits zero"*), and procrastination/quitting (*"scroll away two hours"*, *"haven't moved my score"*, *"tempted to quit"*) fell back to `general_life_confusion` / `GENERAL_DISTRESS` and abstained (`< 0.42`).
2. **Telugu Script Domain Interference (`TS05`, `TS13`):**
   - `ఉద్యోగ` injected `"interview rejection"` into family-duty queries (`TS05`), and `ఒత్తిడి` pushed audit-pressure queries (`TS13`) to `general_fear` instead of `ethical_dilemma`.
3. **Telugu Transliteration / Mixed Particle Dilution (`TT08`, `TT09`, `MX08`, `MX09`):**
   - Untranslated Telugu particles (`prathi`, `nela`, `manasu`, `katte`, `sariki`, `kotha`) diluted `tokenOverlap()` in `relevance-analyzer.ts`, and `deserve chesthana` / `handle cheyagalana` were missing from `LACK_CONFIDENCE_SELF`.

## 2. Investigation of the 12 Follow-Up Failures (3 Prompt Forms)
- `"Explain the Shloka."` (`FU3F_02`): `detectFollowUpIntent` only matched `show/give ... shloka` or `what does this shloka mean`, missing `explain the shloka` / `verse`.
- `"Give me another exact Valmiki Ramayana incident."` (`FU3F_08`): `another_incident` regex did not allow modifiers like `exact valmiki` before `incident`.
- `"What about this?"` (`FU3F_10`): Short deictic follow-up references were not matched by `incident_details`.
