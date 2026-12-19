"use client";

import { useCallback, useEffect, useMemo, useReducer, useSyncExternalStore } from "react";
import CheckoutPage from "@/components/CheckoutPage";
import { useStore } from "@/components/StoreProvider";
import { useRouter, useSearchParams } from "next/navigation";
import { backOrHome } from "@/lib/store/store-navigation";
import { isPhoneViewport } from "@/lib/store/mobile-chrome";
import { getApiErrorMessage } from "@/lib/api/errors";
import {
  clearBuyNowItem,
  isBuyNowMode,
  parseBuyNowItem,
  readBuyNowRaw,
  saveBuyNowItem,
  setBuyNowQty,
  toOrderItems,
} from "@/lib/store/buy-now";
import { useMyOrderMutations } from "@/hooks/useOrders";
import { selectIsAuthenticated, useAuthStore } from "@/store/auth.store";
import type { PlaceOrderPayload } from "@/types/order.types";

/** sessionStorage only changes through this component, so there is nothing to subscribe to. */
const subscribeNever = () => () => {};

const BUY_NOW_EMPTY_NOTICE =
  "This item is no longer available for quick checkout. Pick it again from the product page.";

export default function CheckoutPageClient() {
  const router = useRouter();
  const buyNowMode = isBuyNowMode(useSearchParams().get("mode"));
  const { cart, setLoginOpen, openRegisterPage, setCartOpen, refreshCart, updateCart, removeFromCart } =
    useStore();
  const { place } = useMyOrderMutations();
  const isLoggedIn = useAuthStore(selectIsAuthenticated);
  const user = useAuthStore((s) => s.user);

  /**
   * "Buy now" line, read from sessionStorage. `undefined` on the server and
   * during hydration, `null` when nothing valid is saved. The cart is never
   * involved. Edits below write to storage and call `refresh` to re-read it.
   */
  const [, refresh] = useReducer((n: number) => n + 1, 0);
  const rawBuyNow = useSyncExternalStore(
    subscribeNever,
    () => (buyNowMode ? readBuyNowRaw() : null),
    () => undefined
  );
  const buyNowItem = useMemo(
    () => (rawBuyNow === undefined ? undefined : parseBuyNowItem(rawBuyNow)),
    [rawBuyNow]
  );

  // Opening checkout any other way discards a stale buy-now item.
  useEffect(() => {
    if (!buyNowMode) clearBuyNowItem();
  }, [buyNowMode]);

  const initialContact = user
    ? { fullName: user.name, email: user.email, phone: user.phone ?? "" }
    : undefined;

  const handlePlaceOrder = useCallback(
    async (payload: PlaceOrderPayload) => {
      try {
        if (buyNowMode) {
          if (!buyNowItem) throw new Error(BUY_NOW_EMPTY_NOTICE);
          const res = await place.mutateAsync({ ...payload, items: toOrderItems(buyNowItem) });
          clearBuyNowItem();
          return res.data.order.orderNumber;
        }
        const res = await place.mutateAsync(payload);
        await refreshCart();
        return res.data.order.orderNumber;
      } catch (err) {
        throw new Error(getApiErrorMessage(err, "Could not place order. Please try again."));
      }
    },
    [buyNowMode, buyNowItem, place, refreshCart]
  );

  const handleBuyNowQty = useCallback(
    (_id: string, qty: number) => {
      if (!buyNowItem) return;
      saveBuyNowItem(setBuyNowQty(buyNowItem, qty));
      refresh();
    },
    [buyNowItem]
  );

  const handleBuyNowRemove = useCallback(() => {
    clearBuyNowItem();
    refresh();
  }, []);

  const handleBack = useCallback(() => {
    if (buyNowMode) {
      backOrHome(router);
      return;
    }
    if (isPhoneViewport()) {
      setCartOpen(true);
      backOrHome(router);
      return;
    }
    router.back();
  }, [buyNowMode, router, setCartOpen]);

  // Waiting for the client to read the saved item.
  if (buyNowMode && buyNowItem === undefined) return null;

  return (
    <CheckoutPage
      cart={buyNowMode ? (buyNowItem ? [buyNowItem] : []) : cart}
      emptyNotice={buyNowMode ? BUY_NOW_EMPTY_NOTICE : undefined}
      onBack={handleBack}
      isLoggedIn={isLoggedIn}
      onLoginOpen={() => setLoginOpen(true)}
      onRegisterOpen={openRegisterPage}
      onPlaceOrder={handlePlaceOrder}
      onUpdateQty={buyNowMode ? handleBuyNowQty : updateCart}
      onRemoveItem={buyNowMode ? handleBuyNowRemove : removeFromCart}
      initialContact={initialContact}
    />
  );
}
