import { describe, it, expect } from "vitest";
import { NextRequest } from "next/server";
import { POST as askPost } from "../app/api/ask/route";
import { runDeepSearchPipeline, getSevenKandaDeepIndex } from "../lib/search/deep-search-engine";

async function postAsk(question: string, enableDeepSearch?: boolean) {
  const req = new NextRequest("http://localhost:3000/api/ask", {
    method: "POST",
    headers: { "x-forwarded-for": "10.98.98.98", "Content-Type": "application/json" },
    body: JSON.stringify({ question, enableDeepSearch }),
  });
  const res = await askPost(req);
  return { status: res.status, json: await res.json() };
}

describe("Exhaustive Seven-Kanda Deep Search Engine (Stages A–G)", () => {
  it("indexes all 7 Kandas, 640 Sargas, and 22,834 deduplicated Shlokas (preserving 26 distinct Aranya Sarga 34 verses)", () => {
    const idx = getSevenKandaDeepIndex();
    expect(idx.incidentsByKanda.size).toBe(7);
    expect(idx.sargaDocsByKanda.size).toBe(7);
    expect(idx.totalSargas).toBe(640);
    expect(idx.totalShlokas).toBe(22834);
  });

  it("executes all 7 Kandas in parallel with multi-query expansion and provenance", async () => {
    const res = await runDeepSearchPipeline("సవతి తల్లి అసూయతో నా తండ్రి మనసును నాకు వ్యతిరేకంగా మార్చింది.");
    expect(res.diagnostics.allSevenKandasSearched).toBe(true);
    expect(res.diagnostics.kandaStats.length).toBe(7);
    expect(res.diagnostics.expandedQueries.length).toBeGreaterThanOrEqual(2);
    expect(res.diagnostics.semanticModelId).toBe("local-bm25f-metadata");
    expect(res.phase2Output.status).toBe("COMPLETED");
    expect(res.phase2Output.selectedIncidents[0].incidentId).toBe("INC_039");
  });

  it("prevents false EXACT_MATCH on FAM21, FAM38, FAM41 and prevents false guidance on FAM49 & FAM51", async () => {
    const fam21 = await postAsk("My parents do not understand my values and constantly criticize my choices.", true);
    expect(fam21.json.phase3Answer.exactMatchGate.finalClassification).not.toBe("EXACT_MATCH");

    const fam38 = await postAsk("After years of painful separation from my family, how do I rebuild trust upon reunion?", true);
    expect(fam38.json.phase3Answer.exactMatchGate.finalClassification).not.toBe("EXACT_MATCH");

    const fam41 = await postAsk("కుటుంబానికి దూరంగా ఉండటం వల్ల మనసు చాలా భారంగా ఉంది.", true);
    expect(fam41.json.phase3Answer.exactMatchGate.finalClassification).not.toBe("EXACT_MATCH");

    const fam49 = await postAsk("A relative betrayed my family's confidence and spread false rumors.", true);
    expect(fam49.json.phase3Answer.responseType).toBe("NO_MATCH");

    const fam51 = await postAsk("Friends are ignoring my messages and stopped inviting me out.", true);
    expect(fam51.json.phase3Answer.responseType).toBe("NO_MATCH");
  });

  it("supports legacy fallback when enableDeepSearch=false and no-embeddings mode when useDenseE5=false", async () => {
    const legacy = await postAsk("How do I resolve a painful misunderstanding with my brother?", false);
    expect(legacy.status).toBe(200);
    expect(legacy.json.phase3Answer.responseType).toBe("GUIDANCE");
    expect(legacy.json.phase3Answer.relevantIncidents[0].incidentId).toBe("INC_013");

    const noEmb = await runDeepSearchPipeline("My father asked me to give up my inheritance to keep his promise.", {
      useDenseE5: false,
    });
    expect(noEmb.diagnostics.semanticModelAvailable).toBe(false);
    expect(noEmb.diagnostics.allSevenKandasSearched).toBe(true);
    expect(noEmb.phase2Output.status).toBe("COMPLETED");
    expect(noEmb.phase2Output.selectedIncidents[0].incidentId).toBe("INC_019");
  });
});
