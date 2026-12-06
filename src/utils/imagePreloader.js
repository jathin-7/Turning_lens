/**
 * Eager in-memory image preloader & bitmap decoder so round transitions render in 1 frame.
 */

const decodedCache = new Map();
const inflightMap = new Map();

export function isImageReady(url) {
  if (!url) return false;
  const cached = decodedCache.get(url);
  return Boolean(cached && cached.complete && cached.naturalWidth > 0);
}

export function preloadImage(url) {
  if (!url || typeof window === 'undefined') return Promise.resolve(false);

  if (isImageReady(url)) {
    return Promise.resolve(true);
  }

  if (inflightMap.has(url)) {
    return inflightMap.get(url);
  }

  const promise = new Promise((resolve) => {
    const img = new Image();
    img.decoding = 'async';

    const finish = (ok) => {
      inflightMap.delete(url);
      if (ok) {
        decodedCache.set(url, img);
      }
      resolve(ok);
    };

    img.onload = () => {
      if (typeof img.decode === 'function') {
        img
          .decode()
          .then(() => finish(true))
          .catch(() => finish(true));
      } else {
        finish(true);
      }
    };

    img.onerror = () => finish(false);
    img.src = url;
  });

  inflightMap.set(url, promise);
  return promise;
}

export function preloadImageBatch(urls, concurrency = 4) {
  const unique = [...new Set(urls.filter(Boolean))];
  if (unique.length === 0) return Promise.resolve();

  let cursor = 0;
  const worker = async () => {
    while (cursor < unique.length) {
      const idx = cursor++;
      await preloadImage(unique[idx]);
    }
  };

  const count = Math.min(concurrency, unique.length);
  return Promise.all(Array.from({ length: count }, () => worker()));
}
