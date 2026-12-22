import { describe, expect, it } from "vitest";
import { getMapboxToken, MAPBOX_STYLES, QATAR_BBOX } from "@/lib/store/mapbox-config";

describe("getMapboxToken", () => {
  it("returns a trimmed pk token", () => {
    expect(getMapboxToken("  pk.abc  ")).toBe("pk.abc");
  });

  it("rejects a secret token", () => {
    expect(getMapboxToken("sk.abc")).toBeNull();
  });

  it("treats empty or blank as null", () => {
    expect(getMapboxToken("")).toBeNull();
    expect(getMapboxToken("   ")).toBeNull();
  });
});

describe("mapbox constants", () => {
  it("uses the backend Qatar bounds as [minLng, minLat, maxLng, maxLat]", () => {
    expect(QATAR_BBOX).toEqual([50.7, 24.45, 51.7, 26.25]);
  });

  it("pins the two map styles", () => {
    expect(MAPBOX_STYLES).toEqual({
      street: "mapbox://styles/mapbox/streets-v12",
      satellite: "mapbox://styles/mapbox/satellite-streets-v12",
    });
  });
});
