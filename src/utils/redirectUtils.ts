/**
 * Validates and sanitizes an internal post-login / post-registration redirect path.
 * Blocks open redirects including protocol-relative URLs ("//evil.com"),
 * backslash tricks ("/\\evil.com"), and external origins ("https://...").
 */
export function sanitizeInternalRedirect(
  target: string | null | undefined,
  fallback = '/'
): string {
  if (!target || typeof target !== 'string') return fallback;
  const trimmed = target.trim();
  if (!trimmed.startsWith('/')) return fallback;
  if (trimmed.startsWith('//') || trimmed.startsWith('/\\')) return fallback;
  if (trimmed.includes('\\') || /[\r\n\0]/.test(trimmed)) return fallback;
  try {
    const parsed = new URL(trimmed, 'https://coinedu.internal');
    if (parsed.origin !== 'https://coinedu.internal') return fallback;
    return `${parsed.pathname}${parsed.search}${parsed.hash}`;
  } catch {
    return fallback;
  }
}
