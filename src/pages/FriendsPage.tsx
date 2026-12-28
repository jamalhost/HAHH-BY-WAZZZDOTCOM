import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { User as FirebaseUser } from 'firebase/auth';
import {
  Check,
  Copy,
  Gamepad2,
  Link2,
  Loader2,
  LogIn,
  MessageSquare,
  Phone,
  RefreshCw,
  Search,
  Trash2,
  UserCheck,
  UserPlus,
  Users,
  WifiOff,
  X,
} from 'lucide-react';
import { FriendshipItem, PlayerProgress, PublicProfile } from '../types';
import { ExtendedUserProfile } from '../types/social';
import {
  acceptFriendRequest,
  fetchFriendships,
  findProfileByFriendCode,
  removeFriendship,
  sendFriendRequest,
  syncUserAccountDocs,
} from '../lib/firestoreService';
import { searchProfiles } from '../lib/socialService';
import { InviteFriendModal, type InvitableFriend } from '../components/InviteFriendModal';
import type { InvitePresetId } from '../game/inviteHelper';
import { usePlayerAvatars } from '../hooks/usePlayerAvatars';
import {
  FramedAvatar,
  getPlayerProfileThemeClass,
  isDarkPlayerProfileTheme,
  PlayerChatBadge,
  PlayerCustomTitleBadge,
  PlayerStyledName,
  resolvePlayerAppearance,
  usePublicAppearances,
} from '../components/PlayerCosmeticUI';

interface FriendsPageProps {
  user: FirebaseUser | null;
  progress: PlayerProgress;
  isOnline: boolean;
  onSignIn: () => void;
  onViewProfile?: (uid: string) => void;
  onOpenMessage?: (target: ExtendedUserProfile) => void;
  onStartVoiceCall?: (target: { uid: string; displayName: string; avatarId: string }) => void;
  onOpenInviteDestination?: (preset: InvitePresetId, roomCode: string) => void;
  onFriendshipsChanged?: (acceptedUids: string[]) => void;
  onShowToast?: (msg: string) => void;
}

function toExtendedFallback(
  uid: string,
  displayName: string,
  avatarId: string,
  friendCode = '000000'
): ExtendedUserProfile {
  return {
    uid,
    username: displayName.toLowerCase().replace(/[^a-z0-9_]/g, '').slice(0, 16) || 'pemain',
    displayName,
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
    favoriteCategory: 'umum',
    isOnline: false,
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

function extendedToPublic(p: ExtendedUserProfile): PublicProfile {
  return {
    uid: p.uid,
    displayName: p.displayName || p.username || 'Pemain HAH',
    avatarId: p.avatarId || 'zap',
    friendCode: p.friendCode || '000000',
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

export const FriendsPage: React.FC<FriendsPageProps> = ({
  user,
  progress,
  isOnline,
  onSignIn,
  onViewProfile,
  onOpenMessage,
  onStartVoiceCall,
  onOpenInviteDestination,
  onFriendshipsChanged,
  onShowToast,
}) => {
  const [friendships, setFriendships] = useState<FriendshipItem[]>([]);
  const [profilesByUid, setProfilesByUid] = useState<Record<string, ExtendedUserProfile>>({});
  const [initialLoading, setInitialLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [actionNotice, setActionNotice] = useState<{ text: string; tone: 'ok' | 'err' } | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [confirmRemoveId, setConfirmRemoveId] = useState<string | null>(null);

  const [searchTerm, setSearchTerm] = useState('');
  const [searchResults, setSearchResults] = useState<PublicProfile[]>([]);
  const [searchMsg, setSearchMsg] = useState('');
  const [searching, setSearching] = useState(false);
  const [copiedChallenge, setCopiedChallenge] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);

  const [inviteOpen, setInviteOpen] = useState(false);
  const [inviteTarget, setInviteTarget] = useState<InvitableFriend | null>(null);

  // Refs prevent unstable parent callback props from causing infinite reload/flicker loops.
  const onFriendshipsChangedRef = useRef(onFriendshipsChanged);
  const onShowToastRef = useRef(onShowToast);
  const hasLoadedRef = useRef(false);
  const lastLoadedUidRef = useRef<string | null>(null);
  const lastNotifiedKeyRef = useRef<string>('');
  const lastSyncedKeyRef = useRef<string>('');
  const reqSeqRef = useRef(0);

  onFriendshipsChangedRef.current = onFriendshipsChanged;
  onShowToastRef.current = onShowToast;

  const userUid = user?.uid || '';
  const userEmailVerified = Boolean(user?.emailVerified);

  const notify = useCallback((text: string, tone: 'ok' | 'err' = 'ok') => {
    setActionNotice({ text, tone });
    onShowToastRef.current?.(text);
  }, []);

  const loadList = useCallback(
    async (opts?: { silent?: boolean }) => {
      if (!userUid || !isOnline) return;
      if (!userEmailVerified) {
        setLoadError('Email akun Google kamu belum terverifikasi. Verifikasi dulu untuk mengelola teman.');
        setFriendships([]);
        setInitialLoading(false);
        setRefreshing(false);
        return;
      }

      const seq = ++reqSeqRef.current;
      const isFirstLoad = !hasLoadedRef.current || lastLoadedUidRef.current !== userUid;

      if (isFirstLoad && !opts?.silent) {
        setInitialLoading(true);
      } else {
        setRefreshing(true);
      }
      setLoadError('');

      try {
        const [list, extList] = await Promise.all([
          fetchFriendships(userUid),
          searchProfiles('', 80).catch(() => [] as ExtendedUserProfile[]),
        ]);
        if (seq !== reqSeqRef.current) return;

        hasLoadedRef.current = true;
        lastLoadedUidRef.current = userUid;
        setFriendships(list);

        if (extList.length > 0) {
          setProfilesByUid((prev) => {
            const next = { ...prev };
            for (const p of extList) {
              next[p.uid] = p;
            }
            return next;
          });
        }

        const acceptedUids = list
          .filter((f) => f.status === 'accepted')
          .map((f) => (f.requesterUid === userUid ? f.recipientUid : f.requesterUid));
        const key = [...acceptedUids].sort().join('|');
        if (key !== lastNotifiedKeyRef.current) {
          lastNotifiedKeyRef.current = key;
          onFriendshipsChangedRef.current?.(acceptedUids);
        }
      } catch {
        if (seq !== reqSeqRef.current) return;
        setLoadError('Gagal memuat daftar teman. Coba tekan segarkan beberapa saat lagi.');
      } finally {
        if (seq === reqSeqRef.current) {
          setInitialLoading(false);
          setRefreshing(false);
        }
      }
    },
    [userUid, userEmailVerified, isOnline]
  );

  // Sync current user's public profile once per meaningful change so friends can always find their code
  useEffect(() => {
    if (!userUid || !userEmailVerified || !isOnline) return;
    const syncKey = `${userUid}|${progress.displayName}|${progress.avatarId}|${progress.friendCode}`;
    if (lastSyncedKeyRef.current === syncKey) return;
    lastSyncedKeyRef.current = syncKey;
    syncUserAccountDocs(progress).catch(() => {});
  }, [userUid, userEmailVerified, isOnline, progress]);

  // Reset cached state when signed-out or switching accounts
  useEffect(() => {
    if (!userUid) {
      hasLoadedRef.current = false;
      lastLoadedUidRef.current = null;
      lastNotifiedKeyRef.current = '';
      setFriendships([]);
      setLoadError('');
      setInitialLoading(false);
      setRefreshing(false);
      return;
    }
    loadList();
  }, [userUid, loadList]);

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    setSearchMsg('');
    setSearchResults([]);
    setActionNotice(null);

    if (!user) return;
    if (!isOnline) {
      setSearchMsg('Kamu sedang offline. Hubungkan internet untuk mencari teman.');
      return;
    }
    const raw = searchTerm.trim();
    if (raw.length < 2) {
      setSearchMsg('Masukkan minimal 2 karakter nama, @username, atau kode 6 karakter.');
      return;
    }
    const upper = raw.toUpperCase();
    if (upper === progress.friendCode) {
      setSearchMsg('Itu kode teman milikmu sendiri!');
      return;
    }

    setSearching(true);
    try {
      const resultsMap = new Map<string, PublicProfile>();
      if (/^[A-Z0-9]{6}$/.test(upper)) {
        const byCode = await findProfileByFriendCode(upper);
        if (byCode && byCode.uid !== user.uid) {
          resultsMap.set(byCode.uid, byCode);
        }
      }
      const byName = await searchProfiles(raw, 12);
      if (byName.length > 0) {
        setProfilesByUid((prev) => {
          const next = { ...prev };
          for (const ext of byName) {
            if (ext.uid !== user.uid) next[ext.uid] = ext;
          }
          return next;
        });
      }
      for (const ext of byName) {
        if (ext.uid !== user.uid && !resultsMap.has(ext.uid)) {
          resultsMap.set(ext.uid, extendedToPublic(ext));
        }
      }

      const found = Array.from(resultsMap.values());
      if (found.length === 0) {
        setSearchMsg(
          'Pemain tidak ditemukan. Pastikan kode 6 karakter benar atau temanmu sudah pernah login online.'
        );
      } else {
        setSearchResults(found);
      }
    } catch {
      setSearchMsg('Gagal mencari teman saat ini. Pastikan koneksi stabil lalu coba lagi.');
    } finally {
      setSearching(false);
    }
  };

  const handleAdd = async (target: PublicProfile) => {
    if (!user) return;
    if (!user.emailVerified) {
      notify('Email akun Google kamu belum terverifikasi.', 'err');
      return;
    }
    setBusyId(`add:${target.uid}`);
    setSearchMsg('');
    try {
      const status = await sendFriendRequest(
        {
          uid: user.uid,
          displayName: progress.displayName,
          avatarId: progress.avatarId,
        },
        target
      );
      if (status === 'sent') {
        notify(`Permintaan pertemanan terkirim ke ${target.displayName}!`, 'ok');
        setSearchResults((prev) => prev.filter((p) => p.uid !== target.uid));
        setSearchTerm('');
        await loadList({ silent: true });
      } else if (status === 'already_friends') {
        notify(`Kamu sudah berteman dengan ${target.displayName}.`, 'ok');
      } else if (status === 'already_sent') {
        notify(`Permintaan ke ${target.displayName} sudah terkirim sebelumnya.`, 'ok');
      } else if (status === 'incoming_exists') {
        notify(
          `${target.displayName} sudah mengirim permintaan ke kamu. Cek bagian Permintaan Masuk di bawah!`,
          'ok'
        );
        await loadList({ silent: true });
      } else if (status === 'self') {
        notify('Tidak bisa menambahkan akunmu sendiri.', 'err');
      }
    } catch (err) {
      notify(
        err instanceof Error ? err.message : 'Gagal mengirim permintaan teman. Coba lagi nanti.',
        'err'
      );
    } finally {
      setBusyId(null);
    }
  };

  const handleAccept = async (item: FriendshipItem) => {
    setBusyId(`accept:${item.id}`);
    try {
      await acceptFriendRequest(item.id);
      notify(`Sekarang kamu berteman dengan ${item.requesterName}!`, 'ok');
      await loadList({ silent: true });
    } catch (err) {
      notify(
        err instanceof Error ? err.message : 'Gagal menerima permintaan pertemanan.',
        'err'
      );
    } finally {
      setBusyId(null);
    }
  };

  const handleRemove = async (item: FriendshipItem, label: string) => {
    setBusyId(`remove:${item.id}`);
    setConfirmRemoveId(null);
    try {
      await removeFriendship(item.id);
      notify(label, 'ok');
      await loadList({ silent: true });
    } catch (err) {
      notify(
        err instanceof Error ? err.message : 'Gagal memperbarui daftar teman.',
        'err'
      );
    } finally {
      setBusyId(null);
    }
  };

  const copyTextSafe = async (text: string): Promise<boolean> => {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      try {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        const ok = document.execCommand('copy');
        ta.remove();
        return ok;
      } catch {
        return false;
      }
    }
  };

  const handleCopyChallenge = async () => {
    const score = progress.bestScore || 500;
    const url = `${window.location.origin}/?challenge=${score}`;
    const text = `Aku tantang kamu ngalahin skor ${score.toLocaleString('id-ID')} di HAH?! Main di sini: ${url}`;
    if (await copyTextSafe(text)) {
      setCopiedChallenge(true);
      window.setTimeout(() => setCopiedChallenge(false), 2000);
      notify('Link tantangan berhasil disalin!', 'ok');
    } else {
      notify('Gagal menyalin otomatis. Salin alamat halaman secara manual ya.', 'err');
    }
  };

  const handleCopyCode = async () => {
    if (await copyTextSafe(progress.friendCode)) {
      setCopiedCode(true);
      window.setTimeout(() => setCopiedCode(false), 2000);
      notify('Kode teman berhasil disalin!', 'ok');
    } else {
      notify('Gagal menyalin kode teman.', 'err');
    }
  };

  const incoming = useMemo(
    () => friendships.filter((f) => f.status === 'pending' && f.recipientUid === userUid),
    [friendships, userUid]
  );
  const accepted = useMemo(
    () => friendships.filter((f) => f.status === 'accepted'),
    [friendships]
  );
  const outgoing = useMemo(
    () => friendships.filter((f) => f.status === 'pending' && f.requesterUid === userUid),
    [friendships, userUid]
  );

  const visibleFriendUids = useMemo(() => {
    const out: string[] = [];
    if (userUid) out.push(userUid);
    for (const r of searchResults) if (r.uid) out.push(r.uid);
    for (const f of incoming) if (f.requesterUid) out.push(f.requesterUid);
    for (const f of outgoing) if (f.recipientUid) out.push(f.recipientUid);
    for (const f of accepted) {
      out.push(f.requesterUid === userUid ? f.recipientUid : f.requesterUid);
    }
    return out;
  }, [userUid, searchResults, incoming, outgoing, accepted]);
  const { appearanceMap, adminCosmetics } = usePublicAppearances(visibleFriendUids);
  const avatarMap = usePlayerAvatars(visibleFriendUids);

  const invitableFriends = useMemo<InvitableFriend[]>(() => {
    return accepted.map((f) => {
      const isReq = f.requesterUid === userUid;
      const friendUid = isReq ? f.recipientUid : f.requesterUid;
      const friendName = isReq ? f.recipientName : f.requesterName;
      const friendAvatar = isReq ? f.recipientAvatar : f.requesterAvatar;
      const ext = profilesByUid[friendUid];
      return {
        uid: friendUid,
        displayName: ext?.displayName || friendName,
        avatarId: ext?.avatarId || friendAvatar,
        username: ext?.username,
        isOnline: ext?.isOnline === true,
      };
    });
  }, [accepted, userUid, profilesByUid]);

  const getRelationshipWith = (targetUid: string): 'friend' | 'outgoing' | 'incoming' | null => {
    const found = friendships.find((f) => f.participantUids.includes(targetUid));
    if (!found) return null;
    if (found.status === 'accepted') return 'friend';
    if (found.requesterUid === userUid) return 'outgoing';
    return 'incoming';
  };

  const openInviteFor = (friend: InvitableFriend | null) => {
    setInviteTarget(friend);
    setInviteOpen(true);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="font-display font-extrabold text-2xl md:text-3xl text-slate-900 dark:text-white">
            Teman & Tantangan
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
            Undang teman main Duel, Party, Mode Keluarga TV, Arcade, atau cari teman pakai kode 6 karakter.
          </p>
        </div>
        {user && (
          <div className="flex items-center gap-2">
            {accepted.length > 0 && (
              <button
                type="button"
                onClick={() => openInviteFor(null)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#A855F7] hover:bg-purple-700 text-white border-2 border-slate-900 dark:border-slate-700 px-3.5 py-2 text-xs font-extrabold cursor-pointer"
              >
                <Gamepad2 className="w-3.5 h-3.5" />
                Undang Main
              </button>
            )}
            <button
              type="button"
              onClick={() => loadList({ silent: true })}
              disabled={refreshing || initialLoading || !isOnline}
              className="inline-flex items-center gap-1.5 rounded-xl bg-white dark:bg-slate-900 border-2 border-slate-900 dark:border-slate-700 px-3.5 py-2 text-xs font-bold text-slate-900 dark:text-white cursor-pointer disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${refreshing || initialLoading ? 'animate-spin' : ''}`} />
              Segarkan
            </button>
          </div>
        )}
      </div>

      {/* Offline Banner */}
      {!isOnline && (
        <div className="rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-800 px-4 py-3 text-xs font-semibold text-amber-900 dark:text-amber-200 flex items-center gap-2">
          <WifiOff className="w-4 h-4 shrink-0" />
          Kamu sedang offline. Fitur pencarian dan daftar teman memerlukan koneksi internet.
        </div>
      )}

      {/* Action feedback notice */}
      {actionNotice && (
        <div
          role="status"
          className={`rounded-2xl px-4 py-3 text-sm font-medium border flex items-center justify-between gap-3 ${
            actionNotice.tone === 'ok'
              ? 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-300 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200'
              : 'bg-rose-50 dark:bg-rose-950/50 border-rose-300 dark:border-rose-800 text-rose-900 dark:text-rose-200'
          }`}
        >
          <span>{actionNotice.text}</span>
          <button
            type="button"
            onClick={() => setActionNotice(null)}
            aria-label="Tutup pesan"
            className="p-1 rounded-lg hover:bg-black/5 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Challenge Link Card (Works even in guest mode!) */}
      <section className="rounded-3xl bg-[#2563EB] text-white border-2 border-slate-900 p-6 hah-card-shadow-dark flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display font-extrabold text-lg">Tantang Teman Lewat Link</h2>
          <p className="mt-1 text-sm text-blue-100">
            Bagikan tautan tantangan dengan rekor terbaikmu ({progress.bestScore.toLocaleString('id-ID')} poin).
          </p>
        </div>
        <div className="flex flex-wrap gap-2 shrink-0">
          {user && (
            <button
              type="button"
              onClick={() => openInviteFor(null)}
              className="inline-flex items-center justify-center gap-2 rounded-2xl bg-white text-[#111827] font-display font-extrabold text-sm px-4 py-3 border-2 border-slate-900 cursor-pointer hover:bg-blue-50 whitespace-nowrap"
            >
              <Gamepad2 className="w-4 h-4" />
              Undang Room
            </button>
          )}
          <button
            type="button"
            onClick={handleCopyChallenge}
            className="inline-flex items-center justify-center gap-2 rounded-2xl bg-[#FACC15] text-[#111827] font-display font-extrabold text-sm px-5 py-3 border-2 border-slate-900 hah-card-shadow-yellow hah-btn-press whitespace-nowrap cursor-pointer"
          >
            {copiedChallenge ? <Check className="w-4 h-4" /> : <Link2 className="w-4 h-4" />}
            {copiedChallenge ? 'Link Disalin!' : 'Salin Link Tantangan'}
          </button>
        </div>
      </section>

      {!user ? (
        <section className="rounded-3xl bg-white dark:bg-slate-900 border-2 border-slate-900 dark:border-slate-700 p-8 text-center hah-card-shadow-soft">
          <Users className="w-10 h-10 text-slate-400 mx-auto" />
          <h2 className="mt-3 font-display font-extrabold text-xl text-slate-900 dark:text-white">
            Masuk untuk Kelola Daftar Teman
          </h2>
          <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-300 max-w-md mx-auto">
            Daftar teman membutuhkan akun Google agar kode teman, permintaan pertemanan, undangan game, chat, dan panggilan suara tersimpan aman.
          </p>
          <button
            type="button"
            onClick={onSignIn}
            className="mt-5 inline-flex items-center gap-2 rounded-2xl bg-[#111827] dark:bg-[#FACC15] text-white dark:text-[#111827] font-bold text-sm px-6 py-3 cursor-pointer"
          >
            <LogIn className="w-4 h-4" />
            Masuk dengan Google
          </button>
        </section>
      ) : (
        <>
          {loadError && (
            <div className="rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-300 dark:border-rose-800 px-4 py-3 text-xs font-semibold text-rose-900 dark:text-rose-200">
              {loadError}
            </div>
          )}

          {/* Your Friend Code & Search */}
          <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="rounded-3xl bg-white dark:bg-slate-900 border-2 border-slate-900 dark:border-slate-700 p-6 hah-card-shadow-soft">
              <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                Kode Teman Kamu
              </p>
              <div className="mt-2 flex items-center justify-between gap-3">
                <span className="font-mono font-extrabold text-3xl tracking-widest text-slate-900 dark:text-[#FACC15]">
                  {progress.friendCode}
                </span>
                <button
                  type="button"
                  onClick={handleCopyCode}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 px-3.5 py-2 text-xs font-bold text-slate-900 dark:text-white cursor-pointer hover:bg-slate-200 dark:hover:bg-slate-700"
                >
                  {copiedCode ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
                  {copiedCode ? 'Disalin' : 'Salin'}
                </button>
              </div>
              <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                Berikan kode ini atau namamu ke teman supaya mereka bisa menambahkanmu.
              </p>
            </div>

            <div className="rounded-3xl bg-white dark:bg-slate-900 border-2 border-slate-900 dark:border-slate-700 p-6 hah-card-shadow-soft">
              <label htmlFor="friend-code-search" className="block text-xs font-semibold text-slate-500 dark:text-slate-400">
                Cari Kode, Nama, atau @Username
              </label>
              <form onSubmit={handleSearch} className="mt-2 flex gap-2">
                <input
                  id="friend-code-search"
                  type="text"
                  maxLength={32}
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Contoh: AB12CD atau @budi"
                  className="flex-1 min-w-0 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white"
                />
                <button
                  type="submit"
                  disabled={searching || !isOnline}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#2563EB] text-white text-xs font-bold px-4 py-2.5 cursor-pointer disabled:opacity-50 shrink-0"
                >
                  {searching ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
                  Cari
                </button>
              </form>
              {searchMsg && (
                <p className="mt-2 text-xs font-medium text-slate-600 dark:text-slate-300">
                  {searchMsg}
                </p>
              )}
              {searchResults.length > 0 && (
                <div className="mt-3 space-y-2 max-h-64 overflow-y-auto pr-1">
                  {searchResults.map((result) => {
                    const rel = getRelationshipWith(result.uid);
                    const ext = profilesByUid[result.uid];
                    const app = resolvePlayerAppearance({
                      uid: result.uid,
                      isMe: result.uid === userUid,
                      appearanceMap,
                      localUserUid: userUid,
                    });
                    const profCls = getPlayerProfileThemeClass(app, adminCosmetics);
                    const darkProf = isDarkPlayerProfileTheme(app, adminCosmetics);
                    return (
                      <div
                        key={result.uid}
                        className={`rounded-2xl p-3 flex items-center justify-between gap-3 ${
                          profCls || 'bg-slate-50 dark:bg-slate-800'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => onViewProfile?.(result.uid)}
                          className="flex items-center gap-3 min-w-0 text-left cursor-pointer"
                        >
                          <FramedAvatar
                            avatarId={result.avatarId}
                            photoUrl={avatarMap[result.uid]}
                            size="sm"
                            appearance={app}
                            adminCosmetics={adminCosmetics}
                          />
                          <div className="min-w-0">
                            <p
                              className={`font-bold text-sm flex flex-wrap items-center gap-1 ${
                                darkProf ? 'text-white' : 'text-slate-900 dark:text-white'
                              }`}
                            >
                              <PlayerStyledName name={result.displayName} appearance={app} className="truncate" />
                              <PlayerCustomTitleBadge appearance={app} />
                              <PlayerChatBadge appearance={app} adminCosmetics={adminCosmetics} />
                            </p>
                            <p className={`text-xs truncate ${darkProf ? 'text-slate-200' : 'text-slate-500 dark:text-slate-400'}`}>
                              Level {result.level}
                              {ext?.username ? ` · @${ext.username}` : ''}
                              {result.friendCode ? ` · ${result.friendCode}` : ''}
                            </p>
                          </div>
                        </button>
                        {rel === 'friend' ? (
                          <span className="inline-flex items-center gap-1 rounded-xl bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 text-xs font-bold px-3 py-2 shrink-0">
                            <UserCheck className="w-3.5 h-3.5" />
                            Teman
                          </span>
                        ) : rel === 'outgoing' ? (
                          <span className="text-xs font-semibold text-slate-500 shrink-0 px-2">
                            Menunggu
                          </span>
                        ) : rel === 'incoming' ? (
                          <button
                            type="button"
                            onClick={() => {
                              const reqItem = incoming.find((f) => f.requesterUid === result.uid);
                              if (reqItem) handleAccept(reqItem);
                            }}
                            className="inline-flex items-center gap-1 rounded-xl bg-emerald-600 text-white text-xs font-bold px-3 py-2 cursor-pointer shrink-0"
                          >
                            Terima
                          </button>
                        ) : (
                          <button
                            type="button"
                            disabled={busyId === `add:${result.uid}`}
                            onClick={() => handleAdd(result)}
                            className="inline-flex items-center gap-1 rounded-xl bg-[#FACC15] text-[#111827] text-xs font-bold px-3 py-2 cursor-pointer shrink-0 disabled:opacity-50"
                          >
                            {busyId === `add:${result.uid}` ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            ) : (
                              <UserPlus className="w-3.5 h-3.5" />
                            )}
                            Tambah
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </section>

          {/* Incoming Requests */}
          {incoming.length > 0 && (
            <section className="rounded-3xl bg-white dark:bg-slate-900 border-2 border-slate-900 dark:border-slate-700 p-6">
              <h2 className="font-display font-extrabold text-base text-slate-900 dark:text-white mb-3">
                Permintaan Masuk ({incoming.length})
              </h2>
              <div className="space-y-3">
                {incoming.map((f) => {
                  const app = resolvePlayerAppearance({
                    uid: f.requesterUid,
                    appearanceMap,
                    localUserUid: userUid,
                  });
                  const profCls = getPlayerProfileThemeClass(app, adminCosmetics);
                  const darkProf = isDarkPlayerProfileTheme(app, adminCosmetics);
                  return (
                  <div
                    key={f.id}
                    className={`flex flex-wrap items-center justify-between gap-3 rounded-2xl p-3 ${
                      profCls || 'bg-slate-50 dark:bg-slate-800'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => onViewProfile?.(f.requesterUid)}
                      className="flex items-center gap-3 min-w-0 text-left cursor-pointer"
                    >
                      <FramedAvatar
                        avatarId={f.requesterAvatar}
                        photoUrl={avatarMap[f.requesterUid]}
                        size="sm"
                        appearance={app}
                        adminCosmetics={adminCosmetics}
                      />
                      <div className="min-w-0">
                        <p
                          className={`font-bold text-sm flex flex-wrap items-center gap-1 ${
                            darkProf ? 'text-white' : 'text-slate-900 dark:text-white'
                          }`}
                        >
                          <span className="truncate">{f.requesterName}</span>
                          <PlayerChatBadge appearance={app} adminCosmetics={adminCosmetics} />
                        </p>
                        <p className={`text-xs ${darkProf ? 'text-slate-200' : 'text-slate-500 dark:text-slate-400'}`}>
                          Ingin berteman denganmu
                        </p>
                      </div>
                    </button>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={busyId === `accept:${f.id}`}
                        onClick={() => handleAccept(f)}
                        className="inline-flex items-center gap-1 rounded-xl bg-emerald-600 text-white text-xs font-bold px-3.5 py-2 cursor-pointer disabled:opacity-50"
                      >
                        {busyId === `accept:${f.id}` && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                        Terima
                      </button>
                      <button
                        type="button"
                        disabled={busyId === `remove:${f.id}`}
                        onClick={() => handleRemove(f, `Permintaan dari ${f.requesterName} ditolak.`)}
                        aria-label="Tolak permintaan"
                        className="p-2 rounded-xl text-slate-500 hover:bg-slate-200 dark:hover:bg-slate-700 cursor-pointer disabled:opacity-50"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                  );
                })}
              </div>
            </section>
          )}

          {/* Accepted Friends */}
          <section className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6">
            <h2 className="font-display font-extrabold text-base text-slate-900 dark:text-white mb-3">
              Daftar Teman ({accepted.length})
            </h2>
            {initialLoading && accepted.length === 0 ? (
              <div className="py-8 flex justify-center">
                <Loader2 className="w-5 h-5 animate-spin text-[#2563EB]" />
              </div>
            ) : accepted.length === 0 ? (
              <p className="text-sm text-slate-500 dark:text-slate-400">
                Belum ada teman terhubung. Cari pakai kode teman 6 karakter, nama, atau @username di atas!
              </p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {accepted.map((f) => {
                  const isReq = f.requesterUid === userUid;
                  const friendUid = isReq ? f.recipientUid : f.requesterUid;
                  const friendName = isReq ? f.recipientName : f.requesterName;
                  const friendAvatar = isReq ? f.recipientAvatar : f.requesterAvatar;
                  const ext = profilesByUid[friendUid];
                  const isFriendOnline = ext?.isOnline === true;
                  const confirming = confirmRemoveId === f.id;
                  const app = resolvePlayerAppearance({
                    uid: friendUid,
                    appearanceMap,
                    localUserUid: userUid,
                  });
                  const profCls = getPlayerProfileThemeClass(app, adminCosmetics);
                  const darkProf = isDarkPlayerProfileTheme(app, adminCosmetics);

                  return (
                    <div
                      key={f.id}
                      className={`rounded-2xl p-3.5 flex flex-col gap-3 ${
                        profCls || 'bg-slate-50 dark:bg-slate-800'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-3">
                        <button
                          type="button"
                          onClick={() => onViewProfile?.(friendUid)}
                          className="flex items-center gap-3 min-w-0 text-left cursor-pointer"
                        >
                          <div className="relative shrink-0">
                            <FramedAvatar
                              avatarId={friendAvatar}
                              photoUrl={avatarMap[friendUid]}
                              size="sm"
                              appearance={app}
                              adminCosmetics={adminCosmetics}
                            />
                            <span
                              title={isFriendOnline ? 'Online' : 'Offline'}
                              className={`absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full border-2 border-slate-50 dark:border-slate-800 z-20 ${
                                isFriendOnline ? 'bg-emerald-500' : 'bg-slate-400'
                              }`}
                            />
                          </div>
                          <div className="min-w-0">
                            <p
                              className={`font-bold text-sm flex flex-wrap items-center gap-1 ${
                                darkProf ? 'text-white' : 'text-slate-900 dark:text-white'
                              }`}
                            >
                              <PlayerStyledName name={friendName} appearance={app} className="truncate" />
                              <PlayerCustomTitleBadge appearance={app} />
                              <PlayerChatBadge appearance={app} adminCosmetics={adminCosmetics} />
                            </p>
                            <p className={`text-xs truncate ${darkProf ? 'text-slate-200' : 'text-slate-500 dark:text-slate-400'}`}>
                              {isFriendOnline ? 'Online' : 'Offline'}
                              {ext ? ` · Level ${ext.level}` : ''}
                              {ext?.username ? ` · @${ext.username}` : ''}
                            </p>
                            {app?.activityStatus && (
                              <p className={`text-[11px] font-bold truncate ${darkProf ? 'text-amber-300' : 'text-indigo-600 dark:text-indigo-300'}`}>
                                {app.activityStatus}
                              </p>
                            )}
                          </div>
                        </button>
                      </div>

                      {confirming ? (
                        <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-200 dark:border-slate-700">
                          <span className="text-xs font-semibold text-rose-600 dark:text-rose-400">
                            Hapus {friendName}?
                          </span>
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => setConfirmRemoveId(null)}
                              className="rounded-lg bg-slate-200 dark:bg-slate-700 text-xs font-bold px-2.5 py-1.5 cursor-pointer"
                            >
                              Batal
                            </button>
                            <button
                              type="button"
                              disabled={busyId === `remove:${f.id}`}
                              onClick={() => handleRemove(f, `${friendName} dihapus dari daftar teman.`)}
                              className="rounded-lg bg-rose-600 text-white text-xs font-bold px-2.5 py-1.5 cursor-pointer disabled:opacity-50"
                            >
                              Ya, Hapus
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-slate-200 dark:border-slate-700">
                          <button
                            type="button"
                            onClick={() =>
                              openInviteFor({
                                uid: friendUid,
                                displayName: ext?.displayName || friendName,
                                avatarId: ext?.avatarId || friendAvatar,
                                username: ext?.username,
                                isOnline: isFriendOnline,
                              })
                            }
                            className="flex-1 inline-flex items-center justify-center gap-1 rounded-xl bg-[#A855F7] hover:bg-purple-700 text-white text-xs font-bold py-1.5 px-2.5 cursor-pointer whitespace-nowrap"
                          >
                            <Gamepad2 className="w-3.5 h-3.5" />
                            Undang
                          </button>
                          {onOpenMessage && (
                            <button
                              type="button"
                              onClick={() =>
                                onOpenMessage(ext || toExtendedFallback(friendUid, friendName, friendAvatar))
                              }
                              className="flex-1 inline-flex items-center justify-center gap-1 rounded-xl bg-[#2563EB] text-white text-xs font-bold py-1.5 px-2.5 hover:bg-blue-700 cursor-pointer whitespace-nowrap"
                            >
                              <MessageSquare className="w-3.5 h-3.5" />
                              Chat
                            </button>
                          )}
                          {onViewProfile && (
                            <button
                              type="button"
                              onClick={() => onViewProfile(friendUid)}
                              className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-bold py-1.5 px-2.5 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 cursor-pointer"
                            >
                              Profil
                            </button>
                          )}
                          {onStartVoiceCall && (
                            <button
                              type="button"
                              onClick={() =>
                                onStartVoiceCall({
                                  uid: friendUid,
                                  displayName: friendName,
                                  avatarId: friendAvatar,
                                })
                              }
                              aria-label={`Telepon ${friendName}`}
                              className="inline-flex items-center justify-center rounded-xl bg-emerald-600 text-white text-xs font-bold py-1.5 px-2.5 hover:bg-emerald-700 cursor-pointer"
                            >
                              <Phone className="w-3.5 h-3.5" />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => setConfirmRemoveId(f.id)}
                            aria-label={`Hapus ${friendName}`}
                            className="p-1.5 rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            {outgoing.length > 0 && (
              <div className="mt-5 pt-4 border-t border-slate-100 dark:border-slate-800">
                <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-2">
                  Menunggu konfirmasi ({outgoing.length})
                </p>
                <div className="space-y-2">
                  {outgoing.map((f) => {
                    const app = resolvePlayerAppearance({
                      uid: f.recipientUid,
                      appearanceMap,
                      localUserUid: userUid,
                    });
                    const profCls = getPlayerProfileThemeClass(app, adminCosmetics);
                    const darkProf = isDarkPlayerProfileTheme(app, adminCosmetics);
                    return (
                    <div
                      key={f.id}
                      className={`flex items-center justify-between text-sm rounded-xl px-3 py-2 ${
                        profCls || 'text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-800/60'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => onViewProfile?.(f.recipientUid)}
                        className={`flex items-center gap-2 font-semibold cursor-pointer min-w-0 ${darkProf ? 'text-white' : ''}`}
                      >
                        <FramedAvatar
                          avatarId={f.recipientAvatar}
                          photoUrl={avatarMap[f.recipientUid]}
                          size="sm"
                          appearance={app}
                          adminCosmetics={adminCosmetics}
                        />
                        <span className="truncate">{f.recipientName}</span>
                        <PlayerChatBadge appearance={app} adminCosmetics={adminCosmetics} />
                      </button>
                      <button
                        type="button"
                        disabled={busyId === `remove:${f.id}`}
                        onClick={() =>
                          handleRemove(f, `Permintaan ke ${f.recipientName} dibatalkan.`)
                        }
                        className="text-xs font-semibold text-rose-600 cursor-pointer disabled:opacity-50"
                      >
                        Batalkan
                      </button>
                    </div>
                    );
                  })}
                </div>
              </div>
            )}
          </section>
        </>
      )}

      <InviteFriendModal
        open={inviteOpen}
        myUid={userUid}
        myDisplayName={progress.displayName}
        preselectedFriend={inviteTarget}
        knownFriends={invitableFriends}
        onClose={() => {
          setInviteOpen(false);
          setInviteTarget(null);
        }}
        onShowToast={(msg) => notify(msg, 'ok')}
        onOpenDestination={onOpenInviteDestination}
      />
    </div>
  );
};
