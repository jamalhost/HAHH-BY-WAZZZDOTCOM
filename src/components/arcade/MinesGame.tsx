import React, { useEffect, useRef, useState } from 'react';
import { ArcadeLiveStateSnapshot } from '../../types/arcade';
import { Flag, RotateCcw } from 'lucide-react';
import {
  createEmptyMinesBoard,
  MineCell,
  populateMines,
  revealMineCell,
} from '../../arcade/engines/puzzleEngines';

const PRESETS = {
  easy: { rows: 8, cols: 8, mines: 10, label: 'Easy (8×8)' },
  medium: { rows: 10, cols: 10, mines: 18, label: 'Medium (10×10)' },
  hard: { rows: 12, cols: 12, mines: 28, label: 'Hard (12×12)' },
};

export const MinesGame: React.FC<{
  onFinishLocal?: (params: { result: 'win' | 'loss' | 'draw'; score: number; durationSec: number }) => void;
  onLiveState?: (snap: ArcadeLiveStateSnapshot) => void;
}> = ({ onFinishLocal, onLiveState }) => {
  const [presetKey, setPresetKey] = useState<'easy' | 'medium' | 'hard'>('easy');
  const preset = PRESETS[presetKey];
  const [board, setBoard] = useState<MineCell[]>(() => createEmptyMinesBoard(preset.rows, preset.cols));
  const [started, setStarted] = useState(false);
  const [flagMode, setFlagMode] = useState(false);
  const [status, setStatus] = useState<'playing' | 'won' | 'lost'>('playing');
  const [elapsed, setElapsed] = useState(0);
  const startedAtRef = useRef(Date.now());
  const reportedRef = useRef(false);

  const reset = (key: 'easy' | 'medium' | 'hard' = presetKey) => {
    const p = PRESETS[key];
    setPresetKey(key);
    setBoard(createEmptyMinesBoard(p.rows, p.cols));
    setStarted(false);
    setStatus('playing');
    setElapsed(0);
    reportedRef.current = false;
  };

  useEffect(() => {
    if (!started || status !== 'playing') return;
    const t = window.setInterval(() => setElapsed(Math.floor((Date.now() - startedAtRef.current) / 1000)), 500);
    return () => window.clearInterval(t);
  }, [started, status]);

  const handleFlag = (idx: number, e?: React.MouseEvent) => {
    e?.preventDefault();
    if (status !== 'playing' || board[idx].revealed) return;
    setBoard((prev) => prev.map((c, i) => (i === idx ? { ...c, flagged: !c.flagged } : c)));
  };

  const handleReveal = (idx: number) => {
    if (status !== 'playing') return;
    if (flagMode) {
      handleFlag(idx);
      return;
    }
    let activeBoard = board;
    if (!started) {
      activeBoard = populateMines(preset.rows, preset.cols, preset.mines, idx);
      setStarted(true);
      startedAtRef.current = Date.now();
    }
    const res = revealMineCell(activeBoard, preset.rows, preset.cols, idx);
    setBoard(res.board);
    if (res.hitMine) {
      setStatus('lost');
      if (!reportedRef.current) {
        reportedRef.current = true;
        onFinishLocal?.({ result: 'loss', score: 20, durationSec: Math.max(1, elapsed) });
      }
    } else if (res.won) {
      setStatus('won');
      if (!reportedRef.current) {
        reportedRef.current = true;
        onFinishLocal?.({
          result: 'win',
          score: Math.max(100, preset.mines * 25 - elapsed),
          durationSec: Math.max(1, elapsed),
        });
      }
    }
  };

  const flagCount = board.filter((c) => c.flagged).length;

  useEffect(() => {
    if (!onLiveState) return;
    const revealedCount = board.filter((c) => c.revealed).length;
    const label =
      status === 'won'
        ? `Menang! Semua ranjau aman!`
        : status === 'lost'
          ? 'DUAR! Kena ranjau!'
          : `Ranjau tersisa: ${Math.max(0, preset.mines - flagCount)} · Terbuka: ${revealedCount}`;
    onLiveState({
      stateJson: JSON.stringify({
        rows: preset.rows,
        cols: preset.cols,
        mines: preset.mines,
        flags: flagCount,
        status,
        // Mask unrevealed mines unless lost so TV cannot spoil the game
        cells: board.map((c) =>
          c.revealed ? (c.isMine ? 'M' : c.adj) : status === 'lost' && c.isMine ? 'M' : c.flagged ? 'F' : -1
        ),
      }),
      label,
      score: Math.max(0, revealedCount * 5),
      status: status === 'playing' ? 'playing' : 'finished',
      winnerText: status === 'playing' ? '' : label,
    });
  }, [onLiveState, board, preset.rows, preset.cols, preset.mines, flagCount, status]);

  return (
    <div className="space-y-4 text-center">
      <div className="flex flex-wrap items-center justify-center gap-2 text-xs">
        <select
          value={presetKey}
          onChange={(e) => reset(e.target.value as 'easy' | 'medium' | 'hard')}
          className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 font-semibold"
        >
          {Object.entries(PRESETS).map(([k, v]) => (
            <option key={k} value={k}>{v.label}</option>
          ))}
        </select>
        <button
          type="button"
          onClick={() => setFlagMode((v) => !v)}
          className={`inline-flex items-center gap-1 rounded-xl px-3 py-1.5 font-bold cursor-pointer ${
            flagMode ? 'bg-[#FF5C8A] text-white' : 'bg-slate-200 dark:bg-slate-800'
          }`}
        >
          <Flag className="w-3.5 h-3.5" /> {flagMode ? 'Mode Bendera ON' : 'Mode Bendera'}
        </button>
        <span className="font-mono font-bold text-slate-500">
          💣 {Math.max(0, preset.mines - flagCount)} · ⏱ {elapsed}d
        </span>
        <button
          type="button"
          onClick={() => reset()}
          className="inline-flex items-center gap-1 rounded-xl bg-[#2563EB] text-white px-3 py-1.5 font-bold cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" /> Ulang
        </button>
      </div>

      <div
        className="mx-auto grid gap-0.5 bg-slate-900 p-1.5 rounded-2xl w-full max-w-[420px]"
        style={{ gridTemplateColumns: `repeat(${preset.cols}, minmax(0, 1fr))` }}
      >
        {board.map((cell, idx) => (
          <button
            key={idx}
            type="button"
            onClick={() => handleReveal(idx)}
            onContextMenu={(e) => handleFlag(idx, e)}
            className={`aspect-square rounded text-xs sm:text-sm font-mono font-extrabold flex items-center justify-center cursor-pointer ${
              cell.revealed
                ? cell.isMine
                  ? 'bg-rose-600 text-white'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-white'
                : 'bg-slate-400 dark:bg-slate-600 hover:brightness-110'
            }`}
          >
            {cell.revealed
              ? cell.isMine
                ? '💣'
                : cell.adj > 0
                  ? cell.adj
                  : ''
              : cell.flagged
                ? '🚩'
                : ''}
          </button>
        ))}
      </div>

      {status === 'won' && <p className="font-display font-extrabold text-emerald-600">Semua ranjau aman! Waktu: {elapsed} detik.</p>}
      {status === 'lost' && <p className="font-display font-extrabold text-rose-600">DUAR! Kamu kena ranjau. Coba lagi!</p>}
    </div>
  );
};
