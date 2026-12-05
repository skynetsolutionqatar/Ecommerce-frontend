"use client";

import type { ReactNode } from "react";
import { ShoppingCart } from "lucide-react";

export default function MobileTabTitleHeader({
  title,
  search,
  children,
  cartCount,
  onCartOpen,
}: {
  title: string;
  /** Sits between the screen title (left) and cart (right) on one row — shop / deals chrome. */
  search?: ReactNode;
  children?: ReactNode;
  cartCount: number;
  onCartOpen: () => void;
}) {
  return (
    <header
      className="mobile-canvas-bg px-4 pb-3.5"
      style={{ paddingTop: "max(10px, env(safe-area-inset-top))" }}
    >
      <div className="flex items-center gap-2">
        <h1 className="mobile-chrome-title max-w-[32%] shrink-0 truncate text-[22px] font-extrabold leading-tight sm:max-w-[36%]">
          {title}
        </h1>
        {search ? <div className="mobile-tab-title-header__search min-h-[40px] min-w-0 flex-1">{search}</div> : null}
        <button
          type="button"
          onClick={onCartOpen}
          className="mobile-glass-panel mobile-chrome-accent relative flex h-10 w-10 shrink-0 items-center justify-center rounded-full shadow-sm"
          aria-label="Open cart"
        >
          <ShoppingCart className="h-[18px] w-[18px]" strokeWidth={1.9} />
          {cartCount > 0 ? (
            <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-500 px-0.5 text-[9px] font-black text-white">
              {cartCount > 9 ? "9+" : cartCount}
            </span>
          ) : null}
        </button>
      </div>
      {children ? <div className="mt-3 flex w-full min-w-0 flex-col gap-2">{children}</div> : null}
    </header>
  );
}