import { describe, expect, it } from "vitest";
import {
  buildSearchBoxOptions,
  circlePolygon,
  coordsFromRetrieve,
} from "@/lib/store/mapbox-geo";

function haversineKm(a: { lat: number; lng: number }, b: { lat: number; lng: number }) {
  const rad = (d: number) => (d * Math.PI) / 180;
  const dLat = rad(b.lat - a.lat);
  const dLng = rad(b.lng - a.lng);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
}

describe("circlePolygon", () => {
  const center = { lat: 25.2854, lng: 51.531 };
  const ring = circlePolygon(center, 20).geometry.coordinates[0];

  it("is closed with steps + 1 points", () => {
    expect(ring).toHaveLength(65);
    expect(ring[0]).toEqual(ring[64]);
  });

  it("puts every vertex about radius away (within 1%)", () => {
    for (const [lng, lat] of ring) {
      expect(Math.abs(haversineKm(center, { lat, lng }) - 20)).toBeLessThan(0.2);
    }
  });
});

describe("buildSearchBoxOptions", () => {
  it("restricts search to Qatar in English", () => {
    expect(buildSearchBoxOptions()).toEqual({
      country: "QA",
      language: "en",
      bbox: [50.7, 24.45, 51.7, 26.25],
      limit: 8,
      types: "poi,address,street,neighborhood,locality,place,district,postcode",
    });
  });

  it("never suggests categories or brands (they have no single point to pin)", () => {
    const types = buildSearchBoxOptions().types.split(",");
    expect(types).not.toContain("category");
    expect(types).not.toContain("brand");
  });

  it("biases toward the store as [lng, lat]", () => {
    expect(buildSearchBoxOptions({ lat: 25.3, lng: 51.5 }).proximity).toEqual([51.5, 25.3]);
  });
});

describe("coordsFromRetrieve", () => {
  it("swaps GeoJSON [lng, lat] and uses the name as label", () => {
    expect(
      coordsFromRetrieve({
        features: [
          { geometry: { coordinates: [51.53, 25.28] }, properties: { name: "Villaggio Mall" } },
        ],
      })
    ).toEqual({ lat: 25.28, lng: 51.53, label: "Villaggio Mall" });
  });

  it("falls back to full_address for the label", () => {
    expect(
      coordsFromRetrieve({
        features: [
          { geometry: { coordinates: [51.5, 25.3] }, properties: { full_address: "Doha, Qatar" } },
        ],
      })?.label
    ).toBe("Doha, Qatar");
  });

  it("returns null for no features or non-numeric coordinates", () => {
    expect(coordsFromRetrieve({ features: [] })).toBeNull();
    expect(coordsFromRetrieve({ features: [{ geometry: { coordinates: ["x", 1] } }] })).toBeNull();
    expect(coordsFromRetrieve({})).toBeNull();
  });
});
