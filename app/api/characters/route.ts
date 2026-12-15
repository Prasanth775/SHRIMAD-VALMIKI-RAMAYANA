import { NextRequest, NextResponse } from "next/server";
import {
  buildCharacterIntelligence,
  listAllCharactersIntelligence,
} from "@/lib/knowledge/character-intelligence";
import { checkRateLimit, createTraceId, getClientKey, sanitizeTextInput } from "@/lib/security/api-guard";

export async function GET(req: NextRequest) {
  const traceId = createTraceId();
  const rl = checkRateLimit(`chars:${getClientKey(req.headers)}`);
  if (!rl.allowed) {
    return NextResponse.json({ success: false, error: "Rate limit exceeded.", traceId }, { status: 429 });
  }

  try {
    const nameParam = sanitizeTextInput(req.nextUrl.searchParams.get("name") || "", 100);
    if (nameParam) {
      const profile = buildCharacterIntelligence(nameParam);
      if (!profile) {
        return NextResponse.json(
          { success: false, error: "Character not found in verified Valmiki Ramayana index.", traceId },
          { status: 404 }
        );
      }
      return NextResponse.json({ success: true, character: profile, traceId });
    }

    const characters = listAllCharactersIntelligence().map((c) => ({
      characterId: c.characterId,
      name: c.name,
      sanskritName: c.sanskritName,
      role: c.role,
      kandaPresence: c.kandaPresence,
      familyCount: c.familyRelationships.length,
      allianceCount: c.alliances.length,
      conflictCount: c.conflicts.length,
      eventCount: c.relatedEvents.length,
    }));

    return NextResponse.json({ success: true, characters, total: characters.length, traceId });
  } catch (err) {
    console.error(`[${traceId}] /api/characters error:`, err);
    return NextResponse.json({ success: false, error: "Internal server error.", traceId }, { status: 500 });
  }
}
