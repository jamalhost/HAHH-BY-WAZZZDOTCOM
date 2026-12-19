import React, { useEffect, useState } from 'react';
import { User as FirebaseUser } from 'firebase/auth';
import { Check, Copy, Link2, Loader2, LogIn, Search, Trash2, UserPlus, Users } from 'lucide-react';
import { FriendshipItem, PlayerProgress, PublicProfile } from '../types';
import {
  acceptFriendRequest,
  fetchFriendships,
  findProfileByFriendCode,
  removeFriendship,
  sendFriendRequest,
} from '../lib/firestoreService';
import { AvatarBadge } from '../components/AvatarBadge';

interface FriendsPageProps {
  user: FirebaseUser | null;
  progress: PlayerProgress;
  isOnline: boolean;
  onSignIn: () => void;
}

export const FriendsPage: React.FC<FriendsPageProps> = ({
  user,
  progress,
  isOnline,
  onSignIn,
}) => {
  const [friendships, setFriendships] = useState<FriendshipItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [searchCode, setSearchCode] = useState('');
  const [searchResult, setSearchResult] = useState<PublicProfile | null>(null);
  const [searchMsg, setSearchMsg] = useState('');
  const [searching, setSearching] = useState(false);
  const [copiedChallenge, setCopiedChallenge] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);

  const loadList = async () => {
    if (!user || !isOnline) return;
    setLoading(true);
    try {
      const list = await fetchFriendships(user.uid);
      setFriendships(list);
    } catch {
      setFriendships([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadList();
  }, [user, isOnline]);

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    setSearchMsg('');
    setSearchResult(null);
    const cleaned = searchCode.trim().toUpperCase();
    if (!/^[A-Z0-9]{6}$/.test(cleaned)) {
      setSearchMsg('Masukkan kode teman 6 karakter huruf/angka.');
      return;
    }
    if (cleaned === progress.friendCode) {
      setSearchMsg('Itu kode milikmu sendiri!');
      return;
    }
    setSearching(true);
    try {
      const found = await findProfileByFriendCode(cleaned);
      if (!found) {
        setSearchMsg('Pemain dengan kode tersebut tidak ditemukan.');
      } else {
        setSearchResult(found);
      }
    } catch {
      setSearchMsg('Gagal mencari teman saat ini. Pastikan koneksi stabil.');
    } finally {
      setSearching(false);
    }
  };

  const handleAdd = async (target: PublicProfile) => {
    if (!user) return;
    try {
      await sendFriendRequest(
        {
          uid: user.uid,
          displayName: progress.displayName,
          avatarId: progress.avatarId,
        },
        target
      );
      setSearchMsg(`Permintaan pertemanan terkirim ke ${target.displayName}!`);
      setSearchResult(null);
      setSearchCode('');
      loadList();
    } catch {
      setSearchMsg('Gagal mengirim permintaan teman.');
    }
  };

  const handleAccept = async (id: string) => {
    await acceptFriendRequest(id);
    loadList();
  };

  const handleRemove = async (id: string) => {
    await removeFriendship(id);
    loadList();
  };

  const handleCopyChallenge = async () => {
    const score = progress.bestScore || 500;
    const url = `${window.location.origin}/?challenge=${score}`;
    const text = `Aku tantang kamu ngalahin skor ${score.toLocaleString('id-ID')} di HAH?! Main di sini: ${url}`;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedChallenge(true);
      setTimeout(() => setCopiedChallenge(false), 2000);
    } catch {
      // Ignore
    }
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

  const incoming = friendships.filter((f) => f.status === 'pending' && f.recipientUid === user?.uid);
  const accepted = friendships.filter((f) => f.status === 'accepted');
  const outgoing = friendships.filter((f) => f.status === 'pending' && f.requesterUid === user?.uid);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display font-extrabold text-2xl md:text-3xl text-slate-900 dark:text-white">
          Teman & Tantangan
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
          Kirim tautan tantangan skor ke tongkrongan atau tambahkan teman pakai kode 6 karakter.
        </p>
      </div>

      {/* Challenge Link Card (Works even in guest mode!) */}
      <section className="rounded-3xl bg-[#2563EB] text-white border-2 border-slate-900 p-6 hah-card-shadow-dark flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display font-extrabold text-lg">Tantang Teman Lewat Link</h2>
          <p className="mt-1 text-sm text-blue-100">
            Bagikan tautan tantangan dengan rekor terbaikmu ({progress.bestScore.toLocaleString('id-ID')} poin).
          </p>
        </div>
        <button
          type="button"
          onClick={handleCopyChallenge}
          className="inline-flex items-center justify-center gap-2 rounded-2xl bg-[#FACC15] text-[#111827] font-display font-extrabold text-sm px-5 py-3 border-2 border-slate-900 hah-card-shadow-yellow hah-btn-press whitespace-nowrap shrink-0 cursor-pointer"
        >
          {copiedChallenge ? <Check className="w-4 h-4" /> : <Link2 className="w-4 h-4" />}
          {copiedChallenge ? 'Link Disalin!' : 'Salin Link Tantangan'}
        </button>
      </section>

      {!user ? (
        <section className="rounded-3xl bg-white dark:bg-slate-900 border-2 border-slate-900 dark:border-slate-700 p-8 text-center hah-card-shadow-soft">
          <Users className="w-10 h-10 text-slate-400 mx-auto" />
          <h2 className="mt-3 font-display font-extrabold text-xl text-slate-900 dark:text-white">
            Masuk untuk Kelola Daftar Teman
          </h2>
          <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-300 max-w-md mx-auto">
            Daftar teman membutuhkan akun Google agar kode teman dan permintaan pertemanan tersimpan online dengan aman.
          </p>
          <button
            type="button"
            onClick={onSignIn}
            className="mt-5 inline-flex items-center gap-2 rounded-2xl bg-[#111827] dark:bg-[#FACC15] text-white dark:text-[#111827] font-bold text-sm px-6 py-3 cursor-pointer"
          >
            <LogIn className="w-4 h-4" />
            Masuk dengan Google
          </button>
        </section>
      ) : (
        <>
          {/* Your Friend Code & Search */}
          <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="rounded-3xl bg-white dark:bg-slate-900 border-2 border-slate-900 dark:border-slate-700 p-6 hah-card-shadow-soft">
              <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                Kode Teman Kamu
              </p>
              <div className="mt-2 flex items-center justify-between gap-3">
                <span className="font-mono font-extrabold text-3xl tracking-widest text-slate-900 dark:text-[#FACC15]">
                  {progress.friendCode}
                </span>
                <button
                  type="button"
                  onClick={handleCopyCode}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 px-3.5 py-2 text-xs font-bold text-slate-900 dark:text-white cursor-pointer"
                >
                  {copiedCode ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
                  {copiedCode ? 'Disalin' : 'Salin'}
                </button>
              </div>
              <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                Berikan kode ini ke temanmu supaya mereka bisa menambahkanmu.
              </p>
            </div>

            <div className="rounded-3xl bg-white dark:bg-slate-900 border-2 border-slate-900 dark:border-slate-700 p-6 hah-card-shadow-soft">
              <label htmlFor="friend-code-search" className="block text-xs font-semibold text-slate-500 dark:text-slate-400">
                Cari Kode Teman
              </label>
              <form onSubmit={handleSearch} className="mt-2 flex gap-2">
                <input
                  id="friend-code-search"
                  type="text"
                  maxLength={6}
                  value={searchCode}
                  onChange={(e) => setSearchCode(e.target.value.toUpperCase())}
                  placeholder="Contoh: AB12CD"
                  className="flex-1 min-w-0 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 py-2.5 text-sm font-mono uppercase text-slate-900 dark:text-white"
                />
                <button
                  type="submit"
                  disabled={searching || !isOnline}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#2563EB] text-white text-xs font-bold px-4 py-2.5 cursor-pointer disabled:opacity-50"
                >
                  {searching ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
                  Cari
                </button>
              </form>
              {searchMsg && (
                <p className="mt-2 text-xs font-medium text-slate-600 dark:text-slate-300">
                  {searchMsg}
                </p>
              )}
              {searchResult && (
                <div className="mt-3 rounded-2xl bg-slate-50 dark:bg-slate-800 p-3 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <AvatarBadge avatarId={searchResult.avatarId} size="sm" />
                    <div className="min-w-0">
                      <p className="font-bold text-sm text-slate-900 dark:text-white truncate">
                        {searchResult.displayName}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        Level {searchResult.level}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleAdd(searchResult)}
                    className="inline-flex items-center gap-1 rounded-xl bg-[#FACC15] text-[#111827] text-xs font-bold px-3 py-2 cursor-pointer shrink-0"
                  >
                    <UserPlus className="w-3.5 h-3.5" />
                    Tambah
                  </button>
                </div>
              )}
            </div>
          </section>

          {/* Incoming Requests */}
          {incoming.length > 0 && (
            <section className="rounded-3xl bg-white dark:bg-slate-900 border-2 border-slate-900 dark:border-slate-700 p-6">
              <h2 className="font-display font-extrabold text-base text-slate-900 dark:text-white mb-3">
                Permintaan Masuk ({incoming.length})
              </h2>
              <div className="space-y-3">
                {incoming.map((f) => (
                  <div key={f.id} className="flex items-center justify-between gap-3 rounded-2xl bg-slate-50 dark:bg-slate-800 p-3">
                    <div className="flex items-center gap-3">
                      <AvatarBadge avatarId={f.requesterAvatar} size="sm" />
                      <p className="font-bold text-sm text-slate-900 dark:text-white">{f.requesterName}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleAccept(f.id)}
                        className="rounded-xl bg-emerald-600 text-white text-xs font-bold px-3.5 py-2 cursor-pointer"
                      >
                        Terima
                      </button>
                      <button
                        type="button"
                        onClick={() => handleRemove(f.id)}
                        aria-label="Tolak permintaan"
                        className="p-2 rounded-xl text-slate-500 hover:bg-slate-200 dark:hover:bg-slate-700 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Accepted Friends */}
          <section className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6">
            <h2 className="font-display font-extrabold text-base text-slate-900 dark:text-white mb-3">
              Daftar Teman ({accepted.length})
            </h2>
            {loading ? (
              <div className="py-8 flex justify-center">
                <Loader2 className="w-5 h-5 animate-spin text-[#2563EB]" />
              </div>
            ) : accepted.length === 0 ? (
              <p className="text-sm text-slate-500 dark:text-slate-400">
                Belum ada teman terhubung. Cari pakai kode teman 6 karakter di atas!
              </p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {accepted.map((f) => {
                  const isReq = f.requesterUid === user.uid;
                  const friendName = isReq ? f.recipientName : f.requesterName;
                  const friendAvatar = isReq ? f.recipientAvatar : f.requesterAvatar;
                  return (
                    <div key={f.id} className="rounded-2xl bg-slate-50 dark:bg-slate-800 p-3.5 flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <AvatarBadge avatarId={friendAvatar} size="sm" />
                        <p className="font-bold text-sm text-slate-900 dark:text-white truncate">
                          {friendName}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleRemove(f.id)}
                        aria-label={`Hapus ${friendName}`}
                        className="p-2 rounded-xl text-slate-400 hover:text-rose-600 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  );
                })}
              </div>
            )}

            {outgoing.length > 0 && (
              <div className="mt-5 pt-4 border-t border-slate-100 dark:border-slate-800">
                <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-2">
                  Menunggu konfirmasi ({outgoing.length})
                </p>
                <div className="space-y-2">
                  {outgoing.map((f) => (
                    <div key={f.id} className="flex items-center justify-between text-sm text-slate-600 dark:text-slate-300">
                      <span>{f.recipientName}</span>
                      <button
                        type="button"
                        onClick={() => handleRemove(f.id)}
                        className="text-xs font-semibold text-rose-600 cursor-pointer"
                      >
                        Batalkan
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
};
