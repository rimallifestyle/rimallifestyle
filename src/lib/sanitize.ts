/**
 * Client-safe HTML sanitizer to strip dangerous XSS tags, inline event handlers, and script URLs
 * before rendering admin/CMS rich text via dangerouslySetInnerHTML.
 */
export function sanitizeHtml(input?: string): string {
  if (!input || typeof input !== "string") return "";
  return input
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, "")
    .replace(/<style\b[^<]*(?:(?!<\/style>)<[^<]*)*<\/style>/gi, "")
    .replace(/<(iframe|object|embed|applet|meta|base|link|form)\b[^>]*>.*?<\/\1>/gi, "")
    .replace(/<(iframe|object|embed|applet|meta|base|link|form)\b[^>]*\/?>/gi, "")
    .replace(/\s+on[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, "")
    .replace(/(href|src|action)\s*=\s*(["'])\s*(?:javascript:|vbscript:|data:text\/html)[^"']*\2/gi, '$1="#"');
}
