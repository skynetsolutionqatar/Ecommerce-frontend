/** Encode a single path segment so crafted IDs cannot break or redirect API URLs. */
export function encodeApiPathSegment(segment: string): string {
  const trimmed = segment.trim();
  if (!trimmed) {
    throw new Error("Invalid resource id");
  }
  return encodeURIComponent(trimmed);
}

export function apiResourcePath(base: string, ...segments: string[]): string {
  const root = base.startsWith("/") ? base.replace(/\/$/, "") : `/${base.replace(/\/$/, "")}`;
  if (segments.length === 0) return root;
  return `${root}/${segments.map(encodeApiPathSegment).join("/")}`;
}