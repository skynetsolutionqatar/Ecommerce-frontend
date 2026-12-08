"use client";

import { Suspense, useEffect, type ReactNode } from "react";
import dynamic from "next/dynamic";
import { ROUTES } from "@/lib/routes";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import MobileConfirmDialog from "@/components/store/mobile/MobileConfirmDialog";
import MobileAppearanceSync from "@/components/store/MobileAppearanceSync";
import MobileStoreTabBar from "@/components/store/MobileStoreTabBar";
import { useStore } from "@/components/StoreProvider";
import { shouldShowMobileTabBar } from "@/lib/store/mobile-chrome";
import { apiProductToStoreProduct } from "@/lib/store/product-mapper";
import type { ApiProduct } from "@/types/product.types";
import { usePathname } from "next/navigation";
import type { ApiCategory } from "@/types/category.types";

const StoreSearch = dynamic(() => import("@/components/StoreSearch"), { ssr: false });
// const LoginModal = dynamic(() => import("@/components/LoginModal"), { ssr: false });
import DesktopLoginPrompt from "@/components/store/DesktopLoginPrompt";
const CartDrawer = dynamic(() => import("@/components/CartDrawer"), { ssr: false });
const WishlistDrawer = dynamic(() => import("@/components/WishlistDrawer"), { ssr: false });

export default function StoreShell({ children }: { children: ReactNode }) {
  const {
    cart,
    wishlist,
    cartOpen,
    wishlistOpen,
    searchOpen,
    user,
    setCartOpen,
    setWishlistOpen,
    setSearchOpen,
    openSearch,
    searchCategoryId,
    setLoginOpen,
    openRegisterPage,
    logout,
    openProduct,
    goToShop,
    addToCart,
    refreshCart,
    isWishlisted,
    toggleWishlist,
    updateCart,
    removeFromCart,
    removeFromWishlist,
    addWishlistToCart,
  } = useStore();

  const handleCategorySelect = (category: ApiCategory) => {
    goToShop(category._id);
  };

  const pathname = usePathname() ?? "/";
  const showMobileTabBar = shouldShowMobileTabBar(pathname);
  const cartCount = cart.reduce((sum, item) => sum + item.qty, 0);
  const onCheckoutRoute =
    pathname === ROUTES.checkout || pathname.startsWith(`${ROUTES.checkout}/`);

  useEffect(() => {
    if (onCheckoutRoute) setCartOpen(false);
  }, [onCheckoutRoute, setCartOpen]);

  return (
    <div className="store-shell store-shell--mobile-web flex min-h-0 w-full min-w-0 max-w-full flex-1 flex-col self-stretch">
      <MobileAppearanceSync />
      <Header
        cart={cart}
        wishlist={wishlist}
        onCartOpen={() => setCartOpen(true)}
        onWishlistOpen={() => setWishlistOpen(true)}
        onSearchOpen={() => openSearch()}
        onLoginOpen={() => setLoginOpen(true)}
        onRegisterOpen={openRegisterPage}
        onLogout={logout}
        user={user}
        onCategorySelect={handleCategorySelect}
      />

      <main className="store-mobile-main min-h-0 w-full flex-1">{children}</main>
      <div className="hidden md:block">
        <Footer />
      </div>

      {showMobileTabBar ? (
        <Suspense fallback={null}>
          <MobileStoreTabBar
            cartCount={cartCount}
            cartOpen={cartOpen}
            onCartOpen={() => setCartOpen(true)}
            onCartClose={() => setCartOpen(false)}
            user={user}
            onLoginOpen={() => setLoginOpen(true)}
          />
        </Suspense>
      ) : null}

      {searchOpen ? (
        <Suspense fallback={null}>
          <StoreSearch
            open={searchOpen}
            categoryId={searchCategoryId}
            onClose={() => setSearchOpen(false)}
            onProductSelect={(product) => {
              setSearchOpen(false);
              openProduct(product);
            }}
          />
        </Suspense>
      ) : null}

      {/* Legacy header-triggered login modal — sign-in now uses /login page; delayed desktop prompt below. */}
      {/* {loginOpen ? (
        <Suspense fallback={null}>
          <LoginModal ... />
        </Suspense>
      ) : null} */}
      <DesktopLoginPrompt />

      {cartOpen && !onCheckoutRoute ? (
        <Suspense fallback={null}>
          <CartDrawer
            cart={cart}
            open={cartOpen}
            onClose={() => setCartOpen(false)}
            onGoToShop={() => goToShop()}
            onUpdate={updateCart}
            onRemove={removeFromCart}
            onRefresh={() => void refreshCart()}
            isWishlisted={isWishlisted}
            onToggleWishlist={toggleWishlist}
            onAddProduct={(product: ApiProduct) => {
              const mapped = apiProductToStoreProduct(product);
              addToCart(mapped, mapped.colors[0]?.name ?? "", mapped.sizes[0] ?? "");
            }}
            onOpenProduct={(product: ApiProduct) => {
              setCartOpen(false);
              openProduct(apiProductToStoreProduct(product));
            }}
          />
        </Suspense>
      ) : null}

      {wishlistOpen ? (
        <Suspense fallback={null}>
          <WishlistDrawer
            wishlist={wishlist}
            open={wishlistOpen}
            onClose={() => setWishlistOpen(false)}
            onRemove={removeFromWishlist}
            onAddToCart={addWishlistToCart}
          />
        </Suspense>
      ) : null}

      <MobileConfirmDialog />
    </div>
  );
}
