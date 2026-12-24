import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Flag, Lightbulb, RotateCcw, Undo2 } from 'lucide-react';
import { ArcadeAiDifficulty, ArcadeLiveStateSnapshot, ArcadeMatchDoc } from '../../types/arcade';
import {
  applyChessMove,
  ChessColor,
  ChessState,
  chooseChessAiMove,
  createInitialChessState,
  getChessStatus,
  getLegalMoves,
  getMaterialAdvantage,
  indexToSquare,
  isInCheck,
  parseFen,
  PIECE_UNICODE,
  stateToFen,
} from '../../arcade/engines/chessEngine';
import { updateArcadeMatchState } from '../../lib/arcadeService';

const TIMER_OPTIONS = [
  { id: 'none', label: 'Santai (∞)', baseMs: 0, incMs: 0 },
  { id: '1+0', label: '1+0 Bullet', baseMs: 60_000, incMs: 0 },
  { id: '3+0', label: '3+0 Blitz', baseMs: 180_000, incMs: 0 },
  { id: '3+2', label: '3+2 Blitz', baseMs: 180_000, incMs: 2000 },
  { id: '5+0', label: '5+0 Blitz', baseMs: 300_000, incMs: 0 },
  { id: '10+0', label: '10+0 Rapid', baseMs: 600_000, incMs: 0 },
];

function formatClock(ms: number): string {
  const sec = Math.max(0, Math.ceil(ms / 1000));
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

export const ChessBoardView: React.FC<{
  state: ChessState;
  flipped?: boolean;
  selectedIdx?: number | null;
  legalTargets?: number[];
  hintMove?: { from: number; to: number } | null;
  onSquareClick?: (idx: number) => void;
  interactive?: boolean;
  sizeClass?: string;
}> = ({
  state,
  flipped = false,
  selectedIdx = null,
  legalTargets = [],
  hintMove = null,
  onSquareClick,
  interactive = true,
  sizeClass = 'w-full max-w-[460px]',
}) => {
  const kingInCheckColor: ChessColor | null = isInCheck(state.board, state.turn) ? state.turn : null;
  const order = useMemo(() => {
    const arr = Array.from({ length: 64 }, (_, i) => i);
    return flipped ? arr.reverse() : arr;
  }, [flipped]);

  return (
    <div
      className={`${sizeClass} aspect-square grid grid-cols-8 rounded-2xl overflow-hidden border-4 border-slate-900 shadow-lg select-none`}
    >
      {order.map((idx) => {
        const r = Math.floor(idx / 8);
        const c = idx % 8;
        const isDark = (r + c) % 2 === 1;
        const piece = state.board[idx];
        const isSelected = selectedIdx === idx;
        const isTarget = legalTargets.includes(idx);
        const isLast = state.lastMove && (state.lastMove.from === idx || state.lastMove.to === idx);
        const isHint = hintMove && (hintMove.from === idx || hintMove.to === idx);
        const isCheckedKing =
          kingInCheckColor && piece?.type === 'k' && piece.color === kingInCheckColor;

        let bg = isDark ? 'bg-[#64748B]' : 'bg-[#F8FAFC]';
        if (isLast) bg = isDark ? 'bg-[#CA8A04]/80' : 'bg-[#FACC15]/70';
        if (isHint) bg = 'bg-[#A855F7]/75';
        if (isSelected) bg = 'bg-[#2563EB]';
        if (isCheckedKing) bg = 'bg-rose-500';

        const showRank = flipped ? c === 7 : c === 0;
        const showFile = flipped ? r === 0 : r === 7;

        return (
          <button
            key={idx}
            type="button"
            disabled={!interactive}
            onClick={() => onSquareClick?.(idx)}
            aria-label={`Kotak ${indexToSquare(idx)}${piece ? ` ${piece.color === 'w' ? 'putih' : 'hitam'} ${piece.type}` : ''}`}
            className={`relative aspect-square flex items-center justify-center ${bg} ${
              interactive ? 'cursor-pointer hover:brightness-95' : 'cursor-default'
            } transition-colors`}
          >
            {showRank && (
              <span className="absolute top-0.5 left-1 text-[9px] sm:text-[10px] font-bold opacity-60 text-slate-900">
                {8 - r}
              </span>
            )}
            {showFile && (
              <span className="absolute bottom-0.5 right-1 text-[9px] sm:text-[10px] font-bold opacity-60 text-slate-900">
                {'abcdefgh'[c]}
              </span>
            )}
            {piece && (
              <span
                className={`text-2xl sm:text-4xl leading-none drop-shadow-[0_1px_1px_rgba(0,0,0,0.45)] ${
                  piece.color === 'w' ? 'text-white' : 'text-[#111827]'
                }`}
                style={
                  piece.color === 'w'
                    ? { WebkitTextStroke: '1px #111827' }
                    : undefined
                }
              >
                {PIECE_UNICODE[`${piece.color}${piece.type}`]}
              </span>
            )}
            {isTarget && !piece && (
              <span className="w-3 h-3 sm:w-3.5 sm:h-3.5 rounded-full bg-slate-900/35 pointer-events-none" />
            )}
            {isTarget && piece && (
              <span className="absolute inset-0.5 rounded-full border-4 border-slate-900/45 pointer-events-none" />
            )}
          </button>
        );
      })}
    </div>
  );
};

interface ChessGameProps {
  mode: 'solo' | 'duel' | 'party';
  myUid?: string;
  onlineMatch?: ArcadeMatchDoc | null;
  onFinishLocal?: (params: {
    result: 'win' | 'loss' | 'draw';
    score: number;
    durationSec: number;
    difficulty: ArcadeAiDifficulty;
  }) => void;
  onFinishOnline?: (winnerUid: string, reason: string) => void;
  onLiveState?: (snap: ArcadeLiveStateSnapshot) => void;
}

export const ChessGame: React.FC<ChessGameProps> = ({
  mode,
  myUid = '',
  onlineMatch = null,
  onFinishLocal,
  onFinishOnline,
  onLiveState,
}) => {
  const isOnline = (mode === 'duel' || mode === 'party') && Boolean(onlineMatch);

  // Solo setup & state
  const [difficulty, setDifficulty] = useState<ArcadeAiDifficulty>('medium');
  const [playerColor, setPlayerColor] = useState<ChessColor>('w');
  const [timerPreset, setTimerPreset] = useState(TIMER_OPTIONS[0]);
  const [soloState, setSoloState] = useState<ChessState>(() => createInitialChessState());
  const [soloHistoryStack, setSoloHistoryStack] = useState<ChessState[]>([]);
  const [clocks, setClocks] = useState<{ w: number; b: number }>({ w: 0, b: 0 });
  const [timeoutWinner, setTimeoutWinner] = useState<ChessColor | null>(null);
  const [resigned, setResigned] = useState<ChessColor | null>(null);
  const [aiThinking, setAiThinking] = useState(false);
  const [hintMove, setHintMove] = useState<{ from: number; to: number } | null>(null);
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);
  const [pendingPromo, setPendingPromo] = useState<{ from: number; to: number } | null>(null);
  const startedAtRef = useRef<number>(Date.now());
  const reportedEndRef = useRef<boolean>(false);

  // Parse online chess state
  const onlineState = useMemo<ChessState>(() => {
    if (!onlineMatch) return createInitialChessState();
    try {
      const parsed = JSON.parse(onlineMatch.stateJson || '{}') as {
        fen?: string;
        positionCounts?: Record<string, number>;
        lastMove?: { from: number; to: number } | null;
      };
      const base = parsed.fen ? parseFen(parsed.fen) : createInitialChessState();
      return {
        ...base,
        positionCounts: parsed.positionCounts || base.positionCounts,
        history: onlineMatch.moveHistory || [],
        lastMove: parsed.lastMove || null,
      };
    } catch {
      return createInitialChessState();
    }
  }, [onlineMatch]);

  const activeState = isOnline ? onlineState : soloState;
  const seatColor: ChessColor = useMemo(() => {
    if (!isOnline || !onlineMatch) return playerColor;
    const p = onlineMatch.players[myUid];
    if (!p) return 'w';
    return p.seat === 0 ? 'w' : 'b';
  }, [isOnline, onlineMatch, myUid, playerColor]);

  const isPlayerInOnlineMatch =
    isOnline && onlineMatch && Boolean(onlineMatch.players[myUid]) && onlineMatch.players[myUid].seat <= 1;

  const isMyTurn = isOnline
    ? Boolean(
        onlineMatch?.status === 'playing' &&
          isPlayerInOnlineMatch &&
          activeState.turn === seatColor
      )
    : activeState.turn === playerColor && !timeoutWinner && !resigned;

  const status = getChessStatus(activeState);
  const isFinished =
    status === 'checkmate' ||
    status === 'stalemate' ||
    status === 'draw_repetition' ||
    status === 'draw_fifty' ||
    status === 'draw_insufficient' ||
    timeoutWinner !== null ||
    resigned !== null ||
    onlineMatch?.status === 'finished';

  const legalTargets = useMemo(() => {
    if (selectedIdx === null || isFinished || !isMyTurn) return [];
    return getLegalMoves(activeState, selectedIdx).map((m) => m.to);
  }, [activeState, selectedIdx, isFinished, isMyTurn]);

  const material = useMemo(() => getMaterialAdvantage(activeState.board), [activeState.board]);

  const resetSolo = (color = playerColor, preset = timerPreset) => {
    setSoloState(createInitialChessState());
    setSoloHistoryStack([]);
    setSelectedIdx(null);
    setHintMove(null);
    setPendingPromo(null);
    setTimeoutWinner(null);
    setResigned(null);
    setAiThinking(false);
    setClocks({ w: preset.baseMs, b: preset.baseMs });
    startedAtRef.current = Date.now();
    reportedEndRef.current = false;
  };

  // Solo clock ticker
  useEffect(() => {
    if (isOnline || isFinished || timerPreset.baseMs === 0) return;
    const id = window.setInterval(() => {
      setClocks((prev) => {
        const key = soloState.turn;
        const nextVal = Math.max(0, prev[key] - 250);
        if (nextVal === 0 && prev[key] > 0) {
          setTimeoutWinner(key === 'w' ? 'b' : 'w');
        }
        return { ...prev, [key]: nextVal };
      });
    }, 250);
    return () => window.clearInterval(id);
  }, [isOnline, isFinished, timerPreset.baseMs, soloState.turn]);

  // Report solo end once
  useEffect(() => {
    if (isOnline || !isFinished || reportedEndRef.current) return;
    reportedEndRef.current = true;
    let result: 'win' | 'loss' | 'draw' = 'draw';
    if (timeoutWinner) result = timeoutWinner === playerColor ? 'win' : 'loss';
    else if (resigned) result = resigned === playerColor ? 'loss' : 'win';
    else if (status === 'checkmate') result = activeState.turn === playerColor ? 'loss' : 'win';
    const diffMult =
      difficulty === 'expert' ? 2 : difficulty === 'hard' ? 1.5 : difficulty === 'medium' ? 1.2 : 1;
    const score = result === 'win' ? Math.round(300 * diffMult) : result === 'draw' ? 120 : 40;
    onFinishLocal?.({
      result,
      score,
      durationSec: Math.max(1, Math.round((Date.now() - startedAtRef.current) / 1000)),
      difficulty,
    });
  }, [isOnline, isFinished, timeoutWinner, resigned, status, activeState.turn, playerColor, difficulty, onFinishLocal]);

  // Solo AI turn
  useEffect(() => {
    if (isOnline || isFinished || activeState.turn === playerColor) return;
    setAiThinking(true);
    const t = window.setTimeout(() => {
      const move = chooseChessAiMove(soloState, difficulty);
      if (move) {
        const applied = applyChessMove(soloState, move.from, move.to, move.promotion);
        if (applied) {
          setSoloHistoryStack((prev) => [...prev, soloState]);
          setSoloState(applied.nextState);
          if (timerPreset.incMs > 0) {
            setClocks((prev) => ({
              ...prev,
              [soloState.turn]: prev[soloState.turn] + timerPreset.incMs,
            }));
          }
        }
      }
      setAiThinking(false);
    }, difficulty === 'expert' ? 280 : 380);
    return () => window.clearTimeout(t);
  }, [isOnline, isFinished, activeState.turn, playerColor, soloState, difficulty, timerPreset.incMs]);

  const executeMove = async (from: number, to: number, promotion?: 'q' | 'r' | 'b' | 'n') => {
    const applied = applyChessMove(activeState, from, to, promotion);
    if (!applied) return;
    setSelectedIdx(null);
    setHintMove(null);
    setPendingPromo(null);

    if (!isOnline) {
      setSoloHistoryStack((prev) => [...prev, soloState]);
      setSoloState(applied.nextState);
      if (timerPreset.incMs > 0) {
        setClocks((prev) => ({
          ...prev,
          [soloState.turn]: prev[soloState.turn] + timerPreset.incMs,
        }));
      }
      return;
    }

    if (!onlineMatch) return;
    const nextStatus = getChessStatus(applied.nextState);
    const nextTurnUid =
      onlineMatch.playerUids.find((uid) => onlineMatch.players[uid]?.seat === (applied.nextState.turn === 'w' ? 0 : 1)) ||
      '';
    const ended =
      nextStatus === 'checkmate' ||
      nextStatus === 'stalemate' ||
      nextStatus === 'draw_repetition' ||
      nextStatus === 'draw_fifty' ||
      nextStatus === 'draw_insufficient';

    const winnerUid = ended
      ? nextStatus === 'checkmate'
        ? myUid
        : 'draw'
      : '';
    const winReason = ended
      ? nextStatus === 'checkmate'
        ? 'Checkmate!'
        : nextStatus === 'stalemate'
          ? 'Stalemate (Seri)'
          : nextStatus === 'draw_repetition'
            ? 'Remis (3x Repetisi)'
            : nextStatus === 'draw_fifty'
              ? 'Remis (Aturan 50 langkah)'
              : 'Remis (Material kurang)'
      : '';

    const updatedPlayers = { ...onlineMatch.players };
    if (onlineMatch.baseTimeMs && onlineMatch.baseTimeMs > 0 && updatedPlayers[myUid]) {
      const elapsed = Math.max(0, Date.now() - onlineMatch.turnStartedAtMs);
      const prevRem = updatedPlayers[myUid].timeRemainingMs ?? onlineMatch.baseTimeMs;
      updatedPlayers[myUid] = {
        ...updatedPlayers[myUid],
        timeRemainingMs: Math.max(0, prevRem - elapsed + (onlineMatch.incrementMs || 0)),
      };
    }

    await updateArcadeMatchState(onlineMatch.id, {
      stateJson: JSON.stringify({
        fen: stateToFen(applied.nextState),
        positionCounts: applied.nextState.positionCounts,
        lastMove: applied.nextState.lastMove,
      }),
      moveHistory: applied.nextState.history,
      lastMoveText: applied.move.san || '',
      turnUid: ended ? '' : nextTurnUid,
      turnStartedAtMs: Date.now(),
      players: updatedPlayers,
      status: ended ? 'finished' : 'playing',
      winnerUid,
      winReason,
    });
    if (ended) {
      onFinishOnline?.(winnerUid, winReason);
    }
  };

  const handleSquareClick = (idx: number) => {
    if (isFinished || !isMyTurn) return;
    const piece = activeState.board[idx];
    if (selectedIdx === null) {
      if (piece && piece.color === activeState.turn) {
        setSelectedIdx(idx);
      }
      return;
    }
    if (idx === selectedIdx) {
      setSelectedIdx(null);
      return;
    }
    const moves = getLegalMoves(activeState, selectedIdx).filter((m) => m.to === idx);
    if (moves.length > 0) {
      if (moves.some((m) => m.promotion)) {
        setPendingPromo({ from: selectedIdx, to: idx });
        return;
      }
      void executeMove(selectedIdx, idx);
      return;
    }
    if (piece && piece.color === activeState.turn) {
      setSelectedIdx(idx);
    } else {
      setSelectedIdx(null);
    }
  };

  const handleHint = () => {
    if (isOnline || isFinished || !isMyTurn) return;
    const best = chooseChessAiMove(soloState, 'hard');
    if (best) setHintMove({ from: best.from, to: best.to });
  };

  const handleUndo = () => {
    if (isOnline || soloHistoryStack.length === 0) return;
    // Undo back to player's turn
    const steps = activeState.turn === playerColor && soloHistoryStack.length >= 2 ? 2 : 1;
    const targetIdx = Math.max(0, soloHistoryStack.length - steps);
    setSoloState(soloHistoryStack[targetIdx]);
    setSoloHistoryStack((prev) => prev.slice(0, targetIdx));
    setSelectedIdx(null);
    setHintMove(null);
    setTimeoutWinner(null);
    setResigned(null);
  };

  const statusText = useMemo(() => {
    if (onlineMatch?.status === 'finished' && onlineMatch.winReason) {
      return onlineMatch.winnerUid === 'draw'
        ? `Seri · ${onlineMatch.winReason}`
        : `Selesai · ${onlineMatch.winReason}`;
    }
    if (timeoutWinner) return `Waktu habis! ${timeoutWinner === 'w' ? 'Putih' : 'Hitam'} menang!`;
    if (resigned) return `${resigned === 'w' ? 'Putih' : 'Hitam'} menyerah.`;
    if (status === 'checkmate')
      return `Skakmat! ${activeState.turn === 'w' ? 'Hitam' : 'Putih'} menang!`;
    if (status === 'stalemate') return 'Stalemate — Seri!';
    if (status === 'draw_repetition') return 'Remis — 3× pengulangan posisi!';
    if (status === 'draw_fifty') return 'Remis — Aturan 50 langkah!';
    if (status === 'draw_insufficient') return 'Remis — Material tidak cukup!';
    if (status === 'check')
      return `Skak! Giliran ${activeState.turn === 'w' ? 'Putih' : 'Hitam'}`;
    if (aiThinking) return 'AI sedang berpikir...';
    return isOnline
      ? isMyTurn
        ? `Giliranmu (${seatColor === 'w' ? 'Putih' : 'Hitam'})`
        : isPlayerInOnlineMatch
          ? `Menunggu lawan (${activeState.turn === 'w' ? 'Putih' : 'Hitam'})`
          : `Mode Penonton · Giliran ${activeState.turn === 'w' ? 'Putih' : 'Hitam'}`
      : `Giliran ${activeState.turn === 'w' ? 'Putih' : 'Hitam'}`;
  }, [onlineMatch, timeoutWinner, resigned, status, activeState.turn, aiThinking, isOnline, isMyTurn, seatColor, isPlayerInOnlineMatch]);

  // Emit live snapshot for HAH?! TV (Solo + Duel + Party)
  useEffect(() => {
    if (!onLiveState) return;
    onLiveState({
      stateJson: JSON.stringify({
        fen: stateToFen(activeState),
        positionCounts: activeState.positionCounts,
        lastMove: activeState.lastMove,
      }),
      label: statusText,
      status: isFinished ? 'finished' : 'playing',
      moveHistory: activeState.history.slice(-40),
      winnerText: isFinished ? statusText : '',
    });
  }, [onLiveState, activeState, statusText, isFinished]);

  const movePairs = useMemo(() => {
    const pairs: Array<{ num: number; w: string; b: string }> = [];
    for (let i = 0; i < activeState.history.length; i += 2) {
      pairs.push({
        num: i / 2 + 1,
        w: activeState.history[i] || '',
        b: activeState.history[i + 1] || '',
      });
    }
    return pairs;
  }, [activeState.history]);

  return (
    <div className="space-y-4">
      {!isOnline && (
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <select
            value={difficulty}
            onChange={(e) => setDifficulty(e.target.value as ArcadeAiDifficulty)}
            className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 font-semibold"
          >
            <option value="easy">AI: Mudah</option>
            <option value="medium">AI: Sedang</option>
            <option value="hard">AI: Sulit</option>
            <option value="expert">AI: Expert</option>
          </select>
          <select
            value={playerColor}
            onChange={(e) => {
              const c = e.target.value as ChessColor;
              setPlayerColor(c);
              resetSolo(c, timerPreset);
            }}
            className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 font-semibold"
          >
            <option value="w">Main Putih</option>
            <option value="b">Main Hitam</option>
          </select>
          <select
            value={timerPreset.id}
            onChange={(e) => {
              const p = TIMER_OPTIONS.find((t) => t.id === e.target.value) || TIMER_OPTIONS[0];
              setTimerPreset(p);
              resetSolo(playerColor, p);
            }}
            className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 font-semibold"
          >
            {TIMER_OPTIONS.map((t) => (
              <option key={t.id} value={t.id}>
                {t.label}
              </option>
            ))}
          </select>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,480px)_1fr] gap-5 items-start">
        <div className="space-y-3 flex flex-col items-center">
          {/* Status banner */}
          <div className="w-full max-w-[460px] flex items-center justify-between gap-2 rounded-2xl bg-slate-100 dark:bg-slate-800 px-4 py-2.5 text-sm font-bold">
            <span>{statusText}</span>
            <span className="text-xs font-mono text-slate-500">
              {material.white - material.black === 0
                ? 'Seimbang'
                : material.white > material.black
                  ? `Putih +${material.white - material.black}`
                  : `Hitam +${material.black - material.white}`}
            </span>
          </div>

          {!isOnline && timerPreset.baseMs > 0 && (
            <div className="w-full max-w-[460px] grid grid-cols-2 gap-2 text-xs font-mono font-bold">
              <div className={`rounded-xl px-3 py-2 flex justify-between ${activeState.turn === 'w' ? 'bg-[#FACC15] text-[#111827]' : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800'}`}>
                <span>Putih</span>
                <span>{formatClock(clocks.w)}</span>
              </div>
              <div className={`rounded-xl px-3 py-2 flex justify-between ${activeState.turn === 'b' ? 'bg-[#111827] text-white' : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800'}`}>
                <span>Hitam</span>
                <span>{formatClock(clocks.b)}</span>
              </div>
            </div>
          )}

          <ChessBoardView
            state={activeState}
            flipped={seatColor === 'b'}
            selectedIdx={selectedIdx}
            legalTargets={legalTargets}
            hintMove={hintMove}
            onSquareClick={handleSquareClick}
            interactive={!isFinished && isMyTurn}
          />

          {/* Promotion picker */}
          {pendingPromo && (
            <div className="w-full max-w-[460px] rounded-2xl bg-[#FACC15] text-[#111827] border-2 border-slate-900 p-3 flex items-center justify-between gap-2">
              <span className="text-xs font-extrabold">Promosi pion ke:</span>
              <div className="flex gap-2">
                {(['q', 'r', 'b', 'n'] as const).map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => void executeMove(pendingPromo.from, pendingPromo.to, p)}
                    className="w-10 h-10 rounded-xl bg-white border-2 border-slate-900 text-2xl flex items-center justify-center cursor-pointer"
                  >
                    {PIECE_UNICODE[`${activeState.turn}${p}`]}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Controls */}
          <div className="w-full max-w-[460px] flex flex-wrap gap-2">
            {!isOnline && (
              <>
                <button
                  type="button"
                  onClick={handleUndo}
                  disabled={soloHistoryStack.length === 0}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-slate-200 dark:bg-slate-800 text-xs font-bold px-3.5 py-2 cursor-pointer disabled:opacity-40"
                >
                  <Undo2 className="w-3.5 h-3.5" /> Undo
                </button>
                <button
                  type="button"
                  onClick={handleHint}
                  disabled={isFinished || !isMyTurn}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#A855F7] text-white text-xs font-bold px-3.5 py-2 cursor-pointer disabled:opacity-40"
                >
                  <Lightbulb className="w-3.5 h-3.5" /> Petunjuk
                </button>
                <button
                  type="button"
                  onClick={() => resetSolo()}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#2563EB] text-white text-xs font-bold px-3.5 py-2 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" /> Main Lagi
                </button>
              </>
            )}
            {!isFinished && (isOnline ? isPlayerInOnlineMatch : true) && (
              <button
                type="button"
                onClick={async () => {
                  if (!isOnline) {
                    setResigned(playerColor);
                  } else if (onlineMatch) {
                    const winnerUid = onlineMatch.playerUids.find((u) => u !== myUid) || '';
                    await updateArcadeMatchState(onlineMatch.id, {
                      status: 'finished',
                      winnerUid,
                      winReason: 'Lawan menyerah',
                    });
                    onFinishOnline?.(winnerUid, 'Lawan menyerah');
                  }
                }}
                className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 text-white text-xs font-bold px-3.5 py-2 cursor-pointer ml-auto"
              >
                <Flag className="w-3.5 h-3.5" /> Menyerah
              </button>
            )}
          </div>
        </div>

        {/* Move History (SAN) */}
        <aside className="rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 p-4 space-y-3">
          <h3 className="font-display font-extrabold text-sm">Riwayat Langkah (SAN)</h3>
          {movePairs.length === 0 ? (
            <p className="text-xs text-slate-500">Belum ada langkah dimainkan.</p>
          ) : (
            <div className="max-h-72 overflow-y-auto space-y-1 text-xs font-mono">
              {movePairs.map((pair) => (
                <div key={pair.num} className="grid grid-cols-[28px_1fr_1fr] gap-2 px-2 py-1 rounded-lg odd:bg-white/70 dark:odd:bg-slate-900/50">
                  <span className="text-slate-400">{pair.num}.</span>
                  <span className="font-semibold">{pair.w}</span>
                  <span className="font-semibold">{pair.b}</span>
                </div>
              ))}
            </div>
          )}
        </aside>
      </div>
    </div>
  );
};
