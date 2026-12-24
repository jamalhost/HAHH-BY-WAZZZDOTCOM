import React, { useCallback, useEffect, useState } from 'react';
import { ArcadeLiveStateSnapshot } from '../../types/arcade';
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, RotateCcw, Undo2 } from 'lucide-react';
import {
  createInitial2048,
  Dir2048,
  isGameOver2048,
  move2048,
} from '../../arcade/engines/puzzleEngines';

const TILE_COLOR: Record<number, string> = {
  0: 'bg-slate-200 dark:bg-slate-800 text-transparent',
  2: 'bg-slate-50 text-slate-900',
  4: 'bg-amber-100 text-slate-900',
  8: 'bg-amber-300 text-slate-900',
  16: 'bg-orange-400 text-white',
  32: 'bg-rose-400 text-white',
  64: 'bg-rose-600 text-white',
  128: 'bg-[#FACC15] text-slate-900',
  256: 'bg-[#A855F7] text-white',
  512: 'bg-[#2563EB] text-white',
  1024: 'bg-emerald-500 text-white',
  2048: 'bg-[#111827] text-[#FACC15]',
};

function readBest2048(): number {
  try {
    return Number(window.localStorage.getItem('hah_2048_best') || 0) || 0;
  } catch {
    return 0;
  }
}

function saveBest2048(val: number): void {
  try {
    window.localStorage.setItem('hah_2048_best', String(val));
  } catch {
    // ignore storage errors
  }
}

export const Game2048: React.FC<{
  onFinishLocal?: (params: { result: 'win' | 'loss' | 'draw'; score: number; durationSec: number }) => void;
  onLiveState?: (snap: ArcadeLiveStateSnapshot) => void;
}> = ({ onFinishLocal, onLiveState }) => {
  const [board, setBoard] = useState<number[]>(() => createInitial2048());
  const [prevState, setPrevState] = useState<{ board: number[]; score: number } | null>(null);
  const [score, setScore] = useState(0);
  const [best, setBest] = useState<number>(() => readBest2048());
  const [gameOver, setGameOver] = useState(false);

  const doMove = useCallback(
    (dir: Dir2048) => {
      if (gameOver) return;
      const res = move2048(board, dir);
      if (!res.moved) return;
      setPrevState({ board, score });
      setBoard(res.board);
      const nextScore = score + res.gained;
      setScore(nextScore);
      if (nextScore > best) {
        setBest(nextScore);
        saveBest2048(nextScore);
      }
      if (isGameOver2048(res.board)) {
        setGameOver(true);
        onFinishLocal?.({ result: nextScore >= 500 ? 'win' : 'loss', score: nextScore, durationSec: 45 });
      }
    },
    [board, score, best, gameOver, onFinishLocal]
  );

  useEffect(() => {
    if (!onLiveState) return;
    const maxTile = Math.max(0, ...board);
    const label = gameOver
      ? `Game Over · Skor ${score} (Max ${maxTile})`
      : `Skor ${score} · Best ${best} · Max ${maxTile}`;
    onLiveState({
      stateJson: JSON.stringify({ board, score, best, gameOver }),
      label,
      score,
      status: gameOver ? 'finished' : 'playing',
      winnerText: gameOver ? label : '',
    });
  }, [onLiveState, board, score, best, gameOver]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable)) {
        return;
      }
      const k = e.key.toLowerCase();
      if (e.key === 'ArrowUp' || k === 'w') { e.preventDefault(); doMove('up'); }
      else if (e.key === 'ArrowDown' || k === 's') { e.preventDefault(); doMove('down'); }
      else if (e.key === 'ArrowLeft' || k === 'a') { e.preventDefault(); doMove('left'); }
      else if (e.key === 'ArrowRight' || k === 'd') { e.preventDefault(); doMove('right'); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [doMove]);

  const reset = () => {
    setBoard(createInitial2048());
    setPrevState(null);
    setScore(0);
    setGameOver(false);
  };

  return (
    <div className="space-y-4 text-center max-w-sm mx-auto">
      <div className="flex items-center justify-between gap-2 text-xs font-mono font-bold">
        <span className="rounded-xl bg-[#2563EB] text-white px-3 py-1.5">Skor: {score}</span>
        <span className="rounded-xl bg-[#FACC15] text-[#111827] px-3 py-1.5">Best: {best}</span>
        <button
          type="button"
          disabled={!prevState}
          onClick={() => {
            if (!prevState) return;
            setBoard(prevState.board);
            setScore(prevState.score);
            setPrevState(null);
            setGameOver(false);
          }}
          className="inline-flex items-center gap-1 rounded-xl bg-slate-200 dark:bg-slate-800 px-2.5 py-1.5 cursor-pointer disabled:opacity-40"
        >
          <Undo2 className="w-3.5 h-3.5" /> Undo
        </button>
        <button
          type="button"
          onClick={reset}
          className="p-1.5 rounded-xl bg-slate-900 text-white cursor-pointer"
          aria-label="Reset 2048"
        >
          <RotateCcw className="w-4 h-4" />
        </button>
      </div>

      <div className="grid grid-cols-4 gap-2 bg-slate-900 p-2.5 rounded-3xl">
        {board.map((v, i) => (
          <div
            key={i}
            className={`aspect-square rounded-2xl flex items-center justify-center font-display font-extrabold text-xl sm:text-2xl tabular-nums transition-colors ${
              TILE_COLOR[v] || 'bg-[#111827] text-[#FF5C8A]'
            }`}
          >
            {v || ''}
          </div>
        ))}
      </div>

      <div className="grid grid-cols-3 gap-2 max-w-[180px] mx-auto">
        <div />
        <button type="button" onClick={() => doMove('up')} className="h-11 rounded-xl bg-slate-200 dark:bg-slate-800 flex items-center justify-center cursor-pointer" aria-label="Atas"><ArrowUp className="w-5 h-5" /></button>
        <div />
        <button type="button" onClick={() => doMove('left')} className="h-11 rounded-xl bg-slate-200 dark:bg-slate-800 flex items-center justify-center cursor-pointer" aria-label="Kiri"><ArrowLeft className="w-5 h-5" /></button>
        <button type="button" onClick={() => doMove('down')} className="h-11 rounded-xl bg-slate-200 dark:bg-slate-800 flex items-center justify-center cursor-pointer" aria-label="Bawah"><ArrowDown className="w-5 h-5" /></button>
        <button type="button" onClick={() => doMove('right')} className="h-11 rounded-xl bg-slate-200 dark:bg-slate-800 flex items-center justify-center cursor-pointer" aria-label="Kanan"><ArrowRight className="w-5 h-5" /></button>
      </div>

      {gameOver && <p className="font-display font-extrabold text-rose-600">Tidak ada langkah tersisa! Skor akhir: {score}</p>}
    </div>
  );
};
