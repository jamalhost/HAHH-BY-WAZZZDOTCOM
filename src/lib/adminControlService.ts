import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
} from 'firebase/firestore';
import { auth, db } from './firebase';
import {
  AdminControlSettingsDoc,
  BannedUserDoc,
  DEFAULT_CONTROL_SETTINGS,
  KickedUserDoc,
  TitleIconKey,
  UserTitleDoc,
} from '../types/adminControl';

// ======================== MAINTENANCE & FEATURE LOCKS ========================
export function subscribeAdminControls(
  cb: (settings: AdminControlSettingsDoc) => void
): () => void {
  return onSnapshot(
    doc(db, 'appSettings', 'controls'),
    (snap) => {
      if (!snap.exists()) {
        cb(DEFAULT_CONTROL_SETTINGS);
        return;
      }
      const d = snap.data() as Partial<AdminControlSettingsDoc>;
      cb({
        website: d.website || DEFAULT_CONTROL_SETTINGS.website,
        pages: d.pages || {},
        modes: d.modes || {},
        arcadeGames: d.arcadeGames || {},
        playroomGames: d.playroomGames || {},
        updatedBy: d.updatedBy,
        updatedAtMs: d.updatedAtMs || 0,
      });
    },
    () => cb(DEFAULT_CONTROL_SETTINGS)
  );
}

export async function saveAdminControls(
  settings: AdminControlSettingsDoc
): Promise<void> {
  const actor = auth.currentUser?.uid || '';
  await setDoc(doc(db, 'appSettings', 'controls'), {
    website: {
      status: settings.website.status === 'maintenance' ? 'maintenance' : 'open',
      message: (settings.website.message || '').slice(0, 240),
    },
    pages: settings.pages || {},
    modes: settings.modes || {},
    arcadeGames: settings.arcadeGames || {},
    playroomGames: settings.playroomGames || {},
    updatedBy: actor,
    updatedAtMs: Date.now(),
  });
}

// ======================== BANS ========================
export function subscribeMyBanStatus(
  uid: string,
  cb: (ban: BannedUserDoc | null) => void
): () => void {
  return onSnapshot(
    doc(db, 'banned_users', uid),
    (snap) => {
      if (!snap.exists()) {
        cb(null);
        return;
      }
      const data = snap.data() as BannedUserDoc;
      if (!data.permanent && data.expiresAtMs && data.expiresAtMs < Date.now()) {
        cb(null);
        return;
      }
      cb(data);
    },
    () => cb(null)
  );
}

export async function fetchAllBannedUsersAdmin(): Promise<BannedUserDoc[]> {
  try {
    const snap = await getDocs(queryLimit('banned_users', 100));
    return snap.docs.map((d) => d.data() as BannedUserDoc);
  } catch {
    return [];
  }
}

export async function banUserAdmin(params: {
  targetUid: string;
  displayName: string;
  reason: string;
  permanent: boolean;
  durationMinutes?: number;
}): Promise<void> {
  const actorUid = auth.currentUser?.uid || '';
  const expiresAtMs = params.permanent
    ? 0
    : Date.now() + Math.max(1, params.durationMinutes || 60) * 60_000;
  await setDoc(doc(db, 'banned_users', params.targetUid), {
    uid: params.targetUid,
    displayName: params.displayName.slice(0, 32) || 'Pemain',
    reason: (params.reason || 'Melanggar aturan komunitas HAH?!').slice(0, 220),
    permanent: params.permanent,
    expiresAtMs,
    bannedBy: actorUid,
    createdAt: serverTimestamp(),
  });
}

export async function unbanUserAdmin(targetUid: string): Promise<void> {
  await deleteDoc(doc(db, 'banned_users', targetUid));
}

// ======================== KICKS ========================
export function subscribeMyKickSignal(
  uid: string,
  cb: (kick: KickedUserDoc | null) => void
): () => void {
  return onSnapshot(
    doc(db, 'kicked_users', uid),
    (snap) => {
      cb(snap.exists() ? (snap.data() as KickedUserDoc) : null);
    },
    () => cb(null)
  );
}

export async function kickUserAdmin(
  targetUid: string,
  displayName: string,
  reason: string
): Promise<void> {
  const actorUid = auth.currentUser?.uid || '';
  await setDoc(doc(db, 'kicked_users', targetUid), {
    uid: targetUid,
    displayName: displayName.slice(0, 32) || 'Pemain',
    reason: (reason || 'Dikeluarkan sementara oleh admin.').slice(0, 200),
    kickedBy: actorUid,
    kickedAtMs: Date.now(),
    createdAt: serverTimestamp(),
  });
}

// ======================== CUSTOM USER TITLES ========================
export function subscribeAllUserTitles(
  cb: (map: Record<string, UserTitleDoc>) => void
): () => void {
  return onSnapshot(
    queryLimit('user_titles', 200),
    (snap) => {
      const map: Record<string, UserTitleDoc> = {};
      for (const d of snap.docs) {
        map[d.id] = d.data() as UserTitleDoc;
      }
      cb(map);
    },
    () => cb({})
  );
}

export async function saveUserTitleAdmin(params: {
  targetUid: string;
  title: string;
  color: string;
  bgColor: string;
  icon: TitleIconKey;
  visible: boolean;
}): Promise<void> {
  const cleanTitle = params.title.trim().slice(0, 24);
  if (!cleanTitle) throw new Error('Teks title tidak boleh kosong.');
  const safeHex = (val: string, fallback: string) =>
    /^#[0-9a-fA-F]{6}$/.test(val) ? val.toUpperCase() : fallback;
  await setDoc(doc(db, 'user_titles', params.targetUid), {
    uid: params.targetUid,
    title: cleanTitle,
    color: safeHex(params.color, '#FFFFFF'),
    bgColor: safeHex(params.bgColor, '#2563EB'),
    icon: params.icon,
    visible: params.visible,
    updatedBy: auth.currentUser?.uid || '',
    updatedAtMs: Date.now(),
  });
}

export async function removeUserTitleAdmin(targetUid: string): Promise<void> {
  await deleteDoc(doc(db, 'user_titles', targetUid));
}

function queryLimit(colName: string, n: number) {
  return query(collection(db, colName), limit(n));
}
