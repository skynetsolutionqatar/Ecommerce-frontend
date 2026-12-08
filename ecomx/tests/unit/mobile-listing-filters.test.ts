import { describe, expect, it } from "vitest";
import {
  mobileListingProductQuery,
  resolveSheetRouteCategoryId,
} from "@/lib/store/mobile-listing-filters";
import type { ApiCategory } from "@/types/category.types";

function category(_id: string, parent?: string): ApiCategory {
  return { _id, tenantId: "t", name: _id, slug: _id, parent };
}

const categories = [category("drawers"), category("consumables"), category("labels", "consumables")];

describe("resolveSheetRouteCategoryId", () => {
  const resolve = (opts: Partial<Parameters<typeof resolveSheetRouteCategoryId>[1]>) =>
    resolveSheetRouteCategoryId(categories, { next: {}, applied: {}, ...opts });

  it("uses a single ticked department as the route category", () => {
    expect(
      resolve({ next: { categoryId: "drawers", categoryFilterIds: ["drawers"] } })
    ).toBe("drawers");
  });

  it("drops the route category when two departments are ticked", () => {
    expect(
      resolve({
        next: { categoryId: "consumables", categoryFilterIds: ["drawers", "consumables"] },
        routeCategoryId: "drawers",
      })
    ).toBeUndefined();
  });

  it("keeps the department when its subcategory is ticked", () => {
    expect(
      resolve({
        next: { categoryId: "consumables", categoryFilterIds: ["labels"] },
        routeCategoryId: "consumables",
      })
    ).toBe("consumables");
  });

  it("keeps a browsed category when no category is ticked", () => {
    expect(resolve({ routeCategoryId: "labels" })).toBe("labels");
  });

  it("treats an empty sheet selection as all categories", () => {
    expect(
      resolve({
        fromSheet: true,
        applied: { categoryFilterIds: ["labels"] },
        routeCategoryId: "consumables",
      })
    ).toBeUndefined();
    expect(resolve({ fromSheet: true, routeCategoryId: "drawers" })).toBeUndefined();
  });

  it("drops the route category when the tick that set it is removed", () => {
    expect(
      resolve({ applied: { categoryFilterIds: ["drawers"] }, routeCategoryId: "drawers" })
    ).toBeUndefined();
  });
});

describe("mobileListingProductQuery", () => {
  it("maps the sheet filters to product query params", () => {
    expect(
      mobileListingProductQuery({ sale: true, isNew: true, bestseller: true, maxPrice: 300 })
    ).toEqual({ hasDiscount: true, isNew: true, isBestSeller: true, maxPrice: 300 });
  });

  it("omits filters that are off", () => {
    expect(mobileListingProductQuery({ sale: false, isNew: false, bestseller: false })).toEqual({});
  });
});
