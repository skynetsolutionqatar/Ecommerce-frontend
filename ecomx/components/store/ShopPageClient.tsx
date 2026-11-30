"use client";

import ShopPage from "@/components/ShopPage";
import MobileCategoriesTab from "@/components/store/mobile/MobileCategoriesTab";
import MobileDealsTab from "@/components/store/mobile/MobileDealsTab";
import MobileShopListingTab from "@/components/store/mobile/MobileShopListingTab";
import { useStore } from "@/components/StoreProvider";
import {
  isMobileCategoriesTab,
  isMobileDealsTab,
  isMobileShopListingTab,
} from "@/lib/store/mobile-chrome";
import { apiProductToStoreProduct } from "@/lib/store/product-mapper";
import { apiProductToWishlistItem } from "@/lib/store/wishlist-helpers";
import { usePathname, useSearchParams } from "next/navigation";
import { useSyncExternalStore } from "react";
import type { ApiProduct } from "@/types/product.types";

function subscribeDesktopMq(onChange: () => void) {
  const mq = window.matchMedia("(min-width: 768px)");
  mq.addEventListener("change", onChange);
  return () => mq.removeEventListener("change", onChange);
}

function isDesktopShop() {
  return window.matchMedia("(min-width: 768px)").matches;
}

export default function ShopPageClient() {
  const renderDesktopShop = useSyncExternalStore(subscribeDesktopMq, isDesktopShop, () => false);
  const searchParams = useSearchParams();
  const pathname = usePathname() ?? "/shop";
  const category = searchParams.get("category") ?? undefined;
  const {
    cart,
    addToCart,
    buyNow,
    toggleWishlist,
    isWishlisted,
    openProduct,
    goToShop,
    setCartOpen,
    openSearch,
  } = useStore();

  const cartCount = cart.reduce((sum, item) => sum + item.qty, 0);

  const onProductClick = (product: ApiProduct) => {
    openProduct(apiProductToStoreProduct(product));
  };

  const onAddToCart = (product: ApiProduct) => {
    const mapped = apiProductToStoreProduct(product);
    addToCart(mapped, mapped.colors[0]?.name ?? "", mapped.sizes[0] ?? "");
  };

  const onWishlistToggle = (product: ApiProduct) => {
    toggleWishlist(apiProductToWishlistItem(product));
  };

  const showDeals = isMobileDealsTab(searchParams);
  const showListing = isMobileShopListingTab(searchParams);
  const showCategories = isMobileCategoriesTab(pathname, searchParams);

  return (
    <>
      <div className="mobile-shop-mobile-host flex h-full min-h-0 flex-1 flex-col overflow-hidden md:hidden">
        {showDeals ? (
          <MobileDealsTab
            cartCount={cartCount}
            onCartOpen={() => setCartOpen(true)}
            onProductClick={onProductClick}
            onAddToCart={onAddToCart}
            onWishlistToggle={onWishlistToggle}
            isWishlisted={isWishlisted}
          />
        ) : showListing ? (
          <MobileShopListingTab
            cartCount={cartCount}
            onCartOpen={() => setCartOpen(true)}
            onProductClick={onProductClick}
            onAddToCart={onAddToCart}
            onWishlistToggle={onWishlistToggle}
            isWishlisted={isWishlisted}
          />
        ) : showCategories ? (
          <MobileCategoriesTab
            cartCount={cartCount}
            onCartOpen={() => setCartOpen(true)}
            onSearchOpen={(departmentId) => openSearch(departmentId)}
            onProductClick={onProductClick}
            onAddToCart={onAddToCart}
            onWishlistToggle={onWishlistToggle}
            isWishlisted={isWishlisted}
          />
        ) : null}
      </div>

      {renderDesktopShop ? (
        <div className="hidden md:block">
          <ShopPage
            onAddToCart={addToCart}
            onBuyNow={buyNow}
            onWishlistToggle={toggleWishlist}
            isWishlisted={isWishlisted}
            onProductClick={openProduct}
            initialCategory={category}
            onHomeClick={() => goToShop()}
          />
        </div>
      ) : null}
    </>
  );
}