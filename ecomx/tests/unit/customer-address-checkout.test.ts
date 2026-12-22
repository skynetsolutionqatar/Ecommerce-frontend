import { describe, expect, it } from "vitest";
import {
  customerAddressToCheckoutPatch,
  formatCustomerAddressLines,
} from "@/lib/store/customer-address-checkout";
import type { CustomerAddress } from "@/types/customer.types";

const base: CustomerAddress = {
  label: "Home",
  fullName: "Test",
  phone: "+97433000000",
  line1: "Building 1",
  line2: "West Bay",
  city: "Doha",
  country: "Qatar",
};

describe("BUG-address-repeats-district", () => {
  it("hides the district id that delivery metadata stores in `state`", () => {
    const address = { ...base, state: "doha", zipCode: "west-bay::25.32::51.53" };
    expect(formatCustomerAddressLines(address)).toBe("Building 1, West Bay, Doha, Qatar");
  });

  it("keeps a real state on an address without delivery metadata", () => {
    const address = { ...base, state: "Ad Dawhah", zipCode: "12345" };
    expect(formatCustomerAddressLines(address)).toBe("Building 1, West Bay, Doha, Ad Dawhah, Qatar");
  });
});

describe("saved address without a map pin (D1)", () => {
  it("restores with no coordinates, so checkout must ask for a pin", () => {
    const patch = customerAddressToCheckoutPatch({ ...base, state: "doha", zipCode: "west-bay" }, "");
    expect(patch.mapLat).toBeNull();
    expect(patch.mapLng).toBeNull();
    expect(patch.locationMode).toBe("list");
  });
});
