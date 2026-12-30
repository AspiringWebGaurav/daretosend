import { type NextRequest } from "next/server";

const BLOCKED_BOT_UA_PATTERNS = [
  /curl\//i,
  /wget\//i,
  /python-requests/i,
  /python-urllib/i,
  /scrapy/i,
  /go-http-client/i,
  /libwww-perl/i,
  /httpclient/i,
  /ahrefsbot/i,
  /semrushbot/i,
  /mj12bot/i,
  /dotbot/i,
  /bytespider/i,
  /petalbot/i,
];

export function getClientIp(req: NextRequest): string {
  return (
    req.headers.get("cf-connecting-ip")?.trim() ||
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    "unknown"
  );
}

/**
 * Lightweight zero-DB bot & cross-origin guard for public mutation endpoints.
 * Runs BEFORE any Firestore reads/writes to save quota and block automated spam.
 */
export function checkBotRequest(
  req: NextRequest,
  honeypotValue?: unknown
): { allowed: true } | { allowed: false; silentDrop: boolean; reason: string } {
  // Hidden honeypot field filled => almost certainly a bot; silent drop (0 DB writes)
  if (typeof honeypotValue === "string" && honeypotValue.trim().length > 0) {
    return { allowed: false, silentDrop: true, reason: "honeypot" };
  }

  // Block known automated scraper / scripting UAs on mutation routes
  const ua = req.headers.get("user-agent") || "";
  if (ua && BLOCKED_BOT_UA_PATTERNS.some((pattern) => pattern.test(ua))) {
    return { allowed: false, silentDrop: false, reason: "bot_user_agent" };
  }

  // Enforce same-origin when Origin header is present (prevents cross-site spam POSTs)
  const origin = req.headers.get("origin");
  if (origin) {
    try {
      const originHost = new URL(origin).host.toLowerCase();
      const requestHost = (
        req.headers.get("x-forwarded-host") ||
        req.headers.get("host") ||
        req.nextUrl.host
      ).toLowerCase();
      if (originHost && requestHost && originHost !== requestHost) {
        return { allowed: false, silentDrop: false, reason: "cross_origin" };
      }
    } catch {
      return { allowed: false, silentDrop: false, reason: "invalid_origin" };
    }
  }

  return { allowed: true };
}
