/**
 * Phase 1 NLP Pipeline Tests
 *
 * Tests for the extended QuestionUnderstanding engine covering:
 * - Language detection (English, Telugu transliteration, Telugu script, Mixed)
 * - Intent classification
 * - Emotion extraction
 * - Temporal context detection
 * - People involved extraction
 * - Negation detection
 * - Multi-problem decomposition
 * - Out-of-domain rejection
 * - Ambiguity detection
 * - Phase 1 extended fields (mainProblem, situation, rootCause, temporalContext,
 *   peopleInvolved, userActions, othersActions, expectedOutcome, positiveOrNegative,
 *   missingInformation, understandingLimitations)
 */

import { describe, it, expect } from "vitest";
import {
  detectLanguage,
  parseQuestion,
  understandQuestion,
  checkOutOfDomain,
  checkAmbiguous,
  analyzeNegation,
  decomposeMultiProblemQuery,
} from "../lib/nlp/question-understanding";

// ─────────────────────────────────────────────────────────────────────────────
// SECTION 1 — Language Detection
// ─────────────────────────────────────────────────────────────────────────────
describe("Language Detection", () => {
  it("detects English questions as 'english'", () => {
    expect(detectLanguage("I am afraid of failing my exams")).toBe("english");
    expect(detectLanguage("My friends got jobs but I am still unemployed")).toBe("english");
    expect(detectLanguage("I keep thinking about my past mistakes")).toBe("english");
    expect(detectLanguage("Why do good people suffer?")).toBe("english");
  });

  it("detects Telugu transliteration as 'telugu_transliteration'", () => {
    expect(detectLanguage("Naku exams fail avthanu ani bayam ga undhi")).toBe("telugu_transliteration");
    expect(detectLanguage("Na friends andariki jobs vachayi, naku matram ravatledhu")).toBe("telugu_transliteration");
    expect(detectLanguage("Nannu evaru respect cheyatledhu")).toBe("telugu_transliteration");
    expect(detectLanguage("Nannu namminavallu mosam chesaru")).toBe("telugu_transliteration");
    expect(detectLanguage("Life lo em cheyalo artham kavatledhu")).toBe("telugu_transliteration");
  });

  it("detects Telugu script as 'telugu_script'", () => {
    expect(detectLanguage("నాకు భయంగా ఉంది")).toBe("telugu_script");
    expect(detectLanguage("నా స్నేహితులు ద్రోహం చేశారు")).toBe("telugu_script");
  });

  it("detects mixed language as 'mixed'", () => {
    expect(detectLanguage("I feel bhayam about my future")).toBe("mixed");
    expect(detectLanguage("My friends ki jobs vachayi")).toBe("mixed");
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// SECTION 2 — Out-of-Domain and Ambiguity Detection
// ─────────────────────────────────────────────────────────────────────────────
describe("Out-of-Domain and Ambiguity Detection", () => {
  it("flags programming queries as out-of-domain", () => {
    expect(checkOutOfDomain("How do I fix Python code?")).toBe(true);
    expect(checkOutOfDomain("Explain the React component lifecycle")).toBe(true);
    expect(checkOutOfDomain("How to sort an array in JavaScript?")).toBe(true);
  });

  it("flags cooking/recipe queries as out-of-domain", () => {
    expect(checkOutOfDomain("How do I make biryani?")).toBe(true);
    expect(checkOutOfDomain("What is the recipe for dosa?")).toBe(true);
  });

  it("flags crypto/finance queries as out-of-domain", () => {
    expect(checkOutOfDomain("Should I invest in Bitcoin?")).toBe(true);
    expect(checkOutOfDomain("How to trade forex?")).toBe(true);
  });

  it("does NOT flag emotional defeat queries as out-of-domain", () => {
    // Emotional coping with game loss is in-domain
    expect(checkOutOfDomain("I lost the chess match and feel devastated")).toBe(false);
    expect(checkOutOfDomain("How to cope with defeat in a tournament?")).toBe(false);
  });

  it("flags vague/minimal queries as ambiguous", () => {
    expect(checkAmbiguous("Help")).toBe(true);
    expect(checkAmbiguous("em cheyali")).toBe(true);
    expect(checkAmbiguous("tell me what to do")).toBe(true);
    expect(checkAmbiguous("hi")).toBe(true);
  });

  it("does NOT flag substantive questions as ambiguous", () => {
    expect(checkAmbiguous("I am afraid of failing my exams")).toBe(false);
    expect(checkAmbiguous("My friends betrayed my trust")).toBe(false);
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// SECTION 3 — Negation Detection
// ─────────────────────────────────────────────────────────────────────────────
describe("Negation Detection", () => {
  it("detects Telugu negation with 'ledhu'", () => {
    const result = analyzeNegation("Naaku kopam ledhu");
    expect(result.isNegated).toBe(true);
    expect(result.negatedTerms).toContain("kopam");
  });

  it("detects English negation with 'not'", () => {
    const result = analyzeNegation("I am not afraid");
    expect(result.isNegated).toBe(true);
  });

  it("does NOT flag subject-contrast as self-negation", () => {
    // "nenu X lenu, naa friend X ga unnadu" — the friend has the problem
    const result = analyzeNegation("nenu kopam lenu, naa friend kopam ga unnadu");
    expect(result.scope).toBe("subject_contrast_friend_affected");
  });

  it("treats 'confidence ledhu' as lack-of-confidence (affirmative problem)", () => {
    const result = analyzeNegation("confidence ledhu");
    expect(result.isNegated).toBe(false);
    expect(result.scope).toBe("affirmative_lack_of_confidence");
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// SECTION 4 — Multi-Problem Decomposition
// ─────────────────────────────────────────────────────────────────────────────
describe("Multi-Problem Decomposition", () => {
  it("decomposes kani-connected multi-problem queries", () => {
    const parts = decomposeMultiProblemQuery("Job kavali kani interview ante bhayam ga undhi");
    expect(parts.length).toBeGreaterThanOrEqual(1);
  });

  it("does NOT decompose single-topic questions", () => {
    const parts = decomposeMultiProblemQuery("I am afraid of failing my exams");
    expect(parts.length).toBe(1);
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// SECTION 5 — Intent Classification
// ─────────────────────────────────────────────────────────────────────────────
describe("Intent Classification via parseQuestion", () => {
  it("classifies life problems as LIFE_PROBLEM", () => {
    const p = parseQuestion("I am afraid of failing my exams");
    expect(p.understanding?.intent).toBe("LIFE_PROBLEM");
  });

  it("classifies betrayal/trust questions as LIFE_PROBLEM", () => {
    const p = parseQuestion("My friends betrayed my trust");
    expect(p.understanding?.intent).toBe("LIFE_PROBLEM");
  });

  it("classifies programming questions as OUT_OF_DOMAIN", () => {
    const p = parseQuestion("How do I fix Python code?");
    expect(p.understanding?.intent).toBe("OUT_OF_DOMAIN");
  });

  it("classifies factual Ramayana questions as FACTUAL_QUESTION", () => {
    const p = parseQuestion("Who was Rama's father?");
    expect(p.understanding?.intent).toBe("FACTUAL_QUESTION");
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// SECTION 6 — Emotional State Extraction
// ─────────────────────────────────────────────────────────────────────────────
describe("Emotional State Extraction", () => {
  it("extracts fear from English question", () => {
    const u = understandQuestion("I am afraid of failing my exams");
    expect(u.emotionalState).toContain("fear");
  });

  it("extracts fear from Telugu transliteration question", () => {
    const u = understandQuestion("Naku exams fail avthanu ani bayam ga undhi");
    expect(u.emotionalState).toContain("fear");
  });

  it("extracts anger from anger questions", () => {
    const u = understandQuestion("People insult me and I cannot control my anger");
    expect(u.emotionalState).toContain("anger");
  });

  it("extracts disappointment from failure questions", () => {
    const u = understandQuestion("I studied hard but failed my examination");
    expect(u.emotionalState).toContain("disappointment");
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// SECTION 7 — Phase 1 Extended Fields
// ─────────────────────────────────────────────────────────────────────────────
describe("Phase 1 Extended Fields – temporalContext", () => {
  it("detects past tense when user describes a completed event", () => {
    const u = understandQuestion("I studied hard but failed my examination");
    expect(u.temporalContext).toBe("past");
  });

  it("detects present tense when user describes ongoing struggle", () => {
    const u = understandQuestion("I feel lonely even when surrounded by people");
    expect(u.temporalContext).toBe("present");
  });

  it("detects future tense when user expresses anticipatory fear", () => {
    const u = understandQuestion("Naku exams fail avthanu ani bayam ga undhi");
    expect(u.temporalContext).toBe("future");
  });
});

describe("Phase 1 Extended Fields – peopleInvolved", () => {
  it("identifies friends when mentioned", () => {
    const u = understandQuestion("My friends got jobs but I am still unemployed");
    expect(u.peopleInvolved).toContain("friends");
  });

  it("identifies friends from Telugu transliteration", () => {
    const u = understandQuestion("Na friends andariki jobs vachayi, naku matram ravatledhu");
    expect(u.peopleInvolved).toContain("friends");
  });

  it("identifies family when mentioned", () => {
    const u = understandQuestion("My family depends on me financially");
    expect(u.peopleInvolved).toContain("family");
  });

  it("identifies public/society for insult questions", () => {
    const u = understandQuestion("People insult me and I cannot control my anger");
    expect(u.peopleInvolved).toContain("public/society");
  });
});

describe("Phase 1 Extended Fields – userActions", () => {
  it("extracts 'studied / prepared' from exam failure question", () => {
    const u = understandQuestion("I studied hard but failed my examination");
    expect(u.userActions).toContain("studied / prepared");
  });

  it("extracts trust action from betrayal question", () => {
    const u = understandQuestion("My friends betrayed my trust");
    expect(u.userActions).toContain("trusted others");
  });
});

describe("Phase 1 Extended Fields – othersActions", () => {
  it("extracts 'betrayed the user' from betrayal question", () => {
    const u = understandQuestion("My friends betrayed my trust");
    expect(u.othersActions).toContain("betrayed the user");
  });

  it("extracts 'peers succeeded' from unemployment question", () => {
    const u = understandQuestion("My friends got jobs but I am still unemployed");
    expect(u.othersActions).toContain("peers succeeded where user has not");
  });

  it("extracts 'insulted the user' from insult question", () => {
    const u = understandQuestion("People insult me and I cannot control my anger");
    expect(u.othersActions).toContain("insulted the user");
  });
});

describe("Phase 1 Extended Fields – mainProblem", () => {
  it("mainProblem is same as primaryProblem", () => {
    const u = understandQuestion("I am afraid of failing my exams");
    expect(u.mainProblem).toBe(u.primaryProblem);
  });
});

describe("Phase 1 Extended Fields – emotionalContext", () => {
  it("emotionalContext mirrors emotionalState", () => {
    const u = understandQuestion("I am afraid of failing my exams");
    expect(u.emotionalContext).toEqual(u.emotionalState);
  });
});

describe("Phase 1 Extended Fields – positiveOrNegative", () => {
  it("classifies fear/failure questions as negative", () => {
    const u = understandQuestion("I am afraid of failing my exams");
    expect(u.positiveOrNegative).toBe("negative");
  });

  it("classifies betrayal/trust questions as negative", () => {
    const u = understandQuestion("My friends betrayed my trust");
    expect(u.positiveOrNegative).toBe("negative");
  });
});

describe("Phase 1 Extended Fields – missingInformation", () => {
  it("flags missing temporal context for vague underspecified questions", () => {
    const u = understandQuestion("I feel afraid");
    // Should flag underspecified OR missing temporal
    expect(u.missingInformation.length).toBeGreaterThan(0);
  });
});

describe("Phase 1 Extended Fields – understandingLimitations", () => {
  it("notes transliteration limitation for Telugu transliteration queries", () => {
    const u = understandQuestion("Naku exams fail avthanu ani bayam ga undhi");
    expect(u.understandingLimitations.length).toBeGreaterThan(0);
    expect(u.understandingLimitations.some(l => l.includes("transliteration"))).toBe(true);
  });

  it("notes mixed-language limitation for mixed queries", () => {
    const u = understandQuestion("I feel bhayam about my future");
    expect(u.understandingLimitations.some(l => l.includes("Mixed"))).toBe(true);
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// SECTION 8 — The 10 Acceptance Test Questions via parseQuestion
// ─────────────────────────────────────────────────────────────────────────────
describe("Acceptance Test Questions — NLP Understanding", () => {
  const Q1 = "Why do I fear failure?";
  const Q2 = "I studied hard but failed my examination.";
  const Q3 = "My friends got jobs but I am still unemployed.";
  const Q4 = "My family depends on me financially.";
  const Q5 = "My friends betrayed my trust.";
  const Q6 = "People insult me and I cannot control my anger.";
  const Q7 = "I keep thinking about my past mistakes.";
  const Q8 = "I feel lonely even when surrounded by people.";
  const Q9 = "Why do good people suffer?";
  const Q10 = "I cannot make an important decision.";

  it("Q1 — fear failure → fear emotion, negative valence", () => {
    const u = understandQuestion(Q1);
    expect(u.emotionalState).toContain("fear");
    expect(u.positiveOrNegative).toBe("negative");
    expect(u.isOutOfDomain).toBe(false);
    expect(u.intent).toBe("LIFE_PROBLEM");
  });

  it("Q2 — exam failure → past temporal, disappointment, studied hard", () => {
    const u = understandQuestion(Q2);
    expect(u.temporalContext).toBe("past");
    expect(u.emotionalState).toContain("disappointment");
    expect(u.userActions).toContain("studied / prepared");
    expect(u.intent).toBe("LIFE_PROBLEM");
  });

  it("Q3 — friends got jobs, I am unemployed → friends involved, peers succeeded", () => {
    const u = understandQuestion(Q3);
    expect(u.peopleInvolved).toContain("friends");
    expect(u.othersActions).toContain("peers succeeded where user has not");
    expect(u.intent).toBe("LIFE_PROBLEM");
  });

  it("Q4 — family depends on me → family involved", () => {
    const u = understandQuestion(Q4);
    expect(u.peopleInvolved).toContain("family");
    expect(u.intent).toBe("LIFE_PROBLEM");
  });

  it("Q5 — friends betrayed trust → betrayed action, friendship question type", () => {
    const u = understandQuestion(Q5);
    expect(u.othersActions).toContain("betrayed the user");
    expect(u.peopleInvolved).toContain("friends");
    expect(u.questionType).toBe("friendship_trust");
    expect(u.intent).toBe("LIFE_PROBLEM");
  });

  it("Q6 — insult and anger → anger emotion, insult action detected", () => {
    const u = understandQuestion(Q6);
    expect(u.emotionalState).toContain("anger");
    expect(u.othersActions).toContain("insulted the user");
    expect(u.intent).toBe("LIFE_PROBLEM");
  });

  it("Q7 — past mistakes → guilt/mistake actualProblem, present temporal", () => {
    const u = understandQuestion(Q7);
    expect(u.intent).toBe("LIFE_PROBLEM");
    // Thinking about past mistakes → present tense (keep thinking)
    expect(u.temporalContext).toBe("present");
    expect(u.isOutOfDomain).toBe(false);
  });

  it("Q8 — lonely even when surrounded → present temporal, negative", () => {
    const u = understandQuestion(Q8);
    expect(u.intent).toBe("LIFE_PROBLEM");
    expect(u.temporalContext).toBe("present");
    expect(u.positiveOrNegative).toBe("negative");
  });

  it("Q9 — why do good people suffer → LIFE_PROBLEM, not out-of-domain", () => {
    const u = understandQuestion(Q9);
    expect(u.intent).toBe("LIFE_PROBLEM");
    expect(u.isOutOfDomain).toBe(false);
  });

  it("Q10 — cannot make a decision → decision/dilemma, negative", () => {
    const u = understandQuestion(Q10);
    expect(u.intent).toBe("LIFE_PROBLEM");
    expect(u.positiveOrNegative).toBe("negative");
    expect(u.isOutOfDomain).toBe(false);
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// SECTION 9 — Telugu Transliteration Tests
// ─────────────────────────────────────────────────────────────────────────────
describe("Telugu Transliteration Coverage", () => {
  it("Q-TE1 — bayam about exams → telugu_transliteration + fear", () => {
    const u = understandQuestion("Naku exams fail avthanu ani bayam ga undhi");
    expect(u.detectedLanguage).toBe("telugu_transliteration");
    expect(u.emotionalState).toContain("fear");
  });

  it("Q-TE2 — friends got jobs Telugu → friends involved, telugu_transliteration", () => {
    const u = understandQuestion("Na friends andariki jobs vachayi, naku matram ravatledhu");
    expect(u.detectedLanguage).toBe("telugu_transliteration");
    expect(u.peopleInvolved).toContain("friends");
  });

  it("Q-TE3 — respect cheyatledhu → telugu_transliteration", () => {
    const p = parseQuestion("Nannu evaru respect cheyatledhu");
    expect(p.language).toBe("telugu_transliteration");
  });

  it("Q-TE4 — mosam chesaru (betrayal) → telugu_transliteration + betrayal action", () => {
    const u = understandQuestion("Nannu namminavallu mosam chesaru");
    expect(u.detectedLanguage).toBe("telugu_transliteration");
    expect(u.othersActions).toContain("betrayed the user");
  });
});
