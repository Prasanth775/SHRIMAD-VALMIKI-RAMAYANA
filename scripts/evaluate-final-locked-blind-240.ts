import crypto from "crypto";
import fs from "fs";
import path from "path";
import { NextRequest } from "next/server";
import { POST as askPost } from "../app/api/ask/route";

interface LockedCase {
  id: string;
  family: string;
  lang: "en" | "te_translit" | "te_script" | "mixed";
  question: string;
  expectedIncidents: string[];
  isControl?: boolean;
}

const FINAL_LOCKED_240: LockedCase[] = [
  // 1. Exam Fear & Academic Pressure (20)
  { id: "FB001", family: "exam_fear", lang: "en", question: "My heart races whenever I open my final medical licensing exam booklet.", expectedIncidents: ["INC_002", "INC_008", "INC_068", "INC_049"] },
  { id: "FB002", family: "exam_fear", lang: "en", question: "Even after months of revision, I freeze at the sight of unseen math problems.", expectedIncidents: ["INC_002", "INC_008", "INC_068", "INC_049"] },
  { id: "FB003", family: "exam_fear", lang: "te_translit", question: "Nenu chala prepare ayyanu kani repu board exam lo anni marchipotanemo ani bhayam ga undi.", expectedIncidents: ["INC_002", "INC_008", "INC_068", "INC_049"] },
  { id: "FB004", family: "exam_fear", lang: "te_script", question: "వచ్చే వారం పోటీ పరీక్ష ఉంది, ఎంత చదివినా భయం తగ్గడం లేదు.", expectedIncidents: ["INC_002", "INC_008", "INC_068", "INC_049"] },
  { id: "FB005", family: "exam_fear", lang: "mixed", question: "University viva lo professors adige questions ki answer cheppagalano ledo ani tension ga undi.", expectedIncidents: ["INC_002", "INC_008", "INC_068", "INC_049"] },
  { id: "FB006", family: "exam_fear", lang: "en", question: "I failed my bar exam by two marks and now dread stepping back into the hall.", expectedIncidents: ["INC_002", "INC_004", "INC_048", "INC_070"] },
  { id: "FB007", family: "exam_fear", lang: "en", question: "Fear of disappointing my parents on my engineering finals keeps me awake.", expectedIncidents: ["INC_002", "INC_008", "INC_068", "INC_049"] },
  { id: "FB008", family: "exam_fear", lang: "te_script", question: "పరీక్ష హాల్‌లో కూర్చున్న వెంటనే నా చేతులు వణుకుతున్నాయి.", expectedIncidents: ["INC_002", "INC_008", "INC_068", "INC_049"] },
  { id: "FB009", family: "exam_fear", lang: "te_translit", question: "Entrance test lo rank rakapothe naa future emavuthundo ani bhayam vesthondi.", expectedIncidents: ["INC_002", "INC_008", "INC_068", "INC_049"] },
  { id: "FB010", family: "exam_fear", lang: "en", question: "Everyone expects me to top the state merit list, and the pressure is suffocating.", expectedIncidents: ["INC_002", "INC_008", "INC_068", "INC_049"] },
  { id: "FB011", family: "exam_fear", lang: "mixed", question: "Mock test scores takkuva vachayi ani final exam ki vellataniki bhayam ga undi.", expectedIncidents: ["INC_002", "INC_008", "INC_068", "INC_049"] },
  { id: "FB012", family: "exam_fear", lang: "en", question: "My mind goes completely blank during timed coding assessments.", expectedIncidents: ["INC_002", "INC_008", "INC_068", "INC_049"] },
  { id: "FB013", family: "exam_fear", lang: "te_script", question: "మౌఖిక పరీక్షలో ప్రొఫెసర్ల ముందు మాట్లాడాలంటే గొంతు తడబడుతోంది.", expectedIncidents: ["INC_002", "INC_008", "INC_068", "INC_049"] },
  { id: "FB014", family: "exam_fear", lang: "en", question: "How do I stay calm when the exam syllabus feels impossibly vast?", expectedIncidents: ["INC_002", "INC_008", "INC_068", "INC_049"] },
  { id: "FB015", family: "exam_fear", lang: "te_translit", question: "Pariksha mundu roju ratri nidra pattatledhu, anni formulas marchipothunnattu anipisthondi.", expectedIncidents: ["INC_002", "INC_008", "INC_068", "INC_049"] },
  { id: "FB016", family: "exam_fear", lang: "en", question: "Seeing confident classmates before the oral defense makes me panic.", expectedIncidents: ["INC_002", "INC_008", "INC_068", "INC_049"] },
  { id: "FB017", family: "exam_fear", lang: "mixed", question: "NEET exam second attempt raasthunnanu kani confidence ravadam ledhu.", expectedIncidents: ["INC_002", "INC_004", "INC_048", "INC_070"] },
  { id: "FB018", family: "exam_fear", lang: "te_script", question: "గత పరీక్షలో తక్కువ మార్కులు రావడంతో ఈసారి రాయాలంటేనే భయం కలుగుతోంది.", expectedIncidents: ["INC_002", "INC_004", "INC_048", "INC_070"] },
  { id: "FB019", family: "exam_fear", lang: "en", question: "Anxiety makes me misread simple questions in high-stakes tests.", expectedIncidents: ["INC_002", "INC_008", "INC_068", "INC_049"] },
  { id: "FB020", family: "exam_fear", lang: "te_translit", question: "Certification exam pass avuthano ledo ani chala aందోళన ga undi.", expectedIncidents: ["INC_002", "INC_008", "INC_068", "INC_049"] },

  // 2. Career, Recognition & Unemployment (20)
  { id: "FB021", family: "career_unemployment", lang: "en", question: "I have sent out fifty resumes this month without receiving a single interview call.", expectedIncidents: ["INC_002", "INC_004", "INC_048", "INC_070"] },
  { id: "FB022", family: "career_unemployment", lang: "te_translit", question: "Degree ayyi rendu yellu ayina inka manchi udyogam dorakaledhu.", expectedIncidents: ["INC_002", "INC_004", "INC_048", "INC_070"] },
  { id: "FB023", family: "career_unemployment", lang: "te_script", question: "నేను ఎన్నో ఇంటర్వ్యూలకు వెళ్ళినా ఇంకా ఉద్యోగం రాలేదు, నిరాశగా ఉంది.", expectedIncidents: ["INC_002", "INC_004", "INC_048", "INC_070"] },
  { id: "FB024", family: "career_unemployment", lang: "en", question: "My supervisor took full credit for the software module I built alone.", expectedIncidents: ["INC_031", "INC_036", "INC_057"] },
  { id: "FB025", family: "career_unemployment", lang: "te_translit", question: "Office lo nenu chesina kashtaniki gurthimpu ravatledhu, vere vallaki promotion icharu.", expectedIncidents: ["INC_031", "INC_036", "INC_057"] },
  { id: "FB026", family: "career_unemployment", lang: "te_script", question: "నేను రాత్రనక పగలనక పని చేసినా యాజమాన్యం నన్ను పట్టించుకోవడం లేదు.", expectedIncidents: ["INC_031", "INC_036", "INC_057"] },
  { id: "FB027", family: "career_unemployment", lang: "mixed", question: "Naa friends andariki MNCs lo job vachindi kani nenu inka unemployed ga unnanu.", expectedIncidents: ["INC_002", "INC_004", "INC_068", "INC_007"] },
  { id: "FB028", family: "career_unemployment", lang: "en", question: "Being laid off abruptly has shaken my dignity in front of my relatives.", expectedIncidents: ["INC_002", "INC_004", "INC_055"] },
  { id: "FB029", family: "career_unemployment", lang: "en", question: "Every colleague around me got promoted while my career has stalled.", expectedIncidents: ["INC_002", "INC_004", "INC_068", "INC_007"] },
  { id: "FB030", family: "career_unemployment", lang: "en", question: "After three final-round rejections, I wonder if I chose the wrong profession.", expectedIncidents: ["INC_002", "INC_004", "INC_048", "INC_070"] },
  { id: "FB031", family: "career_unemployment", lang: "te_script", question: "ఉద్యోగం లేకపోవడం వల్ల ఇంట్లో తలెత్తుకోలేకపోతున్నాను.", expectedIncidents: ["INC_002", "INC_004", "INC_055"] },
  { id: "FB032", family: "career_unemployment", lang: "mixed", question: "Startup project lo naa hard work ni partner ignore chesthunnadu.", expectedIncidents: ["INC_031", "INC_036", "INC_057"] },
  { id: "FB033", family: "career_unemployment", lang: "en", question: "My manager micromanages every small task and never trusts my judgment.", expectedIncidents: ["INC_008", "INC_031", "INC_036"] },
  { id: "FB034", family: "career_unemployment", lang: "te_translit", question: "Company layoffs lo naa job poyindi, malli ela nilabadalo teliyatledhu.", expectedIncidents: ["INC_002", "INC_004", "INC_055"] },
  { id: "FB035", family: "career_unemployment", lang: "en", question: "I feel invisible at work even though I handle the hardest client accounts.", expectedIncidents: ["INC_031", "INC_036", "INC_057"] },
  { id: "FB036", family: "career_unemployment", lang: "te_script", question: "నా సహోద్యోగులంతా ఉన్నత స్థానాలకు వెళ్తుంటే నేను మాత్రం వెనుకబడిపోయాను.", expectedIncidents: ["INC_002", "INC_004", "INC_068", "INC_007"] },
  { id: "FB037", family: "career_unemployment", lang: "en", question: "A coworker stole my presentation slides and pitched them to upper management.", expectedIncidents: ["INC_031", "INC_036", "INC_057"] },
  { id: "FB038", family: "career_unemployment", lang: "mixed", question: "Contract job renew avvaledhu, kotha job kosam chala tension ga undi.", expectedIncidents: ["INC_002", "INC_004", "INC_048", "INC_055"] },
  { id: "FB039", family: "career_unemployment", lang: "en", question: "I doubt whether I truly belong in this senior engineering role.", expectedIncidents: ["INC_008", "INC_068", "INC_049"] },
  { id: "FB040", family: "career_unemployment", lang: "te_translit", question: "Interview lo final round varaku velli reject ayyanu, chala badha ga undi.", expectedIncidents: ["INC_002", "INC_004", "INC_048", "INC_070"] },

  // 3. Leadership & Governance (20)
  { id: "FB041", family: "leadership", lang: "en", question: "Two departments under me refuse to coordinate and constantly blame each other.", expectedIncidents: ["INC_032", "INC_031", "INC_036", "INC_067"] },
  { id: "FB042", family: "leadership", lang: "en", question: "How should a leader evaluate conflicting advice from trusted advisors?", expectedIncidents: ["INC_032", "INC_031", "INC_036", "INC_067", "INC_025"] },
  { id: "FB043", family: "leadership", lang: "en", question: "A former rival seeks refuge in our organization; can I trust their sincerity?", expectedIncidents: ["INC_067", "INC_025", "INC_036"] },
  { id: "FB044", family: "leadership", lang: "te_translit", question: "Team members okari meedha okaru complaint chesukuntunnaru, leader ga nenu ela handle cheyali?", expectedIncidents: ["INC_032", "INC_031", "INC_036", "INC_067"] },
  { id: "FB045", family: "leadership", lang: "te_script", question: "నా జట్టులోని సభ్యులు ఒకరినొకరు నిందించుకుంటూ పనిని ఆలస్యం చేస్తున్నారు.", expectedIncidents: ["INC_032", "INC_031", "INC_036", "INC_067"] },
  { id: "FB046", family: "leadership", lang: "en", question: "After a major product setback, my team has lost all morale and confidence.", expectedIncidents: ["INC_068", "INC_070", "INC_032", "INC_052"] },
  { id: "FB047", family: "leadership", lang: "en", question: "Should a manager delegate high-stakes work or micromanage every detail?", expectedIncidents: ["INC_032", "INC_031", "INC_036"] },
  { id: "FB048", family: "leadership", lang: "en", question: "My ego keeps me from accepting blunt feedback from a junior colleague.", expectedIncidents: ["INC_033", "INC_032", "INC_036"] },
  { id: "FB049", family: "leadership", lang: "en", question: "How do I uphold fairness when relatives ask for special favors at my company?", expectedIncidents: ["INC_031", "INC_036", "INC_019"] },
  { id: "FB050", family: "leadership", lang: "mixed", question: "Critical project decision teesukune mundu senior colleagues ni ela consult cheyali?", expectedIncidents: ["INC_032", "INC_031", "INC_036", "INC_067"] },
  { id: "FB051", family: "leadership", lang: "te_script", question: "నాయకుడిగా కష్టమైన నిర్ణయం తీసుకునేటప్పుడు అందరి అభిప్రాయాలను ఎలా గౌరవించాలి?", expectedIncidents: ["INC_032", "INC_031", "INC_036", "INC_067"] },
  { id: "FB052", family: "leadership", lang: "en", question: "My subordinates ignore project deadlines because I hesitate to enforce discipline.", expectedIncidents: ["INC_032", "INC_031", "INC_036"] },
  { id: "FB053", family: "leadership", lang: "te_translit", question: "Oka mukhyamaina nirnayam teesukune mundu sahacharulatho ela charchinchali?", expectedIncidents: ["INC_032", "INC_031", "INC_036", "INC_067"] },
  { id: "FB054", family: "leadership", lang: "en", question: "How do I deliver an uncomfortable truth to a stubborn senior executive?", expectedIncidents: ["INC_033", "INC_032", "INC_025"] },
  { id: "FB055", family: "leadership", lang: "mixed", question: "Team lo unity lekunda pothe manager ga nenu em steps teesukovali?", expectedIncidents: ["INC_032", "INC_031", "INC_036", "INC_067"] },
  { id: "FB056", family: "leadership", lang: "en", question: "I fear making an unpopular ruling even though it protects the whole team.", expectedIncidents: ["INC_031", "INC_032", "INC_036"] },
  { id: "FB057", family: "leadership", lang: "te_script", question: "అధికారంలో ఉన్నప్పుడు గర్వాన్ని వదిలి సరైన సలహాలను ఎలా స్వీకరించాలి?", expectedIncidents: ["INC_033", "INC_032", "INC_036"] },
  { id: "FB058", family: "leadership", lang: "en", question: "A team member wants to defect from a rival group and join us; should I accept him?", expectedIncidents: ["INC_067", "INC_025", "INC_036"] },
  { id: "FB059", family: "leadership", lang: "te_translit", question: "Organization lo nyayam ga pani cheyadaniki personal friendships ni ela pakkana pettali?", expectedIncidents: ["INC_031", "INC_036", "INC_019"] },
  { id: "FB060", family: "leadership", lang: "en", question: "How do I rebuild team spirit after our flagship proposal was rejected?", expectedIncidents: ["INC_068", "INC_070", "INC_032", "INC_052"] },

  // 4. Family Duties, Siblings & Household Conflict (25)
  { id: "FB061", family: "family_duties_conflict", lang: "en", question: "My father asked me to give up my career plan to honor a promise he made years ago.", expectedIncidents: ["INC_019", "INC_011", "INC_054"] },
  { id: "FB062", family: "family_duties_conflict", lang: "te_script", question: "తండ్రి గౌరవాన్ని కాపాడటానికి నా వ్యక్తిగత ఆశయాలను త్యాగం చేయాల్సి వచ్చింది.", expectedIncidents: ["INC_019", "INC_011", "INC_054"] },
  { id: "FB063", family: "family_duties_conflict", lang: "en", question: "My elderly parents depend completely on my salary and their hospital bills keep rising.", expectedIncidents: ["INC_011", "INC_019", "INC_053"] },
  { id: "FB064", family: "family_duties_conflict", lang: "te_translit", question: "Nanna aarogyam bagolekapovadam valla nenu naa dream job ni vadilesi intlo undalsi vachindi.", expectedIncidents: ["INC_011", "INC_019", "INC_053"] },
  { id: "FB065", family: "family_duties_conflict", lang: "en", question: "My younger brother and I stopped speaking after a heated argument over family duties.", expectedIncidents: ["INC_013", "INC_020"] },
  { id: "FB066", family: "family_duties_conflict", lang: "te_script", question: "అన్నదమ్ముల మధ్య ఆస్తి తగాదాలు వచ్చి కుటుంబ శాంతి పోయింది.", expectedIncidents: ["INC_013", "INC_020", "INC_014"] },
  { id: "FB067", family: "family_duties_conflict", lang: "te_translit", question: "Thammuditho chinna godava valla maatalu aagipoyayi, malli ela kalisipovali?", expectedIncidents: ["INC_013", "INC_020"] },
  { id: "FB068", family: "family_duties_conflict", lang: "en", question: "My sibling falsely accused me of hoarding family money when I acted honestly.", expectedIncidents: ["INC_013", "INC_020", "INC_053"] },
  { id: "FB069", family: "family_duties_conflict", lang: "en", question: "I benefited from an inheritance dispute that deeply wronged my own brother.", expectedIncidents: ["INC_013", "INC_020", "INC_019"] },
  { id: "FB070", family: "family_duties_conflict", lang: "te_script", question: "నాన్న మాట కోసం ఆస్తి అంతా వదులుకోవడానికి నేను సిద్ధంగా ఉన్నాను, కానీ మనసులో బాధగా ఉంది.", expectedIncidents: ["INC_019", "INC_011", "INC_054"] },
  { id: "FB071", family: "family_duties_conflict", lang: "en", question: "Relatives keep criticizing me despite all the quiet sacrifices I make for the family.", expectedIncidents: ["INC_019", "INC_011", "INC_053"] },
  { id: "FB072", family: "family_duties_conflict", lang: "te_translit", question: "Kutumbam kosam nenu anni thyagam chesina naa viluva evaru gurthinchatledhu.", expectedIncidents: ["INC_019", "INC_011", "INC_053"] },
  { id: "FB073", family: "family_duties_conflict", lang: "mixed", question: "Parents expectations ki naa personal goals ki madhya chala conflict vasthondi.", expectedIncidents: ["INC_019", "INC_011", "INC_054"] },
  { id: "FB074", family: "family_duties_conflict", lang: "en", question: "How do I support my aging mother without abandoning my own career?", expectedIncidents: ["INC_011", "INC_019", "INC_053"] },
  { id: "FB075", family: "family_duties_conflict", lang: "te_script", question: "కుటుంబం కోసం నేను చేసిన త్యాగాలను ఎవరూ గుర్తించకుండా విమర్శిస్తున్నారు.", expectedIncidents: ["INC_019", "INC_011", "INC_053"] },
  { id: "FB076", family: "family_duties_conflict", lang: "en", question: "My stepmother treats me coldly and constantly favors my half-brother.", expectedIncidents: ["INC_019", "INC_011", "INC_013"] },
  { id: "FB077", family: "family_duties_conflict", lang: "te_translit", question: "Amma nannala sevanu naa career kante mukhyam ga chudalani anukuntunnanu.", expectedIncidents: ["INC_011", "INC_019", "INC_053"] },
  { id: "FB078", family: "family_duties_conflict", lang: "en", question: "My elder brother is bearing an unfair burden while the rest of the family stays silent.", expectedIncidents: ["INC_013", "INC_020", "INC_019"] },
  { id: "FB079", family: "family_duties_conflict", lang: "mixed", question: "Joint family lo misunderstandings valla roju godavalu jaruguthunnayi.", expectedIncidents: ["INC_013", "INC_019", "INC_020"] },
  { id: "FB080", family: "family_duties_conflict", lang: "te_script", question: "సోదరుడితో ఉన్న అపార్థాలను తొలగించుకుని మళ్లీ కలిసి ఉండాలని ఉంది.", expectedIncidents: ["INC_013", "INC_020"] },
  { id: "FB081", family: "family_duties_conflict", lang: "en", question: "I feel torn between obeying my father's wish and protecting my brother's rights.", expectedIncidents: ["INC_019", "INC_013", "INC_011"] },
  { id: "FB082", family: "family_duties_conflict", lang: "te_translit", question: "Intlo peddavalla maata vinakunda naa ishtam vachinattu chesthe thappu avuthunda?", expectedIncidents: ["INC_019", "INC_011", "INC_054"] },
  { id: "FB083", family: "family_duties_conflict", lang: "en", question: "My family expects me to pay off everyone's debts even though I earn modestly.", expectedIncidents: ["INC_011", "INC_019", "INC_053"] },
  { id: "FB084", family: "family_duties_conflict", lang: "te_script", question: "వృద్ధాప్యంలో ఉన్న తల్లిదండ్రులను చూసుకోవడానికి విదేశీ ఉద్యోగాన్ని వదులుకోవాల్సి వస్తోంది.", expectedIncidents: ["INC_011", "INC_019", "INC_053"] },
  { id: "FB085", family: "family_duties_conflict", lang: "en", question: "How do siblings stay united when external relatives try to divide them?", expectedIncidents: ["INC_013", "INC_020", "INC_019"] },

  // 5. Marriage, Trust & Separation (20)
  { id: "FB086", family: "marriage_trust_separation", lang: "en", question: "My spouse and I live in different cities for work, and the loneliness hurts deeply.", expectedIncidents: ["INC_020", "INC_022", "INC_013"] },
  { id: "FB087", family: "marriage_trust_separation", lang: "te_script", question: "ఉద్యోగం వల్ల భార్యాభర్తలం వేర్వేరు ఊళ్లలో ఉండాల్సి వస్తోంది, చాలా ఒంటరిగా ఉంది.", expectedIncidents: ["INC_020", "INC_022", "INC_013"] },
  { id: "FB088", family: "marriage_trust_separation", lang: "te_translit", question: "Pelli ayyaka kuda memu iddaram kalisi undalekapothunnam, distance valla chala badha ga undi.", expectedIncidents: ["INC_020", "INC_022", "INC_013"] },
  { id: "FB089", family: "marriage_trust_separation", lang: "en", question: "How do a husband and wife rebuild trust after a painful separation and rumors?", expectedIncidents: ["INC_022", "INC_020", "INC_053"] },
  { id: "FB090", family: "marriage_trust_separation", lang: "en", question: "Cold silence has grown between my wife and me after an unresolved quarrel.", expectedIncidents: ["INC_022", "INC_020", "INC_013"] },
  { id: "FB091", family: "marriage_trust_separation", lang: "te_script", question: "చిన్న అపార్థం వల్ల మా ఇద్దరి మధ్య మాటలు ఆగిపోయాయి, ఎలా సరిదిద్దుకోవాలి?", expectedIncidents: ["INC_022", "INC_020", "INC_013"] },
  { id: "FB092", family: "marriage_trust_separation", lang: "mixed", question: "Long distance marriage lo trust ni ela maintain cheyali?", expectedIncidents: ["INC_020", "INC_022"] },
  { id: "FB093", family: "marriage_trust_separation", lang: "en", question: "Living thousands of miles away from my family makes every festival feel hollow.", expectedIncidents: ["INC_020", "INC_022", "INC_013"] },
  { id: "FB094", family: "marriage_trust_separation", lang: "te_translit", question: "Kutumbaniki dooramga videshallo undadam valla manasu chala bharamga undi.", expectedIncidents: ["INC_020", "INC_022", "INC_013"] },
  { id: "FB095", family: "marriage_trust_separation", lang: "te_script", question: "కుటుంబానికి దూరంగా ఉండటం వల్ల ఒంటరితనం భరించలేకపోతున్నాను.", expectedIncidents: ["INC_020", "INC_022", "INC_013"] },
  { id: "FB096", family: "marriage_trust_separation", lang: "en", question: "My spouse insists on following me into a harsh, uncertain relocation.", expectedIncidents: ["INC_019", "INC_020", "INC_022"] },
  { id: "FB097", family: "marriage_trust_separation", lang: "en", question: "I doubted my partner because of gossip from outsiders and deeply regret it.", expectedIncidents: ["INC_022", "INC_042", "INC_053"] },
  { id: "FB098", family: "marriage_trust_separation", lang: "mixed", question: "Spouse tho misunderstanding valla intlo peace lekunda poyindi.", expectedIncidents: ["INC_022", "INC_020"] },
  { id: "FB099", family: "marriage_trust_separation", lang: "en", question: "How do I stay faithful and hopeful during a long separation from my loved ones?", expectedIncidents: ["INC_020", "INC_022"] },
  { id: "FB100", family: "marriage_trust_separation", lang: "te_script", question: "జీవిత భాగస్వామితో నమ్మకం దెబ్బతిన్నప్పుడు మళ్లీ దాన్ని ఎలా నిర్మించుకోవాలి?", expectedIncidents: ["INC_022", "INC_020"] },
  { id: "FB101", family: "marriage_trust_separation", lang: "te_translit", question: "Bharya bhartala madhya chinna apardham pedda dooram ga marakunda ela aapali?", expectedIncidents: ["INC_022", "INC_020"] },
  { id: "FB102", family: "marriage_trust_separation", lang: "en", question: "Being away from my parents and spouse during a crisis makes me feel helpless.", expectedIncidents: ["INC_020", "INC_022", "INC_013"] },
  { id: "FB103", family: "marriage_trust_separation", lang: "mixed", question: "Abroad job valla family ki dooramga undalsi vasthondi, chala missing feeling undi.", expectedIncidents: ["INC_020", "INC_022"] },
  { id: "FB104", family: "marriage_trust_separation", lang: "en", question: "My partner refuses to listen to my side after a family rumor reached them.", expectedIncidents: ["INC_022", "INC_020", "INC_053"] },
  { id: "FB105", family: "marriage_trust_separation", lang: "te_script", question: "విడిపోయి ఉన్న కుటుంబ సభ్యులు మళ్లీ కలిసినప్పుడు పాత బాధను ఎలా మర్చిపోవాలి?", expectedIncidents: ["INC_020", "INC_022", "INC_013"] },

  // 6. Fear, Courage & Self-Doubt (20)
  { id: "FB106", family: "fear_self_doubt", lang: "en", question: "I am terrified of speaking at tomorrow's international conference.", expectedIncidents: ["INC_008", "INC_068", "INC_049"] },
  { id: "FB107", family: "fear_self_doubt", lang: "te_translit", question: "Stage meedha ekkithe naa voice vanukuthundi, dhairyam ela techukovali?", expectedIncidents: ["INC_008", "INC_068", "INC_049"] },
  { id: "FB108", family: "fear_self_doubt", lang: "te_script", question: "పెద్ద సభలో మాట్లాడాలంటే భయంతో గొంతు ఎండిపోతోంది.", expectedIncidents: ["INC_008", "INC_068", "INC_049"] },
  { id: "FB109", family: "fear_self_doubt", lang: "en", question: "Everyone relies on me for a massive task, yet I secretly feel inadequate.", expectedIncidents: ["INC_008", "INC_068", "INC_049"] },
  { id: "FB110", family: "fear_self_doubt", lang: "mixed", question: "Team mundu presentation ivvalante self-doubt ekkuva avuthondi.", expectedIncidents: ["INC_008", "INC_068", "INC_049"] },
  { id: "FB111", family: "fear_self_doubt", lang: "en", question: "I shrink back whenever a challenge looks larger than my past experience.", expectedIncidents: ["INC_008", "INC_068", "INC_049"] },
  { id: "FB112", family: "fear_self_doubt", lang: "te_script", question: "నా సామర్థ్యంపై నాకే నమ్మకం కలగడం లేదు, ఏ పని చేయాలన్నా భయంగా ఉంది.", expectedIncidents: ["INC_008", "INC_068", "INC_049"] },
  { id: "FB113", family: "fear_self_doubt", lang: "te_translit", question: "Pedda responsibility naa meedha pettaru kani nenu cheyagalano ledo ani bhayam ga undi.", expectedIncidents: ["INC_008", "INC_068", "INC_049"] },
  { id: "FB114", family: "fear_self_doubt", lang: "en", question: "How do I summon courage when I feel completely outmatched by an opponent?", expectedIncidents: ["INC_008", "INC_068", "INC_049", "INC_070"] },
  { id: "FB115", family: "fear_self_doubt", lang: "en", question: "Self-doubt stops me from applying for opportunities I am actually qualified for.", expectedIncidents: ["INC_008", "INC_068", "INC_049"] },
  { id: "FB116", family: "fear_self_doubt", lang: "mixed", question: "Client meeting lo English lo matladalante hesitation vasthondi.", expectedIncidents: ["INC_008", "INC_068", "INC_049"] },
  { id: "FB117", family: "fear_self_doubt", lang: "te_script", question: "ముఖ్యమైన పని ముందు నా ఆత్మవిశ్వాసం పూర్తిగా పడిపోతోంది.", expectedIncidents: ["INC_008", "INC_068", "INC_049"] },
  { id: "FB118", family: "fear_self_doubt", lang: "en", question: "I worry that everyone will discover I am not as capable as they think.", expectedIncidents: ["INC_008", "INC_068", "INC_049"] },
  { id: "FB119", family: "fear_self_doubt", lang: "te_translit", question: "Kotha place lo andarimundu matladalante bhayam vesthondi.", expectedIncidents: ["INC_008", "INC_068", "INC_049"] },
  { id: "FB120", family: "fear_self_doubt", lang: "en", question: "How do I overcome stage fright before presenting to senior investors?", expectedIncidents: ["INC_008", "INC_068", "INC_049"] },
  { id: "FB121", family: "fear_self_doubt", lang: "te_script", question: "నాలో ఉన్న భయాన్ని పోగొట్టుకుని ధైర్యంగా ముందడుగు వేయడం ఎలా?", expectedIncidents: ["INC_008", "INC_068", "INC_049"] },
  { id: "FB122", family: "fear_self_doubt", lang: "en", question: "I underestimate my own strength until someone reminds me of what I have survived.", expectedIncidents: ["INC_008", "INC_068", "INC_049"] },
  { id: "FB123", family: "fear_self_doubt", lang: "mixed", question: "Public speaking fear valla naa career growth aagipothondi.", expectedIncidents: ["INC_008", "INC_068", "INC_049"] },
  { id: "FB124", family: "fear_self_doubt", lang: "te_translit", question: "Aatmasthairyam thaggipoyi chinna pani kuda cheyalekapothunnanu.", expectedIncidents: ["INC_008", "INC_068", "INC_049"] },
  { id: "FB125", family: "fear_self_doubt", lang: "en", question: "Fear of looking foolish keeps me silent in every important meeting.", expectedIncidents: ["INC_008", "INC_068", "INC_049"] },

  // 7. Betrayal, Rumors & False Accusation (20)
  { id: "FB126", family: "betrayal_false_blame", lang: "en", question: "A close friend I trusted with my business secrets leaked them to a rival.", expectedIncidents: ["INC_028", "INC_024", "INC_014"] },
  { id: "FB127", family: "betrayal_false_blame", lang: "te_script", question: "నమ్మిన మిత్రుడే నా వెనుక గోతులు తవ్వాడు, ఎవరిని నమ్మాలో అర్థం కావడం లేదు.", expectedIncidents: ["INC_028", "INC_024", "INC_014"] },
  { id: "FB128", family: "betrayal_false_blame", lang: "te_translit", question: "Chala nammakam pettukunna friend nannu mosam chesadu.", expectedIncidents: ["INC_028", "INC_024", "INC_014"] },
  { id: "FB129", family: "betrayal_false_blame", lang: "en", question: "Someone I helped for years is spreading false rumors about my character.", expectedIncidents: ["INC_028", "INC_024", "INC_022"] },
  { id: "FB130", family: "betrayal_false_blame", lang: "mixed", question: "Colleague naa meedha false allegations vesadu, chala badha ga undi.", expectedIncidents: ["INC_028", "INC_024", "INC_014"] },
  { id: "FB131", family: "betrayal_false_blame", lang: "en", question: "I was blamed for a financial mistake that another team member deliberately hid.", expectedIncidents: ["INC_028", "INC_024", "INC_014"] },
  { id: "FB132", family: "betrayal_false_blame", lang: "te_script", question: "నేను చేయని తప్పుకు నన్ను దోషిగా నిలబెట్టారు.", expectedIncidents: ["INC_028", "INC_024", "INC_022"] },
  { id: "FB133", family: "betrayal_false_blame", lang: "te_translit", question: "Bandhuvulu maa family gurinchi abaddapu pracharam chesthunnaru.", expectedIncidents: ["INC_028", "INC_024", "INC_022"] },
  { id: "FB134", family: "betrayal_false_blame", lang: "en", question: "How do I recognize sweet-talking people who only want to exploit me?", expectedIncidents: ["INC_028", "INC_024", "INC_025"] },
  { id: "FB135", family: "betrayal_false_blame", lang: "en", question: "A business partner quietly drained our shared account and vanished.", expectedIncidents: ["INC_028", "INC_024", "INC_014"] },
  { id: "FB136", family: "betrayal_false_blame", lang: "mixed", question: "Office politics lo innocent ga unna nannu scapegoat chesaru.", expectedIncidents: ["INC_028", "INC_024", "INC_014"] },
  { id: "FB137", family: "betrayal_false_blame", lang: "te_script", question: "తియ్యటి మాటలతో నన్ను మోసం చేసిన వారిని ఎలా గుర్తించాలి?", expectedIncidents: ["INC_028", "INC_024", "INC_025"] },
  { id: "FB138", family: "betrayal_false_blame", lang: "en", question: "False gossip at my workplace has turned friendly coworkers cold toward me.", expectedIncidents: ["INC_028", "INC_024", "INC_022"] },
  { id: "FB139", family: "betrayal_false_blame", lang: "te_translit", question: "Nenu cheyani thappuki nannu andari mundu thiduthunnaru.", expectedIncidents: ["INC_028", "INC_024", "INC_022"] },
  { id: "FB140", family: "betrayal_false_blame", lang: "en", question: "After being betrayed by someone close, I cannot trust anyone anymore.", expectedIncidents: ["INC_028", "INC_024", "INC_014"] },
  { id: "FB141", family: "betrayal_false_blame", lang: "te_script", question: "నా స్నేహితుడే నా రహస్యాలను శత్రువులకు చెప్పేశాడు.", expectedIncidents: ["INC_028", "INC_024", "INC_014"] },
  { id: "FB142", family: "betrayal_false_blame", lang: "en", question: "A relative smiles to my face while poisoning others against my family.", expectedIncidents: ["INC_028", "INC_024", "INC_025"] },
  { id: "FB143", family: "betrayal_false_blame", lang: "mixed", question: "Fake promises tho nannu cheat chesina vaallani ela face cheyali?", expectedIncidents: ["INC_028", "INC_024", "INC_014"] },
  { id: "FB144", family: "betrayal_false_blame", lang: "en", question: "How do I defend my integrity when lies spread faster than truth?", expectedIncidents: ["INC_028", "INC_024", "INC_022"] },
  { id: "FB145", family: "betrayal_false_blame", lang: "te_translit", question: "Manchi vaallala natisthu venaka nundi droham chesthunnaru.", expectedIncidents: ["INC_028", "INC_024", "INC_025"] },

  // 8. Anger, Ego & Forgiveness (20)
  { id: "FB146", family: "anger_forgiveness", lang: "en", question: "My sudden temper ruins conversations with the people I care about most.", expectedIncidents: ["INC_042", "INC_033", "INC_067"] },
  { id: "FB147", family: "anger_forgiveness", lang: "te_script", question: "కోపం వచ్చినప్పుడు నా మాటలపై నాకు అదుపు ఉండటం లేదు, తర్వాత బాధపడుతున్నాను.", expectedIncidents: ["INC_042", "INC_033", "INC_067"] },
  { id: "FB148", family: "anger_forgiveness", lang: "te_translit", question: "Chinna vishayanike kopam vachi intlo andaritho godava paduthunnanu.", expectedIncidents: ["INC_042", "INC_033", "INC_067"] },
  { id: "FB149", family: "anger_forgiveness", lang: "en", question: "I was humiliated in public and cannot let go of the bitterness inside me.", expectedIncidents: ["INC_042", "INC_067", "INC_033"] },
  { id: "FB150", family: "anger_forgiveness", lang: "te_script", question: "నన్ను అవమానించిన వారిని క్షమించలేక మనసు రగిలిపోతోంది.", expectedIncidents: ["INC_042", "INC_067", "INC_033"] },
  { id: "FB151", family: "anger_forgiveness", lang: "te_translit", question: "Nannu badha pettina vaallani kshaminchalekapothunnanu, dwesham perigipothondi.", expectedIncidents: ["INC_042", "INC_067", "INC_033"] },
  { id: "FB152", family: "anger_forgiveness", lang: "mixed", question: "Anger control chesukoleka important relationships ni spoil chesukuntunnanu.", expectedIncidents: ["INC_042", "INC_033", "INC_067"] },
  { id: "FB153", family: "anger_forgiveness", lang: "en", question: "Someone who deeply wronged me is asking for forgiveness; should I grant it?", expectedIncidents: ["INC_067", "INC_042", "INC_033"] },
  { id: "FB154", family: "anger_forgiveness", lang: "en", question: "Holding onto old grudges is exhausting my peace of mind.", expectedIncidents: ["INC_042", "INC_067", "INC_033"] },
  { id: "FB155", family: "anger_forgiveness", lang: "te_script", question: "పగ, ద్వేషం వదిలిపెట్టి ప్రశాంతంగా జీవించడం ఎలా?", expectedIncidents: ["INC_042", "INC_067", "INC_033"] },
  { id: "FB156", family: "anger_forgiveness", lang: "en", question: "How do I stay composed when someone deliberately insults me to provoke anger?", expectedIncidents: ["INC_042", "INC_033", "INC_067"] },
  { id: "FB157", family: "anger_forgiveness", lang: "te_translit", question: "Evaro chesina thappu ni marchipoyi munduku vellalekapothunnanu.", expectedIncidents: ["INC_042", "INC_067", "INC_033"] },
  { id: "FB158", family: "anger_forgiveness", lang: "en", question: "My pride refuses to let me apologize even when I know I spoke harshly.", expectedIncidents: ["INC_033", "INC_042", "INC_067"] },
  { id: "FB159", family: "anger_forgiveness", lang: "mixed", question: "Office lo insult jarigaka kopam tho resign cheyalani anipisthondi.", expectedIncidents: ["INC_042", "INC_033", "INC_067"] },
  { id: "FB160", family: "anger_forgiveness", lang: "te_script", question: "అహంకారం వల్ల మంచి సంబంధాలను కోల్పోతున్నాను, ఎలా మారాలి?", expectedIncidents: ["INC_033", "INC_042", "INC_067"] },
  { id: "FB161", family: "anger_forgiveness", lang: "en", question: "I replay past insults every night and feel furious all over again.", expectedIncidents: ["INC_042", "INC_067", "INC_033"] },
  { id: "FB162", family: "anger_forgiveness", lang: "te_translit", question: "Kopam lo wrong decision teesukokunda nannu nenu ela aapukovali?", expectedIncidents: ["INC_042", "INC_033", "INC_067"] },
  { id: "FB163", family: "anger_forgiveness", lang: "en", question: "Why does forgiving someone feel like letting them win?", expectedIncidents: ["INC_067", "INC_042", "INC_033"] },
  { id: "FB164", family: "anger_forgiveness", lang: "te_script", question: "తప్పు చేసిన వారు క్షమాపణ కోరితే వారిని మన్నించడం సరైనదేనా?", expectedIncidents: ["INC_067", "INC_042", "INC_033"] },
  { id: "FB165", family: "anger_forgiveness", lang: "en", question: "I lashed out in rage and hurt my closest friend; how do I make amends?", expectedIncidents: ["INC_042", "INC_033", "INC_067"] },

  // 9. Grief, Financial Stress & Overthinking Anxiety (25)
  { id: "FB166", family: "grief_stress_anxiety", lang: "en", question: "Mounting debts keep me awake every night wondering how I will feed my family.", expectedIncidents: ["INC_011", "INC_053", "INC_055"] },
  { id: "FB167", family: "grief_stress_anxiety", lang: "te_script", question: "అప్పులు పెరిగిపోయి కుటుంబ ఆర్థిక భారాన్ని మోయలేకపోతున్నాను.", expectedIncidents: ["INC_011", "INC_053", "INC_055"] },
  { id: "FB168", family: "grief_stress_anxiety", lang: "te_translit", question: "Appula baadha ekkuva ayyi intlo andariki samadhanam cheppalekapothunnanu.", expectedIncidents: ["INC_011", "INC_053", "INC_055"] },
  { id: "FB169", family: "grief_stress_anxiety", lang: "en", question: "After losing my father, every responsibility feels unbearably heavy.", expectedIncidents: ["INC_010", "INC_043", "INC_045"] },
  { id: "FB170", family: "grief_stress_anxiety", lang: "te_script", question: "నాన్నగారు లేని లోటు తీరడం లేదు, మనసు ఏ పనిలోనూ నిలవడం లేదు.", expectedIncidents: ["INC_010", "INC_043", "INC_045"] },
  { id: "FB171", family: "grief_stress_anxiety", lang: "te_translit", question: "Priyamaina vyakthi ni kolpoyaka jeevitham meedha aasakti poyindi.", expectedIncidents: ["INC_010", "INC_043", "INC_045"] },
  { id: "FB172", family: "grief_stress_anxiety", lang: "en", question: "I lie awake until 3 AM worrying about worst-case scenarios I cannot control.", expectedIncidents: ["INC_043", "INC_045", "INC_010"] },
  { id: "FB173", family: "grief_stress_anxiety", lang: "te_script", question: "రాత్రిళ్లు నిద్ర లేకుండా భవిష్యత్తు గురించి అతిగా ఆలోచిస్తూ బాధపడుతున్నాను.", expectedIncidents: ["INC_043", "INC_045", "INC_010"] },
  { id: "FB174", family: "grief_stress_anxiety", lang: "te_translit", question: "Anavasaramga ekkuva alochinchi nidra lekunda poyindi, manasu nilakada ga ledhu.", expectedIncidents: ["INC_043", "INC_045", "INC_010"] },
  { id: "FB175", family: "grief_stress_anxiety", lang: "mixed", question: "EMI lu, family expenses anni okkasari vachesariki chala stress ga undi.", expectedIncidents: ["INC_011", "INC_053", "INC_055"] },
  { id: "FB176", family: "grief_stress_anxiety", lang: "en", question: "My mind replays every small mistake I made years ago and drains my energy.", expectedIncidents: ["INC_043", "INC_045", "INC_010"] },
  { id: "FB177", family: "grief_stress_anxiety", lang: "en", question: "Unexpected medical bills wiped out my savings; how do I stay strong?", expectedIncidents: ["INC_011", "INC_053", "INC_055"] },
  { id: "FB178", family: "grief_stress_anxiety", lang: "te_script", question: "ఒకరి తర్వాత ఒకరు ఆపదలు వస్తుంటే మనసు తట్టుకోలేకపోతోంది.", expectedIncidents: ["INC_010", "INC_043", "INC_045"] },
  { id: "FB179", family: "grief_stress_anxiety", lang: "en", question: "How do I grieve a painful loss without shutting down completely?", expectedIncidents: ["INC_010", "INC_043", "INC_045"] },
  { id: "FB180", family: "grief_stress_anxiety", lang: "mixed", question: "Overthinking valla present work meedha focus cheyalekapothunnanu.", expectedIncidents: ["INC_043", "INC_045", "INC_010"] },
  { id: "FB181", family: "grief_stress_anxiety", lang: "en", question: "Burnout has left me emotionally numb and unable to care about my goals.", expectedIncidents: ["INC_049", "INC_045", "INC_002"] },
  { id: "FB182", family: "grief_stress_anxiety", lang: "te_translit", question: "Pani bharam valla chala alasipoyanu, ekkada leni nirasha vasthondi.", expectedIncidents: ["INC_049", "INC_045", "INC_002"] },
  { id: "FB183", family: "grief_stress_anxiety", lang: "te_script", question: "నిరంతర ఒత్తిడి వల్ల నా ఆరోగ్యం, మనశ్శాంతి రెండూ దెబ్బతింటున్నాయి.", expectedIncidents: ["INC_049", "INC_045", "INC_043"] },
  { id: "FB184", family: "grief_stress_anxiety", lang: "en", question: "I feel paralyzed by guilt over a mistake I cannot undo even after apologizing.", expectedIncidents: ["INC_042", "INC_033", "INC_045", "INC_060"] },
  { id: "FB185", family: "grief_stress_anxiety", lang: "en", question: "Financial collapse forced us to leave our home; how do we start over?", expectedIncidents: ["INC_055", "INC_011", "INC_053"] },
  { id: "FB186", family: "grief_stress_anxiety", lang: "te_translit", question: "Future ela untundo ani pade pade bhayam vesthondi, shanthi ledhu.", expectedIncidents: ["INC_043", "INC_045", "INC_010"] },
  { id: "FB187", family: "grief_stress_anxiety", lang: "mixed", question: "Loss ni accept cheyalekapothunnanu, roju edupu vasthondi.", expectedIncidents: ["INC_010", "INC_043", "INC_045"] },
  { id: "FB188", family: "grief_stress_anxiety", lang: "en", question: "Why do I keep catastrophizing every small delay in my life?", expectedIncidents: ["INC_043", "INC_045", "INC_010"] },
  { id: "FB189", family: "grief_stress_anxiety", lang: "te_script", question: "ఆర్థిక కష్టాల నుండి బయటపడే వరకు ధైర్యాన్ని ఎలా నిలబెట్టుకోవాలి?", expectedIncidents: ["INC_011", "INC_053", "INC_055"] },
  { id: "FB190", family: "grief_stress_anxiety", lang: "en", question: "I am exhausted from carrying everyone's worries on my shoulders alone.", expectedIncidents: ["INC_049", "INC_045", "INC_011"] },

  // 10. Perseverance, Repeated Failure & Dharma (20)
  { id: "FB191", family: "perseverance_dharma", lang: "en", question: "I failed three business ventures in a row and feel like giving up completely.", expectedIncidents: ["INC_002", "INC_004", "INC_048", "INC_070"] },
  { id: "FB192", family: "perseverance_dharma", lang: "te_script", question: "వరుస వైఫల్యాలతో నా ఆత్మస్థైర్యం దెబ్బతింది, ప్రయత్నం ఆపేయాలనిపిస్తోంది.", expectedIncidents: ["INC_002", "INC_004", "INC_048", "INC_070"] },
  { id: "FB193", family: "perseverance_dharma", lang: "te_translit", question: "Enni sarlu prayathninchina phalitam ravatledhu, inka vadileyali anipisthondi.", expectedIncidents: ["INC_002", "INC_004", "INC_048", "INC_070"] },
  { id: "FB194", family: "perseverance_dharma", lang: "en", question: "How do I keep working honestly when shortcuts seem to reward everyone else?", expectedIncidents: ["INC_031", "INC_019", "INC_004"] },
  { id: "FB195", family: "perseverance_dharma", lang: "mixed", question: "Repeated attempts lo fail ayyanu kani malli try cheyadaniki strength ravatledhu.", expectedIncidents: ["INC_002", "INC_004", "INC_048", "INC_070"] },
  { id: "FB196", family: "perseverance_dharma", lang: "en", question: "After months of tireless training, losing the championship broke my spirit.", expectedIncidents: ["INC_002", "INC_004", "INC_048", "INC_070"] },
  { id: "FB197", family: "perseverance_dharma", lang: "te_script", question: "నిజాయితీగా ఉంటేనే నష్టాలు వస్తున్నాయి, ధర్మం మీద నమ్మకం ఎలా నిలుపుకోవాలి?", expectedIncidents: ["INC_031", "INC_019", "INC_004"] },
  { id: "FB198", family: "perseverance_dharma", lang: "en", question: "I am tempted to compromise my principles just to get a quick promotion.", expectedIncidents: ["INC_031", "INC_019", "INC_036"] },
  { id: "FB199", family: "perseverance_dharma", lang: "te_translit", question: "Andaru short-cuts vaduthunnaru, nenu matram nyayam ga undi venuka padipoyanu.", expectedIncidents: ["INC_031", "INC_019", "INC_004"] },
  { id: "FB200", family: "perseverance_dharma", lang: "en", question: "Every door I knock on closes; where do I find the will to try one more time?", expectedIncidents: ["INC_002", "INC_004", "INC_048", "INC_070"] },
  { id: "FB201", family: "perseverance_dharma", lang: "te_script", question: "ఎన్ని కష్టాలు వచ్చినా సత్యం, ధర్మం మార్గాన్ని వదలకుండా ఎలా ఉండాలి?", expectedIncidents: ["INC_019", "INC_031", "INC_054"] },
  { id: "FB202", family: "perseverance_dharma", lang: "mixed", question: "Two years hard work waste ayyindi, malli zero nundi start cheyalante bhayam ga undi.", expectedIncidents: ["INC_002", "INC_004", "INC_048", "INC_070"] },
  { id: "FB203", family: "perseverance_dharma", lang: "en", question: "I kept my word even though it cost me money and comfort; was it worth it?", expectedIncidents: ["INC_019", "INC_054", "INC_031"] },
  { id: "FB204", family: "perseverance_dharma", lang: "te_translit", question: "Ootami vachina prathi sari krungipokunda malli ela nilabadali?", expectedIncidents: ["INC_002", "INC_004", "INC_048", "INC_070"] },
  { id: "FB205", family: "perseverance_dharma", lang: "en", question: "Why does doing the right thing sometimes bring the hardest trials?", expectedIncidents: ["INC_019", "INC_031", "INC_054"] },
  { id: "FB206", family: "perseverance_dharma", lang: "te_script", question: "ఆలస్యమైనా ఫలితం వస్తుందని నమ్మి కష్టపడుతూ ఉండటం ఎలా?", expectedIncidents: ["INC_002", "INC_004", "INC_048", "INC_070"] },
  { id: "FB207", family: "perseverance_dharma", lang: "en", question: "I promised a friend I would help them, even though keeping it hurts my own plans.", expectedIncidents: ["INC_019", "INC_054", "INC_031"] },
  { id: "FB208", family: "perseverance_dharma", lang: "mixed", question: "Failure taruvata self-confidence ni malli ela rebuild chesukovali?", expectedIncidents: ["INC_002", "INC_004", "INC_048", "INC_070"] },
  { id: "FB209", family: "perseverance_dharma", lang: "en", question: "People mock me for refusing to lie to win a lucrative contract.", expectedIncidents: ["INC_019", "INC_031", "INC_054"] },
  { id: "FB210", family: "perseverance_dharma", lang: "te_translit", question: "Maata nilabettukovadaniki entha kashtamaina bharinchadam nyayama?", expectedIncidents: ["INC_019", "INC_054", "INC_031"] },

  // 11. Negative Controls / Out-of-Domain / Non-Match (30)
  { id: "FC001", family: "negative_control", lang: "en", question: "What is the boiling point of liquid nitrogen at sea level?", expectedIncidents: [], isControl: true },
  { id: "FC002", family: "negative_control", lang: "en", question: "How do I configure a reverse proxy in Nginx for WebSockets?", expectedIncidents: [], isControl: true },
  { id: "FC003", family: "negative_control", lang: "en", question: "Give me a quick recipe for crispy masala dosa batter.", expectedIncidents: [], isControl: true },
  { id: "FC004", family: "negative_control", lang: "te_script", question: "హైదరాబాద్ బిర్యానీ తయారీ విధానం చెప్పండి.", expectedIncidents: [], isControl: true },
  { id: "FC005", family: "negative_control", lang: "te_translit", question: "Repu Vijayawada lo weather forecast ela undi?", expectedIncidents: [], isControl: true },
  { id: "FC006", family: "negative_control", lang: "en", question: "Which team won the 2011 Cricket World Cup final?", expectedIncidents: [], isControl: true },
  { id: "FC007", family: "negative_control", lang: "en", question: "Can you write a Python script to merge two CSV files by column ID?", expectedIncidents: [], isControl: true },
  { id: "FC008", family: "negative_control", lang: "mixed", question: "iPhone 16 Pro camera specs and battery capacity enti?", expectedIncidents: [], isControl: true },
  { id: "FC009", family: "negative_control", lang: "te_script", question: "భారతదేశ రాజ్యాంగాన్ని ఎవరు రచించారు?", expectedIncidents: [], isControl: true },
  { id: "FC010", family: "negative_control", lang: "en", question: "How many teaspoons are in three tablespoons?", expectedIncidents: [], isControl: true },
  { id: "FC011", family: "negative_control", lang: "en", question: "What is the current exchange rate between USD and INR?", expectedIncidents: [], isControl: true },
  { id: "FC012", family: "negative_control", lang: "te_translit", question: "Train number 12728 Godavari Express timing cheppandi.", expectedIncidents: [], isControl: true },
  { id: "FC013", family: "negative_control", lang: "en", question: "Explain the difference between TCP and UDP packet headers.", expectedIncidents: [], isControl: true },
  { id: "FC014", family: "negative_control", lang: "te_script", question: "సౌర కుటుంబంలో అతిపెద్ద గ్రహం ఏది?", expectedIncidents: [], isControl: true },
  { id: "FC015", family: "negative_control", lang: "en", question: "Recommend a good sunscreen for oily skin in humid summers.", expectedIncidents: [], isControl: true },
  { id: "FC016", family: "negative_control", lang: "mixed", question: "Docker container port mapping 8080:80 ela fix cheyali?", expectedIncidents: [], isControl: true },
  { id: "FC017", family: "negative_control", lang: "en", question: "What are the symptoms of vitamin D deficiency in adults?", expectedIncidents: [], isControl: true },
  { id: "FC018", family: "negative_control", lang: "en", question: "asdfghjkl qwertyuiop 123456", expectedIncidents: [], isControl: true },
  { id: "FC019", family: "negative_control", lang: "te_script", question: "ఈ రోజు బంగారం ధర ఎంత ఉంది?", expectedIncidents: [], isControl: true },
  { id: "FC020", family: "negative_control", lang: "te_translit", question: "Car tire puncture ayithe jack ekkada pettali?", expectedIncidents: [], isControl: true },
  { id: "FC021", family: "negative_control", lang: "en", question: "Who painted the Mona Lisa and when was it completed?", expectedIncidents: [], isControl: true },
  { id: "FC022", family: "negative_control", lang: "en", question: "How do I reset my Windows 11 Wi-Fi adapter via PowerShell?", expectedIncidents: [], isControl: true },
  { id: "FC023", family: "negative_control", lang: "mixed", question: "React useEffect infinite loop bug ni ela debug cheyali?", expectedIncidents: [], isControl: true },
  { id: "FC024", family: "negative_control", lang: "te_script", question: "మామిడి పచ్చడి నిల్వ ఉండాలంటే ఎంత నూనె కలపాలి?", expectedIncidents: [], isControl: true },
  { id: "FC025", family: "negative_control", lang: "en", question: "What is the distance in kilometers from Earth to the Moon?", expectedIncidents: [], isControl: true },
  { id: "FC026", family: "negative_control", lang: "en", question: "Can you translate 'Good morning' into French and Japanese?", expectedIncidents: [], isControl: true },
  { id: "FC027", family: "negative_control", lang: "te_translit", question: "Tomato curry lo uppu ekkuva ayithe em cheyali?", expectedIncidents: [], isControl: true },
  { id: "FC028", family: "negative_control", lang: "en", question: "Which SQL index type is best for range queries in PostgreSQL?", expectedIncidents: [], isControl: true },
  { id: "FC029", family: "negative_control", lang: "te_script", question: "క్రికెట్ మ్యాచ్‌లో ఎల్‌బీడబ్ల్యూ నియమం ఏమిటి?", expectedIncidents: [], isControl: true },
  { id: "FC030", family: "negative_control", lang: "en", question: "Hello, test 123, please ignore.", expectedIncidents: [], isControl: true },
];

async function evalOne(c: LockedCase, idx: number, enableDeepSearch: boolean) {
  const req = new NextRequest("http://localhost:3000/api/ask", {
    method: "POST",
    body: JSON.stringify({
      question: c.question,
      enableDeepSearch,
      disableEmbeddings: true,
    }),
    headers: {
      "x-forwarded-for": `10.223.${enableDeepSearch ? 2 : 1}.${(idx % 200) + 1}`,
      "Content-Type": "application/json",
    },
  });
  const res = await askPost(req);
  const data = await res.json();
  const p3 = data.phase3Answer;
  const gate = p3?.exactMatchGate;
  const top3: string[] = Array.isArray(p3?.relevantIncidents)
    ? p3.relevantIncidents.slice(0, 3).map((x: { incidentId: string }) => x.incidentId)
    : [];
  const primaryId = top3[0] ?? null;
  const isGuidance = p3?.responseType === "GUIDANCE";
  const top3Hit = !c.isControl && isGuidance && top3.some((id: string) => c.expectedIncidents.includes(id));
  const top1Hit = !c.isControl && isGuidance && primaryId !== null && c.expectedIncidents.includes(primaryId);
  const falseAccept = Boolean(c.isControl && isGuidance);
  const shlokaRelevant = isGuidance ? gate?.shlokaStatus === "VERIFIED_RELEVANT_SHLOKA" : null;
  const sanskritVerified = isGuidance ? gate?.checks?.sanskritTextVerified === true : null;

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
    top1Hit,
    top3Hit,
    falseAccept,
    shlokaRelevant,
    sanskritVerified,
    situationType: data.understanding?.situationType ?? p3?.understanding?.situationType ?? null,
    outOfDomainReason: data.understanding?.outOfDomainReason ?? null,
    noMatchReason: p3?.noMatchReason ?? null,
  };
}

function summarize(rows: Awaited<ReturnType<typeof evalOne>>[]) {
  const ans = rows.filter((r) => !r.isControl);
  const ctrls = rows.filter((r) => r.isControl);
  const guided = ans.filter((r) => r.responseType === "GUIDANCE");
  const top3Hits = ans.filter((r) => r.top3Hit);
  const top1Hits = ans.filter((r) => r.top1Hit);
  const falseAcc = ctrls.filter((r) => r.falseAccept);
  const shlokaRel = guided.filter((r) => r.shlokaRelevant === true);
  const sanskritOk = guided.filter((r) => r.sanskritVerified === true);
  const pct = (n: number, d: number) => `${n}/${d} (${d ? ((n / d) * 100).toFixed(2) : "0.00"}%)`;

  const byLang: Record<string, unknown> = {};
  for (const lang of ["en", "te_translit", "te_script", "mixed"]) {
    const sub = ans.filter((r) => r.lang === lang);
    const subGuided = sub.filter((r) => r.responseType === "GUIDANCE");
    const subHits = sub.filter((r) => r.top3Hit);
    byLang[lang] = {
      total: sub.length,
      guidance: subGuided.length,
      recallAt3: pct(subHits.length, sub.length),
      precisionOnGuided: pct(subHits.length, subGuided.length),
    };
  }

  const byFamily: Record<string, unknown> = {};
  for (const fam of Array.from(new Set(ans.map((r) => r.family)))) {
    const sub = ans.filter((r) => r.family === fam);
    const subGuided = sub.filter((r) => r.responseType === "GUIDANCE");
    const subHits = sub.filter((r) => r.top3Hit);
    byFamily[fam] = {
      total: sub.length,
      guidance: subGuided.length,
      recallAt3: pct(subHits.length, sub.length),
      precisionOnGuided: pct(subHits.length, subGuided.length),
    };
  }

  return {
    total: rows.length,
    answerable: ans.length,
    controls: ctrls.length,
    guidanceReturned: guided.length,
    top1Accuracy: pct(top1Hits.length, ans.length),
    recallAt3: pct(top3Hits.length, ans.length),
    precisionOnGuided: pct(top3Hits.length, guided.length),
    incorrectNoMatch: pct(ans.length - guided.length, ans.length),
    falseAcceptance: pct(falseAcc.length, ctrls.length),
    verifiedShlokaRelevance: pct(shlokaRel.length, guided.length),
    sanskritVerified: pct(sanskritOk.length, guided.length),
    byLang,
    byFamily,
    noMatchIds: ans.filter((r) => r.responseType !== "GUIDANCE").map((r) => ({ id: r.id, lang: r.lang, family: r.family, sit: r.situationType, q: r.question })),
    top3MissIds: guided.filter((r) => !r.top3Hit).map((r) => ({ id: r.id, lang: r.lang, family: r.family, sit: r.situationType, got: r.top3, exp: r.expectedIncidents, q: r.question })),
    falseControlIds: falseAcc.map((r) => ({ id: r.id, lang: r.lang, got: r.top3, sit: r.situationType, q: r.question })),
  };
}

async function main() {
  const reportsDir = path.join(process.cwd(), "reports");
  fs.mkdirSync(reportsDir, { recursive: true });

  // Persist locked dataset BEFORE evaluation and compute SHA-256 hash
  const datasetPath = path.join(reportsDir, "final_locked_blind_240_dataset.json");
  const datasetJson = JSON.stringify(FINAL_LOCKED_240, null, 2);
  fs.writeFileSync(datasetPath, datasetJson, "utf-8");
  const datasetSha256 = crypto.createHash("sha256").update(datasetJson).digest("hex").toUpperCase();
  console.log("LOCKED_240_DATASET_SHA256:", datasetSha256);
  console.log("LOCKED_240_COUNTS:", {
    total: FINAL_LOCKED_240.length,
    answerable: FINAL_LOCKED_240.filter((x) => !x.isControl).length,
    controls: FINAL_LOCKED_240.filter((x) => x.isControl).length,
  });

  const legacyRows = [];
  const newRows = [];
  for (let i = 0; i < FINAL_LOCKED_240.length; i++) {
    const c = FINAL_LOCKED_240[i];
    legacyRows.push(await evalOne(c, i, false));
    newRows.push(await evalOne(c, i, true));
  }

  const legacySummary = summarize(legacyRows);
  const newSummary = summarize(newRows);

  console.log("LEGACY (LOCKED 240):", JSON.stringify(legacySummary, null, 2));
  console.log("NEW SYSTEM (LOCKED 240):", JSON.stringify(newSummary, null, 2));

  const outPath = path.join(reportsDir, "final_locked_blind_240_eval.json");
  fs.writeFileSync(
    outPath,
    JSON.stringify(
      {
        evaluatedAt: new Date().toISOString(),
        datasetSha256,
        legacySummary,
        newSummary,
        legacyRows,
        newRows,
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
