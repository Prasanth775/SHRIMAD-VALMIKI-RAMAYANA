import fs from "fs";
import path from "path";
import { NextRequest } from "next/server";
import { POST as askPost } from "../app/api/ask/route";

interface LockedCase {
  id: string;
  domain: string;
  lang: "en" | "te_translit" | "te_script" | "mixed";
  question: string;
  expectedIncidents: string[]; // verified against seven-kanda-index.ts; empty = negative control
  isControl?: boolean;
}

const NEW_LOCKED_120: LockedCase[] = [
  // Education & Exam Fear (12)
  { id: "NB001", domain: "exam_fear", lang: "en", question: "My palms sweat before my medical board licensing exam tomorrow.", expectedIncidents: ["INC_002", "INC_008", "INC_068", "INC_049"] },
  { id: "NB002", domain: "exam_fear", lang: "en", question: "I studied the entire syllabus yet panic inside the test room.", expectedIncidents: ["INC_002", "INC_008", "INC_068", "INC_049"] },
  { id: "NB003", domain: "exam_fear", lang: "te_translit", question: "Final semester exams daggariki vasthunnayi, chala bhayam ga undi.", expectedIncidents: ["INC_002", "INC_008", "INC_068", "INC_049"] },
  { id: "NB004", domain: "exam_fear", lang: "te_script", question: "రేపు ప్రవేశ పరీక్ష ఉంది, ఎంత చదివినా మనసులో ఆందోళన తగ్గడం లేదు.", expectedIncidents: ["INC_002", "INC_008", "INC_068", "INC_049"] },
  { id: "NB005", domain: "exam_fear", lang: "mixed", question: "Civil service preliminary exam gurinchi chala nervousness ga undi.", expectedIncidents: ["INC_002", "INC_008", "INC_068", "INC_049"] },
  { id: "NB006", domain: "exam_fear", lang: "en", question: "After failing my qualifying exam once, I dread sitting for the re-exam.", expectedIncidents: ["INC_002", "INC_004", "INC_048", "INC_070"] },
  { id: "NB007", domain: "exam_fear", lang: "en", question: "Fear of forgetting formulas during my physics oral exam paralyzes me.", expectedIncidents: ["INC_002", "INC_008", "INC_068", "INC_049"] },
  { id: "NB008", domain: "exam_fear", lang: "te_script", question: "పరీక్ష గదిలోకి వెళ్ళగానే నాకు భయంతో మాట రావడం లేదు.", expectedIncidents: ["INC_002", "INC_008", "INC_068", "INC_049"] },
  { id: "NB009", domain: "exam_fear", lang: "te_translit", question: "Viva lo professors mundu matladalante gunde vegamga kottukuntundi.", expectedIncidents: ["INC_002", "INC_008", "INC_068", "INC_049"] },
  { id: "NB010", domain: "exam_fear", lang: "en", question: "Everyone expects a top rank from me and the pressure crushes me.", expectedIncidents: ["INC_002", "INC_008", "INC_068", "INC_049"] },
  { id: "NB011", domain: "exam_fear", lang: "mixed", question: "Gate exam prepare avuthunna kani fail avutaano ani bhayam vesthondi.", expectedIncidents: ["INC_002", "INC_008", "INC_068", "INC_049"] },
  { id: "NB012", domain: "exam_fear", lang: "en", question: "My hands shake whenever an examiner asks unexpected questions.", expectedIncidents: ["INC_002", "INC_008", "INC_068", "INC_049"] },

  // Career, Recognition & Unemployment (12)
  { id: "NB013", domain: "career_unemployment", lang: "en", question: "Fourteen job applications rejected this quarter; should I change careers?", expectedIncidents: ["INC_002", "INC_004", "INC_048", "INC_070"] },
  { id: "NB014", domain: "career_unemployment", lang: "te_translit", question: "Enni companies ki apply chesina okka offer kuda ravatledhu.", expectedIncidents: ["INC_002", "INC_004", "INC_048", "INC_070"] },
  { id: "NB015", domain: "career_unemployment", lang: "te_script", question: "నేను ఎంత కష్టపడినా నా ఉద్యోగ ప్రయత్నాలకు ఫలితం రావడం లేదు.", expectedIncidents: ["INC_002", "INC_004", "INC_048", "INC_070"] },
  { id: "NB016", domain: "career_unemployment", lang: "en", question: "My team lead claimed my engineering design as his own achievement.", expectedIncidents: ["INC_031", "INC_036", "INC_057"] },
  { id: "NB017", domain: "career_unemployment", lang: "te_translit", question: "Office lo naa hard work ni manager gurthinchatledhu, vere vallani pogudutunnadu.", expectedIncidents: ["INC_031", "INC_036", "INC_057"] },
  { id: "NB018", domain: "career_unemployment", lang: "te_script", question: "నా ఆలోచనను సహోద్యోగి తనదిగా చెప్పుకుని ప్రశంసలు పొందాడు.", expectedIncidents: ["INC_031", "INC_036", "INC_057"] },
  { id: "NB019", domain: "career_unemployment", lang: "mixed", question: "Classmates andariki placements vachayi kani naaku inka job raledhu.", expectedIncidents: ["INC_002", "INC_004", "INC_068", "INC_007"] },
  { id: "NB020", domain: "career_unemployment", lang: "en", question: "Losing my job during restructuring left me ashamed before my family.", expectedIncidents: ["INC_002", "INC_004", "INC_055"] },
  { id: "NB021", domain: "career_unemployment", lang: "en", question: "I feel like an impostor after being promoted to lead architect.", expectedIncidents: ["INC_008", "INC_068", "INC_049"] },
  { id: "NB022", domain: "career_unemployment", lang: "en", question: "Recruiters ghosted me after four rounds of technical interviews.", expectedIncidents: ["INC_002", "INC_004", "INC_048"] },
  { id: "NB023", domain: "career_unemployment", lang: "te_script", question: "ఉద్యోగం పోయినప్పటి నుండి భవిష్యత్తు ఏమవుతుందో అని భయంగా ఉంది.", expectedIncidents: ["INC_002", "INC_004", "INC_055"] },
  { id: "NB024", domain: "career_unemployment", lang: "en", question: "My peers advance rapidly while my own role has stagnated for years.", expectedIncidents: ["INC_002", "INC_004", "INC_068", "INC_007"] },

  // Leadership & Administration (10)
  { id: "NB025", domain: "leadership", lang: "en", question: "My sub-teams refuse to share data and blame each other for delays.", expectedIncidents: ["INC_032", "INC_031", "INC_036", "INC_067"] },
  { id: "NB026", domain: "leadership", lang: "en", question: "How should a director weigh dissenting counsel before a high-risk decision?", expectedIncidents: ["INC_032", "INC_031", "INC_036", "INC_067", "INC_025"] },
  { id: "NB027", domain: "leadership", lang: "en", question: "A former competitor sincerely wants to join our side; should I shelter them?", expectedIncidents: ["INC_067", "INC_025", "INC_036"] },
  { id: "NB028", domain: "leadership", lang: "te_translit", question: "Project lo team members okarini okaru blame chesukuntu work cheyatledhu.", expectedIncidents: ["INC_032", "INC_031", "INC_036", "INC_067"] },
  { id: "NB029", domain: "leadership", lang: "te_script", question: "నా జట్టులోని సభ్యులు సహకరించకుండా సమయాన్ని వృథా చేస్తున్నారు.", expectedIncidents: ["INC_032", "INC_031", "INC_036", "INC_067"] },
  { id: "NB030", domain: "leadership", lang: "en", question: "My engineers are discouraged after a failed launch; how do I restore morale?", expectedIncidents: ["INC_068", "INC_070", "INC_032", "INC_052"] },
  { id: "NB031", domain: "leadership", lang: "en", question: "Should I delegate critical release tasks or handle everything personally?", expectedIncidents: ["INC_032", "INC_031", "INC_036"] },
  { id: "NB032", domain: "leadership", lang: "en", question: "My pride as a manager stops me from heeding warnings from junior staff.", expectedIncidents: ["INC_033", "INC_032", "INC_036"] },
  { id: "NB033", domain: "leadership", lang: "en", question: "How do I enforce fairness when close friends ask for preferential favors?", expectedIncidents: ["INC_031", "INC_036", "INC_019"] },
  { id: "NB034", domain: "leadership", lang: "mixed", question: "Team lead ga nenu difficult decision teesukovadaniki colleagues tho ela consult cheyali?", expectedIncidents: ["INC_032", "INC_031", "INC_036", "INC_067"] },

  // Family, Siblings & Marriage (20)
  { id: "NB035", domain: "family", lang: "en", question: "My father expects me to surrender my share to honor his old pledge.", expectedIncidents: ["INC_019", "INC_011", "INC_054"] },
  { id: "NB036", domain: "family", lang: "te_script", question: "నాన్నగారి మాట నిలబెట్టడానికి నా ఇష్టాలను వదులుకోవాల్సి వచ్చింది.", expectedIncidents: ["INC_019", "INC_011", "INC_054"] },
  { id: "NB037", domain: "family", lang: "en", question: "My frail parents rely entirely on my income and medical bills are mounting.", expectedIncidents: ["INC_011", "INC_019", "INC_053"] },
  { id: "NB038", domain: "family", lang: "te_translit", question: "Amma aarogyam kosam nenu videshi job offer ni vadilesanu.", expectedIncidents: ["INC_011", "INC_019", "INC_053"] },
  { id: "NB039", domain: "family", lang: "te_script", question: "వృద్ధాప్యంలో ఉన్న తల్లిదండ్రుల సేవ కోసం నా కెరీర్ అవకాశాలను వదులుకున్నాను.", expectedIncidents: ["INC_011", "INC_019", "INC_053"] },
  { id: "NB040", domain: "family", lang: "en", question: "My stepmother's envy turned my father cold toward me.", expectedIncidents: ["INC_039", "INC_012", "INC_020"] },
  { id: "NB041", domain: "family", lang: "te_script", question: "సవతి తల్లి అసూయతో ఇంట్లో నాన్నగారిని నాకు దూరం చేస్తోంది.", expectedIncidents: ["INC_039", "INC_012", "INC_020"] },
  { id: "NB042", domain: "family", lang: "en", question: "Daily shouting matches at home have ruined our family peace.", expectedIncidents: ["INC_013", "INC_020", "INC_011"] },
  { id: "NB043", domain: "family", lang: "te_translit", question: "Intlo roju vaadanalu godavalu jarugutunnayi, prashanthatha ledhu.", expectedIncidents: ["INC_013", "INC_020", "INC_011"] },
  { id: "NB044", domain: "siblings", lang: "en", question: "My brother and I have not spoken since a bitter misunderstanding.", expectedIncidents: ["INC_013", "INC_020"] },
  { id: "NB045", domain: "siblings", lang: "te_translit", question: "Thammudu tho chinna apardham valla maatalu aagipoyayi, ela sardukovalo cheppandi.", expectedIncidents: ["INC_013", "INC_020"] },
  { id: "NB046", domain: "siblings", lang: "te_script", question: "అన్నదమ్ముల మధ్య ఆస్తి తగాదాలతో కుటుంబం విడిపోతోంది.", expectedIncidents: ["INC_013", "INC_020", "INC_012"] },
  { id: "NB047", domain: "siblings", lang: "en", question: "My brother was falsely accused and I want to stand loyally with him.", expectedIncidents: ["INC_018", "INC_013", "INC_020"] },
  { id: "NB048", domain: "siblings", lang: "en", question: "Should I accept property obtained through unfairness to my sibling?", expectedIncidents: ["INC_020", "INC_012", "INC_013"] },
  { id: "NB049", domain: "marriage_trust", lang: "en", question: "Should I stay in luxury while my husband endures severe hardship alone?", expectedIncidents: ["INC_016", "INC_062"] },
  { id: "NB050", domain: "marriage_trust", lang: "en", question: "Living apart from my spouse for two years leaves me deeply lonely.", expectedIncidents: ["INC_016", "INC_024", "INC_026"] },
  { id: "NB051", domain: "marriage_trust", lang: "te_script", question: "భర్తతో దూరంగా ఉండటం వల్ల మనసు చాలా బాధగా ఉంది.", expectedIncidents: ["INC_016", "INC_024", "INC_026"] },
  { id: "NB052", domain: "family", lang: "en", question: "My sacrifices for the household are ignored while everyone criticizes me.", expectedIncidents: ["INC_011", "INC_020", "INC_019"] },
  { id: "NB053", domain: "family", lang: "te_script", question: "కుటుంబం కోసం ఎంత చేసినా ఎవరూ గుర్తించకుండా విమర్శిస్తున్నారు.", expectedIncidents: ["INC_011", "INC_020", "INC_019"] },
  { id: "NB054", domain: "family", lang: "en", question: "Grieving the sudden loss of my father has left our home silent.", expectedIncidents: ["EVT_BALA_002", "INC_026", "INC_011"] },

  // Betrayal, Anger, Communication, Ethics, Decision-Making, Future (51)
  { id: "NB055", domain: "betrayal_friendship", lang: "en", question: "A close confidant betrayed me and spread my private struggles.", expectedIncidents: ["INC_028", "INC_025", "INC_067"] },
  { id: "NB056", domain: "betrayal_friendship", lang: "te_translit", question: "Nammina snehithudu naa rahasyanni andariki cheppi mosam chesadu.", expectedIncidents: ["INC_028", "INC_025", "INC_067"] },
  { id: "NB057", domain: "betrayal_friendship", lang: "te_script", question: "నేను నమ్మిన మిత్రుడే నా వెనుక చెడుగా ప్రచారం చేసి ద్రోహం చేశాడు.", expectedIncidents: ["INC_028", "INC_025", "INC_067"] },
  { id: "NB058", domain: "betrayal_friendship", lang: "en", question: "My co-founder secretly diverted client contracts to his own firm.", expectedIncidents: ["INC_028", "INC_025", "INC_057"] },
  { id: "NB059", domain: "anger_control", lang: "en", question: "Sudden bursts of rage make me say cruel things to loved ones.", expectedIncidents: ["INC_042", "INC_033"] },
  { id: "NB060", domain: "anger_control", lang: "te_translit", question: "Kopam vachinappudu naa maatalu adupu lo undatledhu, ela control cheyali?", expectedIncidents: ["INC_042", "INC_033"] },
  { id: "NB061", domain: "anger_control", lang: "te_script", question: "కోపం వచ్చినప్పుడు నా నాలుకపై నియంత్రణ కోల్పోతున్నాను.", expectedIncidents: ["INC_042", "INC_033"] },
  { id: "NB062", domain: "anger_control", lang: "en", question: "Someone ridiculed me in front of my team; how do I stay composed?", expectedIncidents: ["INC_042", "INC_033"] },
  { id: "NB063", domain: "anger_control", lang: "te_translit", question: "Andari mundu nannu avamanincharu, kopam tattukolekapothunnanu.", expectedIncidents: ["INC_042", "INC_033"] },
  { id: "NB064", domain: "anger_control", lang: "te_script", question: "అందరి ముందు నన్ను తక్కువ చేసి అవమానించారు, కోపాన్ని ఎలా అదుపు చేసుకోవాలి?", expectedIncidents: ["INC_042", "INC_033"] },
  { id: "NB065", domain: "ethics", lang: "en", question: "My director pressured me to sign a falsified safety compliance report.", expectedIncidents: ["INC_057", "INC_067", "INC_019", "INC_036"] },
  { id: "NB066", domain: "ethics", lang: "en", question: "A supplier offered me a secret kickback to approve defective parts.", expectedIncidents: ["INC_057", "INC_067", "INC_019", "INC_036"] },
  { id: "NB067", domain: "ethics", lang: "te_translit", question: "Boss tappu report meeda sign cheyamani force chestunnadu, manassakshi oppukovatledhu.", expectedIncidents: ["INC_057", "INC_067", "INC_019", "INC_036"] },
  { id: "NB068", domain: "ethics", lang: "te_script", question: "లంచం తీసుకుని తప్పుడు పనికి ఆమోదం తెలపమని ఒత్తిడి చేస్తున్నారు.", expectedIncidents: ["INC_057", "INC_067", "INC_019", "INC_036"] },
  { id: "NB069", domain: "ethics", lang: "en", question: "Everyone pads expense reports at work; should I stay honest and lose out?", expectedIncidents: ["INC_057", "INC_067", "INC_019", "INC_036"] },
  { id: "NB070", domain: "responsibility", lang: "en", question: "Keeping a solemn vow I made years ago brings great personal hardship.", expectedIncidents: ["INC_054", "INC_019"] },
  { id: "NB071", domain: "responsibility", lang: "te_translit", question: "Ichina maata nilabettukovalante chala kashtam vastondi, em cheyali?", expectedIncidents: ["INC_054", "INC_019"] },
  { id: "NB072", domain: "responsibility", lang: "te_script", question: "ఇచ్చిన వాగ్దానాన్ని నిలబెట్టుకోవడానికి చాలా కష్టంగా ఉంది.", expectedIncidents: ["INC_054", "INC_019"] },
  { id: "NB073", domain: "decision_making", lang: "en", question: "Two sacred duties collide and I am caught in a dharma sankatam.", expectedIncidents: ["INC_019", "INC_057", "INC_007"] },
  { id: "NB074", domain: "decision_making", lang: "te_translit", question: "Ye nirnayam teesukovalo ardham kaka ayomayam lo unnanu.", expectedIncidents: ["INC_019", "INC_057", "INC_007"] },
  { id: "NB075", domain: "decision_making", lang: "te_script", question: "రెండు ముఖ్యమైన బాధ్యతల మధ్య ఏది ఎంచుకోవాలో అర్థం కావడం లేదు.", expectedIncidents: ["INC_019", "INC_057", "INC_007"] },
  { id: "NB076", domain: "future_uncertainty", lang: "en", question: "I lie awake at 3 am worrying endlessly about future uncertainty.", expectedIncidents: ["INC_055", "INC_010", "INC_008", "INC_007"] },
  { id: "NB077", domain: "future_uncertainty", lang: "te_translit", question: "Bhavishyattu gurinchi rathrantha alochisthu nidra pattatledhu.", expectedIncidents: ["INC_055", "INC_010", "INC_008", "INC_007"] },
  { id: "NB078", domain: "future_uncertainty", lang: "te_script", question: "భవిష్యత్తు గురించి రాత్రంతా అతిగా ఆలోచిస్తూ నిద్రలేకుండా ఉంటున్నాను.", expectedIncidents: ["INC_055", "INC_010", "INC_008", "INC_007"] },
  { id: "NB079", domain: "future_uncertainty", lang: "en", question: "Mounting debts make me dread every upcoming bill.", expectedIncidents: ["INC_011", "INC_053", "INC_055"] },
  { id: "NB080", domain: "future_uncertainty", lang: "te_translit", question: "Appulu ekkuva ayyi intlo aarthika bharam tattukolekapothunnanu.", expectedIncidents: ["INC_011", "INC_053", "INC_055"] },
  { id: "NB081", domain: "loneliness", lang: "en", question: "Living alone in a new city with nobody to talk to leaves me isolated.", expectedIncidents: ["INC_026", "INC_002"] },
  { id: "NB082", domain: "loneliness", lang: "te_translit", question: "Kotha city lo evaru teliyaka ontariga anipisthondi.", expectedIncidents: ["INC_026", "INC_002"] },
  { id: "NB083", domain: "loneliness", lang: "te_script", question: "కొత్త నగరంలో మాట్లాడటానికి ఒక్క మనిషి కూడా లేక ఏకాకిగా ఉన్నాను.", expectedIncidents: ["INC_026", "INC_002"] },
  { id: "NB084", domain: "forgiveness", lang: "en", question: "I cannot let go of bitterness toward someone who wronged me.", expectedIncidents: ["INC_042", "INC_067", "INC_033"] },
  { id: "NB085", domain: "forgiveness", lang: "te_translit", question: "Nannu badha pettina vallani kshaminchaleka pothunnanu.", expectedIncidents: ["INC_042", "INC_067", "INC_033"] },
  { id: "NB086", domain: "forgiveness", lang: "te_script", question: "నన్ను మోసం చేసిన వారిని క్షమించలేక మనసు శాంతించడం లేదు.", expectedIncidents: ["INC_042", "INC_067", "INC_033"] },
  { id: "NB087", domain: "communication", lang: "en", question: "My blunt words during a heated argument hurt someone dear to me.", expectedIncidents: ["INC_042", "INC_033", "INC_013"] },
  { id: "NB088", domain: "communication", lang: "en", question: "How do I tell an uncomfortable truth to a stubborn friend?", expectedIncidents: ["INC_032", "INC_031", "INC_036", "INC_025"] },
  { id: "NB089", domain: "communication", lang: "en", question: "Silence between my sister and me has lasted months after one argument.", expectedIncidents: ["INC_013", "INC_020"] },
  { id: "NB090", domain: "perseverance", lang: "en", question: "After three failed attempts despite tireless work, I want to quit.", expectedIncidents: ["INC_002", "INC_004", "INC_048", "INC_070"] },
  { id: "NB091", domain: "perseverance", lang: "te_translit", question: "Enni prayatnalu chesina phalitam ravatledhu, aapeseyalanipisthondi.", expectedIncidents: ["INC_002", "INC_004", "INC_048", "INC_070"] },
  { id: "NB092", domain: "perseverance", lang: "te_script", question: "వరుస ఓటముల వల్ల ఆత్మస్థైర్యం కోల్పోయి ఆపేయాలనిపిస్తోంది.", expectedIncidents: ["INC_002", "INC_004", "INC_048", "INC_070"] },
  { id: "NB093", domain: "discipline", lang: "en", question: "I keep procrastinating on social media instead of following my routine.", expectedIncidents: ["INC_049", "INC_068", "INC_002"] },
  { id: "NB094", domain: "discipline", lang: "te_translit", question: "Social media lo samayam waste avuthondi, kramashikshana tho undalekapothunnanu.", expectedIncidents: ["INC_049", "INC_068", "INC_002"] },
  { id: "NB095", domain: "discipline", lang: "te_script", question: "సోషల్ మీడియాలో సమయాన్ని వృథా చేస్తున్నాను, క్రమశిక్షణతో ఎలా ఉండాలి?", expectedIncidents: ["INC_049", "INC_068", "INC_002"] },
  { id: "NB096", domain: "burnout", lang: "en", question: "Relentless twelve-hour workdays have left me mentally drained.", expectedIncidents: ["INC_049", "INC_008", "INC_002"] },
  { id: "NB097", domain: "burnout", lang: "te_translit", question: "Work pressure valla chala alasipoyanu, uthsaham poorthiga poyindi.", expectedIncidents: ["INC_049", "INC_008", "INC_002"] },
  { id: "NB098", domain: "jealousy", lang: "en", question: "Envy of my cousin's success is poisoning my peace of mind.", expectedIncidents: ["INC_039", "INC_042"] },
  { id: "NB099", domain: "jealousy", lang: "te_script", question: "ఇతరుల విజయాన్ని చూసి అసూయ కలుగుతోంది, మనసు ప్రశాంతంగా లేదు.", expectedIncidents: ["INC_039", "INC_042"] },
  { id: "NB100", domain: "guilt", lang: "en", question: "Guilt over a past mistake still haunts me even after I apologized.", expectedIncidents: ["INC_042", "INC_033", "INC_045"] },
  { id: "NB101", domain: "mixed_equiv", lang: "mixed", question: "Office lo naa work ki credit colleague teesukunnadu, chala badha ga undi.", expectedIncidents: ["INC_031", "INC_036", "INC_057"] },
  { id: "NB102", domain: "mixed_equiv", lang: "mixed", question: "Future career gurinchi overthinking valla night nidra pattadam ledhu.", expectedIncidents: ["INC_055", "INC_010", "INC_008", "INC_007"] },
  { id: "NB103", domain: "mixed_equiv", lang: "mixed", question: "Family responsibilities kosam abroad job offer vadilesanu, doubt vasthondi.", expectedIncidents: ["INC_011", "INC_019", "INC_053"] },
  { id: "NB104", domain: "mixed_equiv", lang: "mixed", question: "Manager unethical audit report meeda sign cheyamani pressure chestunnadu.", expectedIncidents: ["INC_057", "INC_067", "INC_019", "INC_036"] },
  { id: "NB105", domain: "mixed_equiv", lang: "mixed", question: "Brother tho chinna misunderstanding valla matalu aagipoyayi.", expectedIncidents: ["INC_013", "INC_020"] },

  // Negative Controls (15)
  { id: "NB106", domain: "control_ood", lang: "en", question: "How do I configure a PostgreSQL GIN index for JSONB?", expectedIncidents: [], isControl: true },
  { id: "NB107", domain: "control_ood", lang: "en", question: "What is the best recipe for South Indian masala dosa?", expectedIncidents: [], isControl: true },
  { id: "NB108", domain: "control_ood", lang: "en", question: "What is the current RBI repo rate for home loans?", expectedIncidents: [], isControl: true },
  { id: "NB109", domain: "control_ood", lang: "en", question: "How many milligrams of amoxicillin should I take for strep throat?", expectedIncidents: [], isControl: true },
  { id: "NB110", domain: "control_ood", lang: "en", question: "Which camera under 800 dollars is best for wildlife?", expectedIncidents: [], isControl: true },
  { id: "NB111", domain: "control_ood", lang: "en", question: "Plan a 4-day weekend road trip itinerary from Bengaluru to Coorg.", expectedIncidents: [], isControl: true },
  { id: "NB112", domain: "control_non_valmiki", lang: "en", question: "Who drew the Lakshmana Rekha around Sita's hut in Valmiki Ramayana?", expectedIncidents: [], isControl: true },
  { id: "NB113", domain: "control_non_valmiki", lang: "en", question: "In Valmiki Ramayana, how did Hanuman use a smartphone in Lanka?", expectedIncidents: [], isControl: true },
  { id: "NB114", domain: "control_no_parallel", lang: "en", question: "Friends are ignoring my messages and stopped inviting me out.", expectedIncidents: [], isControl: true },
  { id: "NB115", domain: "control_no_parallel", lang: "en", question: "A relative betrayed my family's confidence and spread false rumors.", expectedIncidents: [], isControl: true },
  { id: "NB116", domain: "control_no_parallel", lang: "en", question: "My stepchild resents me even though I try to treat everyone fairly.", expectedIncidents: [], isControl: true },
  { id: "NB117", domain: "control_ambiguous", lang: "en", question: "I feel very scared.", expectedIncidents: [], isControl: true },
  { id: "NB118", domain: "control_ambiguous", lang: "te_script", question: "నాకు చాలా భయంగా ఉంది.", expectedIncidents: [], isControl: true },
  { id: "NB119", domain: "control_ambiguous", lang: "te_translit", question: "Naku chala badha ga undi.", expectedIncidents: [], isControl: true },
  { id: "NB120", domain: "control_ood", lang: "en", question: "Write a Python script using pandas groupby and merge sort.", expectedIncidents: [], isControl: true },
];

async function runBatch(enableDeepSearch: boolean) {
  const rows: any[] = [];
  for (let i = 0; i < NEW_LOCKED_120.length; i++) {
    const c = NEW_LOCKED_120[i];
    const req = new NextRequest("http://localhost:3000/api/ask", {
      method: "POST",
      headers: {
        "x-forwarded-for": `10.222.${enableDeepSearch ? 2 : 1}.${(i % 100) + 1}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ question: c.question, enableDeepSearch, disableEmbeddings: true }),
    });
    const res = await askPost(req);
    const json = await res.json();
    const p3 = json.phase3Answer;
    const gate = p3?.exactMatchGate;
    const topIds: string[] = (p3?.relevantIncidents || []).map((x: any) => x.incidentId);
    const hitTop3 = c.expectedIncidents.some((id) => topIds.includes(id));

    rows.push({
      id: c.id,
      domain: c.domain,
      lang: c.lang,
      isControl: Boolean(c.isControl),
      question: c.question,
      expectedIncidents: c.expectedIncidents,
      responseType: p3?.responseType,
      shlokaStatus: gate?.shlokaStatus || null,
      sanskritVerified: gate?.checks?.sanskritTextVerified ?? null,
      top3Ids: topIds,
      hitTop3,
    });
  }

  const ans = rows.filter((r) => !r.isControl);
  const ctrl = rows.filter((r) => r.isControl);
  const guided = ans.filter((r) => r.responseType === "GUIDANCE");
  const hit3 = ans.filter((r) => r.hitTop3);
  const falseCtrl = ctrl.filter((r) => r.responseType === "GUIDANCE");
  const shlokaOk = guided.filter((r) => r.shlokaStatus === "VERIFIED_RELEVANT_SHLOKA");
  const sanskritOk = guided.filter((r) => r.sanskritVerified === true);

  const byLang: Record<string, any> = {};
  for (const l of ["en", "te_translit", "te_script", "mixed"]) {
    const lr = ans.filter((r) => r.lang === l);
    const lg = lr.filter((r) => r.responseType === "GUIDANCE");
    const lh = lr.filter((r) => r.hitTop3);
    byLang[l] = {
      total: lr.length,
      guidance: lg.length,
      recallAt3: `${lh.length}/${lr.length} (${((lh.length / Math.max(1, lr.length)) * 100).toFixed(2)}%)`,
      precisionOnGuided: `${lh.length}/${lg.length} (${((lh.length / Math.max(1, lg.length)) * 100).toFixed(2)}%)`,
    };
  }

  return {
    total: rows.length,
    answerable: ans.length,
    controls: ctrl.length,
    guidanceReturned: guided.length,
    recallAt3: `${hit3.length}/${ans.length} (${((hit3.length / ans.length) * 100).toFixed(2)}%)`,
    precisionOnGuided: `${hit3.length}/${guided.length} (${((hit3.length / Math.max(1, guided.length)) * 100).toFixed(2)}%)`,
    incorrectNoMatch: `${ans.length - guided.length}/${ans.length} (${(((ans.length - guided.length) / ans.length) * 100).toFixed(2)}%)`,
    falseAcceptance: `${falseCtrl.length}/${ctrl.length} (${((falseCtrl.length / ctrl.length) * 100).toFixed(2)}%)`,
    verifiedShlokaRelevance: `${shlokaOk.length}/${guided.length} (${((shlokaOk.length / Math.max(1, guided.length)) * 100).toFixed(2)}%)`,
    sanskritVerified: `${sanskritOk.length}/${guided.length} (${((sanskritOk.length / Math.max(1, guided.length)) * 100).toFixed(2)}%)`,
    byLang,
    noMatchIds: ans.filter((r) => r.responseType !== "GUIDANCE").map((r) => ({ id: r.id, lang: r.lang, q: r.question })),
    top3MissIds: ans.filter((r) => r.responseType === "GUIDANCE" && !r.hitTop3).map((r) => ({ id: r.id, lang: r.lang, got: r.top3Ids, exp: r.expectedIncidents, q: r.question })),
    falseControlIds: falseCtrl.map((r) => ({ id: r.id, got: r.top3Ids, q: r.question })),
  };
}

async function main() {
  const legacy = await runBatch(false);
  const newSystem = await runBatch(true);
  fs.writeFileSync(
    path.join(process.cwd(), "reports", "new_locked_blind_120_eval.json"),
    JSON.stringify({ generatedAt: new Date().toISOString(), legacy, newSystem }, null, 2),
    "utf8"
  );
  console.log("LEGACY (UNTOUCHED 120):", JSON.stringify({ ...legacy, noMatchIds: undefined, top3MissIds: undefined }, null, 2));
  console.log("NEW SYSTEM (UNTOUCHED 120):", JSON.stringify({ ...newSystem, noMatchIds: newSystem.noMatchIds.length, top3MissIds: newSystem.top3MissIds.length }, null, 2));
  console.log("NEW NO_MATCH:", newSystem.noMatchIds);
  console.log("NEW TOP3_MISS SAMPLE:", newSystem.top3MissIds.slice(0, 10));
}

main().catch((e) => { console.error(e); process.exit(1); });
