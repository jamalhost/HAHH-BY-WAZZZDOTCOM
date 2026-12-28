import React, { useEffect, useState } from 'react';
import {
  Award,
  Ban,
  ExternalLink,
  Flag,
  Globe,
  Loader2,
  Lock,
  MessageCircle,
  Phone,
  ShieldCheck,
  UserMinus,
  UserPlus,
  X,
} from 'lucide-react';
import { ExtendedUserProfile, SocialLinks } from '../types/social';
import { ACHIEVEMENTS, CATEGORY_META } from '../game/engine';
import { validateExternalUrl } from '../game/socialValidation';
import {
  blockUser,
  fetchExtendedProfile,
  unblockUser,
} from '../lib/socialService';
import { fetchSyncedAvatarUrl } from '../lib/avatarStorageService';
import { PlayerTitleBadge } from '../components/PlayerTitleBadge';
import { submitChatReport } from '../lib/chatService';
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

interface PublicProfileModalProps {
  targetUid: string | null;
  myUid: string;
  isFriend: boolean;
  isBlocked: boolean;
  onClose: () => void;
  onAddFriend?: (profile: ExtendedUserProfile) => void;
  onRemoveFriend?: (targetUid: string) => void;
  onOpenMessage?: (profile: ExtendedUserProfile) => void;
  onStartVoiceCall?: (profile: ExtendedUserProfile) => void;
  onBlockChanged?: (targetUid: string, blocked: boolean) => void;
}

const SOCIAL_LABELS: Record<keyof SocialLinks, string> = {
  instagram: 'Instagram',
  tiktok: 'TikTok',
  youtube: 'YouTube',
  discord: 'Discord',
  website: 'Website',
};

export const PublicProfileModal: React.FC<PublicProfileModalProps> = ({
  targetUid,
  myUid,
  isFriend,
  isBlocked,
  onClose,
  onAddFriend,
  onRemoveFriend,
  onOpenMessage,
  onStartVoiceCall,
  onBlockChanged,
}) => {
  const [profile, setProfile] = useState<ExtendedUserProfile | null>(null);
  const [photo, setPhoto] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [confirmUrl, setConfirmUrl] = useState<{ label: string; url: string } | null>(null);
  const [reportOpen, setReportOpen] = useState(false);
  const [reportReason, setReportReason] = useState('Profil/bio tidak pantas');
  const [notice, setNotice] = useState<string | null>(null);
  const { appearanceMap, adminCosmetics } = usePublicAppearances([targetUid, myUid]);

  useEffect(() => {
    if (!targetUid) return;
    let active = true;
    setLoading(true);
    setNotice(null);
    setReportOpen(false);
    Promise.all([fetchExtendedProfile(targetUid), fetchSyncedAvatarUrl(targetUid)])
      .then(([p, ph]) => {
        if (!active) return;
        setProfile(p);
        setPhoto(ph);
      })
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, [targetUid]);

  if (!targetUid) return null;

  const isMe = targetUid === myUid;
  const canViewFull =
    !profile ||
    isMe ||
    profile.profilePrivacy === 'public' ||
    (profile.profilePrivacy === 'friends' && isFriend);

  const accuracy =
    profile && profile.totalAnswered > 0
      ? Math.round((profile.totalCorrect / profile.totalAnswered) * 100)
      : 0;

  const handleToggleBlock = async () => {
    if (!myUid || !profile) return;
    if (isBlocked) {
      await unblockUser(myUid, profile.uid);
      onBlockChanged?.(profile.uid, false);
      setNotice('Blokir dibuka.');
    } else {
      await blockUser(myUid, profile.uid, profile.displayName);
      onBlockChanged?.(profile.uid, true);
      setNotice('Pengguna telah diblokir.');
    }
  };

  const handleSubmitReport = async () => {
    if (!profile) return;
    await submitChatReport({
      targetType: 'profile',
      targetId: profile.uid,
      reportedUid: profile.uid,
      reportedName: profile.displayName,
      reason: reportReason,
      details: `Bio: ${profile.bio || '-'}`,
    }).catch(() => {});
    setReportOpen(false);
    setNotice('Laporan profil terkirim ke tim moderasi.');
  };

  const openSocialSafely = (key: keyof SocialLinks, rawValue: string) => {
    const check = validateExternalUrl(rawValue, key);
    if (!check.valid || !check.url) return;
    if (check.url.startsWith('http://') || check.url.startsWith('https://')) {
      setConfirmUrl({ label: SOCIAL_LABELS[key], url: check.url });
    } else {
      navigator.clipboard?.writeText(check.url).catch(() => {});
      setNotice(`${SOCIAL_LABELS[key]} disalin: ${check.url}`);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Profil Publik Pemain"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 backdrop-blur-sm p-4"
    >
      <div className="w-full max-w-lg max-h-[88vh] overflow-y-auto rounded-3xl bg-white dark:bg-slate-900 border-2 border-slate-900 dark:border-slate-700 p-5 sm:p-6 space-y-4 shadow-2xl">
        <div className="flex items-center justify-between">
          <h2 className="font-display font-extrabold text-lg text-slate-900 dark:text-white">
            Profil Publik
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {loading ? (
          <div className="py-12 flex justify-center">
            <Loader2 className="w-6 h-6 animate-spin text-[#2563EB]" />
          </div>
        ) : !profile ? (
          <div className="py-8 text-center text-sm text-slate-500">
            Profil pemain ini belum lengkap atau tidak ditemukan.
          </div>
        ) : !canViewFull ? (
          <div className="py-8 text-center space-y-3">
            <Lock className="w-10 h-10 mx-auto text-slate-400" />
            <p className="font-display font-bold text-slate-900 dark:text-white">
              {profile.displayName} (@{profile.username})
            </p>
            <p className="text-xs text-slate-500">
              {profile.profilePrivacy === 'friends'
                ? 'Profil ini hanya terbuka untuk teman.'
                : 'Profil ini bersifat privat.'}
            </p>
            {!isMe && !isFriend && onAddFriend && (
              <button
                type="button"
                onClick={() => onAddFriend(profile)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#2563EB] text-white text-xs font-bold cursor-pointer"
              >
                <UserPlus className="w-4 h-4" /> Tambah Teman
              </button>
            )}
          </div>
        ) : (
          <>
            {(() => {
              const targetApp = resolvePlayerAppearance({
                uid: profile.uid,
                isMe,
                appearanceMap,
                localUserUid: myUid,
              });
              const profCls = getPlayerProfileThemeClass(targetApp, adminCosmetics);
              const darkProf = isDarkPlayerProfileTheme(targetApp, adminCosmetics);
              return (
                <div
                  className={`flex items-center gap-4 rounded-2xl p-4 ${
                    profCls ? `${profCls} border border-black/10 dark:border-white/10` : 'bg-slate-50/70 dark:bg-slate-800/50'
                  }`}
                >
                  <FramedAvatar
                    avatarId={profile.avatarId}
                    photoUrl={profile.visibility?.photo !== false ? photo : null}
                    size="xl"
                    online={profile.visibility?.onlineStatus !== false ? profile.isOnline : undefined}
                    appearance={targetApp}
                    adminCosmetics={adminCosmetics}
                  />
                  <div className="min-w-0 flex-1">
                    <p
                      className={`font-display font-extrabold text-xl flex flex-wrap items-center gap-1.5 ${
                        darkProf ? 'text-white' : 'text-slate-900 dark:text-white'
                      }`}
                    >
                      <PlayerStyledName name={profile.displayName} appearance={targetApp} className="truncate" />
                      <PlayerCustomTitleBadge appearance={targetApp} />
                      <PlayerChatBadge appearance={targetApp} adminCosmetics={adminCosmetics} />
                      <PlayerTitleBadge uid={profile.uid} />
                    </p>
                    <p className={`text-xs font-bold ${darkProf ? 'text-sky-300' : 'text-[#2563EB]'}`}>
                      @{profile.username}
                    </p>
                    <p className={`text-xs mt-0.5 ${darkProf ? 'text-slate-200' : 'text-slate-500'}`}>
                      Level {profile.level} · {profile.xp.toLocaleString('id-ID')} XP
                    </p>
                    {targetApp?.activityStatus && (
                      <p className={`text-[11px] font-bold mt-0.5 ${darkProf ? 'text-amber-300' : 'text-indigo-700'}`}>
                        {targetApp.activityStatus}
                      </p>
                    )}
                    {profile.visibility?.bio !== false && profile.bio && (
                      <p className={`text-xs mt-2 ${darkProf ? 'text-slate-100' : 'text-slate-700 dark:text-slate-200'}`}>
                        {profile.bio}
                      </p>
                    )}
                    {targetApp?.medals && targetApp.medals.length > 0 && (
                      <div className="mt-2">
                        <TournamentMedalsShelf medals={targetApp.medals} compact />
                      </div>
                    )}
                  </div>
                </div>
              );
            })()}

            {!isMe && (
              <div className="flex flex-wrap gap-2">
                {isFriend ? (
                  <button
                    type="button"
                    onClick={() => onRemoveFriend?.(profile.uid)}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-bold cursor-pointer"
                  >
                    <UserMinus className="w-3.5 h-3.5" /> Hapus Teman
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => onAddFriend?.(profile)}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#2563EB] text-white text-xs font-bold cursor-pointer"
                  >
                    <UserPlus className="w-3.5 h-3.5" /> Add Friend
                  </button>
                )}
                {profile.messagePrivacy !== 'nobody' && onOpenMessage && (
                  <button
                    type="button"
                    onClick={() => onOpenMessage(profile)}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#FACC15] text-[#111827] border border-[#111827] text-xs font-extrabold cursor-pointer"
                  >
                    <MessageCircle className="w-3.5 h-3.5" /> Message
                  </button>
                )}
                {profile.allowIncomingCalls && onStartVoiceCall && (
                  <button
                    type="button"
                    onClick={() => onStartVoiceCall(profile)}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-500 text-white text-xs font-bold cursor-pointer"
                  >
                    <Phone className="w-3.5 h-3.5" /> Call
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleToggleBlock}
                  className="inline-flex items-center gap-1 px-2.5 py-2 rounded-xl bg-rose-50 dark:bg-rose-950/60 text-rose-600 text-xs font-bold cursor-pointer"
                >
                  <Ban className="w-3.5 h-3.5" /> {isBlocked ? 'Unblock' : 'Block'}
                </button>
                <button
                  type="button"
                  onClick={() => setReportOpen((v) => !v)}
                  className="inline-flex items-center gap-1 px-2.5 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 text-xs font-bold cursor-pointer"
                >
                  <Flag className="w-3.5 h-3.5" /> Report
                </button>
              </div>
            )}

            {profile.visibility?.stats !== false && (
              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="rounded-2xl bg-slate-50 dark:bg-slate-800 p-2.5">
                  <p className="text-[10px] font-bold text-slate-500">Permainan</p>
                  <p className="font-display font-extrabold text-base text-slate-900 dark:text-white">
                    {profile.gamesPlayed}
                  </p>
                </div>
                <div className="rounded-2xl bg-slate-50 dark:bg-slate-800 p-2.5">
                  <p className="text-[10px] font-bold text-slate-500">Akurasi</p>
                  <p className="font-display font-extrabold text-base text-emerald-600">{accuracy}%</p>
                </div>
                <div className="rounded-2xl bg-slate-50 dark:bg-slate-800 p-2.5">
                  <p className="text-[10px] font-bold text-slate-500">Favorit</p>
                  <p className="font-display font-extrabold text-xs text-[#A855F7] truncate mt-1">
                    {CATEGORY_META[profile.favoriteCategory as keyof typeof CATEGORY_META]?.shortName || 'Logika'}
                  </p>
                </div>
              </div>
            )}

            {profile.visibility?.socialLinks !== false && profile.socialLinks && (
              <div className="flex flex-wrap gap-2">
                {(Object.entries(profile.socialLinks) as Array<[keyof SocialLinks, string | undefined]>)
                  .filter(([, val]) => Boolean(val))
                  .map(([key, val]) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() => openSocialSafely(key, val || '')}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-blue-50 dark:hover:bg-blue-950/40 text-xs font-bold text-slate-700 dark:text-slate-200 cursor-pointer"
                    >
                      <Globe className="w-3.5 h-3.5 text-[#2563EB]" />
                      {SOCIAL_LABELS[key]}
                      <ExternalLink className="w-3 h-3 opacity-60" />
                    </button>
                  ))}
              </div>
            )}

            {profile.unlockedAchievements?.length > 0 && (
              <div className="space-y-2">
                <p className="text-xs font-bold text-slate-500 flex items-center gap-1">
                  <Award className="w-3.5 h-3.5 text-[#FACC15]" /> Pencapaian ({profile.unlockedAchievements.length})
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {profile.unlockedAchievements.slice(0, 8).map((id) => {
                    const a = ACHIEVEMENTS.find((x) => x.id === id);
                    if (!a) return null;
                    return (
                      <span
                        key={id}
                        className="px-2.5 py-1 rounded-xl bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800 text-[11px] font-bold text-amber-800 dark:text-amber-200"
                      >
                        {a.title}
                      </span>
                    );
                  })}
                </div>
              </div>
            )}

            {reportOpen && (
              <div className="rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 p-3 space-y-2">
                <select
                  value={reportReason}
                  onChange={(e) => setReportReason(e.target.value)}
                  className="w-full rounded-xl bg-white dark:bg-slate-900 px-3 py-2 text-xs font-semibold border border-rose-200"
                >
                  <option>Profil/bio tidak pantas</option>
                  <option>Tautan media sosial berbahaya</option>
                  <option>Spam atau penipuan</option>
                  <option>Penyamaran identitas</option>
                </select>
                <button
                  type="button"
                  onClick={handleSubmitReport}
                  className="px-3 py-1.5 rounded-xl bg-rose-600 text-white text-xs font-bold cursor-pointer"
                >
                  Kirim Laporan
                </button>
              </div>
            )}

            {confirmUrl && (
              <div className="rounded-2xl bg-blue-50 dark:bg-blue-950/50 border border-blue-200 dark:border-blue-800 p-3 space-y-2">
                <p className="text-xs font-semibold text-slate-800 dark:text-slate-100 flex items-start gap-2">
                  <ShieldCheck className="w-4 h-4 text-[#2563EB] shrink-0 mt-0.5" />
                  Buka tautan eksternal {confirmUrl.label}? Pastikan kamu mempercayai alamat ini:
                </p>
                <p className="text-[11px] break-all font-mono text-slate-600 dark:text-slate-300">
                  {confirmUrl.url}
                </p>
                <div className="flex gap-2">
                  <a
                    href={confirmUrl.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => setConfirmUrl(null)}
                    className="px-3 py-1.5 rounded-xl bg-[#2563EB] text-white text-xs font-bold"
                  >
                    Lanjutkan
                  </a>
                  <button
                    type="button"
                    onClick={() => setConfirmUrl(null)}
                    className="px-3 py-1.5 rounded-xl bg-slate-200 dark:bg-slate-800 text-xs font-bold cursor-pointer"
                  >
                    Batal
                  </button>
                </div>
              </div>
            )}

            {notice && <p className="text-xs font-semibold text-emerald-600">{notice}</p>}
          </>
        )}
      </div>
    </div>
  );
};
