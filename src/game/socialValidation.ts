import { SocialLinks } from '../types/social';

export function validateUsername(raw: string): { valid: boolean; cleaned: string; error?: string } {
  const cleaned = raw.trim().toLowerCase().replace(/^@/, '');
  if (cleaned.length < 3 || cleaned.length > 20) {
    return { valid: false, cleaned, error: 'Username harus 3–20 karakter.' };
  }
  if (!/^[a-z0-9_]+$/.test(cleaned)) {
    return { valid: false, cleaned, error: 'Username hanya boleh huruf kecil, angka, dan underscore (_).' };
  }
  const reserved = new Set(['admin', 'moderator', 'system', 'hah', 'official', 'support']);
  if (reserved.has(cleaned)) {
    return { valid: false, cleaned, error: 'Username ini dicadangkan oleh sistem.' };
  }
  return { valid: true, cleaned };
}

export function validateBio(raw: string): { valid: boolean; cleaned: string; error?: string } {
  const cleaned = raw.replace(/\s+/g, ' ').trim();
  if (cleaned.length > 160) {
    return { valid: false, cleaned, error: 'Bio maksimal 160 karakter.' };
  }
  if (/https?:\/\/[^\s]+/i.test(cleaned)) {
    return { valid: false, cleaned, error: 'Gunakan kolom Media Sosial untuk menaruh tautan.' };
  }
  if (/(.)\1{9,}/.test(cleaned)) {
    return { valid: false, cleaned, error: 'Bio terdeteksi seperti spam karakter berulang.' };
  }
  return { valid: true, cleaned };
}

export function validateExternalUrl(raw: string, platform?: keyof SocialLinks): { valid: boolean; url: string; error?: string } {
  const trimmed = raw.trim();
  if (!trimmed) return { valid: true, url: '' };

  // Block dangerous schemes explicitly
  if (/^(javascript|data|vbscript|file):/i.test(trimmed)) {
    return { valid: false, url: '', error: 'Skema tautan tidak diizinkan.' };
  }

  let candidate = trimmed;
  if (platform === 'discord' && !/^https?:\/\//i.test(trimmed)) {
    // Allow Discord username tag or invite URL
    if (/^[a-zA-Z0-9._#]{2,37}$/.test(trimmed)) {
      return { valid: true, url: trimmed };
    }
  }

  if (!/^https?:\/\//i.test(candidate)) {
    if (platform === 'instagram' && /^@?[a-zA-Z0-9._]{1,30}$/.test(candidate)) {
      candidate = `https://instagram.com/${candidate.replace(/^@/, '')}`;
    } else if (platform === 'tiktok' && /^@?[a-zA-Z0-9._]{2,24}$/.test(candidate)) {
      candidate = `https://tiktok.com/@${candidate.replace(/^@/, '')}`;
    } else if (platform === 'youtube' && /^@?[a-zA-Z0-9._\-]{2,40}$/.test(candidate)) {
      candidate = `https://youtube.com/@${candidate.replace(/^@/, '')}`;
    } else {
      candidate = `https://${candidate}`;
    }
  }

  try {
    const parsed = new URL(candidate);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return { valid: false, url: '', error: 'Hanya tautan http/https yang diizinkan.' };
    }
    if (parsed.href.length > 180) {
      return { valid: false, url: '', error: 'URL terlalu panjang (maks. 180 karakter).' };
    }
    return { valid: true, url: parsed.toString() };
  } catch {
    return { valid: false, url: '', error: 'Format tautan tidak valid.' };
  }
}

export function validateImageFile(file: { type: string; size: number; name: string }, maxBytes = 5 * 1024 * 1024): { valid: boolean; error?: string } {
  const allowedMimes = new Set(['image/jpeg', 'image/jpg', 'image/png', 'image/webp']);
  const mime = (file.type || '').toLowerCase().trim();
  const lowerName = (file.name || '').toLowerCase().trim();
  const hasAllowedExt = /\.(jpe?g|png|webp)$/i.test(lowerName);
  const hasKnownExt = /\.[a-z0-9]{2,5}$/i.test(lowerName);

  if (file.size <= 0 || file.size > maxBytes) {
    const mb = Math.round(maxBytes / (1024 * 1024));
    return { valid: false, error: `Ukuran file terlalu besar. Maksimal ${mb} MB sebelum dikompres.` };
  }
  if (mime && !allowedMimes.has(mime)) {
    return { valid: false, error: 'Hanya file gambar JPG, PNG, atau WebP yang diperbolehkan.' };
  }
  if (hasKnownExt && !hasAllowedExt) {
    return { valid: false, error: 'Ekstensi file tidak valid (gunakan .jpg, .png, atau .webp).' };
  }
  if (!mime && !hasAllowedExt) {
    return { valid: false, error: 'Hanya file gambar JPG, PNG, atau WebP yang diperbolehkan.' };
  }
  return { valid: true };
}

export function buildConversationId(uidA: string, uidB: string): string {
  return [uidA.trim(), uidB.trim()].sort().join('__');
}

export function canSpectatorMutateMatch(): boolean {
  return false;
}
