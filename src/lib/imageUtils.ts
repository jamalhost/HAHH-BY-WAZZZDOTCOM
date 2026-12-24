import { validateImageFile } from '../game/socialValidation';

export interface CropParams {
  zoom: number; // 1.0 - 3.0
  offsetX: number; // -1.0 to 1.0 relative
  offsetY: number; // -1.0 to 1.0 relative
}

export async function verifyImageMagicBytes(file: File): Promise<boolean> {
  try {
    const header = new Uint8Array(await file.slice(0, 12).arrayBuffer());
    // JPEG: FF D8 FF
    if (header[0] === 0xff && header[1] === 0xd8 && header[2] === 0xff) return true;
    // PNG: 89 50 4E 47
    if (header[0] === 0x89 && header[1] === 0x50 && header[2] === 0x4e && header[3] === 0x47) return true;
    // WebP: RIFF....WEBP
    const isRiff = header[0] === 0x52 && header[1] === 0x49 && header[2] === 0x46 && header[3] === 0x46;
    const isWebp = header[8] === 0x57 && header[9] === 0x45 && header[10] === 0x42 && header[11] === 0x50;
    return isRiff && isWebp;
  } catch {
    return false;
  }
}

export async function loadImageElement(file: File): Promise<HTMLImageElement> {
  const validation = validateImageFile(file, 5 * 1024 * 1024);
  if (!validation.valid) {
    throw new Error(validation.error || 'File gambar tidak valid.');
  }
  const okMagic = await verifyImageMagicBytes(file);
  if (!okMagic) {
    throw new Error('Isi file tidak cocok dengan format gambar JPG/PNG/WebP yang sah.');
  }

  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('Gagal membaca gambar dari perangkat.'));
    };
    img.src = url;
  });
}

export function renderCroppedCompressedImage(
  img: HTMLImageElement,
  crop: CropParams,
  outputSize = 256,
  maxChars = 140_000
): { dataUrl: string; mimeType: 'image/webp' | 'image/jpeg'; sizeBytes: number } {
  const canvas = document.createElement('canvas');
  canvas.width = outputSize;
  canvas.height = outputSize;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas tidak tersedia di browser ini.');

  const baseSide = Math.min(img.naturalWidth, img.naturalHeight);
  const safeZoom = Math.max(1, Math.min(3, crop.zoom));
  const cropSide = baseSide / safeZoom;

  const maxOffsetX = Math.max(0, (img.naturalWidth - cropSide) / 2);
  const maxOffsetY = Math.max(0, (img.naturalHeight - cropSide) / 2);
  const sx = (img.naturalWidth - cropSide) / 2 - crop.offsetX * maxOffsetX;
  const sy = (img.naturalHeight - cropSide) / 2 - crop.offsetY * maxOffsetY;

  ctx.fillStyle = '#111827';
  ctx.fillRect(0, 0, outputSize, outputSize);
  ctx.drawImage(
    img,
    Math.max(0, Math.min(img.naturalWidth - cropSide, sx)),
    Math.max(0, Math.min(img.naturalHeight - cropSide, sy)),
    cropSide,
    cropSide,
    0,
    0,
    outputSize,
    outputSize
  );

  // Try WebP first, fall back to JPEG with progressive compression
  let mimeType: 'image/webp' | 'image/jpeg' = 'image/webp';
  let quality = 0.82;
  let dataUrl = canvas.toDataURL(mimeType, quality);
  if (!dataUrl.startsWith('data:image/webp')) {
    mimeType = 'image/jpeg';
    dataUrl = canvas.toDataURL(mimeType, quality);
  }

  while (dataUrl.length > maxChars && quality > 0.35) {
    quality -= 0.1;
    dataUrl = canvas.toDataURL(mimeType, quality);
  }

  if (dataUrl.length > maxChars) {
    throw new Error('Gambar masih terlalu besar setelah dikompres. Coba pilih gambar yang lebih sederhana.');
  }

  const sizeBytes = Math.round((dataUrl.length * 3) / 4);
  return { dataUrl, mimeType, sizeBytes };
}

export async function compressChatPhoto(file: File, maxDimension = 720, maxChars = 220_000): Promise<string> {
  const img = await loadImageElement(file);
  const scale = Math.min(1, maxDimension / Math.max(img.naturalWidth, img.naturalHeight));
  const w = Math.max(64, Math.round(img.naturalWidth * scale));
  const h = Math.max(64, Math.round(img.naturalHeight * scale));

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas tidak tersedia.');

  ctx.drawImage(img, 0, 0, w, h);

  let mimeType: 'image/webp' | 'image/jpeg' = 'image/webp';
  let quality = 0.78;
  let dataUrl = canvas.toDataURL(mimeType, quality);
  if (!dataUrl.startsWith('data:image/webp')) {
    mimeType = 'image/jpeg';
    dataUrl = canvas.toDataURL(mimeType, quality);
  }

  while (dataUrl.length > maxChars && quality > 0.3) {
    quality -= 0.1;
    dataUrl = canvas.toDataURL(mimeType, quality);
  }

  if (dataUrl.length > maxChars) {
    throw new Error('Foto terlalu besar untuk dikirim di chat. Gunakan gambar lebih kecil.');
  }

  return dataUrl;
}

export async function compressAnnouncementImage(
  file: File,
  maxDimension = 960,
  maxChars = 280_000
): Promise<{ dataUrl: string; mimeType: 'image/webp' | 'image/jpeg'; sizeBytes: number }> {
  const img = await loadImageElement(file);
  let dim = maxDimension;
  let mimeType: 'image/webp' | 'image/jpeg' = 'image/webp';
  let dataUrl = '';

  for (let attempt = 0; attempt < 3; attempt++) {
    const scale = Math.min(1, dim / Math.max(img.naturalWidth, img.naturalHeight));
    const w = Math.max(96, Math.round(img.naturalWidth * scale));
    const h = Math.max(96, Math.round(img.naturalHeight * scale));

    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas tidak tersedia di browser ini.');

    ctx.drawImage(img, 0, 0, w, h);

    mimeType = 'image/webp';
    let quality = 0.82;
    dataUrl = canvas.toDataURL(mimeType, quality);
    if (!dataUrl.startsWith('data:image/webp')) {
      mimeType = 'image/jpeg';
      dataUrl = canvas.toDataURL(mimeType, quality);
    }

    while (dataUrl.length > maxChars && quality > 0.35) {
      quality -= 0.1;
      dataUrl = canvas.toDataURL(mimeType, quality);
    }
    if (dataUrl.length <= maxChars) {
      const sizeBytes = Math.round((dataUrl.length * 3) / 4);
      return { dataUrl, mimeType, sizeBytes };
    }
    dim = Math.round(dim * 0.7);
  }

  throw new Error('Gambar pengumuman masih terlalu besar setelah dikompres. Coba pilih gambar yang lebih ringan.');
}

