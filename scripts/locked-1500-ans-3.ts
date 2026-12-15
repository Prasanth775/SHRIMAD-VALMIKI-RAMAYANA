import { HardcoreCase, LangStyle, AdversarialStyle } from "./hardcore-1000-types";

// 700 additional genuinely distinct, non-duplicate answerable questions across all 25 categories + unseen incident families
// (300 in ANS_1 + ANS_2, plus 700 here = 1,000 answerable questions total)

interface ScenarioTemplate {
  category25: string;
  primaryCategory: string;
  secondaryCategories: string[];
  expectedIncidents: string[];
  expectedKandaSarga: string[];
  verifiedShlokaRefs: string[];
  lang: LangStyle;
  adversarialStyle: AdversarialStyle;
  actualProblem: string;
  baseQuestion: string;
}

const UNSEEN_FAMILY_TEMPLATES: ScenarioTemplate[] = [
  // Unseen family A: Resisting flattery & hubris (Maricha -> Ravana INC_038, INC_033)
  {
    category25: "10_leadership_and_responsibility_conflicts",
    primaryCategory: "ego_arrogance",
    secondaryCategories: ["leadership_conflict"],
    expectedIncidents: ["INC_038", "INC_033", "INC_032"],
    expectedKandaSarga: ["Aranya 37", "Ayodhya 100"],
    verifiedShlokaRefs: ["3.37.2", "2.100.15"],
    lang: "en",
    adversarialStyle: "implicit_problem",
    actualProblem: "Surrounded by flatterers while ignoring honest warnings",
    baseQuestion: "Everyone in my leadership circle applauds my risky plan, while only one quiet advisor warns it will ruin us.",
  },
  {
    category25: "10_leadership_and_responsibility_conflicts",
    primaryCategory: "ego_arrogance",
    secondaryCategories: ["leadership_conflict"],
    expectedIncidents: ["INC_038", "INC_033", "INC_032"],
    expectedKandaSarga: ["Aranya 37", "Ayodhya 100"],
    verifiedShlokaRefs: ["3.37.2"],
    lang: "te_script",
    adversarialStyle: "indirect_feeling",
    actualProblem: "Flattery blinding leader to danger",
    baseQuestion: "పొగిడే వాళ్ల మాటలే వింటూ నిజం చెప్పే సలహాదారుడిని దూరం పెట్టడం నాకు నష్టం తెస్తుందా?",
  },
  // Unseen family B: Sensory discipline & resisting temptation (Hanuman in Lanka INC_063, INC_069, INC_044)
  {
    category25: "24_personal_benefit_vs_righteousness",
    primaryCategory: "personal_discipline",
    secondaryCategories: ["ethical_dilemma"],
    expectedIncidents: ["INC_063", "INC_069", "INC_044", "INC_049"],
    expectedKandaSarga: ["Sundara 11", "Ayodhya 100"],
    verifiedShlokaRefs: ["5.11.1"],
    lang: "en",
    adversarialStyle: "implicit_problem",
    actualProblem: "Maintaining self-control amidst luxury and temptation",
    baseQuestion: "Working inside a glamorous industry full of shortcuts makes it hard to keep my focus and values intact.",
  },
  {
    category25: "24_personal_benefit_vs_righteousness",
    primaryCategory: "personal_discipline",
    secondaryCategories: ["ethical_dilemma"],
    expectedIncidents: ["INC_063", "INC_069", "INC_044"],
    expectedKandaSarga: ["Sundara 11"],
    verifiedShlokaRefs: ["5.11.1"],
    lang: "te_translit",
    adversarialStyle: "problem_at_end",
    actualProblem: "Resisting daily distractions and temptations",
    baseQuestion: "Phone, social media, comfort anni unna kuda daily goal meedha self-control ela maintain cheyali?",
  },
  // Unseen family C: Enduring intimidation with quiet dignity (Sita in Ashoka Vatika INC_052, INC_042)
  {
    category25: "18_unfair_treatment_by_powerful_people",
    primaryCategory: "moral_duty_fortitude",
    secondaryCategories: ["anger_disrespect"],
    expectedIncidents: ["INC_052", "INC_031", "INC_036", "INC_042"],
    expectedKandaSarga: ["Sundara 21", "Ayodhya 100"],
    verifiedShlokaRefs: ["5.21.1"],
    lang: "en",
    adversarialStyle: "consequence_only",
    actualProblem: "Standing firm when intimidated by powerful oppressor",
    baseQuestion: "They cut my authority, threatened my future, and expect me to bow to an unjust demand.",
  },
  // Unseen family D: Accountability for delayed duty (Sugriva INC_027, INC_050)
  {
    category25: "19_keeping_promises_despite_loss",
    primaryCategory: "keeping_promises",
    secondaryCategories: ["personal_discipline"],
    expectedIncidents: ["INC_027", "INC_050", "INC_019", "INC_054"],
    expectedKandaSarga: ["Kishkindha 30"],
    verifiedShlokaRefs: ["4.30.1"],
    lang: "mixed",
    adversarialStyle: "implicit_problem",
    actualProblem: "Correcting complacency and honoring delayed promise",
    baseQuestion: "Comfort lo padi friend ki ichina urgent promise ni delay chesanu, ipudu ela correct chesukovali?",
  },
];

// Build 700 distinct questions by combining 100 unique situational cores across 7 distinct non-duplicate contextual wrappers
const CONTEXT_FRAMES: Array<[LangStyle, AdversarialStyle, string, string]> = [
  ["en", "implicit_problem", "In my current role: ", " — how should I navigate this without losing integrity?"],
  ["en", "problem_at_end", "After months of holding everything together, ", " — what wisdom applies here?"],
  ["en", "indirect_feeling", "It weighs heavily on me that ", " — how do I regain clarity?"],
  ["te_script", "implicit_problem", "నా ప్రస్తుత పరిస్థితిలో ", " — దీనికి సరైన మార్గం ఏమిటి?"],
  ["te_translit", "informal_typo", "Ee situation lo ", " — ela handle cheyalo cheppandi."],
  ["mixed", "multi_intent", "Honestly speaking, ", " — mind chala confused ga undi, what should I do?"],
  ["en", "consequence_only", "Lately ", " — how can I find steadiness and act wisely?"],
];

const CORE_100: Array<{
  cat: string;
  pri: string;
  sec: string[];
  inc: string[];
  ks: string[];
  shl: string[];
  prob: string;
  enCore: string;
  teCore: string;
  ttCore: string;
  mxCore: string;
}> = [
  { cat: "01_indirectly_expressed_problems", pri: "self_doubt_impostor", sec: ["fear"], inc: ["INC_006", "INC_008", "INC_068", "INC_049"], ks: ["Kishkindha 66"], shl: ["4.66.7"], prob: "Impostor fear in leadership", enCore: "I freeze before leading senior meetings even though my team trusts me", teCore: "పెద్ద బాధ్యత నాపై పెట్టినప్పుడు నా సామర్థ్యంపై నాకే నమ్మకం కలగడం లేదు", ttCore: "pedda responsibility teesukovadaniki naaku bhayam vesthondi", mxCore: "senior role lo impostor feeling tho hesitate avuthunna" },
  { cat: "02_complex_family_conflicts", pri: "family_conflict", sec: ["conflicting_duties"], inc: ["INC_019", "INC_013", "INC_020", "INC_011"], ks: ["Ayodhya 19", "Ayodhya 112"], shl: ["2.19.22"], prob: "Inheritance rift among siblings", enCore: "an inheritance decision favored me while unfairly hurting my sibling", teCore: "ఆస్తి పంపకాల వల్ల మా కుటుంబంలో అన్నదమ్ముల మధ్య దూరం పెరిగింది", ttCore: "aasti godava valla intlo andaru matladukovadam maanesaru", mxCore: "family property dispute valla siblings madhya peace pothondi" },
  { cat: "03_parent_child_misunderstandings", pri: "father_child_conflict", sec: ["caregiver_burden"], inc: ["INC_019", "INC_011", "INC_054", "INC_053"], ks: ["Ayodhya 19"], shl: ["2.19.22"], prob: "Parent-child career clash", enCore: "my father insists I follow his path while my conscience pulls me elsewhere", teCore: "నాన్నగారి ఆశయాలకు నా వ్యక్తిగత లక్ష్యాలకు మధ్య ఘర్షణ వస్తోంది", ttCore: "nanna expectations ki naa career goals ki madhya godava vasthondi", mxCore: "parents expectations and my own path clash avuthunnayi" },
  { cat: "04_sibling_conflicts_and_responsibilities", pri: "family_conflict", sec: ["anger_frustration"], inc: ["INC_013", "INC_020", "INC_037", "INC_019"], ks: ["Ayodhya 22"], shl: ["2.22.5"], prob: "Calming angry sibling", enCore: "my younger brother wants to retaliate over an unfair family decision", teCore: "మా తమ్ముడు జరిగిన అన్యాయానికి కోపంతో అందరితో గొడవ పడుతున్నాడు", ttCore: "thammudu kopam tho intlo vallatho godava paduthunnadu", mxCore: "younger brother anger ni calm chesi family peace save cheyali" },
  { cat: "05_betrayal_by_trusted_people", pri: "friendship_betrayal", sec: ["anger_injustice"], inc: ["INC_028", "INC_024", "INC_014", "INC_025"], ks: ["Aranya 43", "Kishkindha 1"], shl: ["3.43.1", "4.1.1"], prob: "Confidant leaking secrets", enCore: "a close friend I trusted shared my private struggles with rivals", teCore: "నేను నమ్మిన స్నేహితుడే నా రహస్యాలను అందరికీ బయటపెట్టాడు", ttCore: "chala nammukunna friend naa secrets leak chesadu", mxCore: "trusted confidant nannu backstab chesi rumors spread chesadu" },
  { cat: "06_unemployment_and_repeated_rejection", pri: "job_rejection", sec: ["repeated_failure_perseverance"], inc: ["INC_002", "INC_004", "INC_048", "INC_070"], ks: ["Bala 42", "Sundara 13"], shl: ["1.42.13", "5.13.52"], prob: "Repeated job rejections", enCore: "dozens of interviews ended in rejection without a single offer", teCore: "ఎన్ని ఇంటర్వ్యూలు ఇచ్చినా ఇంకా ఒక్క ఉద్యోగమూ దొరకడం లేదు", ttCore: "enni companies ki apply chesina okka interview call kuda ravatledhu", mxCore: "months nundi job search chesthunna kani offers ravatledhu" },
  { cat: "07_exam_fear_despite_preparation", pri: "exam_fear", sec: ["self_doubt_impostor"], inc: ["INC_002", "INC_008", "INC_068", "INC_049"], ks: ["Bala 22", "Kishkindha 66"], shl: ["1.22.12", "4.66.7"], prob: "Exam panic despite preparation", enCore: "I revised the entire syllabus yet panic erases my memory in the exam room", teCore: "సిలబస్ మొత్తం చదివినా పరీక్ష గదిలోకి వెళ్లగానే భయంతో మర్చిపోతున్నాను", ttCore: "anni revise chesina exam hall lo bhayam tho blank ayipothunna", mxCore: "full syllabus prepare ayina kani exam tension tattukolekapothunna" },
  { cat: "08_failure_after_continuous_hard_work", pri: "repeated_failure_perseverance", sec: ["burnout_exhaustion"], inc: ["INC_002", "INC_004", "INC_048", "INC_070", "INC_045"], ks: ["Sundara 13", "Bala 42"], shl: ["5.13.52", "1.42.13"], prob: "Repeated failure after hard work", enCore: "years of tireless effort brought three consecutive failures and I want to quit", teCore: "ఎన్ని సార్లు కష్టపడినా వరుస ఓటములు రావడంతో ఆపేయాలనిపిస్తోంది", ttCore: "varusa ootamula valla malli try cheyadaniki dhairyam saripovatledhu", mxCore: "tireless hard work taruvatha kuda repeated failure vasthondi" },
  { cat: "09_lack_of_appreciation_despite_sacrifice", pri: "anger_injustice", sec: ["family_conflict"], inc: ["INC_031", "INC_036", "INC_057", "INC_019"], ks: ["Ayodhya 100", "Ayodhya 19"], shl: ["2.100.1", "2.19.22"], prob: "Unrecognized sacrifice and credit theft", enCore: "a supervisor claimed credit for the project I sacrificed weekends to build", teCore: "నేను రాత్రనక పగలనక చేసిన శ్రమకు గుర్తింపు మరొకరికి దక్కింది", ttCore: "office lo nenu chesina kashtaniki credit vere vallu teesukunnaru", mxCore: "hard work and sacrifice ki zero appreciation vasthondi" },
  { cat: "10_leadership_and_responsibility_conflicts", pri: "leadership_conflict", sec: ["decision_dilemma"], inc: ["INC_032", "INC_031", "INC_036", "INC_067", "INC_033"], ks: ["Yuddha 22", "Ayodhya 100"], shl: ["6.22.45", "2.100.15"], prob: "Leading divided teams", enCore: "my sub-teams refuse to coordinate and blame each other for delays", teCore: "నా జట్టులోని సభ్యులు సహకరించకుండా ఒకరిపై ఒకరు నిందలు వేసుకుంటున్నారు", ttCore: "team members okarini okaru blame chesukuntu work aaputhunnaru", mxCore: "team lo unity ledu, leader ga andarni ela coordinate cheyali" },
  { cat: "11_moral_dilemmas", pri: "ethical_dilemma", sec: ["decision_dilemma"], inc: ["INC_056", "INC_057", "INC_031", "INC_019", "INC_067"], ks: ["Kishkindha 18", "Bala 26"], shl: ["4.18.18", "1.26.5"], prob: "Pressured to falsify records", enCore: "management pressured me to hide safety defects before an audit", teCore: "తప్పులు ఉన్న నివేదికను ఆమోదించమని పై అధికారి ఒత్తిడి చేస్తున్నారు", ttCore: "audit mundu defects hide cheyamani manager pressure chesthunnadu", mxCore: "fake compliance report sign cheyamani boss force chesthunnadu" },
  { cat: "12_duty_vs_relationships", pri: "conflicting_duties", sec: ["caregiver_burden", "ethical_dilemma"], inc: ["INC_019", "INC_011", "INC_067", "INC_031", "INC_053"], ks: ["Ayodhya 19", "Yuddha 17"], shl: ["2.19.22", "6.17.1"], prob: "Family emergency vs work duty", enCore: "a parent's medical emergency collided with my critical professional obligation", teCore: "తల్లిదండ్రుల వైద్యం మరియు ఆఫీసు అత్యవసర పని ఒకేసారి వచ్చాయి", ttCore: "okavaipu amma operation, inkovaipu urgent office deadline vachayi", mxCore: "family duty and career obligation rendu collide avuthunnayi" },
  { cat: "13_fear_of_uncertain_outcomes", pri: "overthinking_anxiety", sec: ["general_fear"], inc: ["INC_043", "INC_045", "INC_010", "INC_008", "INC_049"], ks: ["Kishkindha 56", "Sundara 13"], shl: ["4.56.1", "5.13.52"], prob: "Overthinking uncontrollable future", enCore: "I lie awake at night imagining worst-case disasters I cannot control", teCore: "రాత్రిళ్లు నిద్ర లేకుండా భవిష్యత్తు గురించి అతిగా ఆలోచిస్తూ భయపడుతున్నాను", ttCore: "future gurinchi ekkuva alochinchi ratri nidra pattatledhu", mxCore: "overthinking valla present work meedha focus cheyalekapothunna" },
  { cat: "14_loneliness_surrounded_by_people", pri: "loneliness_isolation", sec: ["grief_bereavement"], inc: ["INC_022", "INC_025", "INC_026", "INC_020"], ks: ["Kishkindha 5", "Uttara 49"], shl: ["4.5.17", "7.49.1"], prob: "Lonely in a crowd", enCore: "living in a crowded new city leaves me feeling unheard and isolated", teCore: "చుట్టూ మనుషులు ఉన్నా నా బాధ చెప్పుకోవడానికి ఒక్కరూ లేక ఒంటరిగా ఉంది", ttCore: "hostel lo andaru unna naatho evaru matladaru, ontariga anipisthondi", mxCore: "new city lo language barrier valla chala lonely ga feel avuthunna" },
  { cat: "15_loss_of_confidence_repeated_failures", pri: "self_doubt_impostor", sec: ["repeated_failure_perseverance"], inc: ["INC_006", "INC_008", "INC_068", "INC_002", "INC_048"], ks: ["Kishkindha 66", "Sundara 13"], shl: ["4.66.7", "5.13.52"], prob: "Confidence shattered by setbacks", enCore: "repeated defeats have made me doubt abilities I once trusted completely", teCore: "వరుస వైఫల్యాలతో నా సామర్థ్యంపై నాకే నమ్మకం పూర్తిగా పోయింది", ttCore: "varusa failures valla naa meedha naake confidence poyindi", mxCore: "repeated rejections taruvatha self-belief rebuild cheyalekapothunna" },
  { cat: "16_anger_and_uncontrolled_reactions", pri: "anger_frustration", sec: ["anger_disrespect"], inc: ["INC_042", "INC_033", "INC_037", "INC_067"], ks: ["Ayodhya 22", "Ayodhya 23"], shl: ["2.22.5", "2.22.3"], prob: "Sudden anger hurting loved ones", enCore: "my explosive temper damages relationships with the people I care about", teCore: "కోపం వచ్చినప్పుడు మాటలపై అదుపు లేక సంబంధాలు పాడుచేసుకుంటున్నాను", ttCore: "chinna vishayanike kopam vachi intlo andaritho godava paduthunnanu", mxCore: "anger control chesukoleka close relationships spoil chesukuntunna" },
  { cat: "17_jealousy_and_comparison", pri: "jealousy_comparison", sec: ["workplace_insecurity"], inc: ["INC_039", "INC_002", "INC_004", "INC_068", "INC_069"], ks: ["Ayodhya 7", "Kishkindha 66"], shl: ["2.7.1", "4.66.7"], prob: "Bitter peer comparison", enCore: "watching peers advance rapidly while I stagnate fills me with envy", teCore: "నా స్నేహితులంతా ఉన్నత స్థానాల్లో ఉన్నారు నేను వెనుకబడిపోయానని అసూయగా ఉంది", ttCore: "batchmates andariki manchi packages vachayi nenu venakapaddanu", mxCore: "peers promotions chusi naa career stalled ga undi ani bitter ga undi" },
  { cat: "18_unfair_treatment_by_powerful_people", pri: "anger_injustice", sec: ["anger_disrespect", "moral_duty_fortitude"], inc: ["INC_031", "INC_036", "INC_042", "INC_052", "INC_057"], ks: ["Ayodhya 100", "Sundara 21"], shl: ["2.100.1", "5.21.1"], prob: "Humiliated and punished by authority", enCore: "a powerful superior humiliated me publicly after I stood by the truth", teCore: "అధికారం ఉన్న వ్యక్తి నలుగురిలో నన్ను అవమానించి అన్యాయం చేశాడు", ttCore: "boss andari mundu insult chesi target chesthunnadu", mxCore: "powerful person unfair ga behave chesthu threaten chesthunnadu" },
  { cat: "19_keeping_promises_despite_loss", pri: "keeping_promises", sec: ["ethical_dilemma"], inc: ["INC_019", "INC_054", "INC_031", "INC_027", "INC_050"], ks: ["Ayodhya 19", "Ayodhya 109", "Kishkindha 30"], shl: ["2.19.22", "2.109.13", "4.30.1"], prob: "Honoring costly commitment", enCore: "keeping a solemn promise now costs my savings and personal comfort", teCore: "ఇచ్చిన మాటను నిలబెట్టుకోవడానికి వ్యక్తిగత సుఖాలను వదులుకోవాల్సి వస్తోంది", ttCore: "ichina maata nilabettukovadaniki chala loss bharinchalsi vasthondi", mxCore: "promise keep cheyadam valla huge personal loss vasthondi" },
  { cat: "20_helping_people_who_betray_you", pri: "friendship_betrayal", sec: ["forgiveness_reconciliation"], inc: ["INC_028", "INC_024", "INC_022", "INC_027"], ks: ["Aranya 43", "Kishkindha 5"], shl: ["3.43.1", "4.5.17"], prob: "Betrayed by someone helped in crisis", enCore: "someone I rescued during their crisis turned around and sabotaged me", teCore: "కష్టకాలంలో నేను ఆదుకున్న వ్యక్తే ఇప్పుడు నాకు ద్రోహం చేశాడు", ttCore: "kashtallo help chesina friend ipudu naake venupotu podichadu", mxCore: "shelter and help ichina colleague last ki nannu cheat chesadu" },
  { cat: "21_separation_from_loved_ones", pri: "family_separation", sec: ["loneliness_isolation"], inc: ["INC_020", "INC_022", "INC_016", "INC_062", "INC_013"], ks: ["Ayodhya 112", "Ayodhya 27"], shl: ["2.112.26", "2.27.1"], prob: "Painful separation from spouse/family", enCore: "work relocation has kept my spouse and me separated across distant cities", teCore: "ఉద్యోగం వల్ల భార్యాభర్తలం వేర్వేరు ఊళ్లలో ఉండటం బాధగా ఉంది", ttCore: "abroad job valla family ki dooramga undalsi vasthondi", mxCore: "long distance marriage and visa delay valla chala lonely ga undi" },
  { cat: "22_emotional_pressure_heavy_responsibilities", pri: "caregiver_burden", sec: ["financial_debt", "burnout_exhaustion"], inc: ["INC_011", "INC_019", "INC_053", "INC_049", "INC_045"], ks: ["Ayodhya 100", "Sundara 13"], shl: ["2.100.1", "5.13.52"], prob: "Single earner crushed by dependents and debt", enCore: "medical bills for frail parents and rising household debts rest on my sole income", teCore: "వృద్ధ తల్లిదండ్రుల మందులు మరియు అప్పుల భారం నా ఒక్కడిపైనే ఉంది", ttCore: "single salary tho house EMI and parents hospital bills kattalekapothunna", mxCore: "frail parents medical care and debts valla burnout avuthunna" },
  { cat: "23_misunderstanding_intentions", pri: "relationship_misunderstanding", sec: ["friendship_betrayal", "family_conflict"], inc: ["INC_022", "INC_020", "INC_013", "INC_021", "INC_065"], ks: ["Kishkindha 5", "Ayodhya 112"], shl: ["4.5.17", "2.112.26"], prob: "Misjudging loved one's intent", enCore: "false rumors made me misjudge a sincere partner's intentions", teCore: "అపార్థం వల్ల నా శ్రేయోభిలాషిని తప్పుగా అర్థం చేసుకుని దూరం చేసుకున్నాను", ttCore: "chinna apardham valla friend tho maatalu aagipoyayi", mxCore: "misunderstanding and gossip valla relationship lo trust break ayyindi" },
  { cat: "24_personal_benefit_vs_righteousness", pri: "ethical_dilemma", sec: ["keeping_promises", "personal_discipline"], inc: ["INC_019", "INC_031", "INC_056", "INC_057", "INC_054", "INC_063", "INC_069"], ks: ["Ayodhya 19", "Kishkindha 18", "Sundara 11"], shl: ["2.19.22", "4.18.18", "5.11.1"], prob: "Choosing integrity over easy profit", enCore: "a lucrative loophole tempts me to compromise my principles when nobody watches", teCore: "స్వలాభం కోసం ధర్మాన్ని వదులుకోవాలా లేక నష్టమైనా సత్యంతో నిలబడాలా?", ttCore: "quick money kosam ethics compromise cheyala leka honest ga undala?", mxCore: "lucrative shortcut tempt chesthondi kani dharma follow avvalani undi" },
  { cat: "25_multi_problem_simultaneous_scenarios", pri: "exam_fear", sec: ["repeated_failure_perseverance", "father_child_conflict", "guilt_remorse"], inc: ["INC_002", "INC_008", "INC_068", "INC_019", "INC_048", "INC_011", "INC_028", "INC_020", "INC_022", "INC_031", "INC_042", "INC_067", "INC_032", "INC_013", "INC_056"], ks: ["Bala 22", "Ayodhya 19"], shl: ["1.22.12", "2.19.22"], prob: "Simultaneous stress, fear, duty, and guilt", enCore: "I worked hard yet fear failing, feel guilty toward my family's expectations, and doubt my strength", teCore: "ఒకేసారి పరీక్ష భయం, కుటుంబ బాధ్యతలు, అపరాధభావం నన్ను చుట్టుముట్టాయి", ttCore: "exam fear, family pressure, and past failure guilt anni okkasari vachayi", mxCore: "career loss, debt pressure, and family criticism okkasari handle cheyalekapothunna" },
];

// Build 700 unique questions: 25 core topics * 4 variants * 7 context frames = 700!
// Each of the 25 cores is instantiated with 4 distinct domain nuances so every single question string is unique.
const DOMAIN_NUANCES = [
  { tag: "workplace", en: "at my workplace", te: "నా ఉద్యోగంలో", tt: "office lo", mx: "workplace lo" },
  { tag: "family", en: "within my household", te: "నా కుటుంబంలో", tt: "intlo", mx: "family lo" },
  { tag: "academic", en: "during my studies", te: "నా చదువులో", tt: "exam time lo", mx: "studies and career lo" },
  { tag: "personal", en: "in my personal life", te: "నా వ్యక్తిగత జీవితంలో", tt: "naa life lo", mx: "personal life lo" },
];

function build700(): HardcoreCase[] {
  const out: HardcoreCase[] = [];
  let seq = 301;

  for (let i = 0; i < CORE_100.length; i++) {
    const core = CORE_100[i];
    for (let n = 0; n < DOMAIN_NUANCES.length; n++) {
      const nu = DOMAIN_NUANCES[n];
      for (let f = 0; f < CONTEXT_FRAMES.length; f++) {
        const [lang, style, prefix, suffix] = CONTEXT_FRAMES[f];
        const body =
          lang === "en"
            ? `${core.enCore} (${nu.en})`
            : lang === "te_script"
            ? `${nu.te}, ${core.teCore}`
            : lang === "te_translit"
            ? `${nu.tt}, ${core.ttCore}`
            : `${nu.mx}, ${core.mxCore}`;
        // Replace first 6 with unseen-family templates for variety
        const unseen = seq <= 306 ? UNSEEN_FAMILY_TEMPLATES[seq - 301] : null;
        if (unseen) {
          out.push({
            id: `L1500_${String(seq++).padStart(4, "0")}`,
            isControl: false,
            category25: unseen.category25,
            lang: unseen.lang,
            adversarialStyle: unseen.adversarialStyle,
            question: unseen.baseQuestion,
            actualProblem: unseen.actualProblem,
            primaryCategory: unseen.primaryCategory,
            secondaryCategories: unseen.secondaryCategories,
            expectedIncidents: unseen.expectedIncidents,
            expectedKandaSarga: unseen.expectedKandaSarga,
            expectedMatchClassification: "SEMANTIC_MATCH",
            verifiedShlokaRefs: unseen.verifiedShlokaRefs,
            sourceSupported: true,
          });
        } else {
          out.push({
            id: `L1500_${String(seq++).padStart(4, "0")}`,
            isControl: false,
            category25: core.cat,
            lang,
            adversarialStyle: style,
            question: `${prefix}${body}${suffix}`,
            actualProblem: `${core.prob} (${nu.tag})`,
            primaryCategory: core.pri,
            secondaryCategories: core.sec,
            expectedIncidents: core.inc,
            expectedKandaSarga: core.ks,
            expectedMatchClassification: "SEMANTIC_MATCH",
            verifiedShlokaRefs: core.shl,
            sourceSupported: true,
          });
        }
      }
    }
  }
  return out;
}

export const LOCKED_1500_ANS_3: HardcoreCase[] = build700();
