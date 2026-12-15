import { describe, it, expect } from "vitest";
import { POST, GET } from "../app/api/ask/route";
import { NextRequest } from "next/server";
import { OUT_OF_DATASET_MESSAGE } from "../lib/validation";

function createMockRequest(body: any, method: string = "POST"): NextRequest {
  const url = "http://localhost:3000/api/ask";
  return new NextRequest(url, {
    method,
    headers: { "Content-Type": "application/json" },
    body: method === "POST" ? JSON.stringify(body) : undefined,
  });
}

describe("Ramayana GPT - API Route Tests (/api/ask)", () => {
  it("should return HTTP 200 with grounded answer for valid question", async () => {
    const req = createMockRequest({ question: "1. Fear and Anxiety" });
    const res = await POST(req);

    expect(res.status).toBe(200);
    const json = await res.json();

    expect(json.success).toBe(true);
    expect(json.answer).toBeDefined();
    expect(json.answer.kanda).toBe("Sundara Kanda");
    expect(json.answer.sarga).toContain("13");
    expect(json.answer.sloka).toContain("निवेद्यमाने");
    expect(json.answer.story).toContain("Hanuman");
    expect(json.answer.lifeLesson).toBeDefined();
    expect(json.answer.sources.length).toBeGreaterThan(0);
  });

  it("should return HTTP 400 when question is empty", async () => {
    const req = createMockRequest({ question: "    " });
    const res = await POST(req);

    expect(res.status).toBe(400);
    const json = await res.json();
    expect(json.error).toContain("Please enter a question");
  });

  it("should return HTTP 400 when question exceeds 500 characters", async () => {
    const req = createMockRequest({ question: "a".repeat(501) });
    const res = await POST(req);

    expect(res.status).toBe(400);
    const json = await res.json();
    expect(json.error).toContain("exceeds maximum allowed length");
  });

  it("should return HTTP 400 for invalid body payload", async () => {
    const req = new NextRequest("http://localhost:3000/api/ask", {
      method: "POST",
      body: "not-json",
      headers: { "Content-Type": "text/plain" },
    });
    const res = await POST(req);
    expect(res.status).toBe(400);
  });

  it("should return standard out-of-dataset fallback for irrelevant question", async () => {
    const req = createMockRequest({ question: "How do I fix a carburetor engine?" });
    const res = await POST(req);

    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.answer.story).toBe(OUT_OF_DATASET_MESSAGE);
    expect(json.answer.kanda).toBe("N/A");
    expect(json.answer.isFallback).toBe(true);
  });

  it("should handle GET request and return all 10 dataset questions", async () => {
    const res = await GET();
    expect(res.status).toBe(200);

    const json = await res.json();
    expect(json.success).toBe(true);
    expect(json.totalQuestions).toBe(10);
    expect(json.questions.length).toBe(10);
    expect(json.questions[0].exactQuestion).toBe("1. Fear and Anxiety");
    expect(json.questions[9].exactQuestion).toBe("10. Patience, Discipline, and Self-Control");
  });
});
