export function getSiteUrl() {
  return (
    process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, '') ||
    'http://localhost:3000'
  );
}

export function absoluteUrl(path: string) {
  return new URL(path, getSiteUrl()).toString();
}

/**
 * Whether next/image can safely optimise this URL.
 *
 * - Local assets ("/...") and empty values → yes.
 * - Supabase Storage public URLs → yes (allow-listed in next.config.ts).
 * - Any other external host → no (not in remotePatterns, so optimising it
 *   would throw at render). Those keep `unoptimized` and load as-is.
 *
 * Use as: <Image unoptimized={!isOptimizableImage(src)} ... />
 */
export function isOptimizableImage(url?: string | null): boolean {
  if (!url) return true;
  if (url.startsWith('/')) return true;
  return /^https?:\/\/[^/]+\.supabase\.co\/storage\/v1\/object\/public\//.test(
    url,
  );
}
