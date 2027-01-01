'use strict';

const BillroomImages = (() => {
  const minimumBytes = 512 * 1024;
  const maximumEdge = 3000;
  const maximumPixels = 60_000_000;
  const eligibleTypes = new Set(['image/jpeg', 'image/png', 'image/bmp']);

  function canOptimize(file) {
    return file.size >= minimumBytes && eligibleTypes.has(file.type);
  }

  async function optimize(file) {
    if (!canOptimize(file) || typeof createImageBitmap !== 'function') return file;
    let bitmap;
    let canvas;
    try {
      bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
      if (bitmap.width * bitmap.height > maximumPixels) return file;
      const scale = Math.min(1, maximumEdge / Math.max(bitmap.width, bitmap.height));
      canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(bitmap.width * scale));
      canvas.height = Math.max(1, Math.round(bitmap.height * scale));
      const context = canvas.getContext('2d');
      context.imageSmoothingQuality = 'high';
      context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      const mime = file.type === 'image/jpeg' ? 'image/jpeg' : 'image/webp';
      const blob = await new Promise((resolve) => canvas.toBlob(resolve, mime, 0.90));
      if (!blob || blob.type !== mime || blob.size >= file.size || blob.size === 0) return file;
      if (blob.size > file.size * 0.9 && file.size <= 8 * 1024 * 1024) return file;
      const baseName = file.name.replace(/\.[^.]+$/, '');
      const name = mime === file.type ? file.name : Array.from(baseName).slice(0, 250).join('') + '.webp';
      return new File([blob], name, { type: blob.type, lastModified: file.lastModified });
    } catch {
      return file;
    } finally {
      bitmap?.close();
      if (canvas) canvas.width = canvas.height = 0;
    }
  }

  async function prepare(files, keepOriginal) {
    if (keepOriginal) return files;
    const prepared = [];
    for (const file of files) prepared.push(await optimize(file));
    return prepared;
  }

  return { canOptimize, prepare };
})();
