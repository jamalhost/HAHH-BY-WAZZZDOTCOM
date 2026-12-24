import React, { useEffect, useMemo, useRef, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { ArcadeAiDifficulty, ArcadeLiveStateSnapshot, ArcadeMatchDoc } from '../../types/arcade';
import {
  checkConnectWinner,
  chooseConnectAiCol,
  CONNECT_COLS,
  ConnectCell,
  createConnectBoard,
  dropConnectDisc,
} from '../../arcade/engines/boardEngines';
import { updateArcadeMatchState } from '../../lib/arcadeService';

export const ConnectBoardView: React.FC<{
  board: ConnectCell[];
  winLine: number[];
  onDropCol?: (col: number) => void;
  interactive?: boolean;
}> = ({ board, winLine, onDropCol, interactive = true }) => (
  <div className="w-full max-w-[420px] mx-auto rounded-3xl bg-[#2563EB] p-3 border-4 border-slate-900 shadow-lg">
    {interactive && (
      <div className="grid grid-cols-7 gap-1.5 mb-2">
        {Array.from({ length: CONNECT_COLS }, (_, col) => (
          <button
            key={col}
            type="button"
            disabled={board[col] !== 0}
            onClick={() => onDropCol?.(col)}
            aria-label={`Jatuhkan ke kolom ${col + 1}`}
            className="h-7 rounded-lg bg-white/20 hover:bg-[#FACC15] text-white hover:text-[#111827] text-xs font-extrabold cursor-pointer disabled:opacity-30 transition-colors"
          >
            ▼
          </button>
        ))}
      </div>
    )}
    <div className="grid grid-cols-7 gap-1.5">
      {board.map((cell, idx) => {
        const isWin = winLine.includes(idx);
        const col = idx % CONNECT_COLS;
        return (
          <button
            key={idx}
            type="button"
            disabled={!interactive || board[col] !== 0}
            onClick={() => onDropCol?.(col)}
            className={`aspect-square rounded-full border-2 border-slate-900 transition-transform ${
              cell === 1
                ? 'bg-[#FACC15]'
                : cell === 2
                  ? 'bg-[#FF5C8A]'
                  : 'bg-slate-900/60'
            } ${isWin ? 'ring-4 ring-white scale-105' : ''} ${
              interactive && board[col] === 0 ? 'cursor-pointer' : 'cursor-default'
            }`}
          />
        );
      })}
    </div>
  </div>
);

interface ConnectGameProps {
  mode: 'solo' | 'duel' | 'party';
  myUid?: string;
  onlineMatch?: ArcadeMatchDoc | null;
  onFinishLocal?: (params: { result: 'win' | 'loss' | 'draw'; score: number; durationSec: number }) => void;
  onFinishOnline?: (winnerUid: string, reason: string) => void;
  onLiveState?: (snap: ArcadeLiveStateSnapshot) => void;
}

export const ConnectGame: React.FC<ConnectGameProps> = ({
  mode,
  myUid = '',
  onlineMatch = null,
  onFinishLocal,
  onFinishOnline,
  onLiveState,
}) => {
  const isOnline = (mode === 'duel' || mode === 'party') && Boolean(onlineMatch);
  const [difficulty, setDifficulty] = useState<ArcadeAiDifficulty>('medium');
  const [board, setBoard] = useState<ConnectCell[]>(() => createConnectBoard());
  const [turn, setTurn] = useState<1 | 2>(1);
  const startedRef = useRef(Date.now());
  const reportedRef = useRef(false);

  const activeBoard: ConnectCell[] = useMemo(() => {
    if (!isOnline || !onlineMatch) return board;
    try {
      const p = JSON.parse(onlineMatch.stateJson || '{}') as { board?: ConnectCell[] };
      return Array.isArray(p.board) && p.board.length === 42 ? p.board : createConnectBoard();
    } catch {
      return createConnectBoard();
    }
  }, [isOnline, onlineMatch, board]);

  const check = useMemo(() => checkConnectWinner(activeBoard), [activeBoard]);
  const mySeat: 1 | 2 = onlineMatch?.players[myUid]?.seat === 0 ? 1 : 2;
  const isMyTurn = isOnline
    ? Boolean(onlineMatch?.status === 'playing' && onlineMatch.turnUid === myUid && !check.winner)
    : turn === 1 && !check.winner;

  const resetSolo = () => {
    setBoard(createConnectBoard());
    setTurn(1);
    startedRef.current = Date.now();
    reportedRef.current = false;
  };

  useEffect(() => {
    if (isOnline || !check.winner || reportedRef.current) return;
    reportedRef.current = true;
    onFinishLocal?.({
      result: check.winner === 1 ? 'win' : check.winner === 2 ? 'loss' : 'draw',
      score: check.winner === 1 ? 180 : check.winner === 'draw' ? 60 : 25,
      durationSec: Math.max(1, Math.round((Date.now() - startedRef.current) / 1000)),
    });
  }, [isOnline, check.winner, onFinishLocal]);

  useEffect(() => {
    if (isOnline || check.winner || turn !== 2) return;
    const t = window.setTimeout(() => {
      const col = chooseConnectAiCol(board, 2, difficulty === 'expert' ? 'hard' : difficulty);
      const next = dropConnectDisc(board, col, 2);
      if (next) {
        setBoard(next.board);
        setTurn(1);
      }
    }, 350);
    return () => window.clearTimeout(t);
  }, [isOnline, check.winner, turn, board, difficulty]);

  useEffect(() => {
    if (!onLiveState) return;
    const label = check.winner === 'draw'
      ? 'Papan Penuh — Seri!'
      : check.winner
        ? `${check.winner === 1 ? 'Kuning' : 'Merah Muda'} Menang!`
        : `Giliran ${turn === 1 ? 'Kuning' : 'Merah Muda'}`;
    onLiveState({
      stateJson: JSON.stringify({ board: activeBoard }),
      label,
      status: check.winner || onlineMatch?.status === 'finished' ? 'finished' : 'playing',
      winnerText: check.winner ? label : '',
    });
  }, [onLiveState, activeBoard, check.winner, turn, onlineMatch?.status]);

  const handleDrop = async (col: number) => {
    if (!isMyTurn) return;
    const player: 1 | 2 = isOnline ? mySeat : 1;
    const dropped = dropConnectDisc(activeBoard, col, player);
    if (!dropped) return;

    if (!isOnline) {
      setBoard(dropped.board);
      setTurn(2);
      return;
    }
    if (!onlineMatch) return;
    const res = checkConnectWinner(dropped.board);
    const nextTurnUid = res.winner ? '' : onlineMatch.playerUids.find((u) => u !== myUid) || myUid;
    const winnerUid = res.winner ? (res.winner === 'draw' ? 'draw' : myUid) : '';
    const winReason = res.winner ? (res.winner === 'draw' ? 'Papan penuh — Seri!' : '4 keping berurutan!') : '';
    await updateArcadeMatchState(onlineMatch.id, {
      stateJson: JSON.stringify({ board: dropped.board }),
      lastMoveText: `Kolom ${col + 1}`,
      turnUid: nextTurnUid,
      status: res.winner ? 'finished' : 'playing',
      winnerUid,
      winReason,
    });
    if (res.winner) onFinishOnline?.(winnerUid, winReason);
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
        {check.winner === 'draw'
          ? 'Papan Penuh — Seri!'
          : check.winner
            ? `${check.winner === 1 ? 'Kuning' : 'Merah Muda'} Menang!`
            : isMyTurn
              ? `Giliranmu (${(isOnline ? mySeat : 1) === 1 ? 'Kuning' : 'Merah Muda'})`
              : 'Menunggu lawan...'}
      </p>

      <ConnectBoardView
        board={activeBoard}
        winLine={check.line}
        onDropCol={handleDrop}
        interactive={isMyTurn}
      />
    </div>
  );
};
