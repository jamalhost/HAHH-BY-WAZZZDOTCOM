import React, { useEffect, useState } from 'react';
import { collection, getDocs, limit, query, where } from 'firebase/firestore';
import {
  ArrowLeft,
  Award,
  Ban,
  Flag,
  Loader2,
  Lock,
  MessageCircle,
  QrCode,
  Swords,
  UserPlus,
} from 'lucide-react';
import { db } from '../lib/firebase';
import type { ExtendedUserProfile } from '../types/social';
import {
  canViewPrivacyField,
  DEFAULT_GRANULAR_PRIVACY,
  sanitizeUsernameSlug,
  type GranularPrivacySettings,
} from '../game/ecosystemLogic';
import {
  fetchGranularPrivacySettings,
  fetchSyncedAvatarUrl,
} from '../lib/avatarStorageService';
import { blockUser } from '../lib/socialService';
import { submitChatReport } from '../lib/chatService';
import { ACHIEVEMENTS } from '../game/engine';
import { PlayerTitleBadge } from '../components/PlayerTitleBadge';
import { QrShareModal } from '../components/QrShareModal';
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
import { TournamentMedalsShelf } from '../components/TournamentMedalsShelf';

interface PublicProfilePageProps {
  usernameOrUid: string;
  myUid: string;
  friendUids: string[];
  onBack: () => void;
  onAddFriend: (profile: ExtendedUserProfile) => void;
  onOpenMessage: (profile: ExtendedUserProfile) => void;
  onChallengeDuel: (profile: ExtendedUserProfile) => void;
  onShowToast: (msg: string) => void;
}

export const PublicProfilePage: React.FC<PublicProfilePageProps> = ({
  usernameOrUid,
  myUid,
  friendUids,
  onBack,
  onAddFriend,
  onOpenMessage,
  onChallengeDuel,
  onShowToast,
}) => {
  const [profile, setProfile] = useState<ExtendedUserProfile | null>(null);
  const [privacy, setPrivacy] = useState<GranularPrivacySettings>(DEFAULT_GRANULAR_PRIVACY);
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [qrOpen, setQrOpen] = useState(false);
  const { appearanceMap, adminCosmetics } = usePublicAppearances([profile?.uid, myUid]);

  useEffect(() => {
    let active = true;
    const load = async () => {
      setLoading(true);
      try {
        const clean = sanitizeUsernameSlug(usernameOrUid);
        const snap = await getDocs(
          query(collection(db, 'user_profiles'), where('username', '==', clean), limit(1))
        );
        let found: ExtendedUserProfile | null = snap.empty
          ? null
          : (snap.docs[0].data() as ExtendedUserProfile);
        if (!found) {
          const allSnap = await getDocs(query(collection(db, 'user_profiles'), limit(100)));
          found =
            allSnap.docs
              .map((d) => d.data() as ExtendedUserProfile)
              .find((p) => p.uid === usernameOrUid || p.username.toLowerCase() === clean) || null;
        }
        if (!active) return;
        setProfile(found);
        if (found) {
          const [ph, priv] = await Promise.all([
            fetchSyncedAvatarUrl(found.uid),
            fetchGranularPrivacySettings(found.uid),
          ]);
          if (!active) return;
          setAvatarUrl(ph);
          if (priv) setPrivacy({ ...DEFAULT_GRANULAR_PRIVACY, ...priv });
        }
      } finally {
        if (active) setLoading(false);
      }
    };
    load();
    return () => {
      active = false;
    };
  }, [usernameOrUid]);

  if (loading) {
    return (
      <div className="py-16 flex justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-[#2563EB]" />
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="max-w-lg mx-auto rounded-3xl bg-white dark:bg-slate-900 border-2 border-slate-200 dark:border-slate-700 p-8 text-center space-y-3">
        <Lock className="w-10 h-10 mx-auto text-slate-400" />
        <h1 className="font-display font-extrabold text-xl">Profil Tidak Ditemukan</h1>
        <p className="text-xs text-slate-500">
          Pemain @{usernameOrUid} belum tersedia atau profil bersifat privat.
        </p>
        <button type="button" onClick={onBack} className="px-5 py-2.5 rounded-xl bg-[#2563EB] text-white text-xs font-bold cursor-pointer">
          Kembali
        </button>
      </div>
    );
  }

  const isMe = profile.uid === myUid;
  const isFriend = friendUids.includes(profile.uid);
  const relation = isMe ? 'self' : isFriend ? 'friend' : 'stranger';
  const showAvatar = canViewPrivacyField(privacy.avatar, relation);
  const showBio = canViewPrivacyField(privacy.bio, relation);
  const showSocials = canViewPrivacyField(privacy.socialLinks, relation);
  const showOnline = canViewPrivacyField(privacy.onlineStatus, relation);
  const showStats = canViewPrivacyField(privacy.stats, relation);

  const handleReport = async () => {
    await submitChatReport({
      targetType: 'profile',
      targetId: profile.uid,
      reportedUid: profile.uid,
      reportedName: profile.displayName,
      reason: 'Laporan dari profil publik',
      details: `Username: @${profile.username}`,
    }).catch(() => {});
    onShowToast('Laporan dikirim ke moderator.');
  };

  const handleBlock = async () => {
    if (!myUid) {
      onShowToast('Masuk dulu untuk memblokir pemain.');
      return;
    }
    await blockUser(myUid, profile.uid, profile.displayName).catch(() => {});
    onShowToast(`${profile.displayName} diblokir.`);
  };

  const targetAppearance = resolvePlayerAppearance({
    uid: profile.uid,
    isMe,
    appearanceMap,
    localUserUid: myUid,
  });
  const profileThemeCls = getPlayerProfileThemeClass(targetAppearance, adminCosmetics);
  const darkProfile = isDarkPlayerProfileTheme(targetAppearance, adminCosmetics);

  return (
    <div className="max-w-3xl mx-auto space-y-5">
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-bold cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" /> Kembali
        </button>
        <button
          type="button"
          onClick={() => setQrOpen(true)}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#111827] text-[#FACC15] text-xs font-bold cursor-pointer"
        >
          <QrCode className="w-4 h-4" /> QR Profil
        </button>
      </div>

      <section
        className={`rounded-3xl border-2 border-slate-900 dark:border-slate-700 p-6 space-y-5 ${
          profileThemeCls || 'bg-white dark:bg-slate-900'
        }`}
      >
        <div className="flex flex-col sm:flex-row sm:items-center gap-4">
          <FramedAvatar
            avatarId={profile.avatarId}
            photoUrl={showAvatar ? avatarUrl : null}
            size="xl"
            online={showOnline ? profile.isOnline : undefined}
            appearance={targetAppearance}
            adminCosmetics={adminCosmetics}
          />
          <div className="flex-1 min-w-0">
            <h1
              className={`font-display font-extrabold text-2xl flex flex-wrap items-center gap-2 ${
                darkProfile ? 'text-white' : 'text-slate-900 dark:text-white'
              }`}
            >
              <PlayerStyledName name={profile.displayName} appearance={targetAppearance} />
              <PlayerCustomTitleBadge appearance={targetAppearance} />
              <PlayerChatBadge appearance={targetAppearance} adminCosmetics={adminCosmetics} />
              <PlayerTitleBadge uid={profile.uid} />
            </h1>
            <p className={`text-xs font-bold ${darkProfile ? 'text-sky-300' : 'text-[#2563EB]'}`}>
              @{profile.username}
            </p>
            <p className={`text-xs mt-1 ${darkProfile ? 'text-slate-200' : 'text-slate-500'}`}>
              Level {profile.level} · {profile.xp.toLocaleString('id-ID')} XP
            </p>
            {targetAppearance?.activityStatus && (
              <p className={`text-[11px] font-bold mt-1 ${darkProfile ? 'text-amber-300' : 'text-indigo-700 dark:text-indigo-300'}`}>
                Status: {targetAppearance.activityStatus}
              </p>
            )}
            {showBio && profile.bio && (
              <p className={`text-sm mt-2 ${darkProfile ? 'text-slate-100' : 'text-slate-700 dark:text-slate-200'}`}>
                {profile.bio}
              </p>
            )}
            {targetAppearance?.medals && targetAppearance.medals.length > 0 && (
              <div className="mt-2">
                <TournamentMedalsShelf medals={targetAppearance.medals} compact />
              </div>
            )}
          </div>
        </div>

        {!isMe && (
          <div className="flex flex-wrap gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
            {!isFriend && (
              <button
                type="button"
                onClick={() => onAddFriend(profile)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#2563EB] text-white text-xs font-bold cursor-pointer"
              >
                <UserPlus className="w-4 h-4" /> Tambah Teman
              </button>
            )}
            <button
              type="button"
              onClick={() => onOpenMessage(profile)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#FACC15] text-[#111827] border border-[#111827] text-xs font-extrabold cursor-pointer"
            >
              <MessageCircle className="w-4 h-4" /> Kirim Pesan
            </button>
            <button
              type="button"
              onClick={() => onChallengeDuel(profile)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#FF5C8A] text-white text-xs font-bold cursor-pointer"
            >
              <Swords className="w-4 h-4" /> Tantang Duel
            </button>
            <button
              type="button"
              onClick={handleReport}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-bold cursor-pointer"
            >
              <Flag className="w-3.5 h-3.5" /> Laporkan
            </button>
            <button
              type="button"
              onClick={handleBlock}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-rose-50 dark:bg-rose-950/50 text-rose-600 dark:text-rose-300 text-xs font-bold cursor-pointer"
            >
              <Ban className="w-3.5 h-3.5" /> Blokir
            </button>
          </div>
        )}
      </section>

      {showStats && (
        <section className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {[
            ['Skor Terbaik', profile.bestScore.toLocaleString('id-ID')],
            ['Main', profile.gamesPlayed.toLocaleString('id-ID')],
            ['Menang', (profile.totalWins || 0).toLocaleString('id-ID')],
            ['Streak', `${profile.dailyStreak || 0} hari`],
          ].map(([label, val]) => (
            <div key={label} className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 p-4 text-center">
              <p className="text-[11px] font-bold text-slate-500">{label}</p>
              <p className="font-display font-extrabold text-xl text-slate-900 dark:text-white mt-0.5 tabular-nums">
                {val}
              </p>
            </div>
          ))}
        </section>
      )}

      {showSocials && profile.socialLinks && Object.keys(profile.socialLinks).length > 0 && (
        <section className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 p-5 space-y-2">
          <h2 className="font-display font-bold text-sm">Media Sosial</h2>
          <div className="flex flex-wrap gap-2">
            {Object.entries(profile.socialLinks).map(([k, v]) =>
              v ? (
                <a
                  key={k}
                  href={/^https?:\/\//i.test(v) ? v : '#'}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-bold capitalize hover:text-[#2563EB]"
                >
                  {k}
                </a>
              ) : null
            )}
          </div>
        </section>
      )}

      <section className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 p-5 space-y-3">
        <h2 className="font-display font-bold text-sm flex items-center gap-1.5">
          <Award className="w-4 h-4 text-[#A855F7]" /> Pencapaian ({profile.unlockedAchievements?.length || 0})
        </h2>
        <div className="flex flex-wrap gap-2">
          {(profile.unlockedAchievements || []).length === 0 ? (
            <p className="text-xs text-slate-500">Belum ada lencana terbuka.</p>
          ) : (
            profile.unlockedAchievements.map((id) => {
              const def = ACHIEVEMENTS.find((a) => a.id === id);
              return (
                <span
                  key={id}
                  className="px-3 py-1.5 rounded-xl bg-purple-50 dark:bg-purple-950/40 text-purple-700 dark:text-purple-200 text-xs font-bold border border-purple-200 dark:border-purple-800"
                >
                  {def?.title || id}
                </span>
              );
            })
          )}
        </div>
      </section>

      <QrShareModal
        open={qrOpen}
        kind="player"
        targetId={profile.username}
        displayLabel={`@${profile.username}`}
        subtitle="Scan untuk membuka profil publik pemain ini."
        onClose={() => setQrOpen(false)}
      />
    </div>
  );
};
