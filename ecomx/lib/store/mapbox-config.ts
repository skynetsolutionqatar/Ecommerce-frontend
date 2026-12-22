/** Mapbox basemap styles for the delivery map picker. */
export const MAPBOX_STYLES = {
  street: "mapbox://styles/mapbox/streets-v12",
  satellite: "mapbox://styles/mapbox/satellite-streets-v12",
} as const;

export type MapStyleKey = keyof typeof MAPBOX_STYLES;

/** Qatar as [minLng, minLat, maxLng, maxLat]; matches the backend QATAR_BOUNDS. */
export const QATAR_BBOX: [number, number, number, number] = [50.7, 24.45, 51.7, 26.25];

/**
 * The public Mapbox token, or null when it is missing or not a public `pk.` token.
 * `process.env.NEXT_PUBLIC_MAPBOX_TOKEN` is written literally so Next inlines it.
 */
export function getMapboxToken(
  raw: string | undefined = process.env.NEXT_PUBLIC_MAPBOX_TOKEN
): string | null {
  const token = raw?.trim() ?? "";
  return token.startsWith("pk.") ? token : null;
}
