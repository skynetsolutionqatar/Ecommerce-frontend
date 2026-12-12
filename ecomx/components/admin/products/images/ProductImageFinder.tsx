"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import ProductImageEditor from "./ProductImageEditor";
import { PRODUCT_KEY, PRODUCTS_KEY } from "@/hooks/useProducts";
import { blobToFile } from "@/lib/admin/product-image-editor";
import {
  buildGoogleImageQuery,
  deriveProductImageStatus,
  googleImageSearchUrl,
  imageUrlFromClipboardText,
  MAX_PRODUCT_IMAGES,
  preferHdImageUrl,
  productImageStatusClass,
  productImageStatusLabel,
  productImageUrls,
} from "@/lib/admin/product-image-status";
import { resolveCategoryName } from "@/lib/admin/product-form";
import {
  productImageApi,
  type ImageSuggestionGroup,
} from "@/lib/api/product-image.api";
import { showError, showSuccess } from "@/lib/toast";
import type { ApiProduct, ProductQueryParams } from "@/types/product.types";

interface ProductImageFinderProps {
  product: ApiProduct;
  filters?: ProductQueryParams;
  onClose: () => void;
  onProductChange?: (product: ApiProduct) => void;
}

const ALLOWED_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);
const MAX_SOURCE_BYTES = 12 * 1024 * 1024;
const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;

export default function ProductImageFinder({
  product: initialProduct,
  filters,
  onClose,
  onProductChange,
}: ProductImageFinderProps) {
  const queryClient = useQueryClient();
  const [product, setProduct] = useState(initialProduct);
  const [googleQuery, setGoogleQuery] = useState(() => buildGoogleImageQuery(initialProduct));
  const [urlValue, setUrlValue] = useState("");
  const [groups, setGroups] = useState<ImageSuggestionGroup[]>([]);
  const [suggestionState, setSuggestionState] = useState<"idle" | "loading" | "empty" | "error">("idle");
  const [suggestionError, setSuggestionError] = useState("");
  const [selectedUrls, setSelectedUrls] = useState<string[]>([]);
  const [editorSrc, setEditorSrc] = useState("");
  const [editedBlob, setEditedBlob] = useState<Blob | null>(null);
  const [outputMeta, setOutputMeta] = useState({ width: 800, height: 800, quality: 85 });
  const [dirty, setDirty] = useState(false);
  const [rightsConfirmed, setRightsConfirmed] = useState(false);
  const [asPrimary, setAsPrimary] = useState(false);
  const [replaceUrl, setReplaceUrl] = useState("");
  const [queue, setQueue] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [importing, setImporting] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [confirmClose, setConfirmClose] = useState(false);
  const [confirmRemove, setConfirmRemove] = useState<string | null>(null);
  const [confirmReplace, setConfirmReplace] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const localUrls = useRef<string[]>([]);

  const urls = useMemo(() => productImageUrls(product), [product]);
  const status = deriveProductImageStatus(product);
  const remaining = Math.max(0, MAX_PRODUCT_IMAGES - urls.length);

  const refreshCaches = useCallback(() => {
    void queryClient.invalidateQueries({ queryKey: [PRODUCTS_KEY] });
    void queryClient.invalidateQueries({ queryKey: [PRODUCT_KEY] });
  }, [queryClient]);

  const handleBlobChange = useCallback(
    (blob: Blob | null, meta?: { width: number; height: number; quality: number }) => {
      setEditedBlob(blob);
      if (meta) setOutputMeta(meta);
    },
    []
  );

  const applyProduct = (next: ApiProduct) => {
    setProduct(next);
    onProductChange?.(next);
    refreshCaches();
  };

  useEffect(() => {
    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      setSuggestionState("loading");
      setSuggestionError("");
      void productImageApi
        .suggestions(
          {
            barcode: product.barcode || undefined,
            name: product.name,
            brand: product.brand || undefined,
          },
          controller.signal
        )
        .then((data) => {
          if (controller.signal.aborted) return;
          const next = data.groups ?? [];
          setGroups(next);
          const count = next.reduce(
            (sum, group) => sum + group.products.reduce((inner, item) => inner + item.images.length, 0),
            0
          );
          setSuggestionState(count ? "idle" : "empty");
        })
        .catch((err: unknown) => {
          if (controller.signal.aborted) return;
          setGroups([]);
          setSuggestionState("error");
          setSuggestionError(err instanceof Error ? err.message : "Suggestions unavailable");
        });
    }, 400);

    return () => {
      controller.abort();
      window.clearTimeout(timer);
    };
  }, [product._id, product.barcode, product.brand, product.name]);

  const openEditor = (src: string) => {
    setEditorSrc(src);
    setEditedBlob(null);
    setDirty(true);
  };

  const importRemote = async (url: string) => {
    setImporting(true);
    try {
      const preview = await productImageApi.importUrl(preferHdImageUrl(url));
      openEditor(preview.preview);
    } catch (err) {
      showError(err, "Could not import that image");
    } finally {
      setImporting(false);
    }
  };

  const acceptFiles = async (files: File[]) => {
    const accepted = files.filter((file) => ALLOWED_TYPES.has(file.type) && file.size <= MAX_SOURCE_BYTES);
    if (!accepted.length) {
      showError("Use JPEG, PNG, or WebP images up to 12MB");
      return;
    }
    const [first, ...rest] = accepted;
    const firstUrl = URL.createObjectURL(first);
    localUrls.current.push(firstUrl);
    const restUrls = rest.slice(0, Math.max(0, remaining)).map((file) => {
      const url = URL.createObjectURL(file);
      localUrls.current.push(url);
      return url;
    });
    setQueue((prev) => [...prev, ...restUrls]);
    openEditor(firstUrl);
  };

  const readClipboardImageUrl = async () => {
    if (navigator.clipboard?.read) {
      try {
        const items = await navigator.clipboard.read();
        for (const item of items) {
          if (item.types.includes("text/html")) {
            const html = await (await item.getType("text/html")).text();
            const fromHtml = imageUrlFromClipboardText(html);
            if (fromHtml) return fromHtml;
          }
          if (item.types.includes("text/plain")) {
            const text = await (await item.getType("text/plain")).text();
            const fromText = imageUrlFromClipboardText(text);
            if (fromText) return fromText;
          }
        }
      } catch {
        // Fall through to plain-text clipboard access.
      }
    }
    if (!navigator.clipboard?.readText) return "";
    return imageUrlFromClipboardText(await navigator.clipboard.readText());
  };

  const pasteCopiedUrl = async (quiet = false) => {
    try {
      const url = await readClipboardImageUrl();
      if (!url) {
        if (!quiet) showError("Copy an image address, then click the URL field or Paste copied URL.");
        return;
      }
      setUrlValue(url);
      await importRemote(url);
    } catch {
      if (!quiet) showError("Clipboard permission was blocked. Paste the image URL into the field.");
    }
  };

  useEffect(() => {
    const onPaste = (event: ClipboardEvent) => {
      const items = event.clipboardData?.items;
      if (!items) return;
      const files: File[] = [];
      for (const item of items) {
        if (item.kind === "file" && item.type.startsWith("image/")) {
          const file = item.getAsFile();
          if (file) files.push(file);
        }
      }
      if (files.length) {
        event.preventDefault();
        void acceptFiles(files);
        return;
      }
      const target = event.target as HTMLElement | null;
      const typingElsewhere =
        target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement
          ? target.getAttribute("aria-label") !== "Product image URL" && target.type !== "file"
          : false;
      if (typingElsewhere && target?.getAttribute("aria-label") !== "Product image URL") return;
      const pasted =
        imageUrlFromClipboardText(event.clipboardData?.getData("text/html") || "") ||
        imageUrlFromClipboardText(event.clipboardData?.getData("text") || "");
      if (!pasted) return;
      event.preventDefault();
      setUrlValue(pasted);
      void importRemote(pasted);
    };
    window.addEventListener("paste", onPaste);
    return () => window.removeEventListener("paste", onPaste);
    // acceptFiles closes over remaining; paste should use latest handler.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [remaining]);

  useEffect(() => {
    const bucket = localUrls;
    return () => {
      bucket.current.forEach((url) => URL.revokeObjectURL(url));
    };
  }, []);

  const pasteFromClipboard = async () => {
    if (!navigator.clipboard?.read) {
      showError("Clipboard images are not available here. Paste with Ctrl+V or Command+V, or upload a file.");
      return;
    }
    try {
      const items = await navigator.clipboard.read();
      const files: File[] = [];
      for (const item of items) {
        const type = item.types.find((entry) => ALLOWED_TYPES.has(entry));
        if (!type) continue;
        const blob = await item.getType(type);
        files.push(new File([blob], `clipboard.${type.split("/")[1]}`, { type }));
      }
      if (!files.length) {
        showError("Clipboard does not contain a JPEG, PNG, or WebP image");
        return;
      }
      await acceptFiles(files);
    } catch {
      showError("Clipboard permission was blocked. Paste with Ctrl+V or Command+V instead.");
    }
  };

  const saveImage = async (goNext: boolean) => {
    if (!editorSrc || !editedBlob) {
      if (goNext) {
        await openNext();
        return;
      }
      showError("Choose and preview an image before saving");
      return;
    }
    if (!rightsConfirmed) {
      showError("Confirm you have rights to use this image");
      return;
    }
    if (replaceUrl) {
      setConfirmReplace(true);
      return;
    }
    await persistImage(goNext);
  };

  const persistImage = async (goNext: boolean) => {
    if (!editedBlob) return;
    setBusy(true);
    try {
      let uploadBlob = editedBlob;
      if (uploadBlob.size > MAX_UPLOAD_BYTES) {
        showError("Edited image is larger than 5MB. Lower quality or size, then save again.");
        return;
      }
      const form = new FormData();
      form.append("image", blobToFile(uploadBlob));
      form.append("rightsConfirmed", "true");
      form.append("asPrimary", asPrimary || urls.length === 0 ? "true" : "false");
      form.append("mode", replaceUrl ? "replace" : "append");
      if (replaceUrl) {
        form.append("replaceUrl", replaceUrl);
        form.append("confirmReplace", "true");
      }
      form.append("width", String(outputMeta.width));
      form.append("height", String(outputMeta.height));
      form.append("quality", String(outputMeta.quality));
      const result = await productImageApi.assign(product._id, form);
      applyProduct(result.product);
      showSuccess("Product image saved");
      setEditorSrc("");
      setEditedBlob(null);
      setDirty(false);
      setReplaceUrl("");
      setAsPrimary(false);
      if (queue.length) {
        const [next, ...rest] = queue;
        setQueue(rest);
        openEditor(next);
        return;
      }
      if (goNext) await openNext();
    } catch (err) {
      showError(err, "Could not save image");
    } finally {
      setBusy(false);
      setConfirmReplace(false);
    }
  };

  const openNext = async () => {
    setBusy(true);
    try {
      const data = await productImageApi.nextPending(product._id, {
        ...filters,
        status: filters?.status ?? "all",
      });
      if (!data.product) {
        showSuccess("No more products need images");
        onClose();
        return;
      }
      setProduct(data.product);
      setGoogleQuery(buildGoogleImageQuery(data.product));
      setEditorSrc("");
      setEditedBlob(null);
      setDirty(false);
      setSelectedUrls([]);
      setQueue([]);
      setReplaceUrl("");
      setRightsConfirmed(false);
      onProductChange?.(data.product);
    } catch (err) {
      showError(err, "Could not load the next product");
    } finally {
      setBusy(false);
    }
  };

  const saveGallery = async (images: string[], thumbnail: string, remove = false) => {
    setBusy(true);
    try {
      const result = await productImageApi.updateGallery(product._id, {
        images,
        thumbnail,
        confirmRemove: remove,
      });
      applyProduct(result.product);
      showSuccess(remove ? "Image removed" : "Images updated");
    } catch (err) {
      showError(err, "Could not update images");
    } finally {
      setBusy(false);
      setConfirmRemove(null);
    }
  };

  const moveImage = (index: number, direction: -1 | 1) => {
    const next = [...(product.images?.length ? product.images : urls)];
    const target = index + direction;
    if (target < 0 || target >= next.length) return;
    const copy = [...next];
    const [item] = copy.splice(index, 1);
    copy.splice(target, 0, item);
    void saveGallery(copy, product.thumbnail || copy[0] || "");
  };

  const requestClose = () => {
    if (dirty || editorSrc) {
      setConfirmClose(true);
      return;
    }
    onClose();
  };

  const btn =
    "inline-flex items-center justify-center rounded-md border border-border bg-card px-3 py-2 text-sm font-semibold hover:bg-muted/60 disabled:opacity-50";

  return (
    <>
      <Dialog open onOpenChange={(open) => { if (!open) requestClose(); }}>
        <DialogContent className="z-[220] max-h-[92vh] w-[min(96vw,72rem)] max-w-none overflow-y-auto sm:max-w-none">
          <DialogHeader>
            <DialogTitle>Find images</DialogTitle>
            <DialogDescription>
              Assign images for this product. Existing images stay until you replace or remove them.
            </DialogDescription>
          </DialogHeader>

          <div className="grid gap-3 rounded-xl border border-border p-3 sm:grid-cols-2 lg:grid-cols-3">
            <Info label="Name" value={product.name} />
            <Info label="Brand" value={product.brand || "—"} />
            <Info label="SKU" value={product.sku || "—"} />
            <Info label="Barcode" value={product.barcode || "—"} />
            <Info label="Category" value={resolveCategoryName(product) || "—"} />
            <Info
              label="Size / weight"
              value={
                [
                  product.displaySizes?.join(", "),
                  product.dimensions?.weight ? `${product.dimensions.weight} g` : "",
                ]
                  .filter(Boolean)
                  .join(" · ") || "—"
              }
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${productImageStatusClass(status)}`}>
              {productImageStatusLabel(status)}
            </span>
            <span className="text-xs text-slate-600 dark:text-slate-300">
              {urls.length} / {MAX_PRODUCT_IMAGES} images
            </span>
          </div>

          {urls.length ? (
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-5">
              {(product.images?.length ? product.images : urls).map((url, index) => (
                <div key={`${url}-${index}`} className="rounded-lg border border-border p-2">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={url} alt="" className="h-20 w-full object-contain" />
                  {product.thumbnail === url ? (
                    <p className="mt-1 text-[11px] font-medium text-slate-600 dark:text-slate-300">Primary</p>
                  ) : null}
                  <div className="mt-1 flex flex-wrap gap-1">
                    <button type="button" className="text-[11px] font-semibold" onClick={() => void saveGallery(product.images?.length ? product.images : urls, url)}>
                      Primary
                    </button>
                    <button type="button" className="text-[11px] font-semibold" onClick={() => moveImage(index, -1)}>
                      Up
                    </button>
                    <button type="button" className="text-[11px] font-semibold" onClick={() => moveImage(index, 1)}>
                      Down
                    </button>
                    <button
                      type="button"
                      className="text-[11px] font-semibold"
                      onClick={() => {
                        setReplaceUrl(url);
                        setDirty(true);
                      }}
                    >
                      Replace
                    </button>
                    <button
                      type="button"
                      className="text-[11px] font-semibold"
                      onClick={() => {
                        setReplaceUrl(url);
                        void importRemote(url);
                      }}
                    >
                      Edit
                    </button>
                    <button type="button" className="text-[11px] font-semibold text-red-600" onClick={() => setConfirmRemove(url)}>
                      Remove
                    </button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-slate-600 dark:text-slate-300">No images uploaded</p>
          )}

          {replaceUrl ? (
            <p className="text-xs text-amber-700 dark:text-amber-300">
              Next saved image will replace the selected image.
              <button type="button" className="ml-2 font-semibold underline" onClick={() => setReplaceUrl("")}>
                Cancel replace
              </button>
            </p>
          ) : null}

          <div className="space-y-2 rounded-xl border border-border p-3">
            <p className="text-sm font-semibold text-slate-600 dark:text-slate-300">Search Google Images</p>
            <input
              value={googleQuery}
              onChange={(event) => setGoogleQuery(event.target.value)}
              className="w-full rounded-md border border-border bg-card px-3 py-2 text-sm"
              aria-label="Google Images search query"
            />
            <button
              type="button"
              className={btn}
              onClick={() => {
                window.open(googleImageSearchUrl(googleQuery), "_blank", "noopener,noreferrer");
              }}
            >
              Search Google Images
            </button>
            <p className="text-xs text-slate-600 dark:text-slate-300">
              Search opens large images. Copy an image address, then click the URL field to fill it and preview.
            </p>
          </div>

          <div className="space-y-2 rounded-xl border border-border p-3">
            <p className="text-sm font-semibold text-slate-600 dark:text-slate-300">Product image suggestions</p>
            <p className="text-xs text-slate-600 dark:text-slate-300">
              Suggestions come from Open Food Facts for matching grocery products. They are not Google Image results.
            </p>
            {suggestionState === "loading" ? <p className="text-sm text-slate-600 dark:text-slate-300">Loading suggestions...</p> : null}
            {suggestionState === "empty" ? <p className="text-sm text-slate-600 dark:text-slate-300">No matching product images found.</p> : null}
            {suggestionState === "error" ? <p className="text-sm text-red-600">{suggestionError || "Suggestions unavailable"}</p> : null}
            {groups.map((group) => (
              <div key={group.provider} className="space-y-2">
                <p className="text-xs text-slate-600 dark:text-slate-300">{group.attribution}</p>
                {group.products.map((item) => (
                  <div key={`${item.barcode}-${item.name}`} className="rounded-lg border border-border p-2">
                    <p className="text-sm font-medium">{item.name || "Untitled"}</p>
                    <p className="text-xs text-slate-600 dark:text-slate-300">
                      {[item.brand, item.barcode, item.quantity].filter(Boolean).join(" · ")}
                    </p>
                    <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
                      {item.images.map((image) => {
                        const checked = selectedUrls.includes(image.url);
                        return (
                          <button
                            key={image.url}
                            type="button"
                            onClick={() =>
                              setSelectedUrls((prev) =>
                                checked ? prev.filter((url) => url !== image.url) : [...prev, image.url]
                              )
                            }
                            className={`rounded-md border p-1 text-left ${checked ? "border-[#0a255d] ring-2 ring-[#0a255d]/20" : "border-border"}`}
                          >
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img src={image.url} alt="" className="h-20 w-full object-contain" loading="lazy" />
                            <span className="mt-1 block text-[11px] capitalize text-slate-600 dark:text-slate-300">
                              {image.kind}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            ))}
            <button
              type="button"
              className={btn}
              disabled={!selectedUrls.length || importing}
              onClick={() => {
                const [first, ...rest] = selectedUrls;
                setQueue((prev) => [...prev, ...rest]);
                void importRemote(first);
              }}
            >
              {importing ? "Importing..." : "Use selected suggestions"}
            </button>
          </div>

          <div className="grid gap-3 md:grid-cols-2">
            <div className="space-y-2 rounded-xl border border-border p-3">
              <p className="text-sm font-semibold text-slate-600 dark:text-slate-300">Import image URL</p>
              <input
                value={urlValue}
                onChange={(event) => setUrlValue(event.target.value)}
                onClick={() => {
                  if (urlValue.trim() || importing) return;
                  void pasteCopiedUrl(true);
                }}
                onPaste={(event) => {
                  const pasted =
                    imageUrlFromClipboardText(event.clipboardData.getData("text/html")) ||
                    imageUrlFromClipboardText(event.clipboardData.getData("text"));
                  if (!pasted) return;
                  event.preventDefault();
                  setUrlValue(pasted);
                  void importRemote(pasted);
                }}
                placeholder="https://"
                aria-label="Product image URL"
                className="w-full rounded-md border border-border bg-card px-3 py-2 text-sm"
              />
              <p className="text-xs text-slate-600 dark:text-slate-300">
                Click the empty field to paste a copied image URL and show the preview.
              </p>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  className={btn}
                  disabled={!urlValue.trim() || importing}
                  onClick={() => void importRemote(urlValue.trim())}
                >
                  {importing ? "Fetching..." : "Preview URL"}
                </button>
                <button
                  type="button"
                  className={btn}
                  disabled={importing}
                  onClick={() => void pasteCopiedUrl()}
                >
                  Paste copied URL
                </button>
              </div>
            </div>
            <div
              className={`space-y-2 rounded-xl border border-dashed p-3 ${dragging ? "border-[#0a255d] bg-blue-50/70" : "border-border"}`}
              onDragOver={(event) => {
                event.preventDefault();
                setDragging(true);
              }}
              onDragLeave={() => setDragging(false)}
              onDrop={(event) => {
                event.preventDefault();
                setDragging(false);
                void acceptFiles(Array.from(event.dataTransfer.files));
              }}
            >
              <p className="text-sm font-semibold text-slate-600 dark:text-slate-300">Upload or paste</p>
              <p className="text-xs text-slate-600 dark:text-slate-300">
                JPEG, PNG, or WebP up to 12MB. Drag and drop, choose files, or paste with Ctrl+V / Command+V. Saved images keep a 1600px HD canvas.
              </p>
              <div className="flex flex-wrap gap-2">
                <button type="button" className={btn} onClick={() => fileRef.current?.click()}>
                  Choose files
                </button>
                <button type="button" className={btn} onClick={() => void pasteFromClipboard()}>
                  Paste image
                </button>
              </div>
              <input
                ref={fileRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                multiple
                className="hidden"
                onChange={(event) => {
                  void acceptFiles(Array.from(event.target.files ?? []));
                  event.target.value = "";
                }}
              />
            </div>
          </div>

          {editorSrc ? (
            <ProductImageEditor
              key={editorSrc}
              src={editorSrc}
              onBlobChange={handleBlobChange}
              onDirtyChange={setDirty}
            />
          ) : null}

          {queue.length ? (
            <p className="text-xs text-slate-600 dark:text-slate-300">{queue.length} more selected image(s) waiting.</p>
          ) : null}

          <label className="flex items-start gap-2 text-sm text-slate-600 dark:text-slate-300">
            <input
              type="checkbox"
              className="mt-1 h-4 w-4 accent-[#0a255d]"
              checked={rightsConfirmed}
              onChange={(event) => setRightsConfirmed(event.target.checked)}
            />
            I confirm I have commercial usage and modification rights for this image.
          </label>
          <label className="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-300">
            <input
              type="checkbox"
              className="h-4 w-4 accent-[#0a255d]"
              checked={asPrimary}
              onChange={(event) => setAsPrimary(event.target.checked)}
            />
            Set as primary image
          </label>

          <div className="flex flex-wrap justify-end gap-2">
            <button type="button" className={btn} onClick={requestClose} disabled={busy}>
              Cancel
            </button>
            <button
              type="button"
              className={btn}
              disabled={busy || !editorSrc}
              onClick={() => {
                setEditorSrc("");
                setEditedBlob(null);
                setDirty(false);
              }}
            >
              Reset
            </button>
            <button
              type="button"
              className="rounded-md bg-black px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
              disabled={busy}
              onClick={() => void saveImage(false)}
            >
              {busy ? "Saving..." : "Save Image"}
            </button>
            <button
              type="button"
              className="rounded-md bg-[#0a255d] px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
              disabled={busy}
              onClick={() => void saveImage(true)}
            >
              {busy ? "Saving..." : "Save and Next Product"}
            </button>
          </div>
        </DialogContent>
      </Dialog>

      <AlertDialog open={confirmClose} onOpenChange={setConfirmClose}>
        <AlertDialogContent className="z-[240]">
          <AlertDialogHeader>
            <AlertDialogTitle>Discard unsaved image edits?</AlertDialogTitle>
            <AlertDialogDescription>Unsaved image changes will be lost.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Keep editing</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                setConfirmClose(false);
                onClose();
              }}
            >
              Discard
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={Boolean(confirmRemove)} onOpenChange={(open) => { if (!open) setConfirmRemove(null); }}>
        <AlertDialogContent className="z-[240]">
          <AlertDialogHeader>
            <AlertDialogTitle>Remove this image?</AlertDialogTitle>
            <AlertDialogDescription>The image will be removed from this product.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={(event) => {
                event.preventDefault();
                if (!confirmRemove) return;
                const current = product.images?.length ? product.images : urls;
                const next = current.filter((url) => url !== confirmRemove);
                const thumb = product.thumbnail === confirmRemove ? next[0] || "" : product.thumbnail || next[0] || "";
                void saveGallery(next, thumb, true);
              }}
            >
              Remove
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={confirmReplace} onOpenChange={setConfirmReplace}>
        <AlertDialogContent className="z-[240]">
          <AlertDialogHeader>
            <AlertDialogTitle>Replace this image?</AlertDialogTitle>
            <AlertDialogDescription>The selected product image will be replaced after you confirm.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={(event) => {
                event.preventDefault();
                void persistImage(false);
              }}
            >
              Replace
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

function Info({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-xs font-medium text-slate-600 dark:text-slate-300">{label}</p>
      <p className="text-sm font-medium text-foreground">{value}</p>
    </div>
  );
}
