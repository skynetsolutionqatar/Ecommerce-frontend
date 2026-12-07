"use client";

import { Colors } from "@/lib/theme";

function CartIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <circle cx="9" cy="21" r="1" />
      <circle cx="20" cy="21" r="1" />
      <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6" />
    </svg>
  );
}

const FOOTER_SHELL =
  "mobile-product-footer fixed inset-x-0 bottom-[var(--mobile-tab-bar-footprint,88px)] z-[45] bg-transparent px-4 pb-[max(12px,env(safe-area-inset-bottom))] pt-2 md:hidden";

/** Sticky PDP actions (phone) — same colors/labels as `ProductPurchasePanel` desktop row; no chrome bar (dark-mode safe). */
export default function MobileProductPurchaseFooter({
  outOfStock,
  buying,
  added,
  onAddToCart,
  onBuyNow,
}: {
  outOfStock: boolean;
  buying: boolean;
  added: boolean;
  onAddToCart: () => void;
  onBuyNow: () => void;
}) {
  if (outOfStock) {
    return (
      <footer className={FOOTER_SHELL}>
        <p className="mobile-glass-muted mb-2 text-center text-xs font-semibold text-red-500">
          Currently out of stock — you can keep browsing the store
        </p>
        <button
          type="button"
          disabled
          className="flex min-h-[44px] w-full items-center justify-center rounded-lg border border-gray-200 bg-gray-100 text-sm font-bold text-gray-500"
        >
          Unavailable
        </button>
      </footer>
    );
  }

  return (
    <footer className={FOOTER_SHELL}>
      <div className="flex gap-2.5 shadow-none">
        <button
          type="button"
          onClick={onAddToCart}
          disabled={buying}
          className="flex min-h-[44px] w-full flex-1 items-center justify-center gap-2 rounded-lg border-0 px-4 py-3.5 text-[15px] font-bold text-white shadow-sm transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
          style={{ background: Colors.base_color }}
        >
          <CartIcon className="h-[18px] w-[18px]" />
          {added ? "Added to Cart!" : "Add to Cart"}
        </button>
        <button
          type="button"
          onClick={onBuyNow}
          disabled={buying}
          className="flex min-h-[44px] w-full flex-1 items-center justify-center gap-2 rounded-lg border-0 px-4 py-3.5 text-[15px] font-bold text-white shadow-sm transition-colors hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
          style={{ background: "#111827" }}
        >
          {buying ? "Processing..." : "⚡ Buy Now"}
        </button>
      </div>
    </footer>
  );
}