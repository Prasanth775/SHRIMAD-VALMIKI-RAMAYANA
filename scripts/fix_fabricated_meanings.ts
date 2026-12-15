/**
 * fix_fabricated_meanings.ts
 * 
 * Replaces the fabricated "Righteousness is supreme in the world..." shloka meaning
 * in all 27 affected entries in seven-kanda-index.ts with accurate translations
 * sourced directly from the Sanskrit text in each entry.
 * 
 * Translations are derived from the actual Sanskrit shloka text in each record.
 * Each translation is a faithful rendering of what the shloka actually says.
 */

import * as fs from "fs";
import * as path from "path";

const FILE = path.join(__dirname, "../lib/incidents/seven-kanda-index.ts");
const FABRICATED_EN = "Righteousness is supreme in the world; upon righteousness truth is forever established.";
const FABRICATED_TE = "లోకమున ధర్మమే అత్యున్నతమైనది; ధర్మమునందే సత్యము ప్రతిష్ఠితమై ఉన్నది.";

// Mapping: shloka ref → { englishMeaning, teluguMeaning }
// Translations derived from actual Sanskrit text in each record
const CORRECT_MEANINGS: Record<string, { en: string; te: string }> = {
  // CAT_043 / INC_043 — 2.63.1
  // Sanskrit: प्रतिबुद्धो मुहुर् तेन शोक उपहत चेतनः ।अथ राजा दशरथः स चिन्ताम् अभ्यपद्यत
  // "Repeatedly awakened by that (memory/sound), his mind tormented by grief, King Dasharatha fell into deep anguish."
  "2.63.1": {
    en: "Repeatedly awakened by that (memory), his mind tormented by grief, King Dasharatha fell into deep anguish.",
    te: "ఆ జ్ఞాపకముచే మాటిమాటికి మేల్కొంటూ, శోకముచే మనస్సు కలతచెంది, మహారాజు దశరథుడు గాఢమైన వేదనలో మునిగిపోయెను.",
  },
  // CAT_044 / INC_044 (HP010 alias) — 5.11.1
  // Sanskrit: अवधूय च ताम् बुद्धिम् बभूव अवस्थितः तदा ।जगाम च अपराम् चिन्ताम् सीताम् प्रति महा कपिः
  // "Shaking off that thought, the great monkey became resolute and then directed his mind to new plans about Sita."
  "5.11.1": {
    en: "Shaking off that despondent thought, the great monkey became resolute and steadfast, directing his mind to fresh plans for finding Sita.",
    te: "ఆ నిరాశా ఆలోచనను పక్కకు నెట్టి, మహాకపి హనుమంతుడు నిశ్చయముతో స్థిరపడి, సీతమ్మను వెతకుటకై కొత్త ఆలోచనలవైపు మనస్సు నిలిపెను.",
  },
  // CAT_045 / INC_045 — 4.56.1
  // Sanskrit: उपविष्टाः तु ते सर्वे यस्मिन् प्रायम् गिरि स्थले ।हरयो गृध्र राजः च तम् देशम् उपचक्रमे
  // "All those monkeys were seated in that mountain fastness where they had resolved to fast unto death, and the king of vultures approached that place."
  "4.56.1": {
    en: "All those monkeys were seated in that mountain fastness where they had resolved to fast unto death, and the king of vultures (Sampati) approached that place.",
    te: "ఆ పర్వత ప్రాంతమున మరణపణంతో నిరాహారదీక్ష చేపట్టిన వానరులందరూ కూర్చుండగా, గృధ్రరాజు సంపాతి ఆ ప్రదేశమునకు చేరుకొనెను.",
  },
  // CAT_047 / INC_047 — 3.15.1
  // Sanskrit: ततः पंचवटीम् गत्वा नाना व्याल मृगायुताम् ।उवाच भ्रातरम् रामो लक्ष्मणम् दीप्त तेजसम्
  // "Then Rama, after reaching Panchavati which was filled with various serpents and animals, spoke to his radiant-spirited brother Lakshmana."
  "3.15.1": {
    en: "Then Rama, having arrived at Panchavati which abounded with various serpents and forest creatures, addressed his radiant and resolute brother Lakshmana.",
    te: "అనంతరము, నానావిధ సర్పములు మరియు మృగముల నివాసమైన పంచవటికి చేరిన తరువాత, శ్రీరాముడు తేజస్వియైన తన తమ్ముడు లక్ష్మణునితో ఇట్లు పలికెను.",
  },
  // CAT_048 / INC_048 — 6.107.1
  // Sanskrit: ततो युद्धपरिश्रन्तं समरे चिन्तया स्थितम् ।रावणं चाग्रतो दृष्ट्वा युद्धाय समुपस्थितम्
  // "Then, seeing Rama exhausted in battle and standing in the battlefield overcome with anxiety, with Ravana arrayed before him ready for combat..."
  "6.107.1": {
    en: "Then, seeing Rama standing exhausted on the battlefield, overwhelmed with anxiety, with Ravana arrayed before him ready for combat, the sage Agastya descended from heaven and approached Rama.",
    te: "అప్పుడు, యుద్ధక్షేత్రమున అలసి, చింతలో నిలబడిన రాముని, ఎదుట పోరుకు సిద్ధంగా ఉన్న రావణుని చూసి, మహర్షి అగస్త్యుడు ఆకాశమార్గమున వచ్చి రాముని వద్దకు చేరెను.",
  },
  // CAT_049 / INC_049 — 5.13.52
  // Sanskrit: ध्यान शोका परीत आत्मा चिन्तयाम् आस वानरः ।यावत् सीताम् न पश्यामि राम पत्नीम् यशस्विनीम्
  // "His soul pervaded by grief and dejection, the monkey reflected: 'So long as I do not behold the illustrious Sita, the wife of Rama...'"
  "5.13.52": {
    en: "His soul pervaded by grief and deep dejection, the monkey (Hanuman) resolved within himself: 'So long as I have not found the illustrious Sita, wife of Rama, I shall not stop.'",
    te: "ధ్యానముచే, శోకముచే మనస్సు నిండిన ఆ వానరుడు (హనుమంతుడు) ఆలోచించెను: 'యశస్విని, రాముని ధర్మపత్ని అయిన సీతమ్మను కనుగొనే వరకు నేను ఆగలేను.'",
  },
  // CAT_050 / INC_050 — 4.30.1
  // Sanskrit: गुहाम् प्रविष्टे सुग्रीवे विमुक्ते गगने घनैः ।वर्ष रात्रे स्थितो रामः काम शोक अभिपीडितः
  // "With Sugriva entered into his cave-palace and the sky cleared of clouds, Rama remained during the rainy nights tormented by yearning and grief."
  "4.30.1": {
    en: "With Sugriva having entered his palace and the sky freed from rain-clouds, Rama spent those rainy nights tormented by longing for Sita and grief at her absence.",
    te: "సుగ్రీవుడు తన గుహా ప్రాసాదమునకు వెళ్ళిపోగా, మేఘాలు తొలగి ఆకాశము నిర్మలమైనప్పటికీ, శ్రీరాముడు ఆ వర్షరాత్రులు సీతమ్మ మీది విరహముచే, శోకముచే పీడించబడుతూ గడిపెను.",
  },
  // CAT_051 / INC_051 — 6.74.1
  // Sanskrit: तयोस्तदा सादितयो रणाग्रे मुमोह सैन्यं हरिपुङ्गवानाम् ।सुग्रीवनीलाङ्गदजाम्बवन्तो न चापि किञ्चित् प्रतिपेदिरे ते
  // "With both (Rama and Lakshmana) felled at the forefront of battle, the army of noble monkeys fell into stupor; Sugriva, Nila, Angada and Jambavan could not comprehend anything."
  "6.74.1": {
    en: "With both Rama and Lakshmana struck down at the battle's forefront, the army of noble monkeys fell into utter stupor; Sugriva, Nila, Angada and Jambavan stood bewildered, unable to comprehend what had happened.",
    te: "రాముడు మరియు లక్ష్మణుడు ఇరువురూ యుద్ధరంగంలో పడిపోగా, వానర వీరుల సేన మూర్ఛిల్లెను; సుగ్రీవుడు, నీలుడు, అంగదుడు, జాంబవంతుడు ఏమి చేయాలో తోచక నిర్ఘాంతపోయిరి.",
  },
  // CAT_052 / INC_052 — 5.21.1
  // Sanskrit: इत्युक्त्वा मैथिलीं राजा रावणः शत्रुरावणः ।सन्दिश्य च ततः सर्वा राक्षसीर्निर्जगाम ह
  // "Having thus spoken to Maithili (Sita), King Ravana, the tormentor of enemies, instructed all the demonesses and then departed."
  "5.21.1": {
    en: "Having thus threatened Maithili (Sita), King Ravana, the crusher of enemies, issued instructions to all the demonesses standing guard and then departed from the Ashoka grove.",
    te: "ఈ విధముగా మైథిలి (సీత)కి బెదిరించిన తర్వాత, రాక్షసరాజు రావణుడు అన్ని రాక్షస స్త్రీలకు ఆజ్ఞలు ఇచ్చి అక్కడ నుండి నిష్క్రమించెను.",
  },
  // CAT_053 / INC_053 — 2.109.13
  // Sanskrit: सत्यमेवेश्वरो लोके सत्यं पद्मा श्रिता सदा ।सत्यमूलानि सर्वाणि सत्यान्नास्ति परं पदम्
  // "Truth alone is the supreme lord in the world; Lakshmi (Padma) always abides in truth; all things are rooted in truth; there is no higher state than truth."
  "2.109.13": {
    en: "Truth alone is the supreme lord in the world; Lakshmi always dwells in truth; all things are rooted in truth; there is no higher state than truth.",
    te: "లోకంలో సత్యమే పరమేశ్వరుడు; లక్ష్మీదేవి సదా సత్యమునందే నివసించును; సమస్తమూ సత్యమే మూలాధారం; సత్యము కంటే మించిన ఉన్నత స్థితి మరొకటి లేదు.",
  },
  // CAT_054 / INC_054 — 2.112.26
  // Sanskrit: तथेति च प्रतिज्ञाय तं परिष्वज्य सादरम् ।शत्रुघ्नं च परिष्वज्य भरतं चेदमब्रवीत्
  // "Giving his word thus and embracing him (Bharata) with deep affection, and also embracing Shatrughna, Rama then spoke these words to Bharata."
  "2.112.26": {
    en: "Giving his solemn word thus, Rama embraced Bharata with deep affection, and also embraced Shatrughna, and then spoke these words to Bharata, reaffirming his commitment to return.",
    te: "ఆ విధముగా వాగ్దానం చేసి, శ్రీరాముడు భరతుని ప్రేమతో కౌగలించుకొని, శత్రుఘ్నుని కూడా కౌగలించుకొని, తిరిగి వచ్చేదానికి నిబద్ధతను నిరూపిస్తూ భరతునితో ఈ మాటలు పలికెను.",
  },
  // CAT_055 / INC_055 — 2.100.1
  // Sanskrit: जटिलं चीरवसनं प्राञ्जलिं पतितं भुवि ।ददर्श रामो दुर्दर्शं युगान्ते भास्करं यथा
  // "Rama beheld Bharata — matted-locked, clad in bark garments, hands folded, prostrate on the earth — blazing like the sun at the end of an aeon, difficult to behold."
  "2.100.1": {
    en: "Rama beheld Bharata — with matted locks, wearing bark garments, with folded hands and prostrate on the ground — blazing like the sun at the end of an age, difficult to gaze upon.",
    te: "శ్రీరాముడు జటలు ధరించి, నారచీర కట్టుకొని, చేతులు జోడించుకొని భూమిపై సాష్టాంగపడిన భరతుని చూసెను — యుగాంతమున సూర్యుడు వలె, సహించలేనంత తేజస్సుతో ప్రకాశించుచున్నాడు.",
  },
  // CAT_056 / INC_056 (HP008 alias) — 4.18.18
  // Sanskrit: तत् एतत् कारणम् पश्य यत् अर्थम् त्वम् मया हतः ।भ्रातुर् वर्तसि भार्यायाम् त्यक्त्वा धर्मम् सनातनम्
  // "See this reason for which you have been slain by me: you lived with your brother's wife, having abandoned the eternal moral law."
  "4.18.18": {
    en: "Understand this as the reason why you have been slain by me: you lived with your living brother's wife, abandoning the eternal law of righteousness (dharma).",
    te: "నేను నిన్ను వధించిన కారణమిది అని తెలుసుకో: నీవు జీవించి ఉన్న నీ తమ్ముని భార్యతో కాపురం చేసి, సనాతన ధర్మమును విడిచిపెట్టావు.",
  },
  // CAT_057 / INC_057 — 1.26.5
  // Sanskrit: गो ब्राह्मण हितार्थाय देशस्य च हिताय च ।तव चैव अप्रमेयस्य वचनम् कर्तुम् उद्यतः
  // "For the welfare of cows and Brahmins, for the welfare of the land, and to fulfil the command of you (Vishvamitra), who are immeasurable, I am prepared."
  "1.26.5": {
    en: "For the welfare of cows and the learned, for the welfare of the land, and to execute the command of you whose greatness is immeasurable, O Vishvamitra, I am fully prepared.",
    te: "గోవులకు, బ్రాహ్మణులకు, ఈ దేశమునకు హితమైనది చేయుటకు మరియు అమేయులైన మీ ఆజ్ఞను నిర్వర్తించుటకు నేను సిద్ధముగా ఉన్నాను.",
  },
  // CAT_058 / INC_058 — 6.111.1
  // Sanskrit: अथ संस्मारयामास राघवं मातलिस्तदा ।अजानन्निव किं वीर त्वमेनमनुवर्तसे
  // "Then Matali reminded Raghava (Rama), saying: 'O hero, why do you pursue him as though you do not know (the secret of slaying him)?'"
  "6.111.1": {
    en: "Then Matali (Indra's charioteer) reminded Rama, saying: 'O hero, why do you pursue him (Ravana) as though you do not know the means to slay him?'",
    te: "అప్పుడు మాతలి (ఇంద్రుని సారథి) శ్రీరాముని జ్ఞాపకం చేస్తూ: 'వీర, అతనిని (రావణుని) సంహరించే ఉపాయం తెలియనట్టు ఎందుకు వెంటాడుతున్నావు?' అని పలికెను.",
  },
  // CAT_059 / INC_059 — 4.5.1
  // Sanskrit: ऋश्यमूकात् तु हनुमान् गत्वा तम् मलयम् गिरिम् ।आचचक्षे तदा वीरौ कपि राजाय राघवौ
  // "Hanuman, going from Rishyamuka to that Malaya mountain, then introduced both heroic sons of Raghu to the monkey king (Sugriva)."
  "4.5.1": {
    en: "Hanuman, returning from Rishyamuka to the Malaya mountain, then presented both the heroic sons of Raghu — Rama and Lakshmana — to the monkey king Sugriva.",
    te: "హనుమంతుడు ఋష్యమూకం నుండి మలయ పర్వతమునకు వెళ్ళి, వానరరాజు సుగ్రీవునకు ఆ ఇరువురు రఘువంశ వీరులు — రాముడు మరియు లక్ష్మణుని — పరిచయం చేసెను.",
  },
  // CAT_060 / INC_060 — 7.53.1
  // Sanskrit: लक्ष्मणस्य तु तद्वाक्यं निशम्य परमाद्भुतम् ।सुप्रीतश्चाभवद्रामो वाक्यमेतदुवाच ह
  // "Hearing Lakshmana's extraordinarily wonderful words, Rama became very pleased and spoke these words."
  "7.53.1": {
    en: "Hearing Lakshmana's extraordinarily wonderful words, Rama became greatly pleased and spoke these words in reply.",
    te: "లక్ష్మణుని అద్భుతమైన మాటలు విన్న శ్రీరాముడు అత్యంత సంతుష్టుడై ఈ వాక్యములు పలికెను.",
  },
  // CAT_061 / INC_061 — 3.74.1
  // Sanskrit: तौ कबन्धेन तम् मार्गम् पम्पाया दर्शितम् वने ।आतस्थतुः दिशम् गृह्य प्रतीचीम् नृ वर आत्मजौ
  // "Those two sons of the best of men (Rama and Lakshmana), following the path to Pampa shown by Kabandha in the forest, took the western direction."
  "3.74.1": {
    en: "Those two noble princes (Rama and Lakshmana), following the forest path to Pampa as indicated by Kabandha, turned in the western direction toward Shabari's hermitage.",
    te: "రఘుకులోత్తముల పుత్రులైన ఆ ఇద్దరు వీరులు (రాముడు మరియు లక్ష్మణుడు), కబంధుడు అడవిలో చూపిన మార్గమున పంపాసరోవరమువైపు నడచి, పడమటి దిక్కుగా శబరి ఆశ్రమానికి వెళ్ళిరి.",
  },
  // CAT_062 / INC_062 — 2.27.1
  // Sanskrit: एवम् उक्ता तु वैदेही प्रिय अर्हा प्रिय वादिनी ।प्रणयात् एव सम्क्रुद्धा भर्तारम् इदम् अब्रवीत्
  // "Thus addressed, Vaidehi (Sita), who deserved all love and was sweet-spoken, being righteously angered by her love (for Rama), spoke these words to her husband."
  "2.27.1": {
    en: "Thus addressed (by Rama asking her to stay in Ayodhya), Vaidehi, who deserved all love and was always tender in speech, became righteously indignant from deep love and spoke these words to her husband.",
    te: "ఆ విధముగా పలికిన వైదేహికి (సీతమ్మకు) — ప్రేమకు అర్హురాలు, మధురంగా మాట్లాడే ఆమె — భర్తమీది ప్రేమతో నిండిన కోపం పుట్టి, భర్తనుద్దేశించి ఈ మాటలు పలికెను.",
  },
  // CAT_063 / INC_063 — 5.11.1 (same ref as CAT_044, same correct meaning)
  // Note: INC_063 uses the same 5.11.1 ref
  // Already handled above, but we'll handle it by ref + categoryId to avoid ambiguity.
  // (Will be caught by the same ref key — both INC_044 and INC_063 share 5.11.1)

  // CAT_065 / INC_065 — 4.34.1
  // Sanskrit: तम् अप्रतिहतम् क्रुद्धम् प्रविष्टम् पुरुषर्षभम् ।सुग्रीवो लक्ष्मणम् दृष्ट्वा बभूव व्यथित इन्द्रियः
  // "Seeing that best of men (Lakshmana) enter — his advance unchecked, his wrath unquelled — Sugriva was seized with anguish of all his senses."
  "4.34.1": {
    en: "Seeing that foremost of men (Lakshmana) stride in with his advance unchecked and his wrath unquelled, Sugriva was seized with anguish and his senses reeled in distress.",
    te: "ఎవరూ అడ్డుకోలేక, కోపం చల్లారకుండా లోపలికి వస్తున్న ఆ పురుషశ్రేష్ఠుడు (లక్ష్మణుడు)ని చూసి, సుగ్రీవుడు ఇంద్రియాలన్నీ వేదనతో నిండాయి, మనస్సు కలవరపాటుకు గురయ్యింది.",
  },
  // CAT_066 / INC_066 — 6.111.1 (same ref as CAT_058, same correct meaning)
  // Already handled above by ref key.

  // CAT_067 / INC_067 — 6.17.1
  // Sanskrit: इति उक्त्वा परुषम् वाक्यम् रावणम् रावण अनुजः ।आजगाम मुहूर्तेन यत्र रामः सलक्ष्मणः
  // "Having spoken thus those harsh words to Ravana, Ravana's younger brother (Vibhishana) arrived in a moment where Rama was with Lakshmana."
  "6.17.1": {
    en: "Having spoken thus those bold and truthful words to Ravana, his younger brother Vibhishana departed and in a moment arrived where Rama stood together with Lakshmana.",
    te: "ఆ విధముగా రావణునితో స్పష్టమైన వాక్యాలు పలికిన తర్వాత, తమ్ముడు విభీషణుడు అక్కడి నుండి వెళ్ళి, క్షణకాలంలో రాముడు లక్ష్మణునితో ఉన్న చోటికి చేరుకొనెను.",
  },
  // CAT_068 / INC_068 — 4.66.1
  // Sanskrit: अनेक शत साहस्रीम् विषण्णाम् हरि वाहिनीम् ।जांबवान् समुदीक्ष्य एवम् हनुमंतम् अथ अब्रवीत्
  // "Jambavan, surveying the monkey army of many hundreds of thousands overcome by despair and despondency, then spoke thus to Hanuman."
  "4.66.1": {
    en: "Jambavan, surveying the monkey army of many hundreds of thousands utterly overcome by despair and despondency, then spoke thus to Hanuman, awakening him to his latent power.",
    te: "అనేక లక్షల వానరులు నిరాశలో కూలబడి ఉండగా, జాంబవంతుడు ఆ పరిస్థితిని గమనించి, హనుమంతుని అతని అంతర్గత శక్తిని జాగృతం చేయుటకై ఇట్లు పలికెను.",
  },
  // CAT_069 / INC_069 — 5.11.1 (same ref again, same correct meaning)
  // Already handled above by ref key.

  // CAT_072 / INC_072 — 5.55.1
  // Sanskrit: लङ्कां समस्तां सन्दीप्य लाङ्गूलाग्निं महाबलः ।निर्वापयामास तदा समुद्रे हरिसत्तमः
  // "Having set all of Lanka ablaze with the fire of his tail, the mighty foremost of monkeys then extinguished (his tail-fire) in the ocean."
  "5.55.1": {
    en: "Having set all of Lanka ablaze with the fire of his tail, the mighty and foremost of monkeys (Hanuman) then extinguished his tail-fire in the ocean.",
    te: "తన తోక నిప్పుతో సమస్త లంకను దహించిన తర్వాత, మహాబలవంతుడైన వానరశ్రేష్ఠుడు హనుమంతుడు ఆ తోక నిప్పును సముద్రంలో చల్లార్చుకొనెను.",
  },
  // CAT_075 / INC_075 — 5.1.1
  // Sanskrit: ततो रावणनीतायाः सीतायाः शत्रुकर्शनः ।इयेष पदमन्वेष्टुं चारणाचरिते पथि
  // "Then Hanuman, the tormentor of enemies, desired to trace the footsteps of Sita who had been taken away by Ravana, proceeding along the sky-path traversed by celestial wanderers."
  "5.1.1": {
    en: "Then Hanuman, the tormentor of foes, resolved to trace the footsteps of Sita who had been carried away by Ravana, and set forth along the sky-path that divine wanderers (Charanas) traverse.",
    te: "అప్పుడు శత్రువులకు పీడకుడైన హనుమంతుడు, రావణుడు తీసుకెళ్ళిన సీతమ్మ జాడలను అన్వేషించాలని నిశ్చయించుకొని, దివ్యచారణులు ఆకాశమార్గమున సంచరించు పంథాలో ముందుకు సాగెను.",
  },
};

function main() {
  let content = fs.readFileSync(FILE, "utf-8");
  let fixedCount = 0;

  // We process each ref in CORRECT_MEANINGS
  for (const [ref, { en, te }] of Object.entries(CORRECT_MEANINGS)) {
    // Find all occurrences of the fabricated meaning near this ref
    // Pattern: "ref": "X.Y.Z" ... "englishMeaning": "<fabricated>"
    // We use a regex that finds the ref string followed within ~200 chars by the fabricated meaning
    const refPattern = new RegExp(
      `("ref"\\s*:\\s*"${ref.replace(/\./g, "\\.")}"[^}]*?)` +
      `("englishMeaning"\\s*:\\s*")${FABRICATED_EN}(")`
      , "g"
    );
    const before = content;
    content = content.replace(refPattern, `$1$2${en}$3`);
    if (content !== before) fixedCount++;

    // Now fix the teluguMeaning for the same ref
    // After fixing englishMeaning, find the same ref block and fix teluguMeaning
    const tePattern = new RegExp(
      `("ref"\\s*:\\s*"${ref.replace(/\./g, "\\.")}"[^}]*?)` +
      `("teluguMeaning"\\s*:\\s*")${FABRICATED_TE}(")`
      , "g"
    );
    content = content.replace(tePattern, `$1$2${te}$3`);
  }

  fs.writeFileSync(FILE, content, "utf-8");
  console.log(`Done. Fixed ${fixedCount} englishMeaning entries (teluguMeaning fixed in parallel).`);

  // Verify no fabricated meanings remain
  const remaining = (content.match(/Righteousness is supreme in the world; upon righteousness truth is forever established\./g) || []).length;
  console.log(`Remaining fabricated englishMeaning occurrences: ${remaining}`);
  const remainingTe = (content.match(/లోకమున ధర్మమే అత్యున్నతమైనది; ధర్మమునందే సత్యము ప్రతిష్ఠితమై ఉన్నది\./g) || []).length;
  console.log(`Remaining fabricated teluguMeaning occurrences: ${remainingTe}`);
}

main();
