import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Eye,
  Lightbulb,
  Pause,
  Play,
  RotateCcw,
  SkipForward,
  Smartphone,
  Sparkles,
  X,
} from 'lucide-react';
import { Question } from '../../types';
import { FamilyPlayer, FamilyRoom } from '../../types/family';
import { verifyHostPin } from '../../game/familyExtras';
import { sortFamilyPlayers } from '../../game/family';
import {
  adjustFamilyPlayerScore,
  advanceClueStage,
  advanceFamilyRound,
  emitFamilySound,
  explodeFamilyBomb,
  fetchFamilyRoomByCode,
  judgeBuzzerWinner,
  judgeYouTubeBuzzerWinner,
  rematchFamilyRoom,
  resumeYouTubeBuzzerRound,
  revealCurrentFamilyRound,
  scoreAndRevealMcqOrTyping,
  setFamilyYouTubePlaying,
  spinFamilyWheel,
  startFamilyGame,
  subscribeFamilyAnswers,
  subscribeFamilyBuzzes,
  subscribeFamilyPlayers,
  subscribeFamilyRoom,
  toggleFamilyPause,
  toggleWagerPhase,
} from '../../lib/familyService';
import { formatPointDelta } from '../../game/youtubeHelper';
import { FamilySoundboard } from './FamilySoundboard';

interface FamilyHostRemoteProps {
  initialRoomCode?: string;
  questionPool: Question[];
  onClose: () => void;
}

export const FamilyHostRemote: React.FC<FamilyHostRemoteProps> = ({
  initialRoomCode = '',
  questionPool,
  onClose,
}) => {
  const [codeInput, setCodeInput] = useState(initialRoomCode.toUpperCase());
  const [pinInput, setPinInput] = useState('');
  const [pairedCode, setPairedCode] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [pairing, setPairing] = useState(false);

  const [room, setRoom] = useState<FamilyRoom | null>(null);
  const [players, setPlayers] = useState<FamilyPlayer[]>([]);
  const [buzzes, setBuzzes] = useState<Array<{ playerId: string; displayName: string; avatarId: string; buzzedAtMs: number }>>([]);
  const [answers, setAnswers] = useState<Array<{ playerId: string; displayName: string; avatarId: string; roundIndex: number; roundMode: FamilyRoom['currentRoundMode']; isAutoCorrect: boolean; submittedAtMs: number; typedText?: string; selectedIndex?: number; numericGuess?: number; tfChoice?: boolean }>>([]);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState('');
  const [selectedPlayerId, setSelectedPlayerId] = useState('');

  useEffect(() => {
    if (!pairedCode) return;
    const u1 = subscribeFamilyRoom(pairedCode, setRoom);
    const u2 = subscribeFamilyPlayers(pairedCode, setPlayers);
    const u3 = subscribeFamilyBuzzes(pairedCode, setBuzzes);
    const u4 = subscribeFamilyAnswers(pairedCode, setAnswers);
    return () => {
      u1();
      u2();
      u3();
      u4();
    };
  }, [pairedCode]);

  const sortedPlayers = useMemo(() => sortFamilyPlayers(players), [players]);

  const handlePair = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const code = codeInput.trim().toUpperCase();
    if (code.length !== 6) {
      setError('Kode room harus 6 huruf/angka.');
      return;
    }
    setPairing(true);
    try {
      const fetched = await fetchFamilyRoomByCode(code);
      if (!fetched) {
        setError('Room tidak ditemukan.');
        return;
      }
      if (!fetched.remotePin) {
        setError('Room ini dibuat sebelum fitur Remote PIN aktif. Buat room baru untuk memakai remote.');
        return;
      }
      if (!verifyHostPin(fetched.remotePin, pinInput)) {
        setError('PIN Host 4 digit salah. Cek PIN di layar TV Lobby.');
        return;
      }
      setRoom(fetched);
      setPairedCode(code);
    } finally {
      setPairing(false);
    }
  };

  const runAction = async (label: string, fn: () => Promise<void>) => {
    setBusy(true);
    setFeedback('');
    try {
      await fn();
      setFeedback(label);
      setTimeout(() => setFeedback(''), 2200);
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Gagal menjalankan perintah.');
    } finally {
      setBusy(false);
    }
  };

  if (!pairedCode || !room) {
    return (
      <div className="mx-auto max-w-md rounded-3xl border border-white/15 bg-slate-900/90 p-6 shadow-2xl">
        <button
          type="button"
          onClick={onClose}
          className="mb-4 inline-flex items-center gap-1.5 text-xs font-bold text-slate-300 hover:text-white"
        >
          <ArrowLeft className="h-4 w-4" />
          Kembali ke Hub
        </button>

        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-500 to-purple-500">
            <Smartphone className="h-5 w-5 text-white" />
          </div>
          <div>
            <h2 className="font-heading text-xl font-extrabold text-white">Remote Host di HP</h2>
            <p className="text-xs text-slate-400">Kontrol layar TV langsung dari genggaman</p>
          </div>
        </div>

        <form onSubmit={handlePair} className="mt-5 space-y-3">
          <div>
            <label className="text-xs font-bold text-slate-300">Kode Room TV</label>
            <input
              type="text"
              value={codeInput}
              onChange={(e) => setCodeInput(e.target.value.toUpperCase().slice(0, 6))}
              placeholder="Contoh: AB12CD"
              className="mt-1 w-full rounded-xl border border-white/15 bg-slate-950/70 px-3 py-2.5 text-center font-mono text-lg font-black tracking-[0.25em] text-white uppercase focus:border-blue-400 focus:outline-none"
            />
          </div>
          <div>
            <label className="text-xs font-bold text-slate-300">PIN Host (4 Digit di Layar TV)</label>
            <input
              type="text"
              inputMode="numeric"
              value={pinInput}
              onChange={(e) => setPinInput(e.target.value.replace(/\D/g, '').slice(0, 4))}
              placeholder="••••"
              className="mt-1 w-full rounded-xl border border-white/15 bg-slate-950/70 px-3 py-2.5 text-center font-mono text-lg font-black tracking-[0.35em] text-yellow-300 focus:border-yellow-400 focus:outline-none"
            />
          </div>
          {error && <p className="text-xs font-semibold text-rose-400">{error}</p>}
          <button
            type="submit"
            disabled={pairing}
            className="w-full rounded-2xl bg-gradient-to-r from-blue-600 to-purple-600 py-3 text-sm font-extrabold text-white shadow-lg transition hover:opacity-95 disabled:opacity-60"
          >
            {pairing ? 'Menghubungkan...' : 'Hubungkan ke TV'}
          </button>
        </form>
      </div>
    );
  }

  const buzzerPlayer = players.find((p) => p.id === room.buzzerWinnerId);
  const bombHolder = players.find((p) => p.id === room.bombHolderId);
  const isFinalRound = room.currentIndex === room.questionCount - 1;

  return (
    <div className="mx-auto max-w-md space-y-4 rounded-3xl border border-white/15 bg-slate-900/95 p-5 shadow-2xl">
      <div className="flex items-center justify-between gap-2">
        <div>
          <p className="text-[10px] font-black uppercase tracking-widest text-blue-300">
            Remote Aktif · {room.code}
          </p>
          <h2 className="font-heading text-lg font-extrabold text-white">{room.title}</h2>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="rounded-xl border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-bold text-slate-200 hover:bg-white/10"
        >
          Keluar
        </button>
      </div>

      <div className="grid grid-cols-3 gap-2 rounded-2xl border border-white/10 bg-slate-950/60 p-3 text-center text-xs">
        <div>
          <p className="text-slate-400">Fase</p>
          <p className="font-extrabold uppercase text-yellow-300">{room.phase}</p>
        </div>
        <div>
          <p className="text-slate-400">Soal</p>
          <p className="font-extrabold text-white">
            {Math.min(room.currentIndex + 1, room.questionCount)}/{room.questionCount}
          </p>
        </div>
        <div>
          <p className="text-slate-400">Pemain</p>
          <p className="font-extrabold text-emerald-300">{players.length}</p>
        </div>
      </div>

      {feedback && (
        <div className="rounded-xl border border-emerald-400/30 bg-emerald-500/15 px-3 py-2 text-center text-xs font-bold text-emerald-200">
          {feedback}
        </div>
      )}

      {/* Primary controls */}
      {room.gameVariant === 'youtube_quiz' && room.phase !== 'waiting' && room.phase !== 'finished' ? (() => {
        const targetPlayer =
          players.find((p) => p.id === (selectedPlayerId || room.buzzerWinnerId)) ||
          buzzerPlayer ||
          sortedPlayers[0];
        const ptOk = room.youtubePointsCorrect ?? 100;
        const ptBad = room.youtubePointsWrong ?? -50;
        return (
          <div className="space-y-2.5 rounded-2xl border border-indigo-400/40 bg-indigo-950/40 p-3">
            <p className="text-[10px] font-black uppercase tracking-widest text-indigo-200">
              Kontrol YouTube Quiz TV
            </p>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                disabled={busy}
                onClick={() => runAction('Video Putar!', () => setFamilyYouTubePlaying(room.code, true))}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-600 py-2.5 text-xs font-extrabold text-white disabled:opacity-50"
              >
                <Play className="h-3.5 w-3.5" /> Putar Video
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => runAction('Video Pause!', () => setFamilyYouTubePlaying(room.code, false))}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-amber-400 py-2.5 text-xs font-extrabold text-slate-950 disabled:opacity-50"
              >
                <Pause className="h-3.5 w-3.5" /> Pause Video
              </button>
            </div>
            {sortedPlayers.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {sortedPlayers.map((p) => {
                  const active = targetPlayer?.id === p.id;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => setSelectedPlayerId(p.id)}
                      className={`rounded-lg px-2.5 py-1 text-[11px] font-bold border ${
                        active
                          ? 'bg-yellow-400 text-slate-950 border-yellow-400'
                          : 'bg-white/10 text-white border-white/15'
                      }`}
                    >
                      {p.displayName} ({p.score})
                    </button>
                  );
                })}
              </div>
            )}
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                disabled={busy || !targetPlayer}
                onClick={() =>
                  runAction(`${targetPlayer.displayName} BETUL (${formatPointDelta(ptOk)})`, () =>
                    judgeYouTubeBuzzerWinner({
                      room,
                      player: targetPlayer,
                      isCorrect: true,
                      keepVideoState: true,
                    })
                  )
                }
                className="inline-flex items-center justify-center gap-1 rounded-xl bg-emerald-500 py-3 text-xs font-extrabold text-slate-950 disabled:opacity-50"
              >
                <Check className="h-4 w-4" /> Betul ({formatPointDelta(ptOk)})
              </button>
              <button
                type="button"
                disabled={busy || !targetPlayer}
                onClick={() =>
                  runAction(`${targetPlayer.displayName} SALAH (${formatPointDelta(ptBad)})`, () =>
                    judgeYouTubeBuzzerWinner({
                      room,
                      player: targetPlayer,
                      isCorrect: false,
                      keepVideoState: true,
                    })
                  )
                }
                className="inline-flex items-center justify-center gap-1 rounded-xl bg-rose-500 py-3 text-xs font-extrabold text-white disabled:opacity-50"
              >
                <X className="h-4 w-4" /> Salah ({formatPointDelta(ptBad)})
              </button>
            </div>
            {targetPlayer && (
              <div className="grid grid-cols-4 gap-1.5">
                {[-100, -50, 50, 100].map((d) => (
                  <button
                    key={d}
                    type="button"
                    disabled={busy}
                    onClick={() =>
                      runAction(`${targetPlayer.displayName} ${formatPointDelta(d)}`, () =>
                        adjustFamilyPlayerScore({
                          roomCode: room.code,
                          player: targetPlayer,
                          delta: d,
                          allowNegative: true,
                        })
                      )
                    }
                    className={`rounded-lg py-1.5 text-[11px] font-extrabold disabled:opacity-50 ${
                      d > 0 ? 'bg-emerald-500/25 text-emerald-200' : 'bg-rose-500/25 text-rose-200'
                    }`}
                  >
                    {formatPointDelta(d)}
                  </button>
                ))}
              </div>
            )}
            <button
              type="button"
              disabled={busy}
              onClick={() =>
                runAction('Bel di-reset!', () =>
                  resumeYouTubeBuzzerRound(room.code, { keepVideoState: true })
                )
              }
              className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl bg-white/15 py-2.5 text-xs font-extrabold text-white disabled:opacity-50"
            >
              <RotateCcw className="h-3.5 w-3.5" /> Reset Bel Saja
            </button>
          </div>
        );
      })() : null}

      <div className="grid grid-cols-2 gap-2">
        {room.phase === 'waiting' && (
          <button
            type="button"
            disabled={busy}
            onClick={() => runAction('Game dimulai!', () => startFamilyGame(room, questionPool, players))}
            className="col-span-2 inline-flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-500 py-3.5 text-sm font-extrabold text-slate-950"
          >
            <Play className="h-4 w-4" />
            Mulai Game
          </button>
        )}

        {room.gameVariant !== 'youtube_quiz' && room.phase === 'buzzed' && buzzerPlayer && (
          <>
            <button
              type="button"
              disabled={busy}
              onClick={() =>
                runAction(`${buzzerPlayer.displayName} BETUL!`, () =>
                  judgeBuzzerWinner({ room, player: buzzerPlayer, isCorrect: true, allBuzzes: buzzes })
                )
              }
              className="inline-flex items-center justify-center gap-1.5 rounded-2xl bg-emerald-500 py-3.5 text-sm font-extrabold text-slate-950"
            >
              <Check className="h-4 w-4" />
              Betul
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() =>
                runAction(`${buzzerPlayer.displayName} SALAH`, () =>
                  judgeBuzzerWinner({ room, player: buzzerPlayer, isCorrect: false, allBuzzes: buzzes })
                )
              }
              className="inline-flex items-center justify-center gap-1.5 rounded-2xl bg-rose-500 py-3.5 text-sm font-extrabold text-white"
            >
              <X className="h-4 w-4" />
              Salah
            </button>
          </>
        )}

        {room.gameVariant !== 'youtube_quiz' && (room.phase === 'question' || room.phase === 'buzzed') && (
          <>
            <button
              type="button"
              disabled={busy}
              onClick={() =>
                runAction(room.paused ? 'Dilanjutkan' : 'Dijeda', () => toggleFamilyPause(room))
              }
              className="inline-flex items-center justify-center gap-1.5 rounded-2xl border border-white/15 bg-white/10 py-3 text-xs font-extrabold text-white"
            >
              {room.paused ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}
              {room.paused ? 'Lanjut' : 'Jeda'}
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() =>
                runAction('Jawaban dibuka di TV', async () => {
                  if (room.currentRoundMode === 'buzzer') {
                    await revealCurrentFamilyRound(room.code);
                  } else {
                    await scoreAndRevealMcqOrTyping({ room, players, answers });
                  }
                })
              }
              className="inline-flex items-center justify-center gap-1.5 rounded-2xl bg-amber-400 py-3 text-xs font-extrabold text-slate-950"
            >
              <Eye className="h-4 w-4" />
              Buka Jawaban
            </button>
          </>
        )}

        {room.gameVariant !== 'youtube_quiz' && room.phase === 'reveal' && (
          <button
            type="button"
            disabled={busy}
            onClick={() =>
              runAction('Lanjut soal berikutnya', () => advanceFamilyRound(room, questionPool, players))
            }
            className="col-span-2 inline-flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-blue-600 to-purple-600 py-3.5 text-sm font-extrabold text-white"
          >
            <SkipForward className="h-4 w-4" />
            {isFinalRound ? 'Lihat Podium Akhir' : 'Soal Berikutnya'}
          </button>
        )}

        {room.phase === 'finished' && (
          <button
            type="button"
            disabled={busy}
            onClick={() =>
              runAction('Rematch dimulai!', () => rematchFamilyRoom(room, players, questionPool))
            }
            className="col-span-2 inline-flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-yellow-400 to-pink-500 py-3.5 text-sm font-extrabold text-slate-950"
          >
            <RotateCcw className="h-4 w-4" />
            Rematch Instan (Tanpa Scan Ulang)
          </button>
        )}
      </div>

      {/* Special Mode Remote Buttons */}
      <div className="grid grid-cols-2 gap-2 border-t border-white/10 pt-3">
        <button
          type="button"
          disabled={busy}
          onClick={() =>
            runAction('Roda diputar!', async () => {
              await spinFamilyWheel(room, players);
            })
          }
          className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-purple-600/80 py-2.5 text-xs font-extrabold text-white"
        >
          <Sparkles className="h-3.5 w-3.5" />
          Putar Roda TV
        </button>

        {room.currentRoundMode === 'clue' && (
          <button
            type="button"
            disabled={busy || (room.clueStage || 1) >= 3}
            onClick={() => runAction('Petunjuk dibuka!', () => advanceClueStage(room))}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-cyan-600/80 py-2.5 text-xs font-extrabold text-white disabled:opacity-50"
          >
            <Lightbulb className="h-3.5 w-3.5" />
            Buka Clue {(room.clueStage || 1) + 1}
          </button>
        )}

        {room.currentRoundMode === 'bomb' && (
          <button
            type="button"
            disabled={busy}
            onClick={() => runAction('BOOM!', () => explodeFamilyBomb(room, bombHolder))}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-rose-600/90 py-2.5 text-xs font-extrabold text-white"
          >
            💣 Ledakkan Bom
          </button>
        )}

        {room.wagerFinalEnabled && (
          <button
            type="button"
            disabled={busy}
            onClick={() =>
              runAction(room.wagerOpen ? 'Taruhan ditutup' : 'Taruhan dibuka!', () =>
                toggleWagerPhase(room, !room.wagerOpen)
              )
            }
            className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-amber-500/85 py-2.5 text-xs font-extrabold text-slate-950"
          >
            🎲 {room.wagerOpen ? 'Tutup Taruhan' : 'Buka Taruhan'}
          </button>
        )}
      </div>

      {/* Soundboard */}
      <div className="border-t border-white/10 pt-3">
        <p className="mb-2 text-[10px] font-black uppercase tracking-wider text-slate-400">
          Soundboard Layar TV
        </p>
        <FamilySoundboard
          compact
          onTrigger={(kind) => {
            emitFamilySound(room.code, kind);
          }}
        />
      </div>

      {/* Top 4 Leaderboard Snapshot */}
      <div className="border-t border-white/10 pt-3">
        <p className="mb-2 text-[10px] font-black uppercase tracking-wider text-slate-400">
          Klasemen Cepat
        </p>
        <div className="space-y-1.5">
          {sortedPlayers.slice(0, 4).map((p, idx) => (
            <div
              key={p.id}
              className="flex items-center justify-between rounded-xl bg-slate-950/60 px-3 py-1.5 text-xs"
            >
              <span className="font-bold text-white">
                #{idx + 1} {p.displayName}
              </span>
              <span className="font-black text-yellow-300">{p.score}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
