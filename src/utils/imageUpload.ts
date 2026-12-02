/**
 * @file src/utils/imageUpload.ts
 * @description Client-side image validator and adaptive compressor so uploaded
 * artwork fits cleanly inside Vercel's 4.5 MB serverless JSON body limit.
 */

const DEFAULT_MAX_DATA_URL_BYTES = 2.2 * 1024 * 1024;
const MAX_RAW_FILE_BYTES = 18 * 1024 * 1024;

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string' && reader.result) {
        resolve(reader.result);
      } else {
        reject(new Error('Could not read file contents.'));
      }
    };
    reader.onerror = () => reject(new Error('Failed to read image file.'));
    reader.readAsDataURL(file);
  });
}

function loadImageElement(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Unsupported or corrupted image file.'));
    img.src = src;
  });
}

export async function prepareImageDataUrl(
  file: File,
  maxBytes: number = DEFAULT_MAX_DATA_URL_BYTES
): Promise<string> {
  const isSvg = file.type === 'image/svg+xml' || file.name.toLowerCase().endsWith('.svg');
  if (!file.type.startsWith('image/') && !isSvg) {
    throw new Error('Please upload a valid image file (PNG, JPG, SVG, or WebP).');
  }

  if (file.size > MAX_RAW_FILE_BYTES) {
    throw new Error('Selected file exceeds the 18 MB maximum input size.');
  }

  const rawDataUrl = await readFileAsDataUrl(file);
  if (rawDataUrl.length <= maxBytes || isSvg) {
    if (isSvg && rawDataUrl.length > maxBytes) {
      throw new Error('SVG file is too large for serverless upload (limit ~2.2 MB). Please optimize the SVG first.');
    }
    return rawDataUrl;
  }

  // Compress raster images (PNG/JPG/WebP) via offscreen canvas to fit safely under Vercel payload cap
  const img = await loadImageElement(rawDataUrl);
  let width = img.naturalWidth || img.width || 1600;
  let height = img.naturalHeight || img.height || 1200;

  const maxDim = 2200;
  if (width > maxDim || height > maxDim) {
    const ratio = Math.min(maxDim / width, maxDim / height);
    width = Math.max(1, Math.round(width * ratio));
    height = Math.max(1, Math.round(height * ratio));
  }

  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) return rawDataUrl;

  for (let attempt = 0; attempt < 5; attempt++) {
    canvas.width = width;
    canvas.height = height;
    ctx.clearRect(0, 0, width, height);
    ctx.drawImage(img, 0, 0, width, height);

    const quality = Math.max(0.55, 0.88 - attempt * 0.08);
    const compressed = canvas.toDataURL('image/webp', quality);
    if (compressed.length <= maxBytes) {
      return compressed;
    }

    width = Math.max(480, Math.round(width * 0.78));
    height = Math.max(480, Math.round(height * 0.78));
  }

  const fallbackJpeg = canvas.toDataURL('image/jpeg', 0.65);
  if (fallbackJpeg.length > 3.5 * 1024 * 1024) {
    throw new Error('Image remains too large after compression. Please choose a smaller file.');
  }
  return fallbackJpeg;
}
