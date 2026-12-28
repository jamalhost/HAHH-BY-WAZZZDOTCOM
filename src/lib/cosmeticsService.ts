import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Unsubscribe,
} from 'firebase/firestore';
import { getDownloadURL, ref, uploadBytes } from 'firebase/storage';
import { db, storage } from './firebase';
import type { CosmeticItem, CosmeticSlot, CosmeticWallet } from '../game/upgradeStore';
import { loadExtraAppearance, TournamentMedal } from '../game/featuresStore';

export interface CustomCosmeticDoc extends CosmeticItem {
  createdByUid?: string;
  createdAtMs: number;
}

export async function fetchCustomCosmetics(): Promise<CustomCosmeticDoc[]> {
  try {
    const q = query(collection(db, 'custom_cosmetics'), orderBy('createdAtMs', 'desc'), limit(80));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({
      ...(d.data() as Omit<CustomCosmeticDoc, 'id'>),
      id: d.id,
      isAdminUploaded: true,
    }));
  } catch {
    return [];
  }
}

export function subscribeCustomCosmetics(
  onUpdate: (items: CustomCosmeticDoc[]) => void
): Unsubscribe {
  const q = query(collection(db, 'custom_cosmetics'), orderBy('createdAtMs', 'desc'), limit(80));
  return onSnapshot(
    q,
    (snap) => {
      onUpdate(
        snap.docs.map((d) => ({
          ...(d.data() as Omit<CustomCosmeticDoc, 'id'>),
          id: d.id,
          isAdminUploaded: true,
        }))
      );
    },
    () => onUpdate([])
  );
}

/**
 * Uploads an image file (PNG/WebP/JPEG) for an admin-created frame/cosmetic.
 * Tries Firebase Storage first; falls back to compact data URL (<= 160KB) if Storage bucket isn't active.
 */
export async function uploadCosmeticFrameImage(
  file: File,
  cosmeticId: string
): Promise<string> {
  if (!/^image\/(png|webp|jpeg)$/i.test(file.type)) {
    throw new Error('File gambar harus berformat PNG, WebP, atau JPEG.');
  }
  if (file.size > 3 * 1024 * 1024) {
    throw new Error('Ukuran file gambar maksimal 3 MB.');
  }

  const ext = file.type === 'image/png' ? 'png' : file.type === 'image/webp' ? 'webp' : 'jpg';
  const storagePath = `cosmetics/${cosmeticId}.${ext}`;
  try {
    const storageRef = ref(storage, storagePath);
    await uploadBytes(storageRef, file, {
      contentType: file.type,
      cacheControl: 'public,max-age=86400',
    });
    return await getDownloadURL(storageRef);
  } catch {
    // Graceful fallback: compress via canvas into <= 150 KB data URL
    const dataUrl = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        const img = new Image();
        img.onload = () => {
          const canvas = document.createElement('canvas');
          const maxDim = 320;
          const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
          canvas.width = Math.max(64, Math.round(img.width * scale));
          canvas.height = Math.max(64, Math.round(img.height * scale));
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            reject(new Error('Canvas tidak tersedia.'));
            return;
          }
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          const out = canvas.toDataURL('image/webp', 0.85);
          if (out.length > 180_000) {
            reject(new Error('Gambar masih terlalu besar. Gunakan PNG/WebP yang lebih ringan.'));
            return;
          }
          resolve(out);
        };
        img.onerror = () => reject(new Error('Gagal membaca gambar.'));
        img.src = String(reader.result || '');
      };
      reader.onerror = () => reject(new Error('Gagal membuka file gambar.'));
      reader.readAsDataURL(file);
    });
    return dataUrl;
  }
}

export async function saveCustomCosmeticAdmin(params: {
  id?: string;
  slot: CosmeticSlot;
  name: string;
  description: string;
  price: number;
  previewClass: string;
  accentHex: string;
  badgeText?: string;
  imageUrl?: string;
  createdByUid: string;
}): Promise<CustomCosmeticDoc> {
  const id = (params.id || `adm_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`)
    .replace(/[^a-zA-Z0-9_-]/g, '')
    .slice(0, 48);

  const safePrice = Math.max(0, Math.min(100000, Math.round(params.price || 0)));
  const safeAccent = /^#[0-9a-fA-F]{6}$/.test(params.accentHex) ? params.accentHex : '#FACC15';
  const docData: Record<string, unknown> = {
    slot: params.slot,
    name: params.name.trim().slice(0, 48),
    description: params.description.trim().slice(0, 140),
    price: safePrice,
    previewClass: (params.previewClass || 'ring-4 ring-[#FACC15]').slice(0, 220),
    accentHex: safeAccent,
    badgeText: (params.badgeText || '').trim().toUpperCase().slice(0, 16),
    imageUrl: (params.imageUrl || '').slice(0, 185_000),
    createdByUid: params.createdByUid,
    createdAtMs: Date.now(),
    updatedAt: serverTimestamp(),
  };

  await setDoc(doc(db, 'custom_cosmetics', id), docData);
  return {
    id,
    slot: params.slot,
    name: String(docData.name),
    description: String(docData.description),
    price: safePrice,
    previewClass: String(docData.previewClass),
    accentHex: safeAccent,
    badgeText: String(docData.badgeText || ''),
    imageUrl: String(docData.imageUrl || ''),
    createdByUid: params.createdByUid,
    createdAtMs: Number(docData.createdAtMs),
    isAdminUploaded: true,
  };
}

export async function deleteCustomCosmeticAdmin(id: string): Promise<void> {
  await deleteDoc(doc(db, 'custom_cosmetics', id));
}

export async function fetchUserCoinsCloud(uid: string): Promise<number | null> {
  if (!uid) return null;
  try {
    const snap = await getDoc(doc(db, 'user_cosmetics', uid));
    if (!snap.exists()) return null;
    const coins = snap.data()?.coins;
    return typeof coins === 'number' ? Math.max(0, Math.floor(coins)) : null;
  } catch {
    return null;
  }
}

export interface PublicAppearance {
  uid: string;
  equipped: Record<CosmeticSlot, string>;
  customBadge?: CosmeticWallet['customBadge'];
  nameStyle?: string;
  entranceEffect?: string;
  customTitle?: string;
  activityStatus?: string;
  medals?: TournamentMedal[];
  updatedAtMs: number;
}

const appearanceCache = new Map<string, { data: PublicAppearance | null; fetchedAt: number }>();
const inFlightAppearances = new Map<string, Promise<PublicAppearance | null>>();
const APPEARANCE_TTL_MS = 60_000;

export async function syncPublicAppearanceToCloud(
  uid: string,
  wallet: Pick<CosmeticWallet, 'equipped' | 'customBadge'>
): Promise<void> {
  if (!uid) return;
  const extra = loadExtraAppearance();
  const payload: PublicAppearance = {
    uid,
    equipped: {
      frame: wallet.equipped?.frame || 'frame_default',
      tv_theme: wallet.equipped?.tv_theme || 'tv_default',
      profile_theme: wallet.equipped?.profile_theme || 'prof_default',
      chat_badge: wallet.equipped?.chat_badge || 'badge_none',
    },
    customBadge: wallet.customBadge ?? null,
    nameStyle: (extra.nameStyle || 'name_default').slice(0, 40),
    entranceEffect: (extra.entranceEffect || 'ent_none').slice(0, 40),
    customTitle: (extra.customTitle || '').slice(0, 20),
    activityStatus: (extra.activityStatus || '').slice(0, 48),
    medals: Array.isArray(extra.medals)
      ? extra.medals.slice(0, 24).map((m) => ({
          id: String(m.id || '').slice(0, 40),
          tournamentName: String(m.tournamentName || 'Turnamen').slice(0, 48),
          rank: m.rank === 1 || m.rank === 2 || m.rank === 3 ? m.rank : 3,
          awardedAtMs: typeof m.awardedAtMs === 'number' ? m.awardedAtMs : Date.now(),
        }))
      : [],
    updatedAtMs: Date.now(),
  };
  appearanceCache.set(uid, { data: payload, fetchedAt: Date.now() });
  try {
    await setDoc(doc(db, 'public_appearance', uid), payload);
  } catch {
    // non-fatal offline fallback
  }
}

export async function fetchPublicAppearancesMap(
  uids: string[]
): Promise<Record<string, PublicAppearance>> {
  const unique = Array.from(new Set(uids.filter((u) => typeof u === 'string' && u.length > 0))).slice(0, 30);
  const out: Record<string, PublicAppearance> = {};
  const now = Date.now();
  const toFetch: string[] = [];

  for (const uid of unique) {
    const cached = appearanceCache.get(uid);
    if (cached && now - cached.fetchedAt < APPEARANCE_TTL_MS) {
      if (cached.data) out[uid] = cached.data;
    } else {
      toFetch.push(uid);
    }
  }

  await Promise.all(
    toFetch.map(async (uid) => {
      let pending = inFlightAppearances.get(uid);
      if (!pending) {
        pending = (async () => {
          try {
            const snap = await getDoc(doc(db, 'public_appearance', uid));
            if (snap.exists()) {
              const data = snap.data() as PublicAppearance;
              appearanceCache.set(uid, { data, fetchedAt: Date.now() });
              return data;
            }
            appearanceCache.set(uid, { data: null, fetchedAt: Date.now() });
            return null;
          } catch {
            // leave uncached on transient failure
            return null;
          } finally {
            inFlightAppearances.delete(uid);
          }
        })();
        inFlightAppearances.set(uid, pending);
      }
      const data = await pending;
      if (data) out[uid] = data;
    })
  );

  return out;
}

export async function syncWalletToCloud(uid: string, wallet: CosmeticWallet): Promise<void> {
  if (!uid) return;
  try {
    await Promise.all([
      setDoc(
        doc(db, 'user_cosmetics', uid),
        {
          uid,
          coins: Math.max(0, Math.min(1_000_000, Math.floor(wallet.coins))),
          ownedIds: wallet.ownedIds.slice(0, 400),
          equipped: wallet.equipped,
          customBadge: wallet.customBadge ?? null,
          updatedAtMs: Date.now(),
        },
        { merge: true }
      ),
      syncPublicAppearanceToCloud(uid, wallet),
    ]);
  } catch {
    // non-fatal offline fallback
  }
}

export async function fetchWalletFromCloud(uid: string): Promise<Partial<CosmeticWallet> | null> {
  if (!uid) return null;
  try {
    const snap = await getDoc(doc(db, 'user_cosmetics', uid));
    if (!snap.exists()) return null;
    const data = snap.data() as Partial<CosmeticWallet>;
    return data;
  } catch {
    return null;
  }
}

export function subscribeMyWalletCoins(
  uid: string,
  onUpdate: (coins: number, data: Partial<CosmeticWallet>) => void
): Unsubscribe {
  return onSnapshot(
    doc(db, 'user_cosmetics', uid),
    (snap) => {
      if (!snap.exists()) return;
      const data = snap.data() as Partial<CosmeticWallet>;
      if (typeof data.coins === 'number') {
        onUpdate(Math.max(0, Math.floor(data.coins)), data);
      }
    },
    () => {}
  );
}

/**
 * Admin action: add or subtract coins for ANY user (including self!).
 * Writes directly to user_cosmetics/{targetUid}, and live listeners update immediately.
 */
export async function adjustUserCoinsAdmin(params: {
  targetUid: string;
  delta: number;
  currentLocalCoinsFallback?: number;
}): Promise<number> {
  const uid = params.targetUid.trim();
  if (!uid) throw new Error('UID pengguna tidak valid.');
  const refDoc = doc(db, 'user_cosmetics', uid);
  const snap = await getDoc(refDoc);
  const existing = snap.exists() ? (snap.data() as Partial<CosmeticWallet>) : null;
  const baseCoins =
    typeof existing?.coins === 'number'
      ? Math.floor(existing.coins)
      : Math.max(0, Math.floor(params.currentLocalCoinsFallback ?? 200));
  const nextCoins = Math.max(0, Math.min(1_000_000, baseCoins + Math.round(params.delta)));

  await setDoc(
    refDoc,
    {
      uid,
      coins: nextCoins,
      ownedIds: Array.isArray(existing?.ownedIds)
        ? existing!.ownedIds.slice(0, 400)
        : ['frame_default', 'tv_default', 'prof_default', 'badge_none'],
      equipped: existing?.equipped || {
        frame: 'frame_default',
        tv_theme: 'tv_default',
        profile_theme: 'prof_default',
        chat_badge: 'badge_none',
      },
      customBadge: existing?.customBadge ?? null,
      updatedAtMs: Date.now(),
    },
    { merge: true }
  );

  return nextCoins;
}
