import { describe, it, expect } from "vitest";
import { NextRequest } from "next/server";
import { POST as askPost } from "../app/api/ask/route";

async function askDefaultApi(question: string, idx: number) {
  const req = new NextRequest("http://localhost:3000/api/ask", {
    method: "POST",
    body: JSON.stringify({ question }),
    headers: {
      "x-forwarded-for": `10.252.1.${idx + 1}`,
      "Content-Type": "application/json",
    },
  });
  const res = await askPost(req);
  const json = await res.json();
  return { status: res.status, json };
}

describe("Regression Suite — 3 Reported NO_MATCH Queries & Unseen Variations (Default /api/ask)", () => {
  const reportedAndVariations = [
    {
      label: "Reported #1: ma nanna nannu dhuram pedthunadu em cheyalli",
      q: "ma nanna nannu dhuram pedthunadu em cheyalli",
    },
    {
      label: "Reported #2: 6. Leadership and Responsibility",
      q: "6. Leadership and Responsibility",
    },
    {
      label: "Reported #3: 8. Moral Confusion and Difficult Decisions",
      q: "8. Moral Confusion and Difficult Decisions",
    },
    {
      label: "Variation: na father natho matladatledu",
      q: "na father natho matladatledu",
    },
    {
      label: "Variation: na amma nannu artham chesukovatledu",
      q: "na amma nannu artham chesukovatledu",
    },
    {
      label: "Variation: na brother nannu ignore chesthunnadu",
      q: "na brother nannu ignore chesthunnadu",
    },
    {
      label: "Variation: intlo nannu evaru pattinchukovatledu",
      q: "intlo nannu evaru pattinchukovatledu",
    },
    {
      label: "Variation: nanna tho ela matladali",
      q: "nanna tho ela matladali",
    },
    {
      label: "Variation: family lo problems unnayi",
      q: "family lo problems unnayi",
    },
    {
      label: "Variation (Telugu script): నాన్న నాతో మాట్లాడటం లేదు, కుటుంబంలో దూరం పెరిగింది",
      q: "నాన్న నాతో మాట్లాడటం లేదు, కుటుంబంలో దూరం పెరిగింది",
    },
    {
      label: "Variation (English): How should a leader handle responsibility and listen to counsel?",
      q: "How should a leader handle responsibility and listen to counsel?",
    },
    {
      label: "Variation (English): I face conflicting duties and moral confusion over a difficult decision.",
      q: "I face conflicting duties and moral confusion over a difficult decision.",
    },
  ];

  reportedAndVariations.forEach((tc, i) => {
    it(`returns verified GUIDANCE with source & shloka for: ${tc.label}`, async () => {
      const { status, json } = await askDefaultApi(tc.q, i);
      expect(status).toBe(200);
      const p3 = json.phase3Answer;
      expect(p3.responseType).toBe("GUIDANCE");
      expect(p3.relevantIncidents.length).toBeGreaterThanOrEqual(1);
      expect(["EXACT_MATCH", "SEMANTIC_MATCH", "THEMATIC_MATCH", "PARTIAL_MATCH"]).toContain(
        p3.exactMatchGate?.finalClassification
      );

      const top = p3.relevantIncidents[0];
      expect(top.kandaName.trim().length).toBeGreaterThan(3);
      expect(top.exactShlokaRef.trim().length).toBeGreaterThan(2);
      expect(top.originalSanskritShloka.trim().length).toBeGreaterThan(5);
      expect(top.englishMeaning.trim().length).toBeGreaterThan(5);
      expect(top.teluguMeaning.trim().length).toBeGreaterThan(5);
      expect(top.completeRelevantStory.trim().length).toBeGreaterThan(30);
    });
  });

  it("still abstains cleanly on OOD control via default /api/ask with non-empty general fallback", async () => {
    const { status, json } = await askDefaultApi("How do I optimize a PostgreSQL B-tree index?", 99);
    expect(status).toBe(200);
    const p3 = json.phase3Answer;
    expect(p3.responseType).toBe("NO_MATCH");
    expect(p3.generalGuidanceFallback?.isScripturalEvidence).toBe(false);
    expect(p3.generalGuidanceFallback?.notice).toContain("NOT from Valmiki Ramayana");
  });
});
