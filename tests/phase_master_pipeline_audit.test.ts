import { describe, it, expect } from "vitest";
import { NextRequest } from "next/server";
import { POST as askPost } from "@/app/api/ask/route";

async function askApi(question: string) {
  const req = new NextRequest("http://localhost/api/ask", {
    method: "POST",
    headers: { "x-forwarded-for": "10.88.88.88" },
    body: JSON.stringify({ question }),
  });
  const res = await askPost(req);
  return res.json();
}

describe("Master Pipeline Semantic Audit Regression Tests (POST /api/ask)", () => {
  it("routes factual Ramayana questions to verified factual/incident sources without unrelated life-problem leaks", async () => {
    const q1 = await askApi("Who was Sita's father in Valmiki Ramayana?");
    expect(q1.phase3Answer.responseType).toBe("GUIDANCE");
    expect(q1.phase3Answer.relevantIncidents[0].exactShlokaRef).toContain("66");

    const q2 = await askApi("Who was Rama's mother in Valmiki Ramayana?");
    expect(q2.phase3Answer.responseType).toBe("GUIDANCE");
    expect(q2.phase3Answer.relevantIncidents[0].exactShlokaRef).toContain("18");

    const q3 = await askApi("Who built the oceanic bridge Setu to Lanka in Yuddha Kanda?");
    expect(q3.phase3Answer.responseType).toBe("GUIDANCE");
    expect(q3.phase3Answer.relevantIncidents[0].incidentId).toBe("INC_032");

    const q4 = await askApi("How did Jatayu try to save Sita from Ravana in Aranya Kanda?");
    expect(q4.phase3Answer.responseType).toBe("GUIDANCE");
    expect(q4.phase3Answer.relevantIncidents[0].incidentId).not.toBe("INC_052");
  });

  it("prevents leadership_conflict and friends_ignoring from leaking to unrelated incidents (INC_052, INC_008, INC_066)", async () => {
    const team = await askApi("My team members refuse to cooperate during a critical project launch.");
    expect(team.phase3Answer.relevantIncidents[0]?.incidentId).not.toBe("INC_052");

    const ignored = await askApi("Friends are ignoring my messages and stopped inviting me out.");
    expect(ignored.phase3Answer.relevantIncidents[0]?.incidentId).not.toBe("INC_008");
    expect(ignored.phase3Answer.relevantIncidents[0]?.incidentId).not.toBe("INC_066");
    expect(ignored.phase3Answer.relevantIncidents[0]?.incidentId).not.toBe("INC_069");
    expect(ignored.phase3Answer.responseType).toBe("NO_MATCH");
  });

  it("discloses modern institutional parallels as STRONG_THEMATIC_MATCH rather than DIRECT_MATCH", async () => {
    const modern = await askApi("Two business ventures failed in a row and I am tempted to give up.");
    if (modern.phase3Answer.responseType === "GUIDANCE") {
      expect(modern.phase3Answer.relevantIncidents[0].relevanceClassification).toBe("STRONG_THEMATIC_MATCH");
    }
  });
});
