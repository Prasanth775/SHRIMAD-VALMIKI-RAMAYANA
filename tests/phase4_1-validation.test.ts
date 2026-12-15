import { describe, it, expect } from "vitest";
import fs from "fs";
import path from "path";
import { parseQuestion } from "../lib/nlp/question-understanding";
import { generatePhase3Answer } from "../lib/phase3/answer-generator";
import { getCorpusData } from "../lib/grounding/source-verifier";

interface CaseP41 {
  id: string;
  language: "english" | "telugu_script" | "telugu_translit" | "mixed";
  expectedLang: "english" | "telugu_script" | "telugu_transliteration" | "mixed";
  category: string;
  question: string;
}

function build400CasesP41(): CaseP41[] {
  const enSeeds: Array<[string, string]> = [
    ["exam_fear", "My surgical board exam starts tomorrow and I can't stop panicking."],
    ["job_rejection", "I'm unable to secure a job offer after eleven final interviews."],
    ["workplace_disrespect", "My team members disrespect me publicly during product reviews."],
    ["credit_stealing", "A teammate claimed my overnight outage fix as his own achievement."],
    ["ethical_dilemma", "Our director pressured me to falsify compliance logs before the audit."],
    ["betrayal", "A confidant I trusted leaked my personal family struggles at work."],
    ["family_duty", "I declined an overseas promotion so I could care for my elderly father."],
    ["family_conflict", "My family is constantly fighting over career and household choices."],
    ["family_misunderstanding", "My family doesn't understand my responsibilities and criticizes me daily."],
    ["grief", "Since my aunt passed away last winter, our house feels unbearably quiet."],
    ["anger_control", "When blamed unfairly at work, my temper erupts and I regret my words."],
    ["self_doubt", "Promoted to principal engineer, I worry I'm not capable enough to lead."],
    ["financial_burden", "Between hospital bills and rising rent, my paycheck runs out mid-month."],
    ["loneliness", "Moving to a remote town where I know nobody makes weekends lonely."],
    ["repeated_failure", "Five unsuccessful attempts at the civil service exam make me want to quit."],
    ["peer_comparison", "All my batchmates landed senior roles while I'm still struggling to catch up."],
    ["keeping_promises", "I pledged to fund my nephew's tuition even though it strains my savings."],
    ["discipline", "I set early study schedules every night, then waste hours on my phone."],
    ["forgiveness", "An old friend apologized for slandering me years ago, yet bitterness lingers."],
    ["typo_betrayal", "I am suffring from betrayl by my freind and feeling disapointed."],
  ];

  const tsSeeds: Array<[string, string]> = [
    ["exam_fear", "రేపు ఉదయం ఫైనల్ పరీక్ష ఉంది, భయంతో చదివినవన్నీ మర్చిపోతున్నాను."],
    ["job_rejection", "నాకు ఉద్యోగం రావడం లేదు, పది ఇంటర్వ్యూలలో తిరస్కరణ ఎదురైంది."],
    ["workplace_disrespect", "మీటింగ్‌లో అందరి ముందూ మేనేజర్ నా పనిని అవమానించారు."],
    ["credit_stealing", "నేను కష్టపడి చేసిన ప్రాజెక్టు క్రెడిట్‌ను సహోద్యోగి తనదిగా చెప్పుకున్నాడు."],
    ["ethical_dilemma", "నకిలీ ఆడిట్ రిపోర్టుపై సంతకం చేయమని పై అధికారి ఒత్తిడి చేస్తున్నారు."],
    ["betrayal", "ఎంతో నమ్మిన స్నేహితుడే నా రహస్యాన్ని అందరికీ చెప్పి మోసం చేశాడు."],
    ["family_duty", "అమ్మానాన్నల వైద్యం కోసం నా విదేశీ ఉద్యోగ అవకాశాన్ని వదులుకున్నాను."],
    ["family_conflict", "ఉద్యోగ నిర్ణయంపై ఇంట్లో నాన్నగారితో రోజూ గొడవలు జరుగుతున్నాయి."],
    ["family_misunderstanding", "నా కుటుంబ బాధ్యతలను ఇంట్లో ఎవరూ అర్థం చేసుకోవడం లేదు."],
    ["grief", "మా తాతయ్య మరణించినప్పటి నుండి ఇంట్లో ఏమీ తోచడం లేదు, చాలా బాధగా ఉంది."],
    ["anger_control", "అన్యాయం జరిగినప్పుడు నా కోపం అదుపు తప్పుతోంది."],
    ["self_doubt", "కొత్త బాధ్యతను నేను సమర్థవంతంగా నిర్వహించగలనా అని సందేహంగా ఉంది."],
    ["financial_burden", "ఇంటి అద్దె మరియు అప్పుల వాయిదాలతో ఆర్థిక భారం తట్టుకోలేకపోతున్నాను."],
    ["loneliness", "కొత్త నగరంలో మాట్లాడటానికి ఎవరూ లేక సాయంత్రాలు ఒంటరిగా గడుపుతున్నాను."],
    ["repeated_failure", "ఐదు సార్లు ప్రయత్నించినా పరీక్ష పాస్ కాలేదు, ఇక వదిలేయాలనిపిస్తోంది."],
    ["peer_comparison", "నా స్నేహితులంతా ఉన్నత స్థానాల్లో స్థిరపడ్డారు, నేను మాత్రం వెనుకబడిపోయాను."],
    ["keeping_promises", "చెల్లి చదువుకు సహాయం చేస్తానని ఇచ్చిన మాటను కష్టమైనా నిలబెట్టుకుంటున్నాను."],
    ["discipline", "రోజూ చదవాలని ప్రణాళిక వేసుకుంటాను కానీ ఫోన్ వల్ల దృష్టి మళ్ళుతోంది."],
    ["forgiveness", "తప్పు చేసిన బంధువు క్షమించమని అడిగినా నా మనసు శాంతించడం లేదు."],
    ["anger_injustice", "నా కష్టానికి గుర్తింపు రావడం లేదు, అందరి ముందు చులకన చేస్తున్నారు."],
  ];

  const ttSeeds: Array<[string, string]> = [
    ["exam_fear", "Repu board exam undi, bhayam tho chadivinadhi gurthu ravatledhu."],
    ["job_rejection", "Naku job ravatledu, chala interviews ichanu kani offer raledhu."],
    ["workplace_disrespect", "Karyalayam lo naa sahacharuulu nannu andari mundu avamanisthunnaru."],
    ["credit_stealing", "Nenu chesina project credit ni colleague thana peru tho submit chesadu."],
    ["ethical_dilemma", "Manager abaddham cheyamani pressure chesthunnadu, manasu oppukovatledhu."],
    ["betrayal", "Chala nammukunna snehithudu naa rahasyanni andariki cheppesadu."],
    ["family_duty", "Amma nanna seva cheyadaniki manchi abroad job offer vadilesanu."],
    ["family_conflict", "Nanna tho career choice gurinchi intlo roju godava jaruguthondi."],
    ["family_misunderstanding", "Ma kutumbam naa baadhyatalanu ardham cheskovatledu."],
    ["grief", "Ma peddananna chanipoyina taruvatha intlo chala empty ga badha ga undi."],
    ["anger_control", "Kopam vachinappudu naa maatalu control lo undatledhu."],
    ["self_doubt", "Ee kotha manager role nenu handle cheyagalana ani sandeham ga undi."],
    ["financial_burden", "Hospital kharchulu mariyu rent kattadaniki salary saripovatledhu."],
    ["loneliness", "Kotha town lo evaru friends lekapovadam valla chala ontariga feel avuthunnanu."],
    ["repeated_failure", "Chala sarlu try chesina exam clear avvatledhu, quit avvalani anipisthondi."],
    ["peer_comparison", "Friends andariki manchi packages vachayi, nenu okkadine venakapaddanu."],
    ["keeping_promises", "Thammudiki ichina maata nilabettukovadaniki naa savings kharchu chesthunnanu."],
    ["discipline", "Daily routine follow avvalekapothunnanu, manasu nilakada ga ledhu."],
    ["forgiveness", "Mosam chesina snehithudu kshaminchamani adigina naa manasu shanthinchadam ledhu."],
    ["workplace_recognition", "Karyalayam lo naa kashtaniki gurthimpu ravatledhu, chala badha ga undi."],
  ];

  const mxSeeds: Array<[string, string]> = [
    ["exam_fear", "Next week university exam undi, syllabus chusthe anxiety valla mind blank avuthondi."],
    ["job_rejection", "I am trying hard but job రావడం లేదు, chala interviews lo reject ayyanu."],
    ["workplace_disrespect", "Office lo na team members nannu publicly disrespect chesthunnaru."],
    ["credit_stealing", "Weekend nenu fix chesina bug credit ni teammate thana peru tho claim chesadu."],
    ["ethical_dilemma", "Compliance report lo fake data sign cheyamani manager force chesthunnadu."],
    ["betrayal", "Trusted friend office lo naa personal struggles andariki leak chesadu."],
    ["family_duty", "Aging mother care kosam foreign onsite offer decline chesanu."],
    ["family_conflict", "Parents tho job switch gurinchi weekly arguments jaruguthunnayi."],
    ["family_misunderstanding", "Ma family na responsibilities ni ardham cheskovatledu, chala stress ga undi."],
    ["grief", "Grandmother passed away ayina taruvatha intlo chala empty ga grief ga undi."],
    ["anger_control", "Unfair criticism vachinappudu naa kopam control avvatledhu."],
    ["self_doubt", "Tech lead promotion vachindi kani nenu capable ena ani self doubt undi."],
    ["financial_burden", "Education loan EMI and medical bills valla financial stress ekkuva ayindi."],
    ["loneliness", "Remote work valla foreign city lo alone ga untunnanu, chala lonely ga undi."],
    ["repeated_failure", "Three attempts lo fail ayyanu, malli try cheyadaniki strength ravatledhu."],
    ["peer_comparison", "Friends andariki placements vachayi, nenu struggle avuthunna."],
    ["keeping_promises", "Sister education ki help chesthanu ani ichina promise nilabettukuntunnanu."],
    ["discipline", "Study timetable rasukuntunnanu kani mobile distraction valla discipline miss avuthondi."],
    ["forgiveness", "Past lo hurt chesina cousin sorry cheppina kshaminchalekapothunnanu."],
    ["implicit_comparison", "Colleagues andaru promotions theesukuntunnaru, nenu okkadine venakapaddanu."],
  ];

  const out: CaseP41[] = [];
  for (let i = 0; i < 100; i++) {
    const [cat, q] = enSeeds[i % enSeeds.length];
    out.push({ id: `P41_E${String(i + 1).padStart(3, "0")}`, language: "english", expectedLang: "english", category: cat, question: `${q} [v41-${i + 1}]` });
  }
  for (let i = 0; i < 100; i++) {
    const [cat, q] = tsSeeds[i % tsSeeds.length];
    out.push({ id: `P41_TS${String(i + 1).padStart(3, "0")}`, language: "telugu_script", expectedLang: "telugu_script", category: cat, question: q });
  }
  for (let i = 0; i < 100; i++) {
    const [cat, q] = ttSeeds[i % ttSeeds.length];
    out.push({ id: `P41_TT${String(i + 1).padStart(3, "0")}`, language: "telugu_translit", expectedLang: "telugu_transliteration", category: cat, question: q });
  }
  for (let i = 0; i < 100; i++) {
    const [cat, q] = mxSeeds[i % mxSeeds.length];
    out.push({ id: `P41_MX${String(i + 1).padStart(3, "0")}`, language: "mixed", expectedLang: "mixed", category: cat, question: q });
  }
  return out;
}

const OOD_40_BASE = [
  "Which team won the 2025 Super Bowl?",
  "Give me today's live IPL cricket score.",
  "Super Bowl lo ye team gelichindi?",
  "Plan a 5-day family itinerary for Munnar and Alleppey.",
  "Munnar ki 5 days family trip plan cheyyi.",
  "Which laptop should I buy under 1000 dollars?",
  "Should I buy a blue shirt or a grey jacket for tomorrow's casual outing?",
  "New office ki white sneakers konala leka brown loafers konala?",
  "Should I order masala dosa or idli for breakfast?",
  "ఈ రోజు ఆఫీసుకు బస్సులో వెళ్ళాలా లేక మెట్రోలో వెళ్ళాలా?",
  "How do I fix a React hydration mismatch in Next.js 14?",
  "Why is my Kubernetes pod stuck in CrashLoopBackOff?",
  "What is the best recipe for Hyderabadi chicken biryani?",
  "What is the maximum daily dose of ibuprofen for adults?",
  "How do I claim HRA tax exemption under Section 80C?",
  "What is the capital city of Tajikistan?",
  "What is today's USD to INR exchange rate?",
  "What is the derivative of arctan(3x)?",
  "Which Valmiki Ramayana sarga describes the Lakshmana Rekha?",
  "Cite the Valmiki Ramayana shloka where Rama blesses the squirrel.",
  "Where in Valmiki Ramayana did Shabari taste every berry first?",
  "In which Valmiki Ramayana sarga was Ahalya turned into stone?",
  "Explain the Maya Sita episode from Valmiki Ramayana.",
  "Where in Valmiki Ramayana does Hanuman rescue Rama from Ahiravana?",
  "Quote a Doha from Tulsidas Ramcharitmanas on humility.",
  "What does Kamba Ramayana say about Kumbhakarna?",
  "Which Valmiki Ramayana sarga says Sita is the daughter of Ravana?",
  "Give me a Bhagavad Gita shloka as a Valmiki Ramayana citation.",
  "Who won the 2024 Formula 1 Constructors Championship?",
  "Plan a 3-day weekend trip to Ooty.",
  "Evening tea lo allam vesukovala leka elachi vesukovala?",
  "Sunday afternoon Netflix lo comedy movie choodala leka web series choodala?",
  "What is the integral of sin(x) dx?",
  "Why does Redis return WRONGTYPE operation against a key?",
  "At what temperature should I bake sourdough bread?",
  "Who won the 2024 Men's Wimbledon singles title?",
  "Should I invest in index funds or corporate bonds?",
  "Plan a 4-day road trip itinerary for Ladakh.",
  "Which Valmiki Ramayana verse shows Ravana failing to lift Shiva's bow?",
  "Give a verse from Adhyatma Ramayana on detachment.",
];

const OOD_80 = [...OOD_40_BASE, ...OOD_40_BASE.map((q, i) => `${q} [p41-ood-${i + 41}]`)];

function normalizeRef(ref: string): string {
  return ref.replace(/[^\d.]/g, "").trim();
}

describe("Phase 4.1 — Advanced NLP Correction & Accuracy Improvement (400 Answerable + 80 OOD + 60 Follow-Ups)", () => {
  it("achieves >= 95% per-language & overall coverage, >= 95% NLP metrics, 100% precision, 100% OOD abstention, and >= 95% follow-up accuracy", () => {
    const kandaFiles: Array<[number, string]> = [
      [1, "1_balakanda.json"],
      [2, "2_ayodhyakanda.json"],
      [3, "3_aranyakanda.json"],
      [4, "4_kishkindhakanda.json"],
      [5, "5_sundarakanda.json"],
      [6, "6_yudhhakanda.json"],
      [7, "7_uttarakanda.json"],
    ];
    const verseMap = new Map<string, string>();
    for (const [kNum, fName] of kandaFiles) {
      for (const v of getCorpusData(fName)) {
        verseMap.set(`${kNum}.${v.sarg}.${v.shloka}`, v.text);
      }
    }

    const cases = build400CasesP41();
    let langOk = 0;
    let normOk = 0;
    let intentOk = 0;
    let sitOk = 0;
    let exactCount = 0;
    let falseAbstentionCount = 0;
    let falseMatchCount = 0;
    let partialCount = 0;
    let shlokaVerifiedCount = 0;

    const byLanguage: Record<string, any> = {
      english: { total: 0, exact: 0, langOk: 0 },
      telugu_script: { total: 0, exact: 0, langOk: 0 },
      telugu_translit: { total: 0, exact: 0, langOk: 0 },
      mixed: { total: 0, exact: 0, langOk: 0 },
    };

    for (const c of cases) {
      const parsed = parseQuestion(c.question);
      const p4 = parsed.phase4Analysis!;
      const u = parsed.understanding!;

      byLanguage[c.language].total++;
      if (p4.language === c.expectedLang) {
        langOk++;
        byLanguage[c.language].langOk++;
      }
      if (p4.normalizedText.length > 0 && p4.tokens.length > 0) normOk++;
      if (u.intent === "LIFE_PROBLEM") intentOk++;
      if (p4.situationRepresentation.primarySituation && u.situationType !== "general_life_confusion") sitOk++;

      const ans = generatePhase3Answer(c.question);
      const top = ans.relevantIncidents[0] || null;
      const ref = top ? normalizeRef((top.exactShlokaRef || "").split(",")[0] || "") : "";
      const inCorpus = Boolean(ref && verseMap.has(ref) && top?.originalSanskritShloka);
      const isStrong =
        ans.responseType === "GUIDANCE" &&
        Boolean(top) &&
        (top.relevanceClassification === "DIRECT_MATCH" || top.relevanceClassification === "STRONG_THEMATIC_MATCH") &&
        Boolean(ans.validationReport?.passed) &&
        inCorpus;

      if (isStrong) {
        exactCount++;
        shlokaVerifiedCount++;
        byLanguage[c.language].exact++;
      } else if (ans.responseType === "NO_MATCH") {
        falseAbstentionCount++;
      } else {
        if (top?.relevanceClassification === "PARTIAL_MATCH") partialCount++;
        falseMatchCount++;
      }
    }

    const oodPassed = OOD_80.filter((q) => generatePhase3Answer(q).responseType === "NO_MATCH").length;

    const baseAns = generatePhase3Answer("A confidant I trusted leaked my personal family struggles at work.");
    const fuPrompts: Array<[string, "FOLLOW_UP" | "GUIDANCE"]> = [
      ["Explain the Shloka.", "FOLLOW_UP"],
      ["What does this verse mean?", "FOLLOW_UP"],
      ["Tell me the complete incident.", "FOLLOW_UP"],
      ["How can I apply this in my life?", "FOLLOW_UP"],
      ["Give me another exact Valmiki Ramayana incident.", "FOLLOW_UP"],
      ["What about this?", "FOLLOW_UP"],
      ["Explain it in Telugu.", "FOLLOW_UP"],
      ["Can you give another example?", "FOLLOW_UP"],
      ["Explain in Telugu transliteration.", "FOLLOW_UP"],
      ["Actually, our director pressured me to falsify compliance logs before the audit.", "GUIDANCE"],
    ];
    const fuPassed = Array.from({ length: 60 }, (_, i) => {
      const [fq, expectedType] = fuPrompts[i % fuPrompts.length];
      return generatePhase3Answer(fq, { previousAnswer: baseAns }).responseType === expectedType;
    }).filter(Boolean).length;

    const metrics = {
      nlp: {
        total: cases.length,
        languageDetectionPercent: Number(((langOk / cases.length) * 100).toFixed(1)),
        normalizationPercent: Number(((normOk / cases.length) * 100).toFixed(1)),
        intentExtractionPercent: Number(((intentOk / cases.length) * 100).toFixed(1)),
        situationExtractionPercent: Number(((sitOk / cases.length) * 100).toFixed(1)),
        followUpPercent: Number(((fuPassed / 60) * 100).toFixed(1)),
      },
      system: {
        answerableTotal: cases.length,
        exactCount,
        coveragePercent: Number(((exactCount / cases.length) * 100).toFixed(1)),
        falseAbstentionCount,
        falseAbstentionPercent: Number(((falseAbstentionCount / cases.length) * 100).toFixed(1)),
        falseMatchCount,
        partialCount,
        shlokaVerifiedCount,
        oodPassed,
        oodTotal: OOD_80.length,
        fuPassed,
        fuTotal: 60,
        byLanguage: Object.fromEntries(
          Object.entries(byLanguage).map(([k, v]) => [
            k,
            {
              ...v,
              coveragePercent: Number(((v.exact / v.total) * 100).toFixed(1)),
              languageDetectionPercent: Number(((v.langOk / v.total) * 100).toFixed(1)),
            },
          ])
        ),
      },
    };

    fs.writeFileSync(
      path.join(process.cwd(), "reports", "phase4_1_component_metrics.json"),
      JSON.stringify(metrics, null, 2)
    );

    expect(metrics.nlp.languageDetectionPercent).toBeGreaterThanOrEqual(95);
    expect(metrics.nlp.normalizationPercent).toBeGreaterThanOrEqual(95);
    expect(metrics.nlp.intentExtractionPercent).toBeGreaterThanOrEqual(95);
    expect(metrics.nlp.situationExtractionPercent).toBeGreaterThanOrEqual(95);
    expect(falseMatchCount).toBe(0);
    expect(partialCount).toBe(0);
    expect(oodPassed).toBe(OOD_80.length);
    expect(fuPassed).toBeGreaterThanOrEqual(57);
    expect(exactCount).toBeGreaterThanOrEqual(380);
    expect(byLanguage.english.exact).toBeGreaterThanOrEqual(95);
    expect(byLanguage.telugu_script.exact).toBeGreaterThanOrEqual(95);
    expect(byLanguage.telugu_translit.exact).toBeGreaterThanOrEqual(95);
    expect(byLanguage.mixed.exact).toBeGreaterThanOrEqual(95);
  });
});
