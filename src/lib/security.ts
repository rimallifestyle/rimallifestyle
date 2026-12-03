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
  const fwd = req.headers.get("x-forwarded-for");
  if (fwd) {
    return fwd.split(",")[0].trim() || "unknown";
  }
  return req.headers.get("x-real-ip")?.trim() || "unknown";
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
 * Strict HTML sanitizer to neutralize stored XSS vectors before rendering with dangerouslySetInnerHTML.
 */
export function sanitizeHtml(input?: string): string {
  if (!input || typeof input !== "string") return "";
  return input
    // Remove script, iframe, object, embed, form, meta, base, link, style tags and contents where dangerous
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, "")
    .replace(/<style\b[^<]*(?:(?!<\/style>)<[^<]*)*<\/style>/gi, "")
    .replace(/<(iframe|object|embed|applet|meta|base|link|form)\b[^>]*>.*?<\/\1>/gi, "")
    .replace(/<(iframe|object|embed|applet|meta|base|link|form)\b[^>]*\/?>/gi, "")
    // Strip inline event handlers (onclick=, onerror=, onload=, etc.)
    .replace(/\s+on[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, "")
    // Strip javascript: / data:text/html URIs in href/src
    .replace(/(href|src|action)\s*=\s*(["'])\s*(?:javascript:|vbscript:|data:text\/html)[^"']*\2/gi, '$1="#"');
}
