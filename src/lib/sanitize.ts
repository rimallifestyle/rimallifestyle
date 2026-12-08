/**
 * Client-safe HTML sanitizer to strip dangerous XSS tags, inline event handlers, and script URLs
 * before rendering admin/CMS rich text via dangerouslySetInnerHTML.
 */
export function sanitizeHtml(input?: string): string {
  if (!input || typeof input !== "string") return "";
  return input
    .replace(/<(script|style|svg|math|template|noscript|textarea|title)\b[\s\S]*?<\/\1>/gi, "")
    .replace(/<(iframe|object|embed|applet|meta|base|link|form)\b[^>]*>[\s\S]*?<\/\1>/gi, "")
    .replace(/<(script|style|svg|math|template|iframe|object|embed|applet|meta|base|link|form)\b[^>]*\/?>/gi, "")
    .replace(/\s+on[a-z0-9_-]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, "")
    .replace(/\s+srcdoc\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, "")
    .replace(/(href|src|action|formaction|xlink:href)\s*=\s*(["'])\s*(?:[\x00-\x20]*(?:j|&#0*106;|&#x0*6a;|v|&#0*118;|d|&#0*100;))[^"']*\2/gi, '$1="#"')
    .replace(/(href|src|action|formaction|xlink:href)\s*=\s*(["'])\s*(?:javascript|vbscript|data:text\/html)[^"']*\2/gi, '$1="#"');
}
