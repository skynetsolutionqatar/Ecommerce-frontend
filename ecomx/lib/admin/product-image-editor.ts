export type ImageAspect = "1:1" | "4:3" | "3:4" | "original" | "custom";

export type ImageEditState = {
  zoom: number;
  rotation: number;
  flipX: boolean;
  flipY: boolean;
  offsetX: number;
  offsetY: number;
  cropX: number;
  cropY: number;
  cropW: number;
  cropH: number;
  aspect: ImageAspect;
  width: number;
  height: number;
  quality: number;
  removeBackground: boolean;
  whiteBackground: boolean;
  threshold: number;
};

export const defaultEditState = (): ImageEditState => ({
  zoom: 1,
  rotation: 0,
  flipX: false,
  flipY: false,
  offsetX: 0,
  offsetY: 0,
  cropX: 0,
  cropY: 0,
  cropW: 1,
  cropH: 1,
  aspect: "1:1",
  width: 1600,
  height: 1600,
  quality: 0.9,
  removeBackground: false,
  whiteBackground: true,
  threshold: 42,
});

export function sizeForAspect(aspect: ImageAspect, width: number, height: number) {
  if (aspect === "1:1") return { width: 1600, height: 1600 };
  if (aspect === "4:3") return { width: 1600, height: 1200 };
  if (aspect === "3:4") return { width: 1200, height: 1600 };
  if (aspect === "custom") {
    return {
      width: Math.min(1600, Math.max(200, Math.round(width) || 1600)),
      height: Math.min(1600, Math.max(200, Math.round(height) || 1600)),
    };
  }
  return { width: 1600, height: 1600 };
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Could not read image"));
    img.src = src;
  });
}

function drawTransformed(img: HTMLImageElement, state: ImageEditState): HTMLCanvasElement {
  const rotation = ((state.rotation % 360) + 360) % 360;
  const swap = rotation === 90 || rotation === 270;
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, swap ? img.naturalHeight : img.naturalWidth);
  canvas.height = Math.max(1, swap ? img.naturalWidth : img.naturalHeight);
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Image editor is unavailable");
  ctx.translate(canvas.width / 2, canvas.height / 2);
  ctx.rotate((rotation * Math.PI) / 180);
  ctx.scale(state.flipX ? -1 : 1, state.flipY ? -1 : 1);
  ctx.drawImage(img, -img.naturalWidth / 2, -img.naturalHeight / 2);
  return canvas;
}

/** Remove a connected edge background. This is not white padding. */
function removeEdgeBackground(canvas: HTMLCanvasElement, threshold: number) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const { width, height } = canvas;
  const image = ctx.getImageData(0, 0, width, height);
  const data = image.data;
  const sample = (x: number, y: number) => {
    const i = (y * width + x) * 4;
    return [data[i], data[i + 1], data[i + 2]];
  };
  const corners = [
    sample(0, 0),
    sample(width - 1, 0),
    sample(0, height - 1),
    sample(width - 1, height - 1),
  ];
  const bg = [0, 1, 2].map((channel) =>
    Math.round(corners.reduce((sum, pixel) => sum + pixel[channel], 0) / corners.length)
  );
  const limit = Math.max(8, threshold) * 2.2;
  const similar = (index: number) => {
    const dr = data[index] - bg[0];
    const dg = data[index + 1] - bg[1];
    const db = data[index + 2] - bg[2];
    return Math.sqrt(dr * dr + dg * dg + db * db) <= limit;
  };

  const seen = new Uint8Array(width * height);
  const stack: number[] = [];
  const push = (x: number, y: number) => {
    if (x < 0 || y < 0 || x >= width || y >= height) return;
    const idx = y * width + x;
    if (seen[idx]) return;
    seen[idx] = 1;
    if (similar(idx * 4)) stack.push(idx);
  };

  for (let x = 0; x < width; x += 1) {
    push(x, 0);
    push(x, height - 1);
  }
  for (let y = 0; y < height; y += 1) {
    push(0, y);
    push(width - 1, y);
  }

  while (stack.length) {
    const idx = stack.pop() as number;
    data[idx * 4 + 3] = 0;
    const x = idx % width;
    const y = (idx - x) / width;
    push(x + 1, y);
    push(x - 1, y);
    push(x, y + 1);
    push(x, y - 1);
  }
  ctx.putImageData(image, 0, 0);
}

function canvasToBlob(canvas: HTMLCanvasElement, quality: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) resolve(blob);
        else reject(new Error("Could not prepare image"));
      },
      "image/webp",
      quality
    );
  });
}

export async function renderEditedImage(src: string, state: ImageEditState): Promise<Blob> {
  const img = await loadImage(src);
  const transformed = drawTransformed(img, state);
  if (state.removeBackground) removeEdgeBackground(transformed, state.threshold);

  const sx = Math.max(0, Math.round(state.cropX * transformed.width));
  const sy = Math.max(0, Math.round(state.cropY * transformed.height));
  const sw = Math.max(1, Math.round(state.cropW * transformed.width));
  const sh = Math.max(1, Math.round(state.cropH * transformed.height));

  let width = state.width;
  let height = state.height;
  if (state.aspect === "original") {
    const scale = 1600 / Math.max(sw, sh);
    if (Math.max(sw, sh) > 1600) {
      width = Math.max(1, Math.round(sw * scale));
      height = Math.max(1, Math.round(sh * scale));
    } else {
      width = Math.max(1, sw);
      height = Math.max(1, sh);
    }
  }

  const out = document.createElement("canvas");
  out.width = width;
  out.height = height;
  const ctx = out.getContext("2d");
  if (!ctx) throw new Error("Image editor is unavailable");
  if (state.whiteBackground) {
    ctx.fillStyle = "#FFFFFF";
    ctx.fillRect(0, 0, out.width, out.height);
  } else {
    ctx.clearRect(0, 0, out.width, out.height);
  }

  const scale = Math.min(out.width / sw, out.height / sh) * state.zoom;
  const dw = sw * scale;
  const dh = sh * scale;
  const dx = (out.width - dw) / 2 + state.offsetX;
  const dy = (out.height - dh) / 2 + state.offsetY;
  ctx.drawImage(transformed, sx, sy, sw, sh, dx, dy, dw, dh);

  const webp = await canvasToBlob(out, state.quality);
  if (webp.type === "image/webp") return webp;

  return new Promise((resolve, reject) => {
    out.toBlob(
      (blob) => {
        if (blob) resolve(blob);
        else reject(new Error("Could not prepare image"));
      },
      "image/jpeg",
      state.quality
    );
  });
}

export function blobToFile(blob: Blob, name = "product-image.webp"): File {
  const ext = blob.type === "image/jpeg" ? "jpg" : "webp";
  return new File([blob], name.replace(/\.[^.]+$/, `.${ext}`), { type: blob.type || "image/webp" });
}
