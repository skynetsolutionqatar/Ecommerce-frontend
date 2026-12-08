"use client";

import { useCallback } from "react";
import CheckoutPage from "@/components/CheckoutPage";
import { useStore } from "@/components/StoreProvider";
import { useRouter } from "next/navigation";
import { backOrHome } from "@/lib/store/store-navigation";
import { isPhoneViewport } from "@/lib/store/mobile-chrome";
import { getApiErrorMessage } from "@/lib/api/errors";
import { useMyOrderMutations } from "@/hooks/useOrders";
import { selectIsAuthenticated, useAuthStore } from "@/store/auth.store";
import type { PlaceOrderPayload } from "@/types/order.types";

export default function CheckoutPageClient() {
  const router = useRouter();
  const { cart, setLoginOpen, openRegisterPage, setCartOpen, refreshCart, updateCart, removeFromCart } =
    useStore();
  const { place } = useMyOrderMutations();
  const isLoggedIn = useAuthStore(selectIsAuthenticated);
  const user = useAuthStore((s) => s.user);

  const initialContact = user
    ? { fullName: user.name, email: user.email, phone: user.phone ?? "" }
    : undefined;

  const handlePlaceOrder = useCallback(
    async (payload: PlaceOrderPayload) => {
      try {
        const res = await place.mutateAsync(payload);
        await refreshCart();
        return res.data.order.orderNumber;
      } catch (err) {
        throw new Error(getApiErrorMessage(err, "Could not place order. Please try again."));
      }
    },
    [place, refreshCart]
  );

  return (
    <CheckoutPage
      cart={cart}
      onBack={() => {
        if (isPhoneViewport()) {
          setCartOpen(true);
          backOrHome(router);
          return;
        }
        router.back();
      }}
      isLoggedIn={isLoggedIn}
      onLoginOpen={() => setLoginOpen(true)}
      onRegisterOpen={openRegisterPage}
      onPlaceOrder={handlePlaceOrder}
      onUpdateQty={updateCart}
      onRemoveItem={removeFromCart}
      initialContact={initialContact}
    />
  );
}
