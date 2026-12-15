import { NextRequest, NextResponse } from "next/server";
import {
  lookupVerifiedShloka,
  listSargaShlokas,
} from "@/lib/grounding/shloka-verification-engine";
import {
  getShlokaTranslation,
  getSargaShlokaTranslations,
} from "@/lib/translation/shlokaTranslator";
import { resolveAvailableUILanguage } from "@/lib/i18n/languages";
import { checkRateLimit, createTraceId, getClientKey } from "@/lib/security/api-guard";

export async function GET(req: NextRequest) {
  const traceId = createTraceId();
  const rl = checkRateLimit(`shloka:${getClientKey(req.headers)}`);
  if (!rl.allowed) {
    return NextResponse.json({ success: false, error: "Rate limit exceeded.", traceId }, { status: 429 });
  }

  try {
    const sp = req.nextUrl.searchParams;
    const kanda = Number(sp.get("kanda") || "1");
    const sarga = Number(sp.get("sarga") || "1");
    const shlokaParam = sp.get("shloka");
    const langParam = sp.get("lang");
    const resolvedLang = resolveAvailableUILanguage(langParam);

    if (!Number.isInteger(kanda) || kanda < 1 || kanda > 7 || !Number.isInteger(sarga) || sarga < 1) {
      return NextResponse.json(
        { success: false, error: "Kanda must be 1–7 and Sarga must be a positive integer.", traceId },
        { status: 400 }
      );
    }

    if (shlokaParam !== null && shlokaParam !== "") {
      const shlokaNum = Number(shlokaParam);
      if (!Number.isInteger(shlokaNum) || shlokaNum < 1) {
        return NextResponse.json({ success: false, error: "Invalid shloka number.", traceId }, { status: 400 });
      }
      const record = lookupVerifiedShloka(kanda, sarga, shlokaNum);
      if (!record) {
        return NextResponse.json(
          { success: false, error: `Shloka ${kanda}.${sarga}.${shlokaNum} not found in the 7 Kanda JSONs.`, traceId },
          { status: 404 }
        );
      }
      const localizedTranslation = getShlokaTranslation(kanda, sarga, shlokaNum, resolvedLang);
      return NextResponse.json({
        success: true,
        shloka: record,
        language: resolvedLang,
        localizedTranslation,
        traceId,
      });
    }

    const shlokas = listSargaShlokas(kanda, sarga);
    const translations = getSargaShlokaTranslations(kanda, sarga, resolvedLang);
    return NextResponse.json({
      success: true,
      kanda,
      sarga,
      language: resolvedLang,
      shlokas,
      translations,
      total: shlokas.length,
      traceId,
    });
  } catch (err) {
    console.error(`[${traceId}] /api/shlokas error:`, err);
    return NextResponse.json({ success: false, error: "Internal server error.", traceId }, { status: 500 });
  }
}
