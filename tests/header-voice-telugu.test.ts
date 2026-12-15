import { describe, it, expect } from "vitest";
import {
  extractCharacterBioQuery,
  resolveHeaderVoiceQuestion,
  type HeaderVoiceFetchers,
} from "../lib/voice/header-voice-qa";
import {
  detectTeluguOrTeluglish,
  buildNormalizedVoiceSearchQuery,
} from "../lib/voice/telugu-voice-nlp";
import { selectCompatibleVoice, getGreetingForLanguage } from "../lib/voice/useVoiceAssistant";
import { generatePhase3Answer } from "../lib/phase3/answer-generator";
import { buildCharacterIntelligence } from "../lib/knowledge/character-intelligence";
import { isUnclearVoiceTranscript } from "../components/VoiceAssistantModal";

function makeLocalFetchers(): HeaderVoiceFetchers {
  return {
    async ask(body) {
      const p3 = generatePhase3Answer(body.question, {
        previousAnswer: body.previousPhase3Answer,
      });
      return { ok: true, data: { success: true, phase3Answer: p3 } };
    },
    async character(name) {
      const prof = buildCharacterIntelligence(name);
      return {
        ok: Boolean(prof),
        data: prof ? { success: true, character: prof } : { success: false },
      };
    },
    async incidents() {
      return { ok: true, data: { success: true, incidents: [] } };
    },
  };
}

describe("Header Voice Assistant — Full Telugu & Teluglish Support", () => {
  const fetchers = makeLocalFetchers();

  it("recognizes Telugu script and Teluglish character queries and responds in fluent Telugu", async () => {
    expect(extractCharacterBioQuery("శ్రీరాముడు ఎవరు?")).toBe("Rama");
    expect(extractCharacterBioQuery("సీతాదేవి గురించి చెప్పండి")).toBe("Sita");
    expect(extractCharacterBioQuery("Hanuman evaru?")).toBe("Hanuman");
    expect(extractCharacterBioQuery("Ravana gurinchi cheppandi")).toBe("Ravana");

    const sitaRes = await resolveHeaderVoiceQuestion("సీతాదేవి ఎవరు?", "te", null, [], fetchers);
    expect(sitaRes.ok).toBe(true);
    expect(sitaRes.result?.spokenSummary).toMatch(/[\u0C00-\u0C7F]/);
    expect(sitaRes.result?.spokenSummary).toContain("సీతాదేవి");

    const hanumanTeluglish = await resolveHeaderVoiceQuestion("Hanuman evaru?", "te", null, [], fetchers);
    expect(hanumanTeluglish.ok).toBe(true);
    expect(hanumanTeluglish.result?.spokenSummary).toMatch(/[\u0C00-\u0C7F]/);
    expect(hanumanTeluglish.result?.spokenSummary).toContain("హనుమంతుడు");
  });

  it("supports Telugu and Teluglish follow-up questions in continuous conversation", async () => {
    const first = await resolveHeaderVoiceQuestion("శ్రీరాముడు ఎవరు?", "te", null, [], fetchers);
    expect(first.ok).toBe(true);

    const followUp = await resolveHeaderVoiceQuestion(
      "అతని కుటుంబం గురించి చెప్పండి",
      "te",
      first.result!,
      [{ question: "శ్రీరాముడు ఎవరు?", responseType: "CHARACTER" }],
      fetchers
    );
    expect(followUp.ok).toBe(true);
    expect(followUp.result?.spokenSummary).toMatch(/[\u0C00-\u0C7F]/);
    expect(followUp.result?.spokenSummary).toContain("కుటుంబ");
  });

  it("handles Telugu-English mixed (Teluglish) life questions and returns Telugu spokenSummary", async () => {
    const mixedQ = "office lo fear ga undi, naaku courage kavali";
    expect(detectTeluguOrTeluglish(mixedQ)).toBe(true);
    expect(buildNormalizedVoiceSearchQuery(mixedQ)).toContain("fear");

    const res = await resolveHeaderVoiceQuestion(mixedQ, "te", null, [], fetchers);
    expect(res.ok).toBe(true);
    expect(res.result?.spokenSummary).toMatch(/[\u0C00-\u0C7F]/);
    expect(res.result?.citations.length).toBeGreaterThan(0);
  });

  it("handles Telugu script life questions (e.g. exam fear / Rama exile) in Telugu", async () => {
    const teQ = "పరీక్షల భయం ఎక్కువగా ఉంది, ధైర్యం కోసం ఏమి చేయాలి?";
    const res = await resolveHeaderVoiceQuestion(teQ, "te", null, [], fetchers);
    expect(res.ok).toBe(true);
    expect(res.result?.spokenSummary).toMatch(/[\u0C00-\u0C7F]/);
  });

  it("preserves English voice input behavior cleanly", async () => {
    const enChar = await resolveHeaderVoiceQuestion("Who is Sita?", "en", null, [], fetchers);
    expect(enChar.ok).toBe(true);
    expect(enChar.result?.spokenSummary).toContain("Sita");
    expect(enChar.result?.spokenSummary).not.toMatch(/[\u0C00-\u0C7F]/);

    const enLife = await resolveHeaderVoiceQuestion(
      "Why did Rama go to the forest?",
      "en",
      null,
      [],
      fetchers
    );
    expect(enLife.ok).toBe(true);
    expect(enLife.result?.spokenSummary.length).toBeGreaterThan(20);
  });

  it("configures te-IN locale for Telugu TTS/STT and does not silently fall back to English voice (Simulated/Mocked)", () => {
    const greeting = getGreetingForLanguage("te");
    expect(greeting.locale).toBe("te-IN");
    expect(greeting.text).toMatch(/[\u0C00-\u0C7F]/);

    const mockVoices = [
      { lang: "en-US", name: "English US" },
      { lang: "te-IN", name: "Telugu India" },
    ] as unknown as SpeechSynthesisVoice[];

    const matchTe = selectCompatibleVoice(mockVoices, "te-IN");
    expect(matchTe.anyCompatibleMatch).toBe(true);
    expect(matchTe.voice?.lang).toBe("te-IN");

    // When no te-IN voice is installed locally, never silently select an English voice
    const onlyEnglish = [{ lang: "en-IN", name: "English India" }] as unknown as SpeechSynthesisVoice[];
    const noTeMatch = selectCompatibleVoice(onlyEnglish, "te-IN");
    expect(noTeMatch.anyCompatibleMatch).toBe(false);
    expect(noTeMatch.voice).toBeNull();

    // Telugu filler rejection
    expect(isUnclearVoiceTranscript("ఆ")).toBe(true);
    expect(isUnclearVoiceTranscript("హలో")).toBe(true);
    expect(isUnclearVoiceTranscript("శ్రీరాముడు ఎవరు?")).toBe(false);
  });
});
