import { NextRequest, NextResponse } from "next/server";
import {
  getDailyInspiration,
  getPreviousInspirations,
  getVerifiedDailyEntries,
  toLocalDateKey,
} from "@/lib/daily/daily-inspiration";
import { checkRateLimit, createTraceId, getClientKey } from "@/lib/security/api-guard";

export async function GET(req: NextRequest) {
  const traceId = createTraceId();
  const rl = checkRateLimit(`daily:${getClientKey(req.headers)}`);
  if (!rl.allowed) {
    return NextResponse.json(
      { success: false, error: "Rate limit exceeded.", traceId },
      { status: 429 }
    );
  }

  try {
    const sp = req.nextUrl.searchParams;
    const rawDate = sp.get("date");
    const rawLimit = sp.get("limit");

    if (rawDate && !/^\d{4}-\d{2}-\d{2}$/.test(rawDate.trim())) {
      return NextResponse.json(
        { success: false, error: "Invalid date parameter. Expected YYYY-MM-DD.", traceId },
        { status: 400 }
      );
    }

    const dateKey = rawDate ? rawDate.trim() : toLocalDateKey(new Date());
    const limit = rawLimit ? Math.max(1, Math.min(Number(rawLimit) || 4, 30)) : 4;

    const entry = getDailyInspiration(dateKey);
    const previous = getPreviousInspirations(dateKey, limit);
    const totalVerifiedEntries = getVerifiedDailyEntries().length;

    return NextResponse.json({
      success: true,
      dateKey,
      entry,
      previous,
      totalVerifiedEntries,
      traceId,
    });
  } catch (err) {
    console.error(`[${traceId}] /api/daily-inspiration error:`, err);
    return NextResponse.json(
      { success: false, error: "Internal server error.", traceId },
      { status: 500 }
    );
  }
}
