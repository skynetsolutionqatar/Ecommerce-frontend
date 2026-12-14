import { describe, expect, it } from "vitest";
import { buildRobots, buildSitemap, resolveSiteUrl } from "@/lib/seo";

const SITE = "https://store.example.com";

describe("resolveSiteUrl", () => {
  it("uses the configured URL without a trailing slash", () => {
    expect(resolveSiteUrl("https://shop.example.com/")).toBe("https://shop.example.com");
  });

  it("falls back to the production store when unset or blank", () => {
    expect(resolveSiteUrl(undefined)).toBe("https://store.skynetqatar.com");
    expect(resolveSiteUrl("  ")).toBe("https://store.skynetqatar.com");
  });
});

describe("buildSitemap", () => {
  it("always lists the home, shop and cookie policy pages", () => {
    expect(buildSitemap(SITE, [], []).map((e) => e.url)).toEqual([
      `${SITE}/`,
      `${SITE}/shop`,
      `${SITE}/pages/cookie-policy`,
    ]);
  });

  it("adds active products with their last update date", () => {
    const entries = buildSitemap(
      SITE,
      [{ slug: "thermal-printer", status: "active", updatedAt: "2026-10-01T00:00:00.000Z" }],
      []
    );
    expect(entries).toContainEqual({
      url: `${SITE}/product/thermal-printer`,
      lastModified: "2026-10-01T00:00:00.000Z",
    });
  });

  it("leaves out draft and archived products and unpublished pages", () => {
    const urls = buildSitemap(
      SITE,
      [
        { slug: "draft-item", status: "draft" },
        { slug: "old-item", status: "archived" },
      ],
      [{ slug: "hidden", isPublished: false }]
    ).map((e) => e.url);
    expect(urls.join(" ")).not.toMatch(/draft-item|old-item|hidden/);
  });

  it("escapes slugs and lists each URL once", () => {
    const urls = buildSitemap(
      SITE,
      [{ slug: "a&b c", status: "active" }],
      [
        { slug: "faq", isPublished: true },
        { slug: "cookie-policy", isPublished: true },
      ]
    ).map((e) => e.url);
    expect(urls).toContain(`${SITE}/product/a%26b%20c`);
    expect(urls).toContain(`${SITE}/pages/faq`);
    expect(urls.filter((u) => u.endsWith("/cookie-policy"))).toHaveLength(1);
  });
});

describe("buildRobots", () => {
  it("blocks private areas, allows the storefront and points to the sitemap", () => {
    const robots = buildRobots(SITE);
    expect(robots.sitemap).toBe(`${SITE}/sitemap.xml`);
    expect(robots.rules).toMatchObject({ userAgent: "*", allow: "/" });
    const rules = robots.rules as { disallow: string[] };
    expect(rules.disallow).toEqual(
      expect.arrayContaining(["/admin", "/account", "/checkout", "/orders", "/login"])
    );
    expect(rules.disallow).not.toContain("/");
  });
});
