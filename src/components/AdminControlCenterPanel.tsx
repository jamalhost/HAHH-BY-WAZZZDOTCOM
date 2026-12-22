import React, { useEffect, useMemo, useState } from 'react';
import {
  Award,
  Ban,
  Check,
  Loader2,
  Lock,
  Save,
  Search,
  Trash2,
  UserMinus,
  VolumeX,
  Wrench,
} from 'lucide-react';
import {
  AdminControlSettingsDoc,
  BannedUserDoc,
  CONTROLLABLE_MODES,
  CONTROLLABLE_PAGES,
  DEFAULT_CONTROL_SETTINGS,
  FeatureLockConfig,
  LockStatus,
  TITLE_PRESETS,
  TitleIconKey,
  UserTitleDoc,
} from '../types/adminControl';
import { ExtendedUserProfile, MutedUserDoc } from '../types/social';
import { ARCADE_GAMES } from '../arcade/registry';
import { PLAYROOM_GAMES } from '../playroom/catalog';
import {
  banUserAdmin,
  fetchAllBannedUsersAdmin,
  kickUserAdmin,
  removeUserTitleAdmin,
  saveAdminControls,
  saveUserTitleAdmin,
  subscribeAdminControls,
  subscribeAllUserTitles,
  unbanUserAdmin,
} from '../lib/adminControlService';
import {
  fetchAllMutedUsersAdmin,
  fetchAllProfilesAdmin,
  muteUserMod,
  unmuteUserMod,
} from '../lib/socialService';
import { PlayerTitleBadge } from './PlayerTitleBadge';

interface AdminControlCenterPanelProps {
  currentAdminUid?: string;
  currentAdminName?: string;
  isSuperAdmin: boolean;
  onNotice: (msg: string) => void;
}

const STATUS_OPTIONS: Array<{ value: LockStatus; label: string }> = [
  { value: 'open', label: 'Terbuka' },
  { value: 'maintenance', label: 'Maintenance' },
  { value: 'closed', label: 'Ditutup' },
];

const ICON_OPTIONS: Array<{ value: TitleIconKey; label: string }> = [
  { value: 'crown', label: 'Mahkota' },
  { value: 'shield', label: 'Perisai' },
  { value: 'star', label: 'Bintang' },
  { value: 'flame', label: 'Api' },
  { value: 'zap', label: 'Petir' },
  { value: 'sparkles', label: 'Kilau' },
  { value: 'trophy', label: 'Piala' },
  { value: 'none', label: 'Tanpa Ikon' },
];

export const AdminControlCenterPanel: React.FC<AdminControlCenterPanelProps> = ({
  currentAdminUid,
  currentAdminName = 'Admin',
  isSuperAdmin,
  onNotice,
}) => {
  const [subTab, setSubTab] = useState<'maintenance' | 'moderation' | 'titles'>('maintenance');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // Maintenance controls
  const [controls, setControls] = useState<AdminControlSettingsDoc>(DEFAULT_CONTROL_SETTINGS);

  // Players, Mutes, Bans, Titles
  const [profiles, setProfiles] = useState<ExtendedUserProfile[]>([]);
  const [mutedList, setMutedList] = useState<MutedUserDoc[]>([]);
  const [bannedList, setBannedList] = useState<BannedUserDoc[]>([]);
  const [titlesMap, setTitlesMap] = useState<Record<string, UserTitleDoc>>({});
  const [userSearch, setUserSearch] = useState('');

  // Moderation modal / inline form state
  const [modReason, setModReason] = useState('Melanggar aturan komunitas');
  const [muteMinutes, setMuteMinutes] = useState(60);
  const [banDuration, setBanDuration] = useState<'60' | '1440' | '10080' | 'permanent'>('1440');
  const [busyUid, setBusyUid] = useState('');

  // Title editor state
  const [selectedTitleUid, setSelectedTitleUid] = useState(currentAdminUid || '');
  const [titleText, setTitleText] = useState('FOUNDER');
  const [titleColor, setTitleColor] = useState('#111827');
  const [titleBg, setTitleBg] = useState('#FACC15');
  const [titleIcon, setTitleIcon] = useState<TitleIconKey>('crown');
  const [titleVisible, setTitleVisible] = useState(true);

  const loadModerationData = async () => {
    setLoading(true);
    const [profs, mutes, bans] = await Promise.all([
      fetchAllProfilesAdmin(),
      fetchAllMutedUsersAdmin(),
      fetchAllBannedUsersAdmin(),
    ]);
    setProfiles(profs);
    setMutedList(mutes);
    setBannedList(bans);
    setLoading(false);
  };

  useEffect(() => {
    const unsubControls = subscribeAdminControls((cfg) => setControls(cfg));
    const unsubTitles = subscribeAllUserTitles(setTitlesMap);
    loadModerationData();
    return () => {
      unsubControls();
      unsubTitles();
    };
  }, []);

  useEffect(() => {
    if (!selectedTitleUid) return;
    const existing = titlesMap[selectedTitleUid];
    if (existing) {
      setTitleText(existing.title);
      setTitleColor(existing.color);
      setTitleBg(existing.bgColor);
      setTitleIcon(existing.icon);
      setTitleVisible(existing.visible);
    }
  }, [selectedTitleUid]);

  const mutedByUid = useMemo(() => {
    const map: Record<string, MutedUserDoc> = {};
    for (const m of mutedList) {
      if (!m.expiresAtMs || m.expiresAtMs > Date.now()) map[m.uid] = m;
    }
    return map;
  }, [mutedList]);

  const bannedByUid = useMemo(() => {
    const map: Record<string, BannedUserDoc> = {};
    for (const b of bannedList) {
      if (b.permanent || b.expiresAtMs > Date.now()) map[b.uid] = b;
    }
    return map;
  }, [bannedList]);

  const filteredProfiles = useMemo(() => {
    const list = [...profiles];
    // Ensure current admin always appears at the top for easy self-title assignment
    if (currentAdminUid && !list.some((p) => p.uid === currentAdminUid)) {
      list.unshift({
        uid: currentAdminUid,
        username: 'admin',
        displayName: currentAdminName,
        avatarId: 'piala',
        hasCustomPhoto: false,
        bio: 'Akun Admin saat ini',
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
        friendCode: 'ADMIN',
      });
    }
    const q = userSearch.trim().toLowerCase();
    if (!q) return list;
    return list.filter(
      (p) =>
        p.displayName.toLowerCase().includes(q) ||
        p.username.toLowerCase().includes(q) ||
        p.uid.toLowerCase().includes(q) ||
        (p.friendCode || '').toLowerCase().includes(q)
    );
  }, [profiles, userSearch, currentAdminUid, currentAdminName]);

  const updateLock = (
    bucket: 'pages' | 'modes' | 'arcadeGames' | 'playroomGames',
    id: string,
    patch: Partial<FeatureLockConfig>
  ) => {
    setControls((prev) => {
      const curr = prev[bucket][id] || { status: 'open' as LockStatus, message: '' };
      return {
        ...prev,
        [bucket]: {
          ...prev[bucket],
          [id]: { ...curr, ...patch },
        },
      };
    });
  };

  const handleSaveControls = async () => {
    if (!isSuperAdmin) {
      onNotice('Hanya Super Admin yang dapat menyimpan status maintenance website.');
      return;
    }
    setSaving(true);
    try {
      await saveAdminControls(controls);
      onNotice('Pengaturan Maintenance / Tutup berhasil disimpan & aktif real-time!');
    } catch (err) {
      onNotice(err instanceof Error ? err.message : 'Gagal menyimpan pengaturan maintenance.');
    } finally {
      setSaving(false);
    }
  };

  const handleMute = async (p: ExtendedUserProfile) => {
    setBusyUid(p.uid);
    try {
      await muteUserMod(p.uid, p.displayName, modReason, muteMinutes);
      onNotice(`${p.displayName} berhasil di-mute selama ${muteMinutes} menit.`);
      await loadModerationData();
    } catch (err) {
      onNotice(err instanceof Error ? err.message : 'Gagal mute pemain.');
    } finally {
      setBusyUid('');
    }
  };

  const handleUnmute = async (p: ExtendedUserProfile) => {
    setBusyUid(p.uid);
    try {
      await unmuteUserMod(p.uid);
      onNotice(`Mute untuk ${p.displayName} dicabut.`);
      await loadModerationData();
    } catch (err) {
      onNotice(err instanceof Error ? err.message : 'Gagal unmute pemain.');
    } finally {
      setBusyUid('');
    }
  };

  const handleBan = async (p: ExtendedUserProfile) => {
    if (p.uid === currentAdminUid) {
      onNotice('Kamu tidak bisa mem-ban akunmu sendiri.');
      return;
    }
    setBusyUid(p.uid);
    try {
      const permanent = banDuration === 'permanent';
      await banUserAdmin({
        targetUid: p.uid,
        displayName: p.displayName,
        reason: modReason,
        permanent,
        durationMinutes: permanent ? 0 : Number(banDuration),
      });
      onNotice(
        permanent
          ? `${p.displayName} berhasil di-ban permanen.`
          : `${p.displayName} berhasil di-ban sementara.`
      );
      await loadModerationData();
    } catch (err) {
      onNotice(err instanceof Error ? err.message : 'Gagal mem-ban pemain.');
    } finally {
      setBusyUid('');
    }
  };

  const handleUnban = async (p: ExtendedUserProfile) => {
    setBusyUid(p.uid);
    try {
      await unbanUserAdmin(p.uid);
      onNotice(`Ban untuk ${p.displayName} dicabut.`);
      await loadModerationData();
    } catch (err) {
      onNotice(err instanceof Error ? err.message : 'Gagal mencabut ban.');
    } finally {
      setBusyUid('');
    }
  };

  const handleKick = async (p: ExtendedUserProfile) => {
    if (p.uid === currentAdminUid) {
      onNotice('Tidak perlu kick akun sendiri.');
      return;
    }
    setBusyUid(p.uid);
    try {
      await kickUserAdmin(p.uid, p.displayName, modReason);
      onNotice(`Sinyal kick langsung dikirim ke ${p.displayName}.`);
    } catch (err) {
      onNotice(err instanceof Error ? err.message : 'Gagal mengirim kick.');
    } finally {
      setBusyUid('');
    }
  };

  const handleSaveTitle = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTitleUid) {
      onNotice('Pilih pengguna terlebih dahulu.');
      return;
    }
    setSaving(true);
    try {
      await saveUserTitleAdmin({
        targetUid: selectedTitleUid,
        title: titleText,
        color: titleColor,
        bgColor: titleBg,
        icon: titleIcon,
        visible: titleVisible,
      });
      onNotice(`Title "${titleText}" berhasil diberikan!`);
    } catch (err) {
      onNotice(err instanceof Error ? err.message : 'Gagal menyimpan title.');
    } finally {
      setSaving(false);
    }
  };

  const handleRemoveTitle = async (uid: string) => {
    setSaving(true);
    try {
      await removeUserTitleAdmin(uid);
      onNotice('Title pengguna berhasil dihapus.');
    } catch (err) {
      onNotice(err instanceof Error ? err.message : 'Gagal menghapus title.');
    } finally {
      setSaving(false);
    }
  };

  const renderLockSection = (
    title: string,
    bucket: 'pages' | 'modes' | 'arcadeGames' | 'playroomGames',
    items: Array<{ id: string; label: string }>
  ) => (
    <div className="rounded-2xl bg-white dark:bg-slate-900 border-2 border-slate-200 dark:border-slate-800 p-4 space-y-3">
      <h4 className="font-display font-extrabold text-sm flex items-center gap-2">
        <Wrench className="w-4 h-4 text-[#2563EB]" />
        {title} ({items.length})
      </h4>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
        {items.map((item) => {
          const cfg = controls[bucket][item.id] || { status: 'open' as LockStatus, message: '' };
          return (
            <div
              key={item.id}
              className={`rounded-xl border p-3 space-y-2 ${
                cfg.status === 'closed'
                  ? 'border-rose-400 bg-rose-50/60 dark:bg-rose-950/30'
                  : cfg.status === 'maintenance'
                    ? 'border-amber-400 bg-amber-50/60 dark:bg-amber-950/30'
                    : 'border-slate-200 dark:border-slate-700'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-extrabold truncate">{item.label}</span>
                <select
                  value={cfg.status}
                  onChange={(e) => updateLock(bucket, item.id, { status: e.target.value as LockStatus })}
                  className="rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 px-2 py-1 text-xs font-bold"
                >
                  {STATUS_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
              {cfg.status !== 'open' && (
                <input
                  type="text"
                  value={cfg.message}
                  onChange={(e) => updateLock(bucket, item.id, { message: e.target.value })}
                  maxLength={140}
                  placeholder="Pesan opsional untuk pemain..."
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-xs"
                />
              )}
            </div>
          );
        })}
      </div>
    </div>
  );

  const selectedProfile = filteredProfiles.find((p) => p.uid === selectedTitleUid) || null;

  return (
    <div className="space-y-5">
      {/* Sub-navigation */}
      <div className="flex flex-wrap gap-2">
        {[
          { id: 'maintenance' as const, label: 'Maintenance & Tutup', Icon: Lock },
          { id: 'moderation' as const, label: 'Mute / Ban / Kick', Icon: Ban },
          { id: 'titles' as const, label: 'Custom Title (User & Admin)', Icon: Award },
        ].map(({ id, label, Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => setSubTab(id)}
            className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-extrabold border-2 cursor-pointer ${
              subTab === id
                ? 'bg-[#111827] dark:bg-[#FACC15] text-white dark:text-[#111827] border-slate-900'
                : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700'
            }`}
          >
            <Icon className="w-3.5 h-3.5" />
            {label}
          </button>
        ))}
      </div>

      {/* ================= TAB 1: MAINTENANCE / LOCKS ================= */}
      {subTab === 'maintenance' && (
        <div className="space-y-4">
          <div
            className={`rounded-2xl border-2 p-5 space-y-3 ${
              controls.website.status === 'maintenance'
                ? 'bg-rose-50 dark:bg-rose-950/40 border-rose-500'
                : 'bg-emerald-50/70 dark:bg-emerald-950/30 border-emerald-500'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="font-display font-extrabold text-lg">
                  Status Seluruh Website: {controls.website.status === 'maintenance' ? 'MAINTENANCE (TERKUNCI)' : 'BUKA NORMAL'}
                </h3>
                <p className="text-xs text-slate-600 dark:text-slate-300">
                  Saat maintenance aktif, pengunjung non-admin melihat halaman maintenance. Akun admin tetap bisa mengakses semua fitur & Dashboard Admin.
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  setControls((prev) => ({
                    ...prev,
                    website: {
                      ...prev.website,
                      status: prev.website.status === 'maintenance' ? 'open' : 'maintenance',
                    },
                  }))
                }
                className={`rounded-xl px-4 py-2 text-xs font-extrabold cursor-pointer ${
                  controls.website.status === 'maintenance'
                    ? 'bg-emerald-600 text-white'
                    : 'bg-rose-600 text-white'
                }`}
              >
                {controls.website.status === 'maintenance' ? 'Buka Kembali Website' : 'Tutup / Maintenance Website'}
              </button>
            </div>
            <input
              type="text"
              value={controls.website.message}
              onChange={(e) =>
                setControls((prev) => ({
                  ...prev,
                  website: { ...prev.website, message: e.target.value },
                }))
              }
              maxLength={240}
              placeholder="Pesan maintenance website..."
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm"
            />
          </div>

          <div className="flex justify-end sticky top-2 z-20">
            <button
              type="button"
              disabled={saving || !isSuperAdmin}
              onClick={handleSaveControls}
              className="inline-flex items-center gap-2 rounded-xl bg-[#2563EB] hover:bg-blue-700 text-white font-display font-extrabold text-sm px-5 py-2.5 shadow-lg cursor-pointer disabled:opacity-50"
            >
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
              Simpan Semua Status
            </button>
          </div>

          {renderLockSection('Halaman Website', 'pages', CONTROLLABLE_PAGES)}
          {renderLockSection('Mode Kuis & Multiplayer', 'modes', CONTROLLABLE_MODES)}
          {renderLockSection(
            'Game HAH?! Arcade',
            'arcadeGames',
            ARCADE_GAMES.map((g) => ({ id: g.id, label: g.name }))
          )}
          {renderLockSection(
            'Game HAH?! Playroom',
            'playroomGames',
            PLAYROOM_GAMES.map((g) => ({ id: g.id, label: g.name }))
          )}
        </div>
      )}

      {/* ================= TAB 2: MODERATION ================= */}
      {subTab === 'moderation' && (
        <div className="space-y-4">
          <div className="rounded-2xl bg-white dark:bg-slate-900 border-2 border-slate-200 dark:border-slate-800 p-4 grid grid-cols-1 md:grid-cols-3 gap-3">
            <label className="space-y-1 text-xs font-bold">
              <span>Alasan Mute / Ban / Kick</span>
              <input
                type="text"
                value={modReason}
                onChange={(e) => setModReason(e.target.value)}
                maxLength={200}
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-xs font-medium"
              />
            </label>
            <label className="space-y-1 text-xs font-bold">
              <span>Durasi Mute</span>
              <select
                value={muteMinutes}
                onChange={(e) => setMuteMinutes(Number(e.target.value))}
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-xs font-bold"
              >
                <option value={10}>10 Menit</option>
                <option value={60}>1 Jam</option>
                <option value={1440}>24 Jam</option>
                <option value={10080}>7 Hari</option>
              </select>
            </label>
            <label className="space-y-1 text-xs font-bold">
              <span>Durasi Ban</span>
              <select
                value={banDuration}
                onChange={(e) => setBanDuration(e.target.value as '60' | '1440' | '10080' | 'permanent')}
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-xs font-bold"
              >
                <option value="60">1 Jam</option>
                <option value="1440">24 Jam</option>
                <option value="10080">7 Hari</option>
                <option value="permanent">Permanen</option>
              </select>
            </label>
          </div>

          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={userSearch}
              onChange={(e) => setUserSearch(e.target.value)}
              placeholder="Cari nama, @username, kode teman, atau UID..."
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 pl-9 pr-3 py-2 text-sm"
            />
          </div>

          {loading ? (
            <div className="py-8 flex justify-center">
              <Loader2 className="w-6 h-6 animate-spin text-[#2563EB]" />
            </div>
          ) : (
            <div className="space-y-2 max-h-[520px] overflow-y-auto">
              {filteredProfiles.map((p) => {
                const mute = mutedByUid[p.uid];
                const ban = bannedByUid[p.uid];
                const busy = busyUid === p.uid;
                return (
                  <div
                    key={p.uid}
                    className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-3.5 flex flex-wrap items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="font-bold text-sm flex flex-wrap items-center gap-1.5">
                        <span className="truncate">{p.displayName}</span>
                        <PlayerTitleBadge title={titlesMap[p.uid]} />
                        {ban && (
                          <span className="rounded-md bg-rose-600 text-white px-1.5 py-0.5 text-[10px] font-extrabold">
                            BANNED
                          </span>
                        )}
                        {mute && (
                          <span className="rounded-md bg-amber-500 text-slate-950 px-1.5 py-0.5 text-[10px] font-extrabold">
                            MUTED
                          </span>
                        )}
                      </p>
                      <p className="text-xs text-slate-500 truncate">
                        @{p.username} · {p.friendCode} · {p.uid.slice(0, 10)}...
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      {mute ? (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => handleUnmute(p)}
                          className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 text-white text-xs font-bold px-2.5 py-1.5 cursor-pointer"
                        >
                          <Check className="w-3.5 h-3.5" />
                          Unmute
                        </button>
                      ) : (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => handleMute(p)}
                          className="inline-flex items-center gap-1 rounded-lg bg-amber-500 text-slate-950 text-xs font-bold px-2.5 py-1.5 cursor-pointer"
                        >
                          <VolumeX className="w-3.5 h-3.5" />
                          Mute
                        </button>
                      )}

                      {ban ? (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => handleUnban(p)}
                          className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 text-white text-xs font-bold px-2.5 py-1.5 cursor-pointer"
                        >
                          <Check className="w-3.5 h-3.5" />
                          Unban
                        </button>
                      ) : (
                        <button
                          type="button"
                          disabled={busy || p.uid === currentAdminUid}
                          onClick={() => handleBan(p)}
                          className="inline-flex items-center gap-1 rounded-lg bg-rose-600 text-white text-xs font-bold px-2.5 py-1.5 cursor-pointer disabled:opacity-40"
                        >
                          <Ban className="w-3.5 h-3.5" />
                          Ban
                        </button>
                      )}

                      <button
                        type="button"
                        disabled={busy || p.uid === currentAdminUid}
                        onClick={() => handleKick(p)}
                        className="inline-flex items-center gap-1 rounded-lg bg-slate-900 dark:bg-slate-700 text-white text-xs font-bold px-2.5 py-1.5 cursor-pointer disabled:opacity-40"
                      >
                        <UserMinus className="w-3.5 h-3.5" />
                        Kick
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ================= TAB 3: CUSTOM TITLES ================= */}
      {subTab === 'titles' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="rounded-2xl bg-white dark:bg-slate-900 border-2 border-slate-200 dark:border-slate-800 p-4 space-y-3">
            <h4 className="font-display font-extrabold text-sm">
              Pilih Pengguna (Termasuk Admin)
            </h4>
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={userSearch}
                onChange={(e) => setUserSearch(e.target.value)}
                placeholder="Cari pengguna..."
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 pl-9 pr-3 py-2 text-xs"
              />
            </div>
            <div className="space-y-1.5 max-h-96 overflow-y-auto">
              {filteredProfiles.map((p) => {
                const isSelf = p.uid === currentAdminUid;
                const active = selectedTitleUid === p.uid;
                return (
                  <button
                    key={p.uid}
                    type="button"
                    onClick={() => setSelectedTitleUid(p.uid)}
                    className={`w-full text-left rounded-xl border px-3 py-2.5 flex items-center justify-between gap-2 cursor-pointer ${
                      active
                        ? 'border-[#2563EB] bg-blue-50 dark:bg-blue-950/40'
                        : 'border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800'
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="font-bold text-xs flex flex-wrap items-center gap-1.5">
                        <span className="truncate">{p.displayName}</span>
                        {isSelf && (
                          <span className="rounded bg-[#FACC15] text-[#111827] px-1.5 py-0.5 text-[9px] font-extrabold">
                            ADMIN (KAMU)
                          </span>
                        )}
                      </p>
                      <p className="text-[11px] text-slate-500">@{p.username}</p>
                    </div>
                    <PlayerTitleBadge title={titlesMap[p.uid]} />
                  </button>
                );
              })}
            </div>
          </div>

          <form
            onSubmit={handleSaveTitle}
            className="rounded-2xl bg-white dark:bg-slate-900 border-2 border-slate-900 dark:border-slate-700 p-5 space-y-4 h-fit"
          >
            <div>
              <h4 className="font-display font-extrabold text-base">Editor Custom Title</h4>
              <p className="text-xs text-slate-500">
                Target:{' '}
                <strong>{selectedProfile?.displayName || 'Belum dipilih'}</strong>
              </p>
            </div>

            {/* Live Preview */}
            <div className="rounded-2xl bg-slate-100 dark:bg-slate-800 p-4 flex items-center justify-center gap-2 text-sm font-extrabold">
              <span>{selectedProfile?.displayName || 'Pemain HAH?!'}</span>
              <PlayerTitleBadge
                title={{
                  uid: selectedTitleUid || 'preview',
                  title: titleText || 'TITLE',
                  color: titleColor,
                  bgColor: titleBg,
                  icon: titleIcon,
                  visible: titleVisible,
                  updatedBy: '',
                  updatedAtMs: 0,
                }}
              />
            </div>

            {/* Quick Presets */}
            <div className="space-y-1.5">
              <p className="text-[11px] font-bold uppercase text-slate-500">Preset Cepat</p>
              <div className="flex flex-wrap gap-1.5">
                {TITLE_PRESETS.map((pr) => (
                  <button
                    key={pr.label}
                    type="button"
                    onClick={() => {
                      setTitleText(pr.title);
                      setTitleColor(pr.color);
                      setTitleBg(pr.bgColor);
                      setTitleIcon(pr.icon);
                    }}
                    className="rounded-lg px-2.5 py-1 text-[10px] font-extrabold cursor-pointer"
                    style={{ backgroundColor: pr.bgColor, color: pr.color }}
                  >
                    {pr.title}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs font-bold">
              <label className="space-y-1 sm:col-span-2">
                <span>Teks Title (maks 24 karakter)</span>
                <input
                  type="text"
                  value={titleText}
                  onChange={(e) => setTitleText(e.target.value)}
                  maxLength={24}
                  required
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 font-bold"
                />
              </label>

              <label className="space-y-1">
                <span>Ikon Title</span>
                <select
                  value={titleIcon}
                  onChange={(e) => setTitleIcon(e.target.value as TitleIconKey)}
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 font-bold"
                >
                  {ICON_OPTIONS.map((o) => (
                    <option key={o.value} value={o.value}>
                      {o.label}
                    </option>
                  ))}
                </select>
              </label>

              <label className="flex items-center gap-2 pt-5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={titleVisible}
                  onChange={(e) => setTitleVisible(e.target.checked)}
                />
                <span>Tampilkan Title</span>
              </label>

              <label className="space-y-1">
                <span>Warna Background</span>
                <input
                  type="color"
                  value={titleBg}
                  onChange={(e) => setTitleBg(e.target.value)}
                  className="w-full h-9 rounded-lg border border-slate-300 cursor-pointer"
                />
              </label>

              <label className="space-y-1">
                <span>Warna Teks</span>
                <input
                  type="color"
                  value={titleColor}
                  onChange={(e) => setTitleColor(e.target.value)}
                  className="w-full h-9 rounded-lg border border-slate-300 cursor-pointer"
                />
              </label>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="submit"
                disabled={saving || !selectedTitleUid}
                className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-[#2563EB] hover:bg-blue-700 text-white font-display font-extrabold text-sm py-2.5 cursor-pointer disabled:opacity-50"
              >
                <Save className="w-4 h-4" />
                Simpan Title
              </button>
              {titlesMap[selectedTitleUid] && (
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => handleRemoveTitle(selectedTitleUid)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 text-white text-xs font-bold px-4 py-2.5 cursor-pointer disabled:opacity-50"
                >
                  <Trash2 className="w-4 h-4" />
                  Hapus
                </button>
              )}
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
