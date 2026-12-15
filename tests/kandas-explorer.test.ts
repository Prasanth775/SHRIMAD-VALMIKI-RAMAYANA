import { describe, it, expect } from "vitest";
import fs from "fs";
import path from "path";
import { NextRequest } from "next/server";
import {
  getSevenKandasSummary,
  getKandaSargas,
  getSargaDetail,
  getCorpusCoverageStats,
} from "../lib/corpus/kanda-explorer";
import { GET as kandasGet } from "../app/api/kandas/route";

describe("Phase 1 — Home + Kandas and Slokas Explorer", () => {
  it("loads all 7 Kandas dynamically with exact Sarga and Shloka counts from JSON", () => {
    const kandas = getSevenKandasSummary();
    expect(kandas).toHaveLength(7);
    expect(kandas.map((k) => k.sargaCount)).toEqual([77, 119, 75, 65, 68, 125, 111]);
    expect(kandas.reduce((s, k) => s + k.sargaCount, 0)).toBe(640);
    expect(kandas.reduce((s, k) => s + k.shlokaCount, 0)).toBe(22869);
  });

  it("loads every available Sarga for all 7 Kandas without capping", () => {
    const kandas = getSevenKandasSummary();
    for (const k of kandas) {
      const res = getKandaSargas(k.slug);
      expect(res).not.toBeNull();
      expect(res!.sargas.length).toBe(k.sargaCount);
      expect(res!.sargas.reduce((s, x) => s + x.shlokaCount, 0)).toBe(k.shlokaCount);
    }
  });

  it("preserves exact original Sanskrit text and source order across all 7 Kandas", () => {
    const files = [
      "1_balakanda.json",
      "2_ayodhyakanda.json",
      "3_aranyakanda.json",
      "4_kishkindhakanda.json",
      "5_sundarakanda.json",
      "6_yudhhakanda.json",
      "7_uttarakanda.json",
    ];
    files.forEach((f, idx) => {
      const kNum = idx + 1;
      const raw = JSON.parse(
        fs.readFileSync(path.join(process.cwd(), "data", "ValmikiRamayana", f), "utf-8")
      );
      const firstSarg = Number(raw[0].sarg);
      const rawFirstSarg = raw.filter((r: any) => Number(r.sarg) === firstSarg);
      const detail = getSargaDetail(kNum, firstSarg);
      expect(detail).not.toBeNull();
      expect(detail!.shlokas.length).toBe(rawFirstSarg.length);
      detail!.shlokas.forEach((sh, i) => {
        expect(sh.shlokaNumber).toBe(Number(rawFirstSarg[i].shloka));
        expect(sh.originalSanskrit).toBe(rawFirstSarg[i].text);
      });
    });
  });

  it("maps verified EN/TE translations strictly by coordinate and discloses unavailable translations honestly", () => {
    const s13 = getSargaDetail("sundara-kanda", 13);
    expect(s13).not.toBeNull();
    const v52 = s13!.shlokas.find((s) => s.shlokaNumber === 52);
    expect(v52).toBeDefined();
    expect(v52!.englishAvailable).toBe(true);
    expect(v52!.teluguAvailable).toBe(true);
    expect(v52!.englishTranslation).not.toContain("unavailable");
    expect(v52!.teluguTranslation).not.toContain("unavailable");

    const b1 = getSargaDetail("bala-kanda", 1);
    const v2 = b1!.shlokas.find((s) => s.shlokaNumber === 2);
    expect(v2).toBeDefined();
    expect(v2!.englishAvailable).toBe(false);
    expect(v2!.teluguAvailable).toBe(false);
    expect(v2!.englishTranslation).toBe("English translation unavailable in the local source.");
    expect(v2!.teluguTranslation).toBe("Telugu translation unavailable in the local source.");
  });

  it("computes prevSarga and nextSarga boundaries accurately", () => {
    const first = getSargaDetail("sundara-kanda", 1);
    expect(first!.prevSarga).toBeNull();
    expect(first!.nextSarga).toBe(2);

    const mid = getSargaDetail("sundara-kanda", 13);
    expect(mid!.prevSarga).toBe(12);
    expect(mid!.nextSarga).toBe(14);
  });

  it("serves dynamic Kanda, Sarga, and Shloka data via GET /api/kandas", async () => {
    const rAll = await kandasGet(new NextRequest("http://localhost:3000/api/kandas?stats=true"));
    expect(rAll.status).toBe(200);
    const jAll = await rAll.json();
    expect(jAll.totalSargas).toBe(640);
    expect(jAll.totalShlokas).toBe(22869);

    const rSarga = await kandasGet(new NextRequest("http://localhost:3000/api/kandas?kanda=sundara-kanda&sarga=13"));
    expect(rSarga.status).toBe(200);
    const jSarga = await rSarga.json();
    expect(jSarga.kanda.name).toBe("Sundara Kanda");
    expect(jSarga.shlokas.length).toBeGreaterThan(50);

    const stats = getCorpusCoverageStats();
    console.log("CORPUS_COVERAGE_STATS:", JSON.stringify({
      dataDirectory: stats.dataDirectory,
      totalSargas: stats.totalSargas,
      totalShlokas: stats.totalShlokas,
      sanskritAvailableCount: stats.sanskritAvailableCount,
      englishAvailableCount: stats.englishAvailableCount,
      teluguAvailableCount: stats.teluguAvailableCount,
    }));
  });
});
