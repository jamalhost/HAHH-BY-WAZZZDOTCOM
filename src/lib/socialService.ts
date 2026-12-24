import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { auth, db } from './firebase';
import {
  AdminRole,
  BlockedUserDoc,
  ExtendedUserProfile,
  MutedUserDoc,
  ProfilePhotoDoc,
} from '../types/social';
import { ADMIN_BOOTSTRAP_EMAIL } from './firebase';

const photoCache = new Map<string, string | null>();

export async function getUserAdminRole(
  uid: string,
  email?: string | null,
  emailVerified?: boolean
): Promise<AdminRole> {
  if (!uid || !emailVerified) return 'user';
  if (email && email.toLowerCase() === ADMIN_BOOTSTRAP_EMAIL.toLowerCase()) {
    return 'super_admin';
  }
  try {
    const snap = await getDoc(doc(db, 'admins', uid));
    if (snap.exists()) {
      const role = (snap.data()?.role as AdminRole) || 'super_admin';
      if (
        role === 'super_admin' ||
        role === 'admin' ||
        role === 'event_admin' ||
        role === 'moderator' ||
        role === 'game_manager' ||
        role === 'content_manager' ||
        role === 'support'
      ) {
        return role;
      }
      return 'super_admin';
    }
    const ecoSnap = await getDoc(doc(db, 'admin_roles', uid));
    if (ecoSnap.exists()) {
      const role = ecoSnap.data()?.role as AdminRole;
      if (
        role === 'super_admin' ||
        role === 'admin' ||
        role === 'event_admin' ||
        role === 'moderator' ||
        role === 'game_manager' ||
        role === 'content_manager' ||
        role === 'support'
      ) {
        return role;
      }
    }
    return 'user';
  } catch {
    return 'user';
  }
}

export function createDefaultExtendedProfile(
  uid: string,
  displayName: string,
  avatarId: string,
  friendCode: string
): ExtendedUserProfile {
  const safeUser =
    displayName
      .toLowerCase()
      .replace(/[^a-z0-9_]/g, '')
      .slice(0, 12) || 'pemain';
  const suffix = uid.slice(0, 4).toLowerCase().replace(/[^a-z0-9]/g, 'x');
  return {
    uid,
    username: `${safeUser}_${suffix}`.slice(0, 20),
    displayName: displayName.slice(0, 32) || 'Pemain HAH?!',
    avatarId: avatarId || 'zap',
    hasCustomPhoto: false,
    bio: '',
    level: 1,
    xp: 0,
    unlockedAchievements: [],
    gamesPlayed: 0,
    totalWins: 0,
    totalCorrect: 0,
    totalAnswered: 0,
    bestScore: 0,
    bestCombo: 0,
    dailyStreak: 0,
    favoriteCategory: 'logika',
    isOnline: true,
    socialLinks: {},
    profilePrivacy: 'public',
    messagePrivacy: 'everyone',
    allowIncomingCalls: true,
    friendsOnlyVoice: false,
    visibility: {
      photo: true,
      bio: true,
      socialLinks: true,
      stats: true,
      onlineStatus: true,
      matchHistory: true,
    },
    friendCode,
  };
}

export async function fetchExtendedProfile(uid: string): Promise<ExtendedUserProfile | null> {
  try {
    const snap = await getDoc(doc(db, 'user_profiles', uid));
    if (!snap.exists()) return null;
    return snap.data() as ExtendedUserProfile;
  } catch {
    return null;
  }
}

export async function upsertExtendedProfile(
  profile: ExtendedUserProfile,
  isFirstCreate = false
): Promise<void> {
  const ref = doc(db, 'user_profiles', profile.uid);
  const payload: Record<string, unknown> = {
    ...profile,
    isOnline: true,
    lastSeenAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  if (isFirstCreate) {
    payload.joinedAt = serverTimestamp();
  }
  await setDoc(ref, payload, { merge: true });
}

export async function setOnlinePresence(uid: string, isOnline: boolean): Promise<void> {
  try {
    await updateDoc(doc(db, 'user_profiles', uid), {
      isOnline,
      lastSeenAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch {
    // Non-critical presence ping
  }
}

export async function searchProfiles(term: string, maxResults = 20): Promise<ExtendedUserProfile[]> {
  try {
    const norm = term.trim().toLowerCase().replace(/^@/, '');
    const results = new Map<string, ExtendedUserProfile>();

    // Exact 6-char friend code query first so users beyond the first 60 docs are still found
    if (/^[a-z0-9]{6}$/.test(norm)) {
      try {
        const codeSnap = await getDocs(
          query(
            collection(db, 'user_profiles'),
            where('friendCode', '==', norm.toUpperCase()),
            limit(5)
          )
        );
        for (const d of codeSnap.docs) {
          const p = d.data() as ExtendedUserProfile;
          if (p.profilePrivacy !== 'private') {
            results.set(p.uid, p);
          }
        }
      } catch {
        // Fallback to bounded scan below
      }
    }

    const q = query(collection(db, 'user_profiles'), limit(100));
    const snap = await getDocs(q);
    for (const d of snap.docs) {
      const p = d.data() as ExtendedUserProfile;
      if (p.profilePrivacy === 'private') continue;
      if (
        !norm ||
        p.username?.toLowerCase().includes(norm) ||
        p.displayName?.toLowerCase().includes(norm) ||
        p.friendCode?.toLowerCase() === norm
      ) {
        results.set(p.uid, p);
      }
    }
    return Array.from(results.values()).slice(0, maxResults);
  } catch {
    return [];
  }
}

export async function fetchAllProfilesAdmin(): Promise<ExtendedUserProfile[]> {
  try {
    const snap = await getDocs(query(collection(db, 'user_profiles'), limit(100)));
    return snap.docs.map((d) => d.data() as ExtendedUserProfile);
  } catch {
    return [];
  }
}

export async function uploadProfilePhoto(
  uid: string,
  dataUrl: string,
  mimeType: 'image/webp' | 'image/jpeg' | 'image/png',
  sizeBytes: number
): Promise<void> {
  const payload: ProfilePhotoDoc = {
    uid,
    dataUrl,
    mimeType,
    sizeBytes,
  };
  await setDoc(doc(db, 'profile_photos', uid), {
    ...payload,
    updatedAt: serverTimestamp(),
  });
  photoCache.set(uid, dataUrl);
  await updateDoc(doc(db, 'user_profiles', uid), {
    hasCustomPhoto: true,
    updatedAt: serverTimestamp(),
  }).catch(() => {});
}

export async function deleteProfilePhoto(uid: string): Promise<void> {
  await deleteDoc(doc(db, 'profile_photos', uid));
  photoCache.set(uid, null);
  await updateDoc(doc(db, 'user_profiles', uid), {
    hasCustomPhoto: false,
    updatedAt: serverTimestamp(),
  }).catch(() => {});
}

export async function fetchProfilePhoto(uid: string, skipCache = false): Promise<string | null> {
  if (!uid) return null;
  if (!skipCache && photoCache.has(uid)) return photoCache.get(uid) ?? null;
  try {
    const snap = await getDoc(doc(db, 'profile_photos', uid));
    const url = snap.exists() ? ((snap.data()?.dataUrl as string) || null) : null;
    photoCache.set(uid, url);
    return url;
  } catch {
    return null;
  }
}

export function invalidatePhotoCache(uid: string): void {
  if (!uid) return;
  photoCache.delete(uid);
}

export async function fetchBlockedUsers(myUid: string): Promise<BlockedUserDoc[]> {
  try {
    const q = query(
      collection(db, 'blocked_users'),
      where('blockerUid', '==', myUid),
      limit(100)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<BlockedUserDoc, 'id'>) }));
  } catch {
    return [];
  }
}

export async function blockUser(myUid: string, blockedUid: string, blockedName: string): Promise<void> {
  const id = `${myUid}__${blockedUid}`;
  await setDoc(doc(db, 'blocked_users', id), {
    blockerUid: myUid,
    blockedUid,
    blockedName: blockedName.slice(0, 32),
    createdAt: serverTimestamp(),
  });
}

export async function unblockUser(myUid: string, blockedUid: string): Promise<void> {
  const id = `${myUid}__${blockedUid}`;
  await deleteDoc(doc(db, 'blocked_users', id));
}

export async function fetchMyMuteStatus(uid: string): Promise<MutedUserDoc | null> {
  try {
    const snap = await getDoc(doc(db, 'muted_users', uid));
    if (!snap.exists()) return null;
    const data = snap.data() as MutedUserDoc;
    if (data.expiresAtMs && data.expiresAtMs < Date.now()) {
      return null;
    }
    return data;
  } catch {
    return null;
  }
}

export async function fetchAllMutedUsersAdmin(): Promise<MutedUserDoc[]> {
  try {
    const snap = await getDocs(query(collection(db, 'muted_users'), limit(100)));
    return snap.docs.map((d) => d.data() as MutedUserDoc);
  } catch {
    return [];
  }
}

export async function muteUserMod(
  targetUid: string,
  displayName: string,
  reason: string,
  durationMinutes: number
): Promise<void> {
  const actorUid = auth.currentUser?.uid || '';
  await setDoc(doc(db, 'muted_users', targetUid), {
    uid: targetUid,
    displayName: displayName.slice(0, 32),
    reason: reason.slice(0, 200),
    mutedBy: actorUid,
    expiresAtMs: Date.now() + durationMinutes * 60_000,
    createdAt: serverTimestamp(),
  });
}

export async function unmuteUserMod(targetUid: string): Promise<void> {
  await deleteDoc(doc(db, 'muted_users', targetUid));
}

export async function deleteMyAccountRecords(uid: string): Promise<void> {
  await Promise.allSettled([
    deleteDoc(doc(db, 'profile_photos', uid)),
    deleteDoc(doc(db, 'user_profiles', uid)),
    deleteDoc(doc(db, 'publicProfiles', uid)),
    deleteDoc(doc(db, 'users', uid)),
    deleteDoc(doc(db, 'broadcast_settings', uid)),
  ]);
  photoCache.delete(uid);
}
