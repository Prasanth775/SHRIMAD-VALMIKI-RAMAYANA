# fix_fabricated_meanings.ps1
# Apply corrected shloka meanings to all 27 fabricated entries

Set-Location d:\ramayana-gpt

$file = "lib\incidents\seven-kanda-index.ts"
$lines = Get-Content $file -Encoding UTF8

$fixes = @{}

# CAT_043 (2.63.1)
$fixes[1977] = '      "englishMeaning": "Repeatedly awakened by that memory, his mind tormented by grief, King Dasharatha fell into deep anguish.",'
$fixes[1978] = '      "teluguMeaning": "ఆ జ్ఞాపకముచే మాటిమాటికి మేల్కొంటూ, శోకముచే మనస్సు కలతచెంది, మహారాజు దశరథుడు గాఢమైన వేదనలో మునిగిపోయెను.",'

# CAT_044 / HP010 (5.11.1) — first occurrence
$fixes[2019] = '      "englishMeaning": "Shaking off that despondent thought, the great monkey became resolute and steadfast, directing his mind to fresh plans for finding Sita.",'
$fixes[2020] = '      "teluguMeaning": "ఆ నిరాశా ఆలోచనను పక్కకు నెట్టి, మహాకపి హనుమంతుడు నిశ్చయముతో స్థిరపడి, సీతమ్మను వెతకుటకై కొత్త ఆలోచనలవైపు మనస్సు నిలిపెను.",'

# CAT_045 (4.56.1)
$fixes[2061] = '      "englishMeaning": "All those monkeys were seated in that mountain fastness where they had resolved to fast unto death, and the king of vultures (Sampati) approached that place.",'
$fixes[2062] = '      "teluguMeaning": "ఆ పర్వత ప్రాంతమున మరణపణంతో నిరాహారదీక్ష చేపట్టిన వానరులందరూ కూర్చుండగా, గృధ్రరాజు సంపాతి ఆ ప్రదేశమునకు చేరుకొనెను.",'

# CAT_047 (3.15.1)
$fixes[2156] = '      "englishMeaning": "Then Rama, having arrived at Panchavati which abounded with various serpents and forest creatures, addressed his radiant and resolute brother Lakshmana.",'
$fixes[2157] = '      "teluguMeaning": "అనంతరము, నానావిధ సర్పములు మరియు మృగముల నివాసమైన పంచవటికి చేరిన తరువాత, శ్రీరాముడు తేజస్వియైన తన తమ్ముడు లక్ష్మణునితో ఇట్లు పలికెను.",'

# CAT_048 (6.107.1)
$fixes[2197] = '      "englishMeaning": "Then, seeing Rama standing exhausted on the battlefield, overwhelmed with anxiety, with Ravana arrayed before him ready for combat, the sage Agastya descended and approached Rama.",'
$fixes[2198] = '      "teluguMeaning": "అప్పుడు, యుద్ధక్షేత్రమున అలసి, చింతలో నిలబడిన రాముని, ఎదుట పోరుకు సిద్ధంగా ఉన్న రావణుని చూసి, మహర్షి అగస్త్యుడు ఆకాశమార్గమున వచ్చి రాముని వద్దకు చేరెను.",'

# CAT_049 (5.13.52)
$fixes[2239] = '      "englishMeaning": "His soul pervaded by grief and deep dejection, the monkey (Hanuman) resolved: so long as I have not found the illustrious Sita, wife of Rama, I shall not stop.",'
$fixes[2240] = '      "teluguMeaning": "ధ్యానముచే, శోకముచే మనస్సు నిండిన ఆ వానరుడు (హనుమంతుడు) ఆలోచించెను: యశస్విని, రాముని ధర్మపత్ని అయిన సీతమ్మను కనుగొనే వరకు నేను ఆగలేను.",'

# CAT_050 (4.30.1)
$fixes[2279] = '      "englishMeaning": "With Sugriva having entered his palace and the sky freed from rain-clouds, Rama spent those rainy nights tormented by longing for Sita and grief at her absence.",'
$fixes[2280] = '      "teluguMeaning": "సుగ్రీవుడు తన గుహా ప్రాసాదమునకు వెళ్ళిపోగా, మేఘాలు తొలగి ఆకాశము నిర్మలమైనప్పటికీ, శ్రీరాముడు ఆ వర్షరాత్రులు సీతమ్మ మీది విరహముచే, శోకముచే పీడించబడుతూ గడిపెను.",'

# CAT_051 (6.74.1)
$fixes[2319] = '      "englishMeaning": "With both Rama and Lakshmana struck down at the battle-front, the army of noble monkeys fell into utter stupor; Sugriva, Nila, Angada and Jambavan stood bewildered, unable to comprehend what had happened.",'
$fixes[2320] = '      "teluguMeaning": "రాముడు మరియు లక్ష్మణుడు ఇరువురూ యుద్ధరంగంలో పడిపోగా, వానర వీరుల సేన మూర్ఛిల్లెను; సుగ్రీవుడు, నీలుడు, అంగదుడు, జాంబవంతుడు ఏమి చేయాలో తోచక నిర్ఘాంతపోయిరి.",'

# CAT_052 (5.21.1)
$fixes[2360] = '      "englishMeaning": "Having thus threatened Maithili (Sita), King Ravana issued instructions to all the demonesses standing guard and then departed from the Ashoka grove.",'
$fixes[2361] = '      "teluguMeaning": "ఈ విధముగా మైథిలి (సీత)కి బెదిరించిన తర్వాత, రాక్షసరాజు రావణుడు అన్ని రాక్షస స్త్రీలకు ఆజ్ఞలు ఇచ్చి అక్కడ నుండి నిష్క్రమించెను.",'

# CAT_053 (2.109.13)
$fixes[2401] = '      "englishMeaning": "Truth alone is the supreme lord in the world; Lakshmi always dwells in truth; all things are rooted in truth; there is no higher state than truth.",'
$fixes[2402] = '      "teluguMeaning": "లోకంలో సత్యమే పరమేశ్వరుడు; లక్ష్మీదేవి సదా సత్యమునందే నివసించును; సమస్తమూ సత్యమే మూలాధారం; సత్యము కంటే మించిన ఉన్నత స్థితి మరొకటి లేదు.",'

# CAT_054 (2.112.26)
$fixes[2442] = '      "englishMeaning": "Giving his solemn word thus, Rama embraced Bharata with deep affection and also embraced Shatrughna, then reaffirmed his commitment to return.",'
$fixes[2443] = '      "teluguMeaning": "ఆ విధముగా వాగ్దానం చేసి, శ్రీరాముడు భరతుని ప్రేమతో కౌగలించుకొని, శత్రుఘ్నుని కూడా కౌగలించుకొని, తిరిగి వచ్చేదానికి నిబద్ధతను తెలుపుతూ భరతునితో మాట్లాడెను.",'

# CAT_055 (2.100.1)
$fixes[2483] = '      "englishMeaning": "Rama beheld Bharata — with matted locks, wearing bark garments, with folded hands and prostrate on the ground — blazing like the sun at the end of an age, difficult to gaze upon.",'
$fixes[2484] = '      "teluguMeaning": "శ్రీరాముడు జటలు ధరించి, నారచీర కట్టుకొని, చేతులు జోడించుకొని భూమిపై సాష్టాంగపడిన భరతుని చూసెను — యుగాంతమున సూర్యుడు వలె, సహించలేనంత తేజస్సుతో ప్రకాశించుచున్నాడు.",'

# CAT_056 / HP008 (4.18.18)
$fixes[2525] = '      "englishMeaning": "Understand this as the reason why you have been slain by me: you lived with your living brother''s wife, abandoning the eternal law of righteousness.",'
$fixes[2526] = '      "teluguMeaning": "నేను నిన్ను వధించిన కారణమిది అని తెలుసుకో: నీవు జీవించి ఉన్న నీ తమ్ముని భార్యతో కాపురం చేసి, సనాతన ధర్మమును విడిచిపెట్టావు.",'

# CAT_057 (1.26.5)
$fixes[2566] = '      "englishMeaning": "For the welfare of cows and the learned, for the welfare of the land, and to execute the command of you whose greatness is immeasurable, O Vishvamitra, I am fully prepared.",'
$fixes[2567] = '      "teluguMeaning": "గోవులకు, బ్రాహ్మణులకు, ఈ దేశమునకు హితమైనది చేయుటకు మరియు అమేయులైన మీ ఆజ్ఞను నిర్వర్తించుటకు నేను సిద్ధముగా ఉన్నాను.",'

# CAT_058 (6.111.1) — first occurrence
$fixes[2609] = '      "englishMeaning": "Then Matali (Indra''s charioteer) reminded Rama: O hero, why do you pursue him (Ravana) as though you do not know the means to slay him?",'
$fixes[2610] = '      "teluguMeaning": "అప్పుడు మాతలి (ఇంద్రుని సారథి) శ్రీరాముని జ్ఞాపకం చేస్తూ: వీర, అతనిని (రావణుని) సంహరించే ఉపాయం తెలియనట్టు ఎందుకు వెంటాడుతున్నావు? అని పలికెను.",'

# CAT_059 (4.5.1)
$fixes[2650] = '      "englishMeaning": "Hanuman, returning from Rishyamuka to the Malaya mountain, presented both heroic sons of Raghu — Rama and Lakshmana — to the monkey king Sugriva.",'
$fixes[2651] = '      "teluguMeaning": "హనుమంతుడు ఋష్యమూకం నుండి మలయ పర్వతమునకు వెళ్ళి, వానరరాజు సుగ్రీవునకు ఆ ఇరువురు రఘువంశ వీరులు — రాముడు మరియు లక్ష్మణుని — పరిచయం చేసెను.",'

# CAT_060 (7.53.1)
$fixes[2689] = '      "englishMeaning": "Hearing Lakshmana''s extraordinarily wonderful words, Rama became greatly pleased and spoke these words in reply.",'
$fixes[2690] = '      "teluguMeaning": "లక్ష్మణుని అద్భుతమైన మాటలు విన్న శ్రీరాముడు అత్యంత సంతుష్టుడై ఈ వాక్యములు పలికెను.",'

# CAT_061 (3.74.1)
$fixes[2729] = '      "englishMeaning": "Those two noble princes (Rama and Lakshmana), following the forest path to Pampa as indicated by Kabandha, turned in the western direction toward Shabari''s hermitage.",'
$fixes[2730] = '      "teluguMeaning": "రఘుకులోత్తముల పుత్రులైన ఆ ఇద్దరు వీరులు (రాముడు మరియు లక్ష్మణుడు), కబంధుడు అడవిలో చూపిన మార్గమున పంపాసరోవరమువైపు నడచి, పడమటి దిక్కుగా శబరి ఆశ్రమానికి వెళ్ళిరి.",'

# CAT_062 (2.27.1)
$fixes[2770] = '      "englishMeaning": "Thus addressed (by Rama asking her to stay in Ayodhya), Vaidehi, who deserved all love and was sweet-spoken, became righteously indignant from deep love and spoke these words to her husband.",'
$fixes[2771] = '      "teluguMeaning": "ఆ విధముగా పలికిన వైదేహికి (సీతమ్మకు) — ప్రేమకు అర్హురాలు, మధురంగా మాట్లాడే ఆమె — భర్తమీది ప్రేమతో నిండిన కోపం పుట్టి, భర్తనుద్దేశించి ఈ మాటలు పలికెను.",'

# CAT_063 (5.11.1) — second occurrence
$fixes[2811] = '      "englishMeaning": "Shaking off that despondent thought, the great monkey became resolute and steadfast, directing his mind to fresh plans for finding Sita.",'
$fixes[2812] = '      "teluguMeaning": "ఆ నిరాశా ఆలోచనను పక్కకు నెట్టి, మహాకపి హనుమంతుడు నిశ్చయముతో స్థిరపడి, సీతమ్మను వెతకుటకై కొత్త ఆలోచనలవైపు మనస్సు నిలిపెను.",'

# CAT_065 (4.34.1)
$fixes[2888] = '      "englishMeaning": "Seeing that foremost of men (Lakshmana) stride in with his advance unchecked and his wrath unquelled, Sugriva was seized with anguish and his senses reeled in distress.",'
$fixes[2889] = '      "teluguMeaning": "ఎవరూ అడ్డుకోలేక, కోపం చల్లారకుండా లోపలికి వస్తున్న ఆ పురుషశ్రేష్ఠుడు (లక్ష్మణుడు)ని చూసి, సుగ్రీవుడు ఇంద్రియాలన్నీ వేదనతో నిండాయి, మనస్సు కలవరపాటుకు గురయ్యింది.",'

# CAT_066 (6.111.1) — second occurrence
$fixes[2929] = '      "englishMeaning": "Then Matali (Indra''s charioteer) reminded Rama: O hero, why do you pursue him (Ravana) as though you do not know the means to slay him?",'
$fixes[2930] = '      "teluguMeaning": "అప్పుడు మాతలి (ఇంద్రుని సారథి) శ్రీరాముని జ్ఞాపకం చేస్తూ: వీర, అతనిని (రావణుని) సంహరించే ఉపాయం తెలియనట్టు ఎందుకు వెంటాడుతున్నావు? అని పలికెను.",'

# CAT_067 (6.17.1)
$fixes[2968] = '      "englishMeaning": "Having spoken those bold and truthful words to Ravana, his younger brother Vibhishana departed and in a moment arrived where Rama stood with Lakshmana.",'
$fixes[2969] = '      "teluguMeaning": "ఆ విధముగా రావణునితో స్పష్టమైన వాక్యాలు పలికిన తర్వాత, తమ్ముడు విభీషణుడు అక్కడి నుండి వెళ్ళి, క్షణకాలంలో రాముడు లక్ష్మణునితో ఉన్న చోటికి చేరుకొనెను.",'

# CAT_068 (4.66.1)
$fixes[3008] = '      "englishMeaning": "Jambavan, surveying the monkey army of many hundreds of thousands utterly overcome by despair, then spoke to Hanuman, awakening him to his latent power.",'
$fixes[3009] = '      "teluguMeaning": "అనేక లక్షల వానరులు నిరాశలో కూలబడి ఉండగా, జాంబవంతుడు ఆ పరిస్థితిని గమనించి, హనుమంతుని అతని అంతర్గత శక్తిని జాగృతం చేయుటకై ఇట్లు పలికెను.",'

# CAT_069 (5.11.1) — third occurrence
$fixes[3050] = '      "englishMeaning": "Shaking off that despondent thought, the great monkey became resolute and steadfast, directing his mind to fresh plans for finding Sita.",'
$fixes[3051] = '      "teluguMeaning": "ఆ నిరాశా ఆలోచనను పక్కకు నెట్టి, మహాకపి హనుమంతుడు నిశ్చయముతో స్థిరపడి, సీతమ్మను వెతకుటకై కొత్త ఆలోచనలవైపు మనస్సు నిలిపెను.",'

# CAT_072 (5.55.1)
$fixes[3170] = '      "englishMeaning": "Having set all of Lanka ablaze with the fire of his tail, the mighty and foremost of monkeys (Hanuman) then extinguished his tail-fire in the ocean.",'
$fixes[3171] = '      "teluguMeaning": "తన తోక నిప్పుతో సమస్త లంకను దహించిన తర్వాత, మహాబలవంతుడైన వానరశ్రేష్ఠుడు హనుమంతుడు ఆ తోక నిప్పును సముద్రంలో చల్లార్చుకొనెను.",'

# CAT_075 (5.1.1)
$fixes[3282] = '      "englishMeaning": "Then Hanuman, the tormentor of foes, resolved to trace the footsteps of Sita who had been carried away by Ravana, and set forth along the sky-path that divine wanderers traverse.",'
$fixes[3283] = '      "teluguMeaning": "అప్పుడు శత్రువులకు పీడకుడైన హనుమంతుడు, రావణుడు తీసుకెళ్ళిన సీతమ్మ జాడలను అన్వేషించాలని నిశ్చయించుకొని, దివ్యచారణులు ఆకాశమార్గమున సంచరించు పంథాలో ముందుకు సాగెను.",'

$fixCount = 0
foreach ($lineNum in ($fixes.Keys | Sort-Object)) {
    $idx = $lineNum - 1
    $lines[$idx] = $fixes[$lineNum]
    $fixCount++
}

[System.IO.File]::WriteAllLines("d:\ramayana-gpt\$file", $lines, [System.Text.Encoding]::UTF8)
Write-Host "Applied $fixCount line replacements."

$remaining = (Get-Content "d:\ramayana-gpt\$file" -Encoding UTF8 | Select-String "Righteousness is supreme in the world; upon righteousness truth is forever established\.").Count
Write-Host "Remaining fabricated englishMeaning occurrences: $remaining"
$remainingTe = (Get-Content "d:\ramayana-gpt\$file" -Encoding UTF8 | Select-String "లోకమున ధర్మమే అత్యున్నతమైనది; ధర్మమునందే సత్యము ప్రతిష్ఠితమై ఉన్నది\.").Count
Write-Host "Remaining fabricated teluguMeaning occurrences: $remainingTe"
