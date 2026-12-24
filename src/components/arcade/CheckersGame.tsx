import React, { useEffect, useMemo, useRef, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { ArcadeAiDifficulty, ArcadeLiveStateSnapshot, ArcadeMatchDoc } from '../../types/arcade';
import {
  applyCheckerMove,
  checkCheckersWinner,
  CheckerCell,
  chooseCheckersAiMove,
  createCheckersBoard,
  getCheckerMoves,
} from '../../arcade/engines/boardEngines';
import { updateArcadeMatchState } from '../../lib/arcadeService';

export const CheckersBoardView: React.FC<{
  board: CheckerCell[];
  selectedIdx?: number | null;
  targetIndices?: number[];
  onCellClick?: (idx: number) => void;
  interactive?: boolean;
}> = ({ board, selectedIdx = null, targetIndices = [], onCellClick, interactive = true }) => (
  <div className="w-full max-w-[420px] mx-auto aspect-square grid grid-cols-8 rounded-2xl overflow-hidden border-4 border-slate-900 shadow-lg">
    {board.map((cell, idx) => {
      const r = Math.floor(idx / 8);
      const c = idx % 8;
      const dark = (r + c) % 2 === 1;
      const isSelected = selectedIdx === idx;
      const isTarget = targetIndices.includes(idx);
      const isP1 = cell === 1 || cell === 3;
      const isKing = cell === 3 || cell === 4;

      return (
        <button
          key={idx}
          type="button"
          disabled={!interactive}
          onClick={() => onCellClick?.(idx)}
          className={`relative aspect-square flex items-center justify-center ${
            isSelected
              ? 'bg-[#2563EB]'
              : isTarget
                ? 'bg-emerald-500/80'
                : dark
                  ? 'bg-slate-700'
                  : 'bg-slate-100'
          } ${interactive ? 'cursor-pointer' : 'cursor-default'}`}
        >
          {cell !== 0 && (
            <span
              className={`w-[72%] h-[72%] rounded-full border-2 border-slate-900 flex items-center justify-center text-sm font-extrabold shadow ${
                isP1 ? 'bg-[#FACC15] text-[#111827]' : 'bg-[#FF5C8A] text-white'
              }`}
            >
              {isKing ? '♛' : ''}
            </span>
          )}
          {isTarget && cell === 0 && (
            <span className="w-3 h-3 rounded-full bg-white/90" />
          )}
        </button>
      );
    })}
  </div>
);

interface CheckersGameProps {
  mode: 'solo' | 'duel' | 'party';
  myUid?: string;
  onlineMatch?: ArcadeMatchDoc | null;
  onFinishLocal?: (params: { result: 'win' | 'loss' | 'draw'; score: number; durationSec: number }) => void;
  onFinishOnline?: (winnerUid: string, reason: string) => void;
  onLiveState?: (snap: ArcadeLiveStateSnapshot) => void;
}

export const CheckersGame: React.FC<CheckersGameProps> = ({
  mode,
  myUid = '',
  onlineMatch = null,
  onFinishLocal,
  onFinishOnline,
  onLiveState,
}) => {
  const isOnline = (mode === 'duel' || mode === 'party') && Boolean(onlineMatch);
  const [difficulty, setDifficulty] = useState<ArcadeAiDifficulty>('medium');
  const [board, setBoard] = useState<CheckerCell[]>(() => createCheckersBoard());
  const [turn, setTurn] = useState<1 | 2>(1);
  const [restrictFrom, setRestrictFrom] = useState<number | null>(null);
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);
  const startedRef = useRef(Date.now());
  const reportedRef = useRef(false);

  const onlineParsed = useMemo(() => {
    if (!onlineMatch) return null;
    try {
      const p = JSON.parse(onlineMatch.stateJson || '{}') as {
        board?: CheckerCell[];
        restrictFrom?: number | null;
      };
      return {
        board: Array.isArray(p.board) && p.board.length === 64 ? p.board : createCheckersBoard(),
        restrictFrom: typeof p.restrictFrom === 'number' ? p.restrictFrom : null,
      };
    } catch {
      return { board: createCheckersBoard(), restrictFrom: null };
    }
  }, [onlineMatch]);

  const activeBoard = isOnline ? onlineParsed!.board : board;
  const activeRestrict = isOnline ? onlineParsed!.restrictFrom : restrictFrom;
  const mySeat: 1 | 2 = onlineMatch?.players[myUid]?.seat === 0 ? 1 : 2;
  const currentPlayer: 1 | 2 = isOnline
    ? onlineMatch && onlineMatch.players[onlineMatch.turnUid]?.seat === 0
      ? 1
      : 2
    : turn;
  const winner = useMemo(() => checkCheckersWinner(activeBoard, currentPlayer), [activeBoard, currentPlayer]);

  const isMyTurn = isOnline
    ? Boolean(onlineMatch?.status === 'playing' && onlineMatch.turnUid === myUid && winner === 0)
    : turn === 1 && winner === 0;

  const legalMoves = useMemo(() => {
    if (!isMyTurn) return [];
    return getCheckerMoves(activeBoard, isOnline ? mySeat : 1, activeRestrict ?? undefined);
  }, [isMyTurn, activeBoard, isOnline, mySeat, activeRestrict]);

  const targets = useMemo(() => {
    if (selectedIdx === null) return [];
    return legalMoves.filter((m) => m.from === selectedIdx).map((m) => m.to);
  }, [legalMoves, selectedIdx]);

  const resetSolo = () => {
    setBoard(createCheckersBoard());
    setTurn(1);
    setRestrictFrom(null);
    setSelectedIdx(null);
    startedRef.current = Date.now();
    reportedRef.current = false;
  };

  useEffect(() => {
    if (isOnline || winner === 0 || reportedRef.current) return;
    reportedRef.current = true;
    onFinishLocal?.({
      result: winner === 1 ? 'win' : 'loss',
      score: winner === 1 ? 220 : 30,
      durationSec: Math.max(1, Math.round((Date.now() - startedRef.current) / 1000)),
    });
  }, [isOnline, winner, onFinishLocal]);

  useEffect(() => {
    if (isOnline || winner !== 0 || turn !== 2) return;
    const t = window.setTimeout(() => {
      const m = chooseCheckersAiMove(board, 2, difficulty === 'expert' ? 'hard' : difficulty, restrictFrom ?? undefined);
      if (!m) {
        setTurn(1);
        return;
      }
      const res = applyCheckerMove(board, m);
      setBoard(res.board);
      if (res.canMultiJump) {
        setRestrictFrom(m.to);
      } else {
        setRestrictFrom(null);
        setTurn(1);
      }
    }, 360);
    return () => window.clearTimeout(t);
  }, [isOnline, winner, turn, board, difficulty, restrictFrom]);

  useEffect(() => {
    if (!onLiveState) return;
    const label = winner !== 0
      ? `${winner === 1 ? 'Kuning' : 'Merah Muda'} Menang!`
      : `Giliran ${currentPlayer === 1 ? 'Kuning' : 'Merah Muda'}`;
    onLiveState({
      stateJson: JSON.stringify({ board: activeBoard, restrictFrom: activeRestrict }),
      label,
      status: winner !== 0 || onlineMatch?.status === 'finished' ? 'finished' : 'playing',
      winnerText: winner !== 0 ? label : '',
    });
  }, [onLiveState, activeBoard, activeRestrict, winner, currentPlayer, onlineMatch?.status]);

  const handleCellClick = async (idx: number) => {
    if (!isMyTurn) return;
    if (selectedIdx !== null) {
      const chosen = legalMoves.find((m) => m.from === selectedIdx && m.to === idx);
      if (chosen) {
        const res = applyCheckerMove(activeBoard, chosen);
        setSelectedIdx(null);
        if (!isOnline) {
          setBoard(res.board);
          if (res.canMultiJump) {
            setRestrictFrom(chosen.to);
            setSelectedIdx(chosen.to);
          } else {
            setRestrictFrom(null);
            setTurn(2);
          }
          return;
        }
        if (!onlineMatch) return;
        const nextSeat: 1 | 2 = res.canMultiJump ? mySeat : mySeat === 1 ? 2 : 1;
        const nextWinner = checkCheckersWinner(res.board, nextSeat);
        const nextTurnUid = nextWinner
          ? ''
          : res.canMultiJump
            ? myUid
            : onlineMatch.playerUids.find((u) => u !== myUid) || myUid;
        await updateArcadeMatchState(onlineMatch.id, {
          stateJson: JSON.stringify({
            board: res.board,
            restrictFrom: res.canMultiJump ? chosen.to : null,
          }),
          lastMoveText: `${chosen.capture !== undefined ? 'Makan bidak!' : 'Gerak'}`,
          turnUid: nextTurnUid,
          status: nextWinner ? 'finished' : 'playing',
          winnerUid: nextWinner ? myUid : '',
          winReason: nextWinner ? 'Semua bidak lawan habis/terkunci!' : '',
        });
        if (nextWinner) onFinishOnline?.(myUid, 'Semua bidak lawan habis/terkunci!');
        return;
      }
    }
    if (legalMoves.some((m) => m.from === idx)) {
      setSelectedIdx(idx);
    } else {
      setSelectedIdx(null);
    }
  };

  return (
    <div className="space-y-4 text-center">
      {!isOnline && (
        <div className="flex flex-wrap items-center justify-center gap-2 text-xs">
          <select
            value={difficulty}
            onChange={(e) => setDifficulty(e.target.value as ArcadeAiDifficulty)}
            className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 font-semibold"
          >
            <option value="easy">AI: Mudah</option>
            <option value="medium">AI: Sedang</option>
            <option value="hard">AI: Sulit</option>
          </select>
          <button
            type="button"
            onClick={resetSolo}
            className="inline-flex items-center gap-1 rounded-xl bg-[#111827] dark:bg-[#FACC15] text-white dark:text-[#111827] px-3 py-1.5 font-bold cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Reset
          </button>
        </div>
      )}
      <p className="font-display font-extrabold text-base">
        {winner !== 0
          ? `${winner === 1 ? 'Kuning' : 'Merah Muda'} Menang!`
          : legalMoves.some((m) => m.capture !== undefined)
            ? 'Wajib makan bidak lawan!'
            : isMyTurn
              ? `Giliranmu (${(isOnline ? mySeat : 1) === 1 ? 'Kuning' : 'Merah Muda'})`
              : 'Menunggu giliran lawan...'}
      </p>
      <CheckersBoardView
        board={activeBoard}
        selectedIdx={selectedIdx}
        targetIndices={targets}
        onCellClick={handleCellClick}
        interactive={isMyTurn}
      />
    </div>
  );
};
