import { describe, it, expect } from "vitest";
import { NextRequest } from "next/server";
import { POST as askPost } from "../app/api/ask/route";
import { runSecondaryDeepFallback } from "../lib/search/secondary-deep-fallback";
import { generatePhase3Answer } from "../lib/phase3/answer-generator";

async function ask(question: string, idx: number) {
  const req = new NextRequest("http://localhost:3000/api/ask", {
    method: "POST",
    body: JSON.stringify({ question }),
    headers: {
      "x-forwarded-for": `10.258.1.${idx + 1}`,
      "Content-Type": "application/json",
    },
  });
  const res = await askPost(req);
  const json = await res.json();
  return { status: res.status, json };
}

describe("Add-Only Secondary Deep Semantic Fallback", () => {
  const fallbackCases = [
    {
      label: "Telugu translit loss of hope",
      q: "Naa life lo hope pothunnattu anipisthundhi.",
    },
    {
      label: "Short betrayal statement",
      q: "Trusted him; he sold me.",
    },
    {
      label: "Short moral/obedience dilemma",
      q: "Obey him or stay true?",
    },
    {
      label: "Telugu translit discouragement & despair",
      q: "Manasulo nammakam poyindi, annitilo ootami kanipistondi.",
    },
  ];

  fallbackCases.forEach((tc, i) => {
    it(`discovers verified Ramayana connection with honest explanation for: ${tc.label}`, async () => {
      const { status, json } = await ask(tc.q, i);
      expect(status).toBe(200);
      const p3 = json.phase3Answer;
      expect(p3.responseType).toBe("GUIDANCE");
      expect(p3.relevantIncidents.length).toBeGreaterThanOrEqual(1);
      expect(p3.exactMatchGate?.finalClassification).not.toBe("EXACT_MATCH");

      const top = p3.relevantIncidents[0];
      expect(top.kandaName.trim().length).toBeGreaterThan(3);
      expect(top.exactShlokaRef.trim().length).toBeGreaterThan(2);
      expect(top.originalSanskritShloka.trim().length).toBeGreaterThan(5);
      expect(top.englishMeaning.trim().length).toBeGreaterThan(5);
      expect(top.teluguMeaning.trim().length).toBeGreaterThan(5);
      expect(top.connectionToUserSituation.trim().length).toBeGreaterThan(20);
      if (tc.q === "Naa life lo hope pothunnattu anipisthundhi.") {
        expect(top.connectionToUserSituation).toContain("What happened:");
        expect(top.connectionToUserSituation).toContain("Character difficulty:");
        expect(top.connectionToUserSituation).toContain("Common point:");
      }
      expect(top.practicalLifeLesson.trim().length).toBeGreaterThan(10);
    });
  });

  it("preserves existing successful query outputs unchanged", async () => {
    const r1 = await ask("1. Fear and Anxiety", 20);
    expect(r1.json.phase3Answer.responseType).toBe("GUIDANCE");
    expect(r1.json.phase3Answer.relevantIncidents[0].incidentId).toBe("INC_004");
    expect(r1.json.phase3Answer.relevantIncidents[0].exactShlokaRef).toContain("5.13.58");

    const r2 = await ask("ma nanna nannu dhuram pedthunadu em cheyalli", 21);
    expect(r2.json.phase3Answer.responseType).toBe("GUIDANCE");
    expect(r2.json.phase3Answer.relevantIncidents[0].incidentId).toBe("INC_019");

    const r3 = await ask("6. Leadership and Responsibility", 22);
    expect(r3.json.phase3Answer.responseType).toBe("GUIDANCE");
    expect(r3.json.phase3Answer.relevantIncidents[0].incidentId).toBe("INC_031");
  });

  it("does not manufacture matches on OOD, non-Valmiki, or negative-control queries", async () => {
    const controls = [
      "How much salt should I add to basmati rice?",
      "How do I optimize a PostgreSQL B-tree index?",
      "Where in Valmiki Ramayana does Lakshmana draw Lakshmana Rekha?",
      "Friends are ignoring my messages and stopped inviting me out.",
      "A relative betrayed my family's confidence and spread false rumors.",
    ];
    for (let i = 0; i < controls.length; i++) {
      const { status, json } = await ask(controls[i], 40 + i);
      expect(status).toBe(200);
      expect(json.phase3Answer.responseType).toBe("NO_MATCH");

      const base = generatePhase3Answer(controls[i]);
      if (base.responseType === "NO_MATCH") {
        expect(runSecondaryDeepFallback(controls[i], base)).toBeNull();
      }
    }
  });
});
