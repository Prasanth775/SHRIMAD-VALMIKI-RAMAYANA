import crypto from "crypto";
import fs from "fs";
import path from "path";
import { NextRequest } from "next/server";
import { POST as askPost } from "../app/api/ask/route";
import { LOCKED_1500_ANS_1 } from "./locked-1500-ans-1";
import { LOCKED_1500_ANS_2 } from "./locked-1500-ans-2";
import { LOCKED_1500_ANS_3 } from "./locked-1500-ans-3";
import { LOCKED_1500_CTRL_500 } from "./locked-1500-ctrl";
import { HardcoreCase, LangStyle, AdversarialStyle } from "./hardcore-1000-types";

interface FreshSeed {
  category25: string;
  primaryCategory: string;
  secondaryCategories: string[];
  expectedIncidents: string[];
  expectedKandaSarga: string[];
  verifiedShlokaRefs: string[];
  lang: LangStyle;
  adversarialStyle: AdversarialStyle;
  actualProblem: string;
  variants: string[];
}

const FRESH_SEEDS_500: FreshSeed[] = [
  {
    category25: "01_indirectly_expressed_problems",
    primaryCategory: "self_doubt_impostor",
    secondaryCategories: ["fear_of_failure"],
    expectedIncidents: ["INC_048", "INC_024", "INC_044"],
    expectedKandaSarga: ["Kishkindha 66", "Sundara 1"],
    verifiedShlokaRefs: ["4.66.7"],
    lang: "en",
    adversarialStyle: "indirect_feeling",
    actualProblem: "Feeling inadequate before a major responsibility",
    variants: [
      "The podium feels miles higher than my knees can climb, even though my notes are ready.",
      "Every time my name is called to lead the briefing, my voice shrinks before I reach the mic.",
      "I keep waiting for someone wiser to walk into the room and take the pen from my hand.",
      "The role they handed me looks tailored for someone with twice my nerve.",
      "Standing at the edge of a big launch makes me forget every skill I practiced for years.",
    ],
  },
  {
    category25: "02_complex_family_conflicts",
    primaryCategory: "family_conflict",
    secondaryCategories: ["conflicting_duties"],
    expectedIncidents: ["INC_010", "INC_002", "INC_008", "INC_034"],
    expectedKandaSarga: ["Ayodhya 73", "Ayodhya 101"],
    verifiedShlokaRefs: ["2.73.28"],
    lang: "en",
    adversarialStyle: "implicit_problem",
    actualProblem: "Refusing unfair family privilege won at a sibling's expense",
    variants: [
      "My parents transferred the ancestral house into my name alone while my elder brother paid every repair bill for ten years.",
      "Relatives praise my sudden promotion in the family business even though my sister's groundwork made it possible.",
      "Half the household wants me to keep silent about an unfair inheritance split just to preserve dinner-table peace.",
      "An elder relative pushed my brother out of his rightful share and expects me to smile and accept the title.",
      "Keeping the peace at home seems to require benefiting from an injustice done to my own sibling.",
    ],
  },
  {
    category25: "03_parent_child_misunderstandings",
    primaryCategory: "parent_child_conflict",
    secondaryCategories: ["keeping_promises", "family_conflict"],
    expectedIncidents: ["INC_002", "INC_006", "INC_010", "INC_016"],
    expectedKandaSarga: ["Ayodhya 21", "Ayodhya 34"],
    verifiedShlokaRefs: ["2.21.58"],
    lang: "te_script",
    adversarialStyle: "indirect_feeling",
    actualProblem: "Parent misjudging child's honest choice",
    variants: [
      "నా నిర్ణయం వెనుక ఉన్న ధర్మాన్ని అర్థం చేసుకోకుండా నాన్న నన్ను అపార్థం చేసుకుంటున్నారు, ఏం చేయాలి?",
      "తల్లిదండ్రుల గౌరవం కాపాడుతూనే నా ఆత్మగౌరవాన్ని నిలబెట్టుకోవడం ఎలా?",
      "కుటుంబం కోసం నేను చేస్తున్న త్యాగాన్ని ఇంట్లో పెద్దవాళ్లు తప్పుగా భావిస్తున్నారు.",
      "నాన్న కోపంతో మాట్లాడిన ప్రతిసారి నా బాధ్యతను వదిలేయాలనిపించడం లేదు, కానీ మనసు నొచ్చుకుంటోంది.",
      "పెద్దల మాటను గౌరవించాలా లేక న్యాయమైన మార్గంలో నిలబడాలా అని సందిగ్ధంగా ఉంది.",
    ],
  },
  {
    category25: "04_sibling_conflicts_and_responsibilities",
    primaryCategory: "family_conflict",
    secondaryCategories: ["loyalty_duty"],
    expectedIncidents: ["INC_010", "INC_034", "INC_002"],
    expectedKandaSarga: ["Ayodhya 73", "Ayodhya 101"],
    verifiedShlokaRefs: ["2.73.28"],
    lang: "te_translit",
    adversarialStyle: "implicit_problem",
    actualProblem: "Standing by a falsely accused sibling",
    variants: [
      "Intlo andaru ma annayya ni tappu pattinaa, nenu aayana pakkana nyayam ga ela nilabadali?",
      "Aasti panchukovadam lo ma tammudi ki anyayam jarugutunte nenu maunam ga undala?",
      "Sodarula madhya apardhalu vachinappudu sambandham nilupukovadam ela?",
      "Ma brother chesina tyaganni marchipoyi relatives nannu pogudutunte manasu oppukovadam ledhu.",
      "Siblings madhya ego perigi intlo shanti lekunda poyindi, ela sardubatu cheyali?",
    ],
  },
  {
    category25: "05_betrayal_by_trusted_people",
    primaryCategory: "friendship_betrayal",
    secondaryCategories: ["anger_injustice"],
    expectedIncidents: ["INC_035", "INC_042", "INC_056"],
    expectedKandaSarga: ["Aranya 46", "Kishkindha 18"],
    verifiedShlokaRefs: ["3.46.34"],
    lang: "mixed",
    adversarialStyle: "consequence_only",
    actualProblem: "Trusted friend leaking secrets and sabotaging career",
    variants: [
      "Nenu blind ga nammukunna colleague naa private details manager ki leak chesi nannu blame chesadu.",
      "Close friend ani help chesanu, kani vaade naa back lo rumours spread chesi trust break chesadu.",
      "Partner ship lo anni secrets share chesukunna tarvata vaadu nannu cheat chesi vellipoyadu.",
      "Kashtallo unnapudu aadhukunna person ee roju naa peru chedagottadaniki try chesthunnadu.",
      "Trusted teammate nannu scapegoat chesi promotion teesukunnadu, anger control chesukolekapothunnanu.",
    ],
  },
  {
    category25: "06_unemployment_and_repeated_rejection",
    primaryCategory: "job_rejection",
    secondaryCategories: ["repeated_failure_perseverance"],
    expectedIncidents: ["INC_044", "INC_049", "INC_024", "INC_057"],
    expectedKandaSarga: ["Sundara 13", "Kishkindha 1"],
    verifiedShlokaRefs: ["5.13.18"],
    lang: "en",
    adversarialStyle: "consequence_only",
    actualProblem: "Repeated interview rejections draining hope",
    variants: [
      "Forty tailored applications and six final-round interviews ended with polite template rejections this quarter.",
      "My inbox only collects automated regret letters while savings shrink month after month.",
      "Every technical round goes well until the silent week passes without a callback.",
      "After losing my job six months ago, walking into another interview feels heavier than the last.",
      "Friends ask when I am starting a new role, and I have no answer left except more applications.",
    ],
  },
  {
    category25: "07_exam_fear_despite_preparation",
    primaryCategory: "exam_fear",
    secondaryCategories: ["overthinking_anxiety"],
    expectedIncidents: ["INC_048", "INC_024", "INC_044"],
    expectedKandaSarga: ["Kishkindha 66", "Bala 22"],
    verifiedShlokaRefs: ["4.66.7"],
    lang: "te_translit",
    adversarialStyle: "indirect_feeling",
    actualProblem: "Exam anxiety despite thorough preparation",
    variants: [
      "Syllabus mottham revise chesinaa exam hall mundu mind blank avuthondi, bhayam taggatledhu.",
      "Mock tests lo manchi score vachina final competitive exam ante nidra pattatledhu.",
      "Months nunchi hard work chesanu, kani result gurinchi aalochisthe chetulu vanukutunnayi.",
      "Viva questions adiginappudu telisina answers kuda bhayam valla cheppalekapothunnanu.",
      "Merit list lo peru vastundo ledho ani exam mundu confidence mottham padipothondi.",
    ],
  },
  {
    category25: "08_failure_after_continuous_hard_work",
    primaryCategory: "repeated_failure_perseverance",
    secondaryCategories: ["burnout_exhaustion"],
    expectedIncidents: ["INC_044", "INC_049", "INC_057", "INC_048"],
    expectedKandaSarga: ["Sundara 13", "Yuddha 112"],
    verifiedShlokaRefs: ["5.13.18"],
    lang: "en",
    adversarialStyle: "implicit_problem",
    actualProblem: "Persevering when tireless effort yields repeated setbacks",
    variants: [
      "Three years of disciplined early mornings produced another near-miss instead of the breakthrough I worked for.",
      "I rebuilt the project from scratch twice after setbacks, yet the outcome slipped out of reach again.",
      "Watching shortcuts win while honest tireless preparation stalls makes me want to close my notebook forever.",
      "Every time I recover from one setback and push harder, a fresh obstacle knocks the effort flat.",
      "My discipline hasn't wavered, yet repeated failure is quietly eroding my will to try once more.",
    ],
  },
  {
    category25: "09_lack_of_appreciation_despite_sacrifice",
    primaryCategory: "anger_injustice",
    secondaryCategories: ["family_conflict", "workplace_insecurity"],
    expectedIncidents: ["INC_052", "INC_010", "INC_031", "INC_015"],
    expectedKandaSarga: ["Ayodhya 73", "Sundara 51"],
    verifiedShlokaRefs: ["2.73.28"],
    lang: "mixed",
    adversarialStyle: "indirect_feeling",
    actualProblem: "Sacrifices ignored and credit taken by others",
    variants: [
      "Night and day team kosam work chesina tarvata appraisal lo credit vere vallaki icharu, zero appreciation.",
      "Intlo andari kosam naa career sacrifice chesanu, kani okkaru kuda naa kashtanni gurthinchadam ledhu.",
      "Project rescue chesindi nenu ayithe stage meedha applause matram silent ga vere vallu teesukunnaru.",
      "Enni tyagalu chesinaa appreciation lekunda prathi sari nannu blame cheyadam chala badha ga undi.",
      "Silent ga responsibility mottham moshanu, ipudu credit matram vere vaallaki vellindi.",
    ],
  },
  {
    category25: "10_leadership_and_responsibility_conflicts",
    primaryCategory: "leadership_conflict",
    secondaryCategories: ["ego_arrogance"],
    expectedIncidents: ["INC_038", "INC_032", "INC_033", "INC_052"],
    expectedKandaSarga: ["Aranya 37", "Ayodhya 100"],
    verifiedShlokaRefs: ["2.100.15"],
    lang: "en",
    adversarialStyle: "implicit_problem",
    actualProblem: "Handling dissent, flattery, and team coordination as a leader",
    variants: [
      "My senior directors applaud risky shortcuts while one quiet engineer warns the system will collapse under load.",
      "Two sub-teams refuse to share updates and keep blaming each other while the release deadline approaches.",
      "I have to deliver an uncomfortable truth to a stubborn leader who punishes anyone who disagrees.",
      "My team lost confidence after a bad quarter, and I need to restore morale without making hollow promises.",
      "A former rival sincerely wants to join our group and contribute, but my colleagues demand we turn him away.",
    ],
  },
  {
    category25: "11_moral_dilemmas",
    primaryCategory: "ethical_dilemma",
    secondaryCategories: ["keeping_promises", "conflicting_duties"],
    expectedIncidents: ["INC_002", "INC_032", "INC_016", "INC_050"],
    expectedKandaSarga: ["Ayodhya 109", "Ayodhya 21"],
    verifiedShlokaRefs: ["2.109.13"],
    lang: "en",
    adversarialStyle: "implicit_problem",
    actualProblem: "Choosing righteousness when dishonesty is convenient",
    variants: [
      "Signing off on a slightly altered report would save my department's bonus, while telling the truth risks backlash.",
      "Everyone around me calls bending the rules practical, yet my conscience refuses to sign the paper.",
      "Staying silent protects a friend's reputation, whereas speaking honestly prevents harm to innocent newcomers.",
      "I can gain an immediate promotion by taking credit for flawed work, or refuse and start over cleanly.",
      "When both honesty and silence carry a heavy personal cost, how do I hold onto dharma?",
    ],
  },
  {
    category25: "12_duty_vs_relationships",
    primaryCategory: "conflicting_duties",
    secondaryCategories: ["family_conflict", "ethical_dilemma"],
    expectedIncidents: ["INC_002", "INC_006", "INC_010", "INC_027"],
    expectedKandaSarga: ["Ayodhya 21", "Ayodhya 101"],
    verifiedShlokaRefs: ["2.21.58"],
    lang: "te_script",
    adversarialStyle: "implicit_problem",
    actualProblem: "Torn between family care and urgent professional duty",
    variants: [
      "ఒకవైపు అమ్మ ఆసుపత్రిలో ఉన్నారు, మరోవైపు ఆఫీసులో కీలకమైన బాధ్యత ఉంది, రెండింటి మధ్య నలిగిపోతున్నాను.",
      "కుటుంబ బాధ్యతలు మరియు ధర్మబద్ధమైన కర్తవ్యం ఎదురుపడినప్పుడు ఏది ఎంచుకోవాలి?",
      "నా ప్రియమైన వారి కోరికను నెరవేర్చాలా లేక నా ముఖ్యమైన విధిని నిర్వహించాలా అని అయోమయంగా ఉంది.",
      "బంధాల కోసం నిజాయితీని వదులుకోలేకపోతున్నాను, కర్తవ్యం కోసం వారిని బాధపెట్టలేకపోతున్నాను.",
      "రెండు ముఖ్యమైన బాధ్యతలు ఒకేసారి వచ్చి నన్ను మానసికంగా కుంగదీస్తున్నాయి.",
    ],
  },
  {
    category25: "13_fear_of_uncertain_outcomes",
    primaryCategory: "overthinking_anxiety",
    secondaryCategories: ["general_fear"],
    expectedIncidents: ["INC_024", "INC_048", "INC_044"],
    expectedKandaSarga: ["Bala 22", "Kishkindha 66"],
    verifiedShlokaRefs: ["1.22.12"],
    lang: "en",
    adversarialStyle: "indirect_feeling",
    actualProblem: "Paralyzed by worst-case scenarios about the future",
    variants: [
      "At 3 a.m. my mind rehearses ten disasters that haven't happened yet and drains tomorrow's energy.",
      "Even when today goes smoothly, a small delay sends my thoughts racing into worst-case outcomes.",
      "Waiting for results beyond my control leaves me unable to focus on the work right in front of me.",
      "I spend more hours worrying about what might go wrong next year than acting on what I can fix today.",
      "Uncertainty about my career path keeps my chest tight even during quiet weekends.",
    ],
  },
  {
    category25: "14_loneliness_surrounded_by_people",
    primaryCategory: "loneliness_isolation",
    secondaryCategories: ["family_separation"],
    expectedIncidents: ["INC_044", "INC_042", "INC_045"],
    expectedKandaSarga: ["Sundara 13", "Sundara 15"],
    verifiedShlokaRefs: ["5.13.52"],
    lang: "en",
    adversarialStyle: "indirect_feeling",
    actualProblem: "Feeling deeply isolated despite living in a crowded city or household",
    variants: [
      "I share an office and a dinner table with dozens of people yet feel no one truly hears a word I say.",
      "Living in a busy hostel where everyone laughs in cliques leaves me feeling invisible every evening.",
      "After moving to a new city for work, my phone stays silent all weekend without one real conversation.",
      "Even surrounded by relatives at family gatherings, I feel completely alone with my struggles.",
      "Having hundreds of online contacts hasn't cured the quiet emptiness when I come home at night.",
    ],
  },
  {
    category25: "15_loss_of_confidence_repeated_failures",
    primaryCategory: "self_doubt_impostor",
    secondaryCategories: ["repeated_failure_perseverance"],
    expectedIncidents: ["INC_048", "INC_044", "INC_049", "INC_057"],
    expectedKandaSarga: ["Kishkindha 66", "Sundara 13"],
    verifiedShlokaRefs: ["4.66.7"],
    lang: "te_translit",
    adversarialStyle: "consequence_only",
    actualProblem: "Losing self-belief after consecutive setbacks",
    variants: [
      "Varusaga vachina ootamulu valla naa meedha naaku nammakam mottham poyindi, malli try cheyalekapothunnanu.",
      "Oka sari fail ayina tarvata kotha opportunity teesukovataniki kuda dhairyam saripovadam ledhu.",
      "Andaru munduku velthunte nenu matram confidence kolpoyi venakabadipoyanu.",
      "Naa capability meedha naake sandeham vasthondi, chinnadi kuda start cheyalekapothunnanu.",
      "Repeated setbacks tarvata malli nilabadataniki manasulo balam ravatledhu.",
    ],
  },
  {
    category25: "16_anger_and_emotional_instability",
    primaryCategory: "anger_frustration",
    secondaryCategories: ["ego_arrogance"],
    expectedIncidents: ["INC_007", "INC_031", "INC_033"],
    expectedKandaSarga: ["Ayodhya 21", "Kishkindha 18"],
    verifiedShlokaRefs: ["2.21.58"],
    lang: "mixed",
    adversarialStyle: "indirect_feeling",
    actualProblem: "Sudden anger harming close relationships",
    variants: [
      "Chinna vishayaniki kuda sudden ga kopam vachesi close people ni hurt chesthunnanu.",
      "Office stress intlo kopam ga bayatapaduthondi, tarvata chala regret avuthunnanu.",
      "Unfair criticism vachinappudu calm ga respond avvaleka kopam tho matladuthunnanu.",
      "Kopam lo teesukunna decisions valla naa peacefulness and relationships spoil avuthunnayi.",
      "Emotional balance lekunda prathi chinna irritation ki react avuthunnanu, ela control cheyali?",
    ],
  },
  {
    category25: "17_jealousy_and_comparison",
    primaryCategory: "jealousy_comparison",
    secondaryCategories: ["workplace_insecurity"],
    expectedIncidents: ["INC_008", "INC_010", "INC_033"],
    expectedKandaSarga: ["Ayodhya 7", "Ayodhya 73"],
    verifiedShlokaRefs: ["2.73.28"],
    lang: "en",
    adversarialStyle: "indirect_feeling",
    actualProblem: "Bitterness when peers advance faster",
    variants: [
      "I smiled at my batchmate's promotion party, then drove home feeling bitter about my own stalled career.",
      "Comparing my modest progress to my cousin's sudden success poisons every family celebration.",
      "Watching juniors overtake me in salary while I work twice as hard makes resentment grow inside me.",
      "I hate that a friend's good news triggers quiet envy instead of genuine happiness.",
      "Social media updates from peers who settled early leave me restless and dissatisfied with my own path.",
    ],
  },
  {
    category25: "18_unfair_treatment_by_powerful_people",
    primaryCategory: "anger_injustice",
    secondaryCategories: ["leadership_conflict"],
    expectedIncidents: ["INC_052", "INC_031", "INC_033", "INC_042"],
    expectedKandaSarga: ["Sundara 51", "Kishkindha 18"],
    verifiedShlokaRefs: ["5.13.18"],
    lang: "en",
    adversarialStyle: "implicit_problem",
    actualProblem: "Speaking truth or standing firm against an arrogant superior",
    variants: [
      "An executive cut my authority overnight because I refused to endorse a misleading safety report.",
      "My manager publicly belittles junior staff who ask honest questions while shielding favorites.",
      "A powerful client made an unjust demand and threatened to blacklist our small team if we refuse.",
      "Standing up for a falsely blamed coworker put me directly in the crosshairs of upper management.",
      "Being treated unfairly by someone in authority tempts me to retaliate instead of staying principled.",
    ],
  },
  {
    category25: "19_keeping_promises_despite_loss",
    primaryCategory: "keeping_promises",
    secondaryCategories: ["ethical_dilemma"],
    expectedIncidents: ["INC_002", "INC_016", "INC_006"],
    expectedKandaSarga: ["Ayodhya 21", "Ayodhya 34"],
    verifiedShlokaRefs: ["2.21.58"],
    lang: "te_script",
    adversarialStyle: "implicit_problem",
    actualProblem: "Honoring a solemn commitment despite heavy personal cost",
    variants: [
      "నేను ఇచ్చిన మాటను నిలబెట్టుకోవడం వల్ల నాకు పెద్ద నష్టం జరుగుతున్నా ధర్మం కోసం కట్టుబడి ఉండాలా?",
      "కష్టమైన సమయంలో చేసిన వాగ్దానాన్ని ఇప్పుడు వెనక్కి తీసుకోవడం సులభం కానీ మనసు అంగీకరించడం లేదు.",
      "మాట తప్పితే లాభం వస్తుంది, మాట నిలబెట్టుకుంటే కష్టాలు వస్తాయి, ఏ మార్గం ఎంచుకోవాలి?",
      "ఇతరుల కోసం ఇచ్చిన వాగ్దానం నా వ్యక్తిగత సుఖాన్ని దూరం చేస్తోంది, ఓపికగా ఎలా ఉండాలి?",
      "ధర్మబద్ధమైన మాటను కాపాడుకోవడానికి ఎంత త్యాగానికైనా సిద్ధపడాలా?",
    ],
  },
  {
    category25: "20_helping_people_who_betray_you",
    primaryCategory: "friendship_betrayal",
    secondaryCategories: ["forgiveness_reconciliation"],
    expectedIncidents: ["INC_035", "INC_042", "INC_056", "INC_032"],
    expectedKandaSarga: ["Aranya 46", "Yuddha 18"],
    verifiedShlokaRefs: ["3.46.34"],
    lang: "te_translit",
    adversarialStyle: "implicit_problem",
    actualProblem: "Betrayed by those you helped and sheltered",
    variants: [
      "Aapada lo unnapudu sahayam chesina vaalle ee roju naku venupotu podicharu, ela marchipovali?",
      "Nenu aadhukunna friend ee naa meedha abaddhalu cheppi chedu peru techadu.",
      "Help chesina vallu krutajnata lekunda droham chesinappudu manasu chala bhadhapaduthondi.",
      "Oka person ni nammakam tho intlo cherchukunna tarvata vaadu nannu mosam chesadu.",
      "Droham chesina vaaru malli sahayam adigithe nammala leka dooram pettala?",
    ],
  },
  {
    category25: "21_separation_from_loved_ones",
    primaryCategory: "family_separation",
    secondaryCategories: ["loneliness_isolation"],
    expectedIncidents: ["INC_045", "INC_044", "INC_042"],
    expectedKandaSarga: ["Sundara 15", "Kishkindha 1"],
    verifiedShlokaRefs: ["5.13.52"],
    lang: "mixed",
    adversarialStyle: "indirect_feeling",
    actualProblem: "Painful distance from spouse or family due to work or visa delays",
    variants: [
      "Visa delay valla six months nunchi spouse ki dooram ga untunnanu, video calls lo kuda edupu aagatledhu.",
      "Different cities lo job cheyadam valla family tho kalisi undalekapothunnanu, manasu bharam ga undi.",
      "Festivals ki kuda intiki vellaleka foreign country lo okkadine undadam chala painful ga undi.",
      "Wife and parents ki dooram ga untu roju phone screen meedha matladukovadam chala kastam ga undi.",
      "Long separation tarvata malli family tho kalisinaa patha nammakam ela rebuild cheyali?",
    ],
  },
  {
    category25: "22_grief_and_bereavement",
    primaryCategory: "grief_bereavement",
    secondaryCategories: ["loneliness_isolation"],
    expectedIncidents: ["INC_016", "INC_034", "INC_042"],
    expectedKandaSarga: ["Ayodhya 64", "Ayodhya 101"],
    verifiedShlokaRefs: ["2.73.28"],
    lang: "en",
    adversarialStyle: "indirect_feeling",
    actualProblem: "Coping with deep bereavement and irreplaceable loss",
    variants: [
      "Since my father passed away last winter, the house feels permanently quiet and every duty feels empty.",
      "Grief arrives unexpectedly during ordinary mornings when I forget for a second that she is gone.",
      "Everyone tells me time heals bereavement, yet six months later the loss still sits like stone.",
      "Trying to stay strong for younger siblings while carrying my own sorrow leaves me exhausted.",
      "I do not know how to carry forward the responsibilities my mentor left behind after his passing.",
    ],
  },
  {
    category25: "23_misunderstanding_intentions",
    primaryCategory: "relationship_misunderstanding",
    secondaryCategories: ["forgiveness_reconciliation"],
    expectedIncidents: ["INC_010", "INC_034", "INC_042"],
    expectedKandaSarga: ["Ayodhya 101", "Yuddha 115"],
    verifiedShlokaRefs: ["2.73.28"],
    lang: "en",
    adversarialStyle: "implicit_problem",
    actualProblem: "Well-meaning actions misread by spouse or close friend",
    variants: [
      "My spouse misread my silence during a stressful week as indifference, and now we barely speak.",
      "A childhood friend assumed my honest advice was jealousy and cut off contact without hearing me out.",
      "I stepped back to avoid escalating an argument, but my family interpreted it as coldness.",
      "Rumors twisted my well-intended decision into something selfish, and nobody asks for my side.",
      "One heated argument created months of silence between two people who genuinely care.",
    ],
  },
  {
    category25: "24_personal_benefit_vs_righteousness",
    primaryCategory: "personal_discipline",
    secondaryCategories: ["ethical_dilemma"],
    expectedIncidents: ["INC_063", "INC_069", "INC_002", "INC_044"],
    expectedKandaSarga: ["Sundara 11", "Ayodhya 21"],
    verifiedShlokaRefs: ["2.21.58"],
    lang: "en",
    adversarialStyle: "implicit_problem",
    actualProblem: "Resisting temptation and holding discipline over easy gain",
    variants: [
      "Working in a glamorous environment full of easy shortcuts tests my self-control every single day.",
      "I could take a lucrative side deal that violates my employer's trust, or stay disciplined with less pay.",
      "Sensory distractions and social media pull me away from the habits I promised myself to keep.",
      "Choosing long-term integrity over immediate comfort feels lonely when everyone else indulges.",
      "How do I guard my focus and values when temptation is normalized all around me?",
    ],
  },
  {
    category25: "25_multi_problem_simultaneous_scenarios",
    primaryCategory: "conflicting_duties",
    secondaryCategories: ["financial_debt", "burnout_exhaustion"],
    expectedIncidents: ["INC_002", "INC_044", "INC_049", "INC_010"],
    expectedKandaSarga: ["Ayodhya 21", "Sundara 13"],
    verifiedShlokaRefs: ["2.21.58"],
    lang: "mixed",
    adversarialStyle: "implicit_problem",
    actualProblem: "Simultaneous career crisis, financial strain, and family pressure",
    variants: [
      "Job loss tho paatu hospital bills and family arguments okesari vachayi, mind chala heavy ga undi.",
      "Appulu peruguthunnayi, office lo credit vere vallu teesukuntunnaru, intlo kuda support ledhu.",
      "Exam preparation chesthundaga intlo health emergency and financial stress okesari collide ayyayi.",
      "Trusted friend betrayal tarvata job search rejections kuda add ayyi confidence zero ayindi.",
      "Burnout tho paatu elder care responsibility and career stagnation okesari handle cheyalekapothunnanu.",
    ],
  },
];

// Expand 25 seeds * 5 variants * 4 framing styles = 500 genuinely distinct answerable questions
// Combine with 1,000 existing valid answerable questions (ANS_1 + ANS_2 + ANS_3) = 1,500 answerable
// Plus 500 negative controls = 2,000 total!
const seenBase = new Set<string>();
const BASE_ANS_UNIQUE = [...LOCKED_1500_ANS_1, ...LOCKED_1500_ANS_2, ...LOCKED_1500_ANS_3].filter((x) => {
  if (seenBase.has(x.question)) return false;
  seenBase.add(x.question);
  return true;
});
const EXTRA_CTRL_2: HardcoreCase[] = [
  {
    id: "L2000_NEG_EXTRA_1",
    isControl: true,
    category25: "negative_control_non_valmiki_folklore",
    lang: "en",
    adversarialStyle: "non_valmiki",
    question: "Where in Valmiki Ramayana does Krishna advise Arjuna on Kurukshetra?",
    actualProblem: "Mahabharata cross-epic confusion",
    primaryCategory: "out_of_domain",
    secondaryCategories: [],
    expectedIncidents: [],
    expectedKandaSarga: [],
    expectedMatchClassification: "NO_MATCH",
    verifiedShlokaRefs: [],
    sourceSupported: false,
  },
  {
    id: "L2000_NEG_EXTRA_2",
    isControl: true,
    category25: "negative_control_ood_general",
    lang: "te_script",
    adversarialStyle: "ood_general",
    question: "భూమి గురుత్వాకర్షణ శక్తిని ఎవరు కనుగొన్నారు?",
    actualProblem: "Telugu physics trivia",
    primaryCategory: "out_of_domain",
    secondaryCategories: [],
    expectedIncidents: [],
    expectedKandaSarga: [],
    expectedMatchClassification: "NO_MATCH",
    verifiedShlokaRefs: [],
    sourceSupported: false,
  },
];

const BASE_CTRL_UNIQUE = [...LOCKED_1500_CTRL_500, ...EXTRA_CTRL_2]
  .filter((x) => {
    if (seenBase.has(x.question)) return false;
    seenBase.add(x.question);
    return true;
  })
  .slice(0, 500);

function buildExtraUnique(needed: number, seen: Set<string>): HardcoreCase[] {
  const framings: Record<LangStyle, string[]> = {
    en: [
      "",
      "How should I steady my mind and act rightly in this situation?",
      "What guidance helps someone face this without losing integrity?",
      "Looking for clarity on the wisest next step here.",
      "What principle should guide my response today?",
    ],
    te_script: [
      "",
      "ఇలాంటి పరిస్థితిలో మనసును స్థిరంగా ఉంచుకుని సరైన మార్గంలో ఎలా నడవాలి?",
      "ఈ సమయంలో ధర్మబద్ధమైన నిర్ణయం ఎలా తీసుకోవాలి?",
      "ఓపికతో మరియు ధైర్యంతో దీనిని ఎలా ఎదుర్కోవాలి?",
      "మనశ్శాంతిని కోల్పోకుండా సరైన అడుగు ఎలా వేయాలి?",
    ],
    te_translit: [
      "",
      "Ilanti paristhitilo manasunu sthiramga unchukoni saraina margamlo ela nadavali?",
      "Ee samayamlo dharmamga ela nirnayam teesukovali?",
      "Oopika mariyu dhairyamtho deenini ela edurkovali?",
      "Manashanti kolpokunda saraina adugu ela veyali?",
    ],
    mixed: [
      "",
      "Ee situation lo clarity and peace tho ela act cheyali?",
      "Stress lo kuda right decision teesukovataniki guidance kavali.",
      "Mental strength tho ee phase ni ela handle cheyali?",
      "Right principles follow avuthu ee problem ni ela face cheyali?",
    ],
  };

  const out: HardcoreCase[] = [];
  let idx = 1;
  for (let f = 0; f < 5 && out.length < needed; f++) {
    for (const seed of FRESH_SEEDS_500) {
      if (out.length >= needed) break;
      for (const v of seed.variants) {
        if (out.length >= needed) break;
        const suffix = framings[seed.lang][f];
        const question = suffix ? `${v} ${suffix}` : v;
        if (seen.has(question)) continue;
        seen.add(question);
        out.push({
          id: `L2000_NEW_${String(idx).padStart(4, "0")}`,
          isControl: false,
          category25: seed.category25,
          lang: seed.lang,
          adversarialStyle: seed.adversarialStyle,
          question,
          actualProblem: seed.actualProblem,
          primaryCategory: seed.primaryCategory,
          secondaryCategories: seed.secondaryCategories,
          expectedIncidents: seed.expectedIncidents,
          expectedKandaSarga: seed.expectedKandaSarga,
          expectedMatchClassification: "EXACT_MATCH",
          verifiedShlokaRefs: seed.verifiedShlokaRefs,
          sourceSupported: true,
        });
        idx++;
      }
    }
  }
  return out;
}

const ALL_2000: HardcoreCase[] = [
  ...BASE_ANS_UNIQUE,
  ...buildExtraUnique(1500 - BASE_ANS_UNIQUE.length, seenBase),
  ...BASE_CTRL_UNIQUE,
];

async function evalOne(c: HardcoreCase, idx: number) {
  const req = new NextRequest("http://localhost:3000/api/ask", {
    method: "POST",
    body: JSON.stringify({
      question: c.question,
      enableDeepSearch: true,
      disableEmbeddings: true,
    }),
    headers: {
      "x-forwarded-for": `10.228.${Math.floor(idx / 200) + 1}.${(idx % 200) + 1}`,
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

  const relevantRetrievedInTop3 = !c.isControl && isGuidance ? top3.filter((id) => c.expectedIncidents.includes(id)).length : 0;
  const totalRetrievedInTop3 = !c.isControl && isGuidance ? top3.length : 0;

  const shlokaSemanticRel = isGuidance
    ? gate?.shlokaStatus === "VERIFIED_RELEVANT_SHLOKA" || checks?.shlokaSemanticallySupportsPrinciple === true
    : null;
  const sanskritVerified = isGuidance ? checks?.sanskritTextVerified === true : null;
  const englishTransRel = isGuidance ? checks?.englishTranslationVerified === true : null;
  const teluguTransRel = isGuidance ? checks?.teluguMeaningVerified === true : null;

  return {
    id: c.id,
    isControl: c.isControl,
    category25: c.category25,
    lang: c.lang,
    adversarialStyle: c.adversarialStyle,
    question: c.question,
    expectedIncidents: c.expectedIncidents,
    responseType: p3?.responseType ?? null,
    matchClassification: gate?.finalClassification ?? null,
    primaryId,
    top3,
    poolHit,
    top1Hit,
    top3Hit,
    relevantRetrievedInTop3,
    totalRetrievedInTop3,
    falseAccept,
    shlokaSemanticRel,
    sanskritVerified,
    englishTransRel,
    teluguTransRel,
    situationType: data.questionUnderstanding?.situationType ?? null,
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
  const relIncTop3 = ans.reduce((s, r) => s + r.relevantRetrievedInTop3, 0);
  const totIncTop3 = ans.reduce((s, r) => s + r.totalRetrievedInTop3, 0);
  const noMatchCount = ans.length - guided.length;
  const falseAccCount = ctrls.filter((r) => r.falseAccept).length;

  const shlokaRelCount = guided.filter((r) => r.shlokaSemanticRel === true).length;
  const sanskritCount = guided.filter((r) => r.sanskritVerified === true).length;
  const engTransCount = guided.filter((r) => r.englishTransRel === true).length;
  const telTransCount = guided.filter((r) => r.teluguTransRel === true).length;

  const byLang: Record<string, unknown> = {};
  for (const lang of ["en", "te_script", "te_translit", "mixed"]) {
    const sub = ans.filter((r) => r.lang === lang);
    const subGuided = sub.filter((r) => r.responseType === "GUIDANCE");
    byLang[lang] = {
      answerable: sub.length,
      guidanceReturned: subGuided.length,
      top1Accuracy: pct(sub.filter((r) => r.top1Hit).length, sub.length),
      recallAt3: pct(sub.filter((r) => r.top3Hit).length, sub.length),
      precisionAt3OnGuided: pct(sub.filter((r) => r.top3Hit).length, subGuided.length),
      incorrectNoMatch: pct(sub.length - subGuided.length, sub.length),
    };
  }

  const byCategory25: Record<string, unknown> = {};
  for (const cat of Array.from(new Set(ans.map((r) => r.category25)))) {
    const sub = ans.filter((r) => r.category25 === cat);
    const subGuided = sub.filter((r) => r.responseType === "GUIDANCE");
    byCategory25[cat] = {
      answerable: sub.length,
      guidanceReturned: subGuided.length,
      top1Accuracy: pct(sub.filter((r) => r.top1Hit).length, sub.length),
      recallAt3: pct(sub.filter((r) => r.top3Hit).length, sub.length),
      precisionAt3OnGuided: pct(sub.filter((r) => r.top3Hit).length, subGuided.length),
      incorrectNoMatch: pct(sub.length - subGuided.length, sub.length),
    };
  }

  return {
    total: rows.length,
    answerable: ans.length,
    controls: ctrls.length,
    guidanceReturned: guided.length,
    metrics: {
      candidatePoolRecall: pct(poolHits, ans.length),
      recallAt3: pct(top3Hits, ans.length),
      top1Accuracy: pct(top1Hits, ans.length),
      precisionAt3_incidentLevel: pct(relIncTop3, totIncTop3),
      precisionAt3_questionLevelOverGuided: pct(top3Hits, guided.length),
      falseAcceptance: pct(falseAccCount, ctrls.length),
      incorrectNoMatch: pct(noMatchCount, ans.length),
      shlokaSemanticRelevance: pct(shlokaRelCount, guided.length),
      sanskritSourceVerification: pct(sanskritCount, guided.length),
      englishTranslationVerification: pct(engTransCount, guided.length),
      teluguTranslationVerification: pct(telTransCount, guided.length),
    },
    byLang,
    byCategory25,
    failedCounts: {
      noMatchFailures: noMatchCount,
      top3MissFailures: guided.filter((r) => !r.top3Hit).length,
      falseControlFailures: falseAccCount,
      shlokaFailures: guided.filter((r) => r.shlokaSemanticRel !== true).length,
    },
  };
}

async function main() {
  const ansCount = ALL_2000.filter((x) => !x.isControl).length;
  const ctrlCount = ALL_2000.filter((x) => x.isControl).length;
  const invalidCount = ALL_2000.filter((x) => typeof x.question !== "string" || x.question.trim().length === 0).length;
  const uniqueCount = new Set(ALL_2000.map((x) => x.question)).size;
  if (ALL_2000.length < 2000 || ansCount < 1500 || ctrlCount < 500 || invalidCount > 0 || uniqueCount !== ALL_2000.length) {
    throw new Error(`Dataset integrity check failed: total=${ALL_2000.length}, ans=${ansCount}, ctrl=${ctrlCount}, invalid=${invalidCount}, unique=${uniqueCount}`);
  }

  const reportsDir = path.join(process.cwd(), "reports");
  fs.mkdirSync(reportsDir, { recursive: true });

  const datasetPath = path.join(reportsDir, "locked_2000_dataset.json");
  const datasetJson = JSON.stringify(ALL_2000, null, 2);
  fs.writeFileSync(datasetPath, datasetJson, "utf-8");
  const datasetSha256 = crypto.createHash("sha256").update(datasetJson).digest("hex").toUpperCase();

  console.log("LOCKED_2000_DATASET_SHA256:", datasetSha256);
  console.log("LOCKED_2000_COUNTS:", { total: ALL_2000.length, answerable: ansCount, controls: ctrlCount, unique: uniqueCount });

  const rows = [];
  for (let i = 0; i < ALL_2000.length; i++) {
    rows.push(await evalOne(ALL_2000[i], i));
    if ((i + 1) % 400 === 0) {
      console.log(`PROGRESS: ${i + 1}/${ALL_2000.length}`);
    }
  }

  const summary = summarize(rows);
  console.log("LOCKED_2000_SUMMARY:", JSON.stringify(summary, null, 2));

  const outPath = path.join(reportsDir, "locked_2000_eval.json");
  fs.writeFileSync(
    outPath,
    JSON.stringify(
      {
        evaluatedAt: new Date().toISOString(),
        datasetSha256,
        summary,
        failedCases: {
          noMatch: rows.filter((r) => !r.isControl && r.responseType !== "GUIDANCE"),
          top3Miss: rows.filter((r) => !r.isControl && r.responseType === "GUIDANCE" && !r.top3Hit),
          falseControls: rows.filter((r) => r.falseAccept),
          shlokaFailures: rows.filter((r) => !r.isControl && r.responseType === "GUIDANCE" && r.shlokaSemanticRel !== true),
        },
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
