import { describe, expect, it } from "vitest";
import { getCartDelivery } from "@/lib/store/cart-delivery";

describe("BUG-cart-drawer-free-delivery", () => {
  it("claims no charge and no free delivery when there is no quote", () => {
    expect(getCartDelivery(440, undefined)).toEqual({ charge: null, total: 440 });
    expect(getCartDelivery(440, null)).toEqual({ charge: null, total: 440 });
  });

  it("adds the quoted charge to the total", () => {
    expect(getCartDelivery(440, { deliverable: true, deliveryCharge: 20 })).toEqual({
      charge: 20,
      total: 460,
    });
  });

  it("reports free delivery only when the quote says zero", () => {
    expect(getCartDelivery(440, { deliverable: true, deliveryCharge: 0 })).toEqual({
      charge: 0,
      total: 440,
    });
  });

  it("treats an undeliverable or unpriced quote as unknown", () => {
    expect(getCartDelivery(440, { deliverable: false, deliveryCharge: 0 }).charge).toBeNull();
    expect(getCartDelivery(440, { deliverable: true, deliveryCharge: null }).charge).toBeNull();
  });
});
