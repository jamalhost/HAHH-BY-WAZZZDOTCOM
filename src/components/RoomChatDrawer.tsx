import React, { useEffect, useRef, useState } from 'react';
import {
  Flag,
  Megaphone,
  MessageCircle,
  Mic,
  Reply,
  Send,
  ShieldAlert,
  Trash2,
  X,
} from 'lucide-react';
import { RoomChatMessage, WordFilterEntry } from '../types/social';
import {
  deleteRoomMessage,
  sendRoomMessage,
  submitChatReport,
  subscribeRoomMessages,
  toggleRoomReaction,
} from '../lib/chatService';
import { checkRateLimit, evaluateChatMessage } from '../game/chatFilter';
import { VoicePanel } from './VoicePanel';
import { AvatarBadge } from './AvatarBadge';
import { PlayerTitleBadge } from './PlayerTitleBadge';
import { usePlayerAvatars } from '../hooks/usePlayerAvatars';
import {
  FramedAvatar,
  PlayerChatBadge,
  resolvePlayerAppearance,
  usePublicAppearances,
} from './PlayerCosmeticUI';

const QUICK_EMOJIS = ['😂', '🔥', '😮', '👏', '💀'];

interface RoomChatDrawerProps {
  open: boolean;
  onClose: () => void;
  roomCode: string;
  myUid: string;
  myName: string;
  myAvatar: string;
  isHost: boolean;
  chatEnabled: boolean;
  wordFilters: WordFilterEntry[];
  onToggleChatEnabled?: (enabled: boolean) => void;
}

export const RoomChatDrawer: React.FC<RoomChatDrawerProps> = ({
  open,
  onClose,
  roomCode,
  myUid,
  myName,
  myAvatar,
  isHost,
  chatEnabled,
  wordFilters,
  onToggleChatEnabled,
}) => {
  const [tab, setTab] = useState<'chat' | 'voice'>('chat');
  const [messages, setMessages] = useState<RoomChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [asAnnouncement, setAsAnnouncement] = useState(false);
  const [replyTo, setReplyTo] = useState<RoomChatMessage | null>(null);
  const [mutedLocally, setMutedLocally] = useState<string[]>([]);
  const [notice, setNotice] = useState<string | null>(null);
  const sentTimesRef = useRef<number[]>([]);
  const bottomRef = useRef<HTMLDivElement | null>(null);
  const avatarMap = usePlayerAvatars(messages.map((m) => m.senderUid));
  const { appearanceMap, adminCosmetics } = usePublicAppearances([
    myUid,
    ...messages.map((m) => m.senderUid),
  ]);

  useEffect(() => {
    if (!roomCode) return;
    return subscribeRoomMessages(roomCode, setMessages);
  }, [roomCode]);

  useEffect(() => {
    if (open && tab === 'chat') {
      bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages.length, open, tab]);

  if (!open) return null;

  const visibleMessages = messages.filter((m) => !mutedLocally.includes(m.senderUid));

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatEnabled && !isHost) {
      setNotice('Host sedang menonaktifkan chat sementara.');
      return;
    }
    const rl = checkRateLimit(sentTimesRef.current, Date.now());
    if (!rl.allowed) {
      setNotice(`Terlalu cepat! Tunggu ${rl.retryAfterSec} detik lagi.`);
      return;
    }
    const check = evaluateChatMessage(input, wordFilters);
    if (!check.allowed) {
      setNotice(check.reason || 'Pesan diblokir oleh filter.');
      return;
    }
    setNotice(check.reason || null);
    sentTimesRef.current = [...sentTimesRef.current.slice(-8), Date.now()];
    const textToSend = check.cleanedText;
    setInput('');
    const currentReply = replyTo;
    setReplyTo(null);
    await sendRoomMessage(roomCode, {
      senderName: myName,
      senderAvatar: myAvatar,
      text: textToSend,
      isAnnouncement: isHost && asAnnouncement,
      replyToId: currentReply?.id,
      replyPreview: currentReply?.text,
      censored: check.censored,
    }).catch(() => setNotice('Gagal mengirim pesan room.'));
    setAsAnnouncement(false);
  };

  const handleReport = async (m: RoomChatMessage) => {
    await submitChatReport({
      targetType: 'room_message',
      targetId: m.id,
      contextId: roomCode,
      reportedUid: m.senderUid,
      reportedName: m.senderName,
      reason: 'Pesan tidak pantas di room',
      details: m.text.slice(0, 140),
    }).catch(() => {});
    setNotice('Pesan dilaporkan ke moderator.');
  };

  return (
    <div className="fixed inset-x-0 bottom-0 sm:inset-auto sm:right-4 sm:bottom-4 z-40 sm:w-96 max-h-[78vh] flex flex-col rounded-t-3xl sm:rounded-3xl bg-white dark:bg-slate-900 border-2 border-slate-900 dark:border-slate-700 shadow-2xl overflow-hidden">
      <div className="flex items-center justify-between px-4 py-3 bg-[#111827] text-white">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setTab('chat')}
            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold cursor-pointer ${
              tab === 'chat' ? 'bg-[#FACC15] text-[#111827]' : 'bg-white/10 text-white'
            }`}
          >
            <MessageCircle className="w-3.5 h-3.5" /> Chat
          </button>
          <button
            type="button"
            onClick={() => setTab('voice')}
            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold cursor-pointer ${
              tab === 'voice' ? 'bg-emerald-400 text-[#111827]' : 'bg-white/10 text-white'
            }`}
          >
            <Mic className="w-3.5 h-3.5" /> Voice
          </button>
        </div>
        <div className="flex items-center gap-2">
          {isHost && onToggleChatEnabled && (
            <button
              type="button"
              onClick={() => onToggleChatEnabled(!chatEnabled)}
              className="text-[10px] font-bold px-2 py-1 rounded-lg bg-white/15 cursor-pointer"
            >
              {chatEnabled ? 'Chat ON' : 'Chat OFF'}
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup chat room"
            className="p-1 rounded-lg hover:bg-white/15 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {tab === 'voice' ? (
        <div className="p-3 overflow-y-auto">
          <VoicePanel
            roomId={`room_${roomCode}`}
            scope="room"
            myUid={myUid}
            displayName={myName}
            avatarId={myAvatar}
            title={`Voice Room #${roomCode}`}
            compact
          />
        </div>
      ) : (
        <>
          <div className="flex-1 overflow-y-auto p-3 space-y-2 min-h-[200px] max-h-[45vh]">
            {visibleMessages.length === 0 ? (
              <p className="text-center text-xs text-slate-400 py-8">
                Belum ada obrolan di room ini. Sapa temanmu dulu!
              </p>
            ) : (
              visibleMessages.map((m) => (
                <div
                  key={m.id}
                  className={`rounded-2xl p-2.5 text-xs border ${
                    m.isAnnouncement
                      ? 'bg-amber-50 dark:bg-amber-950/50 border-[#FACC15]'
                      : m.isSystem
                        ? 'bg-slate-100 dark:bg-slate-800/60 border-transparent text-slate-500 italic'
                        : 'bg-slate-50 dark:bg-slate-800/70 border-slate-200 dark:border-slate-700'
                  }`}
                >
                  {!m.isSystem && (
                    <div className="flex items-center justify-between gap-2 mb-0.5">
                      <span className="font-extrabold text-slate-900 dark:text-white flex items-center gap-1.5 min-w-0 flex-wrap">
                        {(() => {
                          const app = resolvePlayerAppearance({
                            uid: m.senderUid,
                            isMe: m.senderUid === myUid,
                            appearanceMap,
                            localUserUid: myUid,
                          });
                          return (
                            <>
                              <FramedAvatar
                                avatarId={m.senderAvatar || 'petir'}
                                photoUrl={avatarMap[m.senderUid]}
                                size="xs"
                                appearance={app}
                                adminCosmetics={adminCosmetics}
                              />
                              {m.isAnnouncement && <Megaphone className="w-3 h-3 text-amber-500 shrink-0" />}
                              <span className="truncate">{m.senderName}</span>
                              <PlayerChatBadge appearance={app} adminCosmetics={adminCosmetics} />
                            </>
                          );
                        })()}
                        <PlayerTitleBadge uid={m.senderUid} className="text-[9px] py-0.5 px-1" />
                      </span>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => setReplyTo(m)}
                          aria-label="Balas pesan"
                          className="p-0.5 text-slate-400 hover:text-[#2563EB] cursor-pointer"
                        >
                          <Reply className="w-3 h-3" />
                        </button>
                        {m.senderUid !== myUid && (
                          <>
                            <button
                              type="button"
                              onClick={() =>
                                setMutedLocally((prev) =>
                                  prev.includes(m.senderUid) ? prev : [...prev, m.senderUid]
                                )
                              }
                              aria-label="Mute pengirim"
                              title="Mute pengguna di tampilanmu"
                              className="p-0.5 text-slate-400 hover:text-amber-500 cursor-pointer"
                            >
                              <ShieldAlert className="w-3 h-3" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleReport(m)}
                              aria-label="Laporkan pesan"
                              className="p-0.5 text-slate-400 hover:text-rose-500 cursor-pointer"
                            >
                              <Flag className="w-3 h-3" />
                            </button>
                          </>
                        )}
                        {(isHost || m.senderUid === myUid) && (
                          <button
                            type="button"
                            onClick={() => deleteRoomMessage(roomCode, m.id)}
                            aria-label="Hapus pesan"
                            className="p-0.5 text-slate-400 hover:text-rose-500 cursor-pointer"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        )}
                      </div>
                    </div>
                  )}
                  {m.replyPreview && (
                    <p className="text-[10px] text-slate-500 border-l-2 border-[#2563EB] pl-1.5 mb-1 truncate">
                      {m.replyPreview}
                    </p>
                  )}
                  <p className="text-slate-800 dark:text-slate-100 break-words">{m.text}</p>
                  {!m.isSystem && (
                    <div className="flex flex-wrap items-center gap-1 mt-1.5">
                      {QUICK_EMOJIS.map((em) => {
                        const count = m.reactions?.[em]?.length || 0;
                        const active = m.reactions?.[em]?.includes(myUid);
                        return (
                          <button
                            key={em}
                            type="button"
                            onClick={() => toggleRoomReaction(roomCode, m.id, em, m.reactions || {})}
                            className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold cursor-pointer border ${
                              active
                                ? 'bg-blue-100 dark:bg-blue-900/50 border-[#2563EB]'
                                : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 opacity-75 hover:opacity-100'
                            }`}
                          >
                            {em} {count > 0 ? count : ''}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              ))
            )}
            <div ref={bottomRef} />
          </div>

          {notice && (
            <div className="px-3 py-1 bg-amber-50 dark:bg-amber-950/60 text-[11px] font-semibold text-amber-800 dark:text-amber-200">
              {notice}
            </div>
          )}

          {replyTo && (
            <div className="px-3 py-1.5 bg-slate-100 dark:bg-slate-800 flex items-center justify-between text-[11px]">
              <span className="truncate text-slate-600 dark:text-slate-300">
                Membalas <strong>{replyTo.senderName}</strong>: {replyTo.text}
              </span>
              <button type="button" onClick={() => setReplyTo(null)} className="cursor-pointer ml-2">
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          <form onSubmit={handleSend} className="p-2.5 border-t border-slate-200 dark:border-slate-700 flex items-center gap-2">
            {isHost && (
              <button
                type="button"
                title="Kirim sebagai pengumuman host"
                onClick={() => setAsAnnouncement((v) => !v)}
                className={`p-2 rounded-xl border cursor-pointer ${
                  asAnnouncement
                    ? 'bg-[#FACC15] border-[#111827] text-[#111827]'
                    : 'bg-slate-100 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-500'
                }`}
              >
                <Megaphone className="w-4 h-4" />
              </button>
            )}
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              maxLength={300}
              placeholder={chatEnabled || isHost ? 'Tulis pesan room…' : 'Chat dinonaktifkan host'}
              disabled={!chatEnabled && !isHost}
              className="flex-1 rounded-xl bg-slate-100 dark:bg-slate-800 px-3 py-2 text-xs text-slate-900 dark:text-white outline-none border border-transparent focus:border-[#2563EB]"
            />
            <button
              type="submit"
              disabled={(!chatEnabled && !isHost) || !input.trim()}
              aria-label="Kirim"
              className="p-2 rounded-xl bg-[#2563EB] text-white cursor-pointer disabled:opacity-40"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </>
      )}
    </div>
  );
};
