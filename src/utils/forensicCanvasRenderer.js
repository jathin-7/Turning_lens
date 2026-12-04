/**
 * Cached Sobel Edge-Detection + High-Contrast filter processor for any round imageUrl.
 * Works natively on `/rounds/XX.webp` and falls back silently if an external URL
 * blocks cross-origin canvas reads.
 */

const edgeCache = new Map();

export function computeEdgeFilterFromUrl(imageUrl) {
  if (!imageUrl) return Promise.resolve(null);
  if (edgeCache.has(imageUrl)) {
    return Promise.resolve(edgeCache.get(imageUrl));
  }

  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const w = Math.min(1280, img.naturalWidth || 1280);
        const h = Math.min(760, img.naturalHeight || 760);
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, w, h);

        const src = ctx.getImageData(0, 0, w, h);
        const s = src.data;
        const out = ctx.createImageData(w, h);
        const d = out.data;

        const gray = new Float32Array(w * h);
        for (let i = 0, p = 0; i < s.length; i += 4, p++) {
          gray[p] = 0.299 * s[i] + 0.587 * s[i + 1] + 0.114 * s[i + 2];
        }

        for (let y = 1; y < h - 1; y++) {
          for (let x = 1; x < w - 1; x++) {
            const idx = y * w + x;
            const gx =
              -gray[idx - w - 1] +
              gray[idx - w + 1] -
              2 * gray[idx - 1] +
              2 * gray[idx + 1] -
              gray[idx + w - 1] +
              gray[idx + w + 1];

            const gy =
              -gray[idx - w - 1] -
              2 * gray[idx - w] -
              gray[idx - w + 1] +
              gray[idx + w - 1] +
              2 * gray[idx + w] +
              gray[idx + w + 1];

            const mag = Math.min(255, Math.sqrt(gx * gx + gy * gy) * 1.45);
            const o = idx * 4;
            const base = gray[idx] * 0.2;
            d[o] = Math.min(255, base + (mag > 120 ? mag * 0.96 : mag * 0.14));
            d[o + 1] = Math.min(255, base + mag * 0.92);
            d[o + 2] = Math.min(255, base + mag * 1.05);
            d[o + 3] = 255;
          }
        }

        ctx.putImageData(out, 0, 0);
        const dataUrl = canvas.toDataURL('image/webp', 0.9);
        edgeCache.set(imageUrl, dataUrl);
        resolve(dataUrl);
      } catch {
        resolve(null);
      }
    };
    img.onerror = () => resolve(null);
    img.src = imageUrl;
  });
}
