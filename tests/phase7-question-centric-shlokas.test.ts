import { describe, it, expect } from "vitest";
import { NextRequest } from "next/server";
import { POST as askPost } from "../app/api/ask/route";
import { lookupVerifiedShloka } from "../lib/grounding/shloka-verification-engine";
import { selectTopRelevantShlokasForIncident } from "../lib/phase3/relevant-shlokas";
import type { Phase2SelectedIncident } from "../lib/phase2/pipeline";
import type { Phase3UnderstoodSection } from "../lib/phase3/types";

const SIX_SCENARIOS = [
  "I am afraid whether I will get a job.",
  "I have lost confidence in myself.",
  "I am afraid of failing in my life and career.",
  "I feel betrayed by someone I trusted.",
  "There is constant conflict and misunderstanding in my family.",
  "I lack discipline and consistency in my daily work.",
];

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

describe("Phase 7 — Question-Centric Semantic Shloka Relevance", () => {
  it("ranks Top 3 Shlokas with question-centric relevance across all 6 scenarios and preserves exact corpus integrity", async () => {
    for (const q of SIX_SCENARIOS) {
      const data = await ask(q);
      expect(data.success).toBe(true);
      const card = data.phase3Answer?.relevantIncidents?.[0];
      expect(card).toBeDefined();

      const shlokas = card.mostRelevantShlokas || [];
      expect(shlokas).toHaveLength(3);

      const expectedSarga = Number(String(card.sargaNumber).split("-")[0]);
      const coords = new Set<string>();
      const sanskrits = new Set<string>();
      for (const s of shlokas) {
        expect(s.kandaName).toBe(card.kandaName);
        expect(s.sargaNumber).toBe(expectedSarga);
        expect(coords.has(s.coordinate)).toBe(false);
        coords.add(s.coordinate);

        const normSkt = s.originalSanskrit.replace(/[।॥\d\-\.\s]+/g, "").trim();
        expect(sanskrits.has(normSkt)).toBe(false);
        sanskrits.add(normSkt);

        // Exact 7-Kanda corpus match
        const verified = lookupVerifiedShloka(s.kandaNumber, s.sargaNumber, s.shlokaNumber);
        expect(verified).not.toBeNull();
        expect(s.originalSanskrit).toBe(verified!.originalSanskrit.trim());

        // Separate questionRelevance & incidentRelevance populated
        expect(typeof s.questionRelevance).toBe("number");
        expect(typeof s.incidentRelevance).toBe("number");
        expect(s.relevanceReason?.length).toBeGreaterThan(5);
      }

      console.log(
        `AFTER [${q}] =>`,
        shlokas.map(
          (s: any) =>
            `${s.coordinate} (${s.relevanceLabel} score=${s.relevanceScore} qRel=${s.questionRelevance} iRel=${s.incidentRelevance} | ${s.relevanceReason})`
        )
      );
    }
  }, 60000);

  it("restricts 'I have lost confidence in myself.' Top Shlokas strictly to the selected story's Kanda and Sarga", async () => {
    const data = await ask("I have lost confidence in myself.");
    const card = data.phase3Answer?.relevantIncidents?.[0];
    const shlokas = card?.mostRelevantShlokas || [];
    expect(shlokas.length).toBeGreaterThanOrEqual(1);
    const expectedSarga = Number(String(card.sargaNumber).split("-")[0]);
    for (const s of shlokas) {
      expect(s.kandaName).toBe(card.kandaName);
      expect(s.sargaNumber).toBe(expectedSarga);
    }
  }, 30000);

  it("excludes unrelated verses and never sacrifices strong relevance for diversity", () => {
    const mockSel = {
      rank: 1,
      incidentId: "INC_TEST_DIV",
      kanda: "Bala Kanda",
      sarga: "1",
      shlokaRefs: ["1.1.1"],
      relevanceCategory: "THEMATIC_MATCH",
      contextualScore: 0.5,
      classificationReason: "Unique niche test",
      verificationStatus: "Verified",
      explanation: {
        whatHappened: "Valmiki inquired of Narada.",
        completeStory: "Valmiki inquired of Narada.",
        whoWasInvolved: ["Valmiki", "Narada"],
        whyItOccurred: "Unknown",
        decisionsMade: [],
        actionsFollowed: [],
        consequencesOccurred: [],
        finalOutcome: "",
        practicalSteps: [],
        supportingShlokas: [
          {
            ref: "1.1.1",
            sanskrit: "",
            englishTranslation: "Valmiki inquired of Narada.",
            teluguTranslation: "",
          },
        ],
        sourceFacts: [],
        englishTranslation: "",
        teluguTranslation: "",
        limitsOfComparison: [],
        contextualInterpretation: "",
      },
    } as unknown as Phase2SelectedIncident;

    const understood = {
      mainProblem: "astronomy star catalog",
      actualSituation: "astronomy star catalog",
      rootCause: "Unknown",
      emotionalContext: [],
      peopleInvolved: [],
      userActions: [],
      expectedOutcome: "",
      guidanceSeeking: "astronomy",
      missingInformation: [],
    } as Phase3UnderstoodSection;

    const out = selectTopRelevantShlokasForIncident(
      mockSel,
      understood,
      "astronomy star catalog"
    );
    expect(out).toHaveLength(3);
    expect(out[0].coordinate).toBe("1.1.1");
    for (const s of out) {
      expect(s.kandaNumber).toBe(1);
      expect(s.sargaNumber).toBe(1);
    }
  });
});
