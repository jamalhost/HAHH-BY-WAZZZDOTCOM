import { getDownloadURL, ref, uploadBytes } from 'firebase/storage';
import { storage } from './firebase';
import { compressAnnouncementImage } from './imageUtils';
import { detectAnnouncementMediaKind } from '../game/announcementMedia';

export interface UploadedAnnouncementMedia {
  url: string;
  mediaType: 'image' | 'video';
  storageMode: 'storage' | 'firestore';
  sizeBytes: number;
}

/**
 * Uploads announcement media:
 * - Images (JPG/PNG/WebP <= 5 MB): tries Firebase Storage first, falls back to compressed
 *   WebP/JPEG data URL so admin uploads work even if Storage bucket isn't active yet.
 * - Videos (MP4/WebM <= 25 MB): uploads to Firebase Storage; if Storage isn't active,
 *   returns a clear Indonesian error advising to paste an HTTPS video URL.
 */
export async function uploadAnnouncementMedia(file: File): Promise<UploadedAnnouncementMedia> {
  const kindCheck = detectAnnouncementMediaKind(file);
  if (!kindCheck.valid || !kindCheck.kind) {
    throw new Error(kindCheck.error || 'File media tidak valid.');
  }

  const stamp = `${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;

  if (kindCheck.kind === 'video') {
    const ext = file.name.toLowerCase().endsWith('.webm') || file.type === 'video/webm' ? 'webm' : 'mp4';
    const contentType = ext === 'webm' ? 'video/webm' : 'video/mp4';
    const storagePath = `announcements/ann_${stamp}.${ext}`;
    try {
      const fileRef = ref(storage, storagePath);
      await uploadBytes(fileRef, file, {
        contentType,
        cacheControl: 'public,max-age=3600',
      });
      const url = await getDownloadURL(fileRef);
      return {
        url,
        mediaType: 'video',
        storageMode: 'storage',
        sizeBytes: file.size,
      };
    } catch {
      throw new Error(
        'Upload file video langsung membutuhkan Firebase Storage aktif di Firebase Console. Kamu tetap bisa menempelkan URL video HTTPS (.mp4/.webm) pada kolom di bawah.'
      );
    }
  }

  // Image flow: try Storage first, fallback to compressed Firestore data URL
  const mimeLower = (file.type || '').toLowerCase();
  const isPng = mimeLower === 'image/png' || file.name.toLowerCase().endsWith('.png');
  const isWebp = mimeLower === 'image/webp' || file.name.toLowerCase().endsWith('.webp');
  const ext = isPng ? 'png' : isWebp ? 'webp' : 'jpg';
  const contentType = isPng ? 'image/png' : isWebp ? 'image/webp' : 'image/jpeg';
  const storagePath = `announcements/ann_${stamp}.${ext}`;

  try {
    const fileRef = ref(storage, storagePath);
    await uploadBytes(fileRef, file, {
      contentType,
      cacheControl: 'public,max-age=3600',
    });
    const url = await getDownloadURL(fileRef);
    return {
      url,
      mediaType: 'image',
      storageMode: 'storage',
      sizeBytes: file.size,
    };
  } catch {
    // Graceful fallback: compress image so it fits cleanly inside Firestore document rule
    const compressed = await compressAnnouncementImage(file, 960, 280_000);
    return {
      url: compressed.dataUrl,
      mediaType: 'image',
      storageMode: 'firestore',
      sizeBytes: compressed.sizeBytes,
    };
  }
}
