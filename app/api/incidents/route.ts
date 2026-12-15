import { NextRequest, NextResponse } from "next/server";
import {
  getCompleteIncidentIndex,
  exploreByKanda,
  exploreBySarga,
  searchIncidentsAndStories,
  searchByCharacter,
  compareIncidents,
} from "@/lib/incidents/story-intelligence";
import { checkRateLimit, createTraceId, getClientKey, sanitizeTextInput } from "@/lib/security/api-guard";

export async function GET(req: NextRequest) {
  const traceId = createTraceId();
  const rl = checkRateLimit(`inc:${getClientKey(req.headers)}`);
  if (!rl.allowed) {
    return NextResponse.json({ success: false, error: "Rate limit exceeded.", traceId }, { status: 429 });
  }

  try {
    const sp = req.nextUrl.searchParams;
    const kanda = sanitizeTextInput(sp.get("kanda") || "", 60);
    const sargaStr = sanitizeTextInput(sp.get("sarga") || "", 10);
    const q = sanitizeTextInput(sp.get("q") || "", 200);
    const character = sanitizeTextInput(sp.get("character") || "", 80);
    const compareA = sanitizeTextInput(sp.get("compareA") || "", 40);
    const compareB = sanitizeTextInput(sp.get("compareB") || "", 40);

    if (compareA && compareB) {
      const comparison = compareIncidents(compareA, compareB);
      if (!comparison) {
        return NextResponse.json({ success: false, error: "One or both incident IDs not found.", traceId }, { status: 404 });
      }
      return NextResponse.json({ success: true, comparison, traceId });
    }

    if (kanda && sargaStr) {
      const sargaNum = Number(sargaStr);
      if (!Number.isInteger(sargaNum) || sargaNum <= 0) {
        return NextResponse.json({ success: false, error: "Invalid sarga number.", traceId }, { status: 400 });
      }
      const data = exploreBySarga(kanda, sargaNum);
      return NextResponse.json({ success: true, kanda, sarga: sargaNum, ...data, traceId });
    }

    if (q) {
      const incidents = searchIncidentsAndStories(q);
      return NextResponse.json({ success: true, incidents, total: incidents.length, traceId });
    }

    if (character) {
      const incidents = searchByCharacter(character);
      return NextResponse.json({ success: true, incidents, total: incidents.length, traceId });
    }

    if (kanda) {
      const incidents = exploreByKanda(kanda);
      return NextResponse.json({ success: true, incidents, total: incidents.length, traceId });
    }

    const incidents = getCompleteIncidentIndex();
    return NextResponse.json({ success: true, incidents, total: incidents.length, traceId });
  } catch (err) {
    console.error(`[${traceId}] /api/incidents error:`, err);
    return NextResponse.json({ success: false, error: "Internal server error.", traceId }, { status: 500 });
  }
}
