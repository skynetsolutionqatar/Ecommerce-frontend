import type { Feature, Polygon } from "geojson";
import { QATAR_BBOX } from "@/lib/store/mapbox-config";

export interface LatLng {
  lat: number;
  lng: number;
}

/**
 * A closed polygon approximating a circle of `radiusKm` around `center`.
 * Equirectangular offsets are accurate to well under 1% at delivery-radius scale.
 */
export function circlePolygon(center: LatLng, radiusKm: number, steps = 64): Feature<Polygon> {
  const kmPerDegLat = 110.574;
  const kmPerDegLng = 111.32 * Math.cos((center.lat * Math.PI) / 180);
  const ring: [number, number][] = [];

  for (let i = 0; i < steps; i += 1) {
    const bearing = (i / steps) * 2 * Math.PI;
    ring.push([
      center.lng + (radiusKm * Math.sin(bearing)) / kmPerDegLng,
      center.lat + (radiusKm * Math.cos(bearing)) / kmPerDegLat,
    ]);
  }
  ring.push(ring[0]);

  return { type: "Feature", properties: {}, geometry: { type: "Polygon", coordinates: [ring] } };
}

export interface QatarSearchOptions {
  country: "QA";
  language: "en";
  bbox: [number, number, number, number];
  limit: 8;
  types: string;
  proximity?: [number, number];
}

/** Places with a single point. Excludes `category`/`brand` suggestions, which expand to many places. */
const PINNABLE_TYPES = "poi,address,street,neighborhood,locality,place,district,postcode";

/** Search Box options: Qatar only, English, biased toward the store when known. */
export function buildSearchBoxOptions(origin?: LatLng): QatarSearchOptions {
  const options: QatarSearchOptions = {
    country: "QA",
    language: "en",
    bbox: QATAR_BBOX,
    limit: 8,
    types: PINNABLE_TYPES,
  };
  if (origin) options.proximity = [origin.lng, origin.lat];
  return options;
}

export interface RetrieveLike {
  features?: Array<{
    geometry?: { coordinates?: unknown };
    properties?: { name?: string; full_address?: string };
  }>;
}

/** The picked place from a Search Box retrieve response, or null when it has no usable point. */
export function coordsFromRetrieve(
  res: RetrieveLike
): { lat: number; lng: number; label: string } | null {
  const feature = res.features?.[0];
  const coords = feature?.geometry?.coordinates;
  if (!Array.isArray(coords) || coords.length < 2) return null;

  const [lng, lat] = coords;
  if (typeof lng !== "number" || typeof lat !== "number") return null;
  if (!Number.isFinite(lng) || !Number.isFinite(lat)) return null;

  const label = feature?.properties?.name ?? feature?.properties?.full_address ?? "";
  return { lat, lng, label };
}
