export async function picture(file) {
  if (!file?.size || file.size > 15000000) throw Error();
  const bitmap = await createImageBitmap(file);
  const canvas = document.createElement('canvas'),
    s = Math.min(1, 1280 / Math.max(bitmap.width, bitmap.height));
  canvas.width = Math.max(1, Math.round(bitmap.width * s));
  canvas.height = Math.max(1, Math.round(bitmap.height * s));
  canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  const url = canvas.toDataURL('image/webp', 0.79);
  return url.startsWith('data:image/webp') ? url : canvas.toDataURL('image/jpeg', 0.78);
}
export async function scan(file) {
  if (!file?.size || file.size > 12000000) throw Error();
  const url = new URL('../../assets/ocr/', import.meta.url).href;
  if (!globalThis.Tesseract)
    await new Promise((ok, fail) => {
      const script = document.createElement('script');
      script.src = url + 'tesseract.min.js';
      script.onload = ok;
      script.onerror = fail;
      document.head.append(script);
    });
  const worker = await globalThis.Tesseract.createWorker('eng', 1, {
    workerPath: url + 'worker.min.js',
    corePath: url + 'tesseract-core-lstm.wasm.js',
    langPath: url,
    // Android's asset packager expands .gz resources and removes the suffix.
    gzip: globalThis.Capacitor?.getPlatform?.() !== 'android',
    workerBlobURL: false,
    cacheMethod: 'none',
  });
  try {
    return (await worker.recognize(file)).data.text;
  } finally {
    await worker.terminate();
  }
}
