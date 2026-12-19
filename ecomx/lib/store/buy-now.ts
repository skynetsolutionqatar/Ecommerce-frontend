import { STORAGE_KEYS } from "@/lib/Constant";
import { productToGuestCartItem } from "@/lib/store/cart-helpers";
import type { CartItem, Product } from "@/lib/types";

/**
 * "Buy now" keeps one product outside the cart.
 *
 * The item lives in sessionStorage and checkout reads it when the URL has
 * `?mode=buy-now`. The cart is never touched, and the order is placed with
 * `items: [{ productId, quantity }]` (see `toOrderItems`).
 */

/** Value of the `mode` query param that switches checkout to buy-now. */
export const BUY_NOW_MODE = "buy-now";

type BuyNowStorage = Pick<Storage, "getItem" | "setItem" | "removeItem">;

function defaultStorage(): BuyNowStorage | null {
  if (typeof window === "undefined") return null;
  try {
    return window.sessionStorage;
  } catch {
    return null;
  }
}

export function isBuyNowMode(mode: string | null | undefined): boolean {
  return mode === BUY_NOW_MODE;
}

/** Clamp to 1..stock. Unknown stock means no upper limit. */
function clampQty(qty: number, stock?: number): number {
  const wanted = Math.max(1, Math.floor(Number.isFinite(qty) ? qty : 1));
  return stock != null ? Math.min(wanted, Math.max(1, stock)) : wanted;
}

/**
 * Build the buy-now line. Returns null when the product is out of stock.
 * Only the product's own stock is checked, never what is in the cart.
 */
export function createBuyNowItem(
  product: Product,
  color?: string,
  size?: string,
  qty = 1
): CartItem | null {
  if (product.stock != null && product.stock <= 0) return null;
  return productToGuestCartItem(product, color, size, clampQty(qty, product.stock));
}

export function setBuyNowQty(item: CartItem, qty: number): CartItem {
  return { ...item, qty: clampQty(qty, item.stock) };
}

/** True when saved. False when storage is unavailable or full. */
export function saveBuyNowItem(
  item: CartItem,
  storage: BuyNowStorage | null = defaultStorage()
): boolean {
  if (!storage) return false;
  try {
    storage.setItem(STORAGE_KEYS.BUY_NOW_ITEM, JSON.stringify(item));
    return true;
  } catch {
    return false;
  }
}

function isValidItem(value: unknown): value is CartItem {
  if (typeof value !== "object" || value === null) return false;
  const v = value as Record<string, unknown>;
  return (
    typeof v.id === "string" &&
    typeof v.productId === "string" &&
    v.productId.length > 0 &&
    typeof v.name === "string" &&
    typeof v.price === "number" &&
    Number.isFinite(v.price) &&
    v.price >= 0 &&
    typeof v.qty === "number" &&
    Number.isInteger(v.qty) &&
    v.qty >= 1 &&
    (v.stock === undefined || (typeof v.stock === "number" && Number.isFinite(v.stock)))
  );
}

/** The saved string as stored, for `useSyncExternalStore` (a stable primitive). */
export function readBuyNowRaw(
  storage: BuyNowStorage | null = defaultStorage()
): string | null {
  try {
    return storage?.getItem(STORAGE_KEYS.BUY_NOW_ITEM) ?? null;
  } catch {
    return null;
  }
}

/** Parse and validate a saved string. Null for anything that is not a valid line. */
export function parseBuyNowItem(raw: string | null | undefined): CartItem | null {
  if (!raw) return null;
  try {
    const parsed: unknown = JSON.parse(raw);
    return isValidItem(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

export function readBuyNowItem(
  storage: BuyNowStorage | null = defaultStorage()
): CartItem | null {
  return parseBuyNowItem(readBuyNowRaw(storage));
}

export function clearBuyNowItem(storage: BuyNowStorage | null = defaultStorage()): void {
  try {
    storage?.removeItem(STORAGE_KEYS.BUY_NOW_ITEM);
  } catch {
    // Nothing to clean up if storage is unavailable.
  }
}

/** Order payload lines: the server prices them, so no price is sent. */
export function toOrderItems(item: CartItem): { productId: string; quantity: number }[] {
  return [{ productId: item.productId, quantity: item.qty }];
}
