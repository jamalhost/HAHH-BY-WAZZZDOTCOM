import { deleteDoc, doc, getDoc, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';
import { deleteObject, getDownloadURL, ref, uploadBytes } from 'firebase/storage';
import { db, storage } from './firebase';
import { deleteProfilePhoto, fetchProfilePhoto, invalidatePhotoCache, uploadProfilePhoto } from './socialService';
import type { GranularPrivacySettings } from '../game/ecosystemLogic';

export const LOCAL_AVATAR_STORAGE_KEY = 'hah_local_avatar_dataurl';

export interface AvatarMetadataDoc {
  uid: string;
  downloadUrl: string;
  storagePath: string;
  mimeType: 'image/webp' | 'image/jpeg' | 'image/png';
  sizeBytes: number;
  updatedAtMs: number;
  storageMode?: 'storage' | 'firestore';
}

const avatarUrlCache = new Map<string, string | null>();

export function invalidateAvatarCache(uid: string): void {
  if (!uid) return;
  avatarUrlCache.delete(uid);
  invalidatePhotoCache(uid);
}

export function getLocalGuestAvatar(): string | null {
  try {
    const val = localStorage.getItem(LOCAL_AVATAR_STORAGE_KEY);
    if (val && /^data:image\/(webp|jpeg|png);base64,/i.test(val)) return val;
    return null;
  } catch {
    return null;
  }
}

export function saveLocalGuestAvatar(dataUrl: string | null): void {
  try {
    if (!dataUrl) {
      localStorage.removeItem(LOCAL_AVATAR_STORAGE_KEY);
    } else if (/^data:image\/(webp|jpeg|png);base64,/i.test(dataUrl) && dataUrl.length <= 200_000) {
      localStorage.setItem(LOCAL_AVATAR_STORAGE_KEY, dataUrl);
    }
  } catch {
    // ignore storage quota errors
  }
}

function dataUrlToBlob(dataUrl: string, fallbackMime: string): Blob {
  const parts = dataUrl.split(',');
  const mimeMatch = parts[0].match(/data:([^;]+);base64/);
  const mime = mimeMatch ? mimeMatch[1] : fallbackMime;
  const binary = atob(parts[1] || '');
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return new Blob([bytes], { type: mime });
}

/**
 * Uploads cropped avatar binary to Firebase Storage (saving URL in `avatar_metadata/{uid}`),
 * and gracefully falls back to compressed `profile_photos/{uid}` when Storage isn't active
 * so gallery avatar uploads always work immediately.
 */
export async function uploadCustomAvatarToStorage(
  uid: string,
  croppedDataUrl: string,
  mimeType: 'image/webp' | 'image/jpeg' = 'image/webp',
  sizeBytes?: number
): Promise<AvatarMetadataDoc> {
  const ext = mimeType === 'image/jpeg' ? 'jpg' : 'webp';
  const storagePath = `avatars/${uid}/profile.${ext}`;
  const blob = dataUrlToBlob(croppedDataUrl, mimeType);
  if (blob.size > 5 * 1024 * 1024) {
    throw new Error('Ukuran avatar melebihi batas 5 MB.');
  }

  let downloadUrl = '';
  let storageSucceeded = false;
  try {
    const fileRef = ref(storage, storagePath);
    await uploadBytes(fileRef, blob, {
      contentType: mimeType,
      cacheControl: 'public,max-age=3600',
    });
    downloadUrl = await getDownloadURL(fileRef);
    storageSucceeded = true;
  } catch {
    storageSucceeded = false;
  }

  if (storageSucceeded && downloadUrl) {
    const meta: AvatarMetadataDoc = {
      uid,
      downloadUrl,
      storagePath,
      mimeType,
      sizeBytes: blob.size,
      updatedAtMs: Date.now(),
      storageMode: 'storage',
    };

    await setDoc(doc(db, 'avatar_metadata', uid), {
      uid: meta.uid,
      downloadUrl: meta.downloadUrl,
      storagePath: meta.storagePath,
      mimeType: meta.mimeType,
      sizeBytes: meta.sizeBytes,
      updatedAtMs: meta.updatedAtMs,
      updatedAt: serverTimestamp(),
    });
    await updateDoc(doc(db, 'user_profiles', uid), {
      hasCustomPhoto: true,
      updatedAt: serverTimestamp(),
    }).catch(() => {});

    avatarUrlCache.set(uid, downloadUrl);
    return meta;
  }

  // Graceful fallback to Firestore `profile_photos/{uid}` (strictly capped <= 200k chars & <= 180k bytes)
  const approxBytes = sizeBytes ?? Math.round((croppedDataUrl.length * 3) / 4);
  if (
    croppedDataUrl.length <= 198_000 &&
    approxBytes <= 178_000 &&
    /^data:image\/(webp|jpeg|png);base64,/i.test(croppedDataUrl)
  ) {
    await uploadProfilePhoto(uid, croppedDataUrl, mimeType, approxBytes);
    // Remove stale Storage metadata if any so fetchSyncedAvatarUrl picks the new photo
    await deleteDoc(doc(db, 'avatar_metadata', uid)).catch(() => {});
    avatarUrlCache.set(uid, croppedDataUrl);
    return {
      uid,
      downloadUrl: croppedDataUrl,
      storagePath: `profile_photos/${uid}`,
      mimeType,
      sizeBytes: approxBytes,
      updatedAtMs: Date.now(),
      storageMode: 'firestore',
    };
  }

  throw new Error(
    'Firebase Storage belum aktif dan gambar melebihi batas kompresi Firestore (180 KB). Coba pilih foto yang lebih kecil.'
  );
}

export async function removeCustomAvatarFromStorage(uid: string): Promise<void> {
  try {
    const snap = await getDoc(doc(db, 'avatar_metadata', uid));
    if (snap.exists()) {
      const data = snap.data() as Partial<AvatarMetadataDoc>;
      if (data.storagePath && data.storagePath.startsWith('avatars/')) {
        await deleteObject(ref(storage, data.storagePath)).catch(() => {});
      }
      await deleteDoc(doc(db, 'avatar_metadata', uid)).catch(() => {});
    }
  } catch {
    // ignore missing storage object
  }
  await deleteProfilePhoto(uid).catch(() => {});
  await updateDoc(doc(db, 'user_profiles', uid), {
    hasCustomPhoto: false,
    updatedAt: serverTimestamp(),
  }).catch(() => {});
  invalidateAvatarCache(uid);
}

/**
 * Resolves synced avatar URL: prefers Firebase Storage metadata (`avatar_metadata/{uid}`)
 * and gracefully falls back to legacy `profile_photos/{uid}` so old accounts keep working.
 */
export async function fetchSyncedAvatarUrl(uid: string, skipCache = false): Promise<string | null> {
  if (!uid) return null;
  if (!skipCache && avatarUrlCache.has(uid)) {
    return avatarUrlCache.get(uid) ?? null;
  }
  try {
    const metaSnap = await getDoc(doc(db, 'avatar_metadata', uid));
    if (metaSnap.exists()) {
      const url = (metaSnap.data()?.downloadUrl as string) || null;
      if (url && /^https:\/\//i.test(url)) {
        avatarUrlCache.set(uid, url);
        return url;
      }
    }
  } catch {
    // continue to legacy fallback
  }
  const legacy = await fetchProfilePhoto(uid, skipCache);
  avatarUrlCache.set(uid, legacy);
  return legacy;
}

export async function saveGranularPrivacySettings(
  uid: string,
  privacy: GranularPrivacySettings
): Promise<void> {
  await setDoc(
    doc(db, 'profile_settings', uid),
    {
      uid,
      privacy,
      updatedAtMs: Date.now(),
      updatedAt: serverTimestamp(),
    },
    { merge: true }
  );
  await updateDoc(doc(db, 'user_profiles', uid), {
    visibility: {
      photo: privacy.avatar !== 'private',
      bio: privacy.bio !== 'private',
      socialLinks: privacy.socialLinks !== 'private',
      stats: privacy.stats !== 'private',
      onlineStatus: privacy.onlineStatus !== 'private',
      matchHistory: privacy.matchHistory !== 'private',
    },
    updatedAt: serverTimestamp(),
  }).catch(() => {});
}

export async function fetchGranularPrivacySettings(uid: string): Promise<GranularPrivacySettings | null> {
  try {
    const snap = await getDoc(doc(db, 'profile_settings', uid));
    if (!snap.exists()) return null;
    return (snap.data()?.privacy as GranularPrivacySettings) || null;
  } catch {
    return null;
  }
}
