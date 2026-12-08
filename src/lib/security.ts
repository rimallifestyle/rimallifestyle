import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import connectToDatabase from "@/lib/mongodb";
import User from "@/models/User";
import crypto from "crypto";

/**
 * Escape special regex characters to prevent ReDoS / regex injection in MongoDB queries.
 */
export function escapeRegex(str: string): string {
  return str.replace(/[-[\]{}()*+?.,\\^$|#\s]/g, "\\$&");
}

/**
 * Cryptographically secure 6-digit numeric OTP code.
 */
export function generateSecureOTP(): string {
  return crypto.randomInt(100000, 1000000).toString();
}

/**
 * Verify that the incoming request belongs to an active, non-banned Admin user.
 */
export async function requireAdmin(): Promise<{
  isAdmin: boolean;
  email?: string;
  userId?: string;
}> {
  try {
    const session = await getServerSession(authOptions);
    if (!session || !session.user?.email) {
      return { isAdmin: false };
    }

    await connectToDatabase();
    const cleanEmail = session.user.email.trim();
    const user = await User.findOne({
      email: { $regex: new RegExp(`^${escapeRegex(cleanEmail)}$`, "i") },
    })
      .select("_id email role status")
      .lean();

    if (!user) return { isAdmin: false };
    if ((user as any).status === "banned") return { isAdmin: false };
    if (String((user as any).role || "").toLowerCase() !== "admin") {
      return { isAdmin: false };
    }

    return {
      isAdmin: true,
      email: (user as any).email,
      userId: (user as any)._id?.toString(),
    };
  } catch {
    return { isAdmin: false };
  }
}

/**
 * Extract best-effort client IP from Next.js Request headers for rate limiting.
 */
export function getClientIp(req: Request): string {
  // Prefer edge/proxy-verified single-IP headers before x-forwarded-for
  const cfIp = req.headers.get("cf-connecting-ip")?.trim();
  if (cfIp) return cfIp;

  const vercelIp = req.headers.get("x-vercel-forwarded-for")?.trim();
  if (vercelIp) return vercelIp.split(",")[0].trim() || "unknown";

  const realIp = req.headers.get("x-real-ip")?.trim();
  if (realIp) return realIp;

  const fwd = req.headers.get("x-forwarded-for");
  if (fwd) {
    // Use rightmost IP appended by the closest trusted proxy rather than client-spoofable leftmost IP
    const parts = fwd.split(",").map((p) => p.trim()).filter(Boolean);
    if (parts.length > 0) return parts[parts.length - 1];
  }
  return "unknown";
}

// Lightweight in-memory sliding-window rate limiter to mitigate abuse / DoS
const rateLimitStore = new Map<string, { count: number; resetAt: number }>();

export function checkRateLimit(
  key: string,
  maxRequests: number,
  windowMs: number
): { allowed: boolean; retryAfterSec: number } {
  const now = Date.now();

  // Periodic cleanup if store grows
  if (rateLimitStore.size > 5000) {
    rateLimitStore.forEach((v, k) => {
      if (v.resetAt <= now) rateLimitStore.delete(k);
    });
  }

  const existing = rateLimitStore.get(key);
  if (!existing || existing.resetAt <= now) {
    rateLimitStore.set(key, { count: 1, resetAt: now + windowMs });
    return { allowed: true, retryAfterSec: 0 };
  }

  if (existing.count >= maxRequests) {
    const retryAfterSec = Math.max(1, Math.ceil((existing.resetAt - now) / 1000));
    return { allowed: false, retryAfterSec };
  }

  existing.count += 1;
  return { allowed: true, retryAfterSec: 0 };
}

/**
 * Validate that an outbound URL is public HTTPS (prevents SSRF against localhost/private IPs).
 */
export function isSafePublicHttpsUrl(rawUrl?: string): boolean {
  if (!rawUrl || typeof rawUrl !== "string") return false;
  try {
    const parsed = new URL(rawUrl.trim());
    if (parsed.protocol !== "https:") return false;
    const host = parsed.hostname.toLowerCase();
    if (
      host === "localhost" ||
      host === "::1" ||
      host === "0.0.0.0" ||
      host.endsWith(".local") ||
      host.startsWith("127.") ||
      host.startsWith("10.") ||
      host.startsWith("169.254.") ||
      host.startsWith("192.168.") ||
      /^172\.(1[6-9]|2\d|3[0-1])\./.test(host)
    ) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

/**
 * Strict HTML sanitizer to neutralize stored XSS vectors before rendering with dangerouslySetInnerHTML.
 */
export function sanitizeHtml(input?: string): string {
  if (!input || typeof input !== "string") return "";
  return input
    // Remove active/executable tags and their contents
    .replace(/<(script|style|svg|math|template|noscript|textarea|title)\b[\s\S]*?<\/\1>/gi, "")
    .replace(/<(iframe|object|embed|applet|meta|base|link|form)\b[^>]*>[\s\S]*?<\/\1>/gi, "")
    .replace(/<(script|style|svg|math|template|iframe|object|embed|applet|meta|base|link|form)\b[^>]*\/?>/gi, "")
    // Strip inline event handlers (onclick=, onerror=, onload=, etc.)
    .replace(/\s+on[a-z0-9_-]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, "")
    // Strip srcdoc attributes
    .replace(/\s+srcdoc\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, "")
    // Strip javascript:/vbscript:/data: URIs (including whitespace/control/entity obfuscation)
    .replace(/(href|src|action|formaction|xlink:href)\s*=\s*(["'])\s*(?:[\x00-\x20]*(?:j|&#0*106;|&#x0*6a;|v|&#0*118;|d|&#0*100;))[^"']*\2/gi, '$1="#"')
    .replace(/(href|src|action|formaction|xlink:href)\s*=\s*(["'])\s*(?:javascript|vbscript|data:text\/html)[^"']*\2/gi, '$1="#"');
}
