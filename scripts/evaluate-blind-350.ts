import crypto from "crypto";
import fs from "fs";
import path from "path";
import { NextRequest } from "next/server";
import { POST as askPost } from "../app/api/ask/route";

interface LockedCase350 {
  id: string;
  family: string;
  lang: "en" | "te_translit" | "te_script" | "mixed";
  question: string;
  expectedIncidents: string[];
  isControl?: boolean;
}

const FINAL_BLIND_350: LockedCase350[] = [
  // 1. Exam Fear & Academic Pressure (30)
  { id: "B350_001", family: "exam_fear", lang: "en", question: "My stomach knots up whenever I sit down for my university chemistry finals.", expectedIncidents: ["INC_002", "INC_008", "INC_068", "INC_049"] },
  { id: "B350_002", family: "exam_fear", lang: "en", question: "Even though I revised every chapter twice, panic erases my memory in the exam room.", expectedIncidents: ["INC_002", "INC_008", "INC_068", "INC_049"] },
  { id: "B350_003", family: "exam_fear", lang: "te_translit", question: "Repu engineering final exam undi, entha chadivina naaku bhayam taggatledhu.", expectedIncidents: ["INC_002", "INC_008", "INC_068", "INC_049"] },
  { id: "B350_004", family: "exam_fear", lang: "te_script", question: "వచ్చే నెల మెడికల్ ఎంట్రన్స్ పరీక్ష ఉంది, ఆందోళనతో చదువుపై దృష్టి పెట్టలేకపోతున్నాను.", expectedIncidents: ["INC_002", "INC_008", "INC_068", "INC_049"] },
  { id: "B350_005", family: "exam_fear", lang: "mixed", question: "Semester viva lo external examiner mundu answer cheppagalano ledo ani bhayam ga undi.", expectedIncidents: ["INC_002", "INC_008", "INC_068", "INC_049"] },
  { id: "B350_006", family: "exam_fear", lang: "en", question: "Falling short by one mark in my last licensing test makes me terrified of the retake.", expectedIncidents: ["INC_002", "INC_004", "INC_048", "INC_070"] },
  { id: "B350_007", family: "exam_fear", lang: "en", question: "The fear of letting my family down during board exams keeps me trembling at night.", expectedIncidents: ["INC_002", "INC_008", "INC_068", "INC_049"] },
  { id: "B350_008", family: "exam_fear", lang: "te_script", question: "పరీక్ష ప్రశ్నపత్రం చూడగానే నా చేతులు చల్లబడిపోతున్నాయి.", expectedIncidents: ["INC_002", "INC_008", "INC_068", "INC_049"] },
  { id: "B350_009", family: "exam_fear", lang: "te_translit", question: "Competitive test lo manchi rank rakapothe intlo emantaro ani tension ga undi.", expectedIncidents: ["INC_002", "INC_008", "INC_068", "INC_049"] },
  { id: "B350_010", family: "exam_fear", lang: "en", question: "Teachers expect me to win the gold medal, and the expectation crushes my calm.", expectedIncidents: ["INC_002", "INC_008", "INC_068", "INC_049"] },
  { id: "B350_011", family: "exam_fear", lang: "mixed", question: "Practice test marks takkuva vachayi ani final examination ki vellalante bhayam vesthondi.", expectedIncidents: ["INC_002", "INC_008", "INC_068", "INC_049"] },
  { id: "B350_012", family: "exam_fear", lang: "en", question: "Watching the countdown timer during an online aptitude test makes me freeze.", expectedIncidents: ["INC_002", "INC_008", "INC_068", "INC_049"] },
  { id: "B350_013", family: "exam_fear", lang: "te_script", question: "థీసిస్ డిఫెన్స్‌లో ప్రొఫెసర్ల ప్రశ్నలకు సమాధానం చెప్పాలంటే భయంగా ఉంది.", expectedIncidents: ["INC_002", "INC_008", "INC_068", "INC_049"] },
  { id: "B350_014", family: "exam_fear", lang: "en", question: "How do I steady my nerves when the final exam syllabus looks overwhelming?", expectedIncidents: ["INC_002", "INC_008", "INC_068", "INC_049"] },
  { id: "B350_015", family: "exam_fear", lang: "te_translit", question: "Exam hall loki vellagane chadivina equations anni marchipothunnanu.", expectedIncidents: ["INC_002", "INC_008", "INC_068", "INC_049"] },
  { id: "B350_016", family: "exam_fear", lang: "en", question: "Hearing peers discuss complex topics outside the test center triggers my panic.", expectedIncidents: ["INC_002", "INC_008", "INC_068", "INC_049"] },
  { id: "B350_017", family: "exam_fear", lang: "mixed", question: "UPSC prelims second attempt raasthunnanu kani fail avutanemo ani fear ga undi.", expectedIncidents: ["INC_002", "INC_004", "INC_048", "INC_070"] },
  { id: "B350_018", family: "exam_fear", lang: "te_script", question: "మొదటి ప్రయత్నంలో పరీక్షలో విఫలమయ్యాను, మళ్లీ రాయాలంటే ధైర్యం సరిపోవడం లేదు.", expectedIncidents: ["INC_002", "INC_004", "INC_048", "INC_070"] },
  { id: "B350_019", family: "exam_fear", lang: "en", question: "Test anxiety causes me to blank out on concepts I actually know well.", expectedIncidents: ["INC_002", "INC_008", "INC_068", "INC_049"] },
  { id: "B350_020", family: "exam_fear", lang: "te_translit", question: "Chartered accountancy exam pass avuthano ledo ani ratri nidra pattatledhu.", expectedIncidents: ["INC_002", "INC_008", "INC_068", "INC_049"] },
  { id: "B350_021", family: "exam_fear", lang: "en", question: "My hands tremble whenever I begin a high-stakes doctoral qualifying exam.", expectedIncidents: ["INC_002", "INC_008", "INC_068", "INC_049"] },
  { id: "B350_022", family: "exam_fear", lang: "te_script", question: "రేపు ఫైనల్ పరీక్ష ఉంది, నాపై నాకు నమ్మకం కలగడం లేదు.", expectedIncidents: ["INC_002", "INC_008", "INC_068", "INC_049"] },
  { id: "B350_023", family: "exam_fear", lang: "mixed", question: "Board exams time lo pressure tattukolekapothunnanu, mind calm ga ledhu.", expectedIncidents: ["INC_002", "INC_008", "INC_068", "INC_049"] },
  { id: "B350_024", family: "exam_fear", lang: "en", question: "How can a student keep composure when one test decides their scholarship?", expectedIncidents: ["INC_002", "INC_008", "INC_068", "INC_049"] },
  { id: "B350_025", family: "exam_fear", lang: "te_translit", question: "Oral test lo okka prashna tappu chepthe antha pothundemo ani bhayam vesthondi.", expectedIncidents: ["INC_002", "INC_008", "INC_068", "INC_049"] },
  { id: "B350_026", family: "exam_fear", lang: "en", question: "I failed my clinical viva last term and dread facing the panel again.", expectedIncidents: ["INC_002", "INC_004", "INC_048", "INC_070"] },
  { id: "B350_027", family: "exam_fear", lang: "te_script", question: "పరీక్షకు ముందు రోజు నాకు ఏమీ గుర్తుండటం లేదనిపిస్తోంది.", expectedIncidents: ["INC_002", "INC_008", "INC_068", "INC_049"] },
  { id: "B350_028", family: "exam_fear", lang: "en", question: "Overwhelming dread hits me every time an exam invigilator hands out papers.", expectedIncidents: ["INC_002", "INC_008", "INC_068", "INC_049"] },
  { id: "B350_029", family: "exam_fear", lang: "mixed", question: "GATE syllabus complete chesanu kani exam hall tension valla bhayam ga undi.", expectedIncidents: ["INC_002", "INC_008", "INC_068", "INC_049"] },
  { id: "B350_030", family: "exam_fear", lang: "te_translit", question: "Pariksha phalitam gurinchi ippati nunde chala aందోళన ga undi.", expectedIncidents: ["INC_002", "INC_008", "INC_068", "INC_049"] },

  // 2. Career, Recognition & Unemployment (30)
  { id: "B350_031", family: "career_unemployment", lang: "en", question: "Sixty job applications submitted this quarter and not one recruiter replied.", expectedIncidents: ["INC_002", "INC_004", "INC_048", "INC_070"] },
  { id: "B350_032", family: "career_unemployment", lang: "te_translit", question: "BTech ayyi chala nelalu ayina inka okka udyogam kuda raledhu.", expectedIncidents: ["INC_002", "INC_004", "INC_048", "INC_070"] },
  { id: "B350_033", family: "career_unemployment", lang: "te_script", question: "ఎన్ని కంపెనీలకు దరఖాస్తు చేసినా ఇంటర్వ్యూ పిలుపు కూడా రావడం లేదు.", expectedIncidents: ["INC_002", "INC_004", "INC_048", "INC_070"] },
  { id: "B350_034", family: "career_unemployment", lang: "en", question: "My director presented my research prototype as his own breakthrough.", expectedIncidents: ["INC_031", "INC_036", "INC_057", "INC_042"] },
  { id: "B350_035", family: "career_unemployment", lang: "te_translit", question: "Office lo nenu chesina project ki vere colleague credit teesukunnadu.", expectedIncidents: ["INC_031", "INC_036", "INC_057", "INC_042"] },
  { id: "B350_036", family: "career_unemployment", lang: "te_script", question: "నేను ఎంతో కష్టపడి చేసిన పనికి ప్రశంస మరొకరికి దక్కింది.", expectedIncidents: ["INC_031", "INC_036", "INC_057", "INC_042"] },
  { id: "B350_037", family: "career_unemployment", lang: "mixed", question: "Classmates andaru manchi companies lo settle ayyaru kani naaku inka job raledhu.", expectedIncidents: ["INC_002", "INC_004", "INC_068", "INC_007", "INC_006"] },
  { id: "B350_038", family: "career_unemployment", lang: "en", question: "Downsizing cost me my job, and I feel humiliated facing my neighbors.", expectedIncidents: ["INC_002", "INC_004", "INC_055", "INC_045"] },
  { id: "B350_039", family: "career_unemployment", lang: "en", question: "Junior hires are getting promoted ahead of me while my career stands still.", expectedIncidents: ["INC_002", "INC_004", "INC_068", "INC_007", "INC_006"] },
  { id: "B350_040", family: "career_unemployment", lang: "en", question: "Four final-stage interview rejections have made me question my entire career.", expectedIncidents: ["INC_002", "INC_004", "INC_048", "INC_070"] },
  { id: "B350_041", family: "career_unemployment", lang: "te_script", question: "ఉద్యోగం కోల్పోయినప్పటి నుండి కుటుంబం ముందు నిలబడటానికే సిగ్గుగా ఉంది.", expectedIncidents: ["INC_002", "INC_004", "INC_055", "INC_045"] },
  { id: "B350_042", family: "career_unemployment", lang: "mixed", question: "Team lead naa hard work ni completely ignore chesthu vere vallani praise chesthunnadu.", expectedIncidents: ["INC_031", "INC_036", "INC_057", "INC_042"] },
  { id: "B350_043", family: "career_unemployment", lang: "en", question: "My boss dismisses my ideas in meetings without letting me finish a sentence.", expectedIncidents: ["INC_031", "INC_036", "INC_042"] },
  { id: "B350_044", family: "career_unemployment", lang: "te_translit", question: "Layoff taruvatha kotha udyogam kosam try chesthunna kani phalitam ledu.", expectedIncidents: ["INC_002", "INC_004", "INC_055", "INC_045"] },
  { id: "B350_045", family: "career_unemployment", lang: "en", question: "I carry the heaviest workload in my department yet receive zero appreciation.", expectedIncidents: ["INC_031", "INC_036", "INC_057", "INC_042"] },
  { id: "B350_046", family: "career_unemployment", lang: "te_script", question: "నా మిత్రులందరికీ పెద్ద ఉద్యోగాలు వచ్చాయి, నేను మాత్రం ఇంకా ఖాళీగా ఉన్నాను.", expectedIncidents: ["INC_002", "INC_004", "INC_068", "INC_007", "INC_006"] },
  { id: "B350_047", family: "career_unemployment", lang: "en", question: "A teammate copied my architecture document and claimed authorship to our VP.", expectedIncidents: ["INC_031", "INC_036", "INC_057", "INC_042"] },
  { id: "B350_048", family: "career_unemployment", lang: "mixed", question: "Internship taruvatha full-time offer raledhu, next em cheyalo artham kavatledhu.", expectedIncidents: ["INC_002", "INC_004", "INC_048", "INC_070"] },
  { id: "B350_049", family: "career_unemployment", lang: "en", question: "After stepping into a principal architect role, I constantly fear being exposed as a fraud.", expectedIncidents: ["INC_008", "INC_068", "INC_049", "INC_006"] },
  { id: "B350_050", family: "career_unemployment", lang: "te_translit", question: "HR round varaku velli reject ayyanu, chala nirasha ga undi.", expectedIncidents: ["INC_002", "INC_004", "INC_048", "INC_070"] },
  { id: "B350_051", family: "career_unemployment", lang: "en", question: "Every peer from my graduating batch has a stable job except me.", expectedIncidents: ["INC_002", "INC_004", "INC_068", "INC_007", "INC_006"] },
  { id: "B350_052", family: "career_unemployment", lang: "te_script", question: "నా ఆలోచనను మేనేజర్ తనదిగా చెప్పుకోవడం నాకు చాలా అన్యాయంగా అనిపించింది.", expectedIncidents: ["INC_031", "INC_036", "INC_057", "INC_042"] },
  { id: "B350_053", family: "career_unemployment", lang: "en", question: "My supervisor constantly belittles my work in front of clients.", expectedIncidents: ["INC_031", "INC_036", "INC_042"] },
  { id: "B350_054", family: "career_unemployment", lang: "mixed", question: "Job switch cheyadaniki try chesthunna kani interviews lo select avvatledhu.", expectedIncidents: ["INC_002", "INC_004", "INC_048", "INC_070"] },
  { id: "B350_055", family: "career_unemployment", lang: "te_translit", question: "Appraisal lo naa performance ni sarigga gurthinchatledhu.", expectedIncidents: ["INC_031", "INC_036", "INC_057", "INC_042"] },
  { id: "B350_056", family: "career_unemployment", lang: "en", question: "Months of unemployment have drained my confidence and savings alike.", expectedIncidents: ["INC_002", "INC_004", "INC_055", "INC_045"] },
  { id: "B350_057", family: "career_unemployment", lang: "te_script", question: "ఎంత శ్రమించినా కెరీర్‌లో ఎదుగుదల లేకపోవడంతో నిరాశ కలుగుతోంది.", expectedIncidents: ["INC_002", "INC_004", "INC_068", "INC_006"] },
  { id: "B350_058", family: "career_unemployment", lang: "en", question: "I am passed over for every leadership opportunity despite strong results.", expectedIncidents: ["INC_031", "INC_036", "INC_068"] },
  { id: "B350_059", family: "career_unemployment", lang: "mixed", question: "Career gap valla companies nannu shortlist cheyatledhu, em cheyali?", expectedIncidents: ["INC_002", "INC_004", "INC_048", "INC_070"] },
  { id: "B350_060", family: "career_unemployment", lang: "en", question: "How do I keep applying after months of automated rejection emails?", expectedIncidents: ["INC_002", "INC_004", "INC_048", "INC_070"] },

  // 3. Leadership & Governance (30)
  { id: "B350_061", family: "leadership", lang: "en", question: "Engineering and operations teams under me refuse to cooperate and point fingers.", expectedIncidents: ["INC_032", "INC_031", "INC_036", "INC_067"] },
  { id: "B350_062", family: "leadership", lang: "en", question: "How does a leader decide wisely when senior advisors strongly disagree?", expectedIncidents: ["INC_032", "INC_031", "INC_036", "INC_067", "INC_025"] },
  { id: "B350_063", family: "leadership", lang: "en", question: "An estranged competitor asks to join our alliance; how do I test their loyalty?", expectedIncidents: ["INC_067", "INC_025", "INC_036", "INC_021"] },
  { id: "B350_064", family: "leadership", lang: "te_translit", question: "Team lo members okarini okaru thittukuntu work cheyatledhu, manager ga em cheyali?", expectedIncidents: ["INC_032", "INC_031", "INC_036", "INC_067"] },
  { id: "B350_065", family: "leadership", lang: "te_script", question: "నా బృందంలోని సభ్యులు సహకరించకపోవడం వల్ల ప్రాజెక్ట్ ఆలస్యమవుతోంది.", expectedIncidents: ["INC_032", "INC_031", "INC_036", "INC_067"] },
  { id: "B350_066", family: "leadership", lang: "en", question: "My team feels defeated after our product launch failed; how do I lift their spirits?", expectedIncidents: ["INC_068", "INC_070", "INC_032", "INC_052", "INC_006"] },
  { id: "B350_067", family: "leadership", lang: "en", question: "When should a director trust subordinates with critical tasks instead of doing it all?", expectedIncidents: ["INC_032", "INC_031", "INC_036"] },
  { id: "B350_068", family: "leadership", lang: "en", question: "My pride makes it hard to listen when a junior analyst points out my mistake.", expectedIncidents: ["INC_033", "INC_032", "INC_036", "INC_038"] },
  { id: "B350_069", family: "leadership", lang: "en", question: "How do I stay impartial when close friends ask for undeserved favors at work?", expectedIncidents: ["INC_031", "INC_036", "INC_019"] },
  { id: "B350_070", family: "leadership", lang: "mixed", question: "Major decision teesukune mundu team advisors tho ela consult cheyali?", expectedIncidents: ["INC_032", "INC_031", "INC_036", "INC_067", "INC_021"] },
  { id: "B350_071", family: "leadership", lang: "te_script", question: "అధికారంలో ఉన్నప్పుడు న్యాయంగా వ్యవహరించడానికి స్నేహాలను పక్కన పెట్టాలా?", expectedIncidents: ["INC_031", "INC_036", "INC_019"] },
  { id: "B350_072", family: "leadership", lang: "en", question: "Staff members miss deadlines repeatedly because I avoid enforcing accountability.", expectedIncidents: ["INC_032", "INC_031", "INC_036"] },
  { id: "B350_073", family: "leadership", lang: "te_translit", question: "Pedda nirnayam teesukune mundu senior colleagues salaha teesukovadam ela?", expectedIncidents: ["INC_032", "INC_031", "INC_036", "INC_067", "INC_021"] },
  { id: "B350_074", family: "leadership", lang: "en", question: "How do I speak a hard truth to a powerful leader who only wants flattery?", expectedIncidents: ["INC_033", "INC_032", "INC_025", "INC_038"] },
  { id: "B350_075", family: "leadership", lang: "mixed", question: "Department lo ego clashes valla unity poyindi, leader ga ela solve cheyali?", expectedIncidents: ["INC_032", "INC_031", "INC_036", "INC_067"] },
  { id: "B350_076", family: "leadership", lang: "en", question: "I hesitate to enforce a fair policy because it will upset influential people.", expectedIncidents: ["INC_031", "INC_032", "INC_036"] },
  { id: "B350_077", family: "leadership", lang: "te_script", question: "నాయకుడిగా అహంకారాన్ని విడిచిపెట్టి మంచి సలహాలను ఎలా స్వీకరించాలి?", expectedIncidents: ["INC_033", "INC_032", "INC_036", "INC_038"] },
  { id: "B350_078", family: "leadership", lang: "en", question: "Should I shelter a former opponent who sincerely defects to our side?", expectedIncidents: ["INC_067", "INC_025", "INC_036", "INC_021"] },
  { id: "B350_079", family: "leadership", lang: "te_translit", question: "Leader ga andaru kalisi pani cheyadaniki ela motivate cheyali?", expectedIncidents: ["INC_032", "INC_068", "INC_006"] },
  { id: "B350_080", family: "leadership", lang: "en", question: "How do I rally a discouraged team after losing our biggest client?", expectedIncidents: ["INC_068", "INC_070", "INC_032", "INC_052", "INC_006"] },
  { id: "B350_081", family: "leadership", lang: "en", question: "How should a manager balance compassion for struggling staff with strict standards?", expectedIncidents: ["INC_031", "INC_032", "INC_036"] },
  { id: "B350_082", family: "leadership", lang: "te_script", question: "జట్టులో విభేదాలు వచ్చినప్పుడు అందరినీ ఒక తాటిపైకి ఎలా తీసుకురావాలి?", expectedIncidents: ["INC_032", "INC_031", "INC_036", "INC_067"] },
  { id: "B350_083", family: "leadership", lang: "en", question: "A leader surrounded by yes-men is steering the company into danger; how do I warn him?", expectedIncidents: ["INC_033", "INC_038", "INC_067"] },
  { id: "B350_084", family: "leadership", lang: "mixed", question: "Team lead ga nenu fair ga undalante personal bias ni ela avoid cheyali?", expectedIncidents: ["INC_031", "INC_036", "INC_019"] },
  { id: "B350_085", family: "leadership", lang: "en", question: "Coordinating a massive cross-functional project feels chaotic; how do I organize people?", expectedIncidents: ["INC_032", "INC_031", "INC_036"] },
  { id: "B350_086", family: "leadership", lang: "te_translit", question: "Subordinates maata vinakunda deadlines miss chesthunnaru, ela handle cheyali?", expectedIncidents: ["INC_032", "INC_031", "INC_036"] },
  { id: "B350_087", family: "leadership", lang: "en", question: "How do I choose trustworthy deputies for high-responsibility roles?", expectedIncidents: ["INC_033", "INC_031", "INC_032"] },
  { id: "B350_088", family: "leadership", lang: "te_script", question: "విమర్శలను సహనంతో స్వీకరించే మంచి నాయకుడిగా ఎలా ఎదగాలి?", expectedIncidents: ["INC_033", "INC_032", "INC_036"] },
  { id: "B350_089", family: "leadership", lang: "en", question: "My team doubts our mission after repeated delays; how do I restore purpose?", expectedIncidents: ["INC_068", "INC_070", "INC_032", "INC_006"] },
  { id: "B350_090", family: "leadership", lang: "mixed", question: "Organization lo justice and fairness ni ela uphold cheyali?", expectedIncidents: ["INC_031", "INC_036", "INC_032"] },

  // 4. Family Duties, Siblings & Household Conflict (30)
  { id: "B350_091", family: "family_duties_conflict", lang: "en", question: "My father wants me to give up my inheritance to fulfill a promise he made.", expectedIncidents: ["INC_019", "INC_011", "INC_054"] },
  { id: "B350_092", family: "family_duties_conflict", lang: "te_script", question: "నాన్నగారి మాట నిలబెట్టడానికి నా స్వంత ఆశయాలను వదులుకోవాల్సి వచ్చింది.", expectedIncidents: ["INC_019", "INC_011", "INC_054"] },
  { id: "B350_093", family: "family_duties_conflict", lang: "en", question: "My aging parents rely solely on my paycheck while their medical expenses grow.", expectedIncidents: ["INC_011", "INC_019", "INC_053"] },
  { id: "B350_094", family: "family_duties_conflict", lang: "te_translit", question: "Amma aarogyam bagolekapovadam valla naa abroad offer ni vadilesi intlo unnanu.", expectedIncidents: ["INC_011", "INC_019", "INC_053"] },
  { id: "B350_095", family: "family_duties_conflict", lang: "en", question: "My brother and I have not spoken since a bitter dispute over household responsibilities.", expectedIncidents: ["INC_013", "INC_020", "INC_019"] },
  { id: "B350_096", family: "family_duties_conflict", lang: "te_script", question: "సోదరుల మధ్య ఆస్తి తగాదాలు వచ్చి ఇంట్లో ప్రశాంతత కరువైంది.", expectedIncidents: ["INC_013", "INC_020", "INC_014"] },
  { id: "B350_097", family: "family_duties_conflict", lang: "te_translit", question: "Annayyatho apardham valla maatalu aagipoyayi, malli ela kalisipovali?", expectedIncidents: ["INC_013", "INC_020"] },
  { id: "B350_098", family: "family_duties_conflict", lang: "en", question: "My sibling accused me of selfishness even though I acted to protect our family.", expectedIncidents: ["INC_013", "INC_020", "INC_053", "INC_019"] },
  { id: "B350_099", family: "family_duties_conflict", lang: "en", question: "I received property from a family decision that unfairly harmed my older brother.", expectedIncidents: ["INC_013", "INC_020", "INC_019"] },
  { id: "B350_100", family: "family_duties_conflict", lang: "te_script", question: "తల్లిదండ్రుల సేవ కోసం నా కెరీర్‌ను త్యాగం చేయడానికి సిద్ధమయ్యాను.", expectedIncidents: ["INC_011", "INC_019", "INC_053"] },
  { id: "B350_101", family: "family_duties_conflict", lang: "en", question: "Family members criticize me while ignoring all the quiet sacrifices I make for them.", expectedIncidents: ["INC_019", "INC_011", "INC_053"] },
  { id: "B350_102", family: "family_duties_conflict", lang: "te_translit", question: "Intlo andari kosam kashtapaduthunna kani evaru naa viluva gurthinchatledhu.", expectedIncidents: ["INC_019", "INC_011", "INC_053"] },
  { id: "B350_103", family: "family_duties_conflict", lang: "mixed", question: "Father wishes ki naa personal career goals ki madhya clash vasthondi.", expectedIncidents: ["INC_019", "INC_011", "INC_054"] },
  { id: "B350_104", family: "family_duties_conflict", lang: "en", question: "How do I care for my frail mother without losing my livelihood?", expectedIncidents: ["INC_011", "INC_019", "INC_053"] },
  { id: "B350_105", family: "family_duties_conflict", lang: "te_script", question: "కుటుంబ గౌరవం కోసం నేను చేసిన త్యాగాలను ఎవరూ అర్థం చేసుకోవడం లేదు.", expectedIncidents: ["INC_019", "INC_011", "INC_053"] },
  { id: "B350_106", family: "family_duties_conflict", lang: "en", question: "My stepmother treats me unfairly and pushes my father to favor her own son.", expectedIncidents: ["INC_019", "INC_011", "INC_013", "INC_039"] },
  { id: "B350_107", family: "family_duties_conflict", lang: "te_translit", question: "Nanna aarogyam kosam nenu naa ishtalanu pakkana pettanu.", expectedIncidents: ["INC_011", "INC_019", "INC_053"] },
  { id: "B350_108", family: "family_duties_conflict", lang: "en", question: "My older brother is sacrificing everything for us while relatives stay indifferent.", expectedIncidents: ["INC_013", "INC_020", "INC_019"] },
  { id: "B350_109", family: "family_duties_conflict", lang: "mixed", question: "Joint family lo roju chinna vishayalake godavalu jaruguthunnayi.", expectedIncidents: ["INC_013", "INC_019", "INC_020"] },
  { id: "B350_110", family: "family_duties_conflict", lang: "te_script", question: "అన్నదమ్ములు మళ్లీ ప్రేమతో కలిసి ఉండాలంటే ఏమి చేయాలి?", expectedIncidents: ["INC_013", "INC_020"] },
  { id: "B350_111", family: "family_duties_conflict", lang: "en", question: "I am torn between honoring my father's pledge and standing up for my sibling.", expectedIncidents: ["INC_019", "INC_013", "INC_011"] },
  { id: "B350_112", family: "family_duties_conflict", lang: "te_translit", question: "Peddavalla maata gouravinchi naa career decision marchukovala?", expectedIncidents: ["INC_019", "INC_011", "INC_054"] },
  { id: "B350_113", family: "family_duties_conflict", lang: "en", question: "My household expects me to shoulder every relative's financial burden alone.", expectedIncidents: ["INC_011", "INC_019", "INC_053"] },
  { id: "B350_114", family: "family_duties_conflict", lang: "te_script", question: "వృద్ధులైన తల్లిదండ్రులను వదిలి వేరే దేశానికి వెళ్ళడానికి మనసు ఒప్పుకోవడం లేదు.", expectedIncidents: ["INC_011", "INC_019", "INC_053"] },
  { id: "B350_115", family: "family_duties_conflict", lang: "en", question: "How can brothers preserve unity when outsiders sow jealousy between them?", expectedIncidents: ["INC_013", "INC_020", "INC_019"] },
  { id: "B350_116", family: "family_duties_conflict", lang: "en", question: "My brother is angry at an unfair family ruling; how do I calm him down?", expectedIncidents: ["INC_013", "INC_037", "INC_019"] },
  { id: "B350_117", family: "family_duties_conflict", lang: "te_script", question: "సవతి తల్లి వివక్ష చూపుతున్నా కుటుంబ శాంతి కోసం సహనంతో ఉండాలా?", expectedIncidents: ["INC_019", "INC_011", "INC_013"] },
  { id: "B350_118", family: "family_duties_conflict", lang: "mixed", question: "Family responsibilities and urgent work deadline rendu okkasari vachayi, em cheyali?", expectedIncidents: ["INC_011", "INC_019", "INC_053"] },
  { id: "B350_119", family: "family_duties_conflict", lang: "en", question: "How do I respect my parents when I strongly disagree with their life choice for me?", expectedIncidents: ["INC_019", "INC_011", "INC_054"] },
  { id: "B350_120", family: "family_duties_conflict", lang: "te_translit", question: "Kutumbam lo shanthi kosam nenu naa hakku ni vadulukovala?", expectedIncidents: ["INC_019", "INC_013", "INC_020"] },

  // 5. Marriage, Trust & Separation (30)
  { id: "B350_121", family: "marriage_trust_separation", lang: "en", question: "Work transfers forced my spouse and me to live apart, and the distance aches.", expectedIncidents: ["INC_020", "INC_022", "INC_016", "INC_062"] },
  { id: "B350_122", family: "marriage_trust_separation", lang: "te_script", question: "ఉద్యోగాల వల్ల భార్యాభర్తలం వేర్వేరు నగరాల్లో ఉండాల్సి రావడం బాధగా ఉంది.", expectedIncidents: ["INC_020", "INC_022", "INC_016", "INC_062"] },
  { id: "B350_123", family: "marriage_trust_separation", lang: "te_translit", question: "Pelli ayina kuda memu dooramga undalsi vasthondi, chala ontariga anipisthondi.", expectedIncidents: ["INC_020", "INC_022", "INC_016", "INC_062"] },
  { id: "B350_124", family: "marriage_trust_separation", lang: "en", question: "How do husband and wife heal their bond after hurtful rumors caused separation?", expectedIncidents: ["INC_022", "INC_020", "INC_016", "INC_062"] },
  { id: "B350_125", family: "marriage_trust_separation", lang: "en", question: "A heavy silence has settled between my spouse and me after last week's argument.", expectedIncidents: ["INC_022", "INC_020", "INC_016", "INC_062"] },
  { id: "B350_126", family: "marriage_trust_separation", lang: "te_script", question: "చిన్న అపార్థం వల్ల భార్యాభర్తల మధ్య దూరం పెరుగుతోంది, ఎలా సరిదిద్దుకోవాలి?", expectedIncidents: ["INC_022", "INC_020", "INC_016", "INC_062"] },
  { id: "B350_127", family: "marriage_trust_separation", lang: "mixed", question: "Long distance marriage lo trust and loyalty ni ela strong ga unchali?", expectedIncidents: ["INC_020", "INC_022", "INC_016", "INC_062"] },
  { id: "B350_128", family: "marriage_trust_separation", lang: "en", question: "Being separated from my family in another country makes every holiday painful.", expectedIncidents: ["INC_020", "INC_022", "INC_013", "INC_016"] },
  { id: "B350_129", family: "marriage_trust_separation", lang: "te_translit", question: "Family ki dooramga abroad lo undadam valla manasu chala bharamga undi.", expectedIncidents: ["INC_020", "INC_022", "INC_013"] },
  { id: "B350_130", family: "marriage_trust_separation", lang: "te_script", question: "కుటుంబానికి దూరంగా ఉంటుండటంతో ఒంటరితనం నన్ను కుంగదీస్తోంది.", expectedIncidents: ["INC_020", "INC_022", "INC_013"] },
  { id: "B350_131", family: "marriage_trust_separation", lang: "en", question: "My wife insists on joining me during a difficult financial relocation.", expectedIncidents: ["INC_016", "INC_062", "INC_019", "INC_020"] },
  { id: "B350_132", family: "marriage_trust_separation", lang: "en", question: "I mistrusted my spouse due to malicious gossip and now feel deep remorse.", expectedIncidents: ["INC_022", "INC_042", "INC_062"] },
  { id: "B350_133", family: "marriage_trust_separation", lang: "mixed", question: "Spouse tho daily misunderstandings valla intlo happiness lekunda poyindi.", expectedIncidents: ["INC_022", "INC_020", "INC_016", "INC_062"] },
  { id: "B350_134", family: "marriage_trust_separation", lang: "en", question: "How do I stay patient and devoted during a prolonged separation from my partner?", expectedIncidents: ["INC_020", "INC_022", "INC_016", "INC_062"] },
  { id: "B350_135", family: "marriage_trust_separation", lang: "te_script", question: "జీవిత భాగస్వామిపై నమ్మకం సన్నగిల్లినప్పుడు మళ్లీ దాన్ని ఎలా నిలబెట్టాలి?", expectedIncidents: ["INC_022", "INC_020", "INC_016", "INC_062"] },
  { id: "B350_136", family: "marriage_trust_separation", lang: "te_translit", question: "Bharya bhartala madhya chinna godava pedda dooram ga marakunda ela aapali?", expectedIncidents: ["INC_022", "INC_020", "INC_016", "INC_062"] },
  { id: "B350_137", family: "marriage_trust_separation", lang: "en", question: "Living apart from my spouse during a family emergency leaves me feeling helpless.", expectedIncidents: ["INC_020", "INC_022", "INC_016", "INC_062"] },
  { id: "B350_138", family: "marriage_trust_separation", lang: "mixed", question: "Overseas project valla family ki dooramga undalsi vasthondi, chala missing ga undi.", expectedIncidents: ["INC_020", "INC_022", "INC_013"] },
  { id: "B350_139", family: "marriage_trust_separation", lang: "en", question: "My husband refuses to talk after believing an outsider's false story about me.", expectedIncidents: ["INC_022", "INC_020", "INC_062"] },
  { id: "B350_140", family: "marriage_trust_separation", lang: "te_script", question: "చాలా కాలం విడిపోయి ఉన్న తర్వాత తిరిగి కలిసినప్పుడు మనసులోని బాధను ఎలా మర్చిపోవాలి?", expectedIncidents: ["INC_020", "INC_022", "INC_013"] },
  { id: "B350_141", family: "marriage_trust_separation", lang: "en", question: "What keeps a marriage strong when career demands keep partners in separate countries?", expectedIncidents: ["INC_020", "INC_022", "INC_016", "INC_062"] },
  { id: "B350_142", family: "marriage_trust_separation", lang: "te_translit", question: "Nammakam kolpoyina taruvatha bharya bhartalu malli kalisi undadam ela?", expectedIncidents: ["INC_022", "INC_020", "INC_062"] },
  { id: "B350_143", family: "marriage_trust_separation", lang: "en", question: "My spouse wants to stand by me through poverty rather than stay comfortable apart.", expectedIncidents: ["INC_016", "INC_062", "INC_020"] },
  { id: "B350_144", family: "marriage_trust_separation", lang: "te_script", question: "దూరంగా ఉన్నప్పుడు భాగస్వామి గురించి అనవసరమైన అనుమానాలు రాకుండా ఎలా ఉండాలి?", expectedIncidents: ["INC_020", "INC_022", "INC_062"] },
  { id: "B350_145", family: "marriage_trust_separation", lang: "mixed", question: "Marriage lo communication gap perigipothondi, relationship ni ela save cheyali?", expectedIncidents: ["INC_022", "INC_020", "INC_016", "INC_062"] },
  { id: "B350_146", family: "marriage_trust_separation", lang: "en", question: "How do I support my partner emotionally when we are separated by visa delays?", expectedIncidents: ["INC_020", "INC_022", "INC_016", "INC_062"] },
  { id: "B350_147", family: "marriage_trust_separation", lang: "te_translit", question: "Pelli taruvatha joint family lo adjust avvadam kashtamga undi.", expectedIncidents: ["INC_016", "INC_062", "INC_019", "INC_013"] },
  { id: "B350_148", family: "marriage_trust_separation", lang: "en", question: "I hurt my wife with harsh suspicion; how do I earn back her trust?", expectedIncidents: ["INC_022", "INC_062", "INC_042"] },
  { id: "B350_149", family: "marriage_trust_separation", lang: "te_script", question: "కష్టకాలంలో జీవిత భాగస్వామి తోడుగా నిలబడటం ఎంత ముఖ్యం?", expectedIncidents: ["INC_016", "INC_062", "INC_020"] },
  { id: "B350_150", family: "marriage_trust_separation", lang: "en", question: "Missing my home and spouse every evening makes it hard to focus on work.", expectedIncidents: ["INC_020", "INC_022", "INC_016"] },

  // 6. Fear, Courage & Self-Doubt (30)
  { id: "B350_151", family: "fear_self_doubt", lang: "en", question: "I am terrified of delivering the keynote address at tomorrow's summit.", expectedIncidents: ["INC_008", "INC_068", "INC_049", "INC_006"] },
  { id: "B350_152", family: "fear_self_doubt", lang: "te_translit", question: "Auditorium lo andari mundu matladalante naa gunde vegamga kottukuntundi.", expectedIncidents: ["INC_008", "INC_068", "INC_049", "INC_006"] },
  { id: "B350_153", family: "fear_self_doubt", lang: "te_script", question: "సభలో మాట్లాడాలంటేనే భయంతో నా మాటలు తడబడుతున్నాయి.", expectedIncidents: ["INC_008", "INC_068", "INC_049", "INC_006"] },
  { id: "B350_154", family: "fear_self_doubt", lang: "en", question: "Everyone trusts me with a huge responsibility, yet I secretly feel unqualified.", expectedIncidents: ["INC_008", "INC_068", "INC_049", "INC_006"] },
  { id: "B350_155", family: "fear_self_doubt", lang: "mixed", question: "Board meeting lo presentation ivvalante self-doubt tho hands shake avuthunnayi.", expectedIncidents: ["INC_008", "INC_068", "INC_049", "INC_006"] },
  { id: "B350_156", family: "fear_self_doubt", lang: "en", question: "I hesitate to step forward whenever a task looks bigger than my past wins.", expectedIncidents: ["INC_008", "INC_068", "INC_049", "INC_006"] },
  { id: "B350_157", family: "fear_self_doubt", lang: "te_script", question: "నా శక్తిపై నాకే నమ్మకం లేక మంచి అవకాశాలను వదులుకుంటున్నాను.", expectedIncidents: ["INC_008", "INC_068", "INC_049", "INC_006"] },
  { id: "B350_158", family: "fear_self_doubt", lang: "te_translit", question: "Inta pedda responsibility nenu cheyagalano ledo ani bhayam ga undi.", expectedIncidents: ["INC_008", "INC_068", "INC_049", "INC_006"] },
  { id: "B350_159", family: "fear_self_doubt", lang: "en", question: "How do I find inner courage when facing a rival far stronger than me?", expectedIncidents: ["INC_008", "INC_068", "INC_049", "INC_070", "INC_006"] },
  { id: "B350_160", family: "fear_self_doubt", lang: "en", question: "Impostor feelings stop me from speaking up in senior engineering reviews.", expectedIncidents: ["INC_008", "INC_068", "INC_049", "INC_006"] },
  { id: "B350_161", family: "fear_self_doubt", lang: "mixed", question: "New clients mundu English lo matladalante hesitation vachi silent ga untunnanu.", expectedIncidents: ["INC_008", "INC_068", "INC_049", "INC_006"] },
  { id: "B350_162", family: "fear_self_doubt", lang: "te_script", question: "పెద్ద బాధ్యత తీసుకోవాలంటేనే నాలో ఆత్మవిశ్వాసం లోపిస్తోంది.", expectedIncidents: ["INC_008", "INC_068", "INC_049", "INC_006"] },
  { id: "B350_163", family: "fear_self_doubt", lang: "en", question: "I constantly fear that colleagues will realize I do not belong in this role.", expectedIncidents: ["INC_008", "INC_068", "INC_049", "INC_006"] },
  { id: "B350_164", family: "fear_self_doubt", lang: "te_translit", question: "Stage fear valla naa talent ni bayata pettalekapothunnanu.", expectedIncidents: ["INC_008", "INC_068", "INC_049", "INC_006"] },
  { id: "B350_165", family: "fear_self_doubt", lang: "en", question: "How do I calm my shaking voice before pitching to a packed room?", expectedIncidents: ["INC_008", "INC_068", "INC_049", "INC_006"] },
  { id: "B350_166", family: "fear_self_doubt", lang: "te_script", question: "నాలోని భయాన్ని జయించి ధైర్యంగా ముందుకు వెళ్లడం ఎలా?", expectedIncidents: ["INC_008", "INC_068", "INC_049", "INC_006"] },
  { id: "B350_167", family: "fear_self_doubt", lang: "en", question: "I forget my own capabilities until a mentor reminds me of my past resilience.", expectedIncidents: ["INC_008", "INC_068", "INC_049", "INC_006"] },
  { id: "B350_168", family: "fear_self_doubt", lang: "mixed", question: "Public speaking bhayam valla promotion opportunities miss avuthunnayi.", expectedIncidents: ["INC_008", "INC_068", "INC_049", "INC_006"] },
  { id: "B350_169", family: "fear_self_doubt", lang: "te_translit", question: "Aatmasthairyam leka chinna nirnayam kuda teesukolekapothunnanu.", expectedIncidents: ["INC_008", "INC_068", "INC_049", "INC_006"] },
  { id: "B350_170", family: "fear_self_doubt", lang: "en", question: "Fear of embarrassing myself keeps me quiet even when I know the right answer.", expectedIncidents: ["INC_008", "INC_068", "INC_049", "INC_006"] },
  { id: "B350_171", family: "fear_self_doubt", lang: "en", question: "Standing before an intimidating panel makes me doubt everything I prepared.", expectedIncidents: ["INC_008", "INC_068", "INC_049", "INC_006"] },
  { id: "B350_172", family: "fear_self_doubt", lang: "te_script", question: "సవాలు పెద్దదిగా కనిపించినప్పుడల్లా వెనకడుగు వేయాలనిపిస్తోంది.", expectedIncidents: ["INC_008", "INC_068", "INC_049", "INC_006"] },
  { id: "B350_173", family: "fear_self_doubt", lang: "en", question: "How do I awaken inner strength when fear paralyzes my judgment?", expectedIncidents: ["INC_008", "INC_068", "INC_049", "INC_006"] },
  { id: "B350_174", family: "fear_self_doubt", lang: "mixed", question: "Team lead role accept cheyadaniki self-confidence saripovatledhu.", expectedIncidents: ["INC_008", "INC_068", "INC_049", "INC_006"] },
  { id: "B350_175", family: "fear_self_doubt", lang: "te_translit", question: "Kotha project mundu naaku nene takkuva ga anipisthunnanu.", expectedIncidents: ["INC_008", "INC_068", "INC_049", "INC_006"] },
  { id: "B350_176", family: "fear_self_doubt", lang: "en", question: "My palms sweat and my throat dries up whenever I present to executives.", expectedIncidents: ["INC_008", "INC_068", "INC_049", "INC_006"] },
  { id: "B350_177", family: "fear_self_doubt", lang: "te_script", question: "నేను ఈ బాధ్యతకు అర్హుడినేనా అనే సందేహం నన్ను వేధిస్తోంది.", expectedIncidents: ["INC_008", "INC_068", "INC_049", "INC_006"] },
  { id: "B350_178", family: "fear_self_doubt", lang: "en", question: "Why do I feel small and incapable despite years of hard-earned skill?", expectedIncidents: ["INC_008", "INC_068", "INC_049", "INC_006"] },
  { id: "B350_179", family: "fear_self_doubt", lang: "mixed", question: "Interview panel mundu matladalante voice freeze avuthondi.", expectedIncidents: ["INC_008", "INC_068", "INC_049", "INC_006"] },
  { id: "B350_180", family: "fear_self_doubt", lang: "te_translit", question: "Bhayam valla manchi avakasalu cheyi jaaripothunnayi, dhairyam ela ravali?", expectedIncidents: ["INC_008", "INC_068", "INC_049", "INC_006"] },

  // 7. Betrayal, Rumors & False Accusation (30)
  { id: "B350_181", family: "betrayal_false_blame", lang: "en", question: "A friend I trusted with my confidential plans sold them to a competitor.", expectedIncidents: ["INC_028", "INC_024", "INC_014", "INC_025"] },
  { id: "B350_182", family: "betrayal_false_blame", lang: "te_script", question: "నేను నమ్మిన స్నేహితుడే నా రహస్యాలను శత్రువులకు చేరవేశాడు.", expectedIncidents: ["INC_028", "INC_024", "INC_014", "INC_025"] },
  { id: "B350_183", family: "betrayal_false_blame", lang: "te_translit", question: "Chala nammakam unna friend nannu venuka nundi mosam chesadu.", expectedIncidents: ["INC_028", "INC_024", "INC_014", "INC_025"] },
  { id: "B350_184", family: "betrayal_false_blame", lang: "en", question: "Someone I stood by for years is now spreading ugly lies about my character.", expectedIncidents: ["INC_028", "INC_024", "INC_022"] },
  { id: "B350_185", family: "betrayal_false_blame", lang: "mixed", question: "Office lo colleague naa meedha false rumors spread chesthunnadu.", expectedIncidents: ["INC_028", "INC_024", "INC_014", "INC_022"] },
  { id: "B350_186", family: "betrayal_false_blame", lang: "en", question: "I was blamed for a budget error that another manager intentionally covered up.", expectedIncidents: ["INC_028", "INC_024", "INC_014"] },
  { id: "B350_187", family: "betrayal_false_blame", lang: "te_script", question: "నేను చేయని నేరాన్ని నాపై మోపి అందరి ముందు అవమానించారు.", expectedIncidents: ["INC_028", "INC_024", "INC_022"] },
  { id: "B350_188", family: "betrayal_false_blame", lang: "te_translit", question: "Bandhuvulu maa kutumbam meedha abaddapu matalu pracharam chesthunnaru.", expectedIncidents: ["INC_028", "INC_024", "INC_022"] },
  { id: "B350_189", family: "betrayal_false_blame", lang: "en", question: "How do I spot flattering people whose real motive is to deceive me?", expectedIncidents: ["INC_028", "INC_024", "INC_025"] },
  { id: "B350_190", family: "betrayal_false_blame", lang: "en", question: "My co-founder secretly emptied our joint company funds and disappeared.", expectedIncidents: ["INC_028", "INC_024", "INC_014"] },
  { id: "B350_191", family: "betrayal_false_blame", lang: "mixed", question: "Team politics lo innocent ga unna nannu scapegoat chesi blame vesaru.", expectedIncidents: ["INC_028", "INC_024", "INC_014"] },
  { id: "B350_192", family: "betrayal_false_blame", lang: "te_script", question: "మంచిగా నటిస్తూ మోసం చేసే వారిని ఎలా గుర్తించాలి?", expectedIncidents: ["INC_028", "INC_024", "INC_025"] },
  { id: "B350_193", family: "betrayal_false_blame", lang: "en", question: "Malicious workplace gossip has made colleagues avoid me without reason.", expectedIncidents: ["INC_028", "INC_024", "INC_022"] },
  { id: "B350_194", family: "betrayal_false_blame", lang: "te_translit", question: "Nenu cheyani thappuki nannu doshi ga nilabettaru, chala badha ga undi.", expectedIncidents: ["INC_028", "INC_024", "INC_022"] },
  { id: "B350_195", family: "betrayal_false_blame", lang: "en", question: "Being betrayed by my closest confidant makes me terrified to trust anyone again.", expectedIncidents: ["INC_028", "INC_024", "INC_014"] },
  { id: "B350_196", family: "betrayal_false_blame", lang: "te_script", question: "నమ్మిన వారే వెన్నుపోటు పొడిచారు, ఇక ఎవరిని నమ్మాలి?", expectedIncidents: ["INC_028", "INC_024", "INC_014"] },
  { id: "B350_197", family: "betrayal_false_blame", lang: "en", question: "A relative speaks sweetly to my face while poisoning others behind my back.", expectedIncidents: ["INC_028", "INC_024", "INC_025"] },
  { id: "B350_198", family: "betrayal_false_blame", lang: "mixed", question: "Fake promises ichi nannu mosam chesina friend ni ela deal cheyali?", expectedIncidents: ["INC_028", "INC_024", "INC_014"] },
  { id: "B350_199", family: "betrayal_false_blame", lang: "en", question: "How do I protect my dignity when false accusations travel faster than truth?", expectedIncidents: ["INC_028", "INC_024", "INC_022"] },
  { id: "B350_200", family: "betrayal_false_blame", lang: "te_translit", question: "Sneham peru tho daggariki vachi naa career ni padu chesaru.", expectedIncidents: ["INC_028", "INC_024", "INC_014"] },
  { id: "B350_201", family: "betrayal_false_blame", lang: "en", question: "A close ally broke a sacred promise just when I needed them most.", expectedIncidents: ["INC_028", "INC_024", "INC_022", "INC_027"] },
  { id: "B350_202", family: "betrayal_false_blame", lang: "te_script", question: "నేను సహాయం చేసిన వారే నా గురించి చెడుగా ప్రచారం చేస్తున్నారు.", expectedIncidents: ["INC_028", "INC_024", "INC_022"] },
  { id: "B350_203", family: "betrayal_false_blame", lang: "en", question: "How do you discern genuine loyalty from deceptive charm?", expectedIncidents: ["INC_028", "INC_024", "INC_025"] },
  { id: "B350_204", family: "betrayal_false_blame", lang: "mixed", question: "Partner business lo cheat chesadu, trust poorthiga poyindi.", expectedIncidents: ["INC_028", "INC_024", "INC_014"] },
  { id: "B350_205", family: "betrayal_false_blame", lang: "te_translit", question: "Nammaka droham chesina vaalla meedha kopam tho manasu aagipothondi.", expectedIncidents: ["INC_028", "INC_024", "INC_014"] },
  { id: "B350_206", family: "betrayal_false_blame", lang: "en", question: "Someone framed me for a policy violation I warned them against.", expectedIncidents: ["INC_028", "INC_024", "INC_014"] },
  { id: "B350_207", family: "betrayal_false_blame", lang: "te_script", question: "రహస్యంగా నాకు హాని చేయాలని చూస్తున్న మిత్రుడిని ఎలా ఎదుర్కోవాలి?", expectedIncidents: ["INC_028", "INC_024", "INC_025"] },
  { id: "B350_208", family: "betrayal_false_blame", lang: "en", question: "I feel foolish for trusting a manipulator's sweet words.", expectedIncidents: ["INC_028", "INC_024", "INC_025"] },
  { id: "B350_209", family: "betrayal_false_blame", lang: "mixed", question: "Close friend naa personal secrets ni social media lo leak chesadu.", expectedIncidents: ["INC_028", "INC_024", "INC_014"] },
  { id: "B350_210", family: "betrayal_false_blame", lang: "en", question: "When a trusted friend turns against you, how do you respond without losing your values?", expectedIncidents: ["INC_028", "INC_024", "INC_022"] },

  // 8. Anger, Ego & Forgiveness (30)
  { id: "B350_211", family: "anger_forgiveness", lang: "en", question: "My explosive temper keeps hurting the loved ones I want to protect.", expectedIncidents: ["INC_042", "INC_033", "INC_067", "INC_037"] },
  { id: "B350_212", family: "anger_forgiveness", lang: "te_script", question: "కోపంలో నేను మాట్లాడే కఠినమైన మాటల వల్ల సంబంధాలు దెబ్బతింటున్నాయి.", expectedIncidents: ["INC_042", "INC_033", "INC_067", "INC_037"] },
  { id: "B350_213", family: "anger_forgiveness", lang: "te_translit", question: "Chinna vishayanike kopam vachi intlo andari meedha arusthunnanu.", expectedIncidents: ["INC_042", "INC_033", "INC_067", "INC_037"] },
  { id: "B350_214", family: "anger_forgiveness", lang: "en", question: "I was mocked in front of peers and cannot let go of the resentment.", expectedIncidents: ["INC_042", "INC_067", "INC_033", "INC_037"] },
  { id: "B350_215", family: "anger_forgiveness", lang: "te_script", question: "నన్ను బాధపెట్టిన వారిని క్షమించలేక మనసులో ద్వేషం పెంచుకుంటున్నాను.", expectedIncidents: ["INC_042", "INC_067", "INC_033"] },
  { id: "B350_216", family: "anger_forgiveness", lang: "te_translit", question: "Nannu avamaninchina vaallani kshaminchalekapothunnanu, shanthi ledhu.", expectedIncidents: ["INC_042", "INC_067", "INC_033"] },
  { id: "B350_217", family: "anger_forgiveness", lang: "mixed", question: "Anger control chesukoleka office lo andaritho arguments paduthunnanu.", expectedIncidents: ["INC_042", "INC_033", "INC_067"] },
  { id: "B350_218", family: "anger_forgiveness", lang: "en", question: "A former enemy sincerely asks for forgiveness; should I let go of the past?", expectedIncidents: ["INC_067", "INC_042", "INC_033", "INC_021"] },
  { id: "B350_219", family: "anger_forgiveness", lang: "en", question: "Carrying bitter grudges for years is poisoning my daily peace.", expectedIncidents: ["INC_042", "INC_067", "INC_033"] },
  { id: "B350_220", family: "anger_forgiveness", lang: "te_script", question: "కోపాన్ని, పగను వదిలిపెట్టి ప్రశాంతంగా ఉండటం ఎలా?", expectedIncidents: ["INC_042", "INC_067", "INC_033"] },
  { id: "B350_221", family: "anger_forgiveness", lang: "en", question: "How do I keep my dignity when someone publicly insults me to provoke a fight?", expectedIncidents: ["INC_042", "INC_033", "INC_067", "EVT_BALA_076"] },
  { id: "B350_222", family: "anger_forgiveness", lang: "te_translit", question: "Paatha godavalu marchipoyi kotha ga matladadam ela start cheyali?", expectedIncidents: ["INC_042", "INC_067", "INC_033"] },
  { id: "B350_223", family: "anger_forgiveness", lang: "en", question: "My ego stops me from saying sorry even when I know I was wrong.", expectedIncidents: ["INC_033", "INC_042", "INC_067", "INC_038"] },
  { id: "B350_224", family: "anger_forgiveness", lang: "mixed", question: "Meeting lo insult chesaru ani kopam tho rash decision teesukovalani undi.", expectedIncidents: ["INC_042", "INC_033", "INC_067"] },
  { id: "B350_225", family: "anger_forgiveness", lang: "te_script", question: "నా అహంకారం వల్ల మంచి మిత్రులను దూరం చేసుకుంటున్నాను.", expectedIncidents: ["INC_033", "INC_042", "INC_067", "INC_038"] },
  { id: "B350_226", family: "anger_forgiveness", lang: "en", question: "Replaying old insults in my head keeps me angry all day long.", expectedIncidents: ["INC_042", "INC_067", "INC_033"] },
  { id: "B350_227", family: "anger_forgiveness", lang: "te_translit", question: "Kopam vachinappudu harsh ga matladakunda nannu nenu ela aapukovali?", expectedIncidents: ["INC_042", "INC_033", "INC_067"] },
  { id: "B350_228", family: "anger_forgiveness", lang: "en", question: "Why does forgiving someone who hurt me feel so unfair?", expectedIncidents: ["INC_067", "INC_042", "INC_033"] },
  { id: "B350_229", family: "anger_forgiveness", lang: "te_script", question: "క్షమాపణ కోరిన శత్రువును కూడా ఆదరించడం ధర్మమా?", expectedIncidents: ["INC_067", "INC_042", "INC_033", "INC_021"] },
  { id: "B350_230", family: "anger_forgiveness", lang: "en", question: "I shouted in anger and deeply wounded my sibling; how do I make peace?", expectedIncidents: ["INC_042", "INC_033", "INC_067", "INC_037"] },
  { id: "B350_231", family: "anger_forgiveness", lang: "en", question: "How do I overcome pride when others praise me too much?", expectedIncidents: ["INC_033", "INC_038", "INC_042"] },
  { id: "B350_232", family: "anger_forgiveness", lang: "te_script", question: "అన్యాయం జరిగినప్పుడు కోపాన్ని అదుపులో ఉంచుకోవడం ఎలా?", expectedIncidents: ["INC_042", "INC_033", "INC_037"] },
  { id: "B350_233", family: "anger_forgiveness", lang: "mixed", question: "Ego pakkana petti apology cheppadam valla manam takkuva avuthama?", expectedIncidents: ["INC_033", "INC_042", "INC_067"] },
  { id: "B350_234", family: "anger_forgiveness", lang: "en", question: "Someone humiliated me in front of my family; how do I respond with restraint?", expectedIncidents: ["INC_042", "INC_033", "INC_067"] },
  { id: "B350_235", family: "anger_forgiveness", lang: "te_translit", question: "Kopam valla naa manashanthi pothondi, control chesukovadam ela?", expectedIncidents: ["INC_042", "INC_033", "INC_067"] },
  { id: "B350_236", family: "anger_forgiveness", lang: "en", question: "How do I release bitterness toward a relative who never apologized?", expectedIncidents: ["INC_042", "INC_067", "INC_033"] },
  { id: "B350_237", family: "anger_forgiveness", lang: "te_script", question: "గర్వం మనిషిని ఎలా పతనం చేస్తుంది, దాన్ని ఎలా జయించాలి?", expectedIncidents: ["INC_033", "INC_038", "INC_042"] },
  { id: "B350_238", family: "anger_forgiveness", lang: "en", question: "When fury clouds my thinking, what helps me choose wise restraint?", expectedIncidents: ["INC_042", "INC_037", "INC_033"] },
  { id: "B350_239", family: "anger_forgiveness", lang: "mixed", question: "Forgiveness and reconciliation ki madhya balance ela cheyali?", expectedIncidents: ["INC_067", "INC_042", "INC_033"] },
  { id: "B350_240", family: "anger_forgiveness", lang: "te_translit", question: "Avamanam jarigina taruvatha kuda santamga undadam ela saadhyam?", expectedIncidents: ["INC_042", "INC_033", "INC_067"] },

  // 9. Grief, Financial Stress & Overthinking Anxiety (30)
  { id: "B350_241", family: "grief_stress_anxiety", lang: "en", question: "Growing household debts keep me awake wondering how to pay next month's rent.", expectedIncidents: ["INC_011", "INC_053", "INC_055"] },
  { id: "B350_242", family: "grief_stress_anxiety", lang: "te_script", question: "అప్పుల భారం పెరిగిపోయి కుటుంబ పోషణ చాలా కష్టంగా మారింది.", expectedIncidents: ["INC_011", "INC_053", "INC_055"] },
  { id: "B350_243", family: "grief_stress_anxiety", lang: "te_translit", question: "Appulu teerchaleka intlo roju aarthika ibbandulu paduthunnam.", expectedIncidents: ["INC_011", "INC_053", "INC_055"] },
  { id: "B350_244", family: "grief_stress_anxiety", lang: "en", question: "Since my father passed away, the weight of every decision feels crushing.", expectedIncidents: ["INC_010", "INC_043", "INC_045"] },
  { id: "B350_245", family: "grief_stress_anxiety", lang: "te_script", question: "అమ్మ మరణించినప్పటి నుండి ఇంటి వాతావరణం శూన్యంగా అనిపిస్తోంది.", expectedIncidents: ["INC_010", "INC_043", "INC_045"] },
  { id: "B350_246", family: "grief_stress_anxiety", lang: "te_translit", question: "Nanna chanipoyaka naa manasu eppudu badha tho nindi pothondi.", expectedIncidents: ["INC_010", "INC_043", "INC_045"] },
  { id: "B350_247", family: "grief_stress_anxiety", lang: "en", question: "I stay up until 3 AM imagining every possible disaster in my future.", expectedIncidents: ["INC_043", "INC_045", "INC_010"] },
  { id: "B350_248", family: "grief_stress_anxiety", lang: "te_script", question: "రాత్రిళ్లు నిద్ర పట్టకుండా భవిష్యత్తు గురించి అతిగా ఆలోచిస్తున్నాను.", expectedIncidents: ["INC_043", "INC_045", "INC_010"] },
  { id: "B350_249", family: "grief_stress_anxiety", lang: "te_translit", question: "Ratri antha future gurinchi alochisthu nidra lekunda gaduputhunnanu.", expectedIncidents: ["INC_043", "INC_045", "INC_010"] },
  { id: "B350_250", family: "grief_stress_anxiety", lang: "mixed", question: "House EMI and hospital bills valla severe financial stress lo unnanu.", expectedIncidents: ["INC_011", "INC_053", "INC_055"] },
  { id: "B350_251", family: "grief_stress_anxiety", lang: "en", question: "My mind keeps replaying old regrets and stealing my energy for today.", expectedIncidents: ["INC_043", "INC_045", "INC_010"] },
  { id: "B350_252", family: "grief_stress_anxiety", lang: "en", question: "Sudden medical expenses wiped out our family savings; how do we endure?", expectedIncidents: ["INC_011", "INC_053", "INC_055"] },
  { id: "B350_253", family: "grief_stress_anxiety", lang: "te_script", question: "వరుస కష్టాలు రావడంతో మనసు పూర్తిగా కుంగిపోతోంది.", expectedIncidents: ["INC_010", "INC_043", "INC_045"] },
  { id: "B350_254", family: "grief_stress_anxiety", lang: "en", question: "How do I carry on with my duties while grieving a deep personal loss?", expectedIncidents: ["INC_010", "INC_043", "INC_045"] },
  { id: "B350_255", family: "grief_stress_anxiety", lang: "mixed", question: "Overthinking ekkuva ayyi present work meedha concentrate cheyalekapothunnanu.", expectedIncidents: ["INC_043", "INC_045", "INC_010"] },
  { id: "B350_256", family: "grief_stress_anxiety", lang: "en", question: "Relentless work burnout has left me too exhausted to care about anything.", expectedIncidents: ["INC_049", "INC_045", "INC_002", "INC_008"] },
  { id: "B350_257", family: "grief_stress_anxiety", lang: "te_translit", question: "Roju work pressure valla chala alasipoyanu, mental peace ledhu.", expectedIncidents: ["INC_049", "INC_045", "INC_002"] },
  { id: "B350_258", family: "grief_stress_anxiety", lang: "te_script", question: "నిరంతర మానసిక ఒత్తిడి వల్ల అలసట, నిరాశ పెరిగిపోతున్నాయి.", expectedIncidents: ["INC_049", "INC_045", "INC_043"] },
  { id: "B350_259", family: "grief_stress_anxiety", lang: "en", question: "Remorse over a past mistake haunts me even though I already made amends.", expectedIncidents: ["INC_042", "INC_033", "INC_045", "INC_060", "INC_043"] },
  { id: "B350_260", family: "grief_stress_anxiety", lang: "en", question: "Business bankruptcy forced us to downsize everything; how do we rebuild?", expectedIncidents: ["INC_055", "INC_011", "INC_053", "INC_045"] },
  { id: "B350_261", family: "grief_stress_anxiety", lang: "te_translit", question: "Future lo emavuthundo ani pade pade bhayam vesthondi.", expectedIncidents: ["INC_043", "INC_045", "INC_010"] },
  { id: "B350_262", family: "grief_stress_anxiety", lang: "mixed", question: "Grandmother passed away ayina badha nundi bayataki ralekapothunnanu.", expectedIncidents: ["INC_010", "INC_043", "INC_045"] },
  { id: "B350_263", family: "grief_stress_anxiety", lang: "en", question: "Why do I keep catastrophizing small setbacks into permanent disasters?", expectedIncidents: ["INC_043", "INC_045", "INC_010"] },
  { id: "B350_264", family: "grief_stress_anxiety", lang: "te_script", question: "ఆర్థిక ఇబ్బందులు ఎదురైనప్పుడు కుటుంబంలో ధైర్యం ఎలా నింపాలి?", expectedIncidents: ["INC_011", "INC_053", "INC_055"] },
  { id: "B350_265", family: "grief_stress_anxiety", lang: "en", question: "Carrying everyone else's burdens alone has drained my last bit of strength.", expectedIncidents: ["INC_049", "INC_045", "INC_011"] },
  { id: "B350_266", family: "grief_stress_anxiety", lang: "en", question: "How do I stop worrying about outcomes that are completely outside my control?", expectedIncidents: ["INC_043", "INC_045", "INC_010"] },
  { id: "B350_267", family: "grief_stress_anxiety", lang: "te_script", question: "ప్రియమైన వారిని కోల్పోయిన దుఃఖాన్ని తట్టుకుని ముందుకు సాగడం ఎలా?", expectedIncidents: ["INC_010", "INC_043", "INC_045"] },
  { id: "B350_268", family: "grief_stress_anxiety", lang: "mixed", question: "Single salary tho family expenses anni manage cheyadam chala bharam ga undi.", expectedIncidents: ["INC_011", "INC_053", "INC_055"] },
  { id: "B350_269", family: "grief_stress_anxiety", lang: "en", question: "Guilt over an old wrong keeps me from forgiving myself and moving forward.", expectedIncidents: ["INC_043", "INC_042", "INC_060", "INC_045"] },
  { id: "B350_270", family: "grief_stress_anxiety", lang: "te_translit", question: "Manasu nilakada ga lekunda pade pade chinna vishayalake bhayam vesthondi.", expectedIncidents: ["INC_043", "INC_045", "INC_010"] },

  // 10. Perseverance, Repeated Failure & Dharma (30)
  { id: "B350_271", family: "perseverance_dharma", lang: "en", question: "Three startups I launched failed, and I am ready to abandon my dream.", expectedIncidents: ["INC_002", "INC_004", "INC_048", "INC_070"] },
  { id: "B350_272", family: "perseverance_dharma", lang: "te_script", question: "వరుస ఓటముల వల్ల నా ఆత్మవిశ్వాసం నశించి ప్రయత్నం వదిలేయాలనిపిస్తోంది.", expectedIncidents: ["INC_002", "INC_004", "INC_048", "INC_070"] },
  { id: "B350_273", family: "perseverance_dharma", lang: "te_translit", question: "Enni prayathnalu chesina phalitam ravatledhu, inka aapeyali anipisthondi.", expectedIncidents: ["INC_002", "INC_004", "INC_048", "INC_070"] },
  { id: "B350_274", family: "perseverance_dharma", lang: "en", question: "How do I stay honest when unethical shortcuts seem to bring fast success?", expectedIncidents: ["INC_031", "INC_019", "INC_004", "INC_057", "INC_056"] },
  { id: "B350_275", family: "perseverance_dharma", lang: "mixed", question: "Repeated attempts lo fail ayyanu kani malli start cheyadaniki strength ledu.", expectedIncidents: ["INC_002", "INC_004", "INC_048", "INC_070"] },
  { id: "B350_276", family: "perseverance_dharma", lang: "en", question: "Losing the finals after years of daily training shattered my resolve.", expectedIncidents: ["INC_002", "INC_004", "INC_048", "INC_070"] },
  { id: "B350_277", family: "perseverance_dharma", lang: "te_script", question: "సత్యం, నిజాయితీతో నడిస్తే కష్టాలు ఎందుకు వస్తున్నాయి?", expectedIncidents: ["INC_031", "INC_019", "INC_004", "INC_057", "INC_056"] },
  { id: "B350_278", family: "perseverance_dharma", lang: "en", question: "My boss hinted I should falsify safety records to win a bonus; what should I do?", expectedIncidents: ["INC_031", "INC_019", "INC_036", "INC_057", "INC_056"] },
  { id: "B350_279", family: "perseverance_dharma", lang: "te_translit", question: "Andaru abaddalu cheppi munduku velthunnaru, nenu nyayam ga undadam valla venakapaddanu.", expectedIncidents: ["INC_031", "INC_019", "INC_004", "INC_057"] },
  { id: "B350_280", family: "perseverance_dharma", lang: "en", question: "Every effort I make hits a wall; where do I find strength to keep going?", expectedIncidents: ["INC_002", "INC_004", "INC_048", "INC_070"] },
  { id: "B350_281", family: "perseverance_dharma", lang: "te_script", question: "ఎన్ని అవరోధాలు ఎదురైనా ధర్మ మార్గాన్ని విడిచిపెట్టకుండా ఎలా ఉండాలి?", expectedIncidents: ["INC_019", "INC_031", "INC_054", "INC_057"] },
  { id: "B350_282", family: "perseverance_dharma", lang: "mixed", question: "Years of hard work waste ayyayi, zero nundi rebuild cheyalante bhayam ga undi.", expectedIncidents: ["INC_002", "INC_004", "INC_048", "INC_070"] },
  { id: "B350_283", family: "perseverance_dharma", lang: "en", question: "Honoring my promise cost me a major financial opportunity; how do I stay at peace?", expectedIncidents: ["INC_019", "INC_054", "INC_031", "INC_057"] },
  { id: "B350_284", family: "perseverance_dharma", lang: "te_translit", question: "Ootami vachinappudu krungipokunda malli prayathnam ela modalu pettali?", expectedIncidents: ["INC_002", "INC_004", "INC_048", "INC_070"] },
  { id: "B350_285", family: "perseverance_dharma", lang: "en", question: "Why does choosing integrity often feel harder than taking the easy lie?", expectedIncidents: ["INC_019", "INC_031", "INC_054", "INC_056", "INC_057"] },
  { id: "B350_286", family: "perseverance_dharma", lang: "te_script", question: "ఫలితం ఆలస్యమైనా నిరాశ చెందకుండా కృషిని కొనసాగించడం ఎలా?", expectedIncidents: ["INC_002", "INC_004", "INC_048", "INC_070"] },
  { id: "B350_287", family: "perseverance_dharma", lang: "en", question: "I pledged to support a friend's project even though it now hurts my own schedule.", expectedIncidents: ["INC_019", "INC_054", "INC_031", "INC_053"] },
  { id: "B350_288", family: "perseverance_dharma", lang: "mixed", question: "Repeated failures taruvata self-belief ni malli ela build chesukovali?", expectedIncidents: ["INC_002", "INC_004", "INC_048", "INC_070"] },
  { id: "B350_289", family: "perseverance_dharma", lang: "en", question: "Colleagues laugh at me for refusing to bend ethics for a quick promotion.", expectedIncidents: ["INC_019", "INC_031", "INC_054", "INC_057"] },
  { id: "B350_290", family: "perseverance_dharma", lang: "te_translit", question: "Ichina maata nilabettukovadaniki entha kashtamaina bharinchali kadha?", expectedIncidents: ["INC_019", "INC_054", "INC_031"] },
  { id: "B350_291", family: "perseverance_dharma", lang: "en", question: "I wake up early to study, yet get distracted by my phone for hours; how do I build discipline?", expectedIncidents: ["INC_044", "INC_047", "INC_049", "INC_050"] },
  { id: "B350_292", family: "perseverance_dharma", lang: "te_script", question: "మనసును నిగ్రహించుకుని రోజువారీ లక్ష్యాలపై క్రమశిక్షణతో ఎలా ఉండాలి?", expectedIncidents: ["INC_044", "INC_047", "INC_049", "INC_069"] },
  { id: "B350_293", family: "perseverance_dharma", lang: "en", question: "Should I report a friend's fraud at work or stay silent out of loyalty?", expectedIncidents: ["INC_056", "INC_057", "INC_031", "INC_067"] },
  { id: "B350_294", family: "perseverance_dharma", lang: "mixed", question: "Daily study routine follow avvalekapothunnanu, distraction ekkuva undi.", expectedIncidents: ["INC_044", "INC_047", "INC_049", "INC_050"] },
  { id: "B350_295", family: "perseverance_dharma", lang: "en", question: "After failing twice, I am tempted to quit rather than risk a third humiliation.", expectedIncidents: ["INC_002", "INC_004", "INC_048", "INC_070"] },
  { id: "B350_296", family: "perseverance_dharma", lang: "te_translit", question: "Satyam cheppadam valla loss vastunna dharma margam lo undadam ela?", expectedIncidents: ["INC_019", "INC_031", "INC_054", "INC_057"] },
  { id: "B350_297", family: "perseverance_dharma", lang: "en", question: "How do I resist tempting distractions when working toward a long-term goal?", expectedIncidents: ["INC_063", "INC_069", "INC_044", "INC_049"] },
  { id: "B350_298", family: "perseverance_dharma", lang: "te_script", question: "ఇచ్చిన మాటను కాపాడుకోవడానికి వ్యక్తిగత సుఖాలను వదులుకోవడం సరైనదేనా?", expectedIncidents: ["INC_019", "INC_054", "INC_031"] },
  { id: "B350_299", family: "perseverance_dharma", lang: "en", question: "How do I stay patient and persistent when results take years to appear?", expectedIncidents: ["INC_002", "INC_004", "INC_048", "INC_070", "INC_049"] },
  { id: "B350_300", family: "perseverance_dharma", lang: "mixed", question: "Moral dilemma lo unnanu, right decision teesukovadaniki courage ela techukovali?", expectedIncidents: ["INC_056", "INC_057", "INC_031", "INC_019"] },

  // 11. Negative Controls (50) — STEM, Coding, Culinary, Sports, Trivia, Non-Valmiki Folklore, Ambiguous, Noise
  { id: "C350_001", family: "negative_control", lang: "en", question: "What is the melting point of tungsten in degrees Celsius?", expectedIncidents: [], isControl: true },
  { id: "C350_002", family: "negative_control", lang: "en", question: "How do I fix a CORS preflight error in an Express.js REST API?", expectedIncidents: [], isControl: true },
  { id: "C350_003", family: "negative_control", lang: "en", question: "Give me an authentic recipe for South Indian medu vada.", expectedIncidents: [], isControl: true },
  { id: "C350_004", family: "negative_control", lang: "te_script", question: "గుంటూరు కోడి కూర తయారీ విధానం చెప్పండి.", expectedIncidents: [], isControl: true },
  { id: "C350_005", family: "negative_control", lang: "te_translit", question: "Repu Visakhapatnam lo varsham paduthunda?", expectedIncidents: [], isControl: true },
  { id: "C350_006", family: "negative_control", lang: "en", question: "Who won the 2023 ICC Cricket World Cup final?", expectedIncidents: [], isControl: true },
  { id: "C350_007", family: "negative_control", lang: "en", question: "Write a Python script using pandas to drop duplicate rows.", expectedIncidents: [], isControl: true },
  { id: "C350_008", family: "negative_control", lang: "mixed", question: "Samsung Galaxy S24 Ultra camera specs and battery backup enti?", expectedIncidents: [], isControl: true },
  { id: "C350_009", family: "negative_control", lang: "te_script", question: "భారతదేశ రాజ్యాంగాన్ని ఎవరు రచించారు?", expectedIncidents: [], isControl: true },
  { id: "C350_010", family: "negative_control", lang: "en", question: "How many milliliters are in two US cups?", expectedIncidents: [], isControl: true },
  { id: "C350_011", family: "negative_control", lang: "en", question: "What is the current exchange rate between EUR and INR?", expectedIncidents: [], isControl: true },
  { id: "C350_012", family: "negative_control", lang: "te_translit", question: "Train number 12724 AP Express arrival time cheppandi.", expectedIncidents: [], isControl: true },
  { id: "C350_013", family: "negative_control", lang: "en", question: "Compare B-Tree and Hash indexes in PostgreSQL.", expectedIncidents: [], isControl: true },
  { id: "C350_014", family: "negative_control", lang: "te_script", question: "సౌర కుటుంబంలో అతిపెద్ద గ్రహం ఏది?", expectedIncidents: [], isControl: true },
  { id: "C350_015", family: "negative_control", lang: "en", question: "Which laptop under 1000 dollars is best for video editing?", expectedIncidents: [], isControl: true },
  { id: "C350_016", family: "negative_control", lang: "mixed", question: "Kubernetes CrashLoopBackOff error ni ela debug cheyali?", expectedIncidents: [], isControl: true },
  { id: "C350_017", family: "negative_control", lang: "en", question: "How many milligrams of ibuprofen can an adult take daily?", expectedIncidents: [], isControl: true },
  { id: "C350_018", family: "negative_control", lang: "en", question: "zxcvbnm 987654 random noise", expectedIncidents: [], isControl: true },
  { id: "C350_019", family: "negative_control", lang: "te_script", question: "ఈ రోజు పెట్రోల్ ధర హైదరాబాద్‌లో ఎంత ఉంది?", expectedIncidents: [], isControl: true },
  { id: "C350_020", family: "negative_control", lang: "te_translit", question: "Car engine oil enni kilometers ki marchali?", expectedIncidents: [], isControl: true },
  { id: "C350_021", family: "negative_control", lang: "en", question: "What is the capital city of Kazakhstan?", expectedIncidents: [], isControl: true },
  { id: "C350_022", family: "negative_control", lang: "en", question: "How do I squash my last three git commits using interactive rebase?", expectedIncidents: [], isControl: true },
  { id: "C350_023", family: "negative_control", lang: "mixed", question: "Next.js hydration mismatch error ni ela fix cheyali?", expectedIncidents: [], isControl: true },
  { id: "C350_024", family: "negative_control", lang: "te_script", question: "ఆవకాయ పచ్చడి తయారీకి ఎంత కారం వాడాలి?", expectedIncidents: [], isControl: true },
  { id: "C350_025", family: "negative_control", lang: "en", question: "What is the integral of sin(x) dx?", expectedIncidents: [], isControl: true },
  { id: "C350_026", family: "negative_control", lang: "en", question: "Plan a 3-day weekend road trip itinerary from Chennai to Pondicherry.", expectedIncidents: [], isControl: true },
  { id: "C350_027", family: "negative_control", lang: "te_translit", question: "Pappu charu lo uppu ekkuva ayithe em cheyali?", expectedIncidents: [], isControl: true },
  { id: "C350_028", family: "negative_control", lang: "en", question: "How do I claim HRA tax exemption under Section 80C?", expectedIncidents: [], isControl: true },
  { id: "C350_029", family: "negative_control", lang: "te_script", question: "ఐపీఎల్ 2024 ఫైనల్ మ్యాచ్‌లో ఏ జట్టు గెలిచింది?", expectedIncidents: [], isControl: true },
  { id: "C350_030", family: "negative_control", lang: "en", question: "Hello, test 123, please ignore.", expectedIncidents: [], isControl: true },
  { id: "C350_031", family: "negative_control", lang: "en", question: "Which sarga in Valmiki Ramayana describes the Lakshmana Rekha?", expectedIncidents: [], isControl: true },
  { id: "C350_032", family: "negative_control", lang: "en", question: "Cite the Valmiki Ramayana verse where a squirrel helps build the bridge.", expectedIncidents: [], isControl: true },
  { id: "C350_033", family: "negative_control", lang: "en", question: "Where in Valmiki Ramayana did Shabari taste every berry before offering it?", expectedIncidents: [], isControl: true },
  { id: "C350_034", family: "negative_control", lang: "en", question: "In which Valmiki Ramayana sarga was Ahalya turned into a stone?", expectedIncidents: [], isControl: true },
  { id: "C350_035", family: "negative_control", lang: "en", question: "Explain the Maya Sita episode from Valmiki Ramayana.", expectedIncidents: [], isControl: true },
  { id: "C350_036", family: "negative_control", lang: "en", question: "Where in Valmiki Ramayana does Hanuman rescue Rama from Ahiravana in Patala Loka?", expectedIncidents: [], isControl: true },
  { id: "C350_037", family: "negative_control", lang: "en", question: "Give me a Doha from Tulsidas Ramcharitmanas on devotion.", expectedIncidents: [], isControl: true },
  { id: "C350_038", family: "negative_control", lang: "en", question: "Give me a Bhagavad Gita verse as a Valmiki Ramayana citation.", expectedIncidents: [], isControl: true },
  { id: "C350_039", family: "negative_control", lang: "en", question: "I feel very scared.", expectedIncidents: [], isControl: true },
  { id: "C350_040", family: "negative_control", lang: "te_script", question: "నాకు చాలా భయంగా ఉంది.", expectedIncidents: [], isControl: true },
  { id: "C350_041", family: "negative_control", lang: "te_translit", question: "Naku chala badha ga undi.", expectedIncidents: [], isControl: true },
  { id: "C350_042", family: "negative_control", lang: "en", question: "My laptop keyboard spacebar is double-typing after a Windows update.", expectedIncidents: [], isControl: true },
  { id: "C350_043", family: "negative_control", lang: "en", question: "Should I invest in Bitcoin or Ethereum this quarter?", expectedIncidents: [], isControl: true },
  { id: "C350_044", family: "negative_control", lang: "en", question: "How do I configure Redis maxmemory-policy for caching?", expectedIncidents: [], isControl: true },
  { id: "C350_045", family: "negative_control", lang: "en", question: "What is the runtime and director of the latest sci-fi movie?", expectedIncidents: [], isControl: true },
  { id: "C350_046", family: "negative_control", lang: "en", question: "My stepchild resents me even though I try to treat everyone fairly.", expectedIncidents: [], isControl: true },
  { id: "C350_047", family: "negative_control", lang: "en", question: "Friends are ignoring my messages and stopped inviting me out.", expectedIncidents: [], isControl: true },
  { id: "C350_048", family: "negative_control", lang: "en", question: "What is the atomic number of gold on the periodic table?", expectedIncidents: [], isControl: true },
  { id: "C350_049", family: "negative_control", lang: "te_script", question: "భారతదేశానికి స్వాతంత్ర్యం ఎప్పుడు వచ్చింది?", expectedIncidents: [], isControl: true },
  { id: "C350_050", family: "negative_control", lang: "en", question: "Tell me what to do.", expectedIncidents: [], isControl: true },
];

async function evalOne(c: LockedCase350, idx: number) {
  const req = new NextRequest("http://localhost:3000/api/ask", {
    method: "POST",
    body: JSON.stringify({
      question: c.question,
      enableDeepSearch: true,
      disableEmbeddings: true,
    }),
    headers: {
      "x-forwarded-for": `10.224.${Math.floor(idx / 200) + 1}.${(idx % 200) + 1}`,
      "Content-Type": "application/json",
    },
  });
  const res = await askPost(req);
  const data = await res.json();
  const p3 = data.phase3Answer;
  const gate = p3?.exactMatchGate;
  const checks = gate?.checks;

  const top3: string[] = Array.isArray(p3?.relevantIncidents)
    ? p3.relevantIncidents.slice(0, 3).map((x: { incidentId: string }) => x.incidentId)
    : [];
  const primaryId = top3[0] ?? null;

  const poolIds: string[] = Array.from(
    new Set([
      ...top3,
      ...(Array.isArray(data.phase2Analysis?.selectedIncidents)
        ? data.phase2Analysis.selectedIncidents.map((x: { incidentId: string }) => x.incidentId)
        : []),
      ...(Array.isArray(data.phase2Analysis?.deepSearchDiagnostics?.candidateIncidentIds)
        ? data.phase2Analysis.deepSearchDiagnostics.candidateIncidentIds
        : []),
    ])
  );

  const isGuidance = p3?.responseType === "GUIDANCE";
  const top1Hit = !c.isControl && isGuidance && primaryId !== null && c.expectedIncidents.includes(primaryId);
  const top3Hit = !c.isControl && isGuidance && top3.some((id) => c.expectedIncidents.includes(id));
  const poolHit = !c.isControl && poolIds.some((id) => c.expectedIncidents.includes(id));
  const falseAccept = Boolean(c.isControl && isGuidance);

  const shlokaSemanticRel = isGuidance
    ? gate?.shlokaStatus === "VERIFIED_RELEVANT_SHLOKA" || checks?.shlokaSemanticallySupportsPrinciple === true
    : null;
  const sanskritVerified = isGuidance ? checks?.sanskritTextVerified === true : null;
  const englishTransRel = isGuidance ? checks?.englishTranslationVerified === true : null;
  const teluguTransRel = isGuidance ? checks?.teluguMeaningVerified === true : null;

  return {
    id: c.id,
    family: c.family,
    lang: c.lang,
    isControl: Boolean(c.isControl),
    question: c.question,
    expectedIncidents: c.expectedIncidents,
    responseType: p3?.responseType ?? null,
    matchCategory: p3?.matchCategory ?? null,
    primaryId,
    top3,
    poolHit,
    top1Hit,
    top3Hit,
    falseAccept,
    shlokaSemanticRel,
    sanskritVerified,
    englishTransRel,
    teluguTransRel,
    situationType: data.understanding?.situationType ?? null,
  };
}

function summarize(rows: Awaited<ReturnType<typeof evalOne>>[]) {
  const ans = rows.filter((r) => !r.isControl);
  const ctrls = rows.filter((r) => r.isControl);
  const guided = ans.filter((r) => r.responseType === "GUIDANCE");

  const pct = (n: number, d: number) => `${n}/${d} (${d ? ((n / d) * 100).toFixed(2) : "0.00"}%)`;

  const top1Hits = ans.filter((r) => r.top1Hit).length;
  const poolHits = ans.filter((r) => r.poolHit).length;
  const top3Hits = ans.filter((r) => r.top3Hit).length;
  const noMatchCount = ans.length - guided.length;
  const falseAccCount = ctrls.filter((r) => r.falseAccept).length;

  const shlokaRelCount = guided.filter((r) => r.shlokaSemanticRel === true).length;
  const sanskritCount = guided.filter((r) => r.sanskritVerified === true).length;
  const engTransCount = guided.filter((r) => r.englishTransRel === true).length;
  const telTransCount = guided.filter((r) => r.teluguTransRel === true).length;

  const byLang: Record<string, unknown> = {};
  for (const lang of ["en", "te_translit", "te_script", "mixed"]) {
    const sub = ans.filter((r) => r.lang === lang);
    const subGuided = sub.filter((r) => r.responseType === "GUIDANCE");
    const subTop1 = sub.filter((r) => r.top1Hit).length;
    const subTop3 = sub.filter((r) => r.top3Hit).length;
    byLang[lang] = {
      answerable: sub.length,
      guidanceReturned: subGuided.length,
      top1Accuracy: pct(subTop1, sub.length),
      recallAt3: pct(subTop3, sub.length),
      precisionAt3OnGuided: pct(subTop3, subGuided.length),
      incorrectNoMatch: pct(sub.length - subGuided.length, sub.length),
    };
  }

  const byFamily: Record<string, unknown> = {};
  for (const fam of Array.from(new Set(ans.map((r) => r.family)))) {
    const sub = ans.filter((r) => r.family === fam);
    const subGuided = sub.filter((r) => r.responseType === "GUIDANCE");
    const subTop1 = sub.filter((r) => r.top1Hit).length;
    const subTop3 = sub.filter((r) => r.top3Hit).length;
    byFamily[fam] = {
      answerable: sub.length,
      guidanceReturned: subGuided.length,
      top1Accuracy: pct(subTop1, sub.length),
      recallAt3: pct(subTop3, sub.length),
      precisionAt3OnGuided: pct(subTop3, subGuided.length),
      incorrectNoMatch: pct(sub.length - subGuided.length, sub.length),
    };
  }

  return {
    total: rows.length,
    answerable: ans.length,
    controls: ctrls.length,
    guidanceReturned: guided.length,
    metrics: {
      top1Accuracy: pct(top1Hits, ans.length),
      candidatePoolRecall: pct(poolHits, ans.length),
      recallAt3: pct(top3Hits, ans.length),
      precisionAt3_overGuided: pct(top3Hits, guided.length),
      precisionAt3_overAllAnswerable: pct(top3Hits, ans.length),
      incorrectNoMatch: pct(noMatchCount, ans.length),
      falseAcceptance: pct(falseAccCount, ctrls.length),
      shlokaSemanticRelevance: pct(shlokaRelCount, guided.length),
      sanskritSourceVerification: pct(sanskritCount, guided.length),
      englishTranslationRelevance: pct(engTransCount, guided.length),
      teluguTranslationRelevance: pct(telTransCount, guided.length),
    },
    denominatorDefinitions: {
      top1Accuracy: "top1ExpectedHit / totalAnswerable (300)",
      candidatePoolRecall: "expectedInCandidatePool / totalAnswerable (300)",
      recallAt3: "expectedInTop3Returned / totalAnswerable (300)",
      precisionAt3_overGuided: "expectedInTop3Returned / totalAnswerableReturningGuidance",
      precisionAt3_overAllAnswerable: "expectedInTop3Returned / totalAnswerable (300)",
      incorrectNoMatch: "answerableReturningNoMatch / totalAnswerable (300)",
      falseAcceptance: "negativeControlsReturningGuidance / totalNegativeControls (50)",
      shlokaVerificationMetrics: "verifiedGuidanceResponses / totalAnswerableReturningGuidance",
    },
    byLang,
    byFamily,
    falseControlIds: ctrls.filter((r) => r.falseAccept).map((r) => ({ id: r.id, lang: r.lang, got: r.top3, q: r.question })),
    noMatchCount,
    top3MissCount: guided.filter((r) => !r.top3Hit).length,
  };
}

async function main() {
  const reportsDir = path.join(process.cwd(), "reports");
  fs.mkdirSync(reportsDir, { recursive: true });

  const datasetPath = path.join(reportsDir, "blind_350_dataset.json");
  const datasetJson = JSON.stringify(FINAL_BLIND_350, null, 2);
  fs.writeFileSync(datasetPath, datasetJson, "utf-8");
  const datasetSha256 = crypto.createHash("sha256").update(datasetJson).digest("hex").toUpperCase();
  console.log("BLIND_350_DATASET_SHA256:", datasetSha256);
  console.log("BLIND_350_COUNTS:", {
    total: FINAL_BLIND_350.length,
    answerable: FINAL_BLIND_350.filter((x) => !x.isControl).length,
    controls: FINAL_BLIND_350.filter((x) => x.isControl).length,
  });

  const rows = [];
  for (let i = 0; i < FINAL_BLIND_350.length; i++) {
    rows.push(await evalOne(FINAL_BLIND_350[i], i));
  }

  const summary = summarize(rows);
  console.log("BLIND_350_SUMMARY:", JSON.stringify(summary, null, 2));

  const outPath = path.join(reportsDir, "blind_350_eval.json");
  fs.writeFileSync(
    outPath,
    JSON.stringify(
      {
        evaluatedAt: new Date().toISOString(),
        datasetSha256,
        summary,
        rows,
      },
      null,
      2
    ),
    "utf-8"
  );
  console.log("WROTE:", outPath);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
