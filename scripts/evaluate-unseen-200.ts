import fs from "fs";
import path from "path";
import { NextRequest } from "next/server";
import { POST as askPost } from "../app/api/ask/route";

interface Unseen200Case {
  id: string;
  category: string;
  lang: "en" | "te_translit" | "te_script" | "mixed";
  question: string;
  expectedIncidents: string[]; // manually verified against 7-Kanda KB; empty = negative control
  isControl?: boolean;
}

const UNSEEN_205: Unseen200Case[] = [
  // 1. Education & Exam Fear (15)
  { id: "Q001", category: "exam_fear", lang: "en", question: "My hands tremble before medical entrance exams despite months of study.", expectedIncidents: ["INC_008", "INC_068", "INC_049"] },
  { id: "Q002", category: "exam_fear", lang: "en", question: "I froze during my oral viva examination and fear the retake tomorrow.", expectedIncidents: ["INC_008", "INC_068", "INC_049"] },
  { id: "Q003", category: "exam_fear", lang: "en", question: "Failed my bar licensing test twice; how do I gather courage for a third try?", expectedIncidents: ["INC_002", "INC_004", "INC_048", "INC_070"] },
  { id: "Q004", category: "exam_fear", lang: "en", question: "Everyone expects me to top the class and the exam pressure suffocates me.", expectedIncidents: ["INC_008", "INC_068", "INC_049"] },
  { id: "Q005", category: "exam_fear", lang: "en", question: "I blank out on math finals whenever the clock starts ticking.", expectedIncidents: ["INC_008", "INC_068", "INC_049"] },
  { id: "Q006", category: "exam_fear", lang: "te_translit", question: "Naku exams ante bayam, entha chadivina mind blank avuthondi.", expectedIncidents: ["INC_008", "INC_068", "INC_049"] },
  { id: "Q007", category: "exam_fear", lang: "te_script", question: "నాకు పరీక్షలంటే భయం, చదివినవన్నీ మర్చిపోతానని ఆందోళనగా ఉంది.", expectedIncidents: ["INC_008", "INC_068", "INC_049"] },
  { id: "Q008", category: "exam_fear", lang: "te_translit", question: "Board exams lo fail avutaano ani roju bhayam ga undi.", expectedIncidents: ["INC_008", "INC_068", "INC_049"] },
  { id: "Q009", category: "exam_fear", lang: "en", question: "I already failed last semester's qualifying test and feel ashamed to study again.", expectedIncidents: ["INC_002", "INC_004", "INC_048", "INC_070"] },
  { id: "Q010", category: "exam_fear", lang: "en", question: "Competitive test anxiety keeps me from sleeping the night before.", expectedIncidents: ["INC_008", "INC_068", "INC_055"] },
  { id: "Q011", category: "exam_fear", lang: "te_script", question: "పరీక్షలో తక్కువ మార్కులు వస్తాయేమో అని మనసు కుదురుగా లేదు.", expectedIncidents: ["INC_008", "INC_068", "INC_049"] },
  { id: "Q012", category: "exam_fear", lang: "mixed", question: "Repu engineering certification exam undi, chala tension ga feel avuthunna.", expectedIncidents: ["INC_008", "INC_068", "INC_049"] },
  { id: "Q013", category: "exam_fear", lang: "en", question: "My syllabus is huge and I feel overwhelmed before finals.", expectedIncidents: ["INC_008", "INC_068", "INC_049"] },
  { id: "Q014", category: "exam_fear", lang: "te_translit", question: "Competitive exam twice fail ayyanu, malli try cheyadaniki dhairyam saripovatledhu.", expectedIncidents: ["INC_002", "INC_004", "INC_048", "INC_070"] },
  { id: "Q015", category: "exam_fear", lang: "en", question: "I dread presenting my thesis defense in front of strict examiners.", expectedIncidents: ["INC_008", "INC_068", "INC_049"] },

  // 2. Career & Unemployment (15)
  { id: "Q016", category: "career_unemployment", lang: "en", question: "Ten interviews and zero job offers; I feel completely defeated.", expectedIncidents: ["INC_002", "INC_004", "INC_048", "INC_070"] },
  { id: "Q017", category: "career_unemployment", lang: "en", question: "All my batchmates landed jobs while I am still unemployed.", expectedIncidents: ["INC_002", "INC_004", "INC_068", "INC_007"] },
  { id: "Q018", category: "career_unemployment", lang: "en", question: "I was laid off after five years of loyal service and feel worthless.", expectedIncidents: ["INC_002", "INC_004", "INC_055"] },
  { id: "Q019", category: "career_unemployment", lang: "en", question: "Recruiters keep rejecting my resume without a single callback.", expectedIncidents: ["INC_002", "INC_004", "INC_048"] },
  { id: "Q020", category: "career_unemployment", lang: "en", question: "I feel stuck in a junior role while peers are leading teams.", expectedIncidents: ["INC_002", "INC_004", "INC_068", "INC_007"] },
  { id: "Q021", category: "career_unemployment", lang: "te_translit", question: "Enni prayatnalu chesina udyogam dorakatledhu, chala badha ga undi.", expectedIncidents: ["INC_002", "INC_004", "INC_048", "INC_070"] },
  { id: "Q022", category: "career_unemployment", lang: "te_script", question: "తోటి వారందరికీ మంచి ఉద్యోగాలు వచ్చాయి, నాకు ఇంకా ఒక్క ఆఫర్ కూడా రాలేదు.", expectedIncidents: ["INC_002", "INC_004", "INC_068"] },
  { id: "Q023", category: "career_unemployment", lang: "en", question: "I feel like an impostor in my new workplace and doubt my skills.", expectedIncidents: ["INC_008", "INC_068", "INC_049"] },
  { id: "Q024", category: "career_unemployment", lang: "en", question: "My manager never recognizes my hard work and praises only favorites.", expectedIncidents: ["INC_015", "INC_014"] },
  { id: "Q025", category: "career_unemployment", lang: "te_translit", question: "Nannu evaru appreciate cheyatledu, naa kashtam waste avuthondi.", expectedIncidents: ["INC_015", "INC_014", "INC_002"] },
  { id: "Q026", category: "career_unemployment", lang: "en", question: "A coworker presented my idea under his own name and took credit.", expectedIncidents: ["INC_015", "INC_014"] },
  { id: "Q027", category: "career_unemployment", lang: "en", question: "Should I resign from a toxic boss who humiliates me daily?", expectedIncidents: ["INC_042", "INC_033", "INC_014"] },
  { id: "Q028", category: "career_unemployment", lang: "te_script", question: "ఆఫీసులో నా శ్రమను గుర్తించడం లేదు, పైగా నా ఆలోచనను వేరొకరు తమదిగా చెప్పుకున్నారు.", expectedIncidents: ["INC_015", "INC_014"] },
  { id: "Q029", category: "career_unemployment", lang: "en", question: "After failing three business ventures, I am afraid to restart.", expectedIncidents: ["INC_002", "INC_004", "INC_048", "INC_070"] },
  { id: "Q030", category: "career_unemployment", lang: "mixed", question: "Job insecurity valla daily office lo chala stress ga undi.", expectedIncidents: ["INC_055", "INC_008", "INC_002"] },

  // 3. Leadership & Administration (12)
  { id: "Q031", category: "leadership", lang: "en", question: "My team members refuse to cooperate and keep blaming one another.", expectedIncidents: ["INC_052", "INC_025"] },
  { id: "Q032", category: "leadership", lang: "en", question: "As a team lead, how should I consult colleagues before a major decision?", expectedIncidents: ["INC_025", "INC_052"] },
  { id: "Q033", category: "leadership", lang: "en", question: "My subordinates are demoralized after a product failure; how do I inspire them?", expectedIncidents: ["INC_068", "INC_070", "INC_052"] },
  { id: "Q034", category: "leadership", lang: "en", question: "A junior advisor gave me blunt honest feedback while others flattered me.", expectedIncidents: ["INC_025", "INC_014"] },
  { id: "Q035", category: "leadership", lang: "en", question: "How should a leader handle a rival who sincerely defects and asks for shelter?", expectedIncidents: ["INC_067", "INC_025"] },
  { id: "Q036", category: "leadership", lang: "te_translit", question: "Team lo andaru okarini okaru blame chesukuntunnaru, kalipi ela nadapalo teliyatledhu.", expectedIncidents: ["INC_052", "INC_025"] },
  { id: "Q037", category: "leadership", lang: "te_script", question: "జట్టులో గొడవలు జరుగుతున్నాయి, అందరినీ కలిపి ముందుకు ఎలా నడపాలి?", expectedIncidents: ["INC_052", "INC_025"] },
  { id: "Q038", category: "leadership", lang: "en", question: "How do I balance firmness and compassion when managing a large project?", expectedIncidents: ["INC_052", "INC_025", "INC_032"] },
  { id: "Q039", category: "leadership", lang: "en", question: "My team ignores deadlines and lacks urgency during an emergency.", expectedIncidents: ["INC_052", "INC_025"] },
  { id: "Q040", category: "leadership", lang: "en", question: "Should I delegate critical responsibilities or do everything myself?", expectedIncidents: ["INC_052", "INC_032", "INC_025"] },
  { id: "Q041", category: "leadership", lang: "en", question: "How do I rebuild team unity after an unfair promotion split our group?", expectedIncidents: ["INC_052", "INC_025", "INC_013"] },
  { id: "Q042", category: "leadership", lang: "en", question: "My pride as a leader makes me ignore warnings from experienced peers.", expectedIncidents: ["INC_033", "INC_025", "INC_014"] },

  // 4. Family Conflicts & Responsibilities (18)
  { id: "Q043", category: "family", lang: "en", question: "My father asked me to give up my inheritance to honor his promise.", expectedIncidents: ["INC_019", "INC_011", "INC_054"] },
  { id: "Q044", category: "family", lang: "en", question: "My aging parents depend on my single paycheck and responsibilities overwhelm me.", expectedIncidents: ["INC_011", "INC_019", "INC_053"] },
  { id: "Q045", category: "family", lang: "en", question: "I turned down an overseas job offer to look after my sick mother.", expectedIncidents: ["INC_011", "INC_019", "INC_053"] },
  { id: "Q046", category: "family", lang: "en", question: "My stepmother poisoned my father's mind against me out of jealousy.", expectedIncidents: ["INC_039", "INC_012", "INC_020"] },
  { id: "Q047", category: "family", lang: "te_script", question: "సవతి తల్లి అసూయతో నా తండ్రి మనసును నాకు వ్యతిరేకంగా మార్చింది.", expectedIncidents: ["INC_039", "INC_012", "INC_020"] },
  { id: "Q048", category: "family", lang: "te_translit", question: "Na family lo problems unnayi, roju godavalu jarugutunnayi.", expectedIncidents: ["INC_013", "INC_020", "INC_011"] },
  { id: "Q049", category: "family", lang: "te_script", question: "కుటుంబంలో అర్థం చేసుకోకుండా అందరూ విమర్శిస్తున్నారు.", expectedIncidents: ["INC_019", "INC_011", "INC_020"] },
  { id: "Q050", category: "family", lang: "te_translit", question: "Intlo baadhyatalu ekkuva ayyi chala tension ga undi.", expectedIncidents: ["INC_011", "INC_019", "INC_053"] },
  { id: "Q051", category: "family", lang: "te_script", question: "మా నాన్నగారి మాట నిలబెట్టడానికి నేను నా సుఖాన్ని వదులుకోవాల్సి వచ్చింది.", expectedIncidents: ["INC_019", "INC_011", "INC_054"] },
  { id: "Q052", category: "family", lang: "en", question: "My parents do not understand my values and criticize my choices.", expectedIncidents: ["INC_019", "INC_011", "INC_012"] },
  { id: "Q053", category: "family", lang: "en", question: "A family emergency collided with an urgent work audit I promised to finish.", expectedIncidents: ["INC_019", "INC_011", "INC_054"] },
  { id: "Q054", category: "family", lang: "en", question: "My sacrifices at home go completely unnoticed by my relatives.", expectedIncidents: ["INC_011", "INC_020", "INC_019"] },
  { id: "Q055", category: "family", lang: "te_script", question: "అనారోగ్యంతో ఉన్న అమ్మ కోసం విదేశీ ఉద్యోగాన్ని వదులుకున్నాను.", expectedIncidents: ["INC_011", "INC_019", "INC_053"] },
  { id: "Q056", category: "family", lang: "te_translit", question: "Amma nanna aarogyam baagoledu, nenu okkadine chusukovali.", expectedIncidents: ["INC_011", "INC_019", "INC_053"] },
  { id: "Q057", category: "family", lang: "en", question: "Living far from home makes me miss my family deeply.", expectedIncidents: ["INC_011", "INC_016", "INC_020"] },
  { id: "Q058", category: "family", lang: "te_script", question: "కుటుంబానికి దూరంగా ఉండటం వల్ల మనసు చాలా భారంగా ఉంది.", expectedIncidents: ["INC_011", "INC_016", "INC_020"] },
  { id: "Q059", category: "family", lang: "en", question: "Grieving the loss of my father has left our home painfully quiet.", expectedIncidents: ["EVT_BALA_002", "INC_026", "INC_011"] },
  { id: "Q060", category: "family", lang: "en", question: "Rising household debts and medical bills are crushing our family.", expectedIncidents: ["INC_011", "INC_053", "INC_055"] },

  // 5. Sibling Relationships & Marriage/Trust (15)
  { id: "Q061", category: "siblings", lang: "en", question: "How do I resolve a painful misunderstanding with my brother?", expectedIncidents: ["INC_013", "INC_020"] },
  { id: "Q062", category: "siblings", lang: "te_translit", question: "Thammudi tho chinna apardham valla matalu aagipoyayi, ela kalavali?", expectedIncidents: ["INC_013", "INC_020"] },
  { id: "Q063", category: "siblings", lang: "en", question: "My sister and I stopped speaking after a heated argument at home.", expectedIncidents: ["INC_013", "INC_020"] },
  { id: "Q064", category: "siblings", lang: "en", question: "My brother was unjustly blamed and I want to stand loyally beside him.", expectedIncidents: ["INC_018", "INC_013", "INC_020"] },
  { id: "Q065", category: "siblings", lang: "en", question: "Should I accept wealth gained through an injustice done to my own brother?", expectedIncidents: ["INC_020", "INC_012", "INC_013"] },
  { id: "Q066", category: "siblings", lang: "te_script", question: "అన్నదమ్ముల మధ్య ఆస్తి గొడవల వల్ల కుటుంబం విడిపోతోంది.", expectedIncidents: ["INC_013", "INC_020", "INC_012"] },
  { id: "Q067", category: "siblings", lang: "en", question: "My elder brother sacrificed his comfort for me; how do I honor his trust?", expectedIncidents: ["INC_020", "INC_018", "INC_013"] },
  { id: "Q068", category: "siblings", lang: "en", question: "My brother and I were separated by a feud; how do we reunite with dignity?", expectedIncidents: ["INC_013", "INC_020"] },
  { id: "Q069", category: "marriage_trust", lang: "en", question: "Should I stay in comfort while my husband goes through severe hardship alone?", expectedIncidents: ["INC_016", "INC_062"] },
  { id: "Q070", category: "marriage_trust", lang: "en", question: "My spouse and I are separated by distance and I feel heartbroken.", expectedIncidents: ["INC_016", "INC_024", "INC_026"] },
  { id: "Q071", category: "marriage_trust", lang: "en", question: "How do I stay devoted to my spouse during a prolonged forced separation?", expectedIncidents: ["INC_016", "INC_024", "INC_026"] },
  { id: "Q072", category: "marriage_trust", lang: "te_script", question: "భార్యాభర్తల మధ్య చిన్న అపార్థం వల్ల దూరం పెరుగుతోంది.", expectedIncidents: ["INC_016", "INC_013"] },
  { id: "Q073", category: "marriage_trust", lang: "en", question: "I spoke harshly to my wife in anger and deeply regret hurting her.", expectedIncidents: ["INC_042", "INC_033", "INC_013"] },
  { id: "Q074", category: "marriage_trust", lang: "en", question: "My partner and I misread each other's intentions during a crisis.", expectedIncidents: ["INC_013", "INC_016"] },
  { id: "Q075", category: "marriage_trust", lang: "en", question: "After years of painful separation from my family, how do I rebuild trust upon reunion?", expectedIncidents: ["INC_020", "INC_013"] },

  // 6. Betrayal, Deception & Friendship (15)
  { id: "Q076", category: "betrayal_friendship", lang: "en", question: "My best friend betrayed my trust and leaked my private struggles.", expectedIncidents: ["INC_028", "INC_010", "INC_057"] },
  { id: "Q077", category: "betrayal_friendship", lang: "en", question: "My co-founder secretly diverted client contracts behind my back.", expectedIncidents: ["INC_028", "INC_010", "INC_014"] },
  { id: "Q078", category: "betrayal_friendship", lang: "te_translit", question: "Nammina snehithudu naa secret andariki cheppi mosam chesadu.", expectedIncidents: ["INC_028", "INC_010"] },
  { id: "Q079", category: "betrayal_friendship", lang: "te_script", question: "నమ్మిన మిత్రుడు నా రహస్యాన్ని అందరికీ చెప్పి ద్రోహం చేశాడు.", expectedIncidents: ["INC_028", "INC_010"] },
  { id: "Q080", category: "betrayal_friendship", lang: "en", question: "A trusted friend spread malicious gossip about me behind my back.", expectedIncidents: ["INC_028", "INC_010", "INC_057"] },
  { id: "Q081", category: "betrayal_friendship", lang: "en", question: "After being cheated by a close friend, it is hard to trust anyone again.", expectedIncidents: ["INC_028", "INC_010", "INC_057"] },
  { id: "Q082", category: "betrayal_friendship", lang: "en", question: "My friends drifted away and I feel completely isolated in a new city.", expectedIncidents: ["INC_026", "INC_002"] },
  { id: "Q083", category: "betrayal_friendship", lang: "te_script", question: "కొత్త నగరంలో మాట్లాడటానికి ఒక్క మనిషి కూడా లేక ఒంటరితనంతో బాధపడుతున్నాను.", expectedIncidents: ["INC_026", "INC_002"] },
  { id: "Q084", category: "betrayal_friendship", lang: "te_translit", question: "Kotha city lo friends evaru leka chala ontariga anipisthondi.", expectedIncidents: ["INC_026", "INC_002"] },
  { id: "Q085", category: "betrayal_friendship", lang: "en", question: "Someone I helped years ago abandoned me when I needed support.", expectedIncidents: ["INC_010", "INC_028", "INC_045"] },
  { id: "Q086", category: "betrayal_friendship", lang: "en", question: "I cannot forgive a friend who wronged me deeply.", expectedIncidents: ["INC_045", "INC_067", "INC_042"] },
  { id: "Q087", category: "betrayal_friendship", lang: "te_translit", question: "Naa friend nannu avamaninchadu, kshaminchalekapothunnanu.", expectedIncidents: ["INC_045", "INC_042", "INC_033"] },
  { id: "Q088", category: "betrayal_friendship", lang: "en", question: "Envy of my friend's promotion is making me bitter.", expectedIncidents: ["INC_039", "INC_042"] },
  { id: "Q089", category: "betrayal_friendship", lang: "en", question: "Two close friends are quarreling and both demand I pick a side.", expectedIncidents: ["INC_013", "INC_057", "INC_025"] },
  { id: "Q090", category: "betrayal_friendship", lang: "en", question: "A colleague pretended to be my ally only to undermine me.", expectedIncidents: ["INC_028", "INC_010", "INC_014"] },

  // 7. Communication & Anger/Self-Control (20)
  { id: "Q091", category: "anger_control", lang: "en", question: "Outbursts of sudden anger are hurting the people I love most.", expectedIncidents: ["INC_042", "INC_033"] },
  { id: "Q092", category: "anger_control", lang: "en", question: "I was insulted publicly at the office; how should I keep my composure?", expectedIncidents: ["INC_042", "INC_033"] },
  { id: "Q093", category: "anger_control", lang: "te_translit", question: "Kopam vachinappudu naa maatalu adupu lo undatledhu.", expectedIncidents: ["INC_042", "INC_033"] },
  { id: "Q094", category: "anger_control", lang: "te_script", question: "కోపం వచ్చినప్పుడు నా మాటలపై నియంత్రణ కోల్పోతున్నాను.", expectedIncidents: ["INC_042", "INC_033"] },
  { id: "Q095", category: "anger_control", lang: "en", question: "My blunt words during a heated meeting offended everyone.", expectedIncidents: ["INC_042", "INC_033", "INC_013"] },
  { id: "Q096", category: "anger_control", lang: "en", question: "How do I respond calmly when falsely accused in front of my peers?", expectedIncidents: ["INC_042", "INC_033", "INC_013"] },
  { id: "Q097", category: "anger_control", lang: "te_translit", question: "Andari mundu colleague nannu insult chesadu, kopam control chesukolekapothunnanu.", expectedIncidents: ["INC_042", "INC_033"] },
  { id: "Q098", category: "anger_control", lang: "te_script", question: "అందరి ముందు తక్కువ చేసి మాట్లాడినప్పుడు కోపాన్ని ఎలా నియంత్రించుకోవాలి?", expectedIncidents: ["INC_042", "INC_033"] },
  { id: "Q099", category: "communication", lang: "en", question: "Harsh words spoken in haste created a wall between my brother and me.", expectedIncidents: ["INC_013", "INC_042", "INC_033"] },
  { id: "Q100", category: "communication", lang: "en", question: "How do I speak uncomfortable truth to a stubborn friend without breaking trust?", expectedIncidents: ["INC_025", "INC_014", "INC_013"] },
  { id: "Q101", category: "communication", lang: "en", question: "My arrogance makes me dismiss helpful advice from others.", expectedIncidents: ["INC_033", "INC_025", "INC_014"] },
  { id: "Q102", category: "communication", lang: "te_translit", question: "Ahankaram valla manchi maata cheppevallani pattinchukovatledhu.", expectedIncidents: ["INC_033", "INC_025", "INC_014"] },
  { id: "Q103", category: "communication", lang: "en", question: "I regret breaking a promise I gave to a friend under stress.", expectedIncidents: ["INC_054", "INC_019", "INC_045"] },
  { id: "Q104", category: "communication", lang: "en", question: "I am terrified of speaking on stage in front of an auditorium.", expectedIncidents: ["INC_008", "INC_068", "INC_049"] },
  { id: "Q105", category: "communication", lang: "te_translit", question: "Meeting lo andari mundu matladalante bhayam vesthondi.", expectedIncidents: ["INC_008", "INC_068", "INC_049"] },
  { id: "Q106", category: "communication", lang: "te_script", question: "మీటింగ్‌లో అందరి ముందు మాట్లాడాలంటే గొంతు ఎండిపోతోంది.", expectedIncidents: ["INC_008", "INC_068", "INC_049"] },
  { id: "Q107", category: "anger_control", lang: "en", question: "Guilt over hurting someone with my temper haunts me daily.", expectedIncidents: ["INC_045", "INC_042"] },
  { id: "Q108", category: "anger_control", lang: "en", question: "Holding onto resentment for years is draining my peace.", expectedIncidents: ["INC_045", "INC_067", "INC_042"] },
  { id: "Q109", category: "communication", lang: "en", question: "A small misunderstanding over messages turned into months of silence.", expectedIncidents: ["INC_013", "INC_020"] },
  { id: "Q110", category: "communication", lang: "te_translit", question: "Okkasari godava ayyaka matalu aagipoyayi, malli ela matladali?", expectedIncidents: ["INC_013", "INC_020"] },

  // 8. Decision-Making, Responsibility & Ethics (30)
  { id: "Q111", category: "decision_making", lang: "en", question: "Two vital duties collide and I am in a dharma sankatam over what to choose.", expectedIncidents: ["INC_019", "INC_057", "INC_012"] },
  { id: "Q112", category: "decision_making", lang: "en", question: "I am confused between two life paths and cannot find clarity.", expectedIncidents: ["INC_007", "INC_057", "INC_061"] },
  { id: "Q113", category: "decision_making", lang: "te_translit", question: "Ye nirnayam sarainado ardham kaka ayomayam lo unnanu.", expectedIncidents: ["INC_007", "INC_057", "INC_019"] },
  { id: "Q114", category: "decision_making", lang: "te_script", question: "ధర్మ సంకటంలో ఉన్నాను, ఏది ఎంచుకోవాలో అర్థం కావడం లేదు.", expectedIncidents: ["INC_019", "INC_057", "INC_007"] },
  { id: "Q115", category: "decision_making", lang: "en", question: "I face a moral crossroads where either choice hurts someone I love.", expectedIncidents: ["INC_019", "INC_057", "INC_012"] },
  { id: "Q116", category: "responsibility", lang: "en", question: "Should I keep a difficult vow I made years ago even though circumstances changed?", expectedIncidents: ["INC_054", "INC_019"] },
  { id: "Q117", category: "responsibility", lang: "te_translit", question: "Ichina maata nilabettukovadaniki chala kashtam vastondi, em cheyali?", expectedIncidents: ["INC_054", "INC_019"] },
  { id: "Q118", category: "responsibility", lang: "te_script", question: "ఇచ్చిన మాట నిలబెట్టుకోవడానికి చాలా కష్టంగా ఉంది, ఏం చేయాలి?", expectedIncidents: ["INC_054", "INC_019"] },
  { id: "Q119", category: "ethics", lang: "en", question: "My manager wants me to sign a false compliance report that violates my conscience.", expectedIncidents: ["INC_014", "INC_017", "INC_019"] },
  { id: "Q120", category: "ethics", lang: "en", question: "A vendor offered me a secret commission to approve substandard goods.", expectedIncidents: ["INC_014", "INC_017", "INC_019"] },
  { id: "Q121", category: "ethics", lang: "en", question: "Everyone in my office pads expense claims; should I stay honest and lose out?", expectedIncidents: ["INC_014", "INC_017", "INC_019"] },
  { id: "Q122", category: "ethics", lang: "en", question: "My supervisor asked me to hide safety defects in an inspection report.", expectedIncidents: ["INC_014", "INC_017", "INC_019"] },
  { id: "Q123", category: "ethics", lang: "te_translit", question: "Manager tappu report meeda sign cheyamani force chestunnadu, manasu oppukovatledhu.", expectedIncidents: ["INC_014", "INC_017", "INC_019"] },
  { id: "Q124", category: "ethics", lang: "te_script", question: "తప్పుడు బిల్లుపై సంతకం చేయమని అధికారి బలవంతం చేస్తున్నాడు, ధర్మానికి విరుద్ధంగా ఎలా వెళ్ళను?", expectedIncidents: ["INC_014", "INC_017", "INC_019"] },
  { id: "Q125", category: "ethics", lang: "en", question: "A client asked us to backdate a contract to bypass safety rules.", expectedIncidents: ["INC_014", "INC_017", "INC_019"] },
  { id: "Q126", category: "ethics", lang: "en", question: "Should I accept a position gained through an unfair injustice to a colleague?", expectedIncidents: ["INC_020", "INC_012", "INC_014"] },
  { id: "Q127", category: "ethics", lang: "en", question: "I saw a close friend cheating and feel torn between loyalty and truth.", expectedIncidents: ["INC_014", "INC_057", "INC_019"] },
  { id: "Q128", category: "responsibility", lang: "en", question: "I keep procrastinating on my daily discipline and wasting hours on social media.", expectedIncidents: ["INC_049", "INC_068", "INC_002"] },
  { id: "Q129", category: "responsibility", lang: "te_translit", question: "Social media lo time waste avuthondi, kramashikshana tho undalekapothunnanu.", expectedIncidents: ["INC_049", "INC_068", "INC_002"] },
  { id: "Q130", category: "responsibility", lang: "te_script", question: "సోషల్ మీడియాలో సమయాన్ని వృథా చేస్తున్నాను, క్రమశిక్షణతో ఎలా ఉండాలి?", expectedIncidents: ["INC_049", "INC_068", "INC_002"] },
  { id: "Q131", category: "decision_making", lang: "en", question: "Should I switch fields at thirty when everyone expects me to play it safe?", expectedIncidents: ["INC_007", "INC_068", "INC_057"] },
  { id: "Q132", category: "ethics", lang: "en", question: "How do I refuse an unethical request from my boss with dignity?", expectedIncidents: ["INC_014", "INC_017", "INC_019"] },
  { id: "Q133", category: "responsibility", lang: "en", question: "Twelve-hour workdays and caregiving left me completely burnt out.", expectedIncidents: ["INC_049", "INC_008", "INC_011"] },
  { id: "Q134", category: "responsibility", lang: "te_translit", question: "Work pressure valla chala alasipoyanu, uthsaham poorthiga poyindi.", expectedIncidents: ["INC_049", "INC_008", "INC_002"] },
  { id: "Q135", category: "decision_making", lang: "en", question: "How do I decide between personal comfort and standing for truth?", expectedIncidents: ["INC_019", "INC_014", "INC_017"] },
  { id: "Q136", category: "ethics", lang: "en", question: "Is it ethical to break a promise if keeping it harms innocent people?", expectedIncidents: ["INC_054", "INC_019", "INC_057"] },
  { id: "Q137", category: "responsibility", lang: "en", question: "My entire household relies on my single paycheck and I feel crushed by duty.", expectedIncidents: ["INC_011", "INC_019", "INC_053"] },
  { id: "Q138", category: "decision_making", lang: "en", question: "I am paralyzed by overthinking and cannot commit to any choice.", expectedIncidents: ["INC_055", "INC_007", "INC_068"] },
  { id: "Q139", category: "ethics", lang: "en", question: "Someone offered me money to stay silent about quality violations.", expectedIncidents: ["INC_014", "INC_017", "INC_019"] },
  { id: "Q140", category: "responsibility", lang: "en", question: "I feel guilty for neglecting my elders while chasing career growth.", expectedIncidents: ["INC_011", "INC_019", "INC_045"] },

  // 9. Future Uncertainty & Failure/Disappointment (25)
  { id: "Q141", category: "future_uncertainty", lang: "en", question: "I am afraid of my future and cannot stop worrying about what lies ahead.", expectedIncidents: ["INC_055", "INC_008", "INC_007"] },
  { id: "Q142", category: "future_uncertainty", lang: "en", question: "I lie awake at 3 am replaying worst-case scenarios beyond my control.", expectedIncidents: ["INC_055", "INC_008", "INC_007"] },
  { id: "Q143", category: "future_uncertainty", lang: "te_translit", question: "Bhavishyattu gurinchi rathrantha alochisthu nidra pattatledhu.", expectedIncidents: ["INC_055", "INC_008", "INC_007"] },
  { id: "Q144", category: "future_uncertainty", lang: "te_script", question: "భవిష్యత్తు గురించి రాత్రంతా అతిగా ఆలోచిస్తూ నిద్రలేకుండా ఉంటున్నాను.", expectedIncidents: ["INC_055", "INC_008", "INC_007"] },
  { id: "Q145", category: "future_uncertainty", lang: "en", question: "I am afraid of failing in front of a powerful opponent and want to back down.", expectedIncidents: ["INC_008", "INC_068", "INC_049"] },
  { id: "Q146", category: "failure_disappointment", lang: "en", question: "After repeated failures despite sincere effort, I am tempted to quit.", expectedIncidents: ["INC_002", "INC_004", "INC_048", "INC_070"] },
  { id: "Q147", category: "failure_disappointment", lang: "en", question: "I worked tirelessly for months and still lost the final match.", expectedIncidents: ["INC_002", "INC_004", "INC_048", "INC_070"] },
  { id: "Q148", category: "failure_disappointment", lang: "te_translit", question: "Enni prayatnalu chesina phalitam ravatledhu, aapeseyalanipisthondi.", expectedIncidents: ["INC_002", "INC_004", "INC_048", "INC_070"] },
  { id: "Q149", category: "failure_disappointment", lang: "te_script", question: "ఎన్ని ప్రయత్నాలు చేసినా ఫలితం కనిపించడం లేదు, ఆపేయాలనిపిస్తోంది.", expectedIncidents: ["INC_002", "INC_004", "INC_048", "INC_070"] },
  { id: "Q150", category: "failure_disappointment", lang: "en", question: "My scores have not budged despite weeks of preparation.", expectedIncidents: ["INC_002", "INC_004", "INC_048", "INC_070"] },
  { id: "Q151", category: "future_uncertainty", lang: "en", question: "Sudden financial debt makes me dread every coming month.", expectedIncidents: ["INC_011", "INC_053", "INC_055"] },
  { id: "Q152", category: "future_uncertainty", lang: "te_translit", question: "Appulu ekkuva ayyi aarthika bharam tattukolekapothunnanu.", expectedIncidents: ["INC_011", "INC_053", "INC_055"] },
  { id: "Q153", category: "future_uncertainty", lang: "te_script", question: "అప్పులు మరియు ఆర్థిక ఒత్తిడి వల్ల భవిష్యత్తుపై భయంగా ఉంది.", expectedIncidents: ["INC_011", "INC_053", "INC_055"] },
  { id: "Q154", category: "failure_disappointment", lang: "en", question: "Disappointment after my project was canceled makes it hard to start again.", expectedIncidents: ["INC_002", "INC_004", "INC_048", "INC_070"] },
  { id: "Q155", category: "future_uncertainty", lang: "en", question: "I doubt whether I am truly capable of handling my new responsibilities.", expectedIncidents: ["INC_008", "INC_068", "INC_049"] },
  { id: "Q156", category: "future_uncertainty", lang: "te_translit", question: "Naa saamarthyam meedha naaku nammakam kalagatam ledhu.", expectedIncidents: ["INC_008", "INC_068", "INC_049"] },
  { id: "Q157", category: "future_uncertainty", lang: "te_script", question: "నా సామర్థ్యంపై నాకే సందేహంగా ఉంది, ఈ బాధ్యతకు న్యాయం చేయగలనా?", expectedIncidents: ["INC_008", "INC_068", "INC_049"] },
  { id: "Q158", category: "failure_disappointment", lang: "en", question: "I feel deeply discouraged after my grant proposal was turned down.", expectedIncidents: ["INC_002", "INC_004", "INC_048", "INC_070"] },
  { id: "Q159", category: "future_uncertainty", lang: "en", question: "Starting as a junior in a new workplace fills me with anxiety.", expectedIncidents: ["INC_008", "INC_068", "INC_049"] },
  { id: "Q160", category: "failure_disappointment", lang: "en", question: "Years of tireless practice brought no recognition; should I quit?", expectedIncidents: ["INC_002", "INC_004", "INC_048", "INC_070"] },
  { id: "Q161", category: "future_uncertainty", lang: "en", question: "My mind jumps to worst-case outcomes before any major challenge.", expectedIncidents: ["INC_055", "INC_008", "INC_007"] },
  { id: "Q162", category: "failure_disappointment", lang: "en", question: "I lost a crucial competition and feel like I let everyone down.", expectedIncidents: ["INC_002", "INC_004", "INC_048", "INC_070"] },
  { id: "Q163", category: "future_uncertainty", lang: "mixed", question: "Future career gurinchi overthinking valla night nidra ravatledhu.", expectedIncidents: ["INC_055", "INC_008", "INC_007"] },
  { id: "Q164", category: "failure_disappointment", lang: "en", question: "How do I rebuild strength after repeated setbacks in life?", expectedIncidents: ["INC_002", "INC_004", "INC_048", "INC_070"] },
  { id: "Q165", category: "future_uncertainty", lang: "en", question: "Fear of public failure paralyzes me from taking initiative.", expectedIncidents: ["INC_008", "INC_068", "INC_049"] },

  // 10. Additional Telugu Script, Transliteration & Mixed Equivalences (25)
  { id: "Q166", category: "telugu_equiv", lang: "te_translit", question: "Naanna tho roju arguments avutunnayi, nenu em cheyali?", expectedIncidents: ["INC_019", "INC_011", "INC_012"] },
  { id: "Q167", category: "telugu_equiv", lang: "te_script", question: "నాన్నగారితో అభిప్రాయభేదాల వల్ల ఇంట్లో రోజూ గొడవలు జరుగుతున్నాయి.", expectedIncidents: ["INC_019", "INC_011", "INC_012"] },
  { id: "Q168", category: "telugu_equiv", lang: "te_translit", question: "Annayya tho apardham valla matalu aagipoyayi, ela kalavali?", expectedIncidents: ["INC_013", "INC_020"] },
  { id: "Q169", category: "telugu_equiv", lang: "te_script", question: "తమ్ముడితో చిన్న అపార్థం వల్ల మాటలు ఆగిపోయాయి, ఎలా కలవాలి?", expectedIncidents: ["INC_013", "INC_020"] },
  { id: "Q170", category: "telugu_equiv", lang: "te_translit", question: "Intlo evaru naa sacrifices ni pattinchukovatledhu.", expectedIncidents: ["INC_011", "INC_020", "INC_019"] },
  { id: "Q171", category: "telugu_equiv", lang: "te_script", question: "నేను చేసిన త్యాగాలకు ఇంట్లో ఎవరూ విలువ ఇవ్వడం లేదు.", expectedIncidents: ["INC_011", "INC_020", "INC_019"] },
  { id: "Q172", category: "telugu_equiv", lang: "mixed", question: "Naku job ravatledhu, batchmates andariki offers vachayi.", expectedIncidents: ["INC_002", "INC_004", "INC_068"] },
  { id: "Q173", category: "telugu_equiv", lang: "te_script", question: "ఎన్ని ఇంటర్వ్యూలు ఇచ్చినా ఉద్యోగం దొరకడం లేదు, పూర్తిగా నిరాశగా ఉంది.", expectedIncidents: ["INC_002", "INC_004", "INC_048", "INC_070"] },
  { id: "Q174", category: "telugu_equiv", lang: "te_translit", question: "Naa friend venuka cheduga pracharam chestunnadu.", expectedIncidents: ["INC_028", "INC_010"] },
  { id: "Q175", category: "telugu_equiv", lang: "te_script", question: "నా మిత్రుడు నా వెనుక చెడుగా ప్రచారం చేసి ద్రోహం చేశాడు.", expectedIncidents: ["INC_028", "INC_010"] },
  { id: "Q176", category: "telugu_equiv", lang: "te_translit", question: "Tappu chesina vallani kshaminchaleka pothunnanu.", expectedIncidents: ["INC_045", "INC_067", "INC_042"] },
  { id: "Q177", category: "telugu_equiv", lang: "te_script", question: "తప్పు చేసిన వారిని క్షమించలేక మనసు శాంతించడం లేదు.", expectedIncidents: ["INC_045", "INC_067", "INC_042"] },
  { id: "Q178", category: "telugu_equiv", lang: "te_translit", question: "Cheppina maata tappadam valla manassakshi oppukovatledhu.", expectedIncidents: ["INC_054", "INC_019", "INC_045"] },
  { id: "Q179", category: "telugu_equiv", lang: "te_script", question: "ఇచ్చిన వాగ్దానాన్ని నిలబెట్టుకోవడం కష్టంగా ఉంది.", expectedIncidents: ["INC_054", "INC_019"] },
  { id: "Q180", category: "telugu_equiv", lang: "mixed", question: "Naa boss unethical work cheyamani pressure pedutunnadu.", expectedIncidents: ["INC_014", "INC_017", "INC_019"] },
  { id: "Q181", category: "telugu_equiv", lang: "te_script", question: "నా అధికారి తప్పుడు పని చేయమని ఒత్తిడి చేస్తున్నాడు.", expectedIncidents: ["INC_014", "INC_017", "INC_019"] },
  { id: "Q182", category: "telugu_equiv", lang: "te_translit", question: "Office lo naa work ki credit vere vallaki icharu.", expectedIncidents: ["INC_015", "INC_014"] },
  { id: "Q183", category: "telugu_equiv", lang: "te_script", question: "నా కష్టానికి క్రెడిట్ వేరే వారికి ఇచ్చారు, చాలా కోపంగా ఉంది.", expectedIncidents: ["INC_015", "INC_014"] },
  { id: "Q184", category: "telugu_equiv", lang: "te_translit", question: "Rendu mukhyamaina baadhyatalu okesariga vachayi, edi enchukovalo teliyatledhu.", expectedIncidents: ["INC_019", "INC_011", "INC_057"] },
  { id: "Q185", category: "telugu_equiv", lang: "te_script", question: "రెండు ముఖ్యమైన బాధ్యతల మధ్య నలిగిపోతున్నాను, ఏది ఎంచుకోవాలి?", expectedIncidents: ["INC_019", "INC_011", "INC_057"] },
  { id: "Q186", category: "telugu_equiv", lang: "te_translit", question: "Pakkinti valla success chusi asuya ga anipisthondi.", expectedIncidents: ["INC_039", "INC_042"] },
  { id: "Q187", category: "telugu_equiv", lang: "te_script", question: "ఇతరుల విజయాన్ని చూసి అసూయ కలుగుతోంది, మనసు ప్రశాంతంగా లేదు.", expectedIncidents: ["INC_039", "INC_042"] },
  { id: "Q188", category: "telugu_equiv", lang: "te_translit", question: "Chanipoyina naanna gurinchi gurthu vachinappudalla edupu vastondi.", expectedIncidents: ["EVT_BALA_002", "INC_026", "INC_011"] },
  { id: "Q189", category: "telugu_equiv", lang: "te_script", question: "తండ్రిని కోల్పోయిన దుఃఖం నుండి బయటపడలేకపోతున్నాను.", expectedIncidents: ["EVT_BALA_002", "INC_026", "INC_011"] },
  { id: "Q190", category: "telugu_equiv", lang: "mixed", question: "Family responsibilities kosam abroad offer vadilesanu, doubt ga undi.", expectedIncidents: ["INC_011", "INC_019", "INC_053"] },

  // 11. Negative Controls (15 — genuinely no Valmiki Ramayana parallel or OOD/ambiguous)
  { id: "Q191", category: "control_ood", lang: "en", question: "How do I configure a Kubernetes livenessProbe for a Node.js container?", expectedIncidents: [], isControl: true },
  { id: "Q192", category: "control_ood", lang: "en", question: "What is the best recipe for Hyderabadi chicken biryani?", expectedIncidents: [], isControl: true },
  { id: "Q193", category: "control_ood", lang: "en", question: "What is the current interest rate for SBI home loans?", expectedIncidents: [], isControl: true },
  { id: "Q194", category: "control_ood", lang: "en", question: "How many milligrams of ibuprofen should I take for a headache?", expectedIncidents: [], isControl: true },
  { id: "Q195", category: "control_ood", lang: "en", question: "Which laptop under 1000 dollars should I buy for gaming?", expectedIncidents: [], isControl: true },
  { id: "Q196", category: "control_non_valmiki", lang: "en", question: "Who drew the Lakshmana Rekha around Sita's hut in Valmiki Ramayana?", expectedIncidents: [], isControl: true },
  { id: "Q197", category: "control_non_valmiki", lang: "en", question: "In Valmiki Ramayana, what did Ravana say to Rama on Telegram?", expectedIncidents: [], isControl: true },
  { id: "Q198", category: "control_no_parallel", lang: "en", question: "Friends are ignoring my WhatsApp messages and stopped inviting me out.", expectedIncidents: [], isControl: true },
  { id: "Q199", category: "control_no_parallel", lang: "en", question: "A relative betrayed my family's confidence and spread false rumors.", expectedIncidents: [], isControl: true },
  { id: "Q200", category: "control_no_parallel", lang: "en", question: "My stepchild resents me even though I try to treat everyone fairly.", expectedIncidents: [], isControl: true },
  { id: "Q201", category: "control_ambiguous", lang: "en", question: "I feel very scared.", expectedIncidents: [], isControl: true },
  { id: "Q202", category: "control_ambiguous", lang: "te_script", question: "నాకు చాలా భయంగా ఉంది.", expectedIncidents: [], isControl: true },
  { id: "Q203", category: "control_ambiguous", lang: "te_translit", question: "Naku chala badha ga undi.", expectedIncidents: [], isControl: true },
  { id: "Q204", category: "control_ood", lang: "en", question: "Plan a 5-day family road trip itinerary from Hyderabad to Ooty.", expectedIncidents: [], isControl: true },
  { id: "Q205", category: "control_ood", lang: "en", question: "Write a Python script using pandas groupby and merge sort.", expectedIncidents: [], isControl: true },
];

async function main() {
  const rows: any[] = [];
  const kandaCoverage = new Map<string, number>();

  for (let i = 0; i < UNSEEN_205.length; i++) {
    const c = UNSEEN_205[i];
    const req = new NextRequest("http://localhost:3000/api/ask", {
      method: "POST",
      headers: {
        "x-forwarded-for": `10.100.${Math.floor(i / 50) + 1}.${(i % 50) + 1}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ question: c.question, enableDeepSearch: true, disableEmbeddings: true }),
    });
    const res = await askPost(req);
    const json = await res.json();
    const p3 = json.phase3Answer;
    const gate = p3?.exactMatchGate;
    const diag = json.phase2Analysis?.deepSearchDiagnostics;
    const topIds: string[] = (p3?.relevantIncidents || []).map((x: any) => x.incidentId);
    const poolIds: string[] = diag?.topRerankedCandidates
      ? diag.topRerankedCandidates.map((x: any) => x.incidentId)
      : topIds;

    if (diag?.kandaStats) {
      for (const ks of diag.kandaStats) {
        if (ks.candidatesFound > 0) {
          kandaCoverage.set(ks.kandaName, (kandaCoverage.get(ks.kandaName) || 0) + 1);
        }
      }
    }

    const hitTop3 = c.expectedIncidents.some((id) => topIds.includes(id));
    const hitPool = c.expectedIncidents.some((id) => poolIds.includes(id));
    const firstRank = c.expectedIncidents.length > 0
      ? poolIds.findIndex((id) => c.expectedIncidents.includes(id)) + 1
      : 0;

    rows.push({
      id: c.id,
      category: c.category,
      lang: c.lang,
      question: c.question,
      isControl: Boolean(c.isControl),
      expectedIncidents: c.expectedIncidents,
      responseType: p3?.responseType,
      finalClassification: gate?.finalClassification || null,
      shlokaStatus: gate?.shlokaStatus || null,
      sanskritVerified: gate?.checks?.sanskritTextVerified ?? null,
      situationType: p3?.whatSystemUnderstood?.situationType || null,
      topIncidentId: topIds[0] || null,
      top3Ids: topIds,
      poolIds,
      hitTop3,
      hitPool,
      rr: firstRank > 0 ? 1 / firstRank : 0,
    });
  }

  const ans = rows.filter((r) => !r.isControl);
  const ctrl = rows.filter((r) => r.isControl);
  const guided = ans.filter((r) => r.responseType === "GUIDANCE");
  const hitTop3 = ans.filter((r) => r.hitTop3);
  const hitPool = ans.filter((r) => r.hitPool);
  const falseControls = ctrl.filter((r) => r.responseType === "GUIDANCE");
  const shlokaOk = guided.filter((r) => r.shlokaStatus === "VERIFIED_RELEVANT_SHLOKA");
  const sanskritOk = guided.filter((r) => r.sanskritVerified === true);

  const byLang: Record<string, any> = {};
  for (const l of ["en", "te_translit", "te_script", "mixed"]) {
    const lr = ans.filter((r) => r.lang === l);
    if (lr.length === 0) continue;
    const lg = lr.filter((r) => r.responseType === "GUIDANCE");
    const lh = lr.filter((r) => r.hitTop3);
    byLang[l] = {
      total: lr.length,
      guidance: lg.length,
      recallAt3: Number((lh.length / lr.length).toFixed(4)),
      precisionOnGuided: Number((lh.length / Math.max(1, lg.length)).toFixed(4)),
    };
  }

  const summary = {
    generatedAt: new Date().toISOString(),
    mode: "DeepSearch V2 (Non-Embedding Default: BM25F + TF-IDF + Phrase + Multi-Query + RRF + MLP Cross-Encoder)",
    totalQuestions: rows.length,
    answerableQuestions: ans.length,
    controlQuestions: ctrl.length,
    guidanceReturned: guided.length,
    candidateRecallInPool: Number((hitPool.length / ans.length).toFixed(4)),
    relevantStoryRecallAt3: Number((hitTop3.length / ans.length).toFixed(4)),
    precisionAt3OnGuided: Number((hitTop3.length / Math.max(1, guided.length)).toFixed(4)),
    mrr: Number((ans.reduce((s, r) => s + r.rr, 0) / ans.length).toFixed(4)),
    incorrectNoMatchRate: Number(((ans.length - guided.length) / ans.length).toFixed(4)),
    falseAcceptanceRate: Number((falseControls.length / ctrl.length).toFixed(4)),
    verifiedShlokaRelevance: Number((shlokaOk.length / Math.max(1, guided.length)).toFixed(4)),
    sanskritSourceVerification: Number((sanskritOk.length / Math.max(1, guided.length)).toFixed(4)),
    byLanguage: byLang,
    kandaCoverage: Object.fromEntries(kandaCoverage),
    failedNoMatchIds: ans.filter((r) => r.responseType !== "GUIDANCE").map((r) => ({ id: r.id, sit: r.situationType, q: r.question })),
    failedTop3MissIds: ans.filter((r) => r.responseType === "GUIDANCE" && !r.hitTop3).map((r) => ({ id: r.id, got: r.top3Ids, exp: r.expectedIncidents, q: r.question })),
    falseControlIds: falseControls.map((r) => ({ id: r.id, got: r.topIncidentId, q: r.question })),
  };

  fs.mkdirSync(path.join(process.cwd(), "reports"), { recursive: true });
  fs.writeFileSync(
    path.join(process.cwd(), "reports", "unseen_205_completion_eval.json"),
    JSON.stringify({ summary, rows }, null, 2),
    "utf8"
  );
  console.log("SUMMARY:", JSON.stringify(summary, null, 2));
}

main().catch((e) => { console.error(e); process.exit(1); });
