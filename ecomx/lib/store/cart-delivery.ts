import type { DeliveryQuote } from "@/types/delivery-settings.types";

/** Delivery line for the cart. `charge` is null until the server has priced this cart. */
export function getCartDelivery(
  subtotal: number,
  quote?: Pick<DeliveryQuote, "deliverable" | "deliveryCharge"> | null
): { charge: number | null; total: number } {
  const charge =
    quote?.deliverable && typeof quote.deliveryCharge === "number" ? quote.deliveryCharge : null;
  return { charge, total: subtotal + (charge ?? 0) };
}
