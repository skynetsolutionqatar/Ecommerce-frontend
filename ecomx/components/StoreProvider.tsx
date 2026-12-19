"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { trackGuestActivityIfAnonymous } from "@/lib/store/guest-activity-helpers";
import { useRouter } from "next/navigation";
import { fetchProduct } from "@/lib/api/product.api";
import { showError, showSuccess } from "@/lib/toast";
import { confirmRemoval } from "@/lib/store/confirm-dialog";
import { clearCheckoutAddress } from "@/lib/store/checkout-address-cache";
import { clearBuyNowItem, createBuyNowItem, saveBuyNowItem } from "@/lib/store/buy-now";
import { authUserToStoreUser } from "@/lib/auth-utils";
import { apiProductToStoreProduct } from "@/lib/store/product-mapper";
import { isPhoneViewport } from "@/lib/store/mobile-chrome";
import { authLoginHref, authRegisterHref } from "@/lib/store/auth-navigation";
import { ROUTES, shopUrl } from "@/lib/routes";
import { useAuthStore, selectIsAuthenticated } from "@/store/auth.store";
import { useCart } from "@/hooks/useCart";
import { useWishlist } from "@/hooks/useWishlist";
import type { CartItem, Product, StoreUser, WishlistItem } from "@/lib/types";

interface StoreContextValue {
  cart: CartItem[];
  wishlist: WishlistItem[];
  cartOpen: boolean;
  wishlistOpen: boolean;
  searchOpen: boolean;
  searchCategoryId?: string;
  loginOpen: boolean;
  user: StoreUser | null;
  isWishlisted: (productId: string) => boolean;
  setCartOpen: (open: boolean) => void;
  setWishlistOpen: (open: boolean) => void;
  setSearchOpen: (open: boolean) => void;
  openSearch: (categoryId?: string) => void;
  setLoginOpen: (open: boolean) => void;
  openRegisterPage: () => void;
  logout: () => void;
  openProduct: (product: Product) => void;
  goToShop: (categoryId?: string) => void;
  addToCart: (product: Product, color: string, size: string, qty?: number) => void;
  buyNow: (product: Product, color: string, size: string, qty?: number) => Promise<boolean>;
  updateCart: (id: string, qty: number) => void;
  removeFromCart: (id: string) => void;
  refreshCart: () => Promise<void>;
  toggleWishlist: (item: WishlistItem) => void;
  removeFromWishlist: (productId: string) => void;
  addWishlistToCart: (item: WishlistItem) => void;
}

const StoreContext = createContext<StoreContextValue | null>(null);

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error("useStore must be used within StoreProvider");
  return ctx;
}

export default function StoreProvider({ children }: { children: ReactNode }) {
  const router = useRouter();

  const [cartOpen, setCartOpen] = useState(false);
  const [wishlistOpen, setWishlistOpen] = useState(false);
  const [searchOpen, setSearchOpenState] = useState(false);
  const [searchCategoryId, setSearchCategoryId] = useState<string | undefined>();

  const setSearchOpen = useCallback((open: boolean) => {
    setSearchOpenState(open);
    if (!open) setSearchCategoryId(undefined);
  }, []);

  const openSearch = useCallback((categoryId?: string) => {
    setSearchCategoryId(categoryId);
    setSearchOpenState(true);
  }, []);
  const [loginOpen, setLoginModalOpen] = useState(false);

  const setLoginOpen = useCallback(
    (open: boolean) => {
      if (!open) {
        setLoginModalOpen(false);
        return;
      }
      router.push(authLoginHref());
    },
    [router]
  );

  const openRegisterPage = useCallback(() => {
    router.push(authRegisterHref());
  }, [router]);

  const { cart, addToCart, updateCart, removeFromCart, refreshCart } = useCart();

  const {
    wishlist,
    isWishlisted,
    toggleWishlist,
    removeFromWishlist,
    moveToCart,
  } = useWishlist();

  const authUser = useAuthStore((s) => s.user);
  const isAuthHydrated = useAuthStore((s) => s.isHydrated);

  const user = useMemo<StoreUser | null>(() => {
    if (!isAuthHydrated || !authUser) return null;
    return authUserToStoreUser(authUser);
  }, [authUser, isAuthHydrated]);

  const logout = useCallback(() => {
    useAuthStore.getState().clearAuth();
    clearCheckoutAddress();
    clearBuyNowItem();
  }, []);

  useEffect(() => {
    if (!cartOpen) return;
    trackGuestActivityIfAnonymous({ eventType: "cart_viewed" }, cart);
  }, [cartOpen, cart]);

  const openProduct = useCallback(
    (product: Product) => {
      window.scrollTo({ top: 0, behavior: "smooth" });
      router.push(ROUTES.product(product.slug ?? String(product.id)));
    },
    [router]
  );

  const goToShop = useCallback(
    (categoryId?: string) => {
      window.scrollTo({ top: 0, behavior: "smooth" });
      if (!categoryId) {
        router.push(shopUrl());
        return;
      }
      router.push(
        shopUrl({
          categoryId,
          listing: isPhoneViewport(),
        })
      );
    },
    [router]
  );

  const handleAddToCart = useCallback(
    (product: Product, color: string, size: string, qty = 1) => {
      if (product.quoteOnly) {
        router.push(ROUTES.product(product.slug));
        return;
      }
      void (async () => {
        const ok = await addToCart(product, color, size, qty);
        if (ok) showSuccess("Added to cart");
      })();
    },
    [addToCart, router]
  );

  const handleBuyNow = useCallback(
    async (product: Product, color: string, size: string, qty = 1) => {
      if (product.quoteOnly) {
        router.push(ROUTES.product(product.slug));
        return false;
      }
      // "Buy now" orders this one product. It never touches the cart, so
      // whatever is already in the cart stays there and stays out of checkout.
      const item = createBuyNowItem(product, color, size, qty);
      if (!item || !saveBuyNowItem(item)) return false;

      setCartOpen(false);
      router.replace(ROUTES.checkoutBuyNow);
      return true;
    },
    [router]
  );

  const handleUpdateCart = useCallback(
    (id: string, qty: number) => {
      void updateCart(id, qty);
    },
    [updateCart]
  );

  const handleRemoveFromCart = useCallback(
    (id: string) => {
      const run = () => {
        void removeFromCart(id);
      };
      if (!isPhoneViewport()) {
        run();
        return;
      }
      const label = cart.find((entry) => entry.id === id)?.name?.trim() || "this item";
      confirmRemoval({
        title: "Remove from cart?",
        message: `"${label}" will be removed from your cart. You can add it again anytime from the shop.`,
        cancelLabel: "Keep in cart",
        confirmLabel: "Remove",
        onConfirm: run,
      });
    },
    [cart, removeFromCart]
  );

  const handleToggleWishlist = useCallback(
    (item: WishlistItem) => {
      if (!isWishlisted(item.id) || !isPhoneViewport()) {
        void toggleWishlist(item);
        return;
      }
      const label = item.name.trim() || "This item";
      confirmRemoval({
        title: "Remove from wishlist?",
        message: `"${label}" will be removed from your saved items.`,
        cancelLabel: "Keep saved",
        confirmLabel: "Remove",
        onConfirm: () => {
          void toggleWishlist(item);
        },
      });
    },
    [isWishlisted, toggleWishlist]
  );

  const handleRemoveFromWishlist = useCallback(
    (productId: string) => {
      const run = () => {
        void removeFromWishlist(productId);
      };
      if (!isPhoneViewport()) {
        run();
        return;
      }
      const label = wishlist.find((entry) => entry.id === productId)?.name?.trim() || "This item";
      confirmRemoval({
        title: "Remove from wishlist?",
        message: `"${label}" will be removed from your saved items.`,
        cancelLabel: "Keep saved",
        confirmLabel: "Remove",
        onConfirm: run,
      });
    },
    [removeFromWishlist, wishlist]
  );

  const addWishlistToCart = useCallback(
    async (item: WishlistItem) => {
      try {
        const loggedIn = selectIsAuthenticated(useAuthStore.getState());

        // Quote-only products can't go in the cart — send the user to the product page.
        const apiForCheck = await fetchProduct(item.id);
        if (apiForCheck.quoteOnly) {
          setWishlistOpen(false);
          router.push(ROUTES.product(apiForCheck.slug));
          return;
        }

        if (loggedIn) {
          const apiProduct = await moveToCart(item.id);
          if (!apiProduct) {
            throw new Error("Move to cart failed");
          }
          await refreshCart();
        } else {
          const apiProduct = await fetchProduct(item.id);
          const product = apiProductToStoreProduct(apiProduct);
          const ok = await addToCart(
            product,
            product.colors[0]?.name ?? "Default",
            product.sizes?.[0] ?? ""
          );
          if (!ok) return;

          if (isWishlisted(item.id)) {
            await removeFromWishlist(item.id);
          }
        }

        setWishlistOpen(false);
        setCartOpen(true);
      } catch (err) {
        showError(err, "Could not move item to cart");
      }
    },
    [addToCart, isWishlisted, moveToCart, refreshCart, removeFromWishlist, router]
  );

  const value = useMemo<StoreContextValue>(
    () => ({
      cart,
      wishlist,
      cartOpen,
      wishlistOpen,
      searchOpen,
      searchCategoryId,
      loginOpen,
      user,
      isWishlisted,
      setCartOpen,
      setWishlistOpen,
      setSearchOpen,
      openSearch,
      setLoginOpen,
      openRegisterPage,
      logout,
      openProduct,
      goToShop,
      addToCart: handleAddToCart,
      buyNow: handleBuyNow,
      updateCart: handleUpdateCart,
      removeFromCart: handleRemoveFromCart,
      refreshCart,
      toggleWishlist: handleToggleWishlist,
      removeFromWishlist: handleRemoveFromWishlist,
      addWishlistToCart,
    }),
    [
      cart,
      wishlist,
      cartOpen,
      wishlistOpen,
      searchOpen,
      searchCategoryId,
      loginOpen,
      user,
      setSearchOpen,
      openSearch,
      isWishlisted,
      logout,
      openProduct,
      goToShop,
      handleAddToCart,
      handleBuyNow,
      handleUpdateCart,
      handleRemoveFromCart,
      refreshCart,
      handleToggleWishlist,
      handleRemoveFromWishlist,
      addWishlistToCart,
      setLoginOpen,
      openRegisterPage,
    ]
  );

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}
