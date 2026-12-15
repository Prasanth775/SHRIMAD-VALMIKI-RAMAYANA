import { describe, it, expect } from "vitest";
import fs from "fs";
import path from "path";
import { NextRequest } from "next/server";
import { POST as askPost } from "../app/api/ask/route";

async function askDefault(question: string, idx: number) {
  const req = new NextRequest("http://localhost:3000/api/ask", {
    method: "POST",
    body: JSON.stringify({ question }),
    headers: {
      "x-forwarded-for": `10.255.1.${idx + 1}`,
      "Content-Type": "application/json",
    },
  });
  const res = await askPost(req);
  const json = await res.json();
  return { status: res.status, json };
}

describe("Universal Human-Life Coverage & Protected Regression Suite (Default /api/ask)", () => {
  const guidedCases = [
    // Protected 3 queries
    { label: "Protected #1: ma nanna nannu dhuram pedthunadu em cheyalli", q: "ma nanna nannu dhuram pedthunadu em cheyalli", forbidExact: false },
    { label: "Protected #2: 6. Leadership and Responsibility", q: "6. Leadership and Responsibility", forbidExact: false },
    { label: "Protected #3: 8. Moral Confusion and Difficult Decisions", q: "8. Moral Confusion and Difficult Decisions", forbidExact: false },
    // College, professor, management, salary, workplace politics
    { label: "College management delaying professor salaries", q: "My college management is delaying professor salaries for months and ignoring faculty requests.", forbidExact: true },
    { label: "Principal & college admin unfair promotion", q: "Our principal and college administration are treating senior professors unfairly during promotions.", forbidExact: true },
    { label: "Workplace politics & flatterers", q: "Workplace politics in my office is ruining honest work and my manager favors flatterers.", forbidExact: true },
    { label: "Teacher with disrespectful students & management", q: "I am a teacher dealing with disrespectful students and unsupportive management.", forbidExact: true },
    { label: "Telugu translit salary delay", q: "naa salary 3 months nundi ravatledhu intlo chala ibbandi ga undi", forbidExact: true },
    { label: "Telugu translit college management unfair", q: "college lo management chala unfair ga behave chestondi em cheyali", forbidExact: true },
    { label: "Telugu script salary & office politics", q: "ఉద్యోగంలో జీతం సరిపోవడం లేదు, పైగా ఆఫీసులో రాజకీయాలు ఎక్కువయ్యాయి", forbidExact: true },
    // Broad topics
    { label: "Broad topic: 7. Handling Unfair Treatment and Injustice", q: "7. Handling Unfair Treatment and Injustice", forbidExact: false },
    { label: "Broad topic: 9. Patience During Prolonged Hardship", q: "9. Patience During Prolonged Hardship", forbidExact: false },
    // Idiomatic & mixed layoff/betrayal/exam
    { label: "Short betrayal: Trusted friend sold me out", q: "My trusted friend sold me out.", forbidExact: false },
    { label: "Mixed layoff + home loan", q: "Home loan teesukunnaka last week company layoff lo naa job poyindi.", forbidExact: true },
    { label: "Mixed perfectionism task paralysis", q: "Perfectionism valla oka chinna task kuda finish cheyalekapothunnanu.", forbidExact: true },
    { label: "Telugu translit restless mind & focus", q: "Manasu chala chanchalam ga undi, focus nilabettukovadam ela?", forbidExact: true },
    { label: "Short concept: Fear of failure", q: "Fear of failure", forbidExact: false },
    { label: "One-word concept: Leadership", q: "Leadership", forbidExact: false },
  ];

  guidedCases.forEach((tc, idx) => {
    it(`retrieves verified non-empty guidance for: ${tc.label}`, async () => {
      const { status, json } = await askDefault(tc.q, idx);
      expect(status).toBe(200);
      const p3 = json.phase3Answer;
      expect(p3.responseType).toBe("GUIDANCE");
      expect(p3.relevantIncidents.length).toBeGreaterThanOrEqual(1);
      if (tc.forbidExact) {
        expect(p3.exactMatchGate?.finalClassification).not.toBe("EXACT_MATCH");
      }
      const top = p3.relevantIncidents[0];
      expect(top.kandaName.trim().length).toBeGreaterThan(3);
      expect(top.exactShlokaRef.trim().length).toBeGreaterThan(2);
      expect(top.originalSanskritShloka.trim().length).toBeGreaterThan(5);
      expect(top.englishMeaning.trim().length).toBeGreaterThan(5);
      expect(top.teluguMeaning.trim().length).toBeGreaterThan(5);
      expect(top.completeRelevantStory.trim().length).toBeGreaterThan(30);
    });
  });

  it("provides clearly labelled non-Ramayana general guidance for OOD query", async () => {
    const { status, json } = await askDefault("What is the recommended tire pressure in PSI for a sedan?", 98);
    expect(status).toBe(200);
    const p3 = json.phase3Answer;
    expect(p3.responseType).toBe("NO_MATCH");
    expect(p3.generalGuidanceFallback?.isScripturalEvidence).toBe(false);
    expect(p3.generalGuidanceFallback?.notice).toContain("NOT from Valmiki Ramayana");
  });

  it("never renders literal 'No Verified Ramayana Incident Matched' in Phase3AnswerView", () => {
    const viewSrc = fs.readFileSync(path.join(process.cwd(), "components", "Phase3AnswerView.tsx"), "utf-8");
    expect(viewSrc).not.toContain("No Verified Ramayana Incident Matched");
    expect(viewSrc).toContain("General Practical Guidance — NOT from Valmiki Ramayana");
  });
});
