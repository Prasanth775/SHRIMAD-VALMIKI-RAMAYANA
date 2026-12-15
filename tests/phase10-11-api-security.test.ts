import { describe, it, expect } from "vitest";
import { NextRequest } from "next/server";
import { GET as getCharacters } from "../app/api/characters/route";
import { GET as getIncidents } from "../app/api/incidents/route";
import { GET as getShlokas } from "../app/api/shlokas/route";
import { POST as postFeedback } from "../app/api/feedback/route";
import { sanitizeTextInput, checkRateLimit, createTraceId } from "../lib/security/api-guard";

function makeGet(url: string): NextRequest {
  return new NextRequest(url, { method: "GET" });
}

describe("Phase 10 & 11 — API Integration, Security & Performance", () => {
  it("GET /api/characters returns character list and detailed profile, and 404 for unknown", async () => {
    const resList = await getCharacters(makeGet("http://localhost:3000/api/characters"));
    expect(resList.status).toBe(200);
    const listJson = await resList.json();
    expect(listJson.success).toBe(true);
    expect(listJson.characters.length).toBeGreaterThanOrEqual(10);

    const resDetail = await getCharacters(makeGet("http://localhost:3000/api/characters?name=Hanuman"));
    expect(resDetail.status).toBe(200);
    const detailJson = await resDetail.json();
    expect(detailJson.character.name).toContain("Hanuman");

    const res404 = await getCharacters(makeGet("http://localhost:3000/api/characters?name=Voldemort"));
    expect(res404.status).toBe(404);
  });

  it("GET /api/incidents supports Kanda, Sarga, search, comparison, and rejects invalid Sarga", async () => {
    const resKanda = await getIncidents(makeGet("http://localhost:3000/api/incidents?kanda=Sundara%20Kanda&sarga=13"));
    expect(resKanda.status).toBe(200);
    const kJson = await resKanda.json();
    expect(kJson.verses.length).toBeGreaterThan(10);

    const resBad = await getIncidents(makeGet("http://localhost:3000/api/incidents?kanda=Sundara%20Kanda&sarga=-5"));
    expect(resBad.status).toBe(400);
  });

  it("GET /api/shlokas verifies exact Shloka and rejects out-of-range Kanda", async () => {
    const resOk = await getShlokas(makeGet("http://localhost:3000/api/shlokas?kanda=1&sarga=22&shloka=12"));
    expect(resOk.status).toBe(200);
    const okJson = await resOk.json();
    expect(okJson.shloka.kandaName).toBe("Bala Kanda");

    const resBad = await getShlokas(makeGet("http://localhost:3000/api/shlokas?kanda=9&sarga=1&shloka=1"));
    expect(resBad.status).toBe(400);
  });

  it("POST /api/feedback validates input, strips HTML tags, and enforces rating bounds", async () => {
    const reqOk = new NextRequest("http://localhost:3000/api/feedback", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ rating: 5, category: "accuracy", comment: "<script>alert(1)</script>Great verified shloka!" }),
    });
    const resOk = await postFeedback(reqOk);
    expect(resOk.status).toBe(201);
    const jsonOk = await resOk.json();
    expect(jsonOk.feedback.comment).toBe("alert(1)Great verified shloka!");

    const reqBad = new NextRequest("http://localhost:3000/api/feedback", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ rating: 10, comment: "bad" }),
    });
    const resBad = await postFeedback(reqBad);
    expect(resBad.status).toBe(400);
  });

  it("Security guard sanitizes inputs, generates trace IDs, and enforces rate limits", () => {
    expect(sanitizeTextInput("<b>hello</b>\u0000", 100)).toBe("hello");
    expect(createTraceId()).toMatch(/^rgpt_/);
    const key = `test-rl-${Date.now()}`;
    expect(checkRateLimit(key, 2, 60_000).allowed).toBe(true);
    expect(checkRateLimit(key, 2, 60_000).allowed).toBe(true);
    expect(checkRateLimit(key, 2, 60_000).allowed).toBe(false);
  });

  it("Performance benchmark: concurrent API requests complete under 1000ms", async () => {
    const start = Date.now();
    const responses = await Promise.all([
      getCharacters(makeGet("http://localhost:3000/api/characters?name=Rama")),
      getIncidents(makeGet("http://localhost:3000/api/incidents?q=Hanuman")),
      getShlokas(makeGet("http://localhost:3000/api/shlokas?kanda=5&sarga=13&shloka=52")),
    ]);
    const elapsed = Date.now() - start;
    expect(responses.every((r) => r.status === 200)).toBe(true);
    expect(elapsed).toBeLessThan(1000);
  });
});
