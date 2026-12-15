import { describe, it, expect } from "vitest";
import { NextRequest } from "next/server";
import { POST as askPost } from "../app/api/ask/route";
import {
  buildBoundedCompleteRelevantStory,
  countStoryWords,
} from "../lib/phase3/answer-generator";
import type { Phase2SelectedIncident } from "../lib/phase2/pipeline";

async function ask(question: string) {
  const req = new NextRequest("http://localhost:3000/api/ask", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ question }),
  });
  const res = await askPost(req);
  expect(res.status).toBe(200);
  return res.json();
}

describe("Complete Relevant Story Word Limit (180–220 words target ~200)", () => {
  it("shapes curated incident stories into 180–220 words across diverse /api/ask queries without modifying other sections", async () => {
    const queries = [
      "I have fear on exams. What can I do?",
      "What is the importance of Dharma?",
      "My colleague is taking credit for my work.",
      "I feel betrayed by someone I trusted.",
    ];

    let inTargetRangeCount = 0;
    for (const q of queries) {
      const data = await ask(q);
      expect(data.success).toBe(true);
      const cards = data.phase3Answer?.relevantIncidents || [];
      expect(cards.length).toBeGreaterThan(0);

      for (const card of cards) {
        const wc = countStoryWords(card.completeRelevantStory);
        expect(wc).toBeLessThanOrEqual(220);
        expect(wc).toBeGreaterThanOrEqual(20);
        if (wc >= 180 && wc <= 220) {
          inTargetRangeCount++;
        }
        // Kanda / Sarga / Shloka references preserved
        expect(card.kandaName.length).toBeGreaterThan(0);
        expect(card.exactShlokaRef.length).toBeGreaterThan(0);
      }
    }
    expect(inTargetRangeCount).toBeGreaterThan(0);
  }, 60000);

  it("never invents content for Partially Verified Sanskrit-only records and trims stories > 220 words cleanly", () => {
    const partialSel = {
      rank: 1,
      incidentId: "CORPUS_TEST",
      kanda: "Bala Kanda",
      sarga: "1",
      shlokaRefs: ["1.1.1"],
      relevanceCategory: "THEMATIC_MATCH",
      contextualScore: 0.7,
      classificationReason: "Test",
      verificationStatus: "Partially Verified",
      explanation: {
        whatHappened: "Direct Sanskrit source verses from Bala Kanda, Sarga 1.",
        completeStory: "Direct Sanskrit source verses from Bala Kanda, Sarga 1.",
        whoWasInvolved: ["Valmiki", "Narada"],
        whyItOccurred: "Unknown",
        decisionsMade: [],
        actionsFollowed: [],
        consequencesOccurred: [],
        finalOutcome: "",
        practicalSteps: [],
        supportingShlokas: [],
        sourceFacts: [],
        englishTranslation: "Unavailable in local source",
        teluguTranslation: "Unavailable in local source",
        limitsOfComparison: [],
        contextualInterpretation: "",
      },
    } as unknown as Phase2SelectedIncident;

    const partialOut = buildBoundedCompleteRelevantStory(partialSel, false, "");
    expect(countStoryWords(partialOut)).toBeLessThanOrEqual(20);
    expect(partialOut).toBe("Direct Sanskrit source verses from Bala Kanda, Sarga 1.");

    const longSentence = "Sri Rama upheld dharma with calm steadiness in Ayodhya before departing to the forest with Sita and Lakshmana.";
    const longStory = Array.from({ length: 15 }, () => longSentence).join(" ");
    const longSel = {
      ...partialSel,
      verificationStatus: "Verified",
      explanation: {
        ...partialSel.explanation,
        completeStory: longStory,
      },
    } as unknown as Phase2SelectedIncident;

    const trimmedOut = buildBoundedCompleteRelevantStory(longSel, false, "");
    const trimmedWords = countStoryWords(trimmedOut);
    expect(trimmedWords).toBeLessThanOrEqual(220);
    expect(trimmedWords).toBeGreaterThanOrEqual(180);
    expect(trimmedOut.endsWith(".")).toBe(true);
  });
});
