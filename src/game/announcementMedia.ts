export type AnnouncementMediaType = '' | 'image' | 'video';

export interface SanitizedAnnouncementMedia {
  valid: boolean;
  url: string;
  mediaType: AnnouncementMediaType;
  error?: string;
}

const DATA_IMAGE_RE = /^data:image\/(webp|jpeg|png);base64,[A-Za-z0-9+/=]+$/;
const HTTPS_URL_RE = /^https:\/\/[^\s"'<>]+$/i;
const VIDEO_EXT_RE = /\.(mp4|webm|mov)(\?|#|$)/i;

export const MAX_ANNOUNCEMENT_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB before compression
export const MAX_ANNOUNCEMENT_VIDEO_BYTES = 25 * 1024 * 1024; // 25 MB for Storage upload
export const MAX_ANNOUNCEMENT_DATA_URL_CHARS = 320_000;
export const MAX_ANNOUNCEMENT_HTTPS_URL_CHARS = 600;

export function sanitizeAnnouncementMediaUrl(
  rawUrl: string | undefined | null,
  hintType?: string
): SanitizedAnnouncementMedia {
  const trimmed = (rawUrl || '').trim();
  if (!trimmed) {
    return { valid: true, url: '', mediaType: '' };
  }

  if (/^(javascript|vbscript|file):/i.test(trimmed)) {
    return {
      valid: false,
      url: '',
      mediaType: '',
      error: 'Skema tautan media tidak diizinkan.',
    };
  }

  if (trimmed.startsWith('data:')) {
    if (trimmed.length > MAX_ANNOUNCEMENT_DATA_URL_CHARS) {
      return {
        valid: false,
        url: '',
        mediaType: '',
        error: 'Ukuran gambar terkompres melebihi batas (320 KB). Pilih gambar lebih ringan.',
      };
    }
    if (!DATA_IMAGE_RE.test(trimmed)) {
      return {
        valid: false,
        url: '',
        mediaType: '',
        error: 'Format gambar Base64 harus WebP, JPEG, atau PNG.',
      };
    }
    return { valid: true, url: trimmed, mediaType: 'image' };
  }

  if (!HTTPS_URL_RE.test(trimmed)) {
    return {
      valid: false,
      url: '',
      mediaType: '',
      error: 'URL media harus diawali https:// atau diunggah dari galeri.',
    };
  }

  if (trimmed.length > MAX_ANNOUNCEMENT_HTTPS_URL_CHARS) {
    return {
      valid: false,
      url: '',
      mediaType: '',
      error: 'URL media terlalu panjang (maks. 600 karakter).',
    };
  }

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:') {
      return {
        valid: false,
        url: '',
        mediaType: '',
        error: 'Hanya URL https:// yang diizinkan.',
      };
    }
  } catch {
    return {
      valid: false,
      url: '',
      mediaType: '',
      error: 'Format URL media tidak valid.',
    };
  }

  const inferredVideo = hintType === 'video' || VIDEO_EXT_RE.test(trimmed);
  return {
    valid: true,
    url: trimmed,
    mediaType: inferredVideo ? 'video' : 'image',
  };
}

export function detectAnnouncementMediaKind(file: {
  type: string;
  name: string;
  size: number;
}): { valid: boolean; kind?: 'image' | 'video'; error?: string } {
  if (!file || file.size <= 0) {
    return { valid: false, error: 'File media kosong atau tidak valid.' };
  }

  const mime = (file.type || '').toLowerCase().trim();
  const name = (file.name || '').toLowerCase().trim();
  const isVideoMime = mime === 'video/mp4' || mime === 'video/webm';
  const isVideoExt = /\.(mp4|webm)$/i.test(name);

  if (isVideoMime || (!mime && isVideoExt)) {
    if (file.size > MAX_ANNOUNCEMENT_VIDEO_BYTES) {
      return { valid: false, error: 'Ukuran video maksimal 25 MB.' };
    }
    return { valid: true, kind: 'video' };
  }

  const isImageMime =
    mime === 'image/jpeg' || mime === 'image/jpg' || mime === 'image/png' || mime === 'image/webp';
  const isImageExt = /\.(jpe?g|png|webp)$/i.test(name);
  const hasKnownExt = /\.[a-z0-9]{2,5}$/i.test(name);

  if (mime && !isImageMime) {
    return {
      valid: false,
      error: 'Format tidak didukung. Gunakan gambar JPG/PNG/WebP atau video MP4/WebM.',
    };
  }
  if (hasKnownExt && !isImageExt) {
    return {
      valid: false,
      error: 'Ekstensi file tidak didukung. Gunakan JPG/PNG/WebP atau MP4/WebM.',
    };
  }
  if (!mime && !isImageExt) {
    return {
      valid: false,
      error: 'Format tidak didukung. Gunakan gambar JPG/PNG/WebP atau video MP4/WebM.',
    };
  }
  if (file.size > MAX_ANNOUNCEMENT_IMAGE_BYTES) {
    return { valid: false, error: 'Ukuran gambar maksimal 5 MB sebelum dikompres.' };
  }
  return { valid: true, kind: 'image' };
}
