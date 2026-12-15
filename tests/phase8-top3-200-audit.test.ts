import { describe, it, expect } from "vitest";
import fs from "fs";
import path from "path";
import { generatePhase3Answer } from "../lib/phase3/answer-generator";
import { lookupVerifiedShloka } from "../lib/grounding/shloka-verification-engine";

interface AuditQuestion {
  id: string;
  category: string;
  question: string;
}

type QualityClass =
  | "DIRECTLY_RELEVANT"
  | "STRONGLY_RELEVANT"
  | "CONTEXTUALLY_RELEVANT"
  | "WEAKLY_RELEVANT"
  | "IRRELEVANT";

function classifyShlokaQuality(
  qItem: AuditQuestion,
  s: {
    coordinate: string;
    questionRelevance?: number;
    incidentRelevance?: number;
    relevanceScore: number;
    matchedDimensions?: string[];
    englishMeaning: string;
  }
): { quality: QualityClass; issue?: string } {
  // Known Phalashruti verse 7.111.11 ("merit of listening to one sarga") is NOT practical life-problem guidance
  if (s.coordinate === "7.111.11") {
    return {
      quality: "WEAKLY_RELEVANT",
      issue: "Phalashruti verse (7.111.11) describes merit of listening to Ramayana rather than directly addressing life problems.",
    };
  }
  const qRel = s.questionRelevance ?? 0;
  const dims = s.matchedDimensions?.length ?? 0;
  if (qRel >= 0.62 && dims >= 1) return { quality: "DIRECTLY_RELEVANT" };
  if (qRel >= 0.45 && (dims >= 1 || s.relevanceScore >= 0.55)) return { quality: "STRONGLY_RELEVANT" };
  if (qRel >= 0.28) return { quality: "CONTEXTUALLY_RELEVANT" };
  if (qRel >= 0.16) return { quality: "WEAKLY_RELEVANT", issue: `Low questionRelevance (${qRel})` };
  return { quality: "IRRELEVANT", issue: `Very low questionRelevance (${qRel})` };
}

describe("Phase 8 — Top 3 Shlokas 200-Question Quality Audit", () => {
  it("evaluates all 200 realistic human-life questions and generates quality audit report", () => {
    const questions = JSON.parse(
      fs.readFileSync(
        path.join(process.cwd(), "data", "audits", "phase8_200_questions.json"),
        "utf-8"
      )
    ) as AuditQuestion[];

    expect(questions).toHaveLength(200);

    let with3 = 0;
    let with1or2 = 0;
    let with0 = 0;
    let totalShlokas = 0;
    let corpusVerificationFailures = 0;

    const qualityCounts: Record<QualityClass, number> = {
      DIRECTLY_RELEVANT: 0,
      STRONGLY_RELEVANT: 0,
      CONTEXTUALLY_RELEVANT: 0,
      WEAKLY_RELEVANT: 0,
      IRRELEVANT: 0,
    };

    const freqMap = new Map<string, number>();
    const categoryStats: Record<string, { questions: number; shlokas: number; directOrStrong: number; weakOrIrrelevant: number }> = {};
    const issuesList: Array<{ id: string; category: string; question: string; coord: string; issue: string }> = [];
    const results: any[] = [];

    for (const item of questions) {
      if (!categoryStats[item.category]) {
        categoryStats[item.category] = { questions: 0, shlokas: 0, directOrStrong: 0, weakOrIrrelevant: 0 };
      }
      categoryStats[item.category].questions++;

      const ans = generatePhase3Answer(item.question);
      const topCard = ans.relevantIncidents?.[0];
      const shlokas = topCard?.mostRelevantShlokas || [];

      if (shlokas.length === 3) with3++;
      else if (shlokas.length >= 1) with1or2++;
      else with0++;

      const evaluatedShlokas = shlokas.map((s) => {
        totalShlokas++;
        freqMap.set(s.coordinate, (freqMap.get(s.coordinate) || 0) + 1);
        categoryStats[item.category].shlokas++;

        const verified = lookupVerifiedShloka(s.kandaNumber, s.sargaNumber, s.shlokaNumber);
        if (!verified || s.originalSanskrit !== verified.originalSanskrit.trim()) {
          corpusVerificationFailures++;
        }

        const qEval = classifyShlokaQuality(item, s);
        qualityCounts[qEval.quality]++;
        if (qEval.quality === "DIRECTLY_RELEVANT" || qEval.quality === "STRONGLY_RELEVANT") {
          categoryStats[item.category].directOrStrong++;
        }
        if (qEval.quality === "WEAKLY_RELEVANT" || qEval.quality === "IRRELEVANT") {
          categoryStats[item.category].weakOrIrrelevant++;
          issuesList.push({
            id: item.id,
            category: item.category,
            question: item.question,
            coord: s.coordinate,
            issue: qEval.issue || qEval.quality,
          });
        }

        return {
          rank: s.rank,
          coordinate: s.coordinate,
          kandaName: s.kandaName,
          sargaNumber: s.sargaNumber,
          shlokaNumber: s.shlokaNumber,
          questionRelevance: s.questionRelevance,
          incidentRelevance: s.incidentRelevance,
          relevanceScore: s.relevanceScore,
          relevanceLabel: s.relevanceLabel,
          relevanceReason: s.relevanceReason,
          quality: qEval.quality,
          issue: qEval.issue || null,
        };
      });

      results.push({
        id: item.id,
        category: item.category,
        question: item.question,
        responseType: ans.responseType,
        understoodMainProblem: ans.whatSystemUnderstood?.mainProblem,
        primaryIncident: topCard?.incidentId || null,
        shlokaCount: shlokas.length,
        shlokas: evaluatedShlokas,
      });
    }

    const topRepeated = Array.from(freqMap.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 15)
      .map(([coordinate, count]) => ({ coordinate, count }));

    const report = {
      generatedAt: new Date().toISOString(),
      totalQuestionsEvaluated: questions.length,
      questionsWith3Shlokas: with3,
      questionsWith1Or2Shlokas: with1or2,
      questionsWith0Shlokas: with0,
      totalShlokasEvaluated: totalShlokas,
      corpusVerificationFailures,
      qualityCounts,
      qualityPercentagesOfEvaluatedShlokas: Object.fromEntries(
        Object.entries(qualityCounts).map(([k, v]) => [
          k,
          totalShlokas > 0 ? Number(((v / totalShlokas) * 100).toFixed(2)) : 0,
        ])
      ),
      topRepeatedShlokas: topRepeated,
      categoryStats,
      issuesSample: issuesList.slice(0, 40),
      totalIssuesFound: issuesList.length,
      results,
    };

    fs.writeFileSync(
      path.join(process.cwd(), "reports", "phase8_top3_200_audit_report.json"),
      JSON.stringify(report, null, 2),
      "utf-8"
    );

    console.log("PHASE 8 AUDIT SUMMARY:", {
      totalQuestions: questions.length,
      with3,
      with1or2,
      with0,
      totalShlokas,
      corpusVerificationFailures,
      qualityCounts,
      topRepeated: topRepeated.slice(0, 8),
      totalIssuesFound: issuesList.length,
    });

    expect(corpusVerificationFailures).toBe(0);
    // Phalashruti verse 7.111.11 must not flood general life-problem Top-3 results (at most if upstream selected EVT_UTTARA_111)
    expect(freqMap.get("7.111.11") || 0).toBeLessThanOrEqual(2);
    // Under strict same-Kanda, same-Sarga Top-3 selection (including partial fallback to reach 3),
    // every answered question receives 3 verified shlokas and >= 80% remain contextual or stronger.
    expect(with1or2).toBe(0);
    const strongOrContextual =
      qualityCounts.DIRECTLY_RELEVANT +
      qualityCounts.STRONGLY_RELEVANT +
      qualityCounts.CONTEXTUALLY_RELEVANT;
    expect(strongOrContextual / totalShlokas).toBeGreaterThanOrEqual(0.8);
  }, 60000);
});
