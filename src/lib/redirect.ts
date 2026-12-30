/** Default page after sign-in. */
export const DEFAULT_NEXT = '/dashboard';

/**
 * Turn an untrusted `next` value into a same-origin path.
 * Backslashes, protocol-relative URLs, and absolute URLs on another origin fall back.
 */
export function safeNextPath(raw: string | null | undefined, origin: string, fallback: string = DEFAULT_NEXT): string {
  if (!raw) return fallback;
  try {
    const base = new URL(origin);
    const target = new URL(raw, base);
    if (target.origin !== base.origin) return fallback;
    return `${target.pathname}${target.search}${target.hash}`;
  } catch {
    return fallback;
  }
}
