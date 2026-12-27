import React, { useEffect, useRef } from 'react';
import { CheckCircle2, Clock, Crown, HelpCircle, Trophy } from 'lucide-react';
import type { PlayroomGameStatePayload, PlayroomPlayer } from '../types/playroom';
import { PlayerTitleBadge } from '../../components/PlayerTitleBadge';
import { QuestionFormulaHint } from '../../components/QuestionFormulaHint';
import { usePlayerAvatars } from '../../hooks/usePlayerAvatars';
import {
  FramedAvatar,
  PlayerChatBadge,
  resolvePlayerAppearance,
  usePublicAppearances,
} from '../../components/PlayerCosmeticUI';

interface GameBoardRendererProps {
  gameState: PlayroomGameStatePayload;
  players: PlayroomPlayer[];
  showScores?: boolean;
}

export const GameBoardRenderer: React.FC<GameBoardRendererProps> = ({
  gameState,
  players,
  showScores = true,
}) => {
  const playerMap = React.useMemo(() => {
    const m = new Map<string, PlayroomPlayer>();
    for (const p of players) m.set(p.id, p);
    return m;
  }, [players]);
  const playerUids = players.map((p) => p.uid);
  const avatarMap = usePlayerAvatars(playerUids);
  const { appearanceMap, adminCosmetics } = usePublicAppearances(playerUids);

  const data = gameState.data || {};
  const turnPlayer = gameState.turnPlayerId ? playerMap.get(gameState.turnPlayerId) : null;

  return (
    <div className="relative w-full h-full flex flex-col bg-[#0B1120] text-white overflow-hidden select-none">
      {/* Compact Match HUD Header */}
      <div className="flex items-center justify-between gap-4 px-5 py-3 bg-[#111827]/95 border-b border-slate-800 shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <span className="px-2.5 py-1 rounded-lg bg-[#2563EB] text-white font-display font-extrabold text-xs uppercase tracking-wider shrink-0">
            Ronde {gameState.round}/{gameState.totalRounds}
          </span>
          {turnPlayer && ['xo', 'connect', 'memory', 'draw', 'action'].includes(gameState.gameId) && (
            <span className="inline-flex items-center gap-1.5 text-sm font-bold text-slate-200 truncate">
              <span
                className="w-2.5 h-2.5 rounded-full shrink-0"
                style={{ backgroundColor: turnPlayer.color }}
              />
              Giliran: <strong className="text-[#FACC15]">{turnPlayer.displayName}</strong>
            </span>
          )}
        </div>

        <div className="flex items-center gap-4 shrink-0">
          <span
            className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-xl font-display font-extrabold text-base tabular-nums ${
              gameState.timeRemainingSec <= 5
                ? 'bg-rose-600 text-white'
                : 'bg-slate-800 text-[#FACC15]'
            }`}
          >
            <Clock className="w-4 h-4" />
            {gameState.timeRemainingSec}s
          </span>
        </div>
      </div>

      {/* Main Play Stage */}
      <div className="flex-1 min-h-0 flex gap-4 p-4">
        <div className="flex-1 min-w-0 min-h-0 flex items-center justify-center">
          {gameState.gameId === 'snake' && <SnakeStage data={data} />}
          {gameState.gameId === 'pong' && <PongStage data={data} />}
          {gameState.gameId === 'race' && <RaceStage data={data} />}
          {gameState.gameId === 'quiz' && (
            <QuizStage data={data} phase={gameState.phase} totalPlayers={players.length} />
          )}
          {gameState.gameId === 'xo' && (
            <XoStage data={data} playerMap={playerMap} />
          )}
          {gameState.gameId === 'connect' && (
            <ConnectStage data={data} playerMap={playerMap} />
          )}
          {gameState.gameId === 'memory' && <MemoryStage data={data} />}
          {gameState.gameId === 'draw' && (
            <DrawStage data={data} drawer={turnPlayer || null} phase={gameState.phase} />
          )}
          {gameState.gameId === 'bluff' && (
            <BluffStage data={data} phase={gameState.phase} />
          )}
          {gameState.gameId === 'word' && (
            <WordStage data={data} phase={gameState.phase} />
          )}
          {gameState.gameId === 'action' && (
            <ActionStage data={data} actor={turnPlayer || null} />
          )}
        </div>

        {/* Live Side Leaderboard */}
        {showScores && (
          <aside className="hidden lg:flex w-60 flex-col gap-2 bg-[#111827]/90 border border-slate-800 rounded-2xl p-3 shrink-0 overflow-y-auto">
            <div className="flex items-center gap-1.5 text-xs font-extrabold text-[#FACC15] uppercase tracking-wider px-1 pb-1 border-b border-slate-800">
              <Trophy className="w-3.5 h-3.5" /> Skor Langsung
            </div>
            {[...players]
              .sort((a, b) => b.score - a.score || a.slot - b.slot)
              .map((p, idx) => {
                const app = resolvePlayerAppearance({ uid: p.uid, appearanceMap });
                return (
                <div
                  key={p.id}
                  className="flex items-center gap-2 rounded-xl bg-slate-900/90 border border-slate-800 px-2.5 py-2"
                >
                  <span className="text-xs font-extrabold text-slate-400 w-4 tabular-nums">
                    {idx === 0 ? <Crown className="w-3.5 h-3.5 text-[#FACC15]" /> : idx + 1}
                  </span>
                  <FramedAvatar
                    avatarId={p.avatarId || 'petir'}
                    photoUrl={p.uid ? avatarMap[p.uid] : null}
                    size="sm"
                    appearance={app}
                    adminCosmetics={adminCosmetics}
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1 flex-wrap">
                      <span className="text-xs font-bold text-white truncate">
                        {p.displayName}
                      </span>
                      <PlayerChatBadge appearance={app} adminCosmetics={adminCosmetics} />
                      {p.uid && (
                        <PlayerTitleBadge uid={p.uid} className="text-[9px] py-0.5 px-1" />
                      )}
                    </div>
                    <span className="text-[10px] font-bold text-slate-400">{p.slotLabel}</span>
                  </div>
                  <span className="text-xs font-extrabold text-[#FACC15] tabular-nums">
                    {p.score}
                  </span>
                </div>
                );
              })}
          </aside>
        )}
      </div>
    </div>
  );
};

/* ---------------- 1. SNAKE ARENA ---------------- */
const SnakeStage: React.FC<{ data: Record<string, unknown> }> = ({ data }) => {
  const W = Number(data.width || 32);
  const H = Number(data.height || 20);
  const snakes = (data.snakes as Array<{
    playerId: string;
    slotLabel: string;
    name: string;
    color: string;
    alive: boolean;
    body: Array<{ x: number; y: number }>;
  }>) || [];
  const food = (data.food as Array<{ x: number; y: number }>) || [];

  return (
    <div className="w-full h-full flex items-center justify-center">
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="w-full h-full max-h-full rounded-2xl bg-[#0F172A] border-2 border-slate-700 shadow-2xl"
        preserveAspectRatio="xMidYMid meet"
      >
        {/* Subtle grid */}
        {Array.from({ length: W }).map((_, x) => (
          <line key={`vx_${x}`} x1={x} y1={0} x2={x} y2={H} stroke="#1E293B" strokeWidth={0.04} />
        ))}
        {Array.from({ length: H }).map((_, y) => (
          <line key={`hy_${y}`} x1={0} y1={y} x2={W} y2={y} stroke="#1E293B" strokeWidth={0.04} />
        ))}
        {/* Food orbs */}
        {food.map((f, i) => (
          <circle key={`f_${i}`} cx={f.x + 0.5} cy={f.y + 0.5} r={0.36} fill="#FACC15" />
        ))}
        {/* Snakes */}
        {snakes.map((s) => (
          <g key={s.playerId} opacity={s.alive ? 1 : 0.3}>
            {s.body.map((seg, i) => (
              <rect
                key={`${s.playerId}_${i}`}
                x={seg.x + 0.08}
                y={seg.y + 0.08}
                width={0.84}
                height={0.84}
                rx={i === 0 ? 0.32 : 0.18}
                fill={s.color}
                stroke={i === 0 ? '#FFFFFF' : 'none'}
                strokeWidth={i === 0 ? 0.08 : 0}
              />
            ))}
          </g>
        ))}
      </svg>
    </div>
  );
};

/* ---------------- 2. PONG ---------------- */
const PongStage: React.FC<{ data: Record<string, unknown> }> = ({ data }) => {
  const W = Number(data.width || 100);
  const H = Number(data.height || 60);
  const ball = (data.ball as { x: number; y: number }) || { x: 50, y: 30 };
  const p1 = (data.p1 as { name: string; color: string; y: number; score: number }) || {
    name: 'P1',
    color: '#2563EB',
    y: 30,
    score: 0,
  };
  const p2 = (data.p2 as { name: string; color: string; y: number; score: number }) || {
    name: 'BOT',
    color: '#FF5C8A',
    y: 30,
    score: 0,
  };

  return (
    <div className="w-full h-full flex flex-col items-center justify-center gap-2">
      <div className="flex items-center justify-between w-full max-w-4xl px-4 text-sm font-extrabold">
        <span style={{ color: p1.color }} className="flex items-center gap-2">
          {p1.name} <strong className="text-2xl text-white tabular-nums">{p1.score}</strong>
        </span>
        <span className="text-xs text-slate-400">TARGET: {String(data.targetScore || 7)} POIN</span>
        <span style={{ color: p2.color }} className="flex items-center gap-2">
          <strong className="text-2xl text-white tabular-nums">{p2.score}</strong> {p2.name}
        </span>
      </div>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="w-full max-w-4xl flex-1 min-h-0 rounded-2xl bg-[#0F172A] border-2 border-slate-700"
        preserveAspectRatio="xMidYMid meet"
      >
        <line x1={W / 2} y1={0} x2={W / 2} y2={H} stroke="#334155" strokeWidth={0.6} strokeDasharray="2 2" />
        <rect x={3} y={p1.y - 7.5} width={2.4} height={15} rx={1.2} fill={p1.color} />
        <rect x={W - 5.4} y={p2.y - 7.5} width={2.4} height={15} rx={1.2} fill={p2.color} />
        <circle cx={ball.x} cy={ball.y} r={2} fill="#FACC15" />
      </svg>
    </div>
  );
};

/* ---------------- 3. RACE ---------------- */
const RaceStage: React.FC<{ data: Record<string, unknown> }> = ({ data }) => {
  const targetLaps = Number(data.targetLaps || 3);
  const cars = (data.cars as Array<{
    playerId: string;
    slotLabel: string;
    name: string;
    color: string;
    x: number;
    y: number;
    angle: number;
    lap: number;
    rank: number;
    boosting: boolean;
  }>) || [];

  return (
    <div className="w-full h-full flex flex-col items-center justify-center gap-2">
      <div className="flex flex-wrap items-center justify-center gap-3 text-xs font-bold">
        {cars.map((c) => (
          <span
            key={c.playerId}
            className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-slate-900 border border-slate-700"
          >
            <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: c.color }} />
            <span>#{c.rank} {c.name}</span>
            <span className="text-[#FACC15] tabular-nums">Lap {Math.min(c.lap, targetLaps)}/{targetLaps}</span>
          </span>
        ))}
      </div>
      <svg
        viewBox="0 0 100 100"
        className="w-full max-w-3xl flex-1 min-h-0 rounded-2xl bg-[#064E3B] border-2 border-slate-700"
        preserveAspectRatio="xMidYMid meet"
      >
        {/* Oval Asphalt Track */}
        <rect x={10} y={12} width={80} height={76} rx={36} fill="#1E293B" stroke="#475569" strokeWidth={1.5} />
        <rect x={28} y={30} width={44} height={40} rx={20} fill="#065F46" stroke="#334155" strokeWidth={1} />
        <rect x={19} y={21} width={62} height={58} rx={28} fill="none" stroke="#FACC15" strokeWidth={0.4} strokeDasharray="3 3" opacity={0.6} />
        {/* Finish line */}
        <line x1={48} y1={70} x2={48} y2={88} stroke="#FFFFFF" strokeWidth={1.4} strokeDasharray="2 2" />
        {/* Cars */}
        {cars.map((c) => (
          <g
            key={c.playerId}
            transform={`translate(${c.x}, ${c.y}) rotate(${(c.angle * 180) / Math.PI})`}
          >
            {c.boosting && <circle cx={-3.4} cy={0} r={1.8} fill="#FACC15" opacity={0.9} />}
            <rect x={-3} y={-1.9} width={6} height={3.8} rx={1.1} fill={c.color} stroke="#FFFFFF" strokeWidth={0.5} />
            <rect x={0.6} y={-1.2} width={1.4} height={2.4} rx={0.4} fill="#E0F2FE" />
            <text
              x={0}
              y={-3.2}
              textAnchor="middle"
              fontSize={3}
              fontWeight={800}
              fill="#FFFFFF"
              transform={`rotate(${-(c.angle * 180) / Math.PI})`}
            >
              {c.slotLabel}
            </text>
          </g>
        ))}
      </svg>
    </div>
  );
};

/* ---------------- 4. QUIZ PARTY ---------------- */
const QuizStage: React.FC<{
  data: Record<string, unknown>;
  phase: string;
  totalPlayers: number;
}> = ({ data, phase, totalPlayers }) => {
  const options = (data.options as string[]) || [];
  const answeredIds = (data.answeredPlayerIds as string[]) || [];
  const correctIndex = typeof data.correctIndex === 'number' ? data.correctIndex : null;
  const optColors = ['#2563EB', '#A855F7', '#FF5C8A', '#10B981'];
  const labels = ['A', 'B', 'C', 'D'];

  return (
    <div className="w-full max-w-4xl flex flex-col justify-center gap-5 p-4">
      <div className="flex items-center justify-between text-xs font-bold text-slate-400 uppercase tracking-wider">
        <span className="inline-flex items-center gap-1.5 text-[#FACC15]">
          <HelpCircle className="w-4 h-4" /> Kategori: {String(data.category || 'Umum')}
        </span>
        <span className="tabular-nums">
          Terjawab: {answeredIds.length} / {totalPlayers}
        </span>
      </div>

      <div className="rounded-3xl bg-[#111827] border-2 border-slate-700 p-6 md:p-8 text-center shadow-xl space-y-4">
        <h2 className="font-display font-extrabold text-xl md:text-3xl leading-snug text-white">
          {String(data.question || 'Memuat soal...')}
        </h2>
        <div className="flex justify-center">
          <QuestionFormulaHint
            question={{
              question: String(data.question || ''),
              category: String(data.category || ''),
            }}
            variant="dark"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {options.map((opt, idx) => {
          const isReveal = phase === 'reveal' && correctIndex !== null;
          const isRight = isReveal && idx === correctIndex;
          const dimmed = isReveal && idx !== correctIndex;
          return (
            <div
              key={idx}
              style={{
                backgroundColor: isRight ? '#059669' : optColors[idx % 4],
                opacity: dimmed ? 0.35 : 1,
              }}
              className="rounded-2xl border-2 border-white/30 px-5 py-4 flex items-center gap-3 font-bold text-base md:text-lg text-white shadow-lg"
            >
              <span className="w-9 h-9 rounded-xl bg-black/25 flex items-center justify-center font-display font-extrabold shrink-0">
                {labels[idx]}
              </span>
              <span className="flex-1 text-left">{opt}</span>
              {isRight && <CheckCircle2 className="w-6 h-6 shrink-0" />}
            </div>
          );
        })}
      </div>

      {phase === 'reveal' && Boolean(data.explanation) && (
        <div className="rounded-2xl bg-emerald-950/80 border border-emerald-500/60 px-5 py-3 text-sm text-emerald-100 text-center">
          {String(data.explanation)}
        </div>
      )}
    </div>
  );
};

/* ---------------- 5. TIC TAC TOE (XO) ---------------- */
const XoStage: React.FC<{
  data: Record<string, unknown>;
  playerMap: Map<string, PlayroomPlayer>;
}> = ({ data, playerMap }) => {
  const board = (data.board as Array<string | null>) || Array(9).fill(null);
  const winnerId = data.winnerId as string | null;
  const draw = Boolean(data.draw);
  const winner = winnerId ? playerMap.get(winnerId) : null;

  return (
    <div className="flex flex-col items-center gap-4">
      {winner && (
        <div className="px-5 py-2 rounded-2xl bg-[#FACC15] text-[#111827] font-display font-extrabold text-lg">
          {winner.displayName} Menang!
        </div>
      )}
      {draw && (
        <div className="px-5 py-2 rounded-2xl bg-slate-700 text-white font-display font-extrabold text-lg">
          Seri!
        </div>
      )}
      <div className="grid grid-cols-3 gap-3 bg-[#111827] p-4 rounded-3xl border-2 border-slate-700">
        {board.map((cell, idx) => (
          <div
            key={idx}
            className="w-24 h-24 md:w-32 md:h-32 rounded-2xl bg-slate-900 border-2 border-slate-700 flex items-center justify-center font-display font-extrabold text-5xl md:text-6xl"
          >
            <span className={cell === 'X' ? 'text-[#2563EB]' : 'text-[#FF5C8A]'}>
              {cell || ''}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
};

/* ---------------- 6. CONNECT FOUR ---------------- */
const ConnectStage: React.FC<{
  data: Record<string, unknown>;
  playerMap: Map<string, PlayroomPlayer>;
}> = ({ data, playerMap }) => {
  const grid = (data.grid as Array<Array<string | null>>) || [];
  const winnerId = data.winnerId as string | null;
  const winner = winnerId ? playerMap.get(winnerId) : null;

  return (
    <div className="flex flex-col items-center gap-3">
      {winner && (
        <div className="px-5 py-2 rounded-2xl bg-[#FACC15] text-[#111827] font-display font-extrabold text-lg">
          {winner.displayName} Menang Connect Four!
        </div>
      )}
      <div className="rounded-3xl bg-[#1D4ED8] p-3 md:p-4 border-4 border-[#1E3A8A] shadow-2xl space-y-2">
        {grid.map((row, r) => (
          <div key={r} className="flex gap-2">
            {row.map((cell, c) => {
              const owner = cell ? playerMap.get(cell) : null;
              return (
                <div
                  key={`${r}_${c}`}
                  className="w-10 h-10 md:w-14 md:h-14 rounded-full border-2 border-[#1E3A8A] shadow-inner"
                  style={{
                    backgroundColor: owner ? owner.color : '#0B1120',
                  }}
                />
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
};

/* ---------------- 7. MEMORY ---------------- */
const MemoryStage: React.FC<{ data: Record<string, unknown> }> = ({ data }) => {
  const cards = (data.cards as Array<{
    idx: number;
    revealed: boolean;
    matched: boolean;
    symbol: string | null;
  }>) || [];

  return (
    <div className="grid grid-cols-4 gap-3 w-full max-w-2xl">
      {cards.map((card) => (
        <div
          key={card.idx}
          className={`aspect-square rounded-2xl border-2 flex items-center justify-center text-3xl md:text-5xl font-extrabold transition-all ${
            card.matched
              ? 'bg-emerald-600/30 border-emerald-400'
              : card.revealed
                ? 'bg-white text-slate-900 border-[#FACC15]'
                : 'bg-[#1E293B] border-slate-600 text-[#FACC15]'
          }`}
        >
          {card.revealed && card.symbol ? card.symbol : '?'}
        </div>
      ))}
    </div>
  );
};

/* ---------------- 8. DRAW ---------------- */
const DrawStage: React.FC<{
  data: Record<string, unknown>;
  drawer: PlayroomPlayer | null;
  phase: string;
}> = ({ data, drawer, phase }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const strokes = (data.strokes as Array<{
    x1: number; y1: number; x2: number; y2: number; color: string; size: number;
  }>) || [];
  const guesses = (data.guesses as Array<{ name: string; text: string; correct: boolean }>) || [];

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.lineCap = 'round';
    for (const s of strokes) {
      ctx.strokeStyle = s.color;
      ctx.lineWidth = s.size * 1.4;
      ctx.beginPath();
      ctx.moveTo(s.x1 * canvas.width, s.y1 * canvas.height);
      ctx.lineTo(s.x2 * canvas.width, s.y2 * canvas.height);
      ctx.stroke();
    }
  }, [strokes]);

  return (
    <div className="w-full h-full flex gap-4 items-stretch justify-center min-h-0">
      <div className="flex-1 flex flex-col gap-2 min-w-0">
        <div className="flex items-center justify-between text-sm font-bold px-2">
          <span>
            Penggambar: <strong className="text-[#FACC15]">{drawer?.displayName || '-'}</strong>
          </span>
          <span className="font-mono tracking-[0.25em] text-lg text-white">
            {phase === 'reveal' && data.revealedWord
              ? `JAWABAN: ${String(data.revealedWord)}`
              : String(data.hint || '_ _ _')}
          </span>
        </div>
        <div className="flex-1 min-h-0 rounded-2xl overflow-hidden border-4 border-slate-700 bg-white flex items-center justify-center">
          <canvas ref={canvasRef} width={800} height={500} className="w-full h-full object-contain" />
        </div>
      </div>

      <div className="w-56 hidden md:flex flex-col gap-2 bg-[#111827] border border-slate-800 rounded-2xl p-3 overflow-y-auto">
        <p className="text-xs font-extrabold uppercase text-[#FF5C8A]">Tebakan Masuk</p>
        {guesses.length === 0 ? (
          <p className="text-xs text-slate-500">Belum ada tebakan...</p>
        ) : (
          guesses.map((g, i) => (
            <div
              key={i}
              className={`rounded-xl px-2.5 py-1.5 text-xs ${
                g.correct ? 'bg-emerald-900/70 text-emerald-200 font-bold' : 'bg-slate-800 text-slate-200'
              }`}
            >
              <strong>{g.name}:</strong> {g.text}
            </div>
          ))
        )}
      </div>
    </div>
  );
};

/* ---------------- 9. BLUFF ---------------- */
const BluffStage: React.FC<{ data: Record<string, unknown>; phase: string }> = ({
  data,
  phase,
}) => {
  const subPhase = String(data.subPhase || 'write');
  const options = (data.options as Array<{ id: string; text: string }>) || [];

  return (
    <div className="w-full max-w-4xl flex flex-col items-center gap-5 text-center p-4">
      <span className="px-3 py-1 rounded-xl bg-[#A855F7] text-white text-xs font-extrabold uppercase tracking-wider">
        {subPhase === 'write'
          ? 'Tulis Jawaban Palsu di HP!'
          : subPhase === 'vote'
            ? 'Pilih Mana Jawaban Asli!'
            : 'Jawaban Terungkap!'}
      </span>

      <div className="w-full rounded-3xl bg-[#111827] border-2 border-slate-700 p-6 md:p-8">
        <h2 className="font-display font-extrabold text-xl md:text-3xl text-white">
          {String(data.prompt || '')}
        </h2>
      </div>

      {subPhase === 'write' && (
        <p className="text-lg font-bold text-[#FACC15] tabular-nums">
          Jawaban masuk: {String(data.submittedCount || 0)}
        </p>
      )}

      {(subPhase === 'vote' || phase === 'reveal') && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 w-full">
          {options.map((o) => {
            const isReal = phase === 'reveal' && o.id === 'real';
            return (
              <div
                key={o.id}
                className={`rounded-2xl p-4 border-2 font-bold text-base md:text-lg ${
                  isReal
                    ? 'bg-emerald-600 border-white text-white'
                    : 'bg-slate-800 border-slate-600 text-slate-100'
                }`}
              >
                {o.text}
                {isReal && <span className="ml-2 text-xs bg-black/25 px-2 py-0.5 rounded">ASLI</span>}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

/* ---------------- 10. WORD BATTLE ---------------- */
const WordStage: React.FC<{ data: Record<string, unknown>; phase: string }> = ({
  data,
  phase,
}) => {
  const solvedNames = (data.solvedNames as string[]) || [];
  return (
    <div className="w-full max-w-3xl text-center space-y-5 p-4">
      <p className="text-xs font-extrabold uppercase tracking-wider text-[#06B6D4]">
        Kategori: {String(data.category || '')}
      </p>
      <div className="rounded-3xl bg-[#111827] border-2 border-[#06B6D4] p-6 md:p-8 space-y-3">
        <p className="font-display font-extrabold text-3xl md:text-5xl tracking-[0.2em] text-[#FACC15]">
          {phase === 'reveal' && data.revealedWord
            ? String(data.revealedWord)
            : String(data.letters || '')}
        </p>
        <p className="text-sm text-slate-300">Petunjuk: {String(data.hint || '')}</p>
      </div>
      {solvedNames.length > 0 && (
        <div className="flex flex-wrap justify-center gap-2">
          {solvedNames.map((n, i) => (
            <span
              key={i}
              className="px-3 py-1 rounded-xl bg-emerald-600 text-white text-xs font-bold"
            >
              ✓ {n}
            </span>
          ))}
        </div>
      )}
    </div>
  );
};

/* ---------------- 11. ACTION (CHARADES) ---------------- */
const ActionStage: React.FC<{
  data: Record<string, unknown>;
  actor: PlayroomPlayer | null;
}> = ({ data, actor }) => {
  return (
    <div className="text-center space-y-6 p-6 max-w-2xl">
      <span className="px-4 py-1.5 rounded-xl bg-orange-500 text-white font-display font-extrabold text-sm uppercase">
        Tebak Gaya & Akting
      </span>
      <h2 className="font-display font-extrabold text-3xl md:text-5xl text-white">
        {actor?.displayName || 'Pemain'} Sedang Memeragakan!
      </h2>
      <p className="text-slate-300 text-base">
        Kata rahasia hanya muncul di layar HP peraga. Tebak secepatnya di ruangan!
      </p>
      <div className="flex items-center justify-center gap-6">
        <div className="rounded-2xl bg-emerald-900/60 border border-emerald-500 px-6 py-4">
          <p className="text-xs font-bold text-emerald-300 uppercase">Berhasil</p>
          <p className="font-display font-extrabold text-4xl text-white tabular-nums">
            {String(data.roundCorrect || 0)}
          </p>
        </div>
        <div className="rounded-2xl bg-slate-800 border border-slate-600 px-6 py-4">
          <p className="text-xs font-bold text-slate-400 uppercase">Lewat</p>
          <p className="font-display font-extrabold text-4xl text-white tabular-nums">
            {String(data.roundSkip || 0)}
          </p>
        </div>
      </div>
    </div>
  );
};
