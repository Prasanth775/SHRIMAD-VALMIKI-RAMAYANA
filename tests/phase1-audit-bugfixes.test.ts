import { describe, it, expect } from "vitest";
import fs from "fs";
import path from "path";
import { getSargaDetail } from "../lib/corpus/kanda-explorer";
import { resolveShlokaIndexFromParams } from "../components/ShlokaDetailClient";

describe("Phase 1 Audit Bug Fixes — Regression Suite", () => {
  it("BUG 1: resolves duplicate Shloka numbers in Aranya Kanda Sarga 34 via ?pos= while preserving ?shloka= deep links", () => {
    const aranya34 = getSargaDetail("aranya-kanda", 34);
    expect(aranya34).not.toBeNull();
    const shlokas = aranya34!.shlokas;

    // Aranya Kanda Sarga 34 has two distinct verses numbered Shloka 1
    const firstOneIdx = shlokas.findIndex((s) => s.shlokaNumber === 1);
    const secondOneIdx = shlokas.findIndex((s, i) => i > firstOneIdx && s.shlokaNumber === 1);
    expect(firstOneIdx).toBe(0);
    expect(secondOneIdx).toBeGreaterThan(0);
    expect(shlokas[secondOneIdx].originalSanskrit).not.toBe(shlokas[firstOneIdx].originalSanskrit);

    // Selecting ?pos=27&shloka=1 (second verse #1) restores exact index (browser back/forward safe)
    expect(resolveShlokaIndexFromParams(shlokas, String(secondOneIdx + 1), "1")).toBe(secondOneIdx);
    expect(resolveShlokaIndexFromParams(shlokas, "1", "1")).toBe(0);

    // Backward-compatible ?shloka=N deep link without pos still resolves cleanly
    const expectedIdx5 = shlokas.findIndex((s) => s.shlokaNumber === 5);
    expect(resolveShlokaIndexFromParams(shlokas, null, "5")).toBe(expectedIdx5);
    expect(resolveShlokaIndexFromParams(shlokas, null, null)).toBe(0);
  });

  it("BUG 2: AppSidebar distinguishes Ramayana Dharma Samadhana (/ask?mode=dharma) from Ask Ramayana GPT (/ask)", () => {
    const src = fs.readFileSync(path.join(process.cwd(), "components", "AppSidebar.tsx"), "utf-8");
    expect(src).toContain('href: "/ask?mode=dharma"');
    expect(src).toContain('href: "/ask"');
    expect(src).toContain('modeParam === "dharma"');
    expect(src).toContain('modeParam !== "dharma"');
  });

  it("BUG 3: ShlokaDetailClient renders dynamic active Shloka breadcrumb and scrolls reader card on list click", () => {
    const clientSrc = fs.readFileSync(path.join(process.cwd(), "components", "ShlokaDetailClient.tsx"), "utf-8");
    const pageSrc = fs.readFileSync(
      path.join(process.cwd(), "app", "kandas", "[kanda]", "[sarga]", "page.tsx"),
      "utf-8"
    );
    expect(clientSrc).toContain("Shloka {active.shlokaNumber}");
    expect(clientSrc).toContain("readerRef.current?.scrollIntoView");
    expect(clientSrc).toContain("selectShlokaByIndex(idx, true)");
    // Static duplicate breadcrumb removed from page.tsx
    expect(pageSrc).not.toContain('aria-label="Breadcrumb"');
  });

  it("BUG 4: Global Header avoids duplicate lg+ navigation and AppSidebar links AI Chat to /ask", () => {
    const headerSrc = fs.readFileSync(path.join(process.cwd(), "components", "Header.tsx"), "utf-8");
    const sidebarSrc = fs.readFileSync(path.join(process.cwd(), "components", "AppSidebar.tsx"), "utf-8");
    expect(headerSrc).toContain("lg:hidden");
    expect(sidebarSrc).toContain('href: "/ask"');
  });
});
