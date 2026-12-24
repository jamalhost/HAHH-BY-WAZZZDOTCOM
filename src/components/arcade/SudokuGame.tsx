import React, { useEffect, useRef, useState } from 'react';
import { ArcadeLiveStateSnapshot } from '../../types/arcade';
import { Lightbulb, Pencil, RotateCcw } from 'lucide-react';
import {
  generateSudoku,
  isSudokuCompleteAndValid,
  SudokuDifficulty,
} from '../../arcade/engines/puzzleEngines';

export const SudokuGame: React.FC<{
  onFinishLocal?: (params: { result: 'win' | 'loss' | 'draw'; score: number; durationSec: number }) => void;
  onLiveState?: (snap: ArcadeLiveStateSnapshot) => void;
}> = ({ onFinishLocal, onLiveState }) => {
  const [difficulty, setDifficulty] = useState<SudokuDifficulty>('easy');
  const [seedPuzzle] = useState(() => generateSudoku('easy'));
  const [initial, setInitial] = useState<number[]>(() => seedPuzzle.puzzle);
  const [grid, setGrid] = useState<number[]>(() => seedPuzzle.puzzle.slice());
  const [solution, setSolution] = useState<number[]>(() => seedPuzzle.solution);
  const [notes, setNotes] = useState<Record<number, number[]>>({});
  const [noteMode, setNoteMode] = useState(false);
  const [selected, setSelected] = useState<number | null>(null);
  const [elapsed, setElapsed] = useState(0);
  const [won, setWon] = useState(false);
  const startedRef = useRef(Date.now());
  const reportedRef = useRef(false);

  const startNew = (diff: SudokuDifficulty = difficulty) => {
    const gen = generateSudoku(diff);
    setDifficulty(diff);
    setInitial(gen.puzzle);
    setGrid(gen.puzzle.slice());
    setSolution(gen.solution);
    setNotes({});
    setSelected(null);
    setElapsed(0);
    setWon(false);
    startedRef.current = Date.now();
    reportedRef.current = false;
  };

  useEffect(() => {
    if (!onLiveState) return;
    const filled = grid.filter((v) => v !== 0).length;
    onLiveState({
      stateJson: JSON.stringify({
        initial,
        grid,
        difficulty,
        selected,
        wrongIndices: grid
          .map((v, i) => (initial[i] === 0 && v !== 0 && solution[i] !== v ? i : -1))
          .filter((i) => i >= 0),
      }),
      label: won
        ? `Sudoku (${difficulty}) Selesai!`
        : `Sudoku (${difficulty}) · ${filled}/81 terisi`,
      status: won ? 'finished' : 'playing',
      winnerText: won ? `Sudoku (${difficulty}) Selesai!` : '',
    });
  }, [onLiveState, initial, grid, solution, difficulty, selected, won]);

  useEffect(() => {
    if (won) return;
    const t = window.setInterval(() => setElapsed(Math.floor((Date.now() - startedRef.current) / 1000)), 1000);
    return () => window.clearInterval(t);
  }, [won]);

  const placeNumber = (num: number) => {
    if (selected === null || initial[selected] !== 0 || won) return;
    if (noteMode && num !== 0) {
      setNotes((prev) => {
        const curr = prev[selected] || [];
        const next = curr.includes(num) ? curr.filter((x) => x !== num) : [...curr, num].sort();
        return { ...prev, [selected]: next };
      });
      return;
    }
    const next = grid.slice();
    next[selected] = num;
    setGrid(next);
    if (num !== 0 && notes[selected]) {
      const nextNotes = { ...notes };
      delete nextNotes[selected];
      setNotes(nextNotes);
    }
    if (isSudokuCompleteAndValid(next)) {
      setWon(true);
      if (!reportedRef.current) {
        reportedRef.current = true;
        const mult = difficulty === 'expert' ? 2.5 : difficulty === 'hard' ? 2 : difficulty === 'medium' ? 1.5 : 1;
        onFinishLocal?.({
          result: 'win',
          score: Math.round(250 * mult),
          durationSec: Math.max(1, elapsed),
        });
      }
    }
  };

  const giveHint = () => {
    if (won || solution.length !== 81) return;
    const target = selected !== null && grid[selected] === 0
      ? selected
      : grid.findIndex((v, i) => v !== solution[i]);
    if (target >= 0) {
      setSelected(target);
      const next = grid.slice();
      next[target] = solution[target];
      setGrid(next);
      if (isSudokuCompleteAndValid(next)) {
        setWon(true);
        if (!reportedRef.current) {
          reportedRef.current = true;
          const mult = difficulty === 'expert' ? 2.5 : difficulty === 'hard' ? 2 : difficulty === 'medium' ? 1.5 : 1;
          onFinishLocal?.({
            result: 'win',
            score: Math.round(250 * mult),
            durationSec: Math.max(1, elapsed),
          });
        }
      }
    }
  };

  return (
    <div className="space-y-4 text-center">
      <div className="flex flex-wrap items-center justify-center gap-2 text-xs">
        <select
          value={difficulty}
          onChange={(e) => startNew(e.target.value as SudokuDifficulty)}
          className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 font-semibold"
        >
          <option value="easy">Easy</option>
          <option value="medium">Medium</option>
          <option value="hard">Hard</option>
          <option value="expert">Expert</option>
        </select>
        <span className="font-mono font-bold text-slate-500">
          {Math.floor(elapsed / 60)}:{String(elapsed % 60).padStart(2, '0')}
        </span>
        <button
          type="button"
          onClick={() => setNoteMode((v) => !v)}
          className={`inline-flex items-center gap-1 rounded-xl px-3 py-1.5 font-bold cursor-pointer ${
            noteMode ? 'bg-[#A855F7] text-white' : 'bg-slate-200 dark:bg-slate-800'
          }`}
        >
          <Pencil className="w-3.5 h-3.5" /> Catatan
        </button>
        <button
          type="button"
          onClick={giveHint}
          className="inline-flex items-center gap-1 rounded-xl bg-[#FACC15] text-[#111827] px-3 py-1.5 font-bold cursor-pointer"
        >
          <Lightbulb className="w-3.5 h-3.5" /> Hint
        </button>
        <button
          type="button"
          onClick={() => startNew()}
          className="inline-flex items-center gap-1 rounded-xl bg-[#2563EB] text-white px-3 py-1.5 font-bold cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" /> Baru
        </button>
      </div>

      <div className="w-full max-w-[396px] mx-auto grid grid-cols-9 border-4 border-slate-900 rounded-xl overflow-hidden bg-white dark:bg-slate-900">
        {grid.map((val, idx) => {
          const r = Math.floor(idx / 9);
          const c = idx % 9;
          const fixed = initial[idx] !== 0;
          const isWrong = !fixed && val !== 0 && solution[idx] !== val;
          const isSel = selected === idx;
          const cellNotes = notes[idx] || [];
          return (
            <button
              key={idx}
              type="button"
              onClick={() => setSelected(idx)}
              className={`aspect-square flex items-center justify-center border border-slate-300 dark:border-slate-700 cursor-pointer ${
                c % 3 === 2 && c !== 8 ? 'border-r-2 border-r-slate-900' : ''
              } ${r % 3 === 2 && r !== 8 ? 'border-b-2 border-b-slate-900' : ''} ${
                isSel
                  ? 'bg-[#2563EB]/25'
                  : fixed
                    ? 'bg-slate-100 dark:bg-slate-800'
                    : ''
              }`}
            >
              {val !== 0 ? (
                <span className={`font-mono text-base sm:text-lg font-extrabold ${fixed ? 'text-slate-900 dark:text-white' : isWrong ? 'text-rose-600' : 'text-[#2563EB]'}`}>
                  {val}
                </span>
              ) : cellNotes.length > 0 ? (
                <span className="text-[8px] font-mono leading-none text-slate-500 flex flex-wrap justify-center">
                  {cellNotes.join('')}
                </span>
              ) : null}
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-5 sm:grid-cols-10 gap-1.5 max-w-[420px] mx-auto">
        {[1, 2, 3, 4, 5, 6, 7, 8, 9, 0].map((num) => (
          <button
            key={num}
            type="button"
            onClick={() => placeNumber(num)}
            className="h-10 rounded-xl bg-slate-900 dark:bg-slate-700 text-white font-mono font-bold text-sm cursor-pointer hover:bg-[#2563EB]"
          >
            {num === 0 ? '⌫' : num}
          </button>
        ))}
      </div>

      {won && (
        <p className="font-display font-extrabold text-emerald-600">
          Luar biasa! Sudoku selesai dalam {elapsed} detik!
        </p>
      )}
    </div>
  );
};
