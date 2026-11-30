import { describe, expect, it } from "vitest";
import { apiResourcePath, encodeApiPathSegment } from "@/lib/api/path-segment";

describe("encodeApiPathSegment", () => {
  it("encodes slash and traversal characters in ids", () => {
    expect(encodeApiPathSegment("507f1f77bcf86cd799439011")).toBe(
      "507f1f77bcf86cd799439011"
    );
    expect(encodeApiPathSegment("evil/extra")).toBe("evil%2Fextra");
    expect(encodeApiPathSegment("..%2fadmin")).toBe("..%252fadmin");
  });

  it("rejects empty ids", () => {
    expect(() => encodeApiPathSegment("")).toThrow(/Invalid resource id/);
    expect(() => encodeApiPathSegment("   ")).toThrow(/Invalid resource id/);
  });
});

describe("apiResourcePath", () => {
  it("builds encoded resource paths", () => {
    expect(apiResourcePath("/products", "abc/def")).toBe("/products/abc%2Fdef");
    expect(apiResourcePath("/orders/my", "id1", "invoice")).toBe(
      "/orders/my/id1/invoice"
    );
  });
});