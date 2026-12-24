import React, { useEffect, useMemo, useState } from 'react';
import { User as FirebaseUser } from 'firebase/auth';
import {
  Calendar,
  Crown,
  Gamepad2,
  Loader2,
  ShieldCheck,
  Swords,
  Trophy,
  UserPlus,
  Users,
} from 'lucide-react';
import { InviteFriendModal } from '../components/InviteFriendModal';
import {
  TournamentDoc,
  TournamentMatch,
  TournamentParticipant,
} from '../types/social';
import { PlayerProgress } from '../types';
import {
  registerForTournament,
  subscribeTournamentMatches,
  subscribeTournamentParticipants,
  subscribeTournaments,
} from '../lib/eventTournamentService';
import { sortTournamentStandings } from '../game/tournament';

const STATUS_BADGE: Record<TournamentDoc['status'], { label: string; cls: string }> = {
  draft: { label: 'Draft', cls: 'bg-slate-200 text-slate-700' },
  registration: { label: 'Pendaftaran Buka', cls: 'bg-emerald-100 text-emerald-800' },
  ongoing: { label: 'Berlangsung', cls: 'bg-amber-100 text-amber-800' },
  finished: { label: 'Selesai', cls: 'bg-purple-100 text-purple-800' },
};

const FORMAT_LABELS: Record<TournamentDoc['format'], string> = {
  single_elimination: 'Single Elimination',
  round_robin: 'Round Robin',
  points_based: 'Points Based',
};

interface TournamentsPageProps {
  user: FirebaseUser | null;
  progress: PlayerProgress;
  onSignIn: () => void;
  onJoinRoomCode: (code: string) => void;
}

export const TournamentsPage: React.FC<TournamentsPageProps> = ({
  user,
  progress,
  onSignIn,
  onJoinRoomCode,
}) => {
  const [tournaments, setTournaments] = useState<TournamentDoc[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [participants, setParticipants] = useState<TournamentParticipant[]>([]);
  const [matches, setMatches] = useState<TournamentMatch[]>([]);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [inviteOpen, setInviteOpen] = useState(false);

  useEffect(() => {
    return subscribeTournaments((items) => {
      const visible = items.filter((t) => t.status !== 'draft');
      setTournaments(visible);
      if (visible.length > 0 && !selectedId) {
        setSelectedId(visible[0].id);
      }
    });
  }, [selectedId]);

  const selected = useMemo(
    () => tournaments.find((t) => t.id === selectedId) || null,
    [tournaments, selectedId]
  );

  useEffect(() => {
    if (!selected) {
      setParticipants([]);
      setMatches([]);
      return;
    }
    const u1 = subscribeTournamentParticipants(selected.id, setParticipants);
    const u2 = subscribeTournamentMatches(selected.id, setMatches);
    return () => {
      u1();
      u2();
    };
  }, [selected]);

  const standings = useMemo(() => sortTournamentStandings(participants), [participants]);
  const isRegistered = Boolean(user && participants.some((p) => p.uid === user.uid));

  const rounds = useMemo(() => {
    const map = new Map<number, TournamentMatch[]>();
    for (const m of matches) {
      const arr = map.get(m.round) || [];
      arr.push(m);
      map.set(m.round, arr);
    }
    return Array.from(map.entries()).sort((a, b) => a[0] - b[0]);
  }, [matches]);

  const handleRegister = async () => {
    if (!selected) return;
    if (!user) {
      onSignIn();
      return;
    }
    setBusy(true);
    setNotice(null);
    try {
      await registerForTournament(selected, {
        uid: user.uid,
        displayName: progress.displayName,
        avatarId: progress.avatarId,
      });
      setNotice('Berhasil mendaftar! Cek jadwal & bracket pertandinganmu di bawah.');
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'Gagal mendaftar turnamen.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-extrabold uppercase tracking-wider text-[#FF5C8A]">
          HAH?! TOURNAMENT
        </p>
        <h1 className="font-display font-extrabold text-2xl sm:text-3xl text-slate-900 dark:text-white">
          Turnamen Resmi
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400">
          Daftar, pantau bracket & jadwal, dan rebut gelar juara HAH?!.
        </p>
      </div>

      {tournaments.length === 0 ? (
        <div className="rounded-3xl bg-white dark:bg-slate-900 border-2 border-slate-200 dark:border-slate-800 p-10 text-center space-y-2">
          <Trophy className="w-10 h-10 mx-auto text-[#FACC15]" />
          <h2 className="font-display font-bold text-lg text-slate-900 dark:text-white">
            Belum ada turnamen aktif
          </h2>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            Admin dapat membuat turnamen baru (Single Elimination, Round Robin, atau Points Based) melalui Dashboard Admin → Turnamen.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Tournament list */}
          <div className="lg:col-span-4 space-y-2.5">
            {tournaments.map((t) => {
              const badge = STATUS_BADGE[t.status];
              const active = t.id === selectedId;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setSelectedId(t.id)}
                  className={`w-full text-left rounded-2xl p-4 border-2 cursor-pointer transition ${
                    active
                      ? 'bg-[#111827] text-white border-[#FACC15] shadow-md'
                      : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-[#2563EB]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <span className={`text-[10px] font-extrabold px-2 py-0.5 rounded-full ${badge.cls}`}>
                      {badge.label}
                    </span>
                    <span className={`text-[11px] font-bold ${active ? 'text-[#FACC15]' : 'text-slate-500'}`}>
                      {t.participantCount}/{t.maxParticipants}
                    </span>
                  </div>
                  <p className="font-display font-extrabold text-sm">{t.name}</p>
                  <p className={`text-[11px] mt-0.5 ${active ? 'text-slate-300' : 'text-slate-500'}`}>
                    {FORMAT_LABELS[t.format]} · {t.type.toUpperCase()}
                  </p>
                </button>
              );
            })}
          </div>

          {/* Detail, Register, Bracket & Standings */}
          {selected && (
            <div className="lg:col-span-8 space-y-5">
              <div className="rounded-3xl bg-white dark:bg-slate-900 border-2 border-slate-900 dark:border-slate-700 p-5 sm:p-6 space-y-4 hah-card-shadow-soft">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="space-y-1">
                    <span className={`inline-block text-[10px] font-extrabold px-2.5 py-0.5 rounded-full ${STATUS_BADGE[selected.status].cls}`}>
                      {STATUS_BADGE[selected.status].label}
                    </span>
                    <h2 className="font-display font-extrabold text-2xl text-slate-900 dark:text-white">
                      {selected.name}
                    </h2>
                    <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300">
                      {selected.description}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    {user && selected.status !== 'finished' && (
                      <button
                        type="button"
                        onClick={() => setInviteOpen(true)}
                        className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-2xl bg-[#A855F7] hover:bg-purple-700 text-white font-bold text-xs cursor-pointer"
                      >
                        <UserPlus className="w-4 h-4" />
                        Undang Teman
                      </button>
                    )}
                    {selected.status === 'registration' && (
                      <button
                        type="button"
                        disabled={busy || isRegistered || participants.length >= selected.maxParticipants}
                        onClick={handleRegister}
                        className="inline-flex items-center gap-2 px-5 py-2.5 rounded-2xl bg-[#FACC15] text-[#111827] border-2 border-[#111827] font-extrabold text-sm cursor-pointer disabled:opacity-50"
                      >
                        {busy && <Loader2 className="w-4 h-4 animate-spin" />}
                        {isRegistered ? 'Sudah Terdaftar' : 'Daftar Sekarang'}
                      </button>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
                  <div className="rounded-2xl bg-slate-50 dark:bg-slate-800 p-3">
                    <p className="text-slate-500 flex items-center gap-1"><Swords className="w-3.5 h-3.5" /> Format</p>
                    <p className="font-bold mt-0.5">{FORMAT_LABELS[selected.format]}</p>
                  </div>
                  <div className="rounded-2xl bg-slate-50 dark:bg-slate-800 p-3">
                    <p className="text-slate-500 flex items-center gap-1"><Users className="w-3.5 h-3.5" /> Peserta</p>
                    <p className="font-bold mt-0.5">{participants.length}/{selected.maxParticipants}</p>
                  </div>
                  <div className="rounded-2xl bg-slate-50 dark:bg-slate-800 p-3">
                    <p className="text-slate-500 flex items-center gap-1"><Calendar className="w-3.5 h-3.5" /> Mulai</p>
                    <p className="font-bold mt-0.5">
                      {new Date(selected.startTimeMs).toLocaleDateString('id-ID', {
                        day: 'numeric',
                        month: 'short',
                      })}
                    </p>
                  </div>
                  <div className="rounded-2xl bg-slate-50 dark:bg-slate-800 p-3">
                    <p className="text-slate-500 flex items-center gap-1"><ShieldCheck className="w-3.5 h-3.5" /> Kategori</p>
                    <p className="font-bold mt-0.5 capitalize">{selected.category}</p>
                  </div>
                </div>

                {selected.winnerName && (
                  <div className="rounded-2xl bg-gradient-to-r from-[#FACC15] to-amber-300 border-2 border-[#111827] p-4 flex items-center gap-3 text-[#111827]">
                    <Crown className="w-8 h-8 shrink-0" />
                    <div>
                      <p className="text-[11px] font-extrabold uppercase tracking-wider">Juara Turnamen</p>
                      <p className="font-display font-extrabold text-xl">{selected.winnerName}</p>
                    </div>
                  </div>
                )}

                {selected.rules && (
                  <p className="text-xs text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-800/60 p-3 rounded-xl">
                    <strong>Aturan:</strong> {selected.rules}
                  </p>
                )}

                {notice && <p className="text-xs font-semibold text-emerald-600">{notice}</p>}
              </div>

              {/* Bracket */}
              {rounds.length > 0 && (
                <div className="rounded-3xl bg-white dark:bg-slate-900 border-2 border-slate-900 dark:border-slate-700 p-5 space-y-4">
                  <h3 className="font-display font-extrabold text-lg text-slate-900 dark:text-white">
                    Bracket & Jadwal Pertandingan
                  </h3>
                  <div className="flex gap-4 overflow-x-auto pb-2">
                    {rounds.map(([roundNum, roundMatches]) => (
                      <div key={roundNum} className="min-w-[230px] space-y-2.5">
                        <p className="text-xs font-extrabold uppercase text-[#2563EB]">
                          Ronde {roundNum}
                        </p>
                        {roundMatches.map((m) => (
                          <div
                            key={m.id}
                            className="rounded-2xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 p-3 space-y-1.5 text-xs"
                          >
                            <div className="flex items-center justify-between">
                              <span className={`font-bold truncate ${m.winnerUid && m.winnerUid === m.playerAUid ? 'text-emerald-600' : ''}`}>
                                {m.playerAName}
                              </span>
                              <span className="font-display font-extrabold">{m.scoreA}</span>
                            </div>
                            <div className="flex items-center justify-between">
                              <span className={`font-bold truncate ${m.winnerUid && m.winnerUid === m.playerBUid ? 'text-emerald-600' : ''}`}>
                                {m.playerBName}
                              </span>
                              <span className="font-display font-extrabold">{m.scoreB}</span>
                            </div>
                            <div className="pt-1 border-t border-slate-200 dark:border-slate-700 flex items-center justify-between text-[10px] text-slate-500">
                              <span className="capitalize font-semibold">{m.status}</span>
                              {m.roomCode && (
                                <button
                                  type="button"
                                  onClick={() => onJoinRoomCode(m.roomCode)}
                                  className="inline-flex items-center gap-1 font-bold text-[#2563EB] cursor-pointer"
                                >
                                  <Gamepad2 className="w-3 h-3" /> #{m.roomCode}
                                </button>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Standings */}
              <div className="rounded-3xl bg-white dark:bg-slate-900 border-2 border-slate-900 dark:border-slate-700 p-5 space-y-3">
                <h3 className="font-display font-extrabold text-lg text-slate-900 dark:text-white">
                  Klasemen Peserta ({standings.length})
                </h3>
                {standings.length === 0 ? (
                  <p className="text-xs text-slate-500">Belum ada peserta terdaftar.</p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-xs">
                      <thead>
                        <tr className="text-left text-slate-500 border-b border-slate-200 dark:border-slate-700">
                          <th className="py-2 pr-2">#</th>
                          <th className="py-2 pr-2">Pemain</th>
                          <th className="py-2 pr-2 text-right">M / K</th>
                          <th className="py-2 text-right">Skor</th>
                        </tr>
                      </thead>
                      <tbody>
                        {standings.map((p, idx) => (
                          <tr key={p.uid} className="border-b border-slate-100 dark:border-slate-800">
                            <td className="py-2 pr-2 font-extrabold">{idx + 1}</td>
                            <td className="py-2 pr-2 font-bold text-slate-900 dark:text-white">{p.displayName}</td>
                            <td className="py-2 pr-2 text-right">{p.wins} / {p.losses}</td>
                            <td className="py-2 text-right font-display font-extrabold text-[#2563EB]">
                              {p.score.toLocaleString('id-ID')}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      )}
      <InviteFriendModal
        open={inviteOpen}
        myUid={user?.uid || ''}
        myDisplayName={progress.displayName}
        fixedPreset="tournament"
        labelOverride={selected?.name || 'Turnamen HAH?!'}
        onClose={() => setInviteOpen(false)}
        onShowToast={(msg) => setNotice(msg)}
      />
    </div>
  );
};
