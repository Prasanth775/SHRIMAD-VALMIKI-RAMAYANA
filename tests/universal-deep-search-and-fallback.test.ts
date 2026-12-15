import { describe, it, expect } from "vitest";
import { NextRequest } from "next/server";
import { POST as askPost } from "../app/api/ask/route";

async function ask(question: string, idx: number) {
  const req = new NextRequest("http://localhost:3000/api/ask", {
    method: "POST",
    body: JSON.stringify({
      question,
      enableDeepSearch: true,
      disableEmbeddings: true,
    }),
    headers: {
      "x-forwarded-for": `10.240.1.${idx + 1}`,
      "Content-Type": "application/json",
    },
  });
  const res = await askPost(req);
  const json = await res.json();
  return { status: res.status, json };
}

describe("Universal Deep Search & Non-Empty Response Regression Suite", () => {
  const guidedCases = [
    {
      label: "Previously failing mixed workplace deadline & teamwork",
      q: "Colleagues cooperate cheyadam ledhu, project deadline daggara paduthondi.",
      expectedTiers: ["DIRECT_MATCH", "SEMANTIC_MATCH", "THEMATIC_MATCH", "PARTIAL_MATCH"],
    },
    {
      label: "Previously failing metaphorical silent family estrangement",
      q: "We share the same roof and pass dishes without ever meeting each other's eyes.",
      expectedTiers: ["DIRECT_MATCH", "SEMANTIC_MATCH", "THEMATIC_MATCH", "PARTIAL_MATCH"],
    },
    {
      label: "Previously failing short ethical obedience question",
      q: "Obey an unfair command or stay true to dharma?",
      expectedTiers: ["DIRECT_MATCH", "SEMANTIC_MATCH", "THEMATIC_MATCH", "PARTIAL_MATCH"],
    },
    {
      label: "Previously failing sibling sacrifice & resentment",
      q: "I skip my own medical checkups to pay my sister's tuition, yet she resents my advice.",
      expectedTiers: ["DIRECT_MATCH", "SEMANTIC_MATCH", "THEMATIC_MATCH", "PARTIAL_MATCH"],
    },
    {
      label: "Previously failing humility after praise",
      q: "How do I stay humble after receiving sudden public praise and awards?",
      expectedTiers: ["DIRECT_MATCH", "SEMANTIC_MATCH", "THEMATIC_MATCH", "PARTIAL_MATCH"],
    },
    {
      label: "Leadership & self-doubt in English",
      q: "The leadership role they handed me feels too big for my nerve and I doubt myself.",
      expectedTiers: ["DIRECT_MATCH", "SEMANTIC_MATCH", "THEMATIC_MATCH"],
    },
    {
      label: "Education & exam fear in Telugu script",
      q: "పరీక్షల కోసం ఎంత చదివినా భయంతో మనసు ఖాళీ అయిపోతోంది.",
      expectedTiers: ["DIRECT_MATCH", "SEMANTIC_MATCH", "THEMATIC_MATCH"],
    },
    {
      label: "Anger & speech control in Telugu transliteration",
      q: "Kopam vachinappudu naa maatalu adupu lo undatledhu.",
      expectedTiers: ["DIRECT_MATCH", "SEMANTIC_MATCH", "THEMATIC_MATCH"],
    },
    {
      label: "Multi-problem mixed betrayal + job rejection + debt",
      q: "Trusted friend betrayal tarvata job search rejections kuda add ayyi, appulu peruguthunnayi.",
      expectedTiers: ["DIRECT_MATCH", "SEMANTIC_MATCH", "THEMATIC_MATCH"],
    },
    {
      label: "Long natural-language workplace ethics dilemma",
      q: "My manager has been pressuring me all week to sign off on a falsified safety report before the quarterly audit so the team can keep its bonus, and I am afraid of losing my job if I refuse.",
      expectedTiers: ["DIRECT_MATCH", "SEMANTIC_MATCH", "THEMATIC_MATCH"],
    },
  ];

  guidedCases.forEach((tc, i) => {
    it(`returns verified non-empty guidance for: ${tc.label}`, async () => {
      const { status, json } = await ask(tc.q, i);
      expect(status).toBe(200);
      const p3 = json.phase3Answer;
      expect(p3.responseType).toBe("GUIDANCE");
      expect(p3.relevantIncidents.length).toBeGreaterThanOrEqual(1);
      expect(tc.expectedTiers).toContain(p3.exactMatchGate?.connectionTier);

      const top = p3.relevantIncidents[0];
      expect(top.kandaName.trim().length).toBeGreaterThan(3);
      expect(top.exactShlokaRef.trim().length).toBeGreaterThan(2);
      expect(top.originalSanskritShloka.trim().length).toBeGreaterThan(5);
      expect(top.englishMeaning.trim().length).toBeGreaterThan(5);
      expect(top.teluguMeaning.trim().length).toBeGreaterThan(5);
      expect(top.completeRelevantStory.trim().length).toBeGreaterThan(30);
      expect((top.relevanceLimitations || top.limitationsOfComparison).length).toBeGreaterThanOrEqual(1);
    });
  });

  const nonRamayanaCases = [
    { label: "Technical programming OOD", q: "How do I fix a React useEffect infinite loop?" },
    { label: "Startup product strategy disagreement", q: "My startup cofounder and I disagree on quarterly product strategy." },
    { label: "Non-Valmiki Lakshmana Rekha query", q: "Where in Valmiki Ramayana does Lakshmana draw Lakshmana Rekha?" },
  ];

  nonRamayanaCases.forEach((tc, idx) => {
    it(`never returns empty response and never falsely attributes general guidance for: ${tc.label}`, async () => {
      const { status, json } = await ask(tc.q, 50 + idx);
      expect(status).toBe(200);
      const p3 = json.phase3Answer;
      expect(p3.responseType).toBe("NO_MATCH");
      expect(p3.noMatchMessage?.trim().length).toBeGreaterThan(20);
      expect(p3.generalGuidanceFallback).toBeDefined();
      expect(p3.generalGuidanceFallback?.isScripturalEvidence).toBe(false);
      expect(p3.generalGuidanceFallback?.notice).toContain("NOT from Valmiki Ramayana");
      expect(p3.generalGuidanceFallback?.steps.length).toBeGreaterThanOrEqual(1);
    });
  });
});
