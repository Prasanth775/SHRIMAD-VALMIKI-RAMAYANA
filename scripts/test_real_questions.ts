/**
 * Regression Test Script — 10 Real User Questions
 *
 * Tests the full intent classification and incident-matching pipeline
 * end-to-end for 10 representative questions.
 *
 * Run: npx tsx scripts/test_real_questions.ts
 *
 * Outputs for each question:
 *  - Classified fineProblemId
 *  - Top candidates with compositeScore
 *  - Selected stories (up to 3)
 *  - Hard-negative rejections
 */

import { extractIntentProfile, isHardNegative } from "../lib/nlp/intent-profile";
import { searchRamayanaRanked } from "../lib/retrieval";

const REGRESSION_QUESTIONS = [
  "I am afraid of failing in life.",
  "I studied hard but failed my exam.",
  "My friends got jobs but I am still unemployed.",
  "My family depends on me financially and I am struggling.",
  "My friends betrayed my trust.",
  "People insult me and I cannot control my anger.",
  "I keep thinking about my past mistakes.",
  "I cannot make an important decision.",
  "I am losing hope after repeated failures.",
  "Why do good people suffer?",
];

const SEPARATOR = "─".repeat(70);

async function main() {
  console.log("\n" + SEPARATOR);
  console.log("  SHRIMAD RAMAYANA GPT — Real Question Regression Suite");
  console.log(SEPARATOR + "\n");

  for (let i = 0; i < REGRESSION_QUESTIONS.length; i++) {
    const question = REGRESSION_QUESTIONS[i];
    console.log(`\n[Q${String(i + 1).padStart(2, "0")}] "${question}"`);
    console.log(SEPARATOR);

    // 1. Intent Classification
    const profile = extractIntentProfile(question);
    console.log(
      `  Intent:     ${profile.fineProblemId}  (confidence: ${profile.confidence.toFixed(2)})`
    );
    console.log(`  Timeframe:  ${profile.timeframe}  |  Intensity: ${profile.intensityLevel}`);
    if (profile.secondaryFineProblemIds.length > 0) {
      console.log(`  Secondary:  ${profile.secondaryFineProblemIds.join(", ")}`);
    }
    if (profile.isMultiProblem) {
      console.log(`  Multi-problem: YES`);
    }

    // 2. Ranked Retrieval (top-5 → top-3)
    try {
      const rankingResult = await searchRamayanaRanked(question, { topK: 5 });

      console.log(
        `\n  Candidates: ${rankingResult.totalCandidatesRetrieved} retrieved | ` +
        `${rankingResult.candidatesAfterVerification} verified | ` +
        `${rankingResult.rejectedCount} rejected`
      );

      if (rankingResult.abstained) {
        console.log(`  ⚠ ABSTAINED: ${rankingResult.abstentionMessage || "No sufficiently relevant matches"}`);
      } else if (rankingResult.selected.length > 0) {
        console.log(`\n  ✓ Selected Stories (${rankingResult.selected.length}):`);
        for (const candidate of rankingResult.selected) {
          const hn = isHardNegative(candidate.record.id, profile);
          console.log(
            `    [${hn ? "HARD-NEG ✗" : "PASS ✓"}] ` +
            `${candidate.record.id.padEnd(20)} score=${candidate.compositeScore.toFixed(3)} ` +
            `| ${(candidate.record.title || "").slice(0, 50)}`
          );
        }
      } else {
        console.log(`  ✗ No selected stories.`);
      }
    } catch (err) {
      console.log(`  ERROR: ${(err as Error).message}`);
    }
  }

  console.log("\n" + SEPARATOR);
  console.log("  Regression suite complete.");
  console.log(SEPARATOR + "\n");
}

main().catch(console.error);
