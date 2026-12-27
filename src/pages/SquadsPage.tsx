import React, { useEffect, useState } from 'react';
import { User as FirebaseUser } from 'firebase/auth';
import {
  ArrowLeft,
  Copy,
  Check,
  LogIn,
  LogOut,
  MessageSquare,
  Plus,
  Send,
  Shield,
  Trophy,
  Users,
} from 'lucide-react';
import {
  createSquad,
  fetchPublicSquads,
  fetchSquadById,
  fetchSquadMembers,
  joinSquadByCode,
  leaveSquad,
  sendSquadMessage,
  SquadDoc,
  SquadMemberDoc,
  SquadMessageDoc,
  subscribeSquadMessages,
} from '../lib/squadService';
import { AvatarBadge } from '../components/AvatarBadge';
import { PlayerTitleBadge } from '../components/PlayerTitleBadge';

interface SquadsPageProps {
  user: FirebaseUser | null;
  displayName: string;
  avatarId: string;
  onSignIn: () => void;
  onBack: () => void;
  onShowToast?: (msg: string) => void;
}

const ACTIVE_SQUAD_KEY = 'hah_my_squad_id_v1';

export const SquadsPage: React.FC<SquadsPageProps> = ({
  user,
  displayName,
  avatarId,
  onSignIn,
  onBack,
  onShowToast,
}) => {
  const [publicSquads, setPublicSquads] = useState<SquadDoc[]>([]);
  const [mySquad, setMySquad] = useState<SquadDoc | null>(null);
  const [members, setMembers] = useState<SquadMemberDoc[]>([]);
  const [messages, setMessages] = useState<SquadMessageDoc[]>([]);
  const [loading, setLoading] = useState(false);

  const [newName, setNewName] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [newPublic, setNewPublic] = useState(true);
  const [joinCode, setJoinCode] = useState('');
  const [chatText, setChatText] = useState('');
  const [copied, setCopied] = useState(false);

  const refreshPublic = async () => {
    const list = await fetchPublicSquads();
    setPublicSquads(list);
  };

  useEffect(() => {
    refreshPublic();
    try {
      const saved = window.localStorage.getItem(ACTIVE_SQUAD_KEY);
      if (saved && user) {
        fetchSquadById(saved).then((sq) => {
          if (sq) setMySquad(sq);
        });
      }
    } catch {
      // ignore
    }
  }, [user]);

  useEffect(() => {
    if (!mySquad || !user) {
      setMembers([]);
      setMessages([]);
      return;
    }
    fetchSquadMembers(mySquad.id).then(setMembers);
    const unsub = subscribeSquadMessages(mySquad.id, setMessages);
    return () => unsub();
  }, [mySquad, user]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      onSignIn();
      return;
    }
    if (newName.trim().length < 2) {
      onShowToast?.('Nama squad minimal 2 karakter.');
      return;
    }
    setLoading(true);
    try {
      const sq = await createSquad({
        name: newName,
        description: newDesc,
        ownerUid: user.uid,
        ownerName: displayName,
        ownerAvatar: avatarId,
        isPublic: newPublic,
      });
      window.localStorage.setItem(ACTIVE_SQUAD_KEY, sq.id);
      setMySquad(sq);
      setNewName('');
      setNewDesc('');
      onShowToast?.(`Squad "${sq.name}" dibuat! Kode: ${sq.code}`);
      refreshPublic();
    } catch {
      onShowToast?.('Gagal membuat squad. Pastikan akun Google terverifikasi.');
    } finally {
      setLoading(false);
    }
  };

  const handleJoin = async (code: string) => {
    if (!user) {
      onSignIn();
      return;
    }
    setLoading(true);
    try {
      const sq = await joinSquadByCode({
        code,
        uid: user.uid,
        displayName,
        avatarId,
      });
      window.localStorage.setItem(ACTIVE_SQUAD_KEY, sq.id);
      setMySquad(sq);
      setJoinCode('');
      onShowToast?.(`Berhasil bergabung ke ${sq.name}!`);
      refreshPublic();
    } catch (err) {
      onShowToast?.(err instanceof Error ? err.message : 'Gagal bergabung ke squad.');
    } finally {
      setLoading(false);
    }
  };

  const handleLeave = async () => {
    if (!mySquad || !user) return;
    await leaveSquad(mySquad.id, user.uid);
    window.localStorage.removeItem(ACTIVE_SQUAD_KEY);
    setMySquad(null);
    onShowToast?.('Kamu keluar dari squad.');
    refreshPublic();
  };

  const handleSendChat = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!mySquad || !user || !chatText.trim()) return;
    const text = chatText;
    setChatText('');
    try {
      await sendSquadMessage({
        squadId: mySquad.id,
        senderUid: user.uid,
        senderName: displayName,
        senderAvatar: avatarId,
        text,
      });
    } catch {
      onShowToast?.('Gagal mengirim pesan squad.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            className="w-10 h-10 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 inline-flex items-center justify-center cursor-pointer hover:border-[#2563EB]"
            aria-label="Kembali"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h1 className="font-display font-extrabold text-2xl md:text-3xl text-slate-900 dark:text-white">
              Klan / Squad Keluarga & Teman
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-300">
              Bentuk tim dengan kode 6 karakter, ngobrol bareng, dan kejar papan peringkat squad!
            </p>
          </div>
        </div>
        {!user && (
          <button
            type="button"
            onClick={onSignIn}
            className="inline-flex items-center gap-2 rounded-2xl bg-[#2563EB] text-white text-sm font-bold px-5 py-2.5 cursor-pointer"
          >
            <LogIn className="w-4 h-4" /> Masuk untuk Buat/Gabung
          </button>
        )}
      </div>

      {/* Active Squad View */}
      {mySquad && user && (
        <section className="rounded-3xl bg-[#111827] text-white border-2 border-[#FACC15] p-6 space-y-5 hah-card-shadow-dark">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="text-xs font-extrabold uppercase tracking-wider text-[#FACC15]">Squad Aktifmu</p>
              <h2 className="font-display font-extrabold text-2xl flex items-center gap-2 mt-0.5">
                <Shield className="w-6 h-6 text-[#FACC15]" />
                {mySquad.name}
              </h2>
              <p className="text-sm text-slate-300 mt-1">{mySquad.description || 'Tim kuis kompak HAH?!'}</p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(mySquad.code);
                    setCopied(true);
                    setTimeout(() => setCopied(false), 1800);
                  } catch {
                    // ignore
                  }
                }}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#FACC15] text-[#111827] font-mono font-extrabold text-sm px-4 py-2 cursor-pointer"
              >
                {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                {mySquad.code}
              </button>
              <button
                type="button"
                onClick={handleLeave}
                className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600/20 text-rose-300 border border-rose-500/40 text-xs font-bold px-3 py-2 cursor-pointer"
              >
                <LogOut className="w-4 h-4" /> Keluar
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {/* Members */}
            <div className="rounded-2xl bg-white/5 border border-white/10 p-4 space-y-2.5">
              <h3 className="font-display font-bold text-sm flex items-center gap-2">
                <Users className="w-4 h-4 text-[#FACC15]" /> Anggota ({members.length})
              </h3>
              <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                {members.map((m) => (
                  <div key={m.uid} className="flex items-center justify-between gap-2 rounded-xl bg-white/5 p-2.5">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <AvatarBadge avatarId={m.avatarId} size="sm" />
                      <div className="min-w-0">
                        <p className="text-sm font-bold truncate flex items-center gap-1.5">
                          {m.displayName}
                          <PlayerTitleBadge uid={m.uid} />
                        </p>
                        <p className="text-[11px] text-slate-400 uppercase">{m.role}</p>
                      </div>
                    </div>
                    <span className="text-xs font-extrabold text-[#FACC15] tabular-nums">
                      {m.contributedScore.toLocaleString('id-ID')} pts
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Squad Chat */}
            <div className="rounded-2xl bg-white/5 border border-white/10 p-4 flex flex-col gap-3">
              <h3 className="font-display font-bold text-sm flex items-center gap-2">
                <MessageSquare className="w-4 h-4 text-[#FF5C8A]" /> Obrolan Squad
              </h3>
              <div className="space-y-2 max-h-48 overflow-y-auto pr-1 flex-1">
                {messages.length === 0 ? (
                  <p className="text-xs text-slate-400">Belum ada pesan. Sapa anggota squadmu!</p>
                ) : (
                  messages.map((msg) => (
                    <div key={msg.id} className="flex items-start gap-2 text-xs">
                      <AvatarBadge avatarId={msg.senderAvatar} size="sm" />
                      <div className="rounded-xl bg-white/10 px-3 py-1.5 min-w-0 flex-1">
                        <p className="font-bold text-[#FACC15] truncate">{msg.senderName}</p>
                        <p className="text-slate-100 break-words">{msg.text}</p>
                      </div>
                    </div>
                  ))
                )}
              </div>
              <form onSubmit={handleSendChat} className="flex gap-2">
                <input
                  type="text"
                  maxLength={300}
                  value={chatText}
                  onChange={(e) => setChatText(e.target.value)}
                  placeholder="Tulis pesan ke squad..."
                  className="flex-1 rounded-xl bg-slate-900 border border-white/20 px-3 py-2 text-xs text-white"
                />
                <button
                  type="submit"
                  className="rounded-xl bg-[#2563EB] text-white px-3.5 py-2 cursor-pointer"
                  aria-label="Kirim pesan"
                >
                  <Send className="w-4 h-4" />
                </button>
              </form>
            </div>
          </div>
        </section>
      )}

      {/* Create & Join Forms */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <form
          onSubmit={handleCreate}
          className="rounded-3xl bg-white dark:bg-slate-900 border-2 border-slate-900 dark:border-slate-700 p-6 space-y-3 hah-card-shadow-soft"
        >
          <h2 className="font-display font-extrabold text-lg flex items-center gap-2 text-slate-900 dark:text-white">
            <Plus className="w-5 h-5 text-[#2563EB]" /> Buat Squad Baru
          </h2>
          <input
            type="text"
            maxLength={40}
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="Nama squad (mis. Keluarga Cemara)"
            className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 py-2.5 text-sm"
          />
          <input
            type="text"
            maxLength={160}
            value={newDesc}
            onChange={(e) => setNewDesc(e.target.value)}
            placeholder="Deskripsi singkat (opsional)"
            className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 py-2.5 text-sm"
          />
          <label className="flex items-center gap-2 text-xs font-semibold text-slate-600 dark:text-slate-300 cursor-pointer">
            <input
              type="checkbox"
              checked={newPublic}
              onChange={(e) => setNewPublic(e.target.checked)}
              className="accent-[#2563EB]"
            />
            Tampilkan di papan peringkat Squad publik
          </label>
          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-2xl bg-[#2563EB] text-white font-display font-extrabold text-sm py-3 hah-card-shadow-blue cursor-pointer disabled:opacity-50"
          >
            Buat Squad Sekarang
          </button>
        </form>

        <div className="rounded-3xl bg-white dark:bg-slate-900 border-2 border-slate-900 dark:border-slate-700 p-6 space-y-3 hah-card-shadow-soft">
          <h2 className="font-display font-extrabold text-lg flex items-center gap-2 text-slate-900 dark:text-white">
            <Users className="w-5 h-5 text-[#A855F7]" /> Gabung dengan Kode
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Masukkan kode undangan 6 karakter dari ketua squad keluarga atau temanmu.
          </p>
          <input
            type="text"
            maxLength={6}
            value={joinCode}
            onChange={(e) => setJoinCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))}
            placeholder="Contoh: A7K9P2"
            className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 py-2.5 font-mono font-extrabold text-base tracking-widest uppercase text-center"
          />
          <button
            type="button"
            disabled={loading || joinCode.length !== 6}
            onClick={() => handleJoin(joinCode)}
            className="w-full rounded-2xl bg-[#A855F7] text-white font-display font-extrabold text-sm py-3 hah-card-shadow-purple cursor-pointer disabled:opacity-50"
          >
            Gabung Squad
          </button>
        </div>
      </div>

      {/* Public Squad Leaderboard */}
      <section className="rounded-3xl bg-white dark:bg-slate-900 border-2 border-slate-900 dark:border-slate-700 p-6 hah-card-shadow-soft">
        <div className="flex items-center gap-2 mb-4">
          <Trophy className="w-5 h-5 text-[#FACC15]" />
          <h2 className="font-display font-extrabold text-lg text-slate-900 dark:text-white">
            Peringkat Squad Publik
          </h2>
        </div>

        {publicSquads.length === 0 ? (
          <p className="text-sm text-slate-500 dark:text-slate-400">
            {user
              ? 'Belum ada squad publik. Jadilah yang pertama membuat squad keluargamu!'
              : 'Masuk dengan akun Google untuk melihat daftar peringkat Squad publik.'}
          </p>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {publicSquads.map((sq, i) => (
              <div key={sq.id} className="py-3.5 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <span className="w-8 h-8 rounded-xl bg-slate-100 dark:bg-slate-800 font-display font-extrabold text-sm inline-flex items-center justify-center shrink-0">
                    #{i + 1}
                  </span>
                  <div className="min-w-0">
                    <p className="font-display font-bold text-sm text-slate-900 dark:text-white truncate">
                      {sq.name}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {sq.memberCount} anggota · Kode: <span className="font-mono font-bold">{sq.code}</span>
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  <span className="font-display font-extrabold text-sm text-[#2563EB] dark:text-[#FACC15] tabular-nums">
                    {sq.totalScore.toLocaleString('id-ID')} pts
                  </span>
                  {mySquad?.id !== sq.id && (
                    <button
                      type="button"
                      onClick={() => handleJoin(sq.code)}
                      className="rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-bold px-3 py-1.5 cursor-pointer hover:bg-[#2563EB] hover:text-white"
                    >
                      Gabung
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
