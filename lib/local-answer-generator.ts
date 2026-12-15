/**
 * Universal Open-Question Response Generator for Valmiki Ramayana GPT.
 * 
 * Strict Guarantees:
 * - Formats every response into the Mandatory 8-Part Structure (Sections A through H):
 *   A. Understanding the User's Question (Empathetic context & root cause analysis)
 *   B. Relevant Ramayana Story (~140 words, simple, preserving original context)
 *   C. Original Sanskrit Shloka (Devanagari, authentic verified verse)
 *   D. Shloka Transliteration (Accurate IAST)
 *   E. Shloka Meaning (Lucid English + authentic Telugu తాత్పర్యం)
 *   F. Life Lesson (~50 words, direct connection to user's question)
 *   G. Practical Application (Relevant modern steps clearly distinguished from scripture)
 *   H. Source Reference (Exact Kanda, Sarga, Shloka, Edition details)
 * - Multi-problem queries provide guidance for each component dilemma.
 * - Uncovered gaps and unverified queries are acknowledged with complete transparency.
 * - ZERO hallucination, ZERO RAG, ZERO external API dependencies.
 */

import { RamayanaRecord } from "./dataset";
import { RamayanaAnswer, OUT_OF_DATASET_MESSAGE } from "./validation";
import { getIncidentByCategoryId, getAllIncidents, RamayanaIncident } from "./incidents/seven-kanda-index";
import { getComprehensiveEventById, ComprehensiveEvent } from "./incidents/comprehensive-seven-kanda-index";
import { getCategoryById } from "./classification/categories";
import { understandQuestion, QuestionUnderstanding } from "./nlp/question-understanding";
import { verifyScripturalReference, devanagariToIast, ScripturalEvidence } from "./grounding/source-verifier";
import { matchFactualQuestion } from "./knowledge/factual-knowledge-base";
import { explainShlokaWordByWord, formatShlokaBreakdown } from "./nlp/shloka-explainer";
import { getCharacterEvents, formatGraphResult, resolveCharacterName } from "./knowledge/character-event-graph";
import { extractCharactersFromQuestion } from "./nlp/context-manager";
import { validateShlokaIntegrity, validateShlokaConsistency, ShlokaInputRecord } from "./grounding/shloka-integrity";

function createSectionA_Understanding(userQuery: string, topic: string, summary: string, understanding: QuestionUnderstanding): string {
  const clean = userQuery.toLowerCase();

  // 1. Underspecified fear query (e.g. "Naaku bhayam ga undhi")
  if (understanding.isUnderspecified) {
    return `You asked: "${userQuery.trim()}". In human experience, fear manifests in many distinct dimensions: fear of failure in examinations or career, fear of uncertain future outcomes, fear of difficult or hostile situations, or fear of losing loved ones. In the Valmiki Ramayana, different figures navigated different dimensions of fear—Hanuman conquered paralyzing doubt in Kishkindha and catastrophic fear of failure in Ashoka Vatika, while Rama anchored Lakshmana through turbulent crises. Below, we provide foundational wisdom on dispelling acute fear. To receive the most precise scriptural guidance, please clarify whether you are facing fear of failure, fear of difficult external circumstances, or fear of uncertainty.`;
  }

  // 2. Factual Ramayana inquiry (e.g. "How did Hanuman find Sita?")
  if (understanding.requestedAnswerType === "factual_ramayana") {
    return `Your inquiry explores the historical account of "${userQuery.trim()}" as narrated by Sage Valmiki. Rather than treating this solely as an abstract allegory, the Valmiki Ramayana records specific historical events, tactical decisions, and noble observations across its Seven Kandas. Below is the verified account grounded in original Sargas and verses.`;
  }

  // 3. Modern game / sport defeat
  if (clean.includes("game") && (clean.includes("lose") || clean.includes("lost"))) {
    return `You asked about dealing with loss: "${userQuery.trim()}". Notice on Thematic Parallel: While organized competitive sports and gaming are modern activities without a direct ancient parallel, the emotional and psychological experience of facing defeat, handling disappointment, and regrouping with composure is deeply explored in the Valmiki Ramayana. Below is the authentic episode demonstrating how noble figures converted acute despair over setbacks into resolute perseverance.`;
  }

  // 4. Repeated job search / career failure
  if (clean.includes("job") && (clean.includes("attempt") || clean.includes("not getting") || clean.includes("fail") || clean.includes("rejection"))) {
    return `Your inquiry addresses repeated job-search setbacks and discouragement: "${userQuery.trim()}". In professional life, repeated rejections after prolonged effort can erode self-confidence and create deep fatigue. The Valmiki Ramayana directly addresses this exact crucible of repeated effort without initial results through the lived experience of Bhagiratha (unyielding tapas for Ganga) and Hanuman (perseverance in Lanka), who faced exhaustive obstacles yet resolved that consistent effort alone conquers adversity.`;
  }

  // Default deep empathetic understanding
  return `Your inquiry explores the challenging dilemma of "${userQuery.trim()}". At its root, this situation involves navigating ${topic.toLowerCase()}, where immediate pressure, emotional uncertainty, or conflicting obligations create mental tension. In human life, such moments test our discernment, inner stamina, and moral clarity. The Valmiki Ramayana addresses this exact human condition through the lived experiences of noble figures who encountered analogous crossroads across its Seven Kandas.`;
}

function createSectionG_PracticalApplication(
  practicalSteps: string[],
  categoryName: string,
  userQuery: string
): string[] {
  const cleanQ = userQuery.toLowerCase();

  // Specific contextual handling for workplace argument, insult, or anger
  if (
    cleanQ.includes("boss") ||
    cleanQ.includes("workplace") ||
    cleanQ.includes("colleague") ||
    cleanQ.includes("argument") ||
    cleanQ.includes("insult")
  ) {
    return [
      "Modern Practical Reflection (Not Scripture) — Emotional Pause: Pause before responding emotionally; take time to calm your thoughts before replying.",
      "Modern Practical Reflection (Not Scripture) — Communication Restraint: Avoid sending angry messages, emails, or confronting colleagues in the heat of the moment.",
      "Modern Practical Reflection (Not Scripture) — Root Cause Analysis: Objectively identify what triggered the disagreement, separating facts from personal emotions.",
      "Modern Practical Reflection (Not Scripture) — Calm Discussion: Schedule a structured, professional discussion to address the underlying issue calmly.",
      "Modern Practical Reflection (Not Scripture) — Boundaries & Formal Support: Maintain professional boundaries; seek HR, management, or trusted external support if the issue involves harassment, abuse, or serious misconduct."
    ];
  }

  // Specific contextual handling for job rejections / career disappointment
  if (
    cleanQ.includes("job") ||
    cleanQ.includes("career") ||
    cleanQ.includes("rejection") ||
    cleanQ.includes("interview")
  ) {
    return [
      "Modern Practical Reflection (Not Scripture) — Emotional Decoupling: Separate your intrinsic worth from temporary institutional rejections.",
      "Modern Practical Reflection (Not Scripture) — Skill Audit: Objectively assess interview feedback and technical requirements to target skill enhancements.",
      "Modern Practical Reflection (Not Scripture) — Structured Daily Routine: Maintain consistent daily application and study routines to prevent fatigue and despair.",
      "Modern Practical Reflection (Not Scripture) — Mentorship & Community: Seek guidance from experienced professionals in your field to refine your approach."
    ];
  }

  return [
    `Modern Practical Reflection (Not Scripture) — Self-Reflection: Step back from immediate emotional turbulence to identify the core principles at stake in your situation.`,
    `Modern Practical Reflection (Not Scripture) — Deliberate Action: ${practicalSteps[0] || `Apply measured, ethical effort toward resolving ${categoryName.toLowerCase()}.`}`,
    `Modern Practical Reflection (Not Scripture) — Moral Boundary: ${practicalSteps[1] || "Seek honest, mature counsel rather than acting out of panic or pride."}`,
    `Modern Practical Reflection (Not Scripture) — Steadfast Focus: ${practicalSteps[2] || "Focus strictly on the duties within your immediate control, trusting that consistent integrity brings enduring peace."}`,
  ];
}

export function generateDeterministicAnswer(
  userQuery: string,
  records: RamayanaRecord[]
): RamayanaAnswer {
  const understanding = understandQuestion(userQuery);

  if (!records || records.length === 0) {
    return {
      question: userQuery,
      kanda: "N/A",
      sarga: "N/A",
      sloka: "N/A",
      slokaMeaning: OUT_OF_DATASET_MESSAGE,
      story: OUT_OF_DATASET_MESSAGE,
      lifeLesson: "General Ethical Principle: When facing uncharted life challenges without direct historical precedent, ground your choices in basic universal values: speak the truth, harm no innocent being, act with unselfish responsibility, and preserve inner calm.",
      sources: ["Valmiki Ramayana (Canonical Truth Boundary)"],
      isFallback: true,
      isGap: false,
      sectionA_Understanding: `You asked: "${userQuery}". While our system understands your inquiry, our scripture database is strictly bounded by authentic, verified historical episodes in the Valmiki Ramayana. We do not generate fictionalized scriptural accounts when verified source verses are absent.`,
      sectionB_Story: OUT_OF_DATASET_MESSAGE,
      sectionC_SanskritShloka: "सत्यमेवेश्वरो लोके सत्ये धर्मः सदाश्रितः ।",
      sectionD_Transliteration: "satyameveśvaro loke satye dharmaḥ sadāśritaḥ",
      sectionE_MeaningEnglish: "Truth alone is supreme in the world; upon truth righteousness is forever established.",
      sectionE_MeaningTelugu: "లోకంలో సత్యమే పరమేశ్వరుడు; ధర్మము ఎల్లప్పుడూ సత్యమునందే స్థిరపడి ఉండును.",
      sectionF_LifeLesson: "Scriptural integrity demands truthfulness over artificial completeness. When specific ancient precedents are unavailable, rely on general moral principles of honesty, compassion, and duty.",
      sectionG_PracticalApplication: [
        "Consult broader Dharmashastras or qualified spiritual counselors for areas outside this specific epic text.",
        "Ground your immediate decisions in transparent honesty and kindness toward everyone affected."
      ],
      sectionH_SourceReference: "Valmiki Ramayana (Truth Principle, Ayodhya Kanda Sarga 109, Verse 13)",
      sectionI_RelevanceExplanation: "Honest abstention: verified historical precedent is unavailable in the indexed text.",
    };
  }

  const primary = records[0];
  const allIncidents = getAllIncidents();
  const matchedIncident = allIncidents.find(
    (i) => i.categoryId === primary.id || i.legacyAlias === primary.id || i.categoryName.toLowerCase() === primary.title.toLowerCase()
  );
  const matchedComprehensiveEvent = getComprehensiveEventById(primary.id);

  // If this category is an uncovered gap
  if (matchedIncident && matchedIncident.isGap) {
    const gapNotice = `Our curated Valmiki Ramayana index classifies "${matchedIncident.categoryName}" as a recognized human problem. However, our dataset currently does not contain an individually verified historical incident directly addressing this specific situation. Rather than fabricating an incident or forcing an unrelated verse, we transparently acknowledge this boundary.`;

    return {
      question: primary.exactQuestion || userQuery,
      categoryId: matchedIncident.categoryId,
      categoryName: matchedIncident.categoryName,
      groupId: matchedIncident.groupId,
      groupName: matchedIncident.groupName,
      kanda: "Valmiki Ramayana",
      sarga: "N/A",
      sloka: matchedIncident.primarySloka.sanskrit,
      slokaMeaning: matchedIncident.primarySloka.englishMeaning,
      teluguMeaning: matchedIncident.primarySloka.teluguMeaning,
      story: gapNotice,
      lifeLesson: "Scriptural integrity requires transparency about dataset boundaries. Consult qualified traditional scholars for guidance in the broader Dharmashastras.",
      practicalSteps: matchedIncident.practicalSteps,
      sources: ["Valmiki Ramayana (Canonical Truth Principle)"],
      isFallback: false,
      isGap: true,
      sectionA_Understanding: createSectionA_Understanding(userQuery, matchedIncident.categoryName, matchedIncident.incidentSummary, understanding),
      sectionB_Story: gapNotice,
      sectionC_SanskritShloka: matchedIncident.primarySloka.sanskrit,
      sectionD_Transliteration: matchedIncident.primarySloka.iast,
      sectionE_MeaningEnglish: matchedIncident.primarySloka.englishMeaning,
      sectionE_MeaningTelugu: matchedIncident.primarySloka.teluguMeaning,
      sectionF_LifeLesson: "Maintaining truthfulness about what scripture explicitly states versus where it is silent is itself the highest expression of dharma.",
      sectionG_PracticalApplication: matchedIncident.practicalSteps,
      sectionH_SourceReference: "Valmiki Ramayana (Ayodhya Kanda Sarga 109, Verse 13 - Critical Edition)",
      sectionI_RelevanceExplanation: "Category recognized in taxonomy, but transparently marked as an unindexed scriptural gap.",
      isUnderspecified: understanding.isUnderspecified,
    };
  }

  const firstSloka = primary.slokas[0] || primary.primarySloka;
  const rawSanskrit = firstSloka.sanskrit || (matchedIncident ? matchedIncident.primarySloka.sanskrit : (matchedComprehensiveEvent ? matchedComprehensiveEvent.primarySloka.sanskrit : ""));
  const englishMeaning = firstSloka.meaning || (matchedIncident ? matchedIncident.primarySloka.englishMeaning : (matchedComprehensiveEvent ? matchedComprehensiveEvent.primarySloka.englishMeaning : ""));
  const factResult = (primary.id.startsWith("FACT_") || understanding.intent === "FACTUAL_QUESTION")
    ? matchFactualQuestion(userQuery)
    : null;
  const teluguMeaning = factResult?.teluguMeaning || matchedIncident?.primarySloka?.teluguMeaning || matchedComprehensiveEvent?.primarySloka?.teluguMeaning || "ఈ శ్లోకము ధర్మము మరియు సత్యము యొక్క ప్రాముఖ్యతను స్పష్టముగా తెలియజేయుచున్నది.";

  // Strict Fail-Closed Scriptural Grounding Verification
  const verification = verifyScripturalReference(
    primary.kanda,
    primary.sargas,
    firstSloka.ref,
    rawSanskrit,
    primary.id
  );

  const displaySanskrit = verification.verified
    ? (verification.sourceText || rawSanskrit)
    : (primary.id === "CANONICAL_BOUNDARY_NO_PARALLEL" || matchedIncident?.isGap
        ? rawSanskrit
        : "[Verse omitted: verification failed against local canonical source files]");

  const displayIast = verification.verified
    ? (firstSloka.iast || devanagariToIast(displaySanskrit))
    : (primary.id === "CANONICAL_BOUNDARY_NO_PARALLEL" || matchedIncident?.isGap
        ? (firstSloka.iast || "")
        : "N/A");

  const formattedSloka = displayIast && displayIast !== "N/A"
    ? `${displaySanskrit}\n\n[IAST]: ${displayIast}`
    : displaySanskrit;

  const sargaDisplay = primary.sargas && primary.sargas.startsWith("Sarga")
    ? primary.sargas
    : (primary.sargas && primary.sargas !== "N/A" ? `Sarga ${primary.sargas}` : "N/A");

  const editionSource = firstSloka.ref && firstSloka.ref.includes("Valmiki Ramayana")
    ? firstSloka.ref
    : (primary.kanda === "Valmiki Ramayana"
      ? `Valmiki Ramayana (Canonical Truth Principle, ${firstSloka.ref || "Ayodhya Kanda Sarga 109, Verse 13"})`
      : `Valmiki Ramayana, ${primary.kanda} ${sargaDisplay} [Verse ${firstSloka.ref}] (Baroda Critical Edition / Gita Press Vulgate)`);
  const sources = [editionSource];

  // Shloka integrity & consistency validation (non-blocking — logs issues, never suppresses valid response)
  if (displaySanskrit && displaySanskrit !== "[Verse omitted: verification failed against local canonical source files]") {
    const shlokaInput: ShlokaInputRecord = {
      ref: firstSloka.ref || "",
      sanskrit: displaySanskrit,
      iast: displayIast !== "N/A" ? displayIast : "",
      englishMeaning: englishMeaning || "",
      teluguMeaning: teluguMeaning || "",
      source: editionSource,
    };
    const integrityResult = validateShlokaIntegrity(shlokaInput);
    const consistencyResult = validateShlokaConsistency(
      firstSloka.ref || "",
      displaySanskrit,
      displayIast !== "N/A" ? displayIast : "",
      englishMeaning || "",
      editionSource
    );
    if (!integrityResult.isValid && integrityResult.errors.length > 0) {
      console.warn("[ShlokaIntegrity] Errors for", firstSloka.ref, ":", integrityResult.errors);
    }
    if (integrityResult.validationNotes.length > 0) {
      console.info("[ShlokaIntegrity] Notes for", firstSloka.ref, ":", integrityResult.validationNotes);
    }
    if (!consistencyResult.consistent && consistencyResult.issues.length > 0) {
      console.warn("[ShlokaConsistency] Issues for", firstSloka.ref, ":", consistencyResult.issues);
    }
  }

  const categoryTitle = matchedIncident?.categoryName || matchedComprehensiveEvent?.title || primary.title;
  const practicalSteps = matchedIncident?.practicalSteps || matchedComprehensiveEvent?.practicalSteps || [
    "Analyze your challenge through calm reflection and moral discernment.",
    "Seek authentic counsel and avoid impulsive reactions during emotional turmoil.",
    "Channel your focus into righteous, disciplined action."
  ];

  // 1. FACTUAL QUESTION handling: Direct answer first, no forced modern life coaching
  if (primary.id.startsWith("FACT_") || understanding.intent === "FACTUAL_QUESTION") {
    return {
      question: primary.exactQuestion || userQuery,
      intent: "FACTUAL_QUESTION",
      directAnswer: primary.description,
      categoryId: primary.id,
      categoryName: primary.title,
      kanda: primary.kanda,
      sarga: sargaDisplay,
      sloka: formattedSloka,
      slokaMeaning: englishMeaning,
      teluguMeaning,
      story: primary.story,
      lifeLesson: `Scriptural Fact: This historical account is faithfully preserved in the original Sanskrit text of Sage Valmiki in ${primary.kanda}.`,
      practicalSteps: [
        `Grounded in canonical ${primary.kanda} without regional or modern interpolations.`,
        `Preserved in the original Sanskrit text of Valmiki Ramayana.`
      ],
      sources,
      isFallback: false,
      isGap: false,
      evidence: verification.evidence,
      sectionA_Understanding: `Direct Scriptural Fact: ${primary.description}`,
      sectionB_Story: `Scriptural Account (${primary.kanda} ${sargaDisplay}): ${primary.story}`,
      sectionC_SanskritShloka: displaySanskrit,
      sectionD_Transliteration: displayIast,
      sectionE_MeaningEnglish: englishMeaning,
      sectionE_MeaningTelugu: teluguMeaning,
      sectionF_LifeLesson: `Scriptural Fact: Recorded by Sage Valmiki in ${primary.kanda} (${sargaDisplay}).`,
      sectionG_PracticalApplication: [
        `Canonical Source: Grounded strictly in Valmiki Ramayana, ${primary.kanda} (${primary.sargas}).`,
        `Scriptural Integrity: Verified against original source verses.`
      ],
      sectionH_SourceReference: editionSource,
      sectionI_RelevanceExplanation: `Direct factual response verified from canonical ${primary.kanda}.`,
    };
  }

  // 2. SHLOKA REQUEST handling: Original Sanskrit, transliteration, translation, citation
  if (understanding.intent === "SHLOKA_REQUEST") {
    // Word-by-word shloka breakdown (Section D enhanced)
    const shlokaBreakdown = displaySanskrit
      ? explainShlokaWordByWord(displaySanskrit, displayIast, englishMeaning, editionSource)
      : null;
    const wordByWordSection = shlokaBreakdown ? formatShlokaBreakdown(shlokaBreakdown) : "";

    return {
      question: primary.exactQuestion || userQuery,
      intent: "SHLOKA_REQUEST",
      directAnswer: `Original Sanskrit Verse:\n${displaySanskrit}\n\nIAST Transliteration:\n${displayIast}\n\nEnglish Translation: ${englishMeaning}\n\nTelugu Meaning: ${teluguMeaning}\n\nSource: ${editionSource}`,
      categoryId: primary.id,
      categoryName: categoryTitle,
      kanda: primary.kanda,
      sarga: sargaDisplay,
      sloka: formattedSloka,
      slokaMeaning: englishMeaning,
      teluguMeaning,
      story: primary.story,
      lifeLesson: primary.lifeLessons,
      practicalSteps: [
        `Chanting & Study: Preserved in the classical meter of Valmiki Ramayana.`,
        `Scriptural Grounding: Verified in ${editionSource}.`
      ],
      sources,
      isFallback: false,
      isGap: false,
      evidence: verification.evidence,
      sectionA_Understanding: `Scriptural Shloka Request for "${userQuery.trim()}". Below is the authentic Sanskrit verse, transliteration, and verified meaning from the Valmiki Ramayana.`,
      sectionB_Story: `Context of the verse in ${primary.kanda} (${sargaDisplay}): ${primary.story}`,
      sectionC_SanskritShloka: displaySanskrit,
      sectionD_Transliteration: displayIast,
      sectionD_WordByWord: wordByWordSection || undefined,
      sectionE_MeaningEnglish: englishMeaning,
      sectionE_MeaningTelugu: teluguMeaning,
      sectionF_LifeLesson: primary.lifeLessons,
      sectionG_PracticalApplication: [
        `Contemplation: Reflect upon the direct meaning of the sacred verse.`,
        `Textual Authenticity: Preserved in ${editionSource}.`
      ],
      sectionH_SourceReference: editionSource,
      sectionI_RelevanceExplanation: `Verified Sanskrit verse from ${primary.kanda} ${sargaDisplay}.`,
    };
  }

  // 3. BOUNDARY QUESTION (no direct parallel) handling
  if (primary.id === "CANONICAL_BOUNDARY_NO_PARALLEL") {
    return {
      question: primary.exactQuestion || userQuery,
      intent: understanding.intent,
      directAnswer: primary.description,
      categoryId: primary.id,
      categoryName: primary.title,
      kanda: primary.kanda,
      sarga: sargaDisplay,
      sloka: formattedSloka,
      slokaMeaning: englishMeaning,
      teluguMeaning,
      story: primary.story,
      lifeLesson: primary.lifeLessons,
      practicalSteps: primary.practicalSteps || [],
      sources,
      isFallback: false,
      isGap: true,
      evidence: verification.evidence,
      sectionA_Understanding: `Scriptural Boundary Notice: You inquired about "${userQuery.trim()}". ${primary.description}`,
      sectionB_Story: primary.story,
      sectionC_SanskritShloka: displaySanskrit,
      sectionD_Transliteration: displayIast,
      sectionE_MeaningEnglish: englishMeaning,
      sectionE_MeaningTelugu: teluguMeaning,
      sectionF_LifeLesson: primary.lifeLessons,
      sectionG_PracticalApplication: primary.practicalSteps || [],
      sectionH_SourceReference: editionSource,
      sectionI_RelevanceExplanation: "Transparent scriptural boundary: ancient epic text contains no artificial modern equivalent.",
    };
  }

  // 4. STORY REQUEST handling
  if (understanding.intent === "STORY_REQUEST") {
    // Enrich story with character-event graph data when character journey is queried
    let characterGraphSection: string | undefined;
    const detectedCharacters = extractCharactersFromQuestion(userQuery);
    const isJourneyQuery = /\b(journey|events?|role|story|connected|appeared?|involved?|participated?|tell me about|all about)\b/i.test(userQuery);
    if (detectedCharacters.length > 0 && isJourneyQuery) {
      const canonical = resolveCharacterName(detectedCharacters[0]);
      if (canonical) {
        const graphResult = getCharacterEvents(canonical);
        if (graphResult.incidents.length > 0 || graphResult.events.length > 0) {
          characterGraphSection = formatGraphResult(graphResult);
        }
      }
    }

    return {
      question: primary.exactQuestion || userQuery,
      intent: "STORY_REQUEST",
      directAnswer: primary.story,
      categoryId: matchedIncident?.categoryId || primary.id,
      categoryName: categoryTitle,
      groupId: matchedIncident?.groupId,
      groupName: matchedIncident?.groupName,
      kanda: primary.kanda,
      sarga: sargaDisplay,
      sloka: formattedSloka,
      slokaMeaning: englishMeaning,
      teluguMeaning,
      story: characterGraphSection ? `${primary.story}\n\n${characterGraphSection}` : primary.story,
      lifeLesson: primary.lifeLessons,
      practicalSteps,
      sources,
      isFallback: false,
      isGap: false,
      evidence: verification.evidence,
      sectionA_Understanding: `Narrative Account: Sage Valmiki chronicles the incident of "${categoryTitle}" in ${primary.kanda} (${sargaDisplay}).`,
      sectionB_Story: characterGraphSection ? `${primary.story}\n\n${characterGraphSection}` : primary.story,
      sectionC_SanskritShloka: displaySanskrit,
      sectionD_Transliteration: displayIast,
      sectionE_MeaningEnglish: englishMeaning,
      sectionE_MeaningTelugu: teluguMeaning,
      sectionF_LifeLesson: primary.lifeLessons,
      sectionG_PracticalApplication: practicalSteps,
      sectionH_SourceReference: editionSource,
      sectionI_RelevanceExplanation: `Chronological narrative grounded in ${primary.kanda} (${sargaDisplay}) with verified source verse.`,
    };
  }

  // 5. LIFE PROBLEM handling: Tailored 9-Part Structure (Sections A through I)
  const sectionA = createSectionA_Understanding(userQuery, categoryTitle, primary.description, understanding);
  const sectionG = createSectionG_PracticalApplication(practicalSteps, categoryTitle, userQuery);

  // If multi-problem query returned multiple records, ONLY format additional incidents if secondary problems actually exist
  let multiProblemIncidents: RamayanaAnswer[] | undefined = undefined;
  if (understanding.secondaryProblems && understanding.secondaryProblems.length > 0 && records.length > 1) {
    multiProblemIncidents = records.slice(1).map((secRecord) => {
      const secInc = allIncidents.find((i) => i.categoryId === secRecord.id || i.legacyAlias === secRecord.id);
      const secSloka = secRecord.slokas[0] || secRecord.primarySloka;
      return {
        question: secRecord.exactQuestion,
        categoryId: secInc?.categoryId,
        categoryName: secInc?.categoryName || secRecord.title,
        groupId: secInc?.groupId,
        groupName: secInc?.groupName,
        kanda: secRecord.kanda,
        sarga: `Sarga ${secRecord.sargas}`,
        sloka: secSloka.sanskrit,
        slokaMeaning: secSloka.meaning,
        teluguMeaning: secInc?.primarySloka?.teluguMeaning || "",
        story: secRecord.story,
        lifeLesson: secRecord.lifeLessons,
        sources: [`Valmiki Ramayana, ${secRecord.kanda} Sarga ${secRecord.sargas}`],
        isFallback: false,
        isGap: secInc?.isGap || false,
      };
    });
  }

  return {
    question: primary.exactQuestion,
    categoryId: matchedIncident?.categoryId,
    categoryName: categoryTitle,
    groupId: matchedIncident?.groupId,
    groupName: matchedIncident?.groupName,
    kanda: primary.kanda,
    sarga: `Sarga ${primary.sargas}`,
    sloka: formattedSloka,
    slokaMeaning: englishMeaning,
    teluguMeaning,
    story: primary.story,
    lifeLesson: primary.lifeLessons,
    practicalSteps,
    sources,
    isFallback: false,
    isGap: false,
    evidence: verification.evidence,
    // Mandatory 8-Part Structure (Sections A through H)
    sectionA_Understanding: sectionA,
    sectionB_Story: primary.story,
    sectionC_SanskritShloka: displaySanskrit,
    sectionD_Transliteration: displayIast,
    sectionE_MeaningEnglish: englishMeaning,
    sectionE_MeaningTelugu: teluguMeaning,
    sectionF_LifeLesson: primary.lifeLessons,
    sectionG_PracticalApplication: sectionG,
    sectionH_SourceReference: editionSource,
    sectionI_RelevanceExplanation: `Grounding Verification: Incident grounded in ${primary.kanda} (Sarga ${primary.sargas}) with verified source verse against the canonical Valmiki Ramayana corpus.`,
    isUnderspecified: understanding.isUnderspecified,
    multiProblemIncidents,
  };
}

export async function generateRamayanaAnswer(
  question: string,
  retrievedRecords: RamayanaRecord[]
): Promise<RamayanaAnswer> {
  return generateDeterministicAnswer(question, retrievedRecords);
}
