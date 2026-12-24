import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getCountFromServer,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import type { FullWebsiteStats } from '../game/adminStats';
import type { ExtendedUserProfile } from '../types/social';
import {
  AdminLogEntry,
  AnnouncementItem,
  DailyChallengeConfig,
  FriendshipItem,
  LeaderboardEntry,
  PlayerProgress,
  PublicProfile,
  Question,
  RemoteAppSettings,
  ReportItem,
  WorldCountry,
} from '../types';
import { computeLevelFromXp, generateFriendCode, maxTheoreticalScore } from '../game/engine';
import {
  ADMIN_BOOTSTRAP_EMAIL,
  auth,
  db,
  handleFirestoreError,
  OperationType,
} from './firebase';

const MAX_DISPLAY_NAME = 32;
const ID_SAFE_REGEX = /^[a-zA-Z0-9_-]{1,128}$/;

export function sanitizeDisplayName(raw: string): string {
  const cleaned = raw.trim().replace(/\s+/g, ' ');
  return cleaned.slice(0, MAX_DISPLAY_NAME) || 'Pemain HAH';
}

export function isValidDocId(id: string): boolean {
  return ID_SAFE_REGEX.test(id);
}

export async function checkIsAdmin(uid: string | undefined, email: string | null | undefined, emailVerified: boolean | undefined): Promise<boolean> {
  if (!uid || !emailVerified) return false;
  if (email && email.toLowerCase() === ADMIN_BOOTSTRAP_EMAIL.toLowerCase()) {
    return true;
  }
  try {
    const snap = await getDoc(doc(db, 'admins', uid));
    return snap.exists();
  } catch {
    return false;
  }
}

let syncChain: Promise<void> = Promise.resolve();

export async function syncUserAccountDocs(progress: PlayerProgress): Promise<void> {
  const run = async (): Promise<void> => {
    const user = auth.currentUser;
    if (!user || !user.emailVerified) return;

    const uid = user.uid;
    const userPath = `users/${uid}`;
    const profilePath = `publicProfiles/${uid}`;
    const levelInfo = computeLevelFromXp(progress.xp);
    const safeName = sanitizeDisplayName(progress.displayName || user.displayName || 'Pemain HAH');
    const friendCode = /^[A-Z0-9]{6}$/.test(progress.friendCode)
      ? progress.friendCode
      : generateFriendCode(uid);
    const currentTheme: 'light' | 'dark' = document.documentElement.classList.contains('dark')
      ? 'dark'
      : 'light';

    let userOp: OperationType = OperationType.GET;
    try {
      const userRef = doc(db, 'users', uid);
      await runTransaction(db, async (tx) => {
        userOp = OperationType.GET;
        const existingUser = await tx.get(userRef);
        if (!existingUser.exists()) {
          userOp = OperationType.CREATE;
          tx.set(userRef, {
            uid,
            email: (user.email || '').slice(0, 120),
            soundEnabled: true,
            theme: currentTheme,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } else {
          const data = existingUser.data();
          if (data.theme !== currentTheme) {
            userOp = OperationType.UPDATE;
            tx.update(userRef, {
              theme: currentTheme,
              updatedAt: serverTimestamp(),
            });
          }
        }
      });
    } catch (error) {
      handleFirestoreError(error, userOp, userPath);
    }

    let profileOp: OperationType = OperationType.GET;
    try {
      const profileRef = doc(db, 'publicProfiles', uid);
      const payload = {
        uid,
        displayName: safeName,
        avatarId: progress.avatarId.slice(0, 24),
        xp: Math.min(Math.max(0, Math.floor(progress.xp)), 1000000),
        level: Math.min(Math.max(1, levelInfo.level), 999),
        bestScore: Math.min(Math.max(0, Math.floor(progress.bestScore)), 50000),
        gamesPlayed: Math.min(Math.max(0, Math.floor(progress.gamesPlayed)), 100000),
        totalCorrect: Math.min(Math.max(0, Math.floor(progress.totalCorrect)), 500000),
        bestCombo: Math.min(Math.max(0, Math.floor(progress.bestCombo)), 500),
        dailyStreak: Math.min(Math.max(0, Math.floor(progress.dailyStreak)), 3650),
        unlockedAchievements: progress.unlockedAchievements.slice(0, 20),
        friendCode,
        updatedAt: serverTimestamp(),
      };

      await runTransaction(db, async (tx) => {
        profileOp = OperationType.GET;
        const existingProfile = await tx.get(profileRef);
        if (!existingProfile.exists()) {
          profileOp = OperationType.CREATE;
          tx.set(profileRef, payload);
        } else {
          profileOp = OperationType.UPDATE;
          tx.update(profileRef, payload);
        }
      });
    } catch (error) {
      handleFirestoreError(error, profileOp, profilePath);
    }
  };

  const next = syncChain.then(run, run);
  syncChain = next.catch(() => {});
  return next;
}

export async function fetchLeaderboard(
  mode: 'solo' | 'daily' | 'survival' | 'trap',
  dailyKey?: string
): Promise<LeaderboardEntry[]> {
  const path = 'leaderboardEntries';
  try {
    const q =
      mode === 'daily' && dailyKey
        ? query(
            collection(db, path),
            where('mode', '==', 'daily'),
            where('dailyKey', '==', dailyKey),
            orderBy('score', 'desc'),
            limit(30)
          )
        : query(
            collection(db, path),
            where('mode', '==', mode),
            orderBy('score', 'desc'),
            limit(30)
          );

    const snap = await getDocs(q);
    return snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<LeaderboardEntry, 'id'>),
    }));
  } catch (error) {
    console.warn('Leaderboard fetch fallback:', error);
    return [];
  }
}

export async function submitLeaderboardEntry(params: {
  displayName: string;
  avatarId: string;
  mode: 'solo' | 'daily' | 'survival' | 'trap';
  score: number;
  correctCount: number;
  totalQuestions: number;
  maxCombo: number;
  durationSec: number;
  dailyKey?: string;
}): Promise<void> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) return;

  const safeTotal = Math.max(1, Math.min(50, Math.floor(params.totalQuestions)));
  const safeCorrect = Math.max(0, Math.min(safeTotal, Math.floor(params.correctCount)));
  const cap = maxTheoreticalScore(safeTotal, safeCorrect);
  const safeScore = Math.max(0, Math.min(cap, Math.floor(params.score)));
  const safeCombo = Math.max(0, Math.min(safeCorrect, Math.floor(params.maxCombo)));

  const path = 'leaderboardEntries';
  const payload: Record<string, unknown> = {
    uid: user.uid,
    displayName: sanitizeDisplayName(params.displayName || user.displayName || 'Pemain HAH'),
    avatarId: params.avatarId.slice(0, 24),
    mode: params.mode,
    score: safeScore,
    correctCount: safeCorrect,
    totalQuestions: safeTotal,
    maxCombo: safeCombo,
    durationSec: Math.max(1, Math.min(3600, Math.round(params.durationSec))),
    createdAt: serverTimestamp(),
  };

  if (params.mode === 'daily' && params.dailyKey) {
    payload.dailyKey = params.dailyKey.slice(0, 16);
  }

  try {
    await addDoc(collection(db, path), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function fetchRemoteActiveQuestions(): Promise<Question[]> {
  try {
    const q = query(
      collection(db, 'questions'),
      where('active', '==', true),
      limit(150)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<Question, 'id'>),
    }));
  } catch {
    return [];
  }
}

export async function fetchAllQuestionsAdmin(): Promise<Question[]> {
  const path = 'questions';
  try {
    const q = query(collection(db, path), limit(200));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<Question, 'id'>),
    }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function upsertQuestionAdmin(question: Question): Promise<void> {
  const user = auth.currentUser;
  if (!user) return;
  const safeId = isValidDocId(question.id) ? question.id : `custom-${Date.now()}`;
  const path = `questions/${safeId}`;
  try {
    const ref = doc(db, 'questions', safeId);
    const existing = await getDoc(ref);
    const baseData = {
      question: question.question.trim().slice(0, 320),
      options: question.options.map((o) => o.trim().slice(0, 140)) as [string, string, string, string],
      correctIndex: question.correctIndex,
      explanation: question.explanation.trim().slice(0, 360),
      category: question.category,
      difficulty: question.difficulty,
      timeLimit: Math.max(5, Math.min(30, Math.round(question.timeLimit))),
      isTrap: Boolean(question.isTrap),
      active: question.active !== false,
      updatedAt: serverTimestamp(),
    };
    if (!existing.exists()) {
      await setDoc(ref, {
        ...baseData,
        createdBy: user.uid,
        createdAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, baseData);
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteQuestionAdmin(id: string): Promise<void> {
  if (!isValidDocId(id)) return;
  const path = `questions/${id}`;
  try {
    await deleteDoc(doc(db, 'questions', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function fetchActiveAnnouncements(): Promise<AnnouncementItem[]> {
  try {
    const q = query(
      collection(db, 'announcements'),
      where('active', '==', true),
      limit(10)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<AnnouncementItem, 'id'>),
    }));
  } catch {
    return [];
  }
}

export async function fetchAllAnnouncementsAdmin(): Promise<AnnouncementItem[]> {
  const path = 'announcements';
  try {
    const snap = await getDocs(query(collection(db, path), limit(50)));
    return snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<AnnouncementItem, 'id'>),
    }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveAnnouncementAdmin(item: {
  id?: string;
  title: string;
  body: string;
  type: 'info' | 'event' | 'warning';
  active: boolean;
  mediaUrl?: string;
  mediaType?: '' | 'image' | 'video';
}): Promise<void> {
  const user = auth.currentUser;
  if (!user) return;
  const path = 'announcements';
  const cleanMediaUrl = (item.mediaUrl || '').trim();
  const cleanMediaType: '' | 'image' | 'video' =
    cleanMediaUrl && (item.mediaType === 'image' || item.mediaType === 'video')
      ? item.mediaType
      : '';
  try {
    if (item.id && isValidDocId(item.id)) {
      await updateDoc(doc(db, path, item.id), {
        title: item.title.trim().slice(0, 120),
        body: item.body.trim().slice(0, 400),
        type: item.type,
        active: item.active,
        mediaUrl: cleanMediaUrl,
        mediaType: cleanMediaType,
        updatedAt: serverTimestamp(),
      });
    } else {
      await addDoc(collection(db, path), {
        title: item.title.trim().slice(0, 120),
        body: item.body.trim().slice(0, 400),
        type: item.type,
        active: item.active,
        mediaUrl: cleanMediaUrl,
        mediaType: cleanMediaType,
        createdBy: user.uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteAnnouncementAdmin(id: string): Promise<void> {
  if (!isValidDocId(id)) return;
  try {
    await deleteDoc(doc(db, 'announcements', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `announcements/${id}`);
  }
}

export async function fetchDailyChallenge(dateKey: string): Promise<DailyChallengeConfig | null> {
  if (!isValidDocId(dateKey)) return null;
  try {
    const snap = await getDoc(doc(db, 'dailyChallenges', dateKey));
    if (!snap.exists()) return null;
    return snap.data() as DailyChallengeConfig;
  } catch {
    return null;
  }
}

export async function saveDailyChallengeAdmin(config: DailyChallengeConfig): Promise<void> {
  const user = auth.currentUser;
  if (!user || !isValidDocId(config.dateKey)) return;
  const path = `dailyChallenges/${config.dateKey}`;
  try {
    await setDoc(doc(db, 'dailyChallenges', config.dateKey), {
      dateKey: config.dateKey,
      title: config.title.trim().slice(0, 100),
      description: config.description.trim().slice(0, 240),
      questionIds: config.questionIds.slice(0, 12),
      bonusXp: Math.max(0, Math.min(500, Math.round(config.bonusXp))),
      updatedBy: user.uid,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function submitQuestionReport(params: {
  questionId: string;
  questionPreview: string;
  reason: 'jawaban_salah' | 'typo' | 'kurang_jelas' | 'lainnya';
  details: string;
}): Promise<void> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) {
    throw new Error('Silakan masuk dengan akun Google terlebih dahulu untuk mengirim laporan.');
  }
  const path = 'reports';
  try {
    await addDoc(collection(db, path), {
      questionId: params.questionId.slice(0, 64),
      questionPreview: params.questionPreview.slice(0, 180),
      reason: params.reason,
      details: params.details.trim().slice(0, 400),
      reporterUid: user.uid,
      status: 'open',
      moderatorNote: '',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function fetchReportsAdmin(): Promise<ReportItem[]> {
  const path = 'reports';
  try {
    const q = query(collection(db, path), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<ReportItem, 'id'>),
    }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function updateReportStatusAdmin(
  id: string,
  status: 'open' | 'resolved' | 'dismissed',
  moderatorNote: string
): Promise<void> {
  if (!isValidDocId(id)) return;
  const path = `reports/${id}`;
  try {
    await updateDoc(doc(db, 'reports', id), {
      status,
      moderatorNote: moderatorNote.trim().slice(0, 240),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function fetchFriendships(uid: string): Promise<FriendshipItem[]> {
  const path = 'friendships';
  try {
    const q = query(
      collection(db, path),
      where('participantUids', 'array-contains', uid),
      limit(50)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<FriendshipItem, 'id'>),
    }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export type SendFriendRequestResult =
  | 'sent'
  | 'already_friends'
  | 'already_sent'
  | 'incoming_exists'
  | 'self';

export function buildFriendshipDocId(uidA: string, uidB: string): string {
  const sorted = [uidA, uidB].sort();
  return `${sorted[0].slice(0, 24)}_${sorted[1].slice(0, 24)}`;
}

export async function findProfileByFriendCode(code: string): Promise<PublicProfile | null> {
  const normalized = code.trim().toUpperCase().slice(0, 6);
  if (!/^[A-Z0-9]{6}$/.test(normalized)) return null;

  // 1) Primary lookup in publicProfiles (fixed rules allow signed-in lookup cleanly)
  try {
    const q = query(
      collection(db, 'publicProfiles'),
      where('friendCode', '==', normalized),
      limit(1)
    );
    const snap = await getDocs(q);
    if (!snap.empty) {
      return snap.docs[0].data() as PublicProfile;
    }
  } catch {
    // Fall through to user_profiles fallback
  }

  // 2) Fallback lookup in user_profiles (if user hasn't synced publicProfiles yet)
  try {
    const q2 = query(
      collection(db, 'user_profiles'),
      where('friendCode', '==', normalized),
      limit(1)
    );
    const snap2 = await getDocs(q2);
    if (!snap2.empty) {
      const p = snap2.docs[0].data() as ExtendedUserProfile;
      if (p.profilePrivacy === 'private') return null;
      return {
        uid: p.uid,
        displayName: p.displayName || p.username || 'Pemain HAH',
        avatarId: p.avatarId || 'zap',
        friendCode: p.friendCode || normalized,
        level: p.level || 1,
        xp: p.xp || 0,
        bestScore: p.bestScore || 0,
        gamesPlayed: p.gamesPlayed || 0,
        totalCorrect: p.totalCorrect || 0,
        bestCombo: p.bestCombo || 0,
        dailyStreak: p.dailyStreak || 0,
        unlockedAchievements: p.unlockedAchievements || [],
      };
    }
  } catch {
    // Return null cleanly below
  }

  return null;
}

export async function sendFriendRequest(
  me: { uid: string; displayName: string; avatarId: string },
  target: PublicProfile
): Promise<SendFriendRequestResult> {
  if (!me.uid || !target.uid) {
    throw new Error('Data akun tidak valid.');
  }
  if (me.uid === target.uid) {
    return 'self';
  }
  if (!auth.currentUser || !auth.currentUser.emailVerified) {
    throw new Error('Email akun Google kamu belum terverifikasi.');
  }
  const path = 'friendships';
  const sorted = [me.uid, target.uid].sort();
  const docId = buildFriendshipDocId(me.uid, target.uid);
  const ref = doc(db, path, docId);

  try {
    const existingSnap = await getDoc(ref);
    if (existingSnap.exists()) {
      const data = existingSnap.data() as FriendshipItem;
      if (data.status === 'accepted') return 'already_friends';
      if (data.requesterUid === me.uid) return 'already_sent';
      return 'incoming_exists';
    }
  } catch {
    // Proceed to create if doc doesn't exist or read denied on missing doc
  }

  try {
    await setDoc(ref, {
      requesterUid: me.uid,
      recipientUid: target.uid,
      participantUids: sorted,
      requesterName: sanitizeDisplayName(me.displayName),
      recipientName: sanitizeDisplayName(target.displayName),
      requesterAvatar: (me.avatarId || 'zap').slice(0, 24),
      recipientAvatar: (target.avatarId || 'zap').slice(0, 24),
      status: 'pending',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return 'sent';
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `${path}/${docId}`);
  }
}

export async function acceptFriendRequest(id: string): Promise<void> {
  if (!isValidDocId(id)) return;
  if (!auth.currentUser || !auth.currentUser.emailVerified) {
    throw new Error('Email akun Google kamu belum terverifikasi.');
  }
  try {
    await updateDoc(doc(db, 'friendships', id), {
      status: 'accepted',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `friendships/${id}`);
  }
}

export async function removeFriendship(id: string): Promise<void> {
  if (!isValidDocId(id)) return;
  if (!auth.currentUser || !auth.currentUser.emailVerified) {
    throw new Error('Email akun Google kamu belum terverifikasi.');
  }
  try {
    await deleteDoc(doc(db, 'friendships', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `friendships/${id}`);
  }
}

async function safeCount(collectionName: string, ...constraints: Parameters<typeof query>[1][]): Promise<number> {
  try {
    const q = constraints.length > 0
      ? query(collection(db, collectionName), ...constraints)
      : collection(db, collectionName);
    const snap = await getCountFromServer(q);
    return snap.data().count;
  } catch {
    return 0;
  }
}

export async function fetchPlayerStatsAdmin(): Promise<{
  profilesCount: number;
  scoresCount: number;
  topPlayers: PublicProfile[];
}> {
  try {
    const [profilesCount, scoresCount, profilesSnap] = await Promise.all([
      safeCount('publicProfiles'),
      safeCount('leaderboardEntries'),
      getDocs(query(collection(db, 'publicProfiles'), orderBy('xp', 'desc'), limit(100))),
    ]);
    const topPlayers = profilesSnap.docs.map((d) => d.data() as PublicProfile);
    return {
      profilesCount: Math.max(profilesCount, profilesSnap.size),
      scoresCount,
      topPlayers,
    };
  } catch {
    return { profilesCount: 0, scoresCount: 0, topPlayers: [] };
  }
}

/**
 * Full website statistics for Admin Dashboard.
 * Privacy note: private_conversations (DMs) are NEVER read or counted here.
 */
export async function fetchFullWebsiteStatsAdmin(): Promise<FullWebsiteStats> {
  const [
    publicProfiles,
    socialProfiles,
    friendships,
    leaderboardEntries,
    remoteQuestions,
    remoteCountries,
    multiplayerRooms,
    globalMessages,
    tournaments,
    adminEvents,
    broadcastSessions,
    questionReports,
    socialReports,
    announcements,
    openQuestionReports,
    openSocialReports,
    activeAnnouncements,
    profilesSnap,
    socialSnap,
    scoresSnap,
  ] = await Promise.all([
    safeCount('publicProfiles'),
    safeCount('user_profiles'),
    safeCount('friendships'),
    safeCount('leaderboardEntries'),
    safeCount('questions'),
    safeCount('countries'),
    safeCount('rooms'),
    safeCount('global_messages'),
    safeCount('tournaments'),
    safeCount('admin_events'),
    safeCount('broadcast_sessions'),
    safeCount('reports'),
    safeCount('chat_reports'),
    safeCount('announcements'),
    safeCount('reports', where('status', '==', 'open')),
    safeCount('chat_reports', where('status', '==', 'open')),
    safeCount('announcements', where('active', '==', true)),
    getDocs(query(collection(db, 'publicProfiles'), orderBy('xp', 'desc'), limit(100))).catch(() => null),
    getDocs(query(collection(db, 'user_profiles'), limit(100))).catch(() => null),
    getDocs(query(collection(db, 'leaderboardEntries'), orderBy('score', 'desc'), limit(200))).catch(() => null),
  ]);

  const sampleProfiles = profilesSnap ? profilesSnap.docs.map((d) => d.data() as PublicProfile) : [];
  const sampleSocialProfiles = socialSnap
    ? socialSnap.docs.map((d) => d.data() as ExtendedUserProfile)
    : [];
  const sampleScores = scoresSnap
    ? scoresSnap.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<LeaderboardEntry, 'id'>),
      }))
    : [];

  const onlinePlayersCount = sampleSocialProfiles.filter((s) => s.isOnline === true).length;

  return {
    fetchedAtIso: new Date().toISOString(),
    counts: {
      publicProfiles: Math.max(publicProfiles, sampleProfiles.length),
      socialProfiles: Math.max(socialProfiles, sampleSocialProfiles.length),
      friendships,
      leaderboardEntries: Math.max(leaderboardEntries, sampleScores.length),
      remoteQuestions,
      remoteCountries,
      multiplayerRooms,
      globalMessages,
      tournaments,
      adminEvents,
      broadcastSessions,
      questionReports,
      socialReports,
      announcements,
    },
    sampleProfiles,
    sampleSocialProfiles,
    sampleScores,
    openQuestionReports,
    openSocialReports,
    activeAnnouncements,
    onlinePlayersCount,
  };
}

export async function fetchLeaderboardEntriesAdmin(): Promise<LeaderboardEntry[]> {
  try {
    const snap = await getDocs(
      query(collection(db, 'leaderboardEntries'), orderBy('score', 'desc'), limit(100))
    );
    return snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<LeaderboardEntry, 'id'>),
    }));
  } catch {
    return [];
  }
}

export async function deleteLeaderboardEntryAdmin(id: string): Promise<void> {
  if (!isValidDocId(id)) return;
  try {
    await deleteDoc(doc(db, 'leaderboardEntries', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `leaderboardEntries/${id}`);
  }
}

export async function fetchRemoteCountries(): Promise<WorldCountry[]> {
  try {
    const snap = await getDocs(query(collection(db, 'countries'), limit(250)));
    return snap.docs.map((d) => ({
      ...(d.data() as WorldCountry),
      iso: d.id.toLowerCase(),
    }));
  } catch {
    return [];
  }
}

export async function upsertCountryAdmin(country: WorldCountry): Promise<void> {
  const user = auth.currentUser;
  if (!user) return;
  const iso = country.iso.trim().toLowerCase();
  if (!/^[a-z]{2}$/.test(iso)) {
    throw new Error('Kode ISO negara harus 2 huruf (misal: id, jp, us).');
  }
  const path = `countries/${iso}`;
  try {
    await setDoc(doc(db, 'countries', iso), {
      iso,
      name: country.name.trim().slice(0, 80),
      nameEn: (country.nameEn || country.name).trim().slice(0, 80),
      capital: country.capital.trim().slice(0, 80),
      continent: country.continent,
      difficulty: country.difficulty,
      fact: (country.fact || '').trim().slice(0, 280),
      specialStatus: Boolean(country.specialStatus),
      active: country.active !== false,
      updatedBy: user.uid,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteCountryAdmin(iso: string): Promise<void> {
  const code = iso.trim().toLowerCase();
  if (!/^[a-z]{2}$/.test(code)) return;
  try {
    await deleteDoc(doc(db, 'countries', code));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `countries/${code}`);
  }
}

export const DEFAULT_REMOTE_APP_SETTINGS: RemoteAppSettings = {
  appName: 'HAH?!',
  tagline: 'THINK. GUESS. WHAT?!',
  maintenanceMode: false,
  bannerHeadline: 'Kuis receh, absurd, dan penuh plot twist.',
  bannerSubtitle: '',
  featuredMode: 'solo',
  defaultDailyCount: 7,
  survivalLives: 3,
  speedTimerSec: 8,
};

export async function fetchAppSettings(): Promise<RemoteAppSettings | null> {
  try {
    const snap = await getDoc(doc(db, 'appSettings', 'main'));
    if (!snap.exists()) return null;
    return {
      ...DEFAULT_REMOTE_APP_SETTINGS,
      ...(snap.data() as Partial<RemoteAppSettings>),
    };
  } catch {
    return null;
  }
}

export async function saveAppSettingsAdmin(settings: RemoteAppSettings): Promise<void> {
  const user = auth.currentUser;
  if (!user) return;
  const path = 'appSettings/main';
  try {
    await setDoc(doc(db, 'appSettings', 'main'), {
      appName: (settings.appName || 'HAH?!').trim().slice(0, 40),
      tagline: (settings.tagline || 'THINK. GUESS. WHAT?!').trim().slice(0, 80),
      maintenanceMode: Boolean(settings.maintenanceMode),
      bannerHeadline: (settings.bannerHeadline || '').trim().slice(0, 120),
      bannerSubtitle: (settings.bannerSubtitle || '').trim().slice(0, 240),
      featuredMode: settings.featuredMode || 'solo',
      defaultDailyCount: Math.max(5, Math.min(30, Math.round(settings.defaultDailyCount || 7))),
      survivalLives: Math.max(1, Math.min(5, Math.round(settings.survivalLives || 3))),
      speedTimerSec: Math.max(5, Math.min(15, Math.round(settings.speedTimerSec || 8))),
      updatedBy: user.uid,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function appendAdminLog(action: string, target: string): Promise<void> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) return;
  try {
    await addDoc(collection(db, 'adminLogs'), {
      adminEmail: (user.email || 'admin').slice(0, 120),
      action: action.trim().slice(0, 120),
      target: target.trim().slice(0, 160),
      timestampIso: new Date().toISOString(),
      createdAt: serverTimestamp(),
    });
  } catch {
    // Non-blocking audit log write
  }
}

export async function fetchAdminLogs(): Promise<AdminLogEntry[]> {
  try {
    const snap = await getDocs(
      query(collection(db, 'adminLogs'), orderBy('createdAt', 'desc'), limit(80))
    );
    return snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<AdminLogEntry, 'id'>),
    }));
  } catch {
    return [];
  }
}

