import React, { useEffect, useMemo, useState } from 'react';
import { User as FirebaseUser } from 'firebase/auth';
import {
  Archive,
  Bell,
  Check,
  CheckCheck,
  Gamepad2,
  Inbox as InboxIcon,
  LogIn,
  Megaphone,
  MessageCircle,
  Search,
  Settings,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react';
import type { PrivateConversation } from '../types/social';
import type { PlayerProgress } from '../types';
import {
  filterInboxItems,
  isInboxItemRead,
  isInviteExpired,
  type InboxCategory,
  type InboxInviteKind,
  type InboxItemDoc,
} from '../game/ecosystemLogic';
import { getInviteKindLabel } from '../game/inviteHelper';
import {
  archiveInboxItem,
  DEFAULT_INBOX_PREFS,
  deleteInboxItemForMe,
  fetchInboxPreferences,
  markAllInboxItemsRead,
  markInboxItemRead,
  respondToInboxInvite,
  saveInboxPreferences,
  type InboxPreferencesDoc,
} from '../lib/inboxService';
import { subscribeMyConversations } from '../lib/chatService';
import { usePlayerAvatars } from '../hooks/usePlayerAvatars';
import {
  FramedAvatar,
  PlayerChatBadge,
  resolvePlayerAppearance,
  usePublicAppearances,
} from '../components/PlayerCosmeticUI';

interface InboxPageProps {
  user: FirebaseUser | null;
  progress: PlayerProgress;
  items: InboxItemDoc[];
  onSignIn: () => void;
  onOpenMessages: () => void;
  onJoinInvite: (targetCode?: string, targetRoute?: string, inviteKind?: InboxInviteKind) => void;
  onShowToast: (msg: string) => void;
}

type InboxTab = 'all' | InboxCategory | 'chat';

export const InboxPage: React.FC<InboxPageProps> = ({
  user,
  items,
  onSignIn,
  onOpenMessages,
  onJoinInvite,
  onShowToast,
}) => {
  const [tab, setTab] = useState<InboxTab>('all');
  const [search, setSearch] = useState('');
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [archivedView, setArchivedView] = useState(false);
  const [showPrefs, setShowPrefs] = useState(false);
  const [prefs, setPrefs] = useState<InboxPreferencesDoc>({
    uid: user?.uid || '',
    ...DEFAULT_INBOX_PREFS,
    updatedAtMs: 0,
  });
  const [conversations, setConversations] = useState<PrivateConversation[]>([]);
  const [busyId, setBusyId] = useState('');

  useEffect(() => {
    if (!user) return;
    fetchInboxPreferences(user.uid).then(setPrefs);
    return subscribeMyConversations(user.uid, setConversations);
  }, [user]);

  const chatUnreadTotal = useMemo(() => {
    if (!user) return 0;
    return conversations.reduce((sum, c) => sum + Number(c.unreadBy?.[user.uid] || 0), 0);
  }, [conversations, user]);

  const chatPartnerUids = useMemo(() => {
    if (!user) return [];
    return conversations
      .map((c) => c.participantUids.find((u) => u !== user.uid) || '')
      .filter(Boolean);
  }, [conversations, user]);
  const avatarMap = usePlayerAvatars(chatPartnerUids);
  const { appearanceMap, adminCosmetics } = usePublicAppearances(chatPartnerUids);

  const filteredItems = useMemo(() => {
    if (!user || tab === 'chat') return [];
    return filterInboxItems(items, user.uid, {
      tab: tab === 'all' ? 'all' : tab,
      unreadOnly,
      archived: archivedView,
      search,
    });
  }, [items, user, tab, unreadOnly, archivedView, search]);

  const filteredChats = useMemo(() => {
    if (!user) return [];
    const q = search.trim().toLowerCase();
    return conversations.filter((c) => {
      if (unreadOnly && !Number(c.unreadBy?.[user.uid] || 0)) return false;
      if (!q) return true;
      const names = Object.values(c.participantNames || {}).join(' ').toLowerCase();
      return names.includes(q) || (c.lastMessagePreview || '').toLowerCase().includes(q);
    });
  }, [conversations, user, search, unreadOnly]);

  if (!user) {
    return (
      <div className="max-w-lg mx-auto rounded-3xl bg-white dark:bg-slate-900 border-2 border-slate-900 dark:border-slate-700 p-8 text-center space-y-4">
        <InboxIcon className="w-12 h-12 mx-auto text-[#2563EB]" />
        <h1 className="font-display font-extrabold text-2xl text-slate-900 dark:text-white">
          Inbox Terpadu HAH?!
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-300">
          Masuk dengan akun Google untuk melihat notifikasi, pesan resmi admin, chat pribadi, dan undangan pertandingan.
        </p>
        <button
          type="button"
          onClick={onSignIn}
          className="inline-flex items-center gap-2 rounded-2xl bg-[#2563EB] text-white font-bold text-sm px-6 py-3 border-2 border-slate-900 cursor-pointer hover:opacity-90"
        >
          <LogIn className="w-4 h-4" /> Masuk dengan Google
        </button>
      </div>
    );
  }

  const handleTogglePush = async () => {
    const nextEnabled = !prefs.browserPushEnabled;
    if (nextEnabled && typeof window !== 'undefined' && 'Notification' in window) {
      try {
        const perm = await Notification.requestPermission();
        if (perm !== 'granted') {
          onShowToast('Izin notifikasi browser ditolak.');
          return;
        }
      } catch {
        onShowToast('Browser tidak mendukung izin notifikasi push.');
        return;
      }
    }
    const next = { ...prefs, uid: user.uid, browserPushEnabled: nextEnabled };
    setPrefs(next);
    await saveInboxPreferences(next).catch(() => {});
    onShowToast(nextEnabled ? 'Notifikasi browser diaktifkan.' : 'Notifikasi browser dimatikan.');
  };

  const handleUpdatePref = async (key: keyof Omit<InboxPreferencesDoc, 'uid' | 'updatedAtMs'>) => {
    const next = { ...prefs, uid: user.uid, [key]: !prefs[key] };
    setPrefs(next);
    await saveInboxPreferences(next).catch(() => {});
  };

  const handleMarkAllRead = async () => {
    await markAllInboxItemsRead(items, user.uid);
    onShowToast('Semua pesan ditandai sudah dibaca.');
  };

  const handleAcceptInvite = async (item: InboxItemDoc) => {
    if (isInviteExpired(item)) {
      onShowToast('Undangan sudah kedaluwarsa.');
      return;
    }
    setBusyId(item.id);
    try {
      await respondToInboxInvite(item.id, user.uid, 'accept');
      onJoinInvite(item.targetCode, item.targetRoute, item.inviteKind);
    } finally {
      setBusyId('');
    }
  };

  const handleDeclineInvite = async (item: InboxItemDoc) => {
    setBusyId(item.id);
    try {
      await respondToInboxInvite(item.id, user.uid, 'decline');
      onShowToast('Undangan ditolak.');
    } finally {
      setBusyId('');
    }
  };

  const tabs: Array<{ id: InboxTab; label: string; badge?: number; Icon: React.ComponentType<{ className?: string }> }> = [
    { id: 'all', label: 'Semua', Icon: InboxIcon },
    { id: 'notification', label: 'Notifikasi', Icon: Bell },
    { id: 'admin_message', label: 'Pesan Admin', Icon: Megaphone },
    { id: 'chat', label: 'Chat', badge: chatUnreadTotal, Icon: MessageCircle },
    { id: 'invite', label: 'Undangan', Icon: Gamepad2 },
  ];

  return (
    <div className="space-y-5">
      <header className="rounded-3xl bg-white dark:bg-slate-900 border-2 border-slate-900 dark:border-slate-700 p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-extrabold uppercase tracking-wider text-[#2563EB]">
            Pusat Komunikasi
          </p>
          <h1 className="font-display font-extrabold text-2xl sm:text-3xl text-slate-900 dark:text-white">
            Inbox HAH?!
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Notifikasi sistem, pesan resmi admin, chat pribadi terintegrasi, dan undangan game dalam satu tempat.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleMarkAllRead}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-bold cursor-pointer hover:bg-slate-200 dark:hover:bg-slate-700"
          >
            <CheckCheck className="w-4 h-4" /> Tandai Semua Dibaca
          </button>
          <button
            type="button"
            onClick={() => setArchivedView((v) => !v)}
            className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold cursor-pointer border ${
              archivedView
                ? 'bg-[#111827] text-[#FACC15] border-[#111827]'
                : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700'
            }`}
          >
            <Archive className="w-4 h-4" /> {archivedView ? 'Lihat Aktif' : 'Arsip'}
          </button>
          <button
            type="button"
            onClick={() => setShowPrefs((v) => !v)}
            aria-label="Pengaturan notifikasi"
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-bold cursor-pointer"
          >
            <Settings className="w-4 h-4" /> Pengaturan
          </button>
        </div>
      </header>

      {showPrefs && (
        <section className="rounded-3xl bg-white dark:bg-slate-900 border-2 border-slate-200 dark:border-slate-700 p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-display font-bold text-sm text-slate-900 dark:text-white">
              Preferensi Notifikasi
            </h2>
            <button type="button" onClick={() => setShowPrefs(false)} className="p-1 cursor-pointer">
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-2.5 text-xs">
            {(
              [
                ['allowNotifications', 'Notifikasi Sistem'],
                ['allowAdminMessages', 'Pesan Resmi Admin'],
                ['allowInvites', 'Undangan Duel & Party'],
                ['allowChat', 'Pemberitahuan Chat'],
              ] as const
            ).map(([k, label]) => (
              <label key={k} className="flex items-center justify-between gap-2 rounded-xl bg-slate-50 dark:bg-slate-800 px-3 py-2.5 cursor-pointer font-semibold">
                <span>{label}</span>
                <input
                  type="checkbox"
                  checked={prefs[k]}
                  onChange={() => handleUpdatePref(k)}
                  className="accent-[#2563EB] w-4 h-4"
                />
              </label>
            ))}
            <label className="flex items-center justify-between gap-2 rounded-xl bg-blue-50 dark:bg-blue-950/40 px-3 py-2.5 cursor-pointer font-semibold">
              <span>Browser Push Notification</span>
              <input
                type="checkbox"
                checked={prefs.browserPushEnabled}
                onChange={handleTogglePush}
                className="accent-[#2563EB] w-4 h-4"
              />
            </label>
          </div>
        </section>
      )}

      {/* Tabs & Filter Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {tabs.map(({ id, label, badge, Icon }) => {
            const active = tab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setTab(id)}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap cursor-pointer transition-colors ${
                  active
                    ? 'bg-[#2563EB] text-white border-2 border-slate-900'
                    : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {label}
                {badge && badge > 0 ? (
                  <span className="ml-0.5 px-1.5 py-0.5 rounded-full bg-[#FF5C8A] text-white text-[10px] font-extrabold leading-none">
                    {badge > 99 ? '99+' : badge}
                  </span>
                ) : null}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2">
          <div className="relative flex-1 md:w-56">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari pesan..."
              className="w-full pl-9 pr-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs focus:outline-none focus:border-[#2563EB]"
            />
          </div>
          <button
            type="button"
            onClick={() => setUnreadOnly((u) => !u)}
            className={`px-3 py-2 rounded-xl text-xs font-bold whitespace-nowrap cursor-pointer border ${
              unreadOnly
                ? 'bg-[#FACC15] text-[#111827] border-[#111827]'
                : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
            }`}
          >
            Belum Dibaca
          </button>
        </div>
      </div>

      {/* Chat Integration View (NO duplicate chat DB) */}
      {tab === 'chat' && (
        <section className="rounded-3xl bg-white dark:bg-slate-900 border-2 border-slate-200 dark:border-slate-700 p-5 space-y-3">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="font-display font-bold text-base text-slate-900 dark:text-white">
                Percakapan Pribadi Terintegrasi
              </h2>
              <p className="text-xs text-slate-500">
                Terhubung langsung ke sistem Pesan Pribadi (DM) HAH?! yang sudah berjalan.
              </p>
            </div>
            <button
              type="button"
              onClick={onOpenMessages}
              className="px-4 py-2 rounded-xl bg-[#2563EB] text-white text-xs font-bold cursor-pointer hover:opacity-90"
            >
              Buka Chat Lengkap
            </button>
          </div>
          {filteredChats.length === 0 ? (
            <div className="py-10 text-center text-xs text-slate-500">
              Belum ada percakapan pribadi. Mulai chat dari halaman Teman atau Profil Publik.
            </div>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {filteredChats.map((c) => {
                const otherUid = c.participantUids.find((u) => u !== user.uid) || '';
                const otherName = c.participantNames?.[otherUid] || 'Pemain HAH?!';
                const unread = Number(c.unreadBy?.[user.uid] || 0);
                const otherApp = resolvePlayerAppearance({
                  uid: otherUid,
                  appearanceMap,
                  localUserUid: user.uid,
                });
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={onOpenMessages}
                    className="w-full py-3 flex items-center justify-between gap-3 text-left hover:bg-slate-50 dark:hover:bg-slate-800/50 rounded-xl px-2 cursor-pointer"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <FramedAvatar
                        avatarId={c.participantAvatars?.[otherUid] || 'zap'}
                        photoUrl={avatarMap[otherUid]}
                        size="sm"
                        appearance={otherApp}
                        adminCosmetics={adminCosmetics}
                      />
                      <div className="min-w-0">
                        <p className="font-bold text-sm text-slate-900 dark:text-white flex items-center gap-1.5 flex-wrap">
                          <span className="truncate">{otherName}</span>
                          <PlayerChatBadge appearance={otherApp} adminCosmetics={adminCosmetics} />
                        </p>
                        <p className="text-xs text-slate-500 truncate">
                          {c.lastMessagePreview || 'Buka percakapan...'}
                        </p>
                      </div>
                    </div>
                    {unread > 0 && (
                      <span className="px-2 py-0.5 rounded-full bg-[#FF5C8A] text-white text-[11px] font-extrabold shrink-0">
                        {unread}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* Notifications / Admin Messages / Invites List */}
      {tab !== 'chat' && (
        <section className="space-y-2.5">
          {filteredItems.length === 0 ? (
            <div className="rounded-3xl bg-white dark:bg-slate-900 border-2 border-dashed border-slate-200 dark:border-slate-700 py-14 px-6 text-center space-y-2">
              <InboxIcon className="w-10 h-10 mx-auto text-slate-300 dark:text-slate-600" />
              <p className="font-display font-bold text-slate-800 dark:text-slate-100">
                {archivedView ? 'Arsip kosong' : 'Belum ada pesan di kategori ini'}
              </p>
              <p className="text-xs text-slate-500">
                Notifikasi, pengumuman admin resmi, dan undangan duel/party akan muncul otomatis di sini.
              </p>
            </div>
          ) : (
            filteredItems.map((item) => {
              const read = isInboxItemRead(item, user.uid);
              const expired = item.category === 'invite' && isInviteExpired(item);
              const accepted = item.acceptedByUids?.includes(user.uid);
              const declined = item.declinedByUids?.includes(user.uid);
              const priorityCls =
                item.priority === 'urgent'
                  ? 'bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300'
                  : item.priority === 'high'
                    ? 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300'
                    : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300';

              return (
                <article
                  key={item.id}
                  className={`rounded-2xl border-2 p-4 sm:p-5 transition-colors ${
                    read
                      ? 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800'
                      : 'bg-blue-50/70 dark:bg-blue-950/25 border-[#2563EB]'
                  }`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="space-y-1 min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-bold">
                        {item.senderOfficial && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#111827] text-[#FACC15]">
                            <ShieldCheck className="w-3 h-3" /> Resmi Admin
                          </span>
                        )}
                        <span className={`px-2 py-0.5 rounded-full uppercase ${priorityCls}`}>
                          {item.category === 'admin_message'
                            ? item.priority === 'urgent'
                              ? 'Penting'
                              : item.priority === 'high'
                                ? 'Prioritas'
                                : 'Admin'
                            : item.category === 'invite'
                              ? `Undangan ${getInviteKindLabel(item.inviteKind)}`
                              : 'Notifikasi'}
                        </span>
                        {!read && (
                          <span className="px-2 py-0.5 rounded-full bg-[#FF5C8A] text-white">
                            Baru
                          </span>
                        )}
                        <span className="text-slate-400 font-medium">
                          {new Date(item.createdAtMs).toLocaleString('id-ID', {
                            day: '2-digit',
                            month: 'short',
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </span>
                      </div>

                      <h3 className="font-display font-extrabold text-base text-slate-900 dark:text-white">
                        {item.title}
                      </h3>
                      <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                        {item.body}
                      </p>
                      <p className="text-[11px] text-slate-400 font-medium">
                        Dari: {item.senderName}
                      </p>
                      {item.attachmentUrl && /^https:\/\//i.test(item.attachmentUrl) && (
                        <a
                          href={item.attachmentUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-block text-xs font-bold text-[#2563EB] underline mt-1"
                        >
                          Lihat Lampiran
                        </a>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      {!read && (
                        <button
                          type="button"
                          onClick={() => markInboxItemRead(item.id, user.uid)}
                          title="Tandai dibaca"
                          aria-label="Tandai dibaca"
                          className="p-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 cursor-pointer"
                        >
                          <Check className="w-4 h-4 text-[#2563EB]" />
                        </button>
                      )}
                      {!archivedView && (
                        <button
                          type="button"
                          onClick={() => archiveInboxItem(item.id, user.uid)}
                          title="Arsipkan"
                          aria-label="Arsipkan"
                          className="p-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 cursor-pointer"
                        >
                          <Archive className="w-4 h-4 text-slate-500" />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => deleteInboxItemForMe(item.id, user.uid)}
                        title="Hapus"
                        aria-label="Hapus"
                        className="p-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-rose-50 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4 text-rose-500" />
                      </button>
                    </div>
                  </div>

                  {item.category === 'invite' && (
                    <div className="mt-3 pt-3 border-t border-slate-200 dark:border-slate-700 flex flex-wrap items-center justify-between gap-2">
                      {accepted ? (
                        <span className="text-xs font-bold text-emerald-600">
                          Undangan sudah diterima
                        </span>
                      ) : declined ? (
                        <span className="text-xs font-bold text-slate-500">Undangan ditolak</span>
                      ) : expired ? (
                        <span className="text-xs font-bold text-rose-500">
                          Undangan telah kedaluwarsa
                        </span>
                      ) : (
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            disabled={busyId === item.id}
                            onClick={() => handleAcceptInvite(item)}
                            className="px-4 py-1.5 rounded-xl bg-[#2563EB] text-white text-xs font-bold cursor-pointer disabled:opacity-50"
                          >
                            Terima & Gabung
                          </button>
                          <button
                            type="button"
                            disabled={busyId === item.id}
                            onClick={() => handleDeclineInvite(item)}
                            className="px-4 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-bold cursor-pointer disabled:opacity-50"
                          >
                            Tolak
                          </button>
                        </div>
                      )}
                      {item.targetCode && (
                        <span className="text-[11px] font-mono font-bold text-slate-500">
                          Kode: {item.targetCode}
                        </span>
                      )}
                    </div>
                  )}
                </article>
              );
            })
          )}
        </section>
      )}
    </div>
  );
};
