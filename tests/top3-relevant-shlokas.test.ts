import { describe, it, expect } from "vitest";
import fs from "fs";
import path from "path";
import { NextRequest } from "next/server";
import { POST as askPost } from "../app/api/ask/route";
import { lookupVerifiedShloka } from "../lib/grounding/shloka-verification-engine";
import { selectTopRelevantShlokasForIncident } from "../lib/phase3/relevant-shlokas";
import type { Phase2SelectedIncident } from "../lib/phase2/pipeline";
import type { Phase3UnderstoodSection } from "../lib/phase3/types";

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

describe("Top 3 Semantically Relevant Shlokas per Incident", () => {
  it("returns up to 3 distinct, source-verified, relevance-ranked Shlokas for rich queries", async () => {
    const queries = [
      "I have fear on exams. What can I do?",
      "What is the importance of Dharma?",
      "I feel betrayed by someone I trusted.",
    ];

    for (const q of queries) {
      const data = await ask(q);
      expect(data.success).toBe(true);
      const cards = data.phase3Answer?.relevantIncidents || [];
      expect(cards.length).toBeGreaterThan(0);

      const topCard = cards[0];
      const shlokas = topCard.mostRelevantShlokas || [];
      expect(shlokas).toHaveLength(3);

      // Verify ascending Shloka number display order (1st < 2nd < 3rd)
      for (let i = 1; i < shlokas.length; i++) {
        expect(shlokas[i - 1].shlokaNumber).toBeLessThan(shlokas[i].shlokaNumber);
      }

      // Verify distinct coordinates, distinct Sanskrit, exact 7-Kanda corpus match,
      // and STRICT same-Kanda + same-Sarga provenance matching the selected story
      const expectedSarga = Number(String(topCard.sargaNumber).split("-")[0]);
      const coords = new Set<string>();
      const sanskrits = new Set<string>();
      for (const s of shlokas) {
        expect(s.kandaName).toBe(topCard.kandaName);
        expect(s.sargaNumber).toBe(expectedSarga);
        expect(coords.has(s.coordinate)).toBe(false);
        coords.add(s.coordinate);

        const normSkt = s.originalSanskrit.replace(/[।॥\d\-\.\s]+/g, "").trim();
        expect(sanskrits.has(normSkt)).toBe(false);
        sanskrits.add(normSkt);

        const verified = lookupVerifiedShloka(
          s.kandaNumber,
          s.sargaNumber,
          s.shlokaNumber
        );
        expect(verified).not.toBeNull();
        expect(s.originalSanskrit).toBe(verified!.originalSanskrit.trim());
        expect(s.relevanceLabel).toMatch(/STRONG SEMANTIC MATCH|SEMANTIC MATCH|THEMATIC MATCH/);
      }

      console.log(
        `TOP3 [${q}] =>`,
        shlokas.map((s: any) => `${s.coordinate} (${s.relevanceLabel} ${s.relevanceScore})`)
      );
    }
  }, 60000);

  it("fills 3 distinct same-Kanda, same-Sarga shlokas via progressive semantic -> thematic -> partial fallback when >= 3 exist in that Sarga", () => {
    const nicheSel = {
      rank: 1,
      incidentId: "NICHE_TEST",
      kanda: "Bala Kanda",
      sarga: "1",
      shlokaRefs: ["1.1.1"],
      relevanceCategory: "THEMATIC_MATCH",
      contextualScore: 0.6,
      classificationReason: "Unique niche query",
      verificationStatus: "Verified",
      explanation: {
        whatHappened: "Sage Valmiki inquired of Narada.",
        completeStory: "Sage Valmiki inquired of Narada.",
        whoWasInvolved: ["Valmiki", "Narada"],
        whyItOccurred: "Unknown",
        decisionsMade: [],
        actionsFollowed: [],
        consequencesOccurred: [],
        finalOutcome: "",
        practicalSteps: [],
        supportingShlokas: [
          {
            ref: "1.1.1",
            sanskrit: "तपस्स्वाध्याय निरतं तपस्वी वाग्विदां वरम् ।नारदं परिपप्रच्छ वाल्मीकिर्मुनिपुंगवम् ॥१-१-१॥",
            englishTranslation: "Sage Valmiki inquired of Narada.",
            teluguTranslation: "",
          },
        ],
        sourceFacts: [],
        englishTranslation: "Sage Valmiki inquired of Narada.",
        teluguTranslation: "",
        limitsOfComparison: [],
        contextualInterpretation: "",
      },
    } as unknown as Phase2SelectedIncident;

    const nicheUnderstood = {
      mainProblem: "quantum telescope calibration",
      actualSituation: "quantum telescope calibration",
      rootCause: "Unknown",
      emotionalContext: [],
      peopleInvolved: [],
      userActions: [],
      expectedOutcome: "",
      guidanceSeeking: "calibration",
      missingInformation: [],
    } as Phase3UnderstoodSection;

    const out = selectTopRelevantShlokasForIncident(
      nicheSel,
      nicheUnderstood,
      "quantum telescope calibration"
    );
    expect(out).toHaveLength(3);
    expect(out[0].coordinate).toBe("1.1.1");
    for (const s of out) {
      expect(s.kandaNumber).toBe(1);
      expect(s.sargaNumber).toBe(1);
    }
    expect(new Set(out.map((s) => s.coordinate)).size).toBe(3);
    expect(new Set(out.map((s) => s.originalSanskrit)).size).toBe(3);
  });

  it("preserves multiple distinct Shlokas from the same incidentId while deduplicating identical coordinates and Sanskrit", () => {
    const multiVerseSel = {
      rank: 1,
      incidentId: "INC_SAME_MULTI",
      kanda: "Ayodhya Kanda",
      sarga: "22",
      shlokaRefs: ["2.22.1", "2.22.2", "2.22.3"],
      relevanceCategory: "DIRECT_MATCH",
      contextualScore: 0.9,
      classificationReason: "Same-incident multi-shloka test",
      verificationStatus: "Verified",
      explanation: {
        whatHappened: "Rama consoles Lakshmana with composure and fortitude.",
        completeStory: "Rama consoles Lakshmana with composure and fortitude.",
        whoWasInvolved: ["Rama", "Lakshmana"],
        whyItOccurred: "Grief and anger over exile",
        decisionsMade: [],
        actionsFollowed: [],
        consequencesOccurred: [],
        finalOutcome: "",
        practicalSteps: ["Suppress anger and grief with fortitude"],
        supportingShlokas: [
          {
            ref: "2.22.1",
            sanskrit: "",
            englishTranslation: "Rama approached Lakshmana who was downcast with agony and rage.",
            teluguTranslation: "",
          },
          // Duplicate coordinate 2.22.1 should be deduplicated
          {
            ref: "2.22.1",
            sanskrit: "",
            englishTranslation: "Duplicate coordinate entry",
            teluguTranslation: "",
          },
          {
            ref: "2.22.2",
            sanskrit: "",
            englishTranslation: "Self-possessed Rama upholding courage spoke gentle words to Lakshmana.",
            teluguTranslation: "",
          },
          {
            ref: "2.22.3",
            sanskrit: "",
            englishTranslation: "Suppressing anger and grief, relying on fortitude alone, embrace joy.",
            teluguTranslation: "",
          },
        ],
        sourceFacts: [],
        englishTranslation: "",
        teluguTranslation: "",
        limitsOfComparison: [],
        contextualInterpretation: "Control anger and grief with fortitude.",
      },
    } as unknown as Phase2SelectedIncident;

    const understood = {
      mainProblem: "anger and grief",
      actualSituation: "controlling anger and grief with courage and fortitude",
      rootCause: "Unknown",
      emotionalContext: ["anger", "grief"],
      peopleInvolved: [],
      userActions: [],
      expectedOutcome: "",
      guidanceSeeking: "fortitude",
      missingInformation: [],
    } as Phase3UnderstoodSection;

    const out = selectTopRelevantShlokasForIncident(
      multiVerseSel,
      understood,
      "How do I control anger and grief with fortitude?"
    );
    expect(out).toHaveLength(3);
    expect(out.map((s) => s.coordinate).sort()).toEqual(["2.22.1", "2.22.2", "2.22.3"]);
    expect(new Set(out.map((s) => s.originalSanskrit)).size).toBe(3);
  });

  it("never includes cross-Kanda or cross-Sarga shlokas even if fewer than 3 exist in the story's Sarga", () => {
    const sundara13Sel = {
      rank: 1,
      incidentId: "INC_002",
      kanda: "Sundara Kanda",
      sarga: "13",
      shlokaRefs: ["5.13.52"],
      relevanceCategory: "DIRECT_MATCH",
      contextualScore: 0.9,
      classificationReason: "Sundara Kanda Sarga 13 test",
      verificationStatus: "Verified",
      explanation: {
        whatHappened: "Hanuman persisted in searching Lanka despite despair.",
        completeStory: "Hanuman persisted in searching Lanka despite despair.",
        whoWasInvolved: ["Hanuman"],
        whyItOccurred: "Fear of failure and despair",
        decisionsMade: [],
        actionsFollowed: [],
        consequencesOccurred: [],
        finalOutcome: "",
        practicalSteps: ["Persist despite fear and setbacks"],
        supportingShlokas: [
          {
            ref: "5.13.52",
            sanskrit: "",
            englishTranslation: "I shall continue searching Lanka again and again.",
            teluguTranslation: "",
          },
          // Cross-Kanda entry injected into supportingShlokas must be excluded
          {
            ref: "2.22.3",
            sanskrit: "",
            englishTranslation: "Suppressing anger and grief, rely on fortitude.",
            teluguTranslation: "",
          },
        ],
        sourceFacts: [],
        englishTranslation: "",
        teluguTranslation: "",
        limitsOfComparison: [],
        contextualInterpretation: "Persevere despite fear.",
      },
    } as unknown as Phase2SelectedIncident;

    const understood = {
      mainProblem: "fear and perseverance",
      actualSituation: "fear of failure and despair",
      rootCause: "Unknown",
      emotionalContext: ["fear"],
      peopleInvolved: [],
      userActions: [],
      expectedOutcome: "",
      guidanceSeeking: "courage",
      missingInformation: [],
    } as Phase3UnderstoodSection;

    const out = selectTopRelevantShlokasForIncident(
      sundara13Sel,
      understood,
      "I am afraid of failing and losing hope."
    );
    expect(out.length).toBeGreaterThanOrEqual(1);
    expect(out.length).toBeLessThanOrEqual(3);
    for (const s of out) {
      expect(s.kandaNumber).toBe(5);
      expect(s.sargaNumber).toBe(13);
    }
    expect(out.map((s) => s.coordinate)).not.toContain("2.22.3");
  });

  it("removes match-strength labels, scores, Limitations, and Note sections from Phase3AnswerView UI", () => {
    const uiSrc = fs.readFileSync(
      path.join(process.cwd(), "components", "Phase3AnswerView.tsx"),
      "utf-8"
    );
    expect(uiSrc).not.toContain("shlokaItem.relevanceLabel");
    expect(uiSrc).not.toContain("shlokaItem.relevanceScore");
    expect(uiSrc).not.toContain('t("answer.limitations")');
    expect(uiSrc).not.toContain("localInc.limitationNote");
    expect(uiSrc).not.toContain("combinedLimitations");
    expect(uiSrc).not.toContain("separationNotice");
    expect(uiSrc).toContain("shlokaItem.relevanceReason");
    expect(uiSrc).toContain("shlokaItem.originalSanskrit");
  });
});
