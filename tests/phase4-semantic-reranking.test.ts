import { describe, it, expect } from "vitest";
import { NextRequest } from "next/server";
import { POST as askPost } from "../app/api/ask/route";

async function ask(question: string, ip = "10.240.1.1") {
  const req = new NextRequest("http://localhost:3000/api/ask", {
    method: "POST",
    headers: { "x-forwarded-for": ip, "Content-Type": "application/json" },
    body: JSON.stringify({ question, enableDeepSearch: true, disableEmbeddings: true }),
  });
  const res = await askPost(req);
  return res.json();
}

describe("Phase 4 — Incident-Level Semantic Reranking & Multi-Problem Diversity", () => {
  it("never promotes sanskrit_corpus_sarga discovery into selectedIncidents and includes explainable dimension reasons", async () => {
    const data = await ask("My brother was unjustly blamed, and I want to stand loyally beside him.", "10.240.1.2");
    expect(data.phase3Answer?.responseType).toBe("GUIDANCE");
    const selected = data.phase2Analysis?.selectedIncidents || [];
    expect(selected.length).toBeGreaterThanOrEqual(1);
    for (const s of selected) {
      expect(s.incidentId).not.toMatch(/^CORPUS_/);
      expect(s.classificationReason).toContain("sit=");
      expect(s.classificationReason).toContain("rc=");
    }
  });

  it("preserves 0% false acceptance on single-clause family rumor controls while handling multi-problem queries", async () => {
    const neg = await ask("A relative betrayed my family's confidence and spread false rumors.", "10.240.1.3");
    expect(neg.phase3Answer?.responseType).toBe("NO_MATCH");

    const multi = await ask("Job loss tho paatu hospital bills and family arguments okesari vachayi, mind heavy ga undi.", "10.240.1.4");
    expect(multi.phase3Answer?.responseType).toBe("GUIDANCE");
    expect(multi.phase3Answer?.relevantIncidents?.length).toBeGreaterThanOrEqual(1);
  });
});
