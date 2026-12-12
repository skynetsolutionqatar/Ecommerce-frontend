import { describe, expect, it } from "vitest";
import {
  googleImageSearchUrl,
  imageUrlFromClipboardText,
  preferHdImageUrl,
} from "@/lib/admin/product-image-status";

describe("product image clipboard and HD URLs", () => {
  it("opens Google Images with the large-size filter", () => {
    expect(googleImageSearchUrl("scale white background")).toContain("tbs=isz%3Al");
  });

  it("reads a copied image address, including Google imgurl links", () => {
    expect(imageUrlFromClipboardText("https://cdn.example.com/product.jpg")).toBe(
      "https://cdn.example.com/product.jpg"
    );
    expect(
      imageUrlFromClipboardText(
        "https://www.google.com/imgres?imgurl=https%3A%2F%2Fcdn.example.com%2Fhd.png&imgrefurl=https%3A%2F%2Fexample.com"
      )
    ).toBe("https://cdn.example.com/hd.png");
    expect(imageUrlFromClipboardText('<img src="https://cdn.example.com/paste.webp">')).toBe(
      "https://cdn.example.com/paste.webp"
    );
  });

  it("prefers the full Open Food Facts image", () => {
    expect(
      preferHdImageUrl("https://images.openfoodfacts.org/images/products/301/762/042/2003/front_en.879.400.jpg")
    ).toBe("https://images.openfoodfacts.org/images/products/301/762/042/2003/front_en.879.full.jpg");
  });
});
