import { describe, it, expect } from "vitest";
import fs from "fs";
import path from "path";
import { NextRequest } from "next/server";
import { POST as askPost } from "../app/api/ask/route";
import { GET as charactersGet } from "../app/api/characters/route";
import { GET as incidentsGet } from "../app/api/incidents/route";
import {
  resolveHeaderVoiceQuestion,
  type HeaderVoiceFetchers,
  type VoiceBackendResult,
} from "../lib/voice/header-voice-qa";
import {
  VOICE_SILENCE_AUTO_SUBMIT_MS,
  isUnclearVoiceTranscript,
} from "../components/VoiceAssistantModal";

const localRouteFetchers: HeaderVoiceFetchers = {
  async ask(body) {
    const req = new NextRequest("http://localhost:3000/api/ask", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const res = await askPost(req);
    return { ok: res.ok, data: await res.json() };
  },
  async character(name) {
    const req = new NextRequest(
      `http://localhost:3000/api/characters?name=${encodeURIComponent(name)}`
    );
    const res = await charactersGet(req);
    return { ok: res.ok, data: await res.json() };
  },
  async incidents(query) {
    const req = new NextRequest(
      `http://localhost:3000/api/incidents?q=${encodeURIComponent(query)}`
    );
    const res = await incidentsGet(req);
    return { ok: res.ok, data: await res.json() };
  },
};

describe("Header Ramayana Voice Assistant — Dynamic Q&A & 4s Auto-Submit", () => {
  it("generates distinct, question-specific answers for diverse Ramayana questions", async () => {
    const questions = [
      "Who is Lord Rama?",
      "Why did Rama go to the forest?",
      "Who was Hanuman?",
      "What is the importance of Dharma?",
      "Tell me about Sita Devi.",
    ];

    const summaries: string[] = [];
    for (const q of questions) {
      const resolved = await resolveHeaderVoiceQuestion(
        q,
        "en",
        null,
        [],
        localRouteFetchers
      );
      expect(resolved.ok).toBe(true);
      expect(resolved.result).toBeDefined();
      const summary = resolved.result!.spokenSummary;
      expect(summary.length).toBeGreaterThan(20);
      summaries.push(summary);
    }

    // Every question must produce its own distinct answer, never a single repeated default
    expect(new Set(summaries).size).toBe(questions.length);

    // Spot-check topical relevance
    expect(summaries[0].toLowerCase()).toMatch(/rama|dasharatha|ayodhya/);
    expect(summaries[1].toLowerCase()).toMatch(/exile|forest|kaikeyi|father|vow|dasharatha/);
    expect(summaries[2].toLowerCase()).toMatch(/hanuman|vanara|vayu|anjana|sugriva/);
    expect(summaries[3].toLowerCase()).toMatch(/dharma|truth|righteous/);
    expect(summaries[4].toLowerCase()).toMatch(/sita|janaka|mithila|rama/);
  }, 60000);

  it("formats all character answers as a single concise sentence without numbered points, lineage, qualities, or psychological labels", async () => {
    const characterQuestions = [
      { q: "Who is Sita?", name: "sita" },
      { q: "Who is Hanuman?", name: "hanuman" },
      { q: "Who is Sri Rama?", name: "rama" },
      { q: "Who is Ravana?", name: "ravana" },
      { q: "Who is Bharata?", name: "bharata" },
    ];

    for (const { q, name } of characterQuestions) {
      const resolved = await resolveHeaderVoiceQuestion(
        q,
        "en",
        null,
        [],
        localRouteFetchers
      );
      expect(resolved.ok).toBe(true);
      const summary = resolved.result!.spokenSummary;
      expect(summary).not.toContain("\n");
      expect(summary).not.toMatch(/^\s*\d+\./);
      expect(summary.endsWith(".")).toBe(true);
      expect(summary.toLowerCase()).toContain(name);
      expect(summary).not.toMatch(/Lineage:|Key qualities:|self-confidence|confidence|anxiety|fear|doubt|failure|psychological/i);
    }
  }, 30000);

  it("supports follow-up questions for both incident and character conversations", async () => {
    // Character follow-up
    const charFirst = await resolveHeaderVoiceQuestion(
      "Who is Lord Rama?",
      "en",
      null,
      [],
      localRouteFetchers
    );
    expect(charFirst.ok).toBe(true);
    const charFollowUp = await resolveHeaderVoiceQuestion(
      "What about his family?",
      "en",
      charFirst.result as VoiceBackendResult,
      [{ question: "Who is Lord Rama?", responseType: "ANSWER" }],
      localRouteFetchers
    );
    expect(charFollowUp.ok).toBe(true);
    expect(charFollowUp.result!.spokenSummary.toLowerCase()).toMatch(/dasharatha|sita|kausalya/);

    // Incident/Dharma follow-up via previousPhase3Answer
    const dharmaFirst = await resolveHeaderVoiceQuestion(
      "What is the importance of Dharma?",
      "en",
      null,
      [],
      localRouteFetchers
    );
    expect(dharmaFirst.ok).toBe(true);
    const dharmaFollowUp = await resolveHeaderVoiceQuestion(
      "What shloka supports that?",
      "en",
      dharmaFirst.result as VoiceBackendResult,
      [{ question: "What is the importance of Dharma?", responseType: "GUIDANCE" }],
      localRouteFetchers
    );
    expect(dharmaFollowUp.ok).toBe(true);
    expect(dharmaFollowUp.result!.spokenSummary.length).toBeGreaterThan(15);
  }, 30000);

  it("detects unclear or filler transcripts without submitting unrelated questions", () => {
    expect(isUnclearVoiceTranscript("")).toBe(true);
    expect(isUnclearVoiceTranscript("   ")).toBe(true);
    expect(isUnclearVoiceTranscript("uh")).toBe(true);
    expect(isUnclearVoiceTranscript("hmm...")).toBe(true);
    expect(isUnclearVoiceTranscript("a")).toBe(true);

    expect(isUnclearVoiceTranscript("Who is Lord Rama?")).toBe(false);
    expect(isUnclearVoiceTranscript("Dharma")).toBe(false);
    expect(isUnclearVoiceTranscript("Tell me about Sita Devi")).toBe(false);
  });

  it("configures 4-second silence auto-submit, continuous listening, and transcript clearing in VoiceAssistantModal", () => {
    expect(VOICE_SILENCE_AUTO_SUBMIT_MS).toBe(4000);
    const modalSrc = fs.readFileSync(
      path.join(process.cwd(), "components", "VoiceAssistantModal.tsx"),
      "utf-8"
    );
    expect(modalSrc).toContain("VOICE_SILENCE_AUTO_SUBMIT_MS");
    expect(modalSrc).toContain("continuous: true");
    expect(modalSrc).toContain("clearTranscripts()");
    expect(modalSrc).toContain("clearSilenceTimer()");
    expect(modalSrc).toContain("resolveHeaderVoiceQuestion");
  });
});
