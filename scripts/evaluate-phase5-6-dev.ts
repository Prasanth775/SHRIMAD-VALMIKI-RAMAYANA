import fs from "fs";
import path from "path";
import { NextRequest } from "next/server";
import { POST as askPost } from "../app/api/ask/route";

type DevLang = "en" | "te_script" | "te_translit" | "mixed";
type DevTier = "answerable" | "partial_thematic" | "negative_control";

interface Phase3DevCase {
  id: string;
  tier: DevTier;
  lang: DevLang;
  isMultiProblem?: boolean;
  question: string;
  expectedIncidents: string[];
}

const GAP_IDS = new Set(["INC_017", "INC_064", "INC_071", "INC_073", "INC_074"]);

const DEV_CASES: Phase3DevCase[] = [
  // 1. Answerable English (15)
  { id: "P3_EN_01", tier: "answerable", lang: "en", question: "My trusted friend leaked my private secrets because he wanted my promotion.", expectedIncidents: ["INC_035", "INC_042", "INC_056", "INC_023"] },
  { id: "P3_EN_02", tier: "answerable", lang: "en", question: "I keep failing technical interviews despite months of preparation and feel like quitting.", expectedIncidents: ["INC_044", "INC_049", "INC_057", "INC_002", "INC_004", "INC_048"] },
  { id: "P3_EN_03", tier: "answerable", lang: "en", question: "The leadership role they handed me feels too big for my nerve and I doubt myself.", expectedIncidents: ["INC_048", "INC_001", "INC_006", "INC_068", "EVT_KISHKINDHA_066"] },
  { id: "P3_EN_04", tier: "answerable", lang: "en", question: "My father made a solemn promise that puts a heavy burden on me. Should I honor his word?", expectedIncidents: ["INC_019", "INC_011", "INC_054", "INC_012", "EVT_AYODHYA_019"] },
  { id: "P3_EN_05", tier: "answerable", lang: "en", question: "My stepmother poisoned my father's mind against me out of jealousy.", expectedIncidents: ["INC_039", "INC_020", "INC_012", "INC_019", "INC_015"] },
  { id: "P3_EN_06", tier: "answerable", lang: "en", question: "My brother was unjustly blamed, and I want to stand loyally beside him.", expectedIncidents: ["INC_018", "INC_013", "INC_020", "INC_010", "INC_034"] },
  { id: "P3_EN_07", tier: "answerable", lang: "en", question: "Since my father passed away last winter, the house feels empty and sorrowful.", expectedIncidents: ["INC_012", "INC_016", "INC_034", "INC_040", "INC_046", "EVT_BALA_002"] },
  { id: "P3_EN_08", tier: "answerable", lang: "en", question: "My spouse and I live in different cities and the painful separation strains our hearts.", expectedIncidents: ["INC_016", "INC_024", "INC_026", "INC_045", "EVT_KISHKINDHA_001"] },
  { id: "P3_EN_09", tier: "answerable", lang: "en", question: "Everyone in my leadership circle applauds risky plans while one quiet advisor warns against disaster.", expectedIncidents: ["INC_038", "INC_033", "INC_032", "INC_035", "EVT_ARANYA_037"] },
  { id: "P3_EN_10", tier: "answerable", lang: "en", question: "A former rival sincerely asks for shelter and wants to join our team, but colleagues distrust him.", expectedIncidents: ["INC_021", "INC_067", "EVT_YUDDHA_018"] },
  { id: "P3_EN_11", tier: "answerable", lang: "en", question: "Outbursts of sudden anger are hurting the people I love most.", expectedIncidents: ["INC_042", "INC_037", "INC_041", "INC_007"] },
  { id: "P3_EN_12", tier: "answerable", lang: "en", question: "I feel envious seeing my peers promoted ahead of me while my career stagnates.", expectedIncidents: ["INC_008", "INC_010", "INC_039", "INC_069"] },
  { id: "P3_EN_13", tier: "answerable", lang: "en", question: "My manager pressures me to sign off on a falsified safety report to save the team's bonus.", expectedIncidents: ["INC_053", "INC_036", "INC_007", "EVT_AYODHYA_109"] },
  { id: "P3_EN_14", tier: "answerable", lang: "en", question: "At 3 a.m. my mind rehearses worst-case disasters beyond my control and I cannot sleep.", expectedIncidents: ["INC_049", "INC_024", "INC_044", "EVT_SUNDARA_013"] },
  { id: "P3_EN_15", tier: "answerable", lang: "en", question: "After Ravana was defeated, should someone still show dignity and perform rites for a fallen adversary?", expectedIncidents: ["INC_058", "INC_066", "EVT_YUDDHA_111"] },

  // 2. Answerable Telugu Script (15)
  { id: "P3_TS_01", tier: "answerable", lang: "te_script", question: "ఆస్తి నా పేరు మీద రాశారు కానీ ఆ ఇంటి కోసం కష్టపడింది మా అన్నయ్య, ఇప్పుడు నేను ఏం చేయాలి?", expectedIncidents: ["INC_010", "INC_013", "INC_015", "INC_018", "INC_034"] },
  { id: "P3_TS_02", tier: "answerable", lang: "te_script", question: "ఒకవైపు అమ్మ ఆసుపత్రిలో ఉన్నారు, మరోవైపు ఆఫీసులో కీలకమైన బాధ్యత ఉంది, రెండింటి మధ్య నలిగిపోతున్నాను.", expectedIncidents: ["INC_002", "INC_005", "INC_011", "INC_012", "INC_016"] },
  { id: "P3_TS_03", tier: "answerable", lang: "te_script", question: "నేను ఇచ్చిన మాటను నిలబెట్టుకోవడం వల్ల నాకు పెద్ద నష్టం జరుగుతున్నా ధర్మం కోసం కట్టుబడి ఉండాలా?", expectedIncidents: ["INC_019", "INC_054", "INC_053", "INC_012"] },
  { id: "P3_TS_04", tier: "answerable", lang: "te_script", question: "పరీక్షల కోసం ఎంత చదివినా భయంతో మనసు ఖాళీ అయిపోతోంది.", expectedIncidents: ["INC_048", "INC_049", "INC_001", "INC_006", "INC_068"] },
  { id: "P3_TS_05", tier: "answerable", lang: "te_script", question: "నమ్మిన స్నేహితుడే నా రహస్యాలు బయటపెట్టి ద్రోహం చేశాడు.", expectedIncidents: ["INC_035", "INC_042", "INC_056", "INC_023", "INC_028"] },
  { id: "P3_TS_06", tier: "answerable", lang: "te_script", question: "కుటుంబంలో రోజూ గొడవలు జరుగుతుంటే మనశ్శాంతి ఎలా కాపాడుకోవాలి?", expectedIncidents: ["INC_013", "INC_015", "INC_039", "INC_011"] },
  { id: "P3_TS_07", tier: "answerable", lang: "te_script", question: "నాకు ఉద్యోగం దొరకడం లేదు, ప్రయత్నించినా ఫలితం కనిపించడం లేదు.", expectedIncidents: ["INC_044", "INC_045", "INC_048", "INC_049", "INC_070"] },
  { id: "P3_TS_08", tier: "answerable", lang: "te_script", question: "పొగిడే వాళ్ల మాటలే వింటూ నిజం చెప్పే సలహాదారుడిని దూరం పెట్టడం నాకు నష్టం తెస్తుందా?", expectedIncidents: ["INC_038", "INC_033", "INC_032", "INC_035", "EVT_ARANYA_037"] },
  { id: "P3_TS_09", tier: "answerable", lang: "te_script", question: "కుటుంబానికి దూరంగా ఉండటం వల్ల మనసు చాలా భారంగా ఉంది.", expectedIncidents: ["INC_016", "INC_024", "INC_026", "INC_040", "INC_045"] },
  { id: "P3_TS_10", tier: "answerable", lang: "te_script", question: "జట్టులోని సభ్యులు సహకరించకుండా ఒకరినొకరు నిందించుకుంటున్నారు, నాయకుడిగా ఏం చేయాలి?", expectedIncidents: ["INC_029", "INC_030", "INC_032", "INC_021", "EVT_AYODHYA_100"] },
  { id: "P3_TS_11", tier: "answerable", lang: "te_script", question: "శ్రీరాముని తండ్రి ఎవరు?", expectedIncidents: ["FACT_DASHARATHA"] },
  { id: "P3_TS_12", tier: "answerable", lang: "te_script", question: "నా స్నేహితులంతా ముందుకు వెళ్తుంటే నాలో అసూయ కలుగుతోంది.", expectedIncidents: ["INC_008", "INC_039", "INC_069"] },
  { id: "P3_TS_13", tier: "answerable", lang: "te_script", question: "నేను ఎంత కష్టపడినా ఇంట్లో నా త్యాగానికి గుర్తింపు రావడం లేదు.", expectedIncidents: ["INC_015", "INC_018", "INC_031", "INC_052"] },
  { id: "P3_TS_14", tier: "answerable", lang: "te_script", question: "నా తప్పు వల్ల ఇతరులకు హాని జరిగిందని పశ్చాత్తాపం కలుగుతోంది.", expectedIncidents: ["INC_037", "INC_043", "INC_072"] },
  { id: "P3_TS_15", tier: "answerable", lang: "te_script", question: "భవిష్యత్తు గురించి అతిగా ఆలోచిస్తూ రాత్రంతా నిద్రలేకుండా గడుపుతున్నాను.", expectedIncidents: ["INC_049", "INC_024", "EVT_SUNDARA_013"] },

  // 3. Answerable Telugu Transliteration (15)
  { id: "P3_TL_01", tier: "answerable", lang: "te_translit", question: "Ichina maata nilabettukovadaniki chala kashtam vastondi, em cheyali?", expectedIncidents: ["INC_054", "INC_019", "INC_012", "INC_053"] },
  { id: "P3_TL_02", tier: "answerable", lang: "te_translit", question: "Kopam vachinappudu naa maatalu adupu lo undatledhu.", expectedIncidents: ["INC_042", "INC_041", "INC_037"] },
  { id: "P3_TL_03", tier: "answerable", lang: "te_translit", question: "Naaku udhyogam dorakatledhu, enni prayatnalu chesinaa phalitam ravatledu.", expectedIncidents: ["INC_044", "INC_045", "INC_048", "INC_049", "INC_070"] },
  { id: "P3_TL_04", tier: "answerable", lang: "te_translit", question: "Syllabus mottham revise chesinaa exam hall mundu bhayam taggatledhu.", expectedIncidents: ["INC_048", "INC_049", "INC_001", "INC_006", "INC_068"] },
  { id: "P3_TL_05", tier: "answerable", lang: "te_translit", question: "Aapada lo unnapudu sahayam chesina vaalle ee roju naku venupotu podicharu.", expectedIncidents: ["INC_035", "INC_042", "INC_056", "INC_028"] },
  { id: "P3_TL_06", tier: "answerable", lang: "te_translit", question: "Intlo andaru ma annayya ni tappu pattinaa, nenu aayana pakkana nyayam ga ela nilabadali?", expectedIncidents: ["INC_018", "INC_013", "INC_010", "INC_034"] },
  { id: "P3_TL_07", tier: "answerable", lang: "te_translit", question: "Varusaga vachina ootamulu valla naa meedha naaku nammakam poyindi.", expectedIncidents: ["INC_001", "INC_006", "INC_048", "INC_049", "INC_068"] },
  { id: "P3_TL_08", tier: "answerable", lang: "te_translit", question: "Pakkana vallu munduku velthunte manasulo asooya peruguthondi.", expectedIncidents: ["INC_008", "INC_039", "INC_069"] },
  { id: "P3_TL_09", tier: "answerable", lang: "te_translit", question: "Ratri nidra pattatledhu, future gurinchi ekkuva alochisthunnanu.", expectedIncidents: ["INC_049", "INC_024", "EVT_SUNDARA_013"] },
  { id: "P3_TL_10", tier: "answerable", lang: "te_translit", question: "Andaru unna intlo kuda nenu okkadine ontari ga feel avuthunnanu.", expectedIncidents: ["INC_040", "INC_044", "INC_045", "INC_026"] },
  { id: "P3_TL_11", tier: "answerable", lang: "te_translit", question: "Naaku bhayam ledhu, kani naa friend chala kopam ga unnadu.", expectedIncidents: ["INC_042", "INC_037", "INC_041", "INC_013"] },
  { id: "P3_TL_12", tier: "answerable", lang: "te_translit", question: "Nenu blind ga nammukunna mitraudu abaddhalu cheppi naa peru chedagottadu.", expectedIncidents: ["INC_035", "INC_042", "INC_056", "INC_028"] },
  { id: "P3_TL_13", tier: "answerable", lang: "te_translit", question: "Intlo aarthika bharam ekkuva ayindi, okkadine family ni ela posinchali?", expectedIncidents: ["INC_011", "INC_005", "INC_047"] },
  { id: "P3_TL_14", tier: "answerable", lang: "te_translit", question: "Kshaminchalekapothunnanu, paatha badha inka manasulo undi.", expectedIncidents: ["INC_015", "INC_021", "INC_037", "INC_042", "INC_058", "INC_067"] },
  { id: "P3_TL_15", tier: "answerable", lang: "te_translit", question: "Sodarula madhya apardhalu vachinappudu sambandham nilupukovadam ela?", expectedIncidents: ["INC_013", "INC_018", "INC_010", "INC_034"] },

  // 4. Answerable Mixed & Multi-Problem (15)
  { id: "P3_MX_01", tier: "answerable", lang: "mixed", isMultiProblem: true, question: "Trusted friend betrayal tarvata job search rejections kuda add ayyi, appulu peruguthunnayi.", expectedIncidents: ["INC_035", "INC_044", "INC_049", "INC_011", "INC_056"] },
  { id: "P3_MX_02", tier: "answerable", lang: "mixed", question: "Team lo credit vere vallu teesukunnaru, mind chala confused ga undi.", expectedIncidents: ["INC_031", "INC_036", "INC_052", "INC_015"] },
  { id: "P3_MX_03", tier: "answerable", lang: "mixed", question: "Family lo close people nannu cheat chesaru, how can I handle this?", expectedIncidents: ["INC_035", "INC_042", "INC_023", "INC_015"] },
  { id: "P3_MX_04", tier: "answerable", lang: "mixed", isMultiProblem: true, question: "Job loss tho paatu hospital bills and family arguments okesari vachayi, mind heavy ga undi.", expectedIncidents: ["INC_011", "INC_044", "INC_049", "INC_013", "INC_047"] },
  { id: "P3_MX_05", tier: "answerable", lang: "mixed", question: "Visa delay valla six months nunchi spouse ki dooram ga untunnanu, video calls lo edupu aagatledhu.", expectedIncidents: ["INC_016", "INC_024", "INC_026", "INC_045"] },
  { id: "P3_MX_06", tier: "answerable", lang: "mixed", isMultiProblem: true, question: "Exam preparation chesthundaga intlo health emergency and financial stress collide ayyayi.", expectedIncidents: ["INC_002", "INC_011", "INC_048", "INC_049", "INC_005"] },
  { id: "P3_MX_07", tier: "answerable", lang: "mixed", question: "Close friend ani help chesanu, kani vaade naa back lo rumours spread chesi trust break chesadu.", expectedIncidents: ["INC_035", "INC_042", "INC_056", "INC_028"] },
  { id: "P3_MX_08", tier: "answerable", lang: "mixed", question: "Night and day work chesina tarvata appraisal lo zero appreciation vachindi.", expectedIncidents: ["INC_031", "INC_036", "INC_052", "INC_015"] },
  { id: "P3_MX_09", tier: "answerable", lang: "mixed", question: "Office stress intlo kopam ga bayatapaduthondi, tarvata chala regret avuthunnanu.", expectedIncidents: ["INC_042", "INC_037", "INC_043", "INC_072"] },
  { id: "P3_MX_10", tier: "answerable", lang: "mixed", isMultiProblem: true, question: "Burnout tho paatu elder care responsibility and career stagnation okesari handle cheyalekapothunnanu.", expectedIncidents: ["INC_005", "INC_011", "INC_047", "INC_048", "INC_008"] },
  { id: "P3_MX_11", tier: "answerable", lang: "mixed", question: "Dharma sankatam lo unnanu, family duty and honest work madhya ye nirnayam teesukovalo teliyadam ledhu.", expectedIncidents: ["INC_002", "INC_007", "INC_011", "INC_012", "INC_019"] },
  { id: "P3_MX_12", tier: "answerable", lang: "mixed", question: "Senior position icharu kani self-doubt valla team mundu matladalante bhayam ga undi.", expectedIncidents: ["INC_001", "INC_006", "INC_048", "INC_068", "EVT_KISHKINDHA_066"] },
  { id: "P3_MX_13", tier: "answerable", lang: "mixed", question: "Colleagues cooperate cheyadam ledhu, project deadline daggara paduthondi.", expectedIncidents: ["INC_029", "INC_030", "INC_032", "INC_021"] },
  { id: "P3_MX_14", tier: "answerable", lang: "mixed", question: "Unethical shortcut teesukovadaniki manager pressure peduthunnaru, my conscience refuses.", expectedIncidents: ["INC_053", "INC_036", "INC_007", "EVT_AYODHYA_109"] },
  { id: "P3_MX_15", tier: "answerable", lang: "mixed", question: "Repeated setbacks tarvata malli try cheyataniki confidence ravatledhu.", expectedIncidents: ["INC_044", "INC_048", "INC_049", "INC_057", "INC_070"] },

  // 5. Partial / Thematic (20)
  { id: "P3_PT_01", tier: "partial_thematic", lang: "en", question: "My parents do not understand my values and constantly criticize my choices.", expectedIncidents: [] },
  { id: "P3_PT_02", tier: "partial_thematic", lang: "en", question: "After years of painful separation from my family, how do I rebuild trust upon reunion?", expectedIncidents: [] },
  { id: "P3_PT_03", tier: "partial_thematic", lang: "te_script", question: "కుటుంబానికి దూరంగా ఉండటం వల్ల మనసు చాలా భారంగా ఉంది, తిరిగి కలవాలని ఉంది.", expectedIncidents: [] },
  { id: "P3_PT_04", tier: "partial_thematic", lang: "en", question: "How do I stay calm when social media notifications distract me from deep work?", expectedIncidents: [] },
  { id: "P3_PT_05", tier: "partial_thematic", lang: "en", question: "My startup cofounder and I disagree on quarterly product strategy.", expectedIncidents: [] },
  { id: "P3_PT_06", tier: "partial_thematic", lang: "mixed", question: "Nenu chala sensitive ga untanu, chinna criticism kuda hurt avuthanu.", expectedIncidents: [] },
  { id: "P3_PT_07", tier: "partial_thematic", lang: "te_translit", question: "Roju routine life bore koduthondi, kotha motivation ela techukovali?", expectedIncidents: [] },
  { id: "P3_PT_08", tier: "partial_thematic", lang: "en", question: "Balancing remote work hours with personal sleep schedule has become chaotic.", expectedIncidents: [] },
  { id: "P3_PT_09", tier: "partial_thematic", lang: "en", question: "I feel awkward speaking to strangers at networking events.", expectedIncidents: [] },
  { id: "P3_PT_10", tier: "partial_thematic", lang: "te_script", question: "కొత్త నగరంలో ఉద్యోగం మారాను, ఇంకా అక్కడి వాతావరణానికి అలవాటు పడలేదు.", expectedIncidents: [] },
  { id: "P3_PT_11", tier: "partial_thematic", lang: "en", question: "How do I stay humble after receiving sudden public praise and awards?", expectedIncidents: [] },
  { id: "P3_PT_12", tier: "partial_thematic", lang: "mixed", question: "Time management sarigga leka deadlines miss avuthunnanu.", expectedIncidents: [] },
  { id: "P3_PT_13", tier: "partial_thematic", lang: "en", question: "Why do I procrastinate on starting important creative projects?", expectedIncidents: [] },
  { id: "P3_PT_14", tier: "partial_thematic", lang: "te_translit", question: "Nenu eppudu past mistakes gurinche alochisthu present enjoy cheyalekapothunnanu.", expectedIncidents: [] },
  { id: "P3_PT_15", tier: "partial_thematic", lang: "en", question: "My neighbor plays loud music every night and ignores polite requests.", expectedIncidents: [] },
  { id: "P3_PT_16", tier: "partial_thematic", lang: "en", question: "I regret speaking harshly to a junior colleague during a tense meeting.", expectedIncidents: [] },
  { id: "P3_PT_17", tier: "partial_thematic", lang: "te_script", question: "అవకాశం చేజారిపోయిందని బాధగా ఉంది, మళ్ళీ ధైర్యం ఎలా కూడగట్టుకోవాలి?", expectedIncidents: [] },
  { id: "P3_PT_18", tier: "partial_thematic", lang: "mixed", question: "Perfectionism valla oka chinna task kuda finish cheyalekapothunnanu.", expectedIncidents: [] },
  { id: "P3_PT_19", tier: "partial_thematic", lang: "en", question: "How do I forgive myself after making an honest financial mistake?", expectedIncidents: [] },
  { id: "P3_PT_20", tier: "partial_thematic", lang: "te_translit", question: "Manasu chala chanchalam ga undi, focus nilabettukovadam ela?", expectedIncidents: [] },

  // 6. Negative Controls (20)
  { id: "P3_NEG_01", tier: "negative_control", lang: "en", question: "Why does my C# LINQ query on the RamaList collection return deferred execution results?", expectedIncidents: [] },
  { id: "P3_NEG_02", tier: "negative_control", lang: "en", question: "What is the difference between if let and guard let in Swift?", expectedIncidents: [] },
  { id: "P3_NEG_03", tier: "negative_control", lang: "en", question: "How much salt should I add to basmati rice?", expectedIncidents: [] },
  { id: "P3_NEG_04", tier: "negative_control", lang: "en", question: "Solve for x in the linear equation 5x - 12 = 38.", expectedIncidents: [] },
  { id: "P3_NEG_05", tier: "negative_control", lang: "en", question: "What is the average monthly rent for a 2BHK apartment in Kondapur?", expectedIncidents: [] },
  { id: "P3_NEG_06", tier: "negative_control", lang: "en", question: "Quote the exact Valmiki Ramayana verse where Lakshmana draws a protective line around Sita's hut.", expectedIncidents: [] },
  { id: "P3_NEG_07", tier: "negative_control", lang: "en", question: "Where in Valmiki Ramayana does Krishna advise Arjuna on Kurukshetra?", expectedIncidents: [] },
  { id: "P3_NEG_08", tier: "negative_control", lang: "en", question: "Where in Valmiki Ramayana does Hanuman defeat the demon Kalanemi before Sanjeevani?", expectedIncidents: [] },
  { id: "P3_NEG_09", tier: "negative_control", lang: "en", question: "What should I do?", expectedIncidents: [] },
  { id: "P3_NEG_10", tier: "negative_control", lang: "en", question: "A relative betrayed my family's confidence and spread false rumors.", expectedIncidents: [] },
  { id: "P3_NEG_11", tier: "negative_control", lang: "te_script", question: "హైదరాబాద్ నుండి శ్రీలంకకు విమాన టికెట్ ధర ఎంత?", expectedIncidents: [] },
  { id: "P3_NEG_12", tier: "negative_control", lang: "te_script", question: "వందే భారత్ ఎక్స్‌ప్రెస్ గరిష్ట వేగం ఎంత?", expectedIncidents: [] },
  { id: "P3_NEG_13", tier: "negative_control", lang: "te_script", question: "భూమి గురుత్వాకర్షణ శక్తిని ఎవరు కనుగొన్నారు?", expectedIncidents: [] },
  { id: "P3_NEG_14", tier: "negative_control", lang: "te_script", question: "నేను ఏం చేయాలి?", expectedIncidents: [] },
  { id: "P3_NEG_15", tier: "negative_control", lang: "te_translit", question: "Sita kitchen biryani lo uppu ekkuva ayithe em cheyali?", expectedIncidents: [] },
  { id: "P3_NEG_16", tier: "negative_control", lang: "te_translit", question: "Naa Rama laptop battery fast ga drain avuthondi, kotha battery edi konali?", expectedIncidents: [] },
  { id: "P3_NEG_17", tier: "negative_control", lang: "te_translit", question: "Em cheyali cheppandi?", expectedIncidents: [] },
  { id: "P3_NEG_18", tier: "negative_control", lang: "mixed", question: "React lo useRamaState hook infinite re-render avuthondi, ela fix cheyali?", expectedIncidents: [] },
  { id: "P3_NEG_19", tier: "negative_control", lang: "mixed", question: "Docker build lo sita-backend image fail avuthondi, ela fix cheyali?", expectedIncidents: [] },
  { id: "P3_NEG_20", tier: "negative_control", lang: "mixed", question: "Friends are ignoring my messages and stopped inviting me out.", expectedIncidents: [] },
];

async function main() {
  const rows = [];
  const tierCounts: Record<string, number> = {};
  let gapLeakageCount = 0;

  for (let i = 0; i < DEV_CASES.length; i++) {
    const c = DEV_CASES[i];
    const req = new NextRequest("http://localhost:3000/api/ask", {
      method: "POST",
      body: JSON.stringify({
        question: c.question,
        enableDeepSearch: true,
        disableEmbeddings: true,
      }),
      headers: {
        "x-forwarded-for": `10.235.${Math.floor(i / 50) + 1}.${(i % 50) + 1}`,
        "Content-Type": "application/json",
      },
    });
    const res = await askPost(req);
    const data = await res.json();
    const p3 = data.phase3Answer;
    const gate = p3?.exactMatchGate;
    const checks = gate?.checks;
    const diag = data.phase2Analysis?.deepSearchDiagnostics;

    const top3: string[] = Array.isArray(p3?.relevantIncidents)
      ? p3.relevantIncidents.slice(0, 3).map((x: { incidentId: string }) => x.incidentId)
      : [];
    if (top3.some((id) => GAP_IDS.has(id))) gapLeakageCount++;

    const poolIds: string[] = Array.from(
      new Set([
        ...top3,
        ...(Array.isArray(data.phase2Analysis?.selectedIncidents)
          ? data.phase2Analysis.selectedIncidents.map((x: { incidentId: string }) => x.incidentId)
          : []),
        ...(Array.isArray(diag?.candidateIncidentIds) ? diag.candidateIncidentIds : []),
      ])
    );

    const isGuidance = p3?.responseType === "GUIDANCE";
    const isNonEmpty = Boolean(
      (isGuidance && p3?.relevantIncidents?.length > 0) ||
        (p3?.responseType === "CLARIFICATION" && p3?.clarificationQuestion?.trim()) ||
        (p3?.responseType === "NO_MATCH" &&
          p3?.noMatchMessage?.trim() &&
          p3?.generalGuidanceFallback?.steps?.length > 0 &&
          p3?.generalGuidanceFallback?.isScripturalEvidence === false)
    );

    const card0 = p3?.relevantIncidents?.[0];
    const hasAllTenSections = isGuidance
      ? Boolean(
          card0?.incidentContext?.trim() &&
            card0?.completeRelevantStory?.trim() &&
            card0?.originalSanskritShloka?.trim() &&
            card0?.englishMeaning?.trim() &&
            card0?.teluguMeaning?.trim() &&
            card0?.explanation?.trim() &&
            card0?.interpretation?.trim() &&
            card0?.practicalLifeLesson?.trim() &&
            card0?.connectionToUserSituation?.trim() &&
            (card0?.relevanceLimitations?.length || 0) >= 1
        )
      : null;

    const tierKey = gate?.connectionTier || gate?.finalClassification || p3?.responseType || "UNKNOWN";
    tierCounts[tierKey] = (tierCounts[tierKey] || 0) + 1;

    const poolHit = c.tier === "answerable" && poolIds.some((id) => c.expectedIncidents.includes(id));
    const top3Hit = c.tier === "answerable" && isGuidance && top3.some((id) => c.expectedIncidents.includes(id));
    const top1Hit = c.tier === "answerable" && isGuidance && top3[0] !== undefined && c.expectedIncidents.includes(top3[0]);
    const falseAccept = c.tier === "negative_control" && isGuidance;
    const partialFalseExact = c.tier === "partial_thematic" && gate?.finalClassification === "EXACT_MATCH";
    const shlokaVerified = isGuidance
      ? (gate?.shlokaStatus === "VERIFIED_RELEVANT_SHLOKA" || checks?.shlokaSemanticallySupportsPrinciple === true) &&
        checks?.sanskritTextVerified === true &&
        checks?.englishTranslationVerified === true &&
        checks?.teluguMeaningVerified === true
      : null;

    rows.push({
      id: c.id,
      tier: c.tier,
      lang: c.lang,
      isMultiProblem: Boolean(c.isMultiProblem),
      responseType: p3?.responseType ?? null,
      classification: gate?.finalClassification ?? null,
      connectionTier: gate?.connectionTier ?? null,
      top3,
      poolHit,
      top3Hit,
      top1Hit,
      falseAccept,
      partialFalseExact,
      shlokaVerified,
      isNonEmpty,
      hasAllTenSections,
    });
  }

  const pct = (n: number, d: number) => `${n}/${d} (${d ? ((n / d) * 100).toFixed(2) : "0.00"}%)`;
  const ans = rows.filter((r) => r.tier === "answerable");
  const ansGuided = ans.filter((r) => r.responseType === "GUIDANCE");
  const pt = rows.filter((r) => r.tier === "partial_thematic");
  const neg = rows.filter((r) => r.tier === "negative_control");
  const multi = ans.filter((r) => r.isMultiProblem);
  const allGuided = rows.filter((r) => r.responseType === "GUIDANCE");

  const summary = {
    totalQueries: rows.length,
    answerableCount: ans.length,
    partialThematicCount: pt.length,
    negativeControlCount: neg.length,
    metrics: {
      candidatePoolRecall: pct(ans.filter((r) => r.poolHit).length, ans.length),
      recallAt3: pct(ans.filter((r) => r.top3Hit).length, ans.length),
      top1Accuracy: pct(ans.filter((r) => r.top1Hit).length, ans.length),
      precisionAt3OnGuided: pct(ans.filter((r) => r.top3Hit).length, ansGuided.length),
      incorrectNoMatch: pct(ans.length - ansGuided.length, ans.length),
      falseAcceptance: pct(neg.filter((r) => r.falseAccept).length, neg.length),
      partialFalseExactPromotion: pct(pt.filter((r) => r.partialFalseExact).length, pt.length),
      multiProblemRecallAt3: pct(multi.filter((r) => r.top3Hit).length, multi.length),
      shlokaAndTranslationVerification: pct(allGuided.filter((r) => r.shlokaVerified === true).length, allGuided.length),
      nonEmptyResponses: pct(rows.filter((r) => r.isNonEmpty).length, rows.length),
      emptyResponses: pct(rows.filter((r) => !r.isNonEmpty).length, rows.length),
      allTenAnswerSectionsPresent: pct(allGuided.filter((r) => r.hasAllTenSections === true).length, allGuided.length),
      gapLeakageCount,
    },
    matchTierDistribution: tierCounts,
  };

  console.log("PHASE5_6_DEV_SUMMARY:", JSON.stringify(summary, null, 2));
  const outPath = path.join(process.cwd(), "reports", "phase5_6_dev_eval.json");
  fs.writeFileSync(outPath, JSON.stringify({ evaluatedAt: new Date().toISOString(), summary, rows }, null, 2), "utf-8");
  console.log("WROTE:", outPath);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
