/**
 * Phase 3 — Independent End-to-End Test Suite
 *
 * Covers:
 * A. 10 English Questions
 * B. 10 Telugu Transliteration Questions
 * C. Telugu Script, Mixed-Language, Typos, Short & Long Questions
 * D. 7 Hard Negative Pairs
 * E. No-Match & Clarification Handling
 * F. Source Integrity & 6-Section Answer Structure
 * G. Follow-Up Questions & API Integration
 */

import { describe, it, expect } from "vitest";
import { NextRequest } from "next/server";
import { POST } from "../app/api/ask/route";
import { generatePhase3Answer, extractIncidentTitle } from "../lib/phase3/answer-generator";
import { computeIRMetrics } from "../lib/phase3/eval-metrics";
import { verifyIncidentAgainstSource } from "../lib/phase2/source-verification";
import { runPhase2Pipeline } from "../lib/phase2/pipeline";

// ─────────────────────────────────────────────────────────────────────────────
// A. 10 English Questions
// ─────────────────────────────────────────────────────────────────────────────
describe("Phase 3A — 10 Independent English Questions", () => {
  const englishQuestions = [
    "I am afraid of failing my examinations.",
    "My friends are getting jobs, but I am still unemployed.",
    "I feel that nobody respects me.",
    "I am struggling with family responsibilities.",
    "Someone betrayed my trust.",
    "I am confused about an important life decision.",
    "I am unable to control my anger.",
    "I feel disappointed with my progress.",
    "I am afraid of losing someone close to me.",
    "I feel guilty about not fulfilling my responsibilities.",
  ];

  it("generates full 6-section source-verified answers for all 10 English questions", () => {
    let guidanceCount = 0;
    for (const q of englishQuestions) {
      const ans = generatePhase3Answer(q);
      expect(["GUIDANCE", "NO_MATCH"]).toContain(ans.responseType);
      expect(ans.yourQuestion).toBe(q);
      expect(ans.whatSystemUnderstood.mainProblem).toBeTruthy();
      if (ans.responseType === "GUIDANCE") {
        guidanceCount++;
        expect(ans.relevantIncidents.length).toBeGreaterThanOrEqual(1);
        expect(ans.relevantIncidents.length).toBeLessThanOrEqual(3);
        expect(ans.explainTheConnection.length).toBe(ans.relevantIncidents.length);
        expect(ans.bestMatch).not.toBeNull();
        expect(ans.finalGuidance).not.toBeNull();
        expect(ans.finalGuidance!.separationNotice).toContain("Valmiki Ramayana");

        for (const inc of ans.relevantIncidents) {
          expect(["DIRECT_MATCH", "STRONG_THEMATIC_MATCH"]).toContain(inc.relevanceClassification);
          expect(["Verified", "Partially Verified"]).toContain(inc.verificationStatus);
          expect(inc.originalSanskritShloka.length).toBeGreaterThan(5);
        }
      } else {
        expect(ans.relevantIncidents.length).toBe(0);
      }
    }
    expect(guidanceCount).toBeGreaterThanOrEqual(8);
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// B. 10 Telugu Transliteration Questions
// ─────────────────────────────────────────────────────────────────────────────
describe("Phase 3B — 10 Telugu Transliteration Questions", () => {
  const teluguTranslitQuestions = [
    "Naku exams fail avthanu ani bayam ga undhi.",
    "Na friends andariki jobs vachayi, naku matram ravatledhu.",
    "Nannu evaru respect cheyatledhu.",
    "Family responsibilities valla chala pressure ga undhi.",
    "Nannu namminavallu mosam chesaru.",
    "Life lo em cheyalo artham kavatledhu.",
    "Naku chala kopam vasthundhi, control chesukolekapothunna.",
    "Nenu life lo venakapadipothunnana ani anipisthundhi.",
    "Na family kosam nenu chala tension paduthunnanu.",
    "Naku future gurinchi bhayam ga undhi.",
  ];

  it("understands and answers all 10 Telugu transliteration questions with verified incidents", () => {
    let guidanceCount = 0;
    for (const q of teluguTranslitQuestions) {
      const ans = generatePhase3Answer(q);
      expect(["GUIDANCE", "CLARIFICATION", "NO_MATCH"]).toContain(ans.responseType);
      expect(["telugu_transliteration", "mixed"]).toContain(ans.detectedLanguage);
      if (ans.responseType === "GUIDANCE") {
        guidanceCount++;
        expect(ans.relevantIncidents.length).toBeGreaterThanOrEqual(1);
        for (const inc of ans.relevantIncidents) {
          expect(["DIRECT_MATCH", "STRONG_THEMATIC_MATCH"]).toContain(inc.relevanceClassification);
        }
        expect(ans.finalGuidance?.teluguSummary).toBeDefined();
      }
    }
    expect(guidanceCount).toBeGreaterThanOrEqual(7);
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// C. Telugu Script, Mixed-Language, Typos, Short & Long Questions
// ─────────────────────────────────────────────────────────────────────────────
describe("Phase 3C — Telugu Script, Mixed, Spelling Variants, Short & Long", () => {
  it("handles Telugu script input", () => {
    const ans = generatePhase3Answer("నాకు పరీక్షలంటే చాలా భయంగా ఉంది");
    expect(ans.detectedLanguage).toBe("telugu_script");
    expect(ans.responseType).toBe("GUIDANCE");
    expect(ans.relevantIncidents.length).toBeGreaterThanOrEqual(1);
  });

  it("handles Telugu-English mixed sentence", () => {
    const ans = generatePhase3Answer("My friends ki jobs vachayi but naku tension ga undhi");
    expect(ans.responseType).toBe("GUIDANCE");
    expect(ans.relevantIncidents.length).toBeGreaterThanOrEqual(1);
  });

  it("handles spelling mistakes and grammatical errors", () => {
    const ans = generatePhase3Answer("I am suffring from betrayl by my freind and feeling hurt");
    expect(ans.responseType).toBe("GUIDANCE");
    expect(ans.relevantIncidents.length).toBeGreaterThanOrEqual(1);
  });

  it("asks 1 helpful clarification for underspecified short questions", () => {
    const ans = generatePhase3Answer("I am scared.");
    // "I am scared." is brief emotional expression; either CLARIFICATION or GUIDANCE without fabricating details
    if (ans.responseType === "CLARIFICATION") {
      expect(ans.clarificationQuestion).toBeTruthy();
      expect(ans.relevantIncidents.length).toBe(0);
    }
    const briefTe = generatePhase3Answer("Naaku bhayam ga undhi");
    expect(briefTe.responseType).toBe("CLARIFICATION");
    expect(briefTe.clarificationQuestion).toContain("bhayam");
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// D. 7 Hard Negative Tests
// ─────────────────────────────────────────────────────────────────────────────
describe("Phase 3D — 7 Hard Negative Pairs", () => {
  it("1. Fear of examination vs fear of losing a family member", () => {
    const exam = generatePhase3Answer("I am afraid of failing my examinations.");
    const loss = generatePhase3Answer("I am afraid of losing someone close to me.");
    expect(exam.bestMatch?.incidentId).not.toBe(loss.bestMatch?.incidentId);
  });

  it("2. Betrayal by a friend vs disagreement with a friend", () => {
    const betrayal = generatePhase3Answer("My close friend betrayed my trust.");
    const disagree = generatePhase3Answer("I had a mild disagreement with my friend about a trip.");
    expect(betrayal.responseType).toBe("GUIDANCE");
    if (disagree.relevantIncidents.length > 0 && betrayal.bestMatch) {
      expect(disagree.relevantIncidents[0].whatActuallyHappened.toLowerCase()).not.toContain("execution");
    }
  });

  it("3. Unemployment vs dissatisfaction with an existing job", () => {
    const unemp = generatePhase3Answer("My friends are getting jobs, but I am still unemployed.");
    const jobDissat = generatePhase3Answer("My manager is not recognizing my hard work at my office.");
    expect(unemp.bestMatch?.incidentId).not.toBe(jobDissat.bestMatch?.incidentId);
  });

  it("4. Lack of respect vs fear of public speaking", () => {
    const disrespect = generatePhase3Answer("People insult me publicly and disrespect my dignity.");
    const stageFright = generatePhase3Answer("I have fear of public speaking and stage fright before presentations.");
    if (stageFright.bestMatch && disrespect.bestMatch) {
      expect(disrespect.bestMatch.incidentId).not.toBe(stageFright.bestMatch.incidentId);
    }
  });

  it("5. Failure in an examination vs failure in a relationship", () => {
    const examFail = generatePhase3Answer("I studied hard but failed my examination.");
    const relFail = generatePhase3Answer("My relationship broke down after repeated misunderstandings.");
    if (examFail.bestMatch && relFail.bestMatch) {
      expect(examFail.bestMatch.incidentId).not.toBe(relFail.bestMatch.incidentId);
    }
  });

  it("6. Anger management vs grief after losing someone", () => {
    const anger = generatePhase3Answer("People provoke and insult me, and I struggle to control my anger.");
    const grief = generatePhase3Answer("I am grieving the loss of someone dear and feel heartbroken.");
    expect(anger.bestMatch?.incidentId).not.toBe(grief.bestMatch?.incidentId);
  });

  it("7. Family responsibility vs family conflict", () => {
    const resp = generatePhase3Answer("I feel overwhelmed by the weight of my family duties and expectations.");
    const conflict = generatePhase3Answer("A bitter conflict has broken out in my household.");
    expect(resp.bestMatch?.incidentId).not.toBe(conflict.bestMatch?.incidentId);
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// E. No-Match Tests
// ─────────────────────────────────────────────────────────────────────────────
describe("Phase 3E — Honest No-Match Abstention", () => {
  it("abstains honestly for out-of-domain technical/culinary/crypto queries", () => {
    for (const q of [
      "How do I debug a null pointer exception in TypeScript?",
      "What is the best recipe for Hyderabadi biryani?",
      "Should I invest in Bitcoin or Ethereum?",
    ]) {
      const ans = generatePhase3Answer(q);
      expect(ans.responseType).toBe("NO_MATCH");
      expect(ans.relevantIncidents.length).toBe(0);
      expect(ans.bestMatch).toBeNull();
      expect(ans.noMatchMessage).toContain("Valmiki Ramayana");
    }
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// F. Source Integrity Verification
// ─────────────────────────────────────────────────────────────────────────────
describe("Phase 3F — Source Integrity Verification", () => {
  it("every returned incident passes strict Sanskrit source verification against 7 Kanda JSONs", () => {
    const p2 = runPhase2Pipeline("I am afraid of failing my examinations.");
    expect(p2.selectedIncidents.length).toBeGreaterThan(0);
    for (const sel of p2.selectedIncidents) {
      expect(sel.verificationReport.sanskritMatchedSource).toBe(true);
      expect(sel.verificationReport.kandaValid).toBe(true);
      expect(sel.verificationReport.sargaValid).toBe(true);
      expect(sel.verificationReport.shlokaValid).toBe(true);
    }
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// G. Follow-Up Questions & API Integration
// ─────────────────────────────────────────────────────────────────────────────
describe("Phase 3G — Contextual Follow-Up Questions & /api/ask Integration", () => {
  it("handles all follow-up types using previous Phase3Answer without inventing references", () => {
    const initial = generatePhase3Answer("I am afraid of failing my examinations.");
    expect(initial.responseType).toBe("GUIDANCE");

    const fTelugu = generatePhase3Answer("Can you explain this incident in Telugu?", { previousAnswer: initial });
    expect(fTelugu.responseType).toBe("FOLLOW_UP");
    expect(fTelugu.followUpAnswer?.followUpIntent).toBe("explain_in_telugu");
    expect(fTelugu.followUpAnswer?.replyText).toContain("సందర్భం");

    const fShloka = generatePhase3Answer("Show me the original Shloka.", { previousAnswer: initial });
    expect(fShloka.responseType).toBe("FOLLOW_UP");
    expect(fShloka.followUpAnswer?.referencedShlokas?.length).toBeGreaterThan(0);

    const fWhy = generatePhase3Answer("Why is this incident relevant to my problem?", { previousAnswer: initial });
    expect(fWhy.responseType).toBe("FOLLOW_UP");
    expect(fWhy.followUpAnswer?.replyText.length).toBeGreaterThan(20);

    const fNext = generatePhase3Answer("What happened after this?", { previousAnswer: initial });
    expect(fNext.responseType).toBe("FOLLOW_UP");
    expect(fNext.followUpAnswer?.followUpIntent).toBe("what_happened_next");

    const fAnother = generatePhase3Answer("Is there another relevant incident?", { previousAnswer: initial });
    expect(fAnother.responseType).toBe("FOLLOW_UP");

    const fMissing = generatePhase3Answer("Why is the translation missing?", { previousAnswer: initial });
    expect(fMissing.responseType).toBe("FOLLOW_UP");
    expect(fMissing.followUpAnswer?.replyText).toContain("Devanagari Sanskrit");
  });

  it("POST /api/ask returns phase3Answer and handles follow-up requests", async () => {
    const req1 = new NextRequest("http://localhost:3000/api/ask", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ question: "How do I resolve a painful misunderstanding with my brother?" }),
    });
    const res1 = await POST(req1);
    expect(res1.status).toBe(200);
    const json1 = await res1.json();
    expect(json1.phase3Answer).toBeDefined();
    expect(json1.phase3Answer.responseType).toBe("GUIDANCE");

    const req2 = new NextRequest("http://localhost:3000/api/ask", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        question: "Can you explain this incident in Telugu?",
        previousPhase3Answer: json1.phase3Answer,
      }),
    });
    const res2 = await POST(req2);
    expect(res2.status).toBe(200);
    const json2 = await res2.json();
    expect(json2.phase3Answer.responseType).toBe("FOLLOW_UP");
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// H. Phase 3.1 Audit Remediation Regression Tests
// ─────────────────────────────────────────────────────────────────────────────
describe("Phase 3.1 — Independent Audit Remediation Regression Tests", () => {
  it("rejects medical dosage, trivial dinner preference, and commute boredom as NO_MATCH", () => {
    for (const q of [
      "What dosage of ibuprofen should I take for a migraine?",
      "My friend prefers Italian food while I want South Indian food for dinner.",
      "I already have a stable software job, but the daily commute bores me.",
    ]) {
      const ans = generatePhase3Answer(q);
      expect(ans.responseType).toBe("NO_MATCH");
      expect(ans.relevantIncidents.length).toBe(0);
    }
  });

  it("handles Telugu script inflected queries N18 and N20", () => {
    const n18 = generatePhase3Answer("నాకు చాలా బాధగా ఉంది, జీవితంలో ఆశ కనిపించడం లేదు.");
    expect(n18.detectedLanguage).toBe("telugu_script");
    expect(n18.responseType).toBe("GUIDANCE");
    expect(n18.relevantIncidents.length).toBeGreaterThanOrEqual(1);

    const n20 = generatePhase3Answer("కుటుంబ బాధ్యతలు నాపై ఎక్కువయ్యాయి, ఒత్తిడిగా ఉంది.");
    expect(n20.detectedLanguage).toBe("telugu_script");
    expect(n20.responseType).toBe("GUIDANCE");
    expect(n20.relevantIncidents.length).toBeGreaterThanOrEqual(1);
  });

  it("handles all 4 previously failing follow-up phrasings without fresh retrieval", () => {
    const base = generatePhase3Answer("Tomorrow is my final medical board exam and my hands are shaking with fear.");
    expect(base.responseType).toBe("GUIDANCE");

    for (const [fq, expectedIntent] of [
      ["Show the original Sanskrit.", "show_original_shloka"],
      ["Explain the complete incident.", "incident_details"],
      ["Is the Telugu translation available?", "translation_availability"],
      ["Explain the practical lesson.", "practical_lesson"],
    ] as const) {
      const fu = generatePhase3Answer(fq, { previousAnswer: base });
      expect(fu.responseType).toBe("FOLLOW_UP");
      expect(fu.followUpAnswer?.followUpIntent).toBe(expectedIntent);
      expect(fu.followUpAnswer?.targetIncidentId).toBe(base.bestMatch?.incidentId);
    }
  });

  it("preserves dotted Shloka references in extractIncidentTitle without truncating", () => {
    const title = extractIncidentTitle(
      "In Yuddha Kanda, Sarga 17 (6.17.1): Vibhishana Balances Loyalty to Truth. Second sentence here.",
      "INC_067"
    );
    expect(title).toBe("In Yuddha Kanda, Sarga 17 (6.17.1): Vibhishana Balances Loyalty to Truth");
    expect(title).not.toBe("In Yuddha Kanda, Sarga 17 (6");
  });

  it("keeps legacy answer.isFallback consistent with phase3Answer on NO_MATCH via /api/ask", async () => {
    const req = new NextRequest("http://localhost:3000/api/ask", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ question: "What dosage of ibuprofen should I take for a migraine?" }),
    });
    const res = await POST(req);
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.phase3Answer.responseType).toBe("NO_MATCH");
    expect(json.answer.isFallback).toBe(true);
  });

  it("distinguishes Recall@3 from Hit Rate@3 in computeIRMetrics", () => {
    const m = computeIRMetrics([
      { returnedKeys: ["A", "X", "Y"], relevantKeys: ["A", "B", "C", "D"] },
      { returnedKeys: ["B", "C", "Z"], relevantKeys: ["B", "C"] },
    ]);
    // Query 1: 1/4 = 0.25 recall, hit=1; Query 2: 2/2 = 1.0 recall, hit=1
    expect(m.hitRateAt3).toBe(1.0);
    expect(m.recallAt3).toBeCloseTo(0.625, 4);
    expect(m.recallAt3).toBeLessThan(m.hitRateAt3);
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// I. Phase 3.2 Targeted Fix — Telugu Script & Mixed Follow-Up Regression Tests
// ─────────────────────────────────────────────────────────────────────────────
describe("Phase 3.2 — Telugu Script & Mixed Follow-Up Detection + API Consistency", () => {
  it("handles all Telugu script, transliteration, and English follow-up variations", () => {
    const base = generatePhase3Answer("Tomorrow is my final medical board exam and my hands are shaking with fear.");
    expect(base.responseType).toBe("GUIDANCE");
    const baseBestId = base.bestMatch?.incidentId;

    const cases: Array<[string, string]> = [
      ["శ్లోకం చూపించండి", "show_original_shloka"],
      ["వివరంగా చెప్పండి", "incident_details"],
      ["పూర్తి సంఘటన వివరించండి", "incident_details"],
      ["తెలుగు అర్థం చెప్పండి", "explain_in_telugu"],
      ["Original Sanskrit chupinchandi", "show_original_shloka"],
      ["Telugu lo explain cheyyi", "explain_in_telugu"],
      ["Explain the practical lesson", "practical_lesson"],
      ["Explain this in Telugu.", "explain_in_telugu"],
      ["Show the original Sanskrit.", "show_original_shloka"],
      ["Why is this incident relevant?", "why_relevant"],
      ["Explain the complete incident.", "incident_details"],
      ["Show another relevant incident.", "another_incident"],
      ["What happened after this event?", "what_happened_next"],
      ["Is the Telugu translation available?", "translation_availability"],
    ];

    for (const [fq, expectedIntent] of cases) {
      const fu = generatePhase3Answer(fq, { previousAnswer: base });
      expect(fu.responseType).toBe("FOLLOW_UP");
      expect(fu.followUpAnswer?.followUpIntent).toBe(expectedIntent);
      if (expectedIntent !== "another_incident") {
        expect(fu.followUpAnswer?.targetIncidentId).toBe(baseBestId);
      }
    }
  });

  it("keeps legacy answer.kanda consistent with phase3Answer on POST /api/ask", async () => {
    const req = new NextRequest("http://localhost:3000/api/ask", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ question: "Outbursts of sudden anger are hurting the people I love most." }),
    });
    const res = await POST(req);
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.phase3Answer.responseType).toBe("GUIDANCE");
    expect(json.answer.kanda).toBe(json.phase3Answer.relevantIncidents[0].kandaName);
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// J. Three Relevant Ramayana Stories with Practical Solutions (9 Categories)
// ─────────────────────────────────────────────────────────────────────────────
describe("Phase 3 — Three Relevant Ramayana Stories & Practical Solutions", () => {
  const categories = [
    { name: "Exam fear", q: "I am terrified of failing my final board examination next week." },
    { name: "Job rejection", q: "I faced five consecutive job rejections after interviews and feel discouraged." },
    { name: "Family responsibilities", q: "My family depends on me and I feel overwhelmed by my responsibilities." },
    { name: "Anger", q: "People provoke me at work and I struggle to control my anger." },
    { name: "Disrespect", q: "My peers publicly disrespected my dignity and mocked my efforts." },
    { name: "Friendship problems", q: "My close friend betrayed my trust when I needed support." },
    { name: "Financial difficulties", q: "I am the sole earner facing severe financial pressure for my family." },
    { name: "Mental exhaustion", q: "I am mentally exhausted after months of relentless struggle without rest." },
    { name: "Failure and disappointment", q: "I worked tirelessly for months yet faced bitter failure and disappointment." },
  ];

  it("returns 1 to 3 genuinely relevant stories with complete chronological narratives and practical solutions", () => {
    for (const tc of categories) {
      const ans = generatePhase3Answer(tc.q);
      expect(ans.responseType).toBe("GUIDANCE");
      expect(ans.relevantIncidents.length).toBeGreaterThanOrEqual(1);
      expect(ans.relevantIncidents.length).toBeLessThanOrEqual(3);

      for (const story of ans.relevantIncidents) {
        expect(story.relevanceClassification).not.toBe("UNRELATED");
        expect(["Verified", "Partially Verified"]).toContain(story.verificationStatus);
        expect(story.originalSanskritShloka.length).toBeGreaterThan(5);
        expect(story.completeRelevantStory.length).toBeGreaterThan(40);
        // Connection must be specific to the user's situation, not generic
        expect(story.connectionToUserSituation.length).toBeGreaterThan(30);
        expect(story.practicalSolutionGuidance.modernPracticalSteps.length).toBeGreaterThanOrEqual(1);
        expect(story.practicalSolutionGuidance.scripturalPrinciple.length).toBeGreaterThan(10);
      }

      // Final Combined Guidance checks
      expect(ans.finalGuidance).not.toBeNull();
      expect(ans.finalGuidance!.mostImportantLesson.length).toBeGreaterThan(15);
      expect(ans.finalGuidance!.strongestMatchAndWhy.length).toBeGreaterThan(15);
      expect(ans.finalGuidance!.combinedLimitations.length).toBeGreaterThanOrEqual(1);
      expect(ans.finalGuidance!.modernPracticalSuggestions.length).toBeGreaterThanOrEqual(1);
    }
  });

  it("never forces 3 stories when fewer qualify and rejects irrelevant queries", () => {
    const ood = generatePhase3Answer("What dosage of ibuprofen should I take for a migraine?");
    expect(ood.responseType).toBe("NO_MATCH");
    expect(ood.relevantIncidents.length).toBe(0);
    expect(ood.bestMatch).toBeNull();
  });
});
