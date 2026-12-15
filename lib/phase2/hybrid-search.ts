import { QuestionUnderstanding } from "../nlp/question-understanding";
import { VerifiedIncidentRecord } from "./incident-understanding";

export interface RankedIdScore {
  incidentId: string;
  score: number;
  rank: number;
}

/**
 * Structured metadata search over Kanda, Sarga, Shloka, Characters, Situation, Root Cause, Principles.
 * 100% local deterministic search — zero embeddings, zero external models.
 */
export function searchStructuredMetadata(
  understanding: QuestionUnderstanding,
  incidents: VerifiedIncidentRecord[],
  topK: number = 20
): RankedIdScore[] {
  const sf = understanding.semanticFrame;
  const simProblemTokens = (sf?.simultaneousProblems || []).flatMap((p) =>
    p.problemType.replace(/_/g, " ").toLowerCase().split(/\s+/)
  );
  const sfConceptTokens = (sf?.underlyingConcept?.value || []).map((t) => t.toLowerCase());
  const sfRelTokens = (sf?.relationships?.value || []).map((t) => t.toLowerCase());
  const sfRootTokens = (sf?.rootCause?.value || "").toLowerCase().split(/\s+/).filter((w) => w.length >= 4);
  const translitNorm = sf?.transliterationNormalization?.normalized || "";

  const qLower = `${understanding.originalQuestion || ""} ${translitNorm} ${understanding.actualProblem || ""}`.toLowerCase();
  const sit = (sf?.actualSituation?.value || understanding.situationType || "").toLowerCase();
  const root = (sf?.rootCause?.value || understanding.rootCause || "").toLowerCase();
  const tokens = new Set(
    [
      ...qLower.replace(/[^a-z0-9\s._]/g, " ").split(/\s+/),
      ...simProblemTokens,
      ...sfConceptTokens,
      ...sfRelTokens,
      ...sfRootTokens,
    ].filter((t) => t.length >= 3)
  );

  const scored: Array<{ incidentId: string; score: number }> = [];
  for (const inc of incidents) {
    if (inc.isGap) continue;
    let score = 0;

    // Exact Kanda / Sarga / Shloka reference match
    if (inc.exactShlokaReferences.some((r) => qLower.includes(r.toLowerCase()))) score += 1.0;
    if (qLower.includes(inc.kanda.toLowerCase())) score += 0.35;

    // Character identity match
    for (const ch of inc.charactersInvolved) {
      const chLow = ch.toLowerCase();
      if (chLow.length >= 3 && qLower.includes(chLow)) score += 0.45;
    }

    // Situation & root cause metadata overlap
    const metaText = `${inc.relevantHumanSituation} ${inc.rootCause} ${inc.valuesOrPrinciples.join(" ")}`.toLowerCase();
    for (const tok of Array.from(tokens)) {
      if (metaText.includes(tok)) score += 0.12;
    }
    if (sit !== "general_life_confusion" && metaText.includes(sit.replace(/_/g, " "))) {
      score += 0.35;
    }
    if (root && root !== "not specified in your question") {
      for (const rt of root.split(/\s+/).filter((w) => w.length >= 4)) {
        if (metaText.includes(rt)) score += 0.1;
      }
    }

    if (score > 0) {
      scored.push({ incidentId: inc.incidentId, score: Number(score.toFixed(4)) });
    }
  }

  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, topK).map((s, idx) => ({
    incidentId: s.incidentId,
    score: s.score,
    rank: idx + 1,
  }));
}

/**
 * Reciprocal Rank Fusion (RRF) combining multiple ranked retrieval lists.
 * Standard RRF: score(d) = sum_i weight_i / (k + rank_i(d))
 */
export function fuseRankingsRRF(
  lists: Array<{ name: string; weight: number; items: RankedIdScore[] }>,
  k: number = 60
): Array<{ incidentId: string; rrfScore: number; sources: Record<string, { rank: number; score: number }> }> {
  const map = new Map<
    string,
    { incidentId: string; rrfScore: number; sources: Record<string, { rank: number; score: number }> }
  >();

  for (const list of lists) {
    for (const item of list.items) {
      let entry = map.get(item.incidentId);
      if (!entry) {
        entry = { incidentId: item.incidentId, rrfScore: 0, sources: {} };
        map.set(item.incidentId, entry);
      }
      entry.rrfScore += list.weight / (k + item.rank);
      entry.sources[list.name] = { rank: item.rank, score: item.score };
    }
  }

  const out = Array.from(map.values());
  out.sort((a, b) => b.rrfScore - a.rrfScore);
  return out.map((o) => ({
    ...o,
    rrfScore: Number(o.rrfScore.toFixed(6)),
  }));
}
