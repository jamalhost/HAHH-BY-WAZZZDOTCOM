import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  Copy,
  Gamepad2,
  Loader2,
  Search,
  Send,
  Trophy,
  Tv,
  Users,
  X,
} from 'lucide-react';
import { fetchFriendships } from '../lib/firestoreService';
import { sendGameInviteInbox } from '../lib/inboxService';
import { searchProfiles } from '../lib/socialService';
import {
  INVITE_PRESETS,
  buildGameInvitePayload,
  buildInviteShareUrl,
  generateInviteRoomCode,
  sanitizeInviteCode,
  type InvitePresetId,
} from '../game/inviteHelper';
import { usePlayerAvatars } from '../hooks/usePlayerAvatars';
import {
  FramedAvatar,
  PlayerChatBadge,
  resolvePlayerAppearance,
  usePublicAppearances,
} from './PlayerCosmeticUI';

export interface InvitableFriend {
  uid: string;
  displayName: string;
  avatarId: string;
  username?: string;
  isOnline?: boolean;
}

interface InviteFriendModalProps {
  open: boolean;
  myUid: string;
  myDisplayName: string;
  /** Fixed mode when opened inside an existing lobby (Duel, Party, Family, Arcade, Tournament). */
  fixedPreset?: InvitePresetId;
  /** Existing room/match code when opened inside a lobby. */
  roomCode?: string;
  /** Optional custom game/tournament name (e.g., "Catur Online"). */
  labelOverride?: string;
  /** Pre-selected friend when clicking "Undang" on a specific friend card in FriendsPage. */
  preselectedFriend?: InvitableFriend | null;
  /** Optional preloaded friend list (avoids refetching if parent already loaded them). */
  knownFriends?: InvitableFriend[];
  onClose: () => void;
  onShowToast?: (msg: string) => void;
  /** Optional callback after sending an invite from FriendsPage so sender can jump straight into the room. */
  onOpenDestination?: (preset: InvitePresetId, roomCode: string) => void;
}

export const InviteFriendModal: React.FC<InviteFriendModalProps> = ({
  open,
  myUid,
  myDisplayName,
  fixedPreset,
  roomCode: fixedRoomCode,
  labelOverride,
  preselectedFriend,
  knownFriends,
  onClose,
  onShowToast,
  onOpenDestination,
}) => {
  const [selectedPreset, setSelectedPreset] = useState<InvitePresetId>(fixedPreset || 'duel');
  const [customRoomCode, setCustomRoomCode] = useState<string>('');
  const [note, setNote] = useState('');
  const [search, setSearch] = useState('');
  const [friends, setFriends] = useState<InvitableFriend[]>([]);
  const [loadingFriends, setLoadingFriends] = useState(false);
  const [sendingUid, setSendingUid] = useState<string | null>(null);
  const [sentUids, setSentUids] = useState<Record<string, boolean>>({});
  const [copiedLink, setCopiedLink] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  // Reset modal state on open
  useEffect(() => {
    if (!open) return;
    setSelectedPreset(fixedPreset || 'duel');
    setCustomRoomCode(
      fixedRoomCode ? sanitizeInviteCode(fixedRoomCode) : generateInviteRoomCode(6)
    );
    setNote('');
    setSearch('');
    setSentUids({});
    setErrorMsg('');
    setCopiedLink(false);
  }, [open, fixedPreset, fixedRoomCode]);

  // Load accepted friends when modal opens (if not provided by parent)
  useEffect(() => {
    if (!open) return;
    if (knownFriends && knownFriends.length > 0) {
      setFriends(knownFriends);
      setLoadingFriends(false);
      return;
    }
    if (!myUid) {
      setFriends(preselectedFriend ? [preselectedFriend] : []);
      return;
    }
    let cancelled = false;
    setLoadingFriends(true);
    Promise.all([
      fetchFriendships(myUid),
      searchProfiles('', 60).catch(() => []),
    ])
      .then(([list, profiles]) => {
        if (cancelled) return;
        const pMap = new Map(profiles.map((p) => [p.uid, p]));
        const mapped: InvitableFriend[] = list
          .filter((f) => f.status === 'accepted')
          .map((f) => {
            const isReq = f.requesterUid === myUid;
            const uid = isReq ? f.recipientUid : f.requesterUid;
            const ext = pMap.get(uid);
            return {
              uid,
              displayName: ext?.displayName || (isReq ? f.recipientName : f.requesterName),
              avatarId: ext?.avatarId || (isReq ? f.recipientAvatar : f.requesterAvatar),
              username: ext?.username,
              isOnline: ext?.isOnline === true,
            };
          });
        if (preselectedFriend && !mapped.some((m) => m.uid === preselectedFriend.uid)) {
          mapped.unshift(preselectedFriend);
        }
        setFriends(mapped);
      })
      .catch(() => {
        if (!cancelled) {
          setFriends(preselectedFriend ? [preselectedFriend] : []);
          setErrorMsg('Gagal memuat daftar teman. Kamu tetap bisa menyalin link undangan.');
        }
      })
      .finally(() => {
        if (!cancelled) setLoadingFriends(false);
      });
    return () => {
      cancelled = true;
    };
  }, [open, myUid, knownFriends, preselectedFriend]);

  // Escape key closes modal
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const activePresetMeta =
    INVITE_PRESETS.find((p) => p.id === selectedPreset) || INVITE_PRESETS[0];

  const effectiveCode = useMemo(() => {
    if (fixedRoomCode) return sanitizeInviteCode(fixedRoomCode);
    if (!activePresetMeta.requiresCode) return '';
    return sanitizeInviteCode(customRoomCode);
  }, [fixedRoomCode, activePresetMeta.requiresCode, customRoomCode]);

  const filteredFriends = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = preselectedFriend
      ? [preselectedFriend, ...friends.filter((f) => f.uid !== preselectedFriend.uid)]
      : friends;
    if (!q) return list;
    return list.filter(
      (f) =>
        f.displayName.toLowerCase().includes(q) ||
        (f.username || '').toLowerCase().includes(q)
    );
  }, [friends, preselectedFriend, search]);

  const friendAppearanceUids = useMemo(
    () => (open ? filteredFriends.map((f) => f.uid) : []),
    [open, filteredFriends]
  );
  const { appearanceMap, adminCosmetics } = usePublicAppearances(friendAppearanceUids);
  const avatarMap = usePlayerAvatars(friendAppearanceUids);

  if (!open) return null;

  const shareUrl =
    typeof window !== 'undefined'
      ? buildInviteShareUrl(window.location.origin, selectedPreset, effectiveCode)
      : '';

  const handleCopyShare = async () => {
    const text = effectiveCode
      ? `Ayo main ${activePresetMeta.label} bareng di HAH?! Kode room: ${effectiveCode} — ${shareUrl}`
      : `Ayo gabung ${labelOverride || activePresetMeta.label} di HAH?! ${shareUrl}`;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 2000);
      onShowToast?.('Link undangan disalin!');
    } catch {
      onShowToast?.('Gagal menyalin otomatis.');
    }
  };

  const handleSendInvite = async (friend: InvitableFriend) => {
    if (!myUid) {
      setErrorMsg('Masuk dengan akun Google terlebih dahulu untuk mengirim undangan ke Inbox.');
      return;
    }
    setSendingUid(friend.uid);
    setErrorMsg('');
    try {
      const payload = buildGameInvitePayload({
        preset: selectedPreset,
        senderName: myDisplayName,
        targetCode: effectiveCode,
        customNote: note,
        labelOverride,
      });
      await sendGameInviteInbox({
        recipientUid: friend.uid,
        senderName: myDisplayName,
        inviteKind: payload.inviteKind,
        title: payload.title,
        body: payload.body,
        targetCode: payload.targetCode,
        targetRoute: payload.targetRoute,
      });
      setSentUids((prev) => ({ ...prev, [friend.uid]: true }));
      onShowToast?.(`Undangan ${activePresetMeta.label} terkirim ke ${friend.displayName}!`);
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Gagal mengirim undangan. Pastikan akun Google sudah terverifikasi.'
      );
    } finally {
      setSendingUid(null);
    }
  };

  const sentCount = Object.values(sentUids).filter(Boolean).length;

  const getPresetIcon = (id: InvitePresetId) => {
    switch (id) {
      case 'family':
        return <Tv className="w-3.5 h-3.5" />;
      case 'party':
        return <Users className="w-3.5 h-3.5" />;
      case 'tournament':
        return <Trophy className="w-3.5 h-3.5" />;
      default:
        return <Gamepad2 className="w-3.5 h-3.5" />;
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Undang Teman Bermain"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-3 sm:p-5"
    >
      <div className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-3xl bg-white dark:bg-slate-900 border-2 border-slate-900 dark:border-slate-700 shadow-2xl p-5 sm:p-6 space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#2563EB]">
              Undangan Langsung ke Inbox
            </p>
            <h2 className="font-display font-extrabold text-xl text-slate-900 dark:text-white">
              {preselectedFriend
                ? `Undang ${preselectedFriend.displayName}`
                : `Undang Teman · ${labelOverride || activePresetMeta.label}`}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup jendela undangan"
            className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Mode selector when not locked to a specific lobby */}
        {!fixedPreset && (
          <div className="space-y-2">
            <p className="text-xs font-bold text-slate-600 dark:text-slate-300">
              Pilih Mode Permainan
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {INVITE_PRESETS.map((preset) => {
                const active = selectedPreset === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => {
                      setSelectedPreset(preset.id);
                      setSentUids({});
                    }}
                    className={`flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold text-left border-2 transition-all cursor-pointer ${
                      active
                        ? `${preset.accentClass} border-slate-900 dark:border-white`
                        : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-transparent hover:border-slate-300 dark:hover:border-slate-600'
                    }`}
                  >
                    {getPresetIcon(preset.id)}
                    <span className="truncate">{preset.label}</span>
                  </button>
                );
              })}
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              {activePresetMeta.shortDesc}
            </p>
          </div>
        )}

        {/* Room code & Share Link bar */}
        <div className="rounded-2xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 p-3.5 space-y-2.5">
          {activePresetMeta.requiresCode && (
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                  Kode Room Undangan
                </p>
                {fixedRoomCode ? (
                  <p className="font-mono font-extrabold text-xl tracking-[0.18em] text-[#2563EB] dark:text-[#FACC15]">
                    {effectiveCode}
                  </p>
                ) : (
                  <input
                    type="text"
                    value={customRoomCode}
                    maxLength={8}
                    onChange={(e) => setCustomRoomCode(sanitizeInviteCode(e.target.value))}
                    aria-label="Kode room undangan"
                    className="mt-1 w-36 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 px-2.5 py-1 font-mono font-extrabold text-base tracking-widest uppercase text-slate-900 dark:text-white"
                  />
                )}
              </div>
              {!fixedRoomCode && (
                <button
                  type="button"
                  onClick={() => setCustomRoomCode(generateInviteRoomCode(6))}
                  className="rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-600 px-3 py-1.5 text-[11px] font-bold cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-700"
                >
                  Acak Kode
                </button>
              )}
            </div>
          )}

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleCopyShare}
              className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 dark:bg-[#FACC15] text-white dark:text-[#111827] px-3.5 py-2 text-xs font-bold cursor-pointer"
            >
              {copiedLink ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              {copiedLink ? 'Link Disalin!' : 'Salin Link Undang'}
            </button>
            {onOpenDestination && sentCount > 0 && (
              <button
                type="button"
                onClick={() => {
                  onOpenDestination(selectedPreset, effectiveCode);
                  onClose();
                }}
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 text-white px-3.5 py-2 text-xs font-bold cursor-pointer hover:bg-emerald-700"
              >
                <Gamepad2 className="w-3.5 h-3.5" />
                Buka {activePresetMeta.label}
              </button>
            )}
          </div>
        </div>

        {/* Optional short message */}
        <div>
          <label
            htmlFor="invite-note-input"
            className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1"
          >
            Pesan singkat (opsional)
          </label>
          <input
            id="invite-note-input"
            type="text"
            maxLength={120}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Contoh: Ayo gas sekarang, tinggal 1 slot!"
            className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 py-2 text-xs sm:text-sm text-slate-900 dark:text-white"
          />
        </div>

        {errorMsg && (
          <div className="rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-300 dark:border-rose-800 px-3.5 py-2.5 text-xs font-semibold text-rose-700 dark:text-rose-200">
            {errorMsg}
          </div>
        )}

        {/* Friends search + send list */}
        <div className="space-y-2.5">
          {friends.length > 3 && (
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari teman..."
                className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-slate-900 dark:text-white"
              />
            </div>
          )}

          <div className="max-h-60 overflow-y-auto space-y-2 pr-1">
            {loadingFriends ? (
              <div className="py-8 flex items-center justify-center gap-2 text-xs text-slate-500">
                <Loader2 className="w-4 h-4 animate-spin text-[#2563EB]" />
                Memuat daftar teman…
              </div>
            ) : filteredFriends.length === 0 ? (
              <div className="py-6 text-center text-xs text-slate-500 dark:text-slate-400 bg-slate-50 dark:bg-slate-800/50 rounded-2xl px-4">
                Belum ada teman yang bisa diundang. Tambah teman dulu di menu <strong>Teman</strong>, atau bagikan link undangan di atas.
              </div>
            ) : (
              filteredFriends.map((friend) => {
                const isSent = Boolean(sentUids[friend.uid]);
                const isSending = sendingUid === friend.uid;
                const fApp = resolvePlayerAppearance({
                  uid: friend.uid,
                  appearanceMap,
                  localUserUid: myUid,
                });
                return (
                  <div
                    key={friend.uid}
                    className="flex items-center justify-between gap-3 rounded-2xl bg-slate-50 dark:bg-slate-800 px-3 py-2.5"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="relative shrink-0">
                        <FramedAvatar
                          avatarId={friend.avatarId}
                          photoUrl={avatarMap[friend.uid]}
                          size="sm"
                          appearance={fApp}
                          adminCosmetics={adminCosmetics}
                        />
                        <span
                          className={`absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full border-2 border-slate-50 dark:border-slate-800 z-20 ${
                            friend.isOnline ? 'bg-emerald-500' : 'bg-slate-400'
                          }`}
                        />
                      </div>
                      <div className="min-w-0">
                        <p className="font-bold text-sm text-slate-900 dark:text-white flex items-center gap-1 flex-wrap">
                          <span className="truncate">{friend.displayName}</span>
                          <PlayerChatBadge appearance={fApp} adminCosmetics={adminCosmetics} />
                        </p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                          {friend.isOnline ? 'Online' : 'Offline'}
                          {friend.username ? ` · @${friend.username}` : ''}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={isSending || isSent}
                      onClick={() => handleSendInvite(friend)}
                      className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold shrink-0 cursor-pointer transition-colors disabled:cursor-default ${
                        isSent
                          ? 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300'
                          : 'bg-[#2563EB] hover:bg-blue-700 text-white'
                      }`}
                    >
                      {isSending ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : isSent ? (
                        <Check className="w-3.5 h-3.5" />
                      ) : (
                        <Send className="w-3.5 h-3.5" />
                      )}
                      {isSent ? 'Terkirim' : 'Undang'}
                    </button>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
