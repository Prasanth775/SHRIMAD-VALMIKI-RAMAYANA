import type { DailyInspirationEntry } from "./daily-date";
import type { HybridTranslationRecord } from "../translation/shloka-cache";

export interface ShareTextOptions {
  language?: "en" | "te";
  syncedTranslationText?: string;
  syncedTranslation?: HybridTranslationRecord | null;
}

export interface ResolvedExportCardContent {
  language: "en" | "te";
  headerBanner: string;
  brandTitle: string;
  translationHeading: string;
  translationText: string;
  translationAvailable: boolean;
  translationStatus: "approved" | "generated" | "pending_review" | "partial" | "unavailable";
  dailyWisdom: string;
  practicalHeading: string;
  practicalApplication: string;
  practicalAvailable: boolean;
  footerText: string;
}

export function resolveExportCardContent(
  entry: DailyInspirationEntry,
  options: ShareTextOptions = {}
): ResolvedExportCardContent {
  const lang: "en" | "te" = options.language === "te" ? "te" : "en";
  const synced = options.syncedTranslation;

  if (lang === "te") {
    let translationAvailable = false;
    let translationStatus: ResolvedExportCardContent["translationStatus"] = "unavailable";
    let translationText = "తెలుగు అనువాదం అందుబాటులో లేదు.";

    if (synced) {
      const syncedText = (synced.translationText || "").trim();
      if (synced.status !== "unavailable" && synced.status !== "partial" && syncedText) {
        translationAvailable = true;
        translationStatus = synced.status;
        translationText = syncedText;
      } else if (synced.status === "partial") {
        translationAvailable = false;
        translationStatus = "partial";
        translationText = "పూర్తి తెలుగు వాక్య అనువాదం అందుబాటులో లేదు.";
      }
    } else if (options.syncedTranslationText?.trim()) {
      translationAvailable = true;
      translationStatus = "approved";
      translationText = options.syncedTranslationText.trim();
    } else if (entry.teluguAvailable && entry.teluguTranslation?.trim()) {
      translationAvailable = true;
      translationStatus = "approved";
      translationText = entry.teluguTranslation.trim();
    }

    const statusSuffix =
      translationStatus === "generated"
        ? " (స్థానికంగా రూపొందించబడినది)"
        : translationStatus === "pending_review"
          ? " (సమీక్షలో ఉంది)"
          : translationStatus === "partial"
            ? " (పాక్షిక అనువాదం)"
            : "";

    const tePractical = entry.teluguGuidance?.practicalApplication?.trim() || "";

    return {
      language: "te",
      headerBanner: "ॐ  రామాయణ నిత్య ప్రేరణ  ·  దైనందిన స్ఫూర్తి",
      brandTitle: "శ్రీమద్ వాల్మీకి రామాయణం",
      translationHeading: `తెలుగు అనువాదం${statusSuffix}`,
      translationText,
      translationAvailable,
      translationStatus,
      dailyWisdom: entry.teluguGuidance?.dailyWisdom?.trim() || "",
      practicalHeading: "నేటి జీవిత పాఠం",
      practicalApplication:
        tePractical ||
        "ఈ రోజు జీవిత పాఠానికి తెలుగు అనువాదం స్థానికంగా అందుబాటులో లేదు.",
      practicalAvailable: Boolean(tePractical),
      footerText: "శ్రీమద్ వాల్మీకి రామాయణ GPT  ·  ధృవీకరించబడిన స్థానిక గ్రంథావళి",
    };
  }

  let translationAvailable = false;
  let translationStatus: ResolvedExportCardContent["translationStatus"] = "unavailable";
  let translationText = "Translation Unavailable";

  if (synced) {
    const syncedText = (synced.translationText || "").trim();
    if (synced.status !== "unavailable" && synced.status !== "partial" && syncedText) {
      translationAvailable = true;
      translationStatus = synced.status;
      translationText = syncedText;
    } else if (synced.status === "partial") {
      translationAvailable = false;
      translationStatus = "partial";
      translationText = "Complete English sentence translation unavailable.";
    }
  } else if (options.syncedTranslationText?.trim()) {
    translationAvailable = true;
    translationStatus = "approved";
    translationText = options.syncedTranslationText.trim();
  } else if (entry.englishAvailable && entry.englishTranslation?.trim()) {
    translationAvailable = true;
    translationStatus = "approved";
    translationText = entry.englishTranslation.trim();
  }

  const statusSuffix =
    translationStatus === "generated"
      ? " (GENERATED)"
      : translationStatus === "pending_review"
        ? " (PENDING REVIEW)"
        : translationStatus === "partial"
          ? " (PARTIAL)"
          : "";

  const enPractical = entry.practicalApplication?.trim() || "";

  return {
    language: "en",
    headerBanner: "ॐ  RAMAYANA NITYA PRERANA  ·  DAILY INSPIRATION",
    brandTitle: "Shrimad Valmiki Ramayana",
    translationHeading: `TRANSLATION${statusSuffix}`,
    translationText,
    translationAvailable,
    translationStatus,
    dailyWisdom: entry.dailyWisdom || "",
    practicalHeading: "TODAY'S LIFE LESSON",
    practicalApplication: enPractical || "Practical life lesson is unavailable.",
    practicalAvailable: Boolean(enPractical),
    footerText: "Shrimad Valmiki Ramayana GPT  ·  Verified Local Seven-Kanda Corpus",
  };
}

export function buildShareText(
  entry: DailyInspirationEntry,
  options: ShareTextOptions = {}
): string {
  const resolved = resolveExportCardContent(entry, options);
  const parts: string[] = [
    `🪷 Shrimad Valmiki Ramayana GPT — Ramayana Nitya Prerana`,
    `${entry.referenceLabel} · ${entry.displayDate}`,
    ``,
    `📜 Sanskrit Shloka:`,
    entry.originalSanskrit,
    ``,
    `🔤 Transliteration (IAST):`,
    entry.transliteration,
  ];

  if (resolved.language === "te") {
    parts.push(``, `📖 ${resolved.translationHeading}:`, resolved.translationText);
    if (resolved.dailyWisdom) {
      parts.push(``, `✨ దైనందిన జ్ఞానం (Daily Wisdom):`, resolved.dailyWisdom);
    }
    parts.push(``, `🌿 ${resolved.practicalHeading}:`, resolved.practicalApplication);
  } else {
    parts.push(``, `📖 English Translation:`, resolved.translationText);
    if (entry.teluguAvailable) {
      parts.push(``, `📖 Telugu Translation:`, entry.teluguTranslation);
    }
    if (resolved.dailyWisdom) {
      parts.push(``, `✨ Daily Wisdom:`, resolved.dailyWisdom);
    }
    parts.push(``, `🌿 ${resolved.practicalHeading}:`, resolved.practicalApplication);
  }

  parts.push(``, `— Shrimad Valmiki Ramayana GPT`);

  return parts.join("\n");
}

function wrapLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const paragraphs = (text || "").split(/\r?\n/);
  const lines: string[] = [];
  for (const para of paragraphs) {
    const words = para.trim().split(/\s+/).filter(Boolean);
    if (words.length === 0) continue;
    let current = words[0];
    for (let i = 1; i < words.length; i++) {
      const test = `${current} ${words[i]}`;
      if (ctx.measureText(test).width <= maxWidth) {
        current = test;
      } else {
        lines.push(current);
        current = words[i];
      }
    }
    lines.push(current);
  }
  return lines;
}

function wrapParagraphs(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[][] {
  const paragraphs = (text || "")
    .split(/\r?\n\r?\n/)
    .map((p) => p.trim())
    .filter(Boolean);
  return paragraphs.map((p) => wrapLines(ctx, p, maxWidth));
}

/**
 * Renders a standalone ivory & antique-gold Ramayana Daily Inspiration card
 * onto an HTML5 canvas (no sidebar, navigation, or action buttons) and returns a PNG data URL.
 * Dynamically sizes canvas height so expanded Practical Life Lessons never clip.
 */
export function renderInspirationCardToPng(
  entry: DailyInspirationEntry,
  options: ShareTextOptions = {}
): string {
  const resolved = resolveExportCardContent(entry, options);
  const isTelugu = resolved.language === "te";
  const bodyFontFamily = isTelugu
    ? "'Noto Sans Telugu', 'Nirmala UI', 'Gautami', 'Segoe UI', Georgia, serif"
    : "Georgia, serif";

  const width = 1200;
  const paddingX = 96;
  const contentWidth = width - paddingX * 2;

  const measureCanvas = document.createElement("canvas");
  measureCanvas.width = width;
  measureCanvas.height = 100;
  const mctx = measureCanvas.getContext("2d");
  if (!mctx) {
    throw new Error("Canvas 2D context unavailable.");
  }

  // Pre-measure wrapped lines to compute exact card height
  mctx.font = "600 32px 'Noto Serif Devanagari', Georgia, serif";
  const sanskritLines = wrapLines(mctx, entry.originalSanskrit, contentWidth - 40);

  mctx.font = "italic 23px Georgia, serif";
  const iastLines = wrapLines(mctx, entry.transliteration, contentWidth - 40);

  mctx.font = `400 22px ${bodyFontFamily}`;
  const transLines = wrapLines(mctx, resolved.translationText, contentWidth);

  mctx.font = `400 21px ${bodyFontFamily}`;
  const lessonParagraphs = wrapParagraphs(
    mctx,
    resolved.practicalApplication,
    contentWidth - 48
  );
  const totalLessonLines = lessonParagraphs.reduce((sum, p) => sum + p.length, 0);
  const paragraphGaps = Math.max(0, lessonParagraphs.length - 1) * 14;

  const sktBoxH = sanskritLines.length * 46 + iastLines.length * 34 + 68;
  const transSectionH = 30 + transLines.length * 32 + 28;
  const lessonBoxH = 68 + totalLessonLines * 31 + paragraphGaps + 28;

  const startY = 96 + 34 + 32 + 42 + 46;
  const contentBottomY = startY + sktBoxH + 40 + transSectionH + lessonBoxH;
  const totalHeight = Math.max(1060, contentBottomY + 110);

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = totalHeight;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("Canvas 2D context unavailable.");
  }

  // Ivory / Pearl background gradient
  const grad = ctx.createLinearGradient(0, 0, 0, totalHeight);
  grad.addColorStop(0, "#FFFDF7");
  grad.addColorStop(0.5, "#FCF8EE");
  grad.addColorStop(1, "#FAF5E9");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, totalHeight);

  // Outer & inner antique-gold borders
  ctx.strokeStyle = "#B89550";
  ctx.lineWidth = 4;
  ctx.strokeRect(28, 28, width - 56, totalHeight - 56);
  ctx.strokeStyle = "rgba(184, 149, 80, 0.45)";
  ctx.lineWidth = 1.5;
  ctx.strokeRect(42, 42, width - 84, totalHeight - 84);

  let y = 96;

  // Brand header
  ctx.fillStyle = "#8C6A18";
  ctx.font = `700 20px ${bodyFontFamily}`;
  ctx.textAlign = "center";
  ctx.fillText(resolved.headerBanner, width / 2, y);
  y += 34;

  ctx.fillStyle = "#541215";
  ctx.font = `700 32px ${bodyFontFamily}`;
  ctx.fillText(resolved.brandTitle, width / 2, y);
  y += 32;

  ctx.fillStyle = "#7A5B1A";
  ctx.font = "400 20px Georgia, serif";
  ctx.fillText(entry.displayDate, width / 2, y);
  y += 42;

  // Reference pill
  ctx.fillStyle = "#FAF5E9";
  ctx.strokeStyle = "#B89550";
  ctx.lineWidth = 1.5;
  const pillW = Math.min(contentWidth, 640);
  ctx.fillRect((width - pillW) / 2, y - 28, pillW, 42);
  ctx.strokeRect((width - pillW) / 2, y - 28, pillW, 42);
  ctx.fillStyle = "#541215";
  ctx.font = "700 19px Georgia, serif";
  ctx.fillText(entry.referenceLabel, width / 2, y);
  y += 46;

  // Sanskrit box
  ctx.fillStyle = "#FFFFFF";
  ctx.strokeStyle = "rgba(184, 149, 80, 0.45)";
  ctx.fillRect(paddingX, y, contentWidth, sktBoxH);
  ctx.strokeRect(paddingX, y, contentWidth, sktBoxH);

  let sy = y + 48;
  ctx.fillStyle = "#3D0E10";
  ctx.font = "600 30px 'Noto Serif Devanagari', Georgia, serif";
  for (const line of sanskritLines) {
    ctx.fillText(line, width / 2, sy);
    sy += 46;
  }
  sy += 12;
  ctx.fillStyle = "#8C6A18";
  ctx.font = "italic 22px Georgia, serif";
  for (const line of iastLines) {
    ctx.fillText(line, width / 2, sy);
    sy += 34;
  }
  y += sktBoxH + 40;

  // Left-aligned sections
  ctx.textAlign = "left";

  // Translation
  ctx.fillStyle = "#8C6A18";
  ctx.font = `700 18px ${bodyFontFamily}`;
  ctx.fillText(resolved.translationHeading, paddingX, y);
  y += 30;
  ctx.fillStyle = resolved.translationAvailable ? "#2B0608" : "#7A5B1A";
  ctx.font = `400 22px ${bodyFontFamily}`;
  for (const line of transLines) {
    ctx.fillText(line, paddingX, y);
    y += 32;
  }
  y += 28;

  // Today's Life Lesson box (always rendered in both English and Telugu)
  ctx.fillStyle = "#FAF5E9";
  ctx.strokeStyle = "rgba(184, 149, 80, 0.5)";
  ctx.fillRect(paddingX, y, contentWidth, lessonBoxH);
  ctx.strokeRect(paddingX, y, contentWidth, lessonBoxH);

  let ly = y + 36;
  ctx.fillStyle = "#8C6A18";
  ctx.font = `700 18px ${bodyFontFamily}`;
  ctx.fillText(resolved.practicalHeading, paddingX + 24, ly);
  ly += 34;
  ctx.fillStyle = resolved.practicalAvailable ? "#541215" : "#7A5B1A";
  ctx.font = `400 21px ${bodyFontFamily}`;
  lessonParagraphs.forEach((paraLines, pIdx) => {
    for (const line of paraLines) {
      ctx.fillText(line, paddingX + 24, ly);
      ly += 31;
    }
    if (pIdx < lessonParagraphs.length - 1) {
      ly += 14;
    }
  });

  // Footer
  ctx.textAlign = "center";
  ctx.fillStyle = "#8C6A18";
  ctx.font = `600 18px ${bodyFontFamily}`;
  ctx.fillText(resolved.footerText, width / 2, totalHeight - 58);

  return canvas.toDataURL("image/png");
}
