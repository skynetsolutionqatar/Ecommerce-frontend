"use client";

import { useCallback, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import GoogleImageSearch from "./GoogleImageSearch";
import ProductImageEditor from "./ProductImageEditor";
import { blobToFile } from "@/lib/admin/product-image-editor";
import { importSearchImage } from "@/lib/api/product-image.api";
import { uploadApi, type UploadedImage } from "@/lib/api/upload.api";
import { showError, showInfo, showSuccess } from "@/lib/toast";

const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;

interface ProductImageSearchDialogProps {
  initialQuery: string;
  onUploaded: (images: UploadedImage[]) => void;
  onClose: () => void;
}

/** Image search for a product that is not saved yet: the upload goes into the form. */
export default function ProductImageSearchDialog({
  initialQuery,
  onUploaded,
  onClose,
}: ProductImageSearchDialogProps) {
  const [editorSrc, setEditorSrc] = useState("");
  const [editedBlob, setEditedBlob] = useState<Blob | null>(null);
  const [rightsConfirmed, setRightsConfirmed] = useState(false);
  const [importing, setImporting] = useState(false);
  const [busy, setBusy] = useState(false);

  const ignoreDirty = useCallback(() => {}, []);

  const select = async (url: string, thumbnail: string) => {
    setImporting(true);
    try {
      const preview = await importSearchImage(url, thumbnail);
      if (preview.usedThumbnail) showInfo("Full image unavailable, using the small thumbnail.");
      setEditedBlob(null);
      setRightsConfirmed(false);
      setEditorSrc(preview.preview);
    } catch (err) {
      showError(err, "Could not import that image");
    } finally {
      setImporting(false);
    }
  };

  const upload = async () => {
    if (!editedBlob) return;
    if (editedBlob.size > MAX_UPLOAD_BYTES) {
      showError("Edited image is larger than 5MB. Lower quality or size, then try again.");
      return;
    }
    setBusy(true);
    try {
      onUploaded(await uploadApi.productImages([blobToFile(editedBlob)]));
      showSuccess("Image added. Save the product to keep it.");
      onClose();
    } catch (err) {
      showError(err, "Could not upload image");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open onOpenChange={(open) => { if (!open && !busy) onClose(); }}>
      <DialogContent className="z-[220] max-h-[92vh] w-[min(96vw,60rem)] max-w-none overflow-y-auto sm:max-w-none">
        <DialogHeader>
          <DialogTitle>Search images</DialogTitle>
          <DialogDescription>Pick an image, crop it, then upload it to this new product.</DialogDescription>
        </DialogHeader>

        {/* Kept mounted so the query and results survive "Back to results". */}
        <div className={editorSrc ? "hidden" : "space-y-2"}>
          <GoogleImageSearch initialQuery={initialQuery} onSelect={(url, thumbnail) => void select(url, thumbnail)} disabled={importing} />
          {importing ? <p className="text-sm text-slate-600 dark:text-slate-300">Importing image...</p> : null}
        </div>

        {editorSrc ? (
          <>
            <ProductImageEditor key={editorSrc} src={editorSrc} onBlobChange={setEditedBlob} onDirtyChange={ignoreDirty} />
            <label className="flex items-start gap-2 text-sm text-slate-600 dark:text-slate-300">
              <input
                type="checkbox"
                className="mt-1 h-4 w-4 accent-[#0a255d]"
                checked={rightsConfirmed}
                onChange={(event) => setRightsConfirmed(event.target.checked)}
              />
              I confirm I have commercial usage and modification rights for this image.
            </label>
            <div className="flex flex-wrap justify-end gap-2">
              <button
                type="button"
                className="rounded-md border border-border bg-card px-3 py-2 text-sm font-semibold disabled:opacity-50"
                disabled={busy}
                onClick={() => setEditorSrc("")}
              >
                Back to results
              </button>
              <button
                type="button"
                className="rounded-md bg-[#0a255d] px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
                disabled={busy || !editedBlob || !rightsConfirmed}
                onClick={() => void upload()}
              >
                {busy ? "Uploading..." : "Crop & Upload"}
              </button>
            </div>
          </>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
