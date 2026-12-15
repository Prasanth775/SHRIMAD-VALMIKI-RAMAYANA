import { describe, it, expect } from "vitest";
import fs from "fs";
import path from "path";
import { NextRequest } from "next/server";
import {
  getCorpusCoverageStats,
  getSevenKandasSummary,
  getKandaSargas,
  getSargaDetail,
} from "../lib/corpus/kanda-explorer";
import { GET as kandasGet } from "../app/api/kandas/route";
import { searchCorpusByKeywords } from "../lib/nlp/corpus-search";
import { getCorpusData } from "../lib/grounding/source-verifier";

const EXPECTED_KANDAS = [
  { num: 1, file: "1_balakanda.json", sargas: 77, shlokas: 2265 },
  { num: 2, file: "2_ayodhyakanda.json", sargas: 119, shlokas: 4307 },
  { num: 3, file: "3_aranyakanda.json", sargas: 75, shlokas: 2482 },
  { num: 4, file: "4_kishkindhakanda.json", sargas: 65, shlokas: 2369 },
  { num: 5, file: "5_sundarakanda.json", sargas: 68, shlokas: 2810 },
  { num: 6, file: "6_yudhhakanda.json", sargas: 125, shlokas: 5173 },
  { num: 7, file: "7_uttarakanda.json", sargas: 111, shlokas: 3463 },
];

describe("Strict Exact Kanda, Sarga, and Shloka Counts (640 Sargas / 22,869 Shlokas)", () => {
  it("matches exact baseline Sarga and Shloka record counts for all 7 Kandas", () => {
    const stats = getCorpusCoverageStats();
    const summary = getSevenKandasSummary();

    expect(stats.totalSargas).toBe(640);
    expect(stats.totalShlokas).toBe(22869);
    expect(summary).toHaveLength(7);

    for (const exp of EXPECTED_KANDAS) {
      const merged = getCorpusData(exp.file);
      const mergedDistinctSargas = new Set(merged.map((r) => Number(r.sarg)));
      expect(mergedDistinctSargas.size).toBe(exp.sargas);
      expect(merged.length).toBe(exp.shlokas);

      const kMeta = summary.find((k) => k.kandaNumber === exp.num)!;
      expect(kMeta.sargaCount).toBe(exp.sargas);
      expect(kMeta.shlokaCount).toBe(exp.shlokas);
    }
  });

  it("verifies every single one of the 640 Sargas loads the exact number of records displayed", () => {
    let totalSargasChecked = 0;
    let totalShlokaRecordsLoaded = 0;

    for (const exp of EXPECTED_KANDAS) {
      const kData = getKandaSargas(exp.num)!;
      expect(kData.sargas).toHaveLength(exp.sargas);

      for (const s of kData.sargas) {
        totalSargasChecked++;
        const detail = getSargaDetail(exp.num, s.sargaNumber);
        expect(detail).not.toBeNull();
        expect(detail!.shlokas.length).toBe(s.shlokaCount);
        totalShlokaRecordsLoaded += detail!.shlokas.length;
      }
    }

    expect(totalSargasChecked).toBe(640);
    expect(totalShlokaRecordsLoaded).toBe(22869);
  });

  it("counts duplicate Shloka numbers as separate source records (e.g., Aranya Kanda Sarga 34)", () => {
    const aranyaSargas = getKandaSargas("aranya-kanda")!;
    const s34Summary = aranyaSargas.sargas.find((s) => s.sargaNumber === 34)!;
    const s34Detail = getSargaDetail("aranya-kanda", 34)!;

    const distinctNums = new Set(s34Detail.shlokas.map((s) => s.shlokaNumber));
    expect(s34Detail.shlokas.length).toBeGreaterThan(distinctNums.size);
    expect(s34Summary.shlokaCount).toBe(s34Detail.shlokas.length);
  });

  it("ensures /api/kandas counts match centralized UI counts across all 7 Kandas", async () => {
    const stats = getCorpusCoverageStats();
    const apiRes = await kandasGet(new NextRequest("http://localhost:3000/api/kandas?stats=true"));
    expect(apiRes.status).toBe(200);
    const apiJson = await apiRes.json();

    expect(apiJson.totalSargas).toBe(stats.totalSargas);
    expect(apiJson.totalShlokas).toBe(stats.totalShlokas);
    expect(apiJson.kandas).toEqual(stats.kandas);
  });

  it("verifies SargaExplorerClient pagination does not alter total Sarga count", () => {
    const src = fs.readFileSync(
      path.join(process.cwd(), "components", "SargaExplorerClient.tsx"),
      "utf-8"
    );
    // Total comes from filtered.length (all Sargas), never visible.length alone
    expect(src).toContain("total: filtered.length");
    expect(src).toContain("count: filtered.length");
  });

  it("restores Bala Kanda Sargas 70-72 (43, 24, 25 Shlokas), continuous 1-77, prev/next nav, search, and removes missing-source notice", async () => {
    const bala = getKandaSargas("bala-kanda");
    expect(bala).not.toBeNull();
    expect(bala!.kanda.sargaCount).toBe(77);
    expect(bala!.kanda.shlokaCount).toBe(2265);

    const nums = bala!.sargas.map((s) => s.sargaNumber);
    expect(nums).toHaveLength(77);
    expect(nums).toEqual(Array.from({ length: 77 }, (_, i) => i + 1));

    const d70 = getSargaDetail("bala-kanda", 70)!;
    const d71 = getSargaDetail("bala-kanda", 71)!;
    const d72 = getSargaDetail("bala-kanda", 72)!;
    const d73 = getSargaDetail("bala-kanda", 73)!;

    expect(d70.shlokas).toHaveLength(43);
    expect(d70.prevSarga).toBe(69);
    expect(d70.nextSarga).toBe(71);

    expect(d71.shlokas).toHaveLength(24);
    expect(d71.prevSarga).toBe(70);
    expect(d71.nextSarga).toBe(72);

    expect(d72.shlokas).toHaveLength(25);
    expect(d72.prevSarga).toBe(71);
    expect(d72.nextSarga).toBe(73);

    expect(d73.shlokas).toHaveLength(40);
    expect(d73.prevSarga).toBe(72);
    expect(d73.nextSarga).toBe(74);

    // No duplicate Shloka IDs in restored Sargas 70-72
    const restoredIds = new Set<string>();
    for (const d of [d70, d71, d72]) {
      for (const v of d.shlokas) {
        const id = `${d.kanda.kandaNumber}.${d.sargaNumber}.${v.shlokaNumber}`;
        expect(restoredIds.has(id)).toBe(false);
        restoredIds.add(id);
      }
    }
    expect(restoredIds.size).toBe(92);

    // Search retrieves newly added Shlokas
    const searchHits = searchCorpusByKeywords(["शतानन्दं", "पुरोहितम्"], 10, "Bala Kanda");
    expect(searchHits.some((h) => h.sarga === 70 && h.shloka === 1)).toBe(true);

    // Missing-source notice removed from Bala Kanda Sarga Explorer page
    const pageSrc = fs.readFileSync(
      path.join(process.cwd(), "app", "kandas", "[kanda]", "page.tsx"),
      "utf-8"
    );
    expect(pageSrc).not.toContain("Sargas 70, 71, and 72 are absent");
  });

  it("includes Bala Kanda Sarga 73 (40 Shlokas) in /api/kandas, page data, Sarga detail, and SargaExplorerClient", async () => {
    const apiRes = await kandasGet(new NextRequest("http://localhost:3000/api/kandas?kanda=bala-kanda"));
    expect(apiRes.status).toBe(200);
    const apiJson = await apiRes.json();
    const api73 = apiJson.sargas.find((s: { sargaNumber: number }) => s.sargaNumber === 73);
    expect(api73).toEqual({
      kandaNumber: 1,
      kandaName: "Bala Kanda",
      kandaSlug: "bala-kanda",
      sargaNumber: 73,
      title: null,
      shlokaCount: 40,
    });

    const detail73 = getSargaDetail("bala-kanda", 73);
    expect(detail73).not.toBeNull();
    expect(detail73!.shlokas).toHaveLength(40);
    expect(detail73!.prevSarga).toBe(72);
    expect(detail73!.nextSarga).toBe(74);

    const clientSrc = fs.readFileSync(
      path.join(process.cwd(), "components", "SargaExplorerClient.tsx"),
      "utf-8"
    );
    expect(clientSrc).toContain("useState(true)"); // showAll defaults to true so all 74 Sargas render
    expect(clientSrc).toContain("href={`/kandas/${kanda.slug}/${s.sargaNumber}`}");
    expect(clientSrc).toContain('t("kandas.sargaTitle", { num: s.sargaNumber })');
  });

  it("restores Aranya Kanda Sarga 24 (35 Shlokas) so all 75 Sargas (1-75) are accessible via API, UI, and search", async () => {
    const aranya = getKandaSargas("aranya-kanda");
    expect(aranya).not.toBeNull();
    expect(aranya!.kanda.sargaCount).toBe(75);
    expect(aranya!.kanda.shlokaCount).toBe(2482);

    const nums = aranya!.sargas.map((s) => s.sargaNumber);
    expect(nums).toHaveLength(75);
    expect(nums).toEqual(Array.from({ length: 75 }, (_, i) => i + 1));
    expect(new Set(nums).size).toBe(75);

    const apiRes = await kandasGet(new NextRequest("http://localhost:3000/api/kandas?kanda=aranya-kanda"));
    expect(apiRes.status).toBe(200);
    const apiJson = await apiRes.json();
    expect(apiJson.kanda.sargaCount).toBe(75);
    expect(apiJson.sargas).toHaveLength(75);
    const api24 = apiJson.sargas.find((s: { sargaNumber: number }) => s.sargaNumber === 24);
    expect(api24.shlokaCount).toBe(35);

    const d24 = getSargaDetail("aranya-kanda", 24)!;
    expect(d24.shlokas).toHaveLength(35);
    expect(d24.prevSarga).toBe(23);
    expect(d24.nextSarga).toBe(25);

    const searchHits = searchCorpusByKeywords(["औत्पातिकान्", "भ्रात्रा"], 10, "Aranya Kanda");
    expect(searchHits.some((h) => h.sarga === 24 && h.shloka === 1)).toBe(true);
  });
});
