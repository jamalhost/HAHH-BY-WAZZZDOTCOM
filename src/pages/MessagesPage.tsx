import React, { useEffect, useRef, useState } from 'react';
import { User as FirebaseUser } from 'firebase/auth';
import {
  Ban,
  Check,
  CheckCheck,
  Edit3,
  Flag,
  ImagePlus,
  Lock,
  LogIn,
  MessageCircle,
  Phone,
  Reply,
  Search,
  Send,
  Trash2,
  X,
} from 'lucide-react';
import {
  ExtendedUserProfile,
  MessagePrivacy,
  PrivateConversation,
  PrivateMessage,
} from '../types/social';
import { PlayerProgress } from '../types';
import {
  editPrivateMessage,
  ensurePrivateConversation,
  hidePrivateMessageForSelf,
  markConversationRead,
  sendPrivateMessage,
  submitChatReport,
  subscribeMyConversations,
  subscribePrivateMessages,
} from '../lib/chatService';
import {
  blockUser,
  fetchBlockedUsers,
  fetchExtendedProfile,
  searchProfiles,
  upsertExtendedProfile,
} from '../lib/socialService';
import { compressChatPhoto } from '../lib/imageUtils';
import { checkRateLimit } from '../game/chatFilter';
import { usePlayerAvatars } from '../hooks/usePlayerAvatars';
import {
  FramedAvatar,
  getPlayerProfileThemeClass,
  isDarkPlayerProfileTheme,
  PlayerChatBadge,
  resolvePlayerAppearance,
  usePublicAppearances,
} from '../components/PlayerCosmeticUI';

const EDIT_WINDOW_MS = 5 * 60 * 1000;
const QUICK_EMOJIS = ['😂', '🔥', '👍', '❤️', '🙏', '🎮'];

interface MessagesPageProps {
  user: FirebaseUser | null;
  progress: PlayerProgress;
  myExtendedProfile: ExtendedUserProfile | null;
  initialTargetProfile?: ExtendedUserProfile | null;
  onSignIn: () => void;
  onStartVoiceCall: (otherUid: string, otherName: string, otherAvatar: string) => void;
  onViewProfile: (uid: string) => void;
  onProfileUpdated: (next: ExtendedUserProfile) => void;
}

export const MessagesPage: React.FC<MessagesPageProps> = ({
  user,
  progress,
  myExtendedProfile,
  initialTargetProfile,
  onSignIn,
  onStartVoiceCall,
  onViewProfile,
  onProfileUpdated,
}) => {
  const [conversations, setConversations] = useState<PrivateConversation[]>([]);
  const [activeConvId, setActiveConvId] = useState<string | null>(null);
  const [messages, setMessages] = useState<PrivateMessage[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [searchResults, setSearchResults] = useState<ExtendedUserProfile[]>([]);
  const [blockedIds, setBlockedIds] = useState<string[]>([]);
  const [input, setInput] = useState('');
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [replyTo, setReplyTo] = useState<PrivateMessage | null>(null);
  const [editingMsg, setEditingMsg] = useState<PrivateMessage | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const fileRef = useRef<HTMLInputElement | null>(null);
  const sentTimesRef = useRef<number[]>([]);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!user) return;
    fetchBlockedUsers(user.uid).then((list) => setBlockedIds(list.map((b) => b.blockedUid)));
    return subscribeMyConversations(user.uid, setConversations);
  }, [user]);

  useEffect(() => {
    if (!user || !initialTargetProfile || initialTargetProfile.uid === user.uid) return;
    ensurePrivateConversation(
      user.uid,
      progress.displayName,
      progress.avatarId,
      initialTargetProfile.uid,
      initialTargetProfile.displayName,
      initialTargetProfile.avatarId
    ).then(setActiveConvId);
  }, [user, initialTargetProfile, progress.displayName, progress.avatarId]);

  useEffect(() => {
    if (!activeConvId) {
      setMessages([]);
      return;
    }
    return subscribePrivateMessages(activeConvId, 60, (list) => {
      setMessages(list);
      if (user) {
        markConversationRead(activeConvId, user.uid, list);
      }
    });
  }, [activeConvId, user]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length, activeConvId]);

  useEffect(() => {
    if (!user || !searchTerm.trim()) {
      setSearchResults([]);
      return;
    }
    const timer = window.setTimeout(() => {
      searchProfiles(searchTerm, 10).then((res) =>
        setSearchResults(res.filter((p) => p.uid !== user.uid && !blockedIds.includes(p.uid)))
      );
    }, 280);
    return () => window.clearTimeout(timer);
  }, [searchTerm, user, blockedIds]);

  const activeConv = conversations.find((c) => c.id === activeConvId) || null;
  const otherUid =
    activeConv && user ? activeConv.participantUids.find((u) => u !== user.uid) || '' : '';
  const otherName = (activeConv && otherUid && activeConv.participantNames?.[otherUid]) || 'Pemain';
  const otherAvatar = (activeConv && otherUid && activeConv.participantAvatars?.[otherUid]) || 'zap';
  const myAvatarId = progress.avatarId || 'zap';

  const avatarUids = React.useMemo(() => {
    const out: string[] = [];
    if (user?.uid) out.push(user.uid);
    if (otherUid) out.push(otherUid);
    for (const c of conversations) {
      for (const uid of c.participantUids || []) {
        if (uid) out.push(uid);
      }
    }
    for (const p of searchResults) {
      if (p.uid) out.push(p.uid);
    }
    return out;
  }, [user?.uid, otherUid, conversations, searchResults]);
  const avatarMap = usePlayerAvatars(avatarUids);
  const { appearanceMap, adminCosmetics } = usePublicAppearances(avatarUids);
  const otherApp = resolvePlayerAppearance({
    uid: otherUid,
    appearanceMap,
    localUserUid: user?.uid,
  });
  const otherProfCls = getPlayerProfileThemeClass(otherApp, adminCosmetics);
  const otherDarkProf = isDarkPlayerProfileTheme(otherApp, adminCosmetics);
  const myApp = resolvePlayerAppearance({
    uid: user?.uid,
    isMe: true,
    appearanceMap,
    localUserUid: user?.uid,
  });

  const handleStartConversation = async (target: ExtendedUserProfile) => {
    if (!user) return;
    if (target.messagePrivacy === 'nobody') {
      setNotice(`${target.displayName} menonaktifkan pesan pribadi.`);
      return;
    }
    const id = await ensurePrivateConversation(
      user.uid,
      progress.displayName,
      progress.avatarId,
      target.uid,
      target.displayName,
      target.avatarId
    );
    setActiveConvId(id);
    setSearchTerm('');
    setSearchResults([]);
  };

  const handlePickPhoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const dataUrl = await compressChatPhoto(file, 640, 200_000);
      setPhotoPreview(dataUrl);
      setNotice(null);
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'Gagal memproses foto.');
    }
  };

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !activeConvId || !otherUid) return;
    if (blockedIds.includes(otherUid)) {
      setNotice('Buka blokir terlebih dahulu untuk mengirim pesan.');
      return;
    }

    if (editingMsg) {
      await editPrivateMessage(activeConvId, editingMsg.id, input.trim());
      setEditingMsg(null);
      setInput('');
      return;
    }

    if (!input.trim() && !photoPreview) return;
    const rl = checkRateLimit(sentTimesRef.current, Date.now(), {
      maxPerWindow: 6,
      windowMs: 10_000,
      minIntervalMs: 800,
    });
    if (!rl.allowed) {
      setNotice(`Tunggu ${rl.retryAfterSec} detik sebelum mengirim pesan lagi.`);
      return;
    }

    setSending(true);
    setNotice(null);
    sentTimesRef.current = [...sentTimesRef.current.slice(-10), Date.now()];
    const textVal = input.trim();
    const photoVal = photoPreview || undefined;
    const replyVal = replyTo;
    setInput('');
    setPhotoPreview(null);
    setReplyTo(null);

    try {
      const otherProfile = await fetchExtendedProfile(otherUid);
      if (otherProfile?.messagePrivacy === 'nobody') {
        setNotice('Penerima sedang menonaktifkan pesan pribadi.');
        return;
      }
      await sendPrivateMessage(
        activeConvId,
        otherUid,
        {
          text: textVal,
          photoDataUrl: photoVal,
          replyToId: replyVal?.id,
          replyPreview: replyVal?.text,
        },
        activeConv?.unreadBy?.[otherUid] || 0
      );
    } catch {
      setNotice('Gagal mengirim pesan pribadi.');
    } finally {
      setSending(false);
    }
  };

  const handlePrivacyChange = async (value: MessagePrivacy) => {
    if (!user || !myExtendedProfile) return;
    const updated = { ...myExtendedProfile, messagePrivacy: value };
    await upsertExtendedProfile(updated).catch(() => {});
    onProfileUpdated(updated);
    setNotice(`Privasi pesan diatur ke: ${value === 'everyone' ? 'Semua' : value === 'friends' ? 'Hanya Teman' : 'Tidak Ada'}`);
  };

  if (!user) {
    return (
      <div className="rounded-3xl bg-white dark:bg-slate-900 border-2 border-slate-900 dark:border-slate-700 p-8 text-center space-y-3 hah-card-shadow-soft">
        <Lock className="w-10 h-10 mx-auto text-[#2563EB]" />
        <h1 className="font-display font-extrabold text-2xl text-slate-900 dark:text-white">
          HAH?! MESSAGES
        </h1>
        <p className="text-xs text-slate-500 max-w-md mx-auto">
          Masuk dengan Google untuk mengirim pesan pribadi terenkripsi-akses (hanya pengirim dan penerima yang dapat membaca, termasuk admin tidak dapat membaca).
        </p>
        <button
          type="button"
          onClick={onSignIn}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-2xl bg-[#2563EB] text-white font-bold text-sm cursor-pointer"
        >
          <LogIn className="w-4 h-4" /> Masuk dengan Google
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-extrabold uppercase tracking-wider text-[#A855F7]">
            HAH?! MESSAGES
          </p>
          <h1 className="font-display font-extrabold text-2xl text-slate-900 dark:text-white">
            Pesan Pribadi
          </h1>
          <p className="text-xs text-slate-500 flex items-center gap-1">
            <Lock className="w-3.5 h-3.5 text-emerald-500" /> Privat 1-lawan-1 — tidak bisa dibaca pemain lain maupun admin.
          </p>
        </div>

        <select
          value={myExtendedProfile?.messagePrivacy || 'everyone'}
          onChange={(e) => handlePrivacyChange(e.target.value as MessagePrivacy)}
          aria-label="Siapa yang boleh mengirim pesan"
          className="rounded-xl bg-white dark:bg-slate-900 border-2 border-slate-200 dark:border-slate-700 px-3 py-2 text-xs font-bold"
        >
          <option value="everyone">Terima pesan: Semua</option>
          <option value="friends">Terima pesan: Hanya Teman</option>
          <option value="nobody">Terima pesan: Tidak Ada</option>
        </select>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-4 min-h-[540px]">
        {/* Conversation list */}
        <div className="md:col-span-4 rounded-3xl bg-white dark:bg-slate-900 border-2 border-slate-900 dark:border-slate-700 p-3 flex flex-col gap-3 hah-card-shadow-soft">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Cari username / kode teman…"
              className="w-full pl-9 pr-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-semibold outline-none border border-transparent focus:border-[#2563EB]"
            />
          </div>

          {searchResults.length > 0 && (
            <div className="rounded-2xl bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800 p-2 space-y-1">
              <p className="text-[10px] font-bold text-[#2563EB] px-1">Hasil Pencarian</p>
              {searchResults.map((p) => {
                const pApp = resolvePlayerAppearance({
                  uid: p.uid,
                  appearanceMap,
                  localUserUid: user.uid,
                });
                return (
                <button
                  key={p.uid}
                  type="button"
                  onClick={() => handleStartConversation(p)}
                  className="w-full flex items-center gap-2 p-2 rounded-xl hover:bg-white dark:hover:bg-slate-800 text-left cursor-pointer"
                >
                  <FramedAvatar
                    avatarId={p.avatarId}
                    photoUrl={avatarMap[p.uid]}
                    size="sm"
                    appearance={pApp}
                    adminCosmetics={adminCosmetics}
                  />
                  <div className="min-w-0">
                    <p className="text-xs font-bold flex items-center gap-1 flex-wrap">
                      <span className="truncate">{p.displayName}</span>
                      <PlayerChatBadge appearance={pApp} adminCosmetics={adminCosmetics} />
                    </p>
                    <p className="text-[10px] text-slate-500">@{p.username}</p>
                  </div>
                </button>
                );
              })}
            </div>
          )}

          <div className="flex-1 overflow-y-auto space-y-1.5">
            {conversations.length === 0 ? (
              <div className="text-center py-10 text-xs text-slate-400 space-y-1">
                <MessageCircle className="w-8 h-8 mx-auto opacity-40" />
                <p>Belum ada percakapan.</p>
                <p>Cari username di atas untuk mulai chat!</p>
              </div>
            ) : (
              conversations.map((c) => {
                const partnerUid = c.participantUids.find((u) => u !== user.uid) || '';
                const unread = c.unreadBy?.[user.uid] || 0;
                const active = c.id === activeConvId;
                const partnerApp = resolvePlayerAppearance({
                  uid: partnerUid,
                  appearanceMap,
                  localUserUid: user.uid,
                });
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setActiveConvId(c.id)}
                    className={`w-full flex items-center gap-2.5 p-2.5 rounded-2xl text-left cursor-pointer transition border ${
                      active
                        ? 'bg-[#2563EB] text-white border-[#111827]'
                        : 'bg-slate-50 dark:bg-slate-800/60 border-transparent hover:border-slate-300'
                    }`}
                  >
                    <FramedAvatar
                      avatarId={c.participantAvatars?.[partnerUid] || 'zap'}
                      photoUrl={avatarMap[partnerUid]}
                      size="sm"
                      appearance={partnerApp}
                      adminCosmetics={adminCosmetics}
                    />
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-extrabold flex items-center gap-1 min-w-0">
                        <span className="truncate">{c.participantNames?.[partnerUid] || 'Pemain'}</span>
                        <PlayerChatBadge appearance={partnerApp} adminCosmetics={adminCosmetics} />
                      </p>
                      <p className={`text-[11px] truncate ${active ? 'text-blue-100' : 'text-slate-500'}`}>
                        {c.lastMessagePreview || 'Mulai percakapan'}
                      </p>
                    </div>
                    {unread > 0 && !active && (
                      <span className="px-2 py-0.5 rounded-full bg-[#FF5C8A] text-white text-[10px] font-extrabold">
                        {unread}
                      </span>
                    )}
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Active Chat Thread */}
        <div className="md:col-span-8 rounded-3xl bg-white dark:bg-slate-900 border-2 border-slate-900 dark:border-slate-700 overflow-hidden flex flex-col h-[540px] hah-card-shadow-soft">
          {!activeConv ? (
            <div className="flex-1 flex flex-col items-center justify-center p-6 text-center text-slate-400 space-y-2">
              <MessageCircle className="w-10 h-10 opacity-40" />
              <p className="font-display font-bold text-slate-700 dark:text-slate-300">
                Pilih percakapan atau cari teman
              </p>
            </div>
          ) : (
            <>
              <div
                className={`px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2 ${
                  otherProfCls || ''
                }`}
              >
                <button
                  type="button"
                  onClick={() => onViewProfile(otherUid)}
                  className="flex items-center gap-2.5 cursor-pointer min-w-0"
                >
                  <FramedAvatar
                    avatarId={otherAvatar}
                    photoUrl={avatarMap[otherUid]}
                    size="sm"
                    appearance={otherApp}
                    adminCosmetics={adminCosmetics}
                  />
                  <div className="text-left min-w-0">
                    <p
                      className={`font-display font-bold text-sm flex items-center gap-1.5 flex-wrap ${
                        otherDarkProf ? 'text-white' : 'text-slate-900 dark:text-white'
                      }`}
                    >
                      <span className="truncate">{otherName}</span>
                      <PlayerChatBadge appearance={otherApp} adminCosmetics={adminCosmetics} />
                    </p>
                    <p className={`text-[10px] ${otherDarkProf ? 'text-slate-200' : 'text-slate-500'}`}>
                      Lihat profil
                    </p>
                  </div>
                </button>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => onStartVoiceCall(otherUid, otherName, otherAvatar)}
                    title="Panggilan suara pribadi"
                    className="p-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 cursor-pointer"
                  >
                    <Phone className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      await submitChatReport({
                        targetType: 'private_message',
                        targetId: activeConv.id,
                        reportedUid: otherUid,
                        reportedName: otherName,
                        reason: 'Percakapan dilaporkan pengguna',
                        details: 'Laporan diajukan dari HAH?! MESSAGES (isi privat tetap dilindungi).',
                      }).catch(() => {});
                      setNotice('Laporan percakapan terkirim.');
                    }}
                    title="Laporkan percakapan"
                    className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-500 hover:text-rose-500 cursor-pointer"
                  >
                    <Flag className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      await blockUser(user.uid, otherUid, otherName).catch(() => {});
                      setBlockedIds((p) => (p.includes(otherUid) ? p : [...p, otherUid]));
                      setNotice(`${otherName} diblokir.`);
                    }}
                    title="Blokir pengguna"
                    className="p-2 rounded-xl bg-rose-50 dark:bg-rose-950/50 text-rose-500 cursor-pointer"
                  >
                    <Ban className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="flex-1 overflow-y-auto p-4 space-y-2.5">
                {messages
                  .filter((m) => !m.deletedFor?.includes(user.uid))
                  .map((m) => {
                    const mine = m.senderUid === user.uid;
                    const canEdit = mine && Date.now() - m.createdAtMs < EDIT_WINDOW_MS && Boolean(m.text);
                    const read = mine && m.readBy?.includes(otherUid);
                    return (
                      <div key={m.id} className={`flex items-end gap-2 ${mine ? 'justify-end' : 'justify-start'}`}>
                        {!mine && (
                          <button
                            type="button"
                            onClick={() => onViewProfile(otherUid)}
                            aria-label={`Lihat profil ${otherName}`}
                            className="shrink-0 cursor-pointer"
                          >
                            <FramedAvatar
                              avatarId={otherAvatar}
                              photoUrl={avatarMap[m.senderUid || otherUid]}
                              size="xs"
                              appearance={otherApp}
                              adminCosmetics={adminCosmetics}
                            />
                          </button>
                        )}
                        <div
                          className={`max-w-[76%] rounded-2xl px-3.5 py-2 text-xs sm:text-sm space-y-1 ${
                            mine
                              ? 'bg-[#2563EB] text-white'
                              : 'bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-white'
                          }`}
                        >
                          {m.replyPreview && (
                            <p className={`text-[10px] border-l-2 pl-1.5 opacity-80 truncate ${mine ? 'border-yellow-300' : 'border-[#2563EB]'}`}>
                              {m.replyPreview}
                            </p>
                          )}
                          {m.photoDataUrl && (
                            <img
                              src={m.photoDataUrl}
                              alt="Foto pesan"
                              className="rounded-xl max-h-56 object-cover border border-white/20"
                            />
                          )}
                          {m.text && <p className="break-words">{m.text}</p>}
                          <div className="flex items-center justify-end gap-1.5 text-[10px] opacity-75">
                            {m.editedAtMs && <span>diedit</span>}
                            <span>
                              {new Date(m.createdAtMs).toLocaleTimeString('id-ID', {
                                hour: '2-digit',
                                minute: '2-digit',
                              })}
                            </span>
                            {mine &&
                              (read ? (
                                <CheckCheck className="w-3.5 h-3.5 text-yellow-300" />
                              ) : (
                                <Check className="w-3.5 h-3.5" />
                              ))}
                            <button
                              type="button"
                              onClick={() => setReplyTo(m)}
                              className="cursor-pointer hover:opacity-100"
                              title="Balas"
                            >
                              <Reply className="w-3 h-3" />
                            </button>
                            {canEdit && (
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingMsg(m);
                                  setInput(m.text);
                                }}
                                className="cursor-pointer hover:opacity-100"
                                title="Edit (maks 5 menit)"
                              >
                                <Edit3 className="w-3 h-3" />
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => hidePrivateMessageForSelf(activeConv.id, m.id, user.uid)}
                              className="cursor-pointer hover:opacity-100"
                              title="Hapus dari tampilanku"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          </div>
                        </div>
                        {mine && (
                          <div className="shrink-0">
                            <FramedAvatar
                              avatarId={myAvatarId}
                              photoUrl={avatarMap[user.uid]}
                              size="xs"
                              appearance={myApp}
                              adminCosmetics={adminCosmetics}
                            />
                          </div>
                        )}
                      </div>
                    );
                  })}
                <div ref={bottomRef} />
              </div>

              {notice && (
                <div className="px-4 py-1.5 bg-amber-50 dark:bg-amber-950/60 text-[11px] font-semibold text-amber-800 dark:text-amber-200 flex items-center justify-between">
                  <span>{notice}</span>
                  <button type="button" onClick={() => setNotice(null)} className="cursor-pointer">
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}

              {(replyTo || editingMsg || photoPreview) && (
                <div className="px-4 py-2 bg-slate-100 dark:bg-slate-800 flex items-center gap-3 text-[11px]">
                  {photoPreview && (
                    <img src={photoPreview} alt="Preview" className="w-10 h-10 rounded-lg object-cover border" />
                  )}
                  <span className="truncate flex-1">
                    {editingMsg
                      ? 'Mengedit pesan…'
                      : replyTo
                        ? `Membalas: ${replyTo.text || 'Foto'}`
                        : 'Foto siap dikirim (terkompres otomatis)'}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setReplyTo(null);
                      setEditingMsg(null);
                      setPhotoPreview(null);
                    }}
                    className="cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              )}

              <div className="p-3 border-t border-slate-200 dark:border-slate-800 space-y-2">
                <div className="flex items-center gap-1">
                  {QUICK_EMOJIS.map((em) => (
                    <button
                      key={em}
                      type="button"
                      onClick={() => setInput((s) => `${s}${em}`)}
                      className="px-2 py-0.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-xs cursor-pointer"
                    >
                      {em}
                    </button>
                  ))}
                </div>
                <form onSubmit={handleSend} className="flex items-center gap-2">
                  <input
                    ref={fileRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    className="hidden"
                    onChange={handlePickPhoto}
                  />
                  <button
                    type="button"
                    onClick={() => fileRef.current?.click()}
                    title="Kirim foto (maks 5MB, otomatis dikompres)"
                    className="p-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 cursor-pointer"
                  >
                    <ImagePlus className="w-4 h-4" />
                  </button>
                  <input
                    type="text"
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    maxLength={400}
                    placeholder="Tulis pesan pribadi…"
                    className="flex-1 rounded-2xl bg-slate-100 dark:bg-slate-800 px-4 py-2.5 text-sm outline-none border border-transparent focus:border-[#2563EB]"
                  />
                  <button
                    type="submit"
                    disabled={sending || (!input.trim() && !photoPreview)}
                    className="w-10 h-10 rounded-2xl bg-[#2563EB] text-white inline-flex items-center justify-center cursor-pointer disabled:opacity-40"
                  >
                    <Send className="w-4 h-4" />
                  </button>
                </form>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
