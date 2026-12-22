import { describe, expect, it } from "vitest";
import {
  hasVerifiedDeliverySelection,
  isSavedDeliveryVerified,
  restoredDeliveryStatus,
} from "@/lib/store/checkout-address-cache";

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

const noPin = { districtId: "doha", areaId: "west-bay", mapLat: null, mapLng: null };
const pinned = { districtId: "doha", areaId: "west-bay", mapLat: 25.32, mapLng: 51.53 };
const okStatus = {
  deliverable: true,
  message: "Delivery available in West Bay, Doha",
  districtId: "doha",
  areaId: "west-bay",
  districtName: "Doha",
  areaName: "West Bay",
};

describe("restoredDeliveryStatus (cache written before pins were required)", () => {
  it("replaces a cached 'deliverable' status that has no pin with the pin prompt", () => {
    expect(restoredDeliveryStatus(noPin, okStatus)).toEqual({
      ...okStatus,
      deliverable: false,
      message: "Pin your exact delivery location to continue.",
    });
  });

  it("keeps a cached status that has a pin", () => {
    expect(restoredDeliveryStatus(pinned, okStatus)).toBe(okStatus);
  });

  it("keeps no status as no status", () => {
    expect(restoredDeliveryStatus(noPin, null)).toBeNull();
  });
});

describe("isSavedDeliveryVerified", () => {
  it("does not count a deliverable status without a pin", () => {
    expect(isSavedDeliveryVerified({ form: noPin, deliveryStatus: okStatus })).toBe(false);
  });

  it("counts a pinned selection", () => {
    expect(isSavedDeliveryVerified({ form: pinned, deliveryStatus: okStatus })).toBe(true);
  });

  it("does not count a pinned selection the backend said is not deliverable", () => {
    expect(
      isSavedDeliveryVerified({ form: pinned, deliveryStatus: { ...okStatus, deliverable: false } })
    ).toBe(false);
  });
});
