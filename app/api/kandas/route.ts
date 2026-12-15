import { NextRequest, NextResponse } from "next/server";
import {
  getSevenKandasSummary,
  getKandaSargas,
  getSargaDetail,
  getCorpusCoverageStats,
} from "@/lib/corpus/kanda-explorer";
import { checkRateLimit, createTraceId, getClientKey } from "@/lib/security/api-guard";

export async function GET(req: NextRequest) {
  const traceId = createTraceId();
  const rl = checkRateLimit(`kandas:${getClientKey(req.headers)}`);
  if (!rl.allowed) {
    return NextResponse.json({ success: false, error: "Rate limit exceeded.", traceId }, { status: 429 });
  }

  try {
    const sp = req.nextUrl.searchParams;
    const kandaParam = sp.get("kanda");
    const sargaParam = sp.get("sarga");
    const includeStats = sp.get("stats") === "true";

    if (!kandaParam) {
      if (includeStats) {
        return NextResponse.json({ success: true, ...getCorpusCoverageStats(), traceId });
      }
      return NextResponse.json({ success: true, kandas: getSevenKandasSummary(), traceId });
    }

    if (!sargaParam) {
      const kandaData = getKandaSargas(kandaParam);
      if (!kandaData) {
        return NextResponse.json({ success: false, error: "Kanda not found.", traceId }, { status: 404 });
      }
      return NextResponse.json({ success: true, ...kandaData, traceId });
    }

    const sargaNum = Number(sargaParam);
    if (!Number.isInteger(sargaNum) || sargaNum < 1) {
      return NextResponse.json({ success: false, error: "Invalid Sarga number.", traceId }, { status: 400 });
    }

    const detail = getSargaDetail(kandaParam, sargaNum);
    if (!detail) {
      return NextResponse.json(
        { success: false, error: `Sarga ${sargaNum} not found in the selected Kanda.`, traceId },
        { status: 404 }
      );
    }

    return NextResponse.json({ success: true, ...detail, traceId });
  } catch (err) {
    console.error(`[${traceId}] /api/kandas error:`, err);
    return NextResponse.json({ success: false, error: "Internal server error.", traceId }, { status: 500 });
  }
}
