import { describe, expect, it } from "vitest";
import {
  BUY_NOW_MODE,
  clearBuyNowItem,
  createBuyNowItem,
  isBuyNowMode,
  readBuyNowItem,
  saveBuyNowItem,
  setBuyNowQty,
  toOrderItems,
} from "@/lib/store/buy-now";
import { STORAGE_KEYS } from "@/lib/Constant";
import { ROUTES } from "@/lib/routes";
import type { Product } from "@/lib/types";

function fakeStorage(initial: Record<string, string> = {}) {
  const data = new Map(Object.entries(initial));
  return {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => void data.set(key, value),
    removeItem: (key: string) => void data.delete(key),
    raw: data,
  };
}

function product(overrides: Partial<Product> = {}): Product {
  return {
    id: "p-1",
    name: "Honeywell Barcode Printer",
    brand: "Honeywell",
    price: 750,
    images: ["https://img.test/a.jpg"],
    stock: 10,
    slug: "honeywell-barcode-printer",
    ...overrides,
  } as Product;
}

describe("createBuyNowItem", () => {
  it("builds a single checkout line from the product", () => {
    const item = createBuyNowItem(product(), "Default", "", 2);
    expect(item).toMatchObject({
      productId: "p-1",
      name: "Honeywell Barcode Printer",
      price: 750,
      qty: 2,
      stock: 10,
      slug: "honeywell-barcode-printer",
    });
  });

  it("caps the quantity at stock and floors it at 1", () => {
    expect(createBuyNowItem(product({ stock: 3 }), "", "", 9)?.qty).toBe(3);
    expect(createBuyNowItem(product(), "", "", 0)?.qty).toBe(1);
  });

  it("returns null when the product is out of stock", () => {
    expect(createBuyNowItem(product({ stock: 0 }), "", "", 1)).toBeNull();
  });

  it("does not look at the cart: stock alone decides", () => {
    expect(createBuyNowItem(product({ stock: 1 }), "", "", 1)?.qty).toBe(1);
  });
});

describe("save / read / clear", () => {
  it("round-trips the item through storage", () => {
    const storage = fakeStorage();
    const item = createBuyNowItem(product(), "", "", 2)!;
    expect(saveBuyNowItem(item, storage)).toBe(true);
    expect(readBuyNowItem(storage)).toEqual(item);
    expect(storage.raw.has(STORAGE_KEYS.BUY_NOW_ITEM)).toBe(true);
  });

  it("replaces a previous item when saving again", () => {
    const storage = fakeStorage();
    saveBuyNowItem(createBuyNowItem(product({ id: "a" }), "", "", 1)!, storage);
    saveBuyNowItem(createBuyNowItem(product({ id: "b" }), "", "", 1)!, storage);
    expect(readBuyNowItem(storage)?.productId).toBe("b");
  });

  it("clear removes it", () => {
    const storage = fakeStorage();
    saveBuyNowItem(createBuyNowItem(product(), "", "", 1)!, storage);
    clearBuyNowItem(storage);
    expect(readBuyNowItem(storage)).toBeNull();
  });

  it("returns null for empty, corrupt or malformed storage", () => {
    expect(readBuyNowItem(fakeStorage())).toBeNull();
    const key = STORAGE_KEYS.BUY_NOW_ITEM;
    expect(readBuyNowItem(fakeStorage({ [key]: "{not json" }))).toBeNull();
    expect(readBuyNowItem(fakeStorage({ [key]: "[]" }))).toBeNull();
    expect(
      readBuyNowItem(fakeStorage({ [key]: JSON.stringify({ productId: "p-1", qty: 0 }) }))
    ).toBeNull();
    expect(
      readBuyNowItem(
        fakeStorage({
          [key]: JSON.stringify({ id: "p", productId: "p", name: "x", price: -5, qty: 1 }),
        })
      )
    ).toBeNull();
  });

  it("save reports failure when storage throws", () => {
    const broken = {
      getItem: () => null,
      setItem: () => {
        throw new Error("quota");
      },
      removeItem: () => {},
    };
    expect(saveBuyNowItem(createBuyNowItem(product(), "", "", 1)!, broken)).toBe(false);
  });
});

describe("setBuyNowQty", () => {
  it("clamps to 1..stock", () => {
    const item = createBuyNowItem(product({ stock: 5 }), "", "", 1)!;
    expect(setBuyNowQty(item, 4).qty).toBe(4);
    expect(setBuyNowQty(item, 99).qty).toBe(5);
    expect(setBuyNowQty(item, 0).qty).toBe(1);
  });
});

describe("toOrderItems", () => {
  it("sends only productId and quantity (never a price)", () => {
    const item = createBuyNowItem(product(), "Black", "L", 2)!;
    expect(toOrderItems(item)).toEqual([{ productId: "p-1", quantity: 2 }]);
  });
});

describe("mode", () => {
  it("only the exact buy-now value counts", () => {
    expect(isBuyNowMode(BUY_NOW_MODE)).toBe(true);
    expect(isBuyNowMode("cart")).toBe(false);
    expect(isBuyNowMode(null)).toBe(false);
    expect(isBuyNowMode(undefined)).toBe(false);
  });

  it("the checkout route carries the same mode value", () => {
    expect(ROUTES.checkoutBuyNow).toBe(`${ROUTES.checkout}?mode=${BUY_NOW_MODE}`);
  });
});
