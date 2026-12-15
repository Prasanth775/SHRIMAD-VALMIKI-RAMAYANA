import { describe, it, expect } from "vitest";
import { NextRequest } from "next/server";
import { POST as askPost } from "../app/api/ask/route";
import { lookupVerifiedShloka } from "../lib/grounding/shloka-verification-engine";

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

describe("Phase 9 — Semantic, Thematic & Partial Match Fallback", () => {
  it("resolves previously zero-match English & Telugu-transliterated questions with verified incidents, match labels, and Top 3 Shlokas", async () => {
    const previouslyZeroMatch = [
      "My mind panics whenever I face a big problem at work.",
      "How can I stay mentally strong when everything around me feels uncertain?",
      "I feel stuck in a toxic workplace and don't know how to handle it.",
      "How do I overcome distraction during my studies?",
      "I start new habits with excitement but quit after a week.",
      "Naa badhyatalu chala ekkuva ayyayi, ela nirvahinchali?",
      "Naku chala bhayam ga undi, dhairyam ela techukovali?",
      "Maa intlo roju godavalu jaruguthunnayi, manashanti ledu.",
      "Nenu nammukunna friend nannu mosam chesadu, ela thattukovali?",
      "Naku kopam ekkuva ga vasthondi, ela control chesukovali?",
    ];

    for (const q of previouslyZeroMatch) {
      const data = await ask(q);
      expect(data.success).toBe(true);
      const p3 = data.phase3Answer;
      expect(p3.responseType).toBe("GUIDANCE");
      expect(p3.relevantIncidents.length).toBeGreaterThanOrEqual(1);

      const topCard = p3.relevantIncidents[0];
      expect(topCard.originalSanskritShloka.length).toBeGreaterThan(5);
      if (topCard.mostRelevantShlokas) {
        expect(topCard.mostRelevantShlokas.length).toBeGreaterThanOrEqual(1);
        for (const s of topCard.mostRelevantShlokas) {
          const verified = lookupVerifiedShloka(s.kandaNumber, s.sargaNumber, s.shlokaNumber);
          expect(verified).not.toBeNull();
          expect(s.originalSanskrit).toBe(verified!.originalSanskrit.trim());
        }
      }

      // Discloses relevance reason & limitations
      expect(p3.explainTheConnection?.[0]?.whyRelevant.length).toBeGreaterThan(10);
      expect(topCard.limitationsOfComparison?.length).toBeGreaterThan(0);
    }
  }, 60000);

  it("still returns honest NO_MATCH for out-of-domain and unverified non-Ramayana queries", async () => {
    const outOfDomain = await ask("What is the current weather in Tokyo and Bitcoin price?");
    expect(outOfDomain.phase3Answer.responseType).toBe("NO_MATCH");

    const notInValmiki = await ask("Where does Lakshmana Rekha appear in Valmiki Ramayana?");
    expect(notInValmiki.phase3Answer.responseType).toBe("NO_MATCH");
  }, 30000);
});
