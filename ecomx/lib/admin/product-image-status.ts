import type { ApiProduct } from "@/types/product.types";

export type ProductImageStatus = "missing" | "partial" | "complete";

export const MAX_PRODUCT_IMAGES = 5;

export function productImageUrls(product: Pick<ApiProduct, "thumbnail" | "images">): string[] {
  const urls: string[] = [];
  const seen = new Set<string>();
  const add = (value?: string) => {
    const url = value?.trim();
    if (!url || seen.has(url)) return;
    seen.add(url);
    urls.push(url);
  };
  add(product.thumbnail);
  for (const item of product.images ?? []) add(item);
  return urls;
}

export function deriveProductImageStatus(
  product: Pick<ApiProduct, "thumbnail" | "images">
): ProductImageStatus {
  const thumb = product.thumbnail?.trim() ?? "";
  const images = (product.images ?? []).map((item) => item?.trim()).filter(Boolean);
  if (!thumb && images.length === 0) return "missing";
  if (thumb && images.length > 0) return "complete";
  return "partial";
}

export function productImageStatusLabel(status: ProductImageStatus): string {
  if (status === "missing") return "Missing images";
  if (status === "partial") return "Partial images";
  return "Images complete";
}

export function productImageStatusClass(status: ProductImageStatus): string {
  if (status === "missing") {
    return "bg-red-100 text-red-700 dark:bg-red-500/15 dark:text-red-400";
  }
  if (status === "partial") {
    return "bg-amber-100 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300";
  }
  return "bg-green-100 text-green-700 dark:bg-green-500/15 dark:text-green-400";
}

export function buildGoogleImageQuery(product: ApiProduct): string {
  const category =
    product.categoryId && typeof product.categoryId === "object" ? product.categoryId.name : "";
  const size = product.displaySizes?.filter(Boolean).join(" ") ?? "";
  const weight = product.dimensions?.weight ? `${product.dimensions.weight}g` : "";
  return [product.brand, product.name, product.barcode, size, weight, category, "white background"]
    .map((part) => String(part ?? "").trim())
    .filter(Boolean)
    .join(" ");
}

export function googleImageSearchUrl(query: string): string {
  const params = new URLSearchParams({
    tbm: "isch",
    q: query.trim(),
    tbs: "isz:l",
  });
  return `https://www.google.com/search?${params.toString()}`;
}

export function preferHdImageUrl(url: string): string {
  return url.replace(
    /(https:\/\/(?:images|static)\.openfoodfacts\.org\/images\/products\/.+)\.(?:100|200|400)\.jpg(\?.*)?$/i,
    "$1.full.jpg$2"
  );
}

export function imageUrlFromClipboardText(raw: string): string {
  const text = String(raw || "").trim();
  if (!text) return "";

  const candidates: string[] = [];
  const push = (value: string) => {
    const cleaned = value.trim().replace(/^['"]+|['"]+$/g, "");
    if (cleaned) candidates.push(cleaned);
  };

  for (const match of text.matchAll(/<img[^>]+src=["']([^"']+)["']/gi)) {
    push(match[1] || "");
  }

  try {
    const parsed = new URL(text);
    const nested =
      parsed.searchParams.get("imgurl") ||
      parsed.searchParams.get("mediaurl") ||
      parsed.searchParams.get("image_url");
    if (nested) push(nested);
  } catch {
    // Clipboard text is not a single URL.
  }

  for (const match of text.match(/https?:\/\/[^\s"'<>]+/gi) ?? []) push(match);
  for (const match of text.match(/\/\/[^\s"'<>]+/gi) ?? []) push(match);

  const normalized = candidates
    .map((item) => item.replace(/&amp;/g, "&").replace(/[),.;]+$/, ""))
    .map((item) => (item.startsWith("//") ? `https:${item}` : item))
    .filter((item) => /^https?:\/\//i.test(item));

  const original = normalized.find((item) => !/encrypted-tbn\d*\.gstatic\.com|google\.[^/]+\/images\?/i.test(item));
  return preferHdImageUrl(original || normalized[0] || "");
}
