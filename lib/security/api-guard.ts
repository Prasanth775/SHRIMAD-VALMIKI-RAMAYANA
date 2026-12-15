/**
 * Phase 11 — Backend Security, Input Sanitization, Rate Limiting & Tracing Guard
 */

const rateBuckets = new Map<string, { count: number; resetAt: number }>();

export function sanitizeTextInput(raw: unknown, maxLen = 1500): string {
  if (typeof raw !== "string") return "";
  return raw
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "")
    .replace(/<[^>]*>/g, "")
    .trim()
    .slice(0, maxLen);
}

export function checkRateLimit(
  clientKey: string,
  limit = 120,
  windowMs = 60_000
): { allowed: boolean; remaining: number } {
  const now = Date.now();
  const entry = rateBuckets.get(clientKey);
  if (!entry || now > entry.resetAt) {
    rateBuckets.set(clientKey, { count: 1, resetAt: now + windowMs });
    return { allowed: true, remaining: limit - 1 };
  }
  if (entry.count >= limit) {
    return { allowed: false, remaining: 0 };
  }
  entry.count++;
  return { allowed: true, remaining: limit - entry.count };
}

export function getClientKey(headers: Headers): string {
  return (
    headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    headers.get("x-real-ip") ||
    "local-client"
  );
}

export function createTraceId(): string {
  return `rgpt_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}
