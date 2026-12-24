import React, { useEffect, useMemo, useRef, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { ArcadeAiDifficulty, ArcadeLiveStateSnapshot, ArcadeMatchDoc } from '../../types/arcade';
import { checkXoWinner, chooseXoAiMove, XoCell } from '../../arcade/engines/boardEngines';
import { updateArcadeMatchState } from '../../lib/arcadeService';

interface XoGameProps {
  mode: 'solo' | 'duel' | 'party';
  myUid?: string;
  onlineMatch?: ArcadeMatchDoc | null;
  onFinishLocal?: (params: { result: 'win' | 'loss' | 'draw'; score: number; durationSec: number }) => void;
  onFinishOnline?: (winnerUid: string, reason: string) => void;
  onLiveState?: (snap: ArcadeLiveStateSnapshot) => void;
}

export const XoBoardView: React.FC<{
  board: XoCell[];
  size: 3 | 5;
  winLine: number[];
  onCellClick?: (idx: number) => void;
  interactive?: boolean;
}> = ({ board, size, winLine, onCellClick, interactive = true }) => (
  <div
    className={`grid gap-2 mx-auto w-full ${size === 3 ? 'max-w-[340px] grid-cols-3' : 'max-w-[400px] grid-cols-5'}`}
  >
    {board.map((cell, idx) => {
      const isWin = winLine.includes(idx);
      return (
        <button
          key={idx}
          type="button"
          disabled={!interactive || cell !== ''}
          onClick={() => onCellClick?.(idx)}
          className={`aspect-square rounded-2xl border-2 border-slate-900 font-display font-extrabold flex items-center justify-center transition-transform ${
            size === 3 ? 'text-5xl' : 'text-3xl'
          } ${
            isWin
              ? 'bg-[#FACC15] text-[#111827] scale-105'
              : 'bg-white dark:bg-slate-800'
          } ${cell === 'X' ? 'text-[#2563EB]' : cell === 'O' ? 'text-[#FF5C8A]' : ''} ${
            interactive && cell === '' ? 'cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-700' : 'cursor-default'
          }`}
        >
          {cell}
        </button>
      );
    })}
  </div>
);

export const XoGame: React.FC<XoGameProps> = ({
  mode,
  myUid = '',
  onlineMatch = null,
  onFinishLocal,
  onFinishOnline,
  onLiveState,
}) => {
  const isOnline = (mode === 'duel' || mode === 'party') && Boolean(onlineMatch);
  const [size, setSize] = useState<3 | 5>(3);
  const [difficulty, setDifficulty] = useState<ArcadeAiDifficulty>('medium');
  const [board, setBoard] = useState<XoCell[]>(() => Array(9).fill(''));
  const [turn, setTurn] = useState<'X' | 'O'>('X');
  const [score, setScore] = useState({ X: 0, O: 0, draw: 0 });
  const startedRef = useRef(Date.now());
  const reportedRef = useRef(false);

  const onlineParsed = useMemo(() => {
    if (!onlineMatch) return null;
    try {
      const p = JSON.parse(onlineMatch.stateJson || '{}') as { size?: number; board?: XoCell[] };
      const s: 3 | 5 = p.size === 5 ? 5 : 3;
      return { size: s, board: Array.isArray(p.board) ? p.board : Array(s * s).fill('') };
    } catch {
      return { size: 3 as const, board: Array(9).fill('') as XoCell[] };
    }
  }, [onlineMatch]);

  const activeSize: 3 | 5 = isOnline ? onlineParsed!.size : size;
  const activeBoard: XoCell[] = isOnline ? onlineParsed!.board : board;
  const result = useMemo(() => checkXoWinner(activeBoard, activeSize), [activeBoard, activeSize]);

  const myMark: 'X' | 'O' = useMemo(() => {
    if (!isOnline || !onlineMatch) return 'X';
    return onlineMatch.players[myUid]?.seat === 0 ? 'X' : 'O';
  }, [isOnline, onlineMatch, myUid]);

  const isMyTurn = isOnline
    ? Boolean(onlineMatch?.status === 'playing' && onlineMatch.turnUid === myUid && !result.winner)
    : turn === 'X' && !result.winner;

  const resetSolo = (nextSize = size) => {
    setSize(nextSize);
    setBoard(Array(nextSize * nextSize).fill(''));
    setTurn('X');
    startedRef.current = Date.now();
    reportedRef.current = false;
  };

  useEffect(() => {
    if (isOnline || !result.winner || reportedRef.current) return;
    reportedRef.current = true;
    setScore((prev) => ({
      ...prev,
      [result.winner!]: prev[result.winner!] + 1,
    }));
    onFinishLocal?.({
      result: result.winner === 'X' ? 'win' : result.winner === 'O' ? 'loss' : 'draw',
      score: result.winner === 'X' ? (activeSize === 5 ? 180 : 120) : result.winner === 'draw' ? 50 : 20,
      durationSec: Math.max(1, Math.round((Date.now() - startedRef.current) / 1000)),
    });
  }, [isOnline, result.winner, activeSize, onFinishLocal]);

  useEffect(() => {
    if (isOnline || result.winner || turn !== 'O') return;
    const t = window.setTimeout(() => {
      const aiIdx = chooseXoAiMove(board, size, 'O', difficulty === 'expert' ? 'hard' : difficulty);
      if (aiIdx >= 0) {
        const next = board.slice();
        next[aiIdx] = 'O';
        setBoard(next);
        setTurn('X');
      }
    }, 320);
    return () => window.clearTimeout(t);
  }, [isOnline, result.winner, turn, board, size, difficulty]);

  useEffect(() => {
    if (!onLiveState) return;
    const label = result.winner === 'draw'
      ? 'Permainan Seri!'
      : result.winner
        ? `Pemenang: ${result.winner}!`
        : isOnline
          ? `Giliran ${onlineMatch?.players[onlineMatch.turnUid]?.displayName || 'pemain'}`
          : turn === 'X'
            ? 'Giliran Pemain (X)'
            : 'Giliran AI (O)';
    onLiveState({
      stateJson: JSON.stringify({ size: activeSize, board: activeBoard }),
      label,
      score: score.X,
      status: result.winner || onlineMatch?.status === 'finished' ? 'finished' : 'playing',
      winnerText: result.winner ? label : '',
    });
  }, [onLiveState, activeSize, activeBoard, result.winner, turn, score.X, isOnline, onlineMatch]);

  const handleClick = async (idx: number) => {
    if (!isMyTurn || activeBoard[idx] !== '') return;
    if (!isOnline) {
      const next = board.slice();
      next[idx] = 'X';
      setBoard(next);
      setTurn('O');
      return;
    }
    if (!onlineMatch) return;
    const next = activeBoard.slice();
    next[idx] = myMark;
    const check = checkXoWinner(next, activeSize);
    const nextTurnUid = check.winner
      ? ''
      : onlineMatch.playerUids.find((u) => u !== myUid) || myUid;
    const winnerUid = check.winner ? (check.winner === 'draw' ? 'draw' : myUid) : '';
    const winReason = check.winner
      ? check.winner === 'draw'
        ? 'Seri!'
        : `${myMark} berhasil menyusun baris!`
      : '';
    await updateArcadeMatchState(onlineMatch.id, {
      stateJson: JSON.stringify({ size: activeSize, board: next }),
      lastMoveText: `${myMark} → petak ${idx + 1}`,
      turnUid: nextTurnUid,
      status: check.winner ? 'finished' : 'playing',
      winnerUid,
      winReason,
    });
    if (check.winner) onFinishOnline?.(winnerUid, winReason);
  };

  return (
    <div className="space-y-4 text-center">
      {!isOnline && (
        <div className="flex flex-wrap items-center justify-center gap-2 text-xs">
          <button
            type="button"
            onClick={() => resetSolo(3)}
            className={`rounded-xl px-3 py-1.5 font-bold cursor-pointer ${size === 3 ? 'bg-[#2563EB] text-white' : 'bg-slate-200 dark:bg-slate-800'}`}
          >
            3×3 Klasik
          </button>
          <button
            type="button"
            onClick={() => resetSolo(5)}
            className={`rounded-xl px-3 py-1.5 font-bold cursor-pointer ${size === 5 ? 'bg-[#2563EB] text-white' : 'bg-slate-200 dark:bg-slate-800'}`}
          >
            5×5 (5 Berurutan)
          </button>
          <select
            value={difficulty}
            onChange={(e) => setDifficulty(e.target.value as ArcadeAiDifficulty)}
            className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 font-semibold"
          >
            <option value="easy">AI: Mudah</option>
            <option value="medium">AI: Sedang</option>
            <option value="hard">AI: Tak Terkalahkan</option>
          </select>
        </div>
      )}

      <p className="font-display font-extrabold text-base">
        {result.winner === 'draw'
          ? 'Permainan Seri!'
          : result.winner
            ? `Pemenang: ${result.winner}!`
            : isOnline
              ? isMyTurn
                ? `Giliranmu (${myMark})`
                : 'Menunggu giliran lawan...'
              : turn === 'X'
                ? 'Giliranmu (X)'
                : 'AI berpikir (O)...'}
      </p>

      <XoBoardView
        board={activeBoard}
        size={activeSize}
        winLine={result.line}
        onCellClick={handleClick}
        interactive={isMyTurn}
      />

      {!isOnline && (
        <div className="flex flex-wrap items-center justify-center gap-4 text-xs font-semibold">
          <span className="text-[#2563EB]">Kamu (X): {score.X}</span>
          <span className="text-slate-500">Seri: {score.draw}</span>
          <span className="text-[#FF5C8A]">AI (O): {score.O}</span>
          <button
            type="button"
            onClick={() => resetSolo(size)}
            className="inline-flex items-center gap-1 rounded-xl bg-[#111827] dark:bg-[#FACC15] text-white dark:text-[#111827] px-3 py-1.5 font-bold cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Main Lagi
          </button>
        </div>
      )}
    </div>
  );
};
