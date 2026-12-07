"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Bookmark, ChevronDown, ChevronLeft, MapPin, Minus, Plus, ShoppingCart, Trash2 } from "lucide-react";
import StoreImage from "@/components/StoreImage";
import MobileDeliveryAreaSheet from "@/components/store/mobile/MobileDeliveryAreaSheet";
import { useProducts } from "@/hooks/useProducts";
import { PRODUCT_STATUS } from "@/lib/Constant";
import { ROUTES } from "@/lib/routes";
import { useDeliveryAreaLabel } from "@/hooks/useDeliveryAreaLabel";
import { hasSavedDeliveryArea, loadCheckoutProgress } from "@/lib/store/checkout-address-cache";
import { apiProductImage } from "@/lib/store/api-product-display";
import {
  mobileProductImageFrameClass,
  productImageClass,
  productImageSurfaceClass,
} from "@/lib/store/product-image-utils";
import { showInfo, showSuccess } from "@/lib/toast";
import { formatPrice } from "@/lib/utils";
import type { CartItem, WishlistItem } from "@/lib/types";
import type { ApiProduct } from "@/types/product.types";
import { MobileProductRailCardSkeleton } from "@/components/store/mobile/MobileSkeletons";

function itemCountLabel(count: number) {
  return `${count} ${count === 1 ? "item" : "items"}`;
}

function CartDeliverToRow({ areaLabel, onPress }: { areaLabel: string; onPress: () => void }) {
  return (
    <button
      type="button"
      onClick={onPress}
      className="mobile-glass-panel flex w-full items-center gap-3 rounded-xl px-3.5 py-3 text-left"
    >
      <span className="mobile-glass-icon flex h-10 w-10 shrink-0 items-center justify-center rounded-xl">
        <MapPin className="h-5 w-5" strokeWidth={1.85} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="mobile-chrome-muted block text-[11px] font-bold uppercase tracking-wide">
          Deliver to
        </span>
        <span className="mobile-chrome-title block truncate text-[15px] font-extrabold">{areaLabel}</span>
      </span>
      <ChevronDown className="mobile-chrome-muted h-4 w-4 shrink-0" />
    </button>
  );
}

function deliveryChargeLabel(): string {
  const status = loadCheckoutProgress()?.deliveryStatus;
  if (!status?.deliverable || typeof status.deliveryCharge !== "number") return "At checkout";
  return status.deliveryCharge > 0 ? formatPrice(status.deliveryCharge) : "Free";
}

function toPayAmount(subtotal: number): number {
  const status = loadCheckoutProgress()?.deliveryStatus;
  if (status?.deliverable && typeof status.deliveryCharge === "number") {
    return subtotal + status.deliveryCharge;
  }
  return subtotal;
}

export default function MobileCartScreen({
  cart,
  onClose,
  onUpdate,
  onRemove,
  onGoToShop,
  onRefresh,
  isWishlisted,
  onToggleWishlist,
  onAddProduct,
  onOpenProduct,
}: {
  cart: CartItem[];
  onClose: () => void;
  onUpdate: (id: string, qty: number) => void;
  onRemove: (id: string) => void;
  onGoToShop?: () => void;
  onRefresh?: () => void;
  isWishlisted?: (productId: string) => boolean;
  onToggleWishlist?: (item: WishlistItem) => void;
  onAddProduct?: (product: ApiProduct) => void;
  onOpenProduct?: (product: ApiProduct) => void;
}) {
  const router = useRouter();
  const { areaLabel, refreshAreaLabel } = useDeliveryAreaLabel();
  const [areaOpen, setAreaOpen] = useState(false);
  const [suggestTab, setSuggestTab] = useState<"buys" | "picks">("buys");
  const hasItems = cart.length > 0;
  const count = cart.reduce((sum, item) => sum + item.qty, 0);
  const subtotal = cart.reduce((sum, item) => sum + item.price * item.qty, 0);
  const payable = toPayAmount(subtotal);
  const blocked = cart.some((item) => item.stock != null && item.stock <= 0);

  const bestBuys = useProducts(
    { status: PRODUCT_STATUS.ACTIVE, isBestSeller: true, limit: 8 },
    !hasItems
  );
  const topPicks = useProducts(
    { status: PRODUCT_STATUS.ACTIVE, sortBy: "averageRating", sortOrder: "desc", limit: 8 },
    !hasItems
  );
  const suggestions = useMemo(
    () => (suggestTab === "buys" ? bestBuys.data?.products : topPicks.data?.products) ?? [],
    [bestBuys.data?.products, suggestTab, topPicks.data?.products]
  );

  useEffect(() => {
    // html sets its own overflow on the mobile shell, so lock both or the page behind keeps scrolling.
    const html = document.documentElement;
    const prevBody = document.body.style.overflow;
    const prevHtml = html.style.overflow;
    document.body.style.overflow = "hidden";
    html.style.overflow = "hidden";
    onRefresh?.();
    return () => {
      document.body.style.overflow = prevBody;
      html.style.overflow = prevHtml;
    };
    // Refresh once when the phone cart opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const placeOrder = () => {
    if (blocked) {
      showInfo("Remove or update unavailable items before checkout.");
      return;
    }
    if (!hasSavedDeliveryArea()) {
      showInfo("Choose your delivery area to continue.");
      setAreaOpen(true);
      return;
    }
    router.replace(ROUTES.checkout);
  };

  const saveForLater = (item: CartItem) => {
    if (onToggleWishlist && !isWishlisted?.(item.productId)) {
      onToggleWishlist({
        id: item.productId,
        name: item.name,
        brand: item.brand,
        price: item.price,
        img: item.img,
      });
    }
    onUpdate(item.id, 0);
    showSuccess("Saved for later in your wishlist");
  };

  return (
    <div className="mobile-cart-screen mobile-canvas-bg fixed inset-0 z-[151] flex flex-col overscroll-none">
      <header className="mobile-chrome-header flex shrink-0 items-center gap-2 border-b px-2 pb-3 pt-[max(10px,env(safe-area-inset-top))]">
        <button
          type="button"
          onClick={onClose}
          className="mobile-chrome-icon-btn flex h-11 w-11 shrink-0 items-center justify-center rounded-full border-0 bg-transparent"
          aria-label="Back"
        >
          <ChevronLeft className="h-6 w-6" strokeWidth={2.2} />
        </button>
        <div className="min-w-0 flex-1">
          <h1 className="mobile-chrome-title text-lg font-extrabold leading-tight">My cart</h1>
          <p className="mobile-chrome-muted text-xs">{itemCountLabel(count)} · Skynet Store</p>
        </div>
      </header>

      <div
        className={`mobile-scroll-pane min-h-0 flex-1 overflow-y-auto px-4 pt-3.5 ${
          hasItems
            ? "pb-[calc(var(--mobile-tab-bar-footprint,88px)+6rem)]"
            : "pb-[calc(var(--mobile-tab-bar-footprint,88px)+1rem)]"
        }`}
      >
        {hasItems ? (
          <div className="flex flex-col gap-3">
            <CartDeliverToRow areaLabel={areaLabel} onPress={() => setAreaOpen(true)} />

            {cart.map((item) => {
              const out = item.stock != null && item.stock <= 0;
              const low = item.stock != null && item.stock > 0 && item.qty >= item.stock;
              return (
                <article key={item.id} className="mobile-glass-panel flex flex-col gap-3 rounded-xl p-3.5">
                  <button
                    type="button"
                    onClick={() => item.slug && router.push(ROUTES.product(item.slug))}
                    className="flex gap-3 border-0 bg-transparent p-0 text-left"
                  >
                    <span
                      className={`${mobileProductImageFrameClass} h-[84px] w-[84px] ${out ? "opacity-50" : ""}`}
                    >
                      <StoreImage src={item.img} alt="" className={productImageClass("p-1.5")} />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="mobile-chrome-title line-clamp-2 text-sm font-semibold leading-[19px]">
                        {item.name}
                      </span>
                      <span
                        className={`mobile-chrome-title mt-1.5 block text-base font-extrabold ${out ? "opacity-45" : ""}`}
                      >
                        {formatPrice(item.price)}
                      </span>
                      {out ? (
                        <span className="mt-1 inline-flex rounded-full bg-red-50 px-2 py-0.5 text-[11.5px] font-bold text-red-600">
                          Out of stock · remove to check out
                        </span>
                      ) : low ? (
                        <span className="mt-1 inline-flex rounded-full bg-amber-50 px-2 py-0.5 text-[11.5px] font-bold text-amber-700">
                          Only {item.stock} left
                        </span>
                      ) : null}
                    </span>
                  </button>
                  <div className="flex items-center gap-2.5">
                    <div className="mobile-chrome-segment flex h-[42px] items-center overflow-hidden rounded-lg border">
                      <button
                        type="button"
                        className="mobile-chrome-toolbar-btn flex h-[42px] w-9 items-center justify-center border-0"
                        aria-label="Decrease quantity"
                        onClick={() => onUpdate(item.id, item.qty - 1)}
                      >
                        <Minus className="h-4 w-4" />
                      </button>
                      <span className="mobile-chrome-title w-6 text-center text-sm font-bold">{item.qty}</span>
                      <button
                        type="button"
                        className="mobile-chrome-toolbar-btn flex h-[42px] w-9 items-center justify-center border-0 disabled:opacity-40"
                        aria-label="Increase quantity"
                        disabled={out || (item.stock != null && item.qty >= item.stock)}
                        onClick={() => onUpdate(item.id, item.qty + 1)}
                      >
                        <Plus className="h-4 w-4" />
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => saveForLater(item)}
                      className="mobile-chrome-accent flex h-[42px] flex-1 items-center justify-center gap-1.5 border-0 bg-transparent text-[13px] font-bold"
                    >
                      <Bookmark className="h-4 w-4" strokeWidth={1.9} />
                      Save for later
                    </button>
                    <button type="button" onClick={() => onRemove(item.id)} className="flex h-[42px] w-[42px] items-center justify-center rounded-lg border-0 bg-red-50 text-red-600" aria-label={`Remove ${item.name} from cart`}>
                      <Trash2 className="h-[18px] w-[18px]" />
                    </button>
                  </div>
                </article>
              );
            })}

            <section className="mobile-glass-panel rounded-xl p-4">
              <h2 className="mobile-chrome-title mb-2 text-base font-extrabold">Bill details</h2>
              <div className="mobile-chrome-muted flex justify-between text-sm">
                <span>Item total</span>
                <span>{formatPrice(subtotal)}</span>
              </div>
              <div className="mobile-chrome-muted mt-2 flex justify-between text-sm">
                <span>Delivery</span>
                <span>{deliveryChargeLabel()}</span>
              </div>
              <div className="mobile-chrome-muted mt-2 flex justify-between text-sm">
                <span>VAT</span>
                <span>Included</span>
              </div>
              <div className="mobile-chrome-title mt-2.5 flex justify-between border-t border-dashed border-[color:var(--mobile-chrome-header-border)] pt-2.5 text-[17px] font-extrabold">
                <span>To pay</span>
                <span>{formatPrice(payable)}</span>
              </div>
            </section>
          </div>
        ) : (
          <div className="flex flex-col gap-5 pt-1">
            <CartDeliverToRow areaLabel={areaLabel} onPress={() => setAreaOpen(true)} />
            <div className="flex flex-col items-center gap-4 px-2 pt-2">
              <div className="mobile-glass-panel relative flex h-[130px] w-[140px] items-center justify-center rounded-[40px]">
                <ShoppingCart className="mobile-chrome-accent h-20 w-20" strokeWidth={1.3} />
                <span className="absolute right-6 top-0 flex h-11 w-11 items-center justify-center rounded-full bg-emerald-600 text-[26px] font-bold text-white">0</span>
              </div>
              <p className="mobile-chrome-title text-center text-[21px]">Your Cart is Empty!</p>
              <button
                type="button"
                onClick={() => {
                  onGoToShop?.();
                  onClose();
                }}
                className="mobile-cart-cta h-12 w-full rounded-lg border-0 text-lg font-bold"
              >
                Start Shopping
              </button>
            </div>
            <div>
              <div className="mb-3 flex justify-center gap-8">
                {(["buys", "picks"] as const).map((tab) => (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => setSuggestTab(tab)}
                    className={`border-0 bg-transparent pb-1.5 text-[15px] ${
                      suggestTab === tab
                        ? "mobile-chrome-title border-b-2 border-[color:var(--mobile-chrome-accent)] font-extrabold"
                        : "mobile-chrome-muted font-semibold"
                    }`}
                  >
                    {tab === "buys" ? "Best Buys" : "Top Picks"}
                  </button>
                ))}
              </div>
              <div className="flex gap-2.5 overflow-x-auto pb-2">
                {bestBuys.isLoading || topPicks.isLoading ? (
                  <MobileProductRailCardSkeleton count={4} />
                ) : (
                  suggestions.map((product) => {
                    const image = apiProductImage(product);
                    return (
                      <div
                        key={product._id}
                        className="mobile-glass-panel w-[132px] shrink-0 overflow-hidden rounded-lg text-left"
                      >
                        <button
                          type="button"
                          onClick={() => onOpenProduct?.(product)}
                          className="block w-full border-0 bg-transparent p-0 text-left"
                        >
                          <span className={`block aspect-square ${productImageSurfaceClass}`}>
                            {image ? <StoreImage src={image} alt="" className="h-full w-full object-contain p-2" /> : null}
                          </span>
                          <span className="block px-2 pb-2 pt-1">
                            <span className="mobile-chrome-title line-clamp-2 min-h-8 text-[12px] leading-4">
                              {product.name}
                            </span>
                            <span className="mobile-chrome-title mt-0.5 block text-[13px] font-extrabold">
                              {formatPrice(product.price)}
                            </span>
                          </span>
                        </button>
                        {onAddProduct ? (
                          <button
                            type="button"
                            onClick={() => onAddProduct(product)}
                            className="mobile-cart-cta mx-2 mb-2 rounded-md border-0 px-2.5 py-1 text-[11px] font-bold"
                          >
                            Add
                          </button>
                        ) : null}
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </div>
        )}
      </div>

      {hasItems ? (
        <footer className="mobile-cart-footer absolute inset-x-0 bottom-[var(--mobile-tab-bar-footprint,88px)] flex items-center gap-3.5 rounded-t-2xl border-t px-4 pb-[max(14px,env(safe-area-inset-bottom))] pt-3.5">
          <div>
            <p className="mobile-chrome-muted text-xs">Total</p>
            <p className="mobile-chrome-title text-xl font-extrabold leading-6">{formatPrice(payable)}</p>
          </div>
          <button type="button" onClick={placeOrder} className="mobile-cart-cta h-12 flex-1 rounded-lg border-0 text-base font-bold">
            Place order
          </button>
        </footer>
      ) : null}

      <MobileDeliveryAreaSheet
        open={areaOpen}
        aboveStoreTabBar
        onClose={() => {
          setAreaOpen(false);
          refreshAreaLabel();
        }}
      />
    </div>
  );
}
