"use client";

import { useEffect, useRef, useState } from "react";
import {
  defaultEditState,
  renderEditedImage,
  sizeForAspect,
  type ImageAspect,
  type ImageEditState,
} from "@/lib/admin/product-image-editor";

interface ProductImageEditorProps {
  src: string;
  onBlobChange: (blob: Blob | null, meta?: { width: number; height: number; quality: number }) => void;
  onDirtyChange: (dirty: boolean) => void;
}

export default function ProductImageEditor({
  src,
  onBlobChange,
  onDirtyChange,
}: ProductImageEditorProps) {
  const [state, setState] = useState<ImageEditState>(defaultEditState);
  const [preview, setPreview] = useState("");
  const [compare, setCompare] = useState(false);
  const [error, setError] = useState("");
  const previewRef = useRef("");
  const previewBoxRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<{ x: number; y: number; ox: number; oy: number } | null>(null);
  const stateRef = useRef(state);
  const onBlobChangeRef = useRef(onBlobChange);
  const onDirtyChangeRef = useRef(onDirtyChange);
  useEffect(() => {
    stateRef.current = state;
  }, [state]);

  useEffect(() => {
    onBlobChangeRef.current = onBlobChange;
    onDirtyChangeRef.current = onDirtyChange;
  }, [onBlobChange, onDirtyChange]);

  useEffect(() => {
    let cancelled = false;
    const timer = window.setTimeout(() => {
      setError("");
      void renderEditedImage(src, state)
        .then((blob) => {
          if (cancelled) return;
          const url = URL.createObjectURL(blob);
          if (previewRef.current) URL.revokeObjectURL(previewRef.current);
          previewRef.current = url;
          setPreview(url);
          onBlobChangeRef.current(blob, {
            width: state.width,
            height: state.height,
            quality: Math.round(state.quality * 100),
          });
        })
        .catch((err: unknown) => {
          if (cancelled) return;
          setError(err instanceof Error ? err.message : "Could not preview image");
          onBlobChangeRef.current(null);
        });
    }, 120);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [src, state]);

  useEffect(() => {
    const node = previewBoxRef.current;
    if (!node) return;
    const onWheel = (event: WheelEvent) => {
      event.preventDefault();
      const current = stateRef.current;
      const next = Math.min(3, Math.max(0.4, current.zoom + (event.deltaY < 0 ? 0.08 : -0.08)));
      setState((prev) => ({ ...prev, zoom: Number(next.toFixed(2)) }));
      onDirtyChangeRef.current(true);
    };
    node.addEventListener("wheel", onWheel, { passive: false });
    return () => node.removeEventListener("wheel", onWheel);
  }, []);

  useEffect(() => {
    return () => {
      if (previewRef.current) URL.revokeObjectURL(previewRef.current);
    };
  }, []);

  const patch = (next: Partial<ImageEditState>) => {
    setState((prev) => ({ ...prev, ...next }));
    onDirtyChange(true);
  };

  const btn =
    "rounded-md border border-border bg-card px-2.5 py-1.5 text-xs font-semibold hover:bg-muted/60";

  return (
    <div className="space-y-3 rounded-xl border border-border bg-card p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm font-semibold text-slate-600 dark:text-slate-300">Image editor</p>
        <div className="flex flex-wrap gap-2">
          <button type="button" className={btn} onClick={() => setCompare((v) => !v)}>
            {compare ? "Show processed" : "Compare original"}
          </button>
          <button
            type="button"
            className={btn}
            onClick={() => {
              setState(defaultEditState());
              onDirtyChange(false);
            }}
          >
            Reset
          </button>
        </div>
      </div>

      <div className="grid gap-3 md:grid-cols-2">
        <div className="overflow-hidden rounded-lg border border-border bg-[#f8fafc]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={src} alt="Original image" className="mx-auto max-h-72 w-full object-contain p-2" />
          <p className="border-t border-border px-2 py-1 text-xs text-slate-600 dark:text-slate-300">Original</p>
        </div>
        <div
          ref={previewBoxRef}
          className="overflow-hidden rounded-lg border border-border bg-white"
          onPointerDown={(event) => {
            dragRef.current = {
              x: event.clientX,
              y: event.clientY,
              ox: state.offsetX,
              oy: state.offsetY,
            };
            (event.currentTarget as HTMLDivElement).setPointerCapture(event.pointerId);
          }}
          onPointerMove={(event) => {
            if (!dragRef.current) return;
            patch({
              offsetX: dragRef.current.ox + (event.clientX - dragRef.current.x),
              offsetY: dragRef.current.oy + (event.clientY - dragRef.current.y),
            });
          }}
          onPointerUp={() => {
            dragRef.current = null;
          }}
        >
          {compare || !preview ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={src} alt="Original comparison" className="mx-auto max-h-72 w-full object-contain p-2" />
          ) : (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={preview} alt="Processed preview" className="mx-auto max-h-72 w-full object-contain p-2" />
          )}
          <p className="border-t border-border px-2 py-1 text-xs text-slate-600 dark:text-slate-300">
            Final preview — drag to reposition, scroll to zoom
          </p>
        </div>
      </div>

      {error ? <p className="text-sm text-red-600">{error}</p> : null}

      <div className="flex flex-wrap gap-2">
        <button type="button" className={btn} onClick={() => patch({ zoom: Math.min(3, state.zoom + 0.1) })}>
          Zoom in
        </button>
        <button type="button" className={btn} onClick={() => patch({ zoom: Math.max(0.4, state.zoom - 0.1) })}>
          Zoom out
        </button>
        <button type="button" className={btn} onClick={() => patch({ rotation: (state.rotation + 90) % 360 })}>
          Rotate
        </button>
        <button type="button" className={btn} onClick={() => patch({ flipX: !state.flipX })}>
          Flip horizontal
        </button>
        <button type="button" className={btn} onClick={() => patch({ flipY: !state.flipY })}>
          Flip vertical
        </button>
        <button
          type="button"
          className={btn}
          onClick={() => patch({ removeBackground: !state.removeBackground })}
        >
          {state.removeBackground ? "Undo background removal" : "Remove background"}
        </button>
        <button
          type="button"
          className={btn}
          onClick={() => patch({ whiteBackground: !state.whiteBackground })}
        >
          {state.whiteBackground ? "White background on" : "Apply white background"}
        </button>
      </div>

      <p className="text-xs text-slate-600 dark:text-slate-300">
        Background removal clears a plain connected background from the edges. White background then fills the canvas. Complex scenes may need a manual crop.
      </p>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <label className="text-xs font-medium text-slate-600 dark:text-slate-300">
          Aspect ratio
          <select
            className="mt-1 w-full rounded-md border border-border bg-card px-2 py-1.5 text-sm text-foreground"
            value={state.aspect}
            onChange={(event) => {
              const aspect = event.target.value as ImageAspect;
              const size = sizeForAspect(aspect, state.width, state.height);
              patch({ aspect, ...size });
            }}
          >
            <option value="1:1">1:1</option>
            <option value="4:3">4:3</option>
            <option value="3:4">3:4</option>
            <option value="original">Original</option>
            <option value="custom">Custom</option>
          </select>
        </label>
        <label className="text-xs font-medium text-slate-600 dark:text-slate-300">
          Width
          <input
            type="number"
            min={200}
            max={1600}
            value={state.width}
            className="mt-1 w-full rounded-md border border-border bg-card px-2 py-1.5 text-sm"
            onChange={(event) => patch({ aspect: "custom", width: Number(event.target.value) || 1600 })}
          />
        </label>
        <label className="text-xs font-medium text-slate-600 dark:text-slate-300">
          Height
          <input
            type="number"
            min={200}
            max={1600}
            value={state.height}
            className="mt-1 w-full rounded-md border border-border bg-card px-2 py-1.5 text-sm"
            onChange={(event) => patch({ aspect: "custom", height: Number(event.target.value) || 1600 })}
          />
        </label>
        <label className="text-xs font-medium text-slate-600 dark:text-slate-300">
          Quality {Math.round(state.quality * 100)}%
          <input
            type="range"
            min={0.6}
            max={0.92}
            step={0.01}
            value={state.quality}
            className="mt-2 w-full"
            onChange={(event) => patch({ quality: Number(event.target.value) })}
          />
        </label>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {(
          [
            ["cropX", "Crop left", state.cropX],
            ["cropY", "Crop top", state.cropY],
            ["cropW", "Crop width", state.cropW],
            ["cropH", "Crop height", state.cropH],
          ] as const
        ).map(([key, label, value]) => (
          <label key={key} className="text-xs font-medium text-slate-600 dark:text-slate-300">
            {label}
            <input
              type="range"
              min={key === "cropW" || key === "cropH" ? 0.2 : 0}
              max={1}
              step={0.01}
              value={value}
              className="mt-2 w-full"
              onChange={(event) => patch({ [key]: Number(event.target.value) })}
            />
          </label>
        ))}
      </div>

      <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">
        Background match {state.threshold}
        <input
          type="range"
          min={12}
          max={80}
          value={state.threshold}
          className="mt-2 w-full"
          onChange={(event) => patch({ threshold: Number(event.target.value) })}
        />
      </label>
    </div>
  );
}
