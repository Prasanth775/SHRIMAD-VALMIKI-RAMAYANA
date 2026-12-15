import { NextRequest, NextResponse } from "next/server";
import { checkRateLimit, createTraceId, getClientKey, sanitizeTextInput } from "@/lib/security/api-guard";

interface FeedbackRecord {
  id: string;
  rating: number;
  category: string;
  comment: string;
  createdAt: string;
}

const feedbackStore: FeedbackRecord[] = [];

export async function POST(req: NextRequest) {
  const traceId = createTraceId();
  const rl = checkRateLimit(`fb:${getClientKey(req.headers)}`, 30, 60_000);
  if (!rl.allowed) {
    return NextResponse.json({ success: false, error: "Rate limit exceeded.", traceId }, { status: 429 });
  }

  try {
    const body = await req.json().catch(() => null);
    if (!body || typeof body !== "object") {
      return NextResponse.json({ success: false, error: "Invalid JSON body.", traceId }, { status: 400 });
    }

    const rating = Number(body.rating);
    const category = sanitizeTextInput(body.category || "general", 50);
    const comment = sanitizeTextInput(body.comment || "", 1000);

    if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
      return NextResponse.json({ success: false, error: "Rating must be an integer between 1 and 5.", traceId }, { status: 400 });
    }
    if (!comment || comment.length < 3) {
      return NextResponse.json({ success: false, error: "Feedback comment must be at least 3 characters.", traceId }, { status: 400 });
    }

    const record: FeedbackRecord = {
      id: traceId,
      rating,
      category: category || "general",
      comment,
      createdAt: new Date().toISOString(),
    };
    feedbackStore.push(record);
    if (feedbackStore.length > 500) feedbackStore.shift();

    return NextResponse.json({ success: true, feedback: record, traceId }, { status: 201 });
  } catch (err) {
    console.error(`[${traceId}] /api/feedback error:`, err);
    return NextResponse.json({ success: false, error: "Internal server error.", traceId }, { status: 500 });
  }
}
