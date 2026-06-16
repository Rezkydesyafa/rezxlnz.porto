export function getSiteUrl() {
  return (
    process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, '') ||
    'http://localhost:3000'
  );
}

export function absoluteUrl(path: string) {
  return new URL(path, getSiteUrl()).toString();
}
