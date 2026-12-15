import { NextRequest, NextResponse } from "next/server";
import { validateQuestion } from "@/lib/validation";
import { searchRamayanaWithCorpusFallback, searchRamayanaRanked } from "@/lib/retrieval";
import { generateRamayanaAnswer } from "@/lib/local-answer-generator";
import { loadDataset } from "@/lib/dataset";
import { runPhase2Pipeline, Phase2PipelineOutput } from "@/lib/phase2/pipeline";
import { runDeepSearchPipeline } from "@/lib/search/deep-search-engine";
import { runSecondaryDeepFallback } from "@/lib/search/secondary-deep-fallback";
import { DeepSearchDiagnostics } from "@/lib/search/deep-search-types";
import { generatePhase3Answer } from "@/lib/phase3/answer-generator";
import { evaluateExactMatchGate } from "@/lib/phase3/exact-match-gate";
import { runPhase9SemanticFallback } from "@/lib/phase3/semantic-fallback";
import { Phase3Answer } from "@/lib/phase3/types";
import { sanitizeTextInput, checkRateLimit, getClientKey, createTraceId } from "@/lib/security/api-guard";

export async function POST(req: NextRequest) {
  const traceId = createTraceId();
  try {
    const clientKey = getClientKey(req.headers);
    const rate = checkRateLimit(`ask:${clientKey}`, 120, 60_000);
    if (!rate.allowed) {
      return NextResponse.json(
        { error: "Rate limit exceeded. Please wait a moment before asking again.", traceId },
        { status: 429, headers: { "X-Trace-Id": traceId } }
      );
    }

    let body: any;
    try {
      body = await req.json();
    } catch {
      return NextResponse.json(
        { error: "Invalid JSON body provided.", traceId },
        { status: 400 }
      );
    }

    const { question, previousPhase3Answer, enableDeepSearch } = body;
    const cleanedInput = typeof question === "string" ? sanitizeTextInput(question, 1000) : question;
    const validation = validateQuestion(cleanedInput);

    if (!validation.success || !validation.data) {
      return NextResponse.json(
        { error: validation.error || "Invalid question input.", traceId },
        { status: 400 }
      );
    }

    const sanitizedQuestion = validation.data;

    // Feature-flagged Exhaustive Seven-Kanda Deep Search with automatic universal fallback
    // when legacy Phase 2 abstains (unless enableDeepSearch is explicitly false).
    const useDeepSearch =
      typeof enableDeepSearch === "boolean"
        ? enableDeepSearch
        : process.env.RAMAYANA_DEEP_SEARCH === "true";

    let phase2Analysis: Phase2PipelineOutput;
    let deepSearchDiagnostics: DeepSearchDiagnostics | null = null;
    const runDeep = async (): Promise<Phase2PipelineOutput> => {
      const deepResult = await runDeepSearchPipeline(sanitizedQuestion, { maxResults: 3 });
      deepSearchDiagnostics = deepResult.diagnostics;
      return deepResult.phase2Output;
    };

    if (useDeepSearch) {
      try {
        phase2Analysis = await runDeep();
      } catch {
        phase2Analysis = runPhase2Pipeline(sanitizedQuestion, { maxResults: 3 });
      }
    } else {
      phase2Analysis = runPhase2Pipeline(sanitizedQuestion, { maxResults: 3 });
      if (
        enableDeepSearch !== false &&
        phase2Analysis.status === "ABSTAINED" &&
        phase2Analysis.abstentionCategory !== "NOT_FOUND_IN_VALMIKI_SOURCE"
      ) {
        try {
          phase2Analysis = await runDeep();
        } catch {
          // Preserve legacy Phase 2 output on unexpected deep-search error
        }
      }
    }

    // Phase 3: Dynamic, deterministic answer generation (supports follow-ups, multilingual, no-match, clarification)
    let phase3Answer: Phase3Answer = generatePhase3Answer(sanitizedQuestion, {
      previousAnswer: previousPhase3Answer || null,
      precomputedPhase2: phase2Analysis,
    });

    let originallyAbstained =
      phase3Answer.responseType === "NO_MATCH" || phase3Answer.responseType === "CLARIFICATION";

    // Enforce 12-condition EXACT_MATCH gate while allowing independently verified
    // SEMANTIC_MATCH, THEMATIC_MATCH, and PARTIAL_MATCH results through.
    if (phase3Answer.responseType === "GUIDANCE") {
      const gate = evaluateExactMatchGate(phase3Answer);
      phase3Answer.exactMatchGate = gate;
      if (!gate.shouldReturnGuidance) {
        phase3Answer.responseType = "NO_MATCH";
        phase3Answer.abstentionCategory = "NO_MATCH";
        phase3Answer.noMatchMessage =
          "I could not identify a sufficiently relevant incident in the verified Valmiki Ramayana source for this particular situation. I do not want to provide an unrelated story or shloka.";
        phase3Answer.generalGuidanceFallback = {
          notice: "General practical guidance (NOT from Valmiki Ramayana)",
          isScripturalEvidence: false,
          steps: [
            "Separate the controllable facts of your situation from uncertainty before making a decision.",
            "Take one calm, practical step today and seek trusted advice if needed.",
          ],
          limitation:
            "No verified Valmiki Ramayana incident met the relevance threshold for this query; no story or shloka has been fabricated.",
        };
        phase3Answer.relevantIncidents = [];
        phase3Answer.explainTheConnection = [];
        phase3Answer.bestMatch = null;
        phase3Answer.finalGuidance = null;
      } else if (
        gate.shlokaStatus === "NO_VERIFIED_RELEVANT_SHLOKA" &&
        phase3Answer.relevantIncidents.length > 0
      ) {
        const shlokaLimitation =
          gate.shlokaVerificationDetails?.limitationNote ||
          "NO_VERIFIED_RELEVANT_SHLOKA: The incident itself is relevant, but the cited verse is a narrative transition rather than a direct teaching shloka.";
        phase3Answer.relevantIncidents[0].limitationsOfComparison = Array.from(
          new Set([
            ...phase3Answer.relevantIncidents[0].limitationsOfComparison,
            shlokaLimitation,
          ])
        );
        phase3Answer.relevantIncidents[0].relevanceLimitations = Array.from(
          new Set([
            ...(phase3Answer.relevantIncidents[0].relevanceLimitations || []),
            shlokaLimitation,
          ])
        );
      }
    } else if (originallyAbstained) {
      phase3Answer.exactMatchGate = evaluateExactMatchGate(phase3Answer);
    }

    // Add-only Secondary Deep Semantic Fallback: runs ONLY when the existing system returned NO_MATCH
    // (and did not abstain due to OUT_OF_DOMAIN, NOT_FOUND_IN_VALMIKI_SOURCE, AMBIGUOUS, or INVALID_INPUT).
    if (
      phase3Answer.responseType === "NO_MATCH" &&
      phase2Analysis.status !== "AMBIGUOUS" &&
      phase2Analysis.status !== "INVALID_INPUT"
    ) {
      const secondaryAnswer = runSecondaryDeepFallback(sanitizedQuestion, phase3Answer);
      if (secondaryAnswer) {
        phase3Answer = secondaryAnswer;
        originallyAbstained = false;
      } else if (
        phase3Answer.abstentionCategory !== "OUT_OF_DOMAIN" &&
        phase3Answer.abstentionCategory !== "NOT_FOUND_IN_VALMIKI_SOURCE"
      ) {
        const p9 = runPhase9SemanticFallback(sanitizedQuestion, 3);
        if (p9 && p9.selectedIncidents.length > 0) {
          phase3Answer = generatePhase3Answer(sanitizedQuestion, {
            precomputedPhase2: {
              ...phase2Analysis,
              status: "COMPLETED",
              selectedIncidents: p9.selectedIncidents,
            },
          });
          phase3Answer.exactMatchGate = evaluateExactMatchGate(phase3Answer);
          originallyAbstained = false;
        }
      }
    }

    // If this is a follow-up handled directly from prior Phase 3 context, return immediately
    if (phase3Answer.responseType === "FOLLOW_UP") {
      const fallbackAnswer = await generateRamayanaAnswer(sanitizedQuestion, []);
      return NextResponse.json(
        {
          success: true,
          answer: fallbackAnswer,
          phase3Answer,
          retrievalMeta: {
            resultsCount: phase3Answer.relevantIncidents.length,
            topScore: phase3Answer.relevantIncidents[0]?.contextualScore || 0,
            matchedTopic: phase3Answer.followUpAnswer?.followUpIntent || "Follow-up",
            source: "phase3_followup",
          },
        },
        { status: 200 }
      );
    }

    // If Phase 3 originally abstained (NO_MATCH or CLARIFICATION), keep legacy `answer` consistent (isFallback: true)
    if (originallyAbstained) {
      const abstainedAnswer = await generateRamayanaAnswer(sanitizedQuestion, []);
      return NextResponse.json(
        {
          success: true,
          answer: abstainedAnswer,
          phase3Answer,
          phase2Analysis: {
            status: phase2Analysis.status,
            kandasSearched: phase2Analysis.kandasSearched,
            totalCandidatesRetrieved: phase2Analysis.totalCandidatesRetrieved,
            selectedCount: 0,
            selectedIncidents: [],
            rejectedCandidatesCount: phase2Analysis.rejectedCandidatesCount,
            abstentionReason: phase2Analysis.abstentionReason,
            deepSearchDiagnostics,
          },
          retrievalMeta: {
            resultsCount: 0,
            topScore: 0,
            matchedTopic: "None",
            abstained: true,
            source: "phase3_abstained",
          },
        },
        { status: 200 }
      );
    }

    // Phase 1: Use ranked pipeline (top-5 → top-3 with hard-negative filter)
    const rankingResult = await searchRamayanaRanked(sanitizedQuestion, {
      topK: 5,
      threshold: 0.15,
    });

    // If the ranking pipeline abstained, return honest abstention response
    if (rankingResult.abstained) {
      // Fall back to raw corpus search for factual/direct queries
      const fallbackResults = await searchRamayanaWithCorpusFallback(sanitizedQuestion, {
        topK: 2,
        threshold: 0.15,
      });

      if (fallbackResults.length === 0) {
        // Let the standard answer generator produce the OUT_OF_DATASET isFallback response
        const answer = await generateRamayanaAnswer(sanitizedQuestion, []);
        return NextResponse.json(
          {
            success: true,
            answer,
            phase3Answer,
            retrievalMeta: {
              resultsCount: 0,
              topScore: 0,
              matchedTopic: "None",
              abstained: true,
              rankingDetails: {
                totalCandidates: rankingResult.totalCandidatesRetrieved,
                rejected: rankingResult.rejectedCount,
                intentProfile: rankingResult.intentProfile.fineProblemId,
              },
            },
          },
          { status: 200 }
        );
      }

      // Use fallback records (factual questions, corpus direct lookups)
      const relevantRecords = fallbackResults.map((r) => r.record);
      const answer = await generateRamayanaAnswer(sanitizedQuestion, relevantRecords);
      return NextResponse.json(
        {
          success: true,
          answer,
          phase3Answer,
          retrievalMeta: {
            resultsCount: fallbackResults.length,
            topScore: fallbackResults[0]?.score || 0,
            matchedTopic: fallbackResults[0]?.record.title || "None",
            source: "corpus_fallback",
          },
        },
        { status: 200 }
      );
    }

    // Phase 2: Use ranked results (up to 3 verified stories) for backwards-compatible `answer` field.
    // Ensure `answer` never contradicts `phase3Answer` when `phase3Answer` has a Best Match.
    const relevantRecords = rankingResult.selected.map((c) => c.record);
    let answer = await generateRamayanaAnswer(sanitizedQuestion, relevantRecords);
    if (
      phase3Answer.responseType === "GUIDANCE" &&
      phase3Answer.relevantIncidents.length > 0 &&
      answer.kanda !== phase3Answer.relevantIncidents[0].kandaName
    ) {
      const topP3 = phase3Answer.relevantIncidents[0];
      answer = {
        ...answer,
        kanda: topP3.kandaName,
        sarga: `Sarga ${topP3.sargaNumber}`,
        sloka: topP3.originalSanskritShloka,
        slokaMeaning: topP3.englishMeaning,
        teluguMeaning: topP3.teluguMeaning,
        story: topP3.whatActuallyHappened,
        lifeLesson: topP3.practicalLifeLesson,
        sources: [`Valmiki Ramayana, ${topP3.kandaName} Sarga ${topP3.sargaNumber} (${topP3.exactShlokaRef})`],
        isFallback: false,
      };
    }

    return NextResponse.json(
      {
        success: true,
        answer,
        phase3Answer,
        phase2Analysis: {
          status: phase2Analysis.status,
          kandasSearched: phase2Analysis.kandasSearched,
          totalCandidatesRetrieved: phase2Analysis.totalCandidatesRetrieved,
          selectedCount: phase2Analysis.selectedIncidents.length,
          selectedIncidents: phase2Analysis.selectedIncidents.map((inc) => ({
            rank: inc.rank,
            incidentId: inc.incidentId,
            kanda: inc.kanda,
            sarga: inc.sarga,
            shlokaRefs: inc.shlokaRefs,
            relevanceCategory: inc.relevanceCategory,
            contextualScore: inc.contextualScore,
            classificationReason: inc.classificationReason,
            verificationStatus: inc.verificationStatus,
            explanation: inc.explanation,
          })),
          rejectedCandidatesCount: phase2Analysis.rejectedCandidatesCount,
          abstentionReason: phase2Analysis.abstentionReason,
          deepSearchDiagnostics,
        },
        retrievalMeta: {
          resultsCount: relevantRecords.length,
          topScore: rankingResult.selected[0]?.compositeScore || 0,
          matchedTopic: rankingResult.selected[0]?.record.title || "None",
          rankingDetails: {
            totalCandidates: rankingResult.totalCandidatesRetrieved,
            afterVerification: rankingResult.candidatesAfterVerification,
            rejected: rankingResult.rejectedCount,
            intentProfile: rankingResult.intentProfile.fineProblemId,
            stories: rankingResult.selected.map((c) => ({
              id: c.record.id,
              title: c.record.title,
              relevanceLevel: c.relevanceLevel,
              compositeScore: c.compositeScore,
            })),
          },
        },
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("Error in /api/ask route:", error);
    return NextResponse.json(
      {
        error: "An unexpected error occurred while processing your request.",
        details: (error as Error).message,
      },
      { status: 500 }
    );
  }
}

export async function GET() {
  // Phase 1: The system now uses dynamic meaning-based retrieval from the
  // Seven Kanda index (75 curated incidents + comprehensive events across 22,742 verses).
  // The legacy Q&A CSV dataset (HP001–HP010) is preserved for reference/backwards-compatibility
  // but is disconnected from active LIFE_PROBLEM retrieval in searchRamayanaRanked().
  try {
    const dataset = loadDataset();
    const questions = dataset.map((d) => ({
      id: d.id,
      problemNumber: d.problemNumber,
      exactQuestion: d.exactQuestion,
      title: d.title,
      kanda: d.kanda,
      sargas: `Sarga ${d.sargas}`,
    }));

    return NextResponse.json({
      success: true,
      totalQuestions: dataset.length,
      questions,
      systemInfo: {
        retrievalMode: "dynamic_seven_kanda",
        description:
          "Shrimad Ramayana GPT uses dynamic meaning-based retrieval from the seven Kandas of Valmiki Ramayana. " +
          "Questions are understood through NLP (language detection, intent classification, emotion extraction) " +
          "and matched to real incidents from Bala, Ayodhya, Aranya, Kishkindha, Sundara, Yuddha, and Uttara Kandas.",
        totalSourceVerses: 22742,
        totalCuratedIncidents: 75,
        kandas: [
          "1 – Bala Kanda (sargas 1–77, 2173 verses)",
          "2 – Ayodhya Kanda (sargas 1–119, 4307 verses)",
          "3 – Aranya Kanda (sargas 1–75, 2447 verses)",
          "4 – Kishkindha Kanda (sargas 1–67, 2369 verses)",
          "5 – Sundara Kanda (sargas 1–68, 2810 verses)",
          "6 – Yuddha Kanda (sargas 1–128, 5173 verses)",
          "7 – Uttara Kanda (sargas 1–111, 3463 verses)",
        ],
        nlpCapabilities: [
          "Language detection (English, Telugu script, Telugu transliteration, mixed)",
          "Telugu transliteration normalization",
          "Intent classification (LIFE_PROBLEM, FACTUAL_QUESTION, STORY_REQUEST, SHLOKA_REQUEST, COMPARISON, OUT_OF_DOMAIN)",
          "Emotion and situation extraction",
          "Negation detection (English and Telugu)",
          "Multi-problem decomposition",
          "Temporal context detection",
          "People and action extraction",
        ],
      },
      legacyDatasetNote:
        "The original CSV dataset (HP001–HP010) is preserved as a reference archive. " +
        "It is disconnected from active LIFE_PROBLEM retrieval in searchRamayanaRanked().",
    });
  } catch (error) {
    return NextResponse.json(
      { error: (error as Error).message },
      { status: 500 }
    );
  }
}
