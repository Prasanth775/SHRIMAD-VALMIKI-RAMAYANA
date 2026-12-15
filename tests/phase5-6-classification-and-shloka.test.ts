import { describe, it, expect } from "vitest";
import { generatePhase3Answer } from "../lib/phase3/answer-generator";
import { evaluateExactMatchGate } from "../lib/phase3/exact-match-gate";
import { runDeepSearchPipeline } from "../lib/search/deep-search-engine";

const GAP_IDS = new Set(["INC_017", "INC_064", "INC_071", "INC_073", "INC_074"]);

describe("Phase 5 & Phase 6 — Classification, Abstention, Shloka Verification & Answer Quality", () => {
  it("provides non-empty clearly separated generalGuidanceFallback for OOD questions", () => {
    const ans = generatePhase3Answer("How do I optimize a PostgreSQL B-tree index in production?");
    expect(ans.responseType).toBe("NO_MATCH");
    expect(ans.abstentionCategory).toBe("OUT_OF_DOMAIN");
    expect(ans.noMatchMessage?.trim().length).toBeGreaterThan(20);
    expect(ans.generalGuidanceFallback).toBeDefined();
    expect(ans.generalGuidanceFallback?.isScripturalEvidence).toBe(false);
    expect(ans.generalGuidanceFallback?.notice).toContain("NOT from Valmiki Ramayana");
    expect(ans.generalGuidanceFallback?.steps.length).toBeGreaterThanOrEqual(1);

    const gate = evaluateExactMatchGate(ans);
    expect(gate.finalClassification).toBe("OUT_OF_DOMAIN");
    expect(gate.connectionTier).toBe("NO_VERIFIED_CONNECTION");
    expect(gate.shouldReturnGuidance).toBe(false);
  });

  it("abstains honestly with non-empty fallback for non-Valmiki events", () => {
    const ans = generatePhase3Answer("Tell me about Lakshmana Rekha in Valmiki Ramayana");
    expect(ans.responseType).toBe("NO_MATCH");
    expect(ans.abstentionCategory).toBe("NOT_FOUND_IN_VALMIKI_SOURCE");
    expect(ans.noMatchMessage?.trim().length).toBeGreaterThan(20);
    expect(ans.generalGuidanceFallback?.isScripturalEvidence).toBe(false);
  });

  it("prevents partial or thematic candidates from being promoted to EXACT_MATCH", () => {
    const ans = generatePhase3Answer(
      "I broke a promise made in haste to a family member and now face a painful moral dilemma."
    );
    expect(ans.responseType).toBe("GUIDANCE");
    expect(ans.relevantIncidents.length).toBeGreaterThanOrEqual(1);
    const card = ans.relevantIncidents[0];
    // Simulate a partial/lower-score card to verify gate never promotes it to EXACT_MATCH
    const syntheticPartial = {
      ...ans,
      relevantIncidents: [
        {
          ...card,
          relevanceClassification: "PARTIAL_MATCH" as const,
          contextualScore: 0.35,
        },
      ],
    };
    const gate = evaluateExactMatchGate(syntheticPartial);
    expect(gate.finalClassification).not.toBe("EXACT_MATCH");
    expect(gate.connectionTier).toBe("PARTIAL_MATCH");
  });

  it("rejects narrative-transition-only verses in shloka semantic verification", () => {
    const ans = generatePhase3Answer(
      "My brother and I are fighting over family property and inheritance."
    );
    expect(ans.responseType).toBe("GUIDANCE");
    const card = ans.relevantIncidents[0];
    const transitionCard = {
      ...card,
      englishMeaning: "Hearing Rama's words, Lakshmana became greatly pleased and spoke.",
    };
    const gate = evaluateExactMatchGate({
      ...ans,
      relevantIncidents: [transitionCard],
    });
    expect(gate.shlokaStatus).toBe("NO_VERIFIED_RELEVANT_SHLOKA");
    expect(gate.shlokaVerificationDetails?.isTransitionOnly).toBe(true);
    expect(gate.shlokaVerificationDetails?.limitationNote).toBeTruthy();
  });

  it("populates all 10 Phase 6 structured sections and excludes gaps & sanskrit_corpus_sarga", async () => {
    const deep = await runDeepSearchPipeline(
      "I promised someone something important but fulfilling it will hurt my loved ones. What should I do?",
      { maxResults: 3, useDenseE5: false }
    );
    for (const sel of deep.phase2Output.selectedIncidents) {
      expect(GAP_IDS.has(sel.incidentId)).toBe(false);
    }
    const ans = generatePhase3Answer(
      "I promised someone something important but fulfilling it will hurt my loved ones. What should I do?",
      { precomputedPhase2: deep.phase2Output }
    );
    expect(ans.responseType).toBe("GUIDANCE");
    expect(ans.relevantIncidents.length).toBeGreaterThanOrEqual(1);
    const card = ans.relevantIncidents[0];
    expect(["curated_verified", "comprehensive_event"]).toContain(card.evidenceClass);
    expect(card.incidentContext?.trim().length).toBeGreaterThan(10);
    expect(card.completeRelevantStory.trim().length).toBeGreaterThan(40);
    expect(card.originalSanskritShloka.trim().length).toBeGreaterThan(5);
    expect(card.englishMeaning.trim().length).toBeGreaterThan(5);
    expect(card.teluguMeaning.trim().length).toBeGreaterThan(5);
    expect(card.explanation?.trim().length).toBeGreaterThan(10);
    expect(card.interpretation?.trim().length).toBeGreaterThan(10);
    expect(card.practicalLifeLesson.trim().length).toBeGreaterThan(10);
    expect(card.connectionToUserSituation.trim().length).toBeGreaterThan(10);
    expect((card.relevanceLimitations || []).length).toBeGreaterThanOrEqual(1);
  });
});
