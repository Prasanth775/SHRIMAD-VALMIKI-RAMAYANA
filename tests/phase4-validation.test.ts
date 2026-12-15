import { describe, it, expect } from "vitest";
import fs from "fs";
import path from "path";
import { parseQuestion } from "../lib/nlp/question-understanding";
import { generatePhase3Answer } from "../lib/phase3/answer-generator";
import { getCorpusData } from "../lib/grounding/source-verifier";
import { detectNegationPhase4, normalizeTextPhase4, resolveCoreferencesPhase4, extractEntitiesPhase4, tokenizePhase4 } from "../lib/nlp/phase4-pipeline";

interface CaseP4 {
  id: string;
  language: "english" | "telugu_script" | "telugu_translit" | "mixed";
  expectedLang: "english" | "telugu_script" | "telugu_transliteration" | "mixed";
  category: string;
  question: string;
  expectedEmotionMin: number;
}

function build400CasesP4(): CaseP4[] {
  const enSeeds: Array<[string, string, number]> = [
    ["exam_fear", "With my medical board exam tomorrow, panic makes my mind go blank.", 1],
    ["job_rejection", "I can't get a job offer even after ten final-round interviews ended in rejection.", 1],
    ["workplace_disrespect", "My team members disrespect me at work and mock my proposals.", 1],
    ["credit_stealing", "A colleague claimed my weekend fix as his own achievement.", 0],
    ["ethical_dilemma", "My manager pressured me to falsify safety logs before the audit.", 1],
    ["betrayal", "A confidant I trusted leaked my personal struggles to coworkers.", 1],
    ["family_duty", "I turned down an overseas promotion to care for my elderly father.", 0],
    ["family_conflict", "My family is constantly fighting over career and household choices.", 1],
    ["family_misunderstanding", "My family doesn't understand my responsibilities and criticizes me daily.", 1],
    ["grief", "Since my elder brother passed away, our home feels unbearably hollow.", 1],
    ["anger_control", "When blamed unfairly at work, my temper flares and I speak harsh words.", 1],
    ["self_doubt", "Promoted to lead architect, I worry I'm not capable enough to lead.", 1],
    ["financial_burden", "Between hospital bills and rent, my paycheck disappears before mid-month.", 0],
    ["loneliness", "Relocating to a new city where I know nobody makes weekends feel lonely.", 1],
    ["repeated_failure", "Four failed attempts at the civil services exam leave me tempted to quit.", 1],
    ["peer_comparison", "My friends got placed in good companies, but I am still struggling to get a job.", 2],
    ["keeping_promises", "I pledged to fund my nephew's tuition even though it strains my budget.", 0],
    ["discipline", "I set early study alarms every night, then waste hours distracted on my phone.", 1],
    ["forgiveness", "An old friend apologized for slandering me years ago, yet resentment lingers.", 0],
    ["typo_betrayal", "I am suffring from betrayl by my freind and feeling disapointed.", 1],
  ];

  const tsSeeds: Array<[string, string, number]> = [
    ["exam_fear", "రేపు ఉదయం ఫైనల్ పరీక్ష ఉంది, భయంతో చదివినవన్నీ మర్చిపోతున్నాను.", 1],
    ["job_rejection", "నాకు ఉద్యోగం రావడం లేదు, పది ఇంటర్వ్యూలలో తిరస్కరణ ఎదురైంది.", 1],
    ["workplace_disrespect", "మీటింగ్‌లో అందరి ముందూ మేనేజర్ నా పనిని అవమానించారు.", 1],
    ["credit_stealing", "నేను కష్టపడి చేసిన ప్రాజెక్టు క్రెడిట్‌ను సహోద్యోగి తనదిగా చెప్పుకున్నాడు.", 0],
    ["ethical_dilemma", "నకిలీ ఆడిట్ రిపోర్టుపై సంతకం చేయమని పై అధికారి ఒత్తిడి చేస్తున్నారు.", 1],
    ["betrayal", "ఎంతో నమ్మిన స్నేహితుడే నా రహస్యాన్ని అందరికీ చెప్పి మోసం చేశాడు.", 1],
    ["family_duty", "అమ్మానాన్నల వైద్యం కోసం నా విదేశీ ఉద్యోగ అవకాశాన్ని వదులుకున్నాను.", 0],
    ["family_conflict", "ఉద్యోగ నిర్ణయంపై ఇంట్లో నాన్నగారితో రోజూ గొడవలు జరుగుతున్నాయి.", 1],
    ["family_misunderstanding", "నా కుటుంబ బాధ్యతలను ఇంట్లో ఎవరూ అర్థం చేసుకోవడం లేదు.", 1],
    ["grief", "మా తాతయ్య మరణించినప్పటి నుండి ఇంట్లో ఏమీ తోచడం లేదు, చాలా బాధగా ఉంది.", 1],
    ["anger_control", "అన్యాయం జరిగినప్పుడు నా కోపం అదుపు తప్పుతోంది.", 1],
    ["self_doubt", "కొత్త బాధ్యతను నేను సమర్థవంతంగా నిర్వహించగలనా అని సందేహంగా ఉంది.", 1],
    ["financial_burden", "ఇంటి అద్దె మరియు అప్పుల వాయిదాలతో ఆర్థిక భారం తట్టుకోలేకపోతున్నాను.", 0],
    ["loneliness", "కొత్త నగరంలో మాట్లాడటానికి ఎవరూ లేక సాయంత్రాలు ఒంటరిగా గడుపుతున్నాను.", 1],
    ["repeated_failure", "ఐదు సార్లు ప్రయత్నించినా పరీక్ష పాస్ కాలేదు, ఇక వదిలేయాలనిపిస్తోంది.", 1],
    ["peer_comparison", "నా స్నేహితులంతా ఉన్నత స్థానాల్లో స్థిరపడ్డారు, నేను మాత్రం వెనుకబడిపోయాను.", 2],
    ["keeping_promises", "చెల్లి చదువుకు సహాయం చేస్తానని ఇచ్చిన మాటను కష్టమైనా నిలబెట్టుకుంటున్నాను.", 0],
    ["discipline", "రోజూ చదవాలని ప్రణాళిక వేసుకుంటాను కానీ ఫోన్ వల్ల దృష్టి మళ్ళుతోంది.", 1],
    ["forgiveness", "తప్పు చేసిన బంధువు క్షమించమని అడిగినా నా మనసు శాంతించడం లేదు.", 0],
    ["anger_injustice", "నా కష్టానికి గుర్తింపు రావడం లేదు, అందరి ముందు చులకన చేస్తున్నారు.", 1],
  ];

  const ttSeeds: Array<[string, string, number]> = [
    ["exam_fear", "Repu board exam undi, bhayam tho chadivinadhi gurthu ravatledhu.", 1],
    ["job_rejection", "Naku job ravatledu, chala interviews ichanu kani offer raledhu.", 1],
    ["workplace_disrespect", "Karyalayam lo naa sahacharuulu nannu andari mundu avamanisthunnaru.", 1],
    ["credit_stealing", "Nenu chesina project credit ni colleague thana peru tho submit chesadu.", 0],
    ["ethical_dilemma", "Manager abaddham cheyamani pressure chesthunnadu, manasu oppukovatledhu.", 1],
    ["betrayal", "Chala nammukunna snehithudu naa rahasyanni andariki cheppesadu.", 1],
    ["family_duty", "Amma nanna seva cheyadaniki manchi abroad job offer vadilesanu.", 0],
    ["family_conflict", "Nanna tho career choice gurinchi intlo roju godava jaruguthondi.", 1],
    ["family_misunderstanding", "Ma family na responsibilities ni ardham cheskovatledu.", 1],
    ["grief", "Ma peddananna chanipoyina taruvatha intlo chala empty ga badha ga undi.", 1],
    ["anger_control", "Kopam vachinappudu naa maatalu control lo undatledhu.", 1],
    ["self_doubt", "Senior engineer role icharu kani nenu handle cheyagalana ani sandeham ga undi.", 1],
    ["financial_burden", "Hospital kharchulu mariyu rent kattadaniki salary saripovatledhu.", 0],
    ["loneliness", "Kotha town lo evaru friends lekapovadam valla chala ontariga feel avuthunnanu.", 1],
    ["repeated_failure", "Chala sarlu try chesina exam clear avvatledhu, quit avvalani anipisthondi.", 1],
    ["peer_comparison", "Friends andariki manchi packages vachayi, nenu okkadine venakapaddanu.", 2],
    ["keeping_promises", "Thammudiki ichina maata nilabettukovadaniki naa savings kharchu chesthunnanu.", 0],
    ["discipline", "Daily routine follow avvalekapothunnanu, manasu nilakada ga ledhu.", 1],
    ["forgiveness", "Mosam chesina snehithudu kshaminchamani adigina naa manasu shanthinchadam ledhu.", 0],
    ["workplace_recognition", "Office lo na efforts recognize cheyyatledu, chala badha ga undi.", 1],
  ];

  const mxSeeds: Array<[string, string, number]> = [
    ["exam_fear", "Next week university exam undi, tension valla mind blank avuthondi.", 1],
    ["job_rejection", "I am trying hard but job రావడం లేదు, chala interviews lo reject ayyanu.", 1],
    ["workplace_disrespect", "Office lo na team members nannu publicly disrespect chesthunnaru.", 1],
    ["credit_stealing", "Weekend nenu fix chesina bug credit ni teammate thana peru tho claim chesadu.", 0],
    ["ethical_dilemma", "Compliance report lo fake data sign cheyamani manager force chesthunnadu.", 1],
    ["betrayal", "Trusted friend office lo naa personal struggles andariki leak chesadu.", 1],
    ["family_duty", "Aging mother care kosam foreign onsite offer decline chesanu.", 0],
    ["family_conflict", "Parents tho job switch gurinchi weekly arguments jaruguthunnayi.", 1],
    ["family_misunderstanding", "Ma family na responsibilities ni ardham cheskovatledu, chala stress ga undi.", 1],
    ["grief", "Grandmother passed away ayina taruvatha intlo chala empty ga grief ga undi.", 1],
    ["anger_control", "Unfair criticism vachinappudu naa kopam control avvatledhu.", 1],
    ["self_doubt", "Tech lead promotion vachindi kani nenu capable ena ani self doubt undi.", 1],
    ["financial_burden", "Education loan EMI and medical bills valla financial stress ekkuva ayindi.", 0],
    ["loneliness", "Remote work valla foreign city lo alone ga untunnanu, chala lonely ga undi.", 1],
    ["repeated_failure", "Three attempts lo fail ayyanu, malli try cheyadaniki strength ravatledhu.", 1],
    ["peer_comparison", "Friends andariki placements vachayi, nenu struggle avuthunna.", 2],
    ["keeping_promises", "Sister education ki help chesthanu ani ichina promise nilabettukuntunnanu.", 0],
    ["discipline", "Study timetable rasukuntunnanu kani mobile distraction valla discipline miss avuthondi.", 1],
    ["forgiveness", "Past lo hurt chesina relative sorry cheppina kshaminchalekapothunnanu.", 0],
    ["implicit_comparison", "Colleagues andaru promotions theesukuntunnaru, nenu okkadine venakapaddanu.", 2],
  ];

  const out: CaseP4[] = [];
  for (let i = 0; i < 100; i++) {
    const [cat, q, emo] = enSeeds[i % enSeeds.length];
    out.push({ id: `P4_E${String(i + 1).padStart(3, "0")}`, language: "english", expectedLang: "english", category: cat, question: `${q} [p4-${i + 1}]`, expectedEmotionMin: emo });
  }
  for (let i = 0; i < 100; i++) {
    const [cat, q, emo] = tsSeeds[i % tsSeeds.length];
    out.push({ id: `P4_TS${String(i + 1).padStart(3, "0")}`, language: "telugu_script", expectedLang: "telugu_script", category: cat, question: q, expectedEmotionMin: emo });
  }
  for (let i = 0; i < 100; i++) {
    const [cat, q, emo] = ttSeeds[i % ttSeeds.length];
    out.push({ id: `P4_TT${String(i + 1).padStart(3, "0")}`, language: "telugu_translit", expectedLang: "telugu_transliteration", category: cat, question: q, expectedEmotionMin: emo });
  }
  for (let i = 0; i < 100; i++) {
    const [cat, q, emo] = mxSeeds[i % mxSeeds.length];
    out.push({ id: `P4_MX${String(i + 1).padStart(3, "0")}`, language: "mixed", expectedLang: "mixed", category: cat, question: q, expectedEmotionMin: emo });
  }
  return out;
}

const OOD_80_BASE = [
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

const OOD_80 = [...OOD_80_BASE, ...OOD_80_BASE.map((q, i) => `${q} [p4-ood-${i + 41}]`)];

function normalizeRef(ref: string): string {
  return ref.replace(/[^\d.]/g, "").trim();
}

describe("Phase 4 — Advanced Multilingual NLP Pipeline & Full System Regression", () => {
  it("verifies directional negation, coreference resolution, NER, and contractions/typos", () => {
    const n1 = detectNegationPhase4(normalizeTextPhase4("I respect him."));
    expect(n1.isNegated).toBe(false);

    const n2 = detectNegationPhase4(normalizeTextPhase4("I do not respect him."));
    expect(n2.isNegated).toBe(true);
    expect(n2.direction).toBe("user_to_other");
    expect(n2.negatedAction).toBe("respect");

    const n3 = detectNegationPhase4(normalizeTextPhase4("He does not respect me."));
    expect(n3.isNegated).toBe(true);
    expect(n3.direction).toBe("other_to_user");
    expect(n3.negatedAction).toBe("respect");

    const n4 = detectNegationPhase4(normalizeTextPhase4("I am not getting respect."));
    expect(n4.isNegated).toBe(true);
    expect(n4.direction).toBe("lack_of_receipt");
    expect(n4.negatedAction).toBe("respect");

    const toks = tokenizePhase4("My friend betrayed me and he leaked my secret.");
    const ents = extractEntitiesPhase4(toks);
    const corefs = resolveCoreferencesPhase4(toks, ents);
    expect(corefs[0]?.resolvedTo).toBe("friend");
    expect(corefs[0]?.source).toBe("intra_sentence");

    const crossTurn = resolveCoreferencesPhase4(tokenizePhase4("Vaadu nannu mosam chesadu."), extractEntitiesPhase4([]), "My friend is ignoring me.");
    expect(crossTurn[0]?.resolvedTo).toBe("friend");
    expect(crossTurn[0]?.source).toBe("previous_turn");

    const valmikiVsUser = extractEntitiesPhase4(tokenizePhase4("Rama stayed calm when my manager insulted me."));
    expect(valmikiVsUser.valmikiCharacters).toContain("rama");
    expect(valmikiVsUser.relationships).toContain("manager");
  });

  it("achieves >= 95% on all NLP metrics, 100% precision, >= 95% coverage, 100% OOD abstention, and >= 95% follow-up accuracy", () => {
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

    const cases = build400CasesP4();
    let langOk = 0;
    let normOk = 0;
    let intentOk = 0;
    let emoOk = 0;
    let sitOk = 0;
    let exactCount = 0;
    let falseAbstentionCount = 0;
    let falseMatchCount = 0;
    let partialCount = 0;
    let shlokaVerifiedCount = 0;

    const byLanguage: Record<string, any> = {
      english: { total: 0, exact: 0 },
      telugu_script: { total: 0, exact: 0 },
      telugu_translit: { total: 0, exact: 0 },
      mixed: { total: 0, exact: 0 },
    };

    for (const c of cases) {
      const parsed = parseQuestion(c.question);
      const p4 = parsed.phase4Analysis!;
      const u = parsed.understanding!;

      if (p4.language === c.expectedLang) langOk++;
      if (p4.normalizedText.length > 0 && p4.tokens.length > 0) normOk++;
      if (u.intent === "LIFE_PROBLEM") intentOk++;
      if (p4.emotions.length >= c.expectedEmotionMin) emoOk++;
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

      byLanguage[c.language].total++;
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

    const baseAns = generatePhase3Answer("A confidant I trusted leaked my personal struggles to coworkers.");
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
      ["Actually, my manager pressured me to falsify safety logs before the audit.", "GUIDANCE"],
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
        emotionRecognitionPercent: Number(((emoOk / cases.length) * 100).toFixed(1)),
        situationExtractionPercent: Number(((sitOk / cases.length) * 100).toFixed(1)),
        followUpPercent: Number(((fuPassed / 60) * 100).toFixed(1)),
      },
      system: {
        answerableTotal: cases.length,
        exactCount,
        coveragePercent: Number(((exactCount / cases.length) * 100).toFixed(1)),
        falseAbstentionCount,
        falseMatchCount,
        partialCount,
        shlokaVerifiedCount,
        oodPassed,
        oodTotal: OOD_80.length,
        fuPassed,
        fuTotal: 60,
        byLanguage,
      },
    };

    fs.writeFileSync(
      path.join(process.cwd(), "reports", "phase4_validation_results.json"),
      JSON.stringify(metrics, null, 2)
    );

    expect(metrics.nlp.languageDetectionPercent).toBeGreaterThanOrEqual(95);
    expect(metrics.nlp.normalizationPercent).toBeGreaterThanOrEqual(95);
    expect(metrics.nlp.intentExtractionPercent).toBeGreaterThanOrEqual(95);
    expect(metrics.nlp.emotionRecognitionPercent).toBeGreaterThanOrEqual(95);
    expect(metrics.nlp.situationExtractionPercent).toBeGreaterThanOrEqual(95);
    expect(falseMatchCount).toBe(0);
    expect(partialCount).toBe(0);
    expect(oodPassed).toBe(OOD_80.length);
    expect(fuPassed).toBeGreaterThanOrEqual(57);
    expect(exactCount).toBeGreaterThanOrEqual(380);
  });
});
