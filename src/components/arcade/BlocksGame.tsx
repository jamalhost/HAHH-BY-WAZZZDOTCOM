import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ArcadeLiveStateSnapshot } from '../../types/arcade';
import { ArrowDown, ArrowLeft, ArrowRight, RotateCcw, RotateCw } from 'lucide-react';

const ROWS = 18;
const COLS = 10;

const SHAPES = [
  { color: '#06B6D4', cells: [[0, 0], [0, 1], [0, 2], [0, 3]] }, // I
  { color: '#FACC15', cells: [[0, 0], [0, 1], [1, 0], [1, 1]] }, // O
  { color: '#A855F7', cells: [[0, 1], [1, 0], [1, 1], [1, 2]] }, // T
  { color: '#10B981', cells: [[0, 1], [0, 2], [1, 0], [1, 1]] }, // S
  { color: '#EF4444', cells: [[0, 0], [0, 1], [1, 1], [1, 2]] }, // Z
  { color: '#2563EB', cells: [[0, 0], [1, 0], [1, 1], [1, 2]] }, // J
  { color: '#F97316', cells: [[0, 2], [1, 0], [1, 1], [1, 2]] }, // L
];

interface Piece {
  r: number;
  c: number;
  cells: number[][];
  color: string;
}

function randomPiece(): Piece {
  const s = SHAPES[Math.floor(Math.random() * SHAPES.length)];
  return { r: 0, c: 3, cells: s.cells.map((p) => p.slice()), color: s.color };
}

function collides(grid: string[][], piece: Piece, dr = 0, dc = 0, cells = piece.cells): boolean {
  for (const [pr, pc] of cells) {
    const r = piece.r + pr + dr;
    const c = piece.c + pc + dc;
    if (c < 0 || c >= COLS || r >= ROWS) return true;
    if (r >= 0 && grid[r][c]) return true;
  }
  return false;
}

export const BlocksGame: React.FC<{
  onFinishLocal?: (params: { result: 'win' | 'loss' | 'draw'; score: number; durationSec: number }) => void;
  onLiveState?: (snap: ArcadeLiveStateSnapshot) => void;
}> = ({ onFinishLocal, onLiveState }) => {
  const [grid, setGrid] = useState<string[][]>(() =>
    Array.from({ length: ROWS }, () => Array(COLS).fill(''))
  );
  const [piece, setPiece] = useState<Piece>(() => randomPiece());
  const [score, setScore] = useState(0);
  const [lines, setLines] = useState(0);
  const [running, setRunning] = useState(true);
  const [gameOver, setGameOver] = useState(false);
  const startedRef = useRef(Date.now());
  const reportedRef = useRef(false);
  const level = 1 + Math.floor(lines / 5);

  const lockAndSpawn = useCallback(
    (curr: Piece) => {
      const nextGrid = grid.map((row) => row.slice());
      for (const [pr, pc] of curr.cells) {
        const r = curr.r + pr;
        const c = curr.c + pc;
        if (r >= 0 && r < ROWS && c >= 0 && c < COLS) nextGrid[r][c] = curr.color;
      }
      const remaining = nextGrid.filter((row) => row.some((c) => !c));
      const cleared = ROWS - remaining.length;
      while (remaining.length < ROWS) remaining.unshift(Array(COLS).fill(''));
      if (cleared > 0) {
        setLines((l) => l + cleared);
        setScore((s) => s + cleared * 100 * level);
      }
      setGrid(remaining);
      const nextP = randomPiece();
      if (collides(remaining, nextP)) {
        setGameOver(true);
        setRunning(false);
        if (!reportedRef.current) {
          reportedRef.current = true;
          onFinishLocal?.({
            result: score + cleared * 100 * level >= 300 ? 'win' : 'loss',
            score: score + cleared * 100 * level,
            durationSec: Math.max(1, Math.round((Date.now() - startedRef.current) / 1000)),
          });
        }
      } else {
        setPiece(nextP);
      }
    },
    [grid, level, onFinishLocal, score]
  );

  const move = useCallback(
    (dr: number, dc: number) => {
      if (!running || gameOver) return;
      if (!collides(grid, piece, dr, dc)) {
        setPiece((p) => ({ ...p, r: p.r + dr, c: p.c + dc }));
      } else if (dr === 1) {
        lockAndSpawn(piece);
      }
    },
    [grid, piece, running, gameOver, lockAndSpawn]
  );

  const rotate = useCallback(() => {
    if (!running || gameOver) return;
    const raw = piece.cells.map(([r, c]) => [c, -r]);
    const minR = Math.min(...raw.map(([r]) => r));
    const minC = Math.min(...raw.map(([, c]) => c));
    const rotated = raw.map(([r, c]) => [r - minR, c - minC]);
    if (!collides(grid, piece, 0, 0, rotated)) {
      setPiece((p) => ({ ...p, cells: rotated }));
    }
  }, [grid, piece, running, gameOver]);

  useEffect(() => {
    if (!onLiveState) return;
    const label = gameOver
      ? `Game Over · Skor ${score} · Baris ${lines}`
      : `Skor ${score} · Baris ${lines} · Lv ${level}`;
    // Compact flat grid for low Firestore snapshot size
    const flat = grid.flat();
    const activeCoords = piece.cells.map(([pr, pc]) => ({
      r: piece.r + pr,
      c: piece.c + pc,
    }));
    onLiveState({
      stateJson: JSON.stringify({
        rows: ROWS,
        cols: COLS,
        grid: flat,
        piece: { color: piece.color, cells: activeCoords },
        score,
        lines,
        level,
        gameOver,
      }),
      label,
      score,
      status: gameOver ? 'finished' : 'playing',
      winnerText: gameOver ? label : '',
    });
  }, [onLiveState, grid, piece, score, lines, level, gameOver]);

  useEffect(() => {
    if (!running || gameOver) return;
    const ms = Math.max(160, 620 - (level - 1) * 55);
    const id = window.setInterval(() => move(1, 0), ms);
    return () => window.clearInterval(id);
  }, [running, gameOver, level, move]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable)) {
        return;
      }
      if (e.key === 'ArrowLeft') { e.preventDefault(); move(0, -1); }
      else if (e.key === 'ArrowRight') { e.preventDefault(); move(0, 1); }
      else if (e.key === 'ArrowDown') { e.preventDefault(); move(1, 0); }
      else if (e.key === 'ArrowUp' || e.key === ' ') { e.preventDefault(); rotate(); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [move, rotate]);

  const reset = () => {
    setGrid(Array.from({ length: ROWS }, () => Array(COLS).fill('')));
    setPiece(randomPiece());
    setScore(0);
    setLines(0);
    setGameOver(false);
    setRunning(true);
    startedRef.current = Date.now();
    reportedRef.current = false;
  };

  const activeCells = new Set(piece.cells.map(([pr, pc]) => `${piece.r + pr},${piece.c + pc}`));

  return (
    <div className="space-y-3 text-center max-w-xs mx-auto">
      <div className="flex items-center justify-between text-xs font-mono font-bold">
        <span>Skor: {score}</span>
        <span>Baris: {lines}</span>
        <span>Lv {level}</span>
        <button type="button" onClick={reset} className="p-1.5 rounded-lg bg-slate-900 text-white cursor-pointer" aria-label="Reset">
          <RotateCcw className="w-3.5 h-3.5" />
        </button>
      </div>
      <div className="mx-auto w-[240px] grid grid-cols-10 gap-px bg-slate-900 p-1.5 rounded-2xl border-4 border-slate-900">
        {Array.from({ length: ROWS * COLS }, (_, idx) => {
          const r = Math.floor(idx / COLS);
          const c = idx % COLS;
          const color = activeCells.has(`${r},${c}`) ? piece.color : grid[r][c];
          return (
            <div
              key={idx}
              className="aspect-square rounded-[3px]"
              style={{ backgroundColor: color || '#1E293B' }}
            />
          );
        })}
      </div>
      <div className="grid grid-cols-4 gap-2">
        <button type="button" onClick={() => move(0, -1)} className="h-11 rounded-xl bg-slate-200 dark:bg-slate-800 flex items-center justify-center cursor-pointer" aria-label="Kiri"><ArrowLeft className="w-5 h-5" /></button>
        <button type="button" onClick={rotate} className="h-11 rounded-xl bg-[#A855F7] text-white flex items-center justify-center cursor-pointer" aria-label="Putar"><RotateCw className="w-5 h-5" /></button>
        <button type="button" onClick={() => move(1, 0)} className="h-11 rounded-xl bg-[#FACC15] text-[#111827] flex items-center justify-center cursor-pointer" aria-label="Turun"><ArrowDown className="w-5 h-5" /></button>
        <button type="button" onClick={() => move(0, 1)} className="h-11 rounded-xl bg-slate-200 dark:bg-slate-800 flex items-center justify-center cursor-pointer" aria-label="Kanan"><ArrowRight className="w-5 h-5" /></button>
      </div>
      {gameOver && <p className="font-display font-extrabold text-rose-600 text-sm">Game Over! Skor: {score}</p>}
    </div>
  );
};
