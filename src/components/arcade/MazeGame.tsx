import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, RotateCcw } from 'lucide-react';
import { generateMaze, MazeCell } from '../../arcade/engines/puzzleEngines';
import { ArcadeLiveStateSnapshot } from '../../types/arcade';

export const MazeGame: React.FC<{
  onFinishLocal?: (params: { result: 'win' | 'loss' | 'draw'; score: number; durationSec: number }) => void;
  onLiveState?: (snap: ArcadeLiveStateSnapshot) => void;
}> = ({ onFinishLocal, onLiveState }) => {
  const [size, setSize] = useState(9);
  const [maze, setMaze] = useState<{ cells: MazeCell[]; checkpoints: number[]; goal: number }>(() =>
    generateMaze(9, 9)
  );
  const [pos, setPos] = useState(0);
  const [visitedCp, setVisitedCp] = useState<number[]>([]);
  const [elapsed, setElapsed] = useState(0);
  const [won, setWon] = useState(false);
  const startedRef = useRef(Date.now());

  const reset = (nextSize = size) => {
    setSize(nextSize);
    setMaze(generateMaze(nextSize, nextSize));
    setPos(0);
    setVisitedCp([]);
    setElapsed(0);
    setWon(false);
    startedRef.current = Date.now();
  };

  useEffect(() => {
    if (won) return;
    const t = window.setInterval(() => setElapsed(Math.floor((Date.now() - startedRef.current) / 1000)), 500);
    return () => window.clearInterval(t);
  }, [won]);

  const move = useCallback(
    (dir: 0 | 1 | 2 | 3) => {
      if (won) return;
      const cell = maze.cells[pos];
      if (!cell || cell.walls[dir]) return;
      const r = Math.floor(pos / size);
      const c = pos % size;
      const nr = dir === 0 ? r - 1 : dir === 2 ? r + 1 : r;
      const nc = dir === 1 ? c + 1 : dir === 3 ? c - 1 : c;
      const next = nr * size + nc;
      setPos(next);
      const nextVisited =
        maze.checkpoints.includes(next) && !visitedCp.includes(next)
          ? [...visitedCp, next]
          : visitedCp;
      if (nextVisited !== visitedCp) {
        setVisitedCp(nextVisited);
      }
      if (next === maze.goal) {
        setWon(true);
        const sec = Math.max(1, Math.round((Date.now() - startedRef.current) / 1000));
        onFinishLocal?.({
          result: 'win',
          score: Math.max(80, size * 30 - sec * 2 + nextVisited.length * 40),
          durationSec: sec,
        });
      }
    },
    [maze, pos, size, visitedCp, won, onFinishLocal]
  );

  useEffect(() => {
    if (!onLiveState) return;
    const label = won
      ? `Labirin (${size}×${size}) Selesai!`
      : `Labirin ${size}×${size} · CP ${visitedCp.length}/${maze.checkpoints.length}`;
    onLiveState({
      stateJson: JSON.stringify({
        size,
        walls: maze.cells.map((c) => c.walls),
        checkpoints: maze.checkpoints,
        visitedCp,
        goal: maze.goal,
        pos,
        won,
      }),
      label,
      score: visitedCp.length * 40,
      status: won ? 'finished' : 'playing',
      winnerText: won ? label : '',
    });
  }, [onLiveState, size, maze, visitedCp, pos, won]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable)) {
        return;
      }
      const k = e.key.toLowerCase();
      if (e.key === 'ArrowUp' || k === 'w') { e.preventDefault(); move(0); }
      else if (e.key === 'ArrowRight' || k === 'd') { e.preventDefault(); move(1); }
      else if (e.key === 'ArrowDown' || k === 's') { e.preventDefault(); move(2); }
      else if (e.key === 'ArrowLeft' || k === 'a') { e.preventDefault(); move(3); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [move]);

  return (
    <div className="space-y-4 text-center max-w-md mx-auto">
      <div className="flex flex-wrap items-center justify-center gap-2 text-xs font-bold">
        <select
          value={size}
          onChange={(e) => reset(Number(e.target.value))}
          className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5"
        >
          <option value={7}>Easy (7×7)</option>
          <option value={9}>Medium (9×9)</option>
          <option value={12}>Hard (12×12)</option>
        </select>
        <span className="font-mono text-slate-500">⏱ {elapsed}d · CP {visitedCp.length}/{maze.checkpoints.length}</span>
        <button
          type="button"
          onClick={() => reset()}
          className="inline-flex items-center gap-1 rounded-xl bg-[#2563EB] text-white px-3 py-1.5 cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" /> Acak
        </button>
      </div>

      <div
        className="w-full max-w-[360px] mx-auto aspect-square grid bg-white dark:bg-slate-900 border-4 border-slate-900 rounded-xl overflow-hidden"
        style={{ gridTemplateColumns: `repeat(${size}, minmax(0, 1fr))` }}
      >
        {maze.cells.map((cell, idx) => {
          const isPlayer = pos === idx;
          const isGoal = idx === maze.goal;
          const isCp = maze.checkpoints.includes(idx);
          return (
            <div
              key={idx}
              className={`flex items-center justify-center text-xs font-bold ${
                cell.walls[0] ? 'border-t-2 border-t-slate-900 dark:border-t-slate-200' : ''
              } ${cell.walls[1] ? 'border-r-2 border-r-slate-900 dark:border-r-slate-200' : ''} ${
                cell.walls[2] ? 'border-b-2 border-b-slate-900 dark:border-b-slate-200' : ''
              } ${cell.walls[3] ? 'border-l-2 border-l-slate-900 dark:border-l-slate-200' : ''} ${
                isGoal ? 'bg-emerald-300 dark:bg-emerald-800' : isCp ? (visitedCp.includes(idx) ? 'bg-purple-200' : 'bg-yellow-200') : ''
              }`}
            >
              {isPlayer ? '😎' : isGoal ? '🏁' : isCp ? '★' : ''}
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-3 gap-2 max-w-[180px] mx-auto">
        <div />
        <button type="button" onClick={() => move(0)} className="h-11 rounded-xl bg-slate-200 dark:bg-slate-800 flex items-center justify-center cursor-pointer" aria-label="Atas"><ArrowUp className="w-5 h-5" /></button>
        <div />
        <button type="button" onClick={() => move(3)} className="h-11 rounded-xl bg-slate-200 dark:bg-slate-800 flex items-center justify-center cursor-pointer" aria-label="Kiri"><ArrowLeft className="w-5 h-5" /></button>
        <button type="button" onClick={() => move(2)} className="h-11 rounded-xl bg-slate-200 dark:bg-slate-800 flex items-center justify-center cursor-pointer" aria-label="Bawah"><ArrowDown className="w-5 h-5" /></button>
        <button type="button" onClick={() => move(1)} className="h-11 rounded-xl bg-slate-200 dark:bg-slate-800 flex items-center justify-center cursor-pointer" aria-label="Kanan"><ArrowRight className="w-5 h-5" /></button>
      </div>

      {won && <p className="font-display font-extrabold text-emerald-600">Labirin selesai dalam {elapsed} detik!</p>}
    </div>
  );
};
