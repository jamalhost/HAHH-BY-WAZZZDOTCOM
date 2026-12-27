import React, { useEffect, useRef, useState } from 'react';
import { User as FirebaseUser } from 'firebase/auth';
import {
  Ban,
  ChevronUp,
  Flag,
  Gamepad2,
  Globe,
  Hash,
  LogIn,
  MessageSquare,
  Mic,
  Reply,
  Send,
  ShieldAlert,
  Trash2,
  Trophy,
  Users,
  WifiOff,
  X,
} from 'lucide-react';
import {
  AdminRole,
  GlobalChatChannel,
  GlobalChatMessage,
  MutedUserDoc,
  WordFilterEntry,
} from '../types/social';
import { PlayerProgress } from '../types';
import {
  deleteGlobalMessage,
  fetchWordFilters,
  sendGlobalMessage,
  submitChatReport,
  subscribeGlobalMessages,
} from '../lib/chatService';
import {
  blockUser,
  fetchBlockedUsers,
  fetchMyMuteStatus,
} from '../lib/socialService';
import {
  checkRateLimit,
  evaluateChatMessage,
  extractRoomInviteCode,
} from '../game/chatFilter';
import { VoicePanel } from '../components/VoicePanel';
import { usePlayerAvatars } from '../hooks/usePlayerAvatars';
import {
  FramedAvatar,
  PlayerChatBadge,
  resolvePlayerAppearance,
  usePublicAppearances,
} from '../components/PlayerCosmeticUI';

const CHANNELS: Array<{ id: GlobalChatChannel; label: string; desc: string; Icon: React.ComponentType<{ className?: string }> }> = [
  { id: 'general', label: 'General', desc: 'Ngobrol santai bareng pemain HAH?!', Icon: MessageSquare },
  { id: 'lfp', label: 'Looking For Players', desc: 'Cari teman & bagikan kode #ROOM:XXXXXX', Icon: Users },
  { id: 'quiz', label: 'Quiz Discussion', desc: 'Bahas soal absurd & plot twist favorit', Icon: Hash },
  { id: 'world', label: 'World Challenge', desc: 'Trik hafal bendera & ibu kota 195 negara', Icon: Globe },
  { id: 'tournament', label: 'Tournament', desc: 'Diskusi jadwal & bracket turnamen resmi', Icon: Trophy },
  { id: 'community', label: 'Community', desc: 'Saran fitur, event, dan mabar komunitas', Icon: Gamepad2 },
];

const QUICK_EMOJIS = ['😂', '🔥', '😮', '👏', '🤯', '🎮'];

interface CommunityPageProps {
  user: FirebaseUser | null;
  progress: PlayerProgress;
  adminRole: AdminRole;
  isOnline: boolean;
  onSignIn: () => void;
  onJoinRoomCode: (code: string) => void;
  onViewProfile: (uid: string) => void;
  onOpenMessages: () => void;
}

export const CommunityPage: React.FC<CommunityPageProps> = ({
  user,
  progress,
  adminRole,
  isOnline,
  onSignIn,
  onJoinRoomCode,
  onViewProfile,
  onOpenMessages,
}) => {
  const [channel, setChannel] = useState<GlobalChatChannel>('general');
  const [messages, setMessages] = useState<GlobalChatMessage[]>([]);
  const [pageSize, setPageSize] = useState(35);
  const [wordFilters, setWordFilters] = useState<WordFilterEntry[]>([]);
  const [blockedIds, setBlockedIds] = useState<string[]>([]);
  const [muteDoc, setMuteDoc] = useState<MutedUserDoc | null>(null);
  const [input, setInput] = useState('');
  const [replyTo, setReplyTo] = useState<GlobalChatMessage | null>(null);
  const [showVoice, setShowVoice] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const sentTimesRef = useRef<number[]>([]);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  const isMod = adminRole === 'super_admin' || adminRole === 'moderator';

  useEffect(() => {
    if (!user || !isOnline) return;
    fetchWordFilters().then(setWordFilters);
    fetchBlockedUsers(user.uid).then((list) => setBlockedIds(list.map((b) => b.blockedUid)));
    fetchMyMuteStatus(user.uid).then(setMuteDoc);
  }, [user, isOnline]);

  useEffect(() => {
    if (!user || !isOnline) {
      setMessages([]);
      return;
    }
    return subscribeGlobalMessages(channel, pageSize, setMessages);
  }, [user, isOnline, channel, pageSize]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length, channel]);

  const visibleMessages = messages.filter((m) => !blockedIds.includes(m.senderUid));
  const avatarMap = usePlayerAvatars([
    user?.uid,
    ...visibleMessages.map((m) => m.senderUid),
  ]);
  const { appearanceMap, adminCosmetics } = usePublicAppearances([
    user?.uid,
    ...visibleMessages.map((m) => m.senderUid),
  ]);
  const activeChannelMeta = CHANNELS.find((c) => c.id === channel) || CHANNELS[0];

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    if (muteDoc && muteDoc.expiresAtMs > Date.now()) {
      const mins = Math.ceil((muteDoc.expiresAtMs - Date.now()) / 60_000);
      setNotice(`Akunmu sedang dibatasi chat sementara (${mins} menit lagi). Alasan: ${muteDoc.reason}`);
      return;
    }
    const rl = checkRateLimit(sentTimesRef.current, Date.now(), {
      maxPerWindow: 4,
      windowMs: 12_000,
      minIntervalMs: 1_500,
    });
    if (!rl.allowed) {
      setNotice(`Slow mode aktif. Tunggu ${rl.retryAfterSec} detik sebelum mengirim lagi.`);
      return;
    }
    const filtered = evaluateChatMessage(input, wordFilters);
    if (!filtered.allowed) {
      setNotice(filtered.reason || 'Pesan ditolak oleh filter komunitas.');
      return;
    }
    setSending(true);
    setNotice(filtered.reason || null);
    sentTimesRef.current = [...sentTimesRef.current.slice(-10), Date.now()];
    const inviteCode = extractRoomInviteCode(filtered.cleanedText);
    const currentReply = replyTo;
    setReplyTo(null);
    setInput('');
    try {
      await sendGlobalMessage({
        channel,
        senderName: progress.displayName,
        senderAvatar: progress.avatarId,
        senderRole: adminRole,
        text: filtered.cleanedText,
        replyToId: currentReply?.id,
        replyPreview: currentReply?.text,
        roomInviteCode: inviteCode || undefined,
        censored: filtered.censored,
      });
    } catch {
      setNotice('Gagal mengirim pesan. Coba cek koneksimu.');
    } finally {
      setSending(false);
    }
  };

  const handleReport = async (m: GlobalChatMessage) => {
    await submitChatReport({
      targetType: 'global_message',
      targetId: m.id,
      contextId: m.channel,
      reportedUid: m.senderUid,
      reportedName: m.senderName,
      reason: 'Pesan melanggar aturan komunitas',
      details: m.text.slice(0, 140),
    }).catch(() => {});
    setNotice('Pesan dilaporkan ke moderator.');
  };

  const handleBlock = async (m: GlobalChatMessage) => {
    if (!user) return;
    await blockUser(user.uid, m.senderUid, m.senderName).catch(() => {});
    setBlockedIds((prev) => (prev.includes(m.senderUid) ? prev : [...prev, m.senderUid]));
    setNotice(`${m.senderName} diblokir.`);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-extrabold uppercase tracking-wider text-[#2563EB]">
            HAH?! GLOBAL
          </p>
          <h1 className="font-display font-extrabold text-2xl sm:text-3xl text-slate-900 dark:text-white">
            Chat Komunitas
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Ngobrol, bahas soal, cari teman mabar, dan gabung ke room secara langsung.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowVoice((v) => !v)}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-extrabold cursor-pointer border-2 ${
              showVoice
                ? 'bg-emerald-500 border-emerald-700 text-white'
                : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200'
            }`}
          >
            <Mic className="w-4 h-4" /> Voice Channel
          </button>
          <button
            type="button"
            onClick={onOpenMessages}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#FACC15] text-[#111827] border-2 border-[#111827] text-xs font-extrabold cursor-pointer"
          >
            <MessageSquare className="w-4 h-4" /> Pesan Pribadi
          </button>
        </div>
      </div>

      {!isOnline ? (
        <div className="rounded-3xl bg-white dark:bg-slate-900 border-2 border-slate-200 dark:border-slate-800 p-8 text-center space-y-2">
          <WifiOff className="w-10 h-10 mx-auto text-amber-500" />
          <p className="font-display font-bold text-slate-900 dark:text-white">Sedang Offline</p>
          <p className="text-xs text-slate-500">
            Chat global & voice channel membutuhkan koneksi internet.
          </p>
        </div>
      ) : !user ? (
        <div className="rounded-3xl bg-white dark:bg-slate-900 border-2 border-slate-900 dark:border-slate-700 p-8 text-center space-y-3 hah-card-shadow-soft">
          <MessageSquare className="w-10 h-10 mx-auto text-[#2563EB]" />
          <h2 className="font-display font-extrabold text-xl text-slate-900 dark:text-white">
            Masuk untuk ikut HAH?! GLOBAL
          </h2>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            Login dengan Google agar komunitas tetap aman, bebas spam, dan terhindar dari akun anonim penyalahguna.
          </p>
          <button
            type="button"
            onClick={onSignIn}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-2xl bg-[#2563EB] text-white font-bold text-sm cursor-pointer"
          >
            <LogIn className="w-4 h-4" /> Masuk dengan Google
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          {/* Channels Sidebar */}
          <div className="lg:col-span-3 flex lg:flex-col gap-2 overflow-x-auto pb-1">
            {CHANNELS.map(({ id, label, Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => {
                  setChannel(id);
                  setPageSize(35);
                }}
                className={`shrink-0 flex items-center gap-2 px-3.5 py-2.5 rounded-2xl text-left text-xs font-bold border-2 cursor-pointer transition ${
                  channel === id
                    ? 'bg-[#2563EB] border-[#111827] text-white'
                    : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200 hover:border-[#2563EB]'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{label}</span>
              </button>
            ))}
          </div>

          {/* Main Chat Column */}
          <div className="lg:col-span-9 space-y-4">
            {showVoice && (
              <VoicePanel
                roomId={`community_${channel}`}
                scope="community"
                myUid={user.uid}
                displayName={progress.displayName}
                avatarId={progress.avatarId}
                title={`Voice · ${activeChannelMeta.label}`}
              />
            )}

            <div className="rounded-3xl bg-white dark:bg-slate-900 border-2 border-slate-900 dark:border-slate-700 overflow-hidden flex flex-col h-[560px] hah-card-shadow-soft">
              <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2 bg-slate-50 dark:bg-slate-900">
                <div className="min-w-0">
                  <p className="font-display font-extrabold text-sm text-slate-900 dark:text-white flex items-center gap-1.5">
                    <activeChannelMeta.Icon className="w-4 h-4 text-[#2563EB]" />
                    {activeChannelMeta.label}
                  </p>
                  <p className="text-[11px] text-slate-500 truncate">{activeChannelMeta.desc}</p>
                </div>
                <span className="shrink-0 inline-flex items-center gap-1 text-[10px] font-bold text-slate-500 bg-white dark:bg-slate-800 px-2 py-1 rounded-lg border border-slate-200 dark:border-slate-700">
                  <ShieldAlert className="w-3 h-3 text-[#2563EB]" /> Filter & Slow Mode Aktif
                </span>
              </div>

              <div className="flex-1 overflow-y-auto p-4 space-y-3">
                {messages.length >= pageSize && (
                  <button
                    type="button"
                    onClick={() => setPageSize((s) => s + 30)}
                    className="mx-auto flex items-center gap-1 px-3 py-1 rounded-full bg-slate-100 dark:bg-slate-800 text-[11px] font-bold text-slate-600 dark:text-slate-300 cursor-pointer"
                  >
                    <ChevronUp className="w-3.5 h-3.5" /> Muat pesan lebih lama
                  </button>
                )}

                {visibleMessages.length === 0 ? (
                  <div className="py-16 text-center text-xs text-slate-400">
                    Belum ada pesan di #{activeChannelMeta.label}. Jadi yang pertama menyapa!
                  </div>
                ) : (
                  visibleMessages.map((m) => {
                    const senderApp = resolvePlayerAppearance({
                      uid: m.senderUid,
                      isMe: m.senderUid === user.uid,
                      appearanceMap,
                      localUserUid: user.uid,
                    });
                    return (
                    <div key={m.id} className="flex items-start gap-2.5 group">
                      <button
                        type="button"
                        onClick={() => onViewProfile(m.senderUid)}
                        className="cursor-pointer shrink-0"
                      >
                        <FramedAvatar
                          avatarId={m.senderAvatar}
                          photoUrl={avatarMap[m.senderUid]}
                          size="sm"
                          appearance={senderApp}
                          adminCosmetics={adminCosmetics}
                        />
                      </button>
                      <div className="min-w-0 flex-1 rounded-2xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 px-3.5 py-2">
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-1.5 min-w-0 flex-wrap">
                            <button
                              type="button"
                              onClick={() => onViewProfile(m.senderUid)}
                              className="text-xs font-extrabold text-slate-900 dark:text-white hover:underline cursor-pointer truncate"
                            >
                              {m.senderName}
                            </button>
                            <PlayerChatBadge appearance={senderApp} adminCosmetics={adminCosmetics} />
                            {m.senderRole && m.senderRole !== 'user' && (
                              <span className="text-[9px] font-extrabold uppercase px-1.5 py-0.5 rounded bg-[#FACC15] text-[#111827]">
                                {m.senderRole === 'super_admin' ? 'ADMIN' : m.senderRole === 'event_admin' ? 'EVENT' : 'MOD'}
                              </span>
                            )}
                            <span className="text-[10px] text-slate-400">
                              {new Date(m.createdAtMs).toLocaleTimeString('id-ID', {
                                hour: '2-digit',
                                minute: '2-digit',
                              })}
                            </span>
                          </div>
                          <div className="flex items-center gap-1 opacity-75 group-hover:opacity-100">
                            <button
                              type="button"
                              onClick={() => setReplyTo(m)}
                              title="Balas"
                              className="p-1 text-slate-400 hover:text-[#2563EB] cursor-pointer"
                            >
                              <Reply className="w-3 h-3" />
                            </button>
                            {m.senderUid !== user.uid && (
                              <>
                                <button
                                  type="button"
                                  onClick={() => handleReport(m)}
                                  title="Laporkan"
                                  className="p-1 text-slate-400 hover:text-rose-500 cursor-pointer"
                                >
                                  <Flag className="w-3 h-3" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleBlock(m)}
                                  title="Blokir"
                                  className="p-1 text-slate-400 hover:text-rose-600 cursor-pointer"
                                >
                                  <Ban className="w-3 h-3" />
                                </button>
                              </>
                            )}
                            {(isMod || m.senderUid === user.uid) && (
                              <button
                                type="button"
                                onClick={() => deleteGlobalMessage(m.id)}
                                title="Hapus"
                                className="p-1 text-slate-400 hover:text-rose-500 cursor-pointer"
                              >
                                <Trash2 className="w-3 h-3" />
                              </button>
                            )}
                          </div>
                        </div>

                        {m.replyPreview && (
                          <p className="text-[10px] text-slate-500 border-l-2 border-[#2563EB] pl-1.5 mt-1 truncate">
                            {m.replyPreview}
                          </p>
                        )}
                        <p className="text-xs sm:text-sm text-slate-800 dark:text-slate-100 mt-1 break-words">
                          {m.text}
                        </p>
                        {m.roomInviteCode && (
                          <button
                            type="button"
                            onClick={() => onJoinRoomCode(m.roomInviteCode!)}
                            className="mt-2 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#FACC15] text-[#111827] border border-[#111827] text-xs font-extrabold cursor-pointer"
                          >
                            <Gamepad2 className="w-3.5 h-3.5" /> Gabung Room #{m.roomInviteCode}
                          </button>
                        )}
                      </div>
                    </div>
                    );
                  })
                )}
                <div ref={bottomRef} />
              </div>

              {notice && (
                <div className="px-4 py-1.5 bg-amber-50 dark:bg-amber-950/60 border-t border-amber-200 dark:border-amber-900 text-[11px] font-semibold text-amber-800 dark:text-amber-200 flex items-center justify-between gap-2">
                  <span>{notice}</span>
                  <button type="button" onClick={() => setNotice(null)} className="cursor-pointer">
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}

              {replyTo && (
                <div className="px-4 py-1.5 bg-slate-100 dark:bg-slate-800 flex items-center justify-between text-[11px]">
                  <span className="truncate">
                    Membalas <strong>@{replyTo.senderName}</strong>: {replyTo.text}
                  </span>
                  <button type="button" onClick={() => setReplyTo(null)} className="cursor-pointer ml-2">
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}

              <div className="p-3 border-t border-slate-200 dark:border-slate-800 space-y-2">
                <div className="flex items-center gap-1.5 overflow-x-auto">
                  {QUICK_EMOJIS.map((em) => (
                    <button
                      key={em}
                      type="button"
                      onClick={() => setInput((s) => `${s}${em}`)}
                      className="px-2 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-xs cursor-pointer shrink-0"
                    >
                      {em}
                    </button>
                  ))}
                  <span className="text-[10px] text-slate-400 ml-auto whitespace-nowrap">
                    Tulis <code>#ROOM:KODE</code> untuk undangan
                  </span>
                </div>
                <form onSubmit={handleSend} className="flex items-center gap-2">
                  <input
                    type="text"
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    maxLength={400}
                    placeholder={`Kirim pesan ke #${activeChannelMeta.label}…`}
                    className="flex-1 rounded-2xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 px-4 py-2.5 text-sm outline-none focus:border-[#2563EB]"
                  />
                  <button
                    type="submit"
                    disabled={sending || !input.trim()}
                    className="inline-flex items-center justify-center w-11 h-11 rounded-2xl bg-[#2563EB] text-white cursor-pointer disabled:opacity-40 shrink-0"
                  >
                    <Send className="w-4 h-4" />
                  </button>
                </form>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
