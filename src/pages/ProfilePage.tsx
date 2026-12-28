import React, { useMemo, useState } from 'react';
import { User as FirebaseUser } from 'firebase/auth';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Award, Bookmark, Calendar, Check, Coins, Copy, Globe, Lock, LogIn, LogOut, MessageCircle, Save, Shield, Trash2, TrendingUp, Trophy, Users } from 'lucide-react';
import { PageRoute, PlayerProgress, SoloPlayMode } from '../types';
import {
  ExtendedUserProfile,
  MessagePrivacy,
  ProfilePrivacy,
  SocialLinks,
} from '../types/social';
import { ACHIEVEMENTS, AVATAR_OPTIONS, computeLevelFromXp } from '../game/engine';
import { validateBio, validateExternalUrl, validateUsername } from '../game/socialValidation';
import { PlayerTitleBadge } from '../components/PlayerTitleBadge';
import { ProfileDeepStats } from '../components/ProfileDeepStats';
import {
  CosmeticItem,
  CUSTOM_BADGE_ID,
  getCosmeticById,
  getCustomBadgeAnimClass,
  loadCosmeticWallet,
} from '../game/upgradeStore';
import { subscribeCustomCosmetics, syncPublicAppearanceToCloud } from '../lib/cosmeticsService';
import {
  ACTIVITY_STATUS_PRESETS,
  ExtraAppearancePrefs,
  getNameStyleClass,
  loadExtraAppearance,
  saveExtraAppearance,
} from '../game/featuresStore';
import { TournamentMedalsShelf } from '../components/TournamentMedalsShelf';
import {
  createDefaultExtendedProfile,
  deleteMyAccountRecords,
  upsertExtendedProfile,
} from '../lib/socialService';
import { fetchSyncedAvatarUrl, getLocalGuestAvatar } from '../lib/avatarStorageService';
import { AvatarBadge } from '../components/AvatarBadge';
import { ProfilePhotoEditor } from '../components/ProfilePhotoEditor';
import {
  fetchPlayroomPlayerStats,
  PlayroomPlayerStatsDoc,
} from '../playroom/services/playroomFirestoreService';
import { PLAYROOM_GAMES_BY_ID } from '../playroom/catalog';

interface ProfilePageProps {
  progress: PlayerProgress;
  user: FirebaseUser | null;
  isAdmin: boolean;
  extendedProfile?: ExtendedUserProfile | null;
  onUpdateProfile: (displayName: string, avatarId: string) => void;
  onExtendedProfileUpdated?: (next: ExtendedUserProfile) => void;
  onSignIn: () => void;
  onSignOut: () => void;
  onNavigate: (route: PageRoute) => void;
}

const MODE_LABELS: Record<SoloPlayMode | 'world', string> = {
  solo: 'Solo Quiz',
  daily: 'Daily HAH?!',
  survival: 'Survival Mode',
  trap: 'Mode Jebakan',
  speed: 'Speed Quiz',
  mix: 'Mix Quiz',
  practice: 'Practice Mode',
  world: 'World Challenge',
};

export const ProfilePage: React.FC<ProfilePageProps> = ({
  progress,
  user,
  isAdmin,
  extendedProfile,
  onUpdateProfile,
  onExtendedProfileUpdated,
  onSignIn,
  onSignOut,
  onNavigate,
}) => {
  const [nameInput, setNameInput] = useState(progress.displayName);
  const [avatarInput, setAvatarInput] = useState(progress.avatarId);
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);
  const [usernameInput, setUsernameInput] = useState(extendedProfile?.username || '');
  const [bioInput, setBioInput] = useState(extendedProfile?.bio || '');
  const [socialInput, setSocialInput] = useState<SocialLinks>(extendedProfile?.socialLinks || {});
  const [profilePrivacy, setProfilePrivacy] = useState<ProfilePrivacy>(extendedProfile?.profilePrivacy || 'public');
  const [messagePrivacy, setMessagePrivacy] = useState<MessagePrivacy>(extendedProfile?.messagePrivacy || 'everyone');
  const [allowCalls, setAllowCalls] = useState<boolean>(extendedProfile?.allowIncomingCalls ?? true);
  const [friendsOnlyVoice, setFriendsOnlyVoice] = useState<boolean>(extendedProfile?.friendsOnlyVoice ?? false);
  const [socialNotice, setSocialNotice] = useState<string | null>(null);
  const [savedNotice, setSavedNotice] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);
  const [confirmDeleteAcct, setConfirmDeleteAcct] = useState(false);
  const [playroomStats, setPlayroomStats] = useState<PlayroomPlayerStatsDoc | null>(null);

  React.useEffect(() => {
    if (!user) {
      setPlayroomStats(null);
      setPhotoUrl(getLocalGuestAvatar());
      return;
    }
    fetchSyncedAvatarUrl(user.uid, true).then(setPhotoUrl);
    fetchPlayroomPlayerStats(user.uid).then(setPlayroomStats);
  }, [user]);

  React.useEffect(() => {
    if (!extendedProfile) return;
    setUsernameInput(extendedProfile.username);
    setBioInput(extendedProfile.bio);
    setSocialInput(extendedProfile.socialLinks || {});
    setProfilePrivacy(extendedProfile.profilePrivacy);
    setMessagePrivacy(extendedProfile.messagePrivacy);
    setAllowCalls(extendedProfile.allowIncomingCalls);
    setFriendsOnlyVoice(extendedProfile.friendsOnlyVoice);
  }, [extendedProfile]);

  const levelInfo = computeLevelFromXp(progress.xp);
  const accuracy =
    progress.totalAnswered > 0
      ? Math.round((progress.totalCorrect / progress.totalAnswered) * 100)
      : 0;

  const chartData = useMemo(() => {
    return progress.history
      .slice(0, 12)
      .reverse()
      .map((item, idx) => ({
        name: `#${idx + 1}`,
        skor: item.score,
        akurasi: item.totalQuestions > 0 ? Math.round((item.correctCount / item.totalQuestions) * 100) : 0,
      }));
  }, [progress.history]);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = nameInput.trim() || 'Pemain Tamu';
    onUpdateProfile(cleaned.slice(0, 32), avatarInput);
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2000);
  };

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(progress.friendCode);
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 2000);
    } catch {
      // Ignore
    }
  };

  const [adminCosmetics, setAdminCosmetics] = useState<CosmeticItem[]>([]);
  const [extraPrefs, setExtraPrefs] = useState<ExtraAppearancePrefs>(() => loadExtraAppearance());
  const [statusDraft, setStatusDraft] = useState<string>(() => loadExtraAppearance().activityStatus || '');
  React.useEffect(() => {
    return subscribeCustomCosmetics(setAdminCosmetics);
  }, []);

  const wallet = useMemo(() => loadCosmeticWallet(), [user?.uid]);
  const equippedFrame = getCosmeticById(wallet.equipped.frame, adminCosmetics);
  const equippedTheme = getCosmeticById(wallet.equipped.profile_theme, adminCosmetics);
  const equippedBadge =
    wallet.equipped.chat_badge === CUSTOM_BADGE_ID && wallet.customBadge
      ? null
      : getCosmeticById(wallet.equipped.chat_badge, adminCosmetics);
  const nameStyleCls = getNameStyleClass(extraPrefs.nameStyle);

  return (
    <div className="space-y-6">
      {/* Header Identity Card */}
      <section className={`rounded-3xl border-2 border-slate-900 dark:border-slate-700 p-6 hah-card-shadow-soft ${equippedTheme?.previewClass || 'bg-white dark:bg-slate-900'}`}>
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="flex items-center gap-4 shrink-0">
            <div className={`relative rounded-2xl shrink-0 ${equippedFrame?.isAnimated ? '' : 'p-0.5'} ${equippedFrame?.previewClass || ''}`}>
              <AvatarBadge avatarId={progress.avatarId} photoUrl={photoUrl} size="xl" online={Boolean(user)} />
              {equippedFrame?.imageUrl && (
                <img
                  src={equippedFrame.imageUrl}
                  alt={equippedFrame.name}
                  className="absolute inset-0 z-10 w-full h-full object-contain pointer-events-none rounded-2xl"
                />
              )}
            </div>
            <div className="min-w-0">
              <p className="text-xs font-semibold text-[#2563EB] dark:text-[#60A5FA]">
                {user ? 'Akun Google Terhubung' : 'Mode Tamu (Lokal)'}
              </p>
              <h1 className="font-display font-extrabold text-2xl text-slate-900 dark:text-white flex flex-wrap items-center gap-2 whitespace-nowrap">
                <span className={nameStyleCls}>{progress.displayName}</span>
                {extraPrefs.customTitle && (
                  <span className="px-2 py-0.5 rounded-full bg-indigo-100 text-indigo-800 border border-indigo-200 text-[10px] font-extrabold leading-none">
                    ✦ {extraPrefs.customTitle}
                  </span>
                )}
                {wallet.equipped.chat_badge === CUSTOM_BADGE_ID && wallet.customBadge ? (
                  <span
                    className={`px-2 py-0.5 rounded-lg text-[10px] font-extrabold tracking-wide ${getCustomBadgeAnimClass(wallet.customBadge.animation)}`}
                    style={{
                      backgroundColor: wallet.customBadge.bgHex,
                      color: wallet.customBadge.textHex,
                    }}
                  >
                    {wallet.customBadge.text}
                  </span>
                ) : equippedBadge?.badgeText ? (
                  <span className={`px-2 py-0.5 rounded-lg text-[10px] font-extrabold ${equippedBadge.previewClass}`}>
                    {equippedBadge.badgeText}
                  </span>
                ) : null}
                <PlayerTitleBadge uid={user?.uid} />
              </h1>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 whitespace-nowrap">
                Level {levelInfo.level} · {levelInfo.title}
              </p>
              <div className="mt-2 flex items-center gap-1.5 flex-nowrap">
                <span className="text-xs font-mono font-bold bg-slate-100 dark:bg-slate-800 px-2.5 py-1 rounded-lg text-slate-800 dark:text-slate-200 whitespace-nowrap">
                  Kode: {progress.friendCode}
                </span>
                <button
                  type="button"
                  onClick={handleCopyCode}
                  aria-label="Salin kode teman"
                  className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer shrink-0"
                >
                  {copiedCode ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                </button>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center lg:justify-end gap-2">
            <button
              type="button"
              onClick={() => onNavigate('profile_settings')}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#2563EB] text-white text-xs font-bold px-3.5 py-2.5 cursor-pointer"
            >
              Edit Profil & Avatar
            </button>
            <button
              type="button"
              onClick={() => onNavigate('inbox')}
              className="inline-flex items-center gap-1.5 rounded-xl bg-rose-50 dark:bg-rose-950/50 text-rose-600 dark:text-rose-300 text-xs font-bold px-3.5 py-2.5 cursor-pointer"
            >
              Inbox
            </button>
            <button
              type="button"
              onClick={() => onNavigate('bookmarks')}
              className="inline-flex items-center gap-1.5 rounded-xl bg-amber-50 dark:bg-amber-950/60 text-amber-800 dark:text-amber-200 border border-amber-300 dark:border-amber-700 text-xs font-bold px-3.5 py-2.5 cursor-pointer"
            >
              <Bookmark className="w-4 h-4" />
              Favorit ({progress.bookmarkedIds.length})
            </button>
            <button
              type="button"
              onClick={() => onNavigate('friends')}
              className="inline-flex items-center gap-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-100 text-xs font-bold px-3.5 py-2.5 cursor-pointer"
            >
              <Users className="w-4 h-4" />
              Teman
            </button>
            <button
              type="button"
              onClick={() => onNavigate('messages')}
              className="inline-flex items-center gap-1.5 rounded-xl bg-blue-50 dark:bg-blue-950/50 text-[#2563EB] dark:text-[#60A5FA] text-xs font-bold px-3.5 py-2.5 cursor-pointer"
            >
              <MessageCircle className="w-4 h-4" />
              Pesan
            </button>
            <button
              type="button"
              onClick={() => onNavigate('tournaments')}
              className="inline-flex items-center gap-1.5 rounded-xl bg-purple-50 dark:bg-purple-950/50 text-[#A855F7] text-xs font-bold px-3.5 py-2.5 cursor-pointer"
            >
              <Trophy className="w-4 h-4" />
              Turnamen
            </button>
            <button
              type="button"
              onClick={() => onNavigate('shop')}
              className="inline-flex items-center gap-1.5 rounded-xl bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-200 text-xs font-bold px-3.5 py-2.5 cursor-pointer"
            >
              <Coins className="w-4 h-4" />
              Toko ({wallet.coins})
            </button>
            {isAdmin && (
              <button
                type="button"
                onClick={() => onNavigate('admin')}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#A855F7] text-white text-xs font-bold px-4 py-2.5 border-2 border-slate-900 cursor-pointer"
              >
                <Shield className="w-4 h-4" />
                Dashboard Admin
              </button>
            )}
            {user ? (
              <button
                type="button"
                onClick={onSignOut}
                className="inline-flex items-center gap-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-100 text-xs font-bold px-4 py-2.5 cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
                Keluar
              </button>
            ) : (
              <button
                type="button"
                onClick={onSignIn}
                className="inline-flex items-center gap-2 rounded-2xl bg-[#2563EB] text-white text-sm font-bold px-5 py-3 border-2 border-slate-900 hah-card-shadow-dark hah-btn-press cursor-pointer"
              >
                <LogIn className="w-4 h-4" />
                Masuk dengan Google
              </button>
            )}
          </div>
        </div>

        {/* XP Bar */}
        <div className="mt-6 pt-5 border-t border-slate-100 dark:border-slate-800">
          <div className="flex items-center justify-between text-xs font-bold mb-2 tabular-nums">
            <span className="text-slate-700 dark:text-slate-300">
              Progres Level {levelInfo.level + 1}
            </span>
            <span className="text-[#2563EB] dark:text-[#FACC15]">
              {levelInfo.currentXpInLevel} / {levelInfo.nextLevelXp} XP
            </span>
          </div>
          <div className="h-3 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
            <div
              style={{ width: `${levelInfo.progressPercent}%` }}
              className="h-full bg-[#2563EB] dark:bg-[#FACC15] rounded-full transition-all duration-300"
            />
          </div>
        </div>
      </section>

      {/* Stats Grid */}
      <section className="grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-4">
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4">
          <p className="text-xs text-slate-500 dark:text-slate-400">Total Ronde</p>
          <p className="mt-1 font-display font-extrabold text-2xl text-slate-900 dark:text-white tabular-nums">
            {progress.gamesPlayed}
          </p>
        </div>
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4">
          <p className="text-xs text-slate-500 dark:text-slate-400">Akurasi</p>
          <p className="mt-1 font-display font-extrabold text-2xl text-emerald-600 dark:text-emerald-400 tabular-nums">
            {accuracy}%
          </p>
        </div>
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4">
          <p className="text-xs text-slate-500 dark:text-slate-400">Jawaban Benar</p>
          <p className="mt-1 font-display font-extrabold text-2xl text-[#2563EB] dark:text-[#60A5FA] tabular-nums">
            {progress.totalCorrect}
          </p>
        </div>
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4">
          <p className="text-xs text-slate-500 dark:text-slate-400">Daily Streak</p>
          <p className="mt-1 font-display font-extrabold text-2xl text-[#A855F7] tabular-nums">
            {progress.dailyStreak} hari
          </p>
        </div>
      </section>

      {/* Activity Status & Tournament Medals */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="rounded-3xl bg-white dark:bg-slate-900 border-2 border-slate-200 dark:border-slate-700 p-5 space-y-3">
          <h2 className="font-display font-extrabold text-base text-slate-900 dark:text-white">
            Status Aktivitas (Tampil ke Teman)
          </h2>
          <div className="flex flex-wrap gap-1.5">
            {ACTIVITY_STATUS_PRESETS.map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => {
                  setStatusDraft(preset);
                  const next = { ...extraPrefs, activityStatus: preset };
                  saveExtraAppearance(next);
                  setExtraPrefs(next);
                  if (user?.uid) void syncPublicAppearanceToCloud(user.uid, wallet);
                }}
                className={`px-2.5 py-1 rounded-full text-[11px] font-bold border cursor-pointer ${
                  extraPrefs.activityStatus === preset
                    ? 'bg-[#111827] text-[#FACC15] border-[#FACC15]'
                    : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200'
                }`}
              >
                {preset}
              </button>
            ))}
          </div>
          <div className="flex gap-2">
            <input
              type="text"
              maxLength={48}
              value={statusDraft}
              onChange={(e) => setStatusDraft(e.target.value)}
              placeholder="Tulis status singkat..."
              className="flex-1 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-xs font-semibold"
            />
            <button
              type="button"
              onClick={() => {
                const next = { ...extraPrefs, activityStatus: statusDraft.trim().slice(0, 48) };
                saveExtraAppearance(next);
                setExtraPrefs(next);
                if (user?.uid) void syncPublicAppearanceToCloud(user.uid, wallet);
                setSavedNotice(true);
                setTimeout(() => setSavedNotice(false), 1800);
              }}
              className="px-4 py-2 rounded-xl bg-[#2563EB] text-white text-xs font-black cursor-pointer"
            >
              Simpan
            </button>
          </div>
        </div>

        <div className="rounded-3xl bg-white dark:bg-slate-900 border-2 border-slate-200 dark:border-slate-700 p-5 space-y-3">
          <h2 className="font-display font-extrabold text-base text-slate-900 dark:text-white flex items-center gap-2">
            <Trophy className="w-4 h-4 text-[#FACC15]" />
            Lemari Medali Turnamen ({extraPrefs.medals.length})
          </h2>
          <TournamentMedalsShelf medals={extraPrefs.medals} />
        </div>
      </section>

      {/* Deep Category Stats & Smart Review Shortcut */}
      <ProfileDeepStats
        progress={progress}
        onOpenSmartReview={() => onNavigate('smart_review')}
      />

      {/* Playroom Stats Card */}
      <section className="rounded-3xl bg-white dark:bg-slate-900 border-2 border-slate-900 dark:border-slate-700 p-6 hah-card-shadow-soft">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div>
            <h2 className="font-display font-extrabold text-lg text-slate-900 dark:text-white">
              Statistik HAH?! PLAYROOM
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Rating terpisah per game untuk mode multiplayer TV + HP.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('playroom')}
            className="px-4 py-2 rounded-xl bg-[#2563EB] text-white text-xs font-bold cursor-pointer"
          >
            Buka Playroom
          </button>
        </div>

        {playroomStats ? (
          <div className="space-y-4">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-xs">
              <div className="rounded-2xl bg-slate-50 dark:bg-slate-800 p-3">
                <p className="text-slate-500">Total Match</p>
                <p className="font-display font-extrabold text-xl tabular-nums">{playroomStats.totalMatches}</p>
              </div>
              <div className="rounded-2xl bg-slate-50 dark:bg-slate-800 p-3">
                <p className="text-slate-500">Kemenangan</p>
                <p className="font-display font-extrabold text-xl text-emerald-600 tabular-nums">{playroomStats.totalWins}</p>
              </div>
              <div className="rounded-2xl bg-slate-50 dark:bg-slate-800 p-3">
                <p className="text-slate-500">Skor Terbaik</p>
                <p className="font-display font-extrabold text-xl text-[#2563EB] tabular-nums">{playroomStats.bestScore}</p>
              </div>
              <div className="rounded-2xl bg-slate-50 dark:bg-slate-800 p-3">
                <p className="text-slate-500">Game Favorit</p>
                <p className="font-display font-extrabold text-sm truncate mt-1">
                  {playroomStats.favoriteGameId
                    ? PLAYROOM_GAMES_BY_ID[playroomStats.favoriteGameId]?.name || playroomStats.favoriteGameId
                    : '-'}
                </p>
              </div>
            </div>

            {Object.keys(playroomStats.ratingsByGame || {}).length > 0 && (
              <div className="flex flex-wrap gap-2">
                {Object.entries(playroomStats.ratingsByGame).map(([gId, rating]) => (
                  <span
                    key={gId}
                    className="px-3 py-1 rounded-xl bg-blue-50 dark:bg-blue-950/60 border border-blue-200 dark:border-blue-800 text-xs font-bold text-[#2563EB] dark:text-[#60A5FA] tabular-nums"
                  >
                    {PLAYROOM_GAMES_BY_ID[gId as keyof typeof PLAYROOM_GAMES_BY_ID]?.name || gId}:{' '}
                    {rating} ELO
                  </span>
                ))}
              </div>
            )}
          </div>
        ) : (
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {user
              ? 'Belum ada pertandingan Playroom yang tercatat. Main bareng teman di layar TV untuk mulai mencatat statistik & rating!'
              : 'Masuk dengan akun Google untuk menyimpan statistik & rating Playroom lintas perangkat.'}
          </p>
        )}
      </section>

      {/* Score Progression Chart (Recharts) */}
      <section className="rounded-3xl bg-white dark:bg-slate-900 border-2 border-slate-900 dark:border-slate-700 p-6 hah-card-shadow-soft">
        <div className="flex items-center justify-between gap-2 mb-4">
          <div className="flex items-center gap-2">
            <TrendingUp className="w-5 h-5 text-[#2563EB] dark:text-[#60A5FA]" />
            <h2 className="font-display font-extrabold text-lg text-slate-900 dark:text-white">
              Grafik Perkembangan Skor
            </h2>
          </div>
          <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
            12 ronde terakhir
          </span>
        </div>

        {chartData.length < 2 ? (
          <div className="rounded-2xl bg-slate-50 dark:bg-slate-800/60 p-8 text-center text-sm text-slate-500 dark:text-slate-400">
            Mainkan minimal 2 ronde untuk melihat grafik perkembangan skormu.
          </div>
        ) : (
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                <defs>
                  <linearGradient id="hahScoreGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#2563EB" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#2563EB" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#cbd5e1" opacity={0.35} />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#64748b' }} />
                <YAxis tick={{ fontSize: 11, fill: '#64748b' }} />
                <Tooltip
                  contentStyle={{
                    borderRadius: 12,
                    border: '2px solid #111827',
                    fontSize: 12,
                    backgroundColor: '#111827',
                    color: '#ffffff',
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="skor"
                  name="Skor"
                  stroke="#2563EB"
                  strokeWidth={3}
                  fill="url(#hahScoreGrad)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        )}
      </section>

      {/* Edit Profile */}
      <section className="rounded-3xl bg-white dark:bg-slate-900 border-2 border-slate-900 dark:border-slate-700 p-6 hah-card-shadow-soft">
        <h2 className="font-display font-extrabold text-lg text-slate-900 dark:text-white">
          Ubah Tampilan Profil
        </h2>
        <form onSubmit={handleSave} className="mt-4 space-y-4">
          <div>
            <label htmlFor="profile-name" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Nama panggilan (tampil di peringkat)
            </label>
            <input
              id="profile-name"
              type="text"
              maxLength={32}
              value={nameInput}
              onChange={(e) => setNameInput(e.target.value)}
              className="w-full max-w-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 py-2.5 text-sm font-medium text-slate-900 dark:text-white"
            />
          </div>

          <div>
            <p className="text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2">
              Pilih Avatar
            </p>
            <div className="flex flex-wrap gap-2.5">
              {AVATAR_OPTIONS.map((av) => {
                const selected = avatarInput === av.id;
                return (
                  <button
                    key={av.id}
                    type="button"
                    onClick={() => setAvatarInput(av.id)}
                    aria-label={av.label}
                    style={{ backgroundColor: av.bg, color: av.fg }}
                    className={`w-12 h-12 rounded-2xl text-2xl inline-flex items-center justify-center cursor-pointer transition-transform ${
                      selected
                        ? 'border-[3px] border-[#111827] dark:border-[#FACC15] scale-110'
                        : 'border-2 border-transparent opacity-80 hover:opacity-100'
                    }`}
                  >
                    <span aria-hidden="true">{av.glyph}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="submit"
              className="inline-flex items-center gap-2 rounded-2xl bg-[#111827] dark:bg-[#FACC15] text-white dark:text-[#111827] font-bold text-sm px-5 py-2.5 cursor-pointer"
            >
              <Save className="w-4 h-4" />
              Simpan Profil
            </button>
            {savedNotice && (
              <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                Tersimpan!
              </span>
            )}
          </div>
        </form>

        {!user && (
          <div className="mt-5">
            <ProfilePhotoEditor
              uid={null}
              currentPhotoUrl={photoUrl}
              onUpdated={(url) => setPhotoUrl(url)}
            />
          </div>
        )}
      </section>

      {/* Public Profile, Photo Crop, Bio, Social Links & Privacy */}
      {user && (
        <section className="rounded-3xl bg-white dark:bg-slate-900 border-2 border-slate-900 dark:border-slate-700 p-6 space-y-5 hah-card-shadow-soft">
          <div>
            <h2 className="font-display font-extrabold text-lg text-slate-900 dark:text-white flex items-center gap-2">
              <Globe className="w-5 h-5 text-[#2563EB]" /> Profil Publik, Bio & Privasi
            </h2>
            <p className="text-xs text-slate-500">
              Atur foto, username, bio (maks. 160 karakter), media sosial, dan siapa yang bisa melihat atau menghubungimu.
            </p>
          </div>

          <ProfilePhotoEditor
            uid={user.uid}
            currentPhotoUrl={photoUrl}
            onUpdated={(url) => {
              setPhotoUrl(url);
              if (extendedProfile) {
                onExtendedProfileUpdated?.({ ...extendedProfile, hasCustomPhoto: Boolean(url) });
              }
            }}
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <label className="block space-y-1 font-semibold">
              <span className="text-slate-700 dark:text-slate-300">Username (@)</span>
              <input
                type="text"
                value={usernameInput}
                maxLength={20}
                onChange={(e) => setUsernameInput(e.target.value)}
                placeholder="budi_kuis"
                className="w-full rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 px-3 py-2"
              />
            </label>
            <label className="block space-y-1 font-semibold">
              <span className="text-slate-700 dark:text-slate-300">Bio ({bioInput.length}/160)</span>
              <input
                type="text"
                value={bioInput}
                maxLength={160}
                onChange={(e) => setBioInput(e.target.value)}
                placeholder="Ceritain sedikit tentang dirimu…"
                className="w-full rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 px-3 py-2"
              />
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 text-xs">
            {(['instagram', 'tiktok', 'youtube', 'discord', 'website'] as Array<keyof SocialLinks>).map((platform) => (
              <label key={platform} className="block space-y-1 font-semibold">
                <span className="capitalize text-slate-600 dark:text-slate-400">{platform}</span>
                <input
                  type="text"
                  value={socialInput[platform] || ''}
                  onChange={(e) => setSocialInput((prev) => ({ ...prev, [platform]: e.target.value }))}
                  placeholder={platform === 'discord' ? 'username#0000' : `@username atau https://…`}
                  className="w-full rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 px-3 py-2"
                />
              </label>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs pt-2 border-t border-slate-100 dark:border-slate-800">
            <label className="block space-y-1 font-semibold">
              <span className="flex items-center gap-1 text-slate-700 dark:text-slate-300">
                <Lock className="w-3.5 h-3.5" /> Visibilitas Profil
              </span>
              <select
                value={profilePrivacy}
                onChange={(e) => setProfilePrivacy(e.target.value as ProfilePrivacy)}
                className="w-full rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 px-3 py-2 font-bold"
              >
                <option value="public">Public (Semua Pemain)</option>
                <option value="friends">Friends Only</option>
                <option value="private">Private</option>
              </select>
            </label>
            <label className="block space-y-1 font-semibold">
              <span className="text-slate-700 dark:text-slate-300">Siapa yang boleh mengirim pesan</span>
              <select
                value={messagePrivacy}
                onChange={(e) => setMessagePrivacy(e.target.value as MessagePrivacy)}
                className="w-full rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 px-3 py-2 font-bold"
              >
                <option value="everyone">Everyone</option>
                <option value="friends">Friends Only</option>
                <option value="nobody">Nobody</option>
              </select>
            </label>
            <label className="flex items-center justify-between rounded-xl bg-slate-50 dark:bg-slate-800 px-3 py-2.5 cursor-pointer font-semibold">
              <span>Izinkan panggilan suara masuk</span>
              <input type="checkbox" checked={allowCalls} onChange={(e) => setAllowCalls(e.target.checked)} className="w-4 h-4 accent-[#2563EB]" />
            </label>
            <label className="flex items-center justify-between rounded-xl bg-slate-50 dark:bg-slate-800 px-3 py-2.5 cursor-pointer font-semibold">
              <span>Voice chat hanya dengan teman</span>
              <input type="checkbox" checked={friendsOnlyVoice} onChange={(e) => setFriendsOnlyVoice(e.target.checked)} className="w-4 h-4 accent-[#2563EB]" />
            </label>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <button
              type="button"
              onClick={async () => {
                const uCheck = validateUsername(usernameInput || progress.displayName);
                if (!uCheck.valid) {
                  setSocialNotice(uCheck.error || 'Username tidak valid.');
                  return;
                }
                const bCheck = validateBio(bioInput);
                if (!bCheck.valid) {
                  setSocialNotice(bCheck.error || 'Bio tidak valid.');
                  return;
                }
                const cleanSocial: SocialLinks = {};
                for (const key of ['instagram', 'tiktok', 'youtube', 'discord', 'website'] as Array<keyof SocialLinks>) {
                  const res = validateExternalUrl(socialInput[key] || '', key);
                  if (!res.valid) {
                    setSocialNotice(`Tautan ${key}: ${res.error}`);
                    return;
                  }
                  if (res.url) cleanSocial[key] = res.url;
                }
                const base =
                  extendedProfile ||
                  createDefaultExtendedProfile(user.uid, progress.displayName, progress.avatarId, progress.friendCode);
                const next: ExtendedUserProfile = {
                  ...base,
                  displayName: nameInput.trim() || progress.displayName,
                  avatarId: avatarInput,
                  username: uCheck.cleaned,
                  bio: bCheck.cleaned,
                  hasCustomPhoto: Boolean(photoUrl),
                  socialLinks: cleanSocial,
                  profilePrivacy,
                  messagePrivacy,
                  allowIncomingCalls: allowCalls,
                  friendsOnlyVoice,
                  xp: progress.xp,
                  level: levelInfo.level,
                  gamesPlayed: progress.gamesPlayed,
                  totalCorrect: progress.totalCorrect,
                  totalAnswered: progress.totalAnswered,
                  bestScore: progress.bestScore,
                  bestCombo: progress.bestCombo,
                  dailyStreak: progress.dailyStreak,
                  unlockedAchievements: progress.unlockedAchievements,
                };
                try {
                  await upsertExtendedProfile(next, !extendedProfile);
                  onExtendedProfileUpdated?.(next);
                  setSocialNotice('Profil publik & pengaturan privasi tersimpan!');
                } catch {
                  setSocialNotice('Gagal menyimpan ke server. Periksa koneksimu.');
                }
              }}
              className="inline-flex items-center gap-2 rounded-2xl bg-[#2563EB] text-white font-bold text-xs px-5 py-2.5 cursor-pointer"
            >
              <Save className="w-4 h-4" /> Simpan Profil Publik & Privasi
            </button>

            <button
              type="button"
              onClick={() => setConfirmDeleteAcct(true)}
              className="inline-flex items-center gap-1.5 text-xs font-bold text-rose-600 hover:underline cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" /> Hapus Data Akun
            </button>
          </div>

          {socialNotice && <p className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">{socialNotice}</p>}

          {confirmDeleteAcct && (
            <div className="rounded-2xl bg-rose-50 dark:bg-rose-950/50 border border-rose-300 dark:border-rose-800 p-4 space-y-2">
              <p className="text-xs font-bold text-rose-800 dark:text-rose-200">
                Yakin ingin menghapus seluruh data profil, foto, dan preferensi akunmu dari server?
              </p>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={async () => {
                    await deleteMyAccountRecords(user.uid);
                    setConfirmDeleteAcct(false);
                    onSignOut();
                  }}
                  className="px-3 py-1.5 rounded-xl bg-rose-600 text-white text-xs font-bold cursor-pointer"
                >
                  Ya, Hapus Data
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmDeleteAcct(false)}
                  className="px-3 py-1.5 rounded-xl bg-slate-200 dark:bg-slate-800 text-xs font-bold cursor-pointer"
                >
                  Batal
                </button>
              </div>
            </div>
          )}
        </section>
      )}

      {/* Achievements */}
      <section className="rounded-3xl bg-white dark:bg-slate-900 border-2 border-slate-900 dark:border-slate-700 p-6 hah-card-shadow-soft">
        <div className="flex items-center justify-between gap-4 mb-4">
          <div className="flex items-center gap-2">
            <Award className="w-5 h-5 text-[#FACC15]" />
            <h2 className="font-display font-extrabold text-lg text-slate-900 dark:text-white">
              Pencapaian
            </h2>
          </div>
          <span className="text-xs font-bold text-slate-500 dark:text-slate-400 tabular-nums">
            {progress.unlockedAchievements.length} / {ACHIEVEMENTS.length} terbuka
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {ACHIEVEMENTS.map((ach) => {
            const unlocked = progress.unlockedAchievements.includes(ach.id);
            return (
              <div
                key={ach.id}
                className={`rounded-2xl p-4 border flex items-start gap-3 ${
                  unlocked
                    ? 'bg-slate-50 dark:bg-slate-800 border-slate-900/20 dark:border-slate-700'
                    : 'bg-slate-50/40 dark:bg-slate-900/40 border-slate-200 dark:border-slate-800 opacity-60'
                }`}
              >
                <div
                  style={{ backgroundColor: unlocked ? ach.color : '#94A3B8' }}
                  className="w-10 h-10 rounded-xl border border-slate-900/40 text-white font-display font-extrabold inline-flex items-center justify-center shrink-0"
                >
                  {unlocked ? '★' : '·'}
                </div>
                <div className="min-w-0">
                  <p className="font-display font-bold text-sm text-slate-900 dark:text-white">
                    {ach.title}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    {ach.description}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Daily History */}
      {progress.dailyHistory.length > 0 && (
        <section className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6">
          <div className="flex items-center gap-2 mb-3">
            <Calendar className="w-5 h-5 text-[#A855F7]" />
            <h2 className="font-display font-extrabold text-lg text-slate-900 dark:text-white">
              Riwayat Daily HAH?!
            </h2>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {progress.dailyHistory.slice(0, 6).map((d) => (
              <div
                key={d.dateKey}
                className="rounded-2xl bg-purple-50/70 dark:bg-purple-950/30 border border-purple-200 dark:border-purple-900 p-3.5 flex items-center justify-between"
              >
                <div>
                  <p className="font-mono text-xs font-bold text-[#A855F7] dark:text-purple-300">
                    {d.dateKey}
                  </p>
                  <p className="text-xs text-slate-600 dark:text-slate-300 tabular-nums">
                    {d.correctCount}/{d.totalQuestions} benar
                  </p>
                </div>
                <p className="font-display font-extrabold text-lg text-slate-900 dark:text-white tabular-nums">
                  {d.score.toLocaleString('id-ID')}
                </p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Recent History */}
      {progress.history.length > 0 && (
        <section className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6">
          <h2 className="font-display font-extrabold text-lg text-slate-900 dark:text-white mb-3">
            Riwayat Terakhir
          </h2>
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {progress.history.slice(0, 10).map((h) => (
              <div key={h.id} className="py-3 flex items-center justify-between gap-4 text-sm">
                <div>
                  <p className="font-bold text-slate-900 dark:text-white">
                    {MODE_LABELS[h.mode] ?? `${h.mode} Mode`}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                    {h.correctCount}/{h.totalQuestions} benar · Combo {h.maxCombo}x
                  </p>
                </div>
                <p className="font-display font-extrabold text-base text-[#2563EB] dark:text-[#60A5FA] tabular-nums">
                  {h.score.toLocaleString('id-ID')}
                </p>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
