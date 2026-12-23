import { describe, expect, it } from "vitest";
import {
  EMPTY_ADDRESS_DETAILS,
  validateAddressDetails,
} from "@/lib/store/address-form-config";
import { buildCustomerAddressPayload } from "@/lib/store/customer-address-checkout";

describe("address detail fields", () => {
  it("requires only the address; landmark and alternate phone are optional", () => {
    expect(Object.keys(validateAddressDetails(EMPTY_ADDRESS_DETAILS))).toEqual(["line1"]);
    expect(
      validateAddressDetails({ line1: "Building 177, Zone 56, Street 995", landmark: "", alternatePhone: "" })
    ).toEqual({});
  });

  it("validates a filled alternate phone", () => {
    const errors = validateAddressDetails({ line1: "Building 177", landmark: "", alternatePhone: "123" });
    expect(errors.alternatePhone).toBeTruthy();
    expect(
      validateAddressDetails({ line1: "Building 177", landmark: "", alternatePhone: "33123456" })
    ).toEqual({});
  });

  it("sends landmark and alternate phone with the saved address", () => {
    const payload = buildCustomerAddressPayload({
      label: "Home", fullName: "A B", phone: "33123456", line1: "Building 177",
      landmark: " Near Metro ", alternatePhone: "55123456",
      districtName: "Doha", areaName: "Al Khal", districtId: "d", areaId: "a",
      mapLat: 25.1, mapLng: 51.1, countryName: "Qatar",
    });
    expect(payload.landmark).toBe("Near Metro");
    expect(payload.alternatePhone).toBe("+97455123456");
  });
});
