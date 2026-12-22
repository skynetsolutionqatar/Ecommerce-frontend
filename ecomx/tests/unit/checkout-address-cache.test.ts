import { describe, expect, it } from "vitest";
import { hasVerifiedDeliverySelection } from "@/lib/store/checkout-address-cache";

describe("hasVerifiedDeliverySelection", () => {
  it("is verified only with a map pin", () => {
    expect(
      hasVerifiedDeliverySelection({ districtId: "", areaId: "", mapLat: 25.3, mapLng: 51.5 })
    ).toBe(true);
  });

  it("does not treat an area name without a pin as verified (D1)", () => {
    expect(
      hasVerifiedDeliverySelection({ districtId: "doha", areaId: "west-bay", mapLat: null, mapLng: null })
    ).toBe(false);
  });
});
