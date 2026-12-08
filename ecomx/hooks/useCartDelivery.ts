"use client";

import { useQuery } from "@tanstack/react-query";
import { DELIVERY_SETTINGS_KEY } from "@/hooks/useDeliverySettings";
import { quoteDelivery } from "@/lib/api/delivery-settings.api";
import { getCartDelivery } from "@/lib/store/cart-delivery";
import { loadCheckoutProgress } from "@/lib/store/checkout-address-cache";

/**
 * Prices delivery for the saved location and the current subtotal. The charge cached by
 * checkout is not reused: free delivery depends on the subtotal, which the cart can change.
 */
export function useCartDelivery(subtotal: number) {
  const form = loadCheckoutProgress()?.form;
  const lat = form?.mapLat ?? null;
  const lng = form?.mapLng ?? null;

  const { data } = useQuery({
    queryKey: [DELIVERY_SETTINGS_KEY, "quote", lat, lng, subtotal],
    queryFn: () => quoteDelivery(lat!, lng!, subtotal),
    enabled: lat != null && lng != null && subtotal > 0,
  });

  return getCartDelivery(subtotal, data);
}
