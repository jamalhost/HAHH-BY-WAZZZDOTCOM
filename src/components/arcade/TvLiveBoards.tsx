import React from 'react';
import { Zap } from 'lucide-react';
import type { ArcadeGameId } from '../../types/arcade';

const TILE_2048_COLOR: Record<number, string> = {
  0: 'bg-slate-800 text-transparent',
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
  2048: 'bg-[#111827] text-[#FACC15] ring-2 ring-[#FACC15]',
};

interface TvLiveExtraBoardProps {
  gameId: ArcadeGameId;
  stateJson: string;
}

export const TvLiveExtraBoard: React.FC<TvLiveExtraBoardProps> = ({ gameId, stateJson }) => {
  let data: Record<string, unknown> = {};
  try {
    data = JSON.parse(stateJson || '{}') as Record<string, unknown>;
  } catch {
    return null;
  }

  if (gameId === 'memory') {
    const deck = Array.isArray(data.deck) ? (data.deck as string[]) : [];
    const flipped = Array.isArray(data.flipped) ? (data.flipped as number[]) : [];
    const matched = Array.isArray(data.matched) ? (data.matched as number[]) : [];
    const pairCount = typeof data.pairCount === 'number' ? data.pairCount : 8;
    const errors = typeof data.errors === 'number' ? data.errors : 0;
    if (deck.length === 0) return null;

    return (
      <div className="w-full max-w-[520px] space-y-3 text-center">
        <div className="flex items-center justify-center gap-4 text-xs font-mono font-bold text-slate-300">
          <span>Pasangan: {Math.floor(matched.length / 2)}/{pairCount}</span>
          <span>Salah: {errors}</span>
        </div>
        <div
          className={`grid gap-2.5 mx-auto ${
            pairCount === 6 ? 'grid-cols-4' : pairCount === 8 ? 'grid-cols-4' : 'grid-cols-5'
          }`}
        >
          {deck.map((sym, idx) => {
            const isMatched = matched.includes(idx);
            const isOpen = isMatched || flipped.includes(idx);
            return (
              <div
                key={idx}
                className={`aspect-square rounded-2xl border-2 border-slate-950 text-3xl sm:text-4xl flex items-center justify-center select-none ${
                  isMatched
                    ? 'bg-emerald-400 text-slate-950'
                    : isOpen
                      ? 'bg-[#FACC15] text-slate-950'
                      : 'bg-[#2563EB] text-white'
                }`}
              >
                {isOpen && sym ? sym : '?'}
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  if (gameId === 'word') {
    const subMode = typeof data.subMode === 'string' ? data.subMode : 'guess';
    const clue = typeof data.clue === 'string' ? data.clue : '';
    const pattern = typeof data.pattern === 'string' ? data.pattern : '';
    const category = typeof data.category === 'string' ? data.category : '';
    const lang = typeof data.lang === 'string' ? data.lang : '';
    const score = typeof data.score === 'number' ? data.score : 0;
    const feedback = typeof data.feedback === 'string' ? data.feedback : '';
    const wsGrid = Array.isArray(data.wsGrid) ? (data.wsGrid as string[]) : [];
    const wsWords = Array.isArray(data.wsWords) ? (data.wsWords as string[]) : [];
    const foundWords = Array.isArray(data.foundWords) ? (data.foundWords as string[]) : [];

    return (
      <div className="w-full max-w-xl rounded-3xl bg-slate-900 border-2 border-slate-700 p-6 space-y-4 text-center">
        <div className="flex flex-wrap items-center justify-center gap-3 text-xs font-bold text-slate-400 uppercase tracking-wider">
          <span>{subMode === 'search' ? 'Word Search' : subMode === 'scramble' ? 'Acak Huruf' : 'Tebak Kata'}</span>
          {lang && <span>· {lang.toUpperCase()}</span>}
          {category && <span>· {category}</span>}
          <span className="text-[#FACC15]">· Skor {score}</span>
        </div>

        {subMode === 'search' && wsGrid.length > 0 ? (
          <>
            <div className="grid grid-cols-9 gap-1 max-w-[380px] mx-auto bg-slate-950 p-2 rounded-2xl">
              {wsGrid.map((ch, i) => (
                <div
                  key={i}
                  className="aspect-square rounded bg-white text-slate-900 font-mono font-extrabold text-sm sm:text-base flex items-center justify-center"
                >
                  {ch}
                </div>
              ))}
            </div>
            <div className="flex flex-wrap justify-center gap-2 text-xs font-mono font-bold">
              {wsWords.map((w) => (
                <span
                  key={w}
                  className={foundWords.includes(w) ? 'line-through text-emerald-400' : 'text-slate-200'}
                >
                  {w}
                </span>
              ))}
            </div>
          </>
        ) : (
          <>
            {clue && <p className="font-display font-extrabold text-xl sm:text-2xl text-white">{clue}</p>}
            {pattern && (
              <p
                className={`font-mono text-2xl sm:text-4xl font-extrabold tracking-[0.28em] break-words ${
                  subMode === 'scramble' ? 'text-[#FF5C8A]' : 'text-[#FACC15]'
                }`}
              >
                {pattern}
              </p>
            )}
          </>
        )}

        {feedback && <p className="text-sm font-bold text-emerald-400">{feedback}</p>}
      </div>
    );
  }

  if (gameId === 'sudoku') {
    const grid = Array.isArray(data.grid) ? (data.grid as number[]) : [];
    const initial = Array.isArray(data.initial) ? (data.initial as number[]) : [];
    const wrongIndices = Array.isArray(data.wrongIndices) ? (data.wrongIndices as number[]) : [];
    const selected = typeof data.selected === 'number' ? data.selected : null;
    if (grid.length !== 81) return null;

    return (
      <div className="w-full max-w-[460px] mx-auto grid grid-cols-9 border-4 border-slate-950 rounded-2xl overflow-hidden bg-white shadow-xl">
        {grid.map((val, idx) => {
          const r = Math.floor(idx / 9);
          const c = idx % 9;
          const fixed = initial[idx] !== 0;
          const isWrong = wrongIndices.includes(idx);
          const isSel = selected === idx;
          return (
            <div
              key={idx}
              className={`aspect-square flex items-center justify-center border border-slate-300 font-mono text-base sm:text-xl font-extrabold ${
                c % 3 === 2 && c !== 8 ? 'border-r-2 border-r-slate-900' : ''
              } ${r % 3 === 2 && r !== 8 ? 'border-b-2 border-b-slate-900' : ''} ${
                isSel ? 'bg-[#2563EB]/25' : fixed ? 'bg-slate-100' : 'bg-white'
              } ${fixed ? 'text-slate-900' : isWrong ? 'text-rose-600' : 'text-[#2563EB]'}`}
            >
              {val || ''}
            </div>
          );
        })}
      </div>
    );
  }

  if (gameId === 'mines') {
    const rows = typeof data.rows === 'number' ? data.rows : 8;
    const cols = typeof data.cols === 'number' ? data.cols : 8;
    const mines = typeof data.mines === 'number' ? data.mines : 10;
    const flags = typeof data.flags === 'number' ? data.flags : 0;
    const cells = Array.isArray(data.cells) ? (data.cells as (number | string)[]) : [];
    if (cells.length !== rows * cols) return null;

    return (
      <div className="w-full max-w-[460px] space-y-3 text-center">
        <div className="flex items-center justify-center gap-4 text-xs font-mono font-bold text-slate-300">
          <span>💣 Tersisa: {Math.max(0, mines - flags)}</span>
          <span>🚩 Bendera: {flags}</span>
        </div>
        <div
          className="mx-auto grid gap-0.5 bg-slate-950 p-2 rounded-2xl"
          style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}
        >
          {cells.map((cell, idx) => {
            const isHidden = cell === -1;
            const isFlag = cell === 'F';
            const isMine = cell === 'M';
            return (
              <div
                key={idx}
                className={`aspect-square rounded text-xs sm:text-sm font-mono font-extrabold flex items-center justify-center ${
                  isMine
                    ? 'bg-rose-600 text-white'
                    : isHidden || isFlag
                      ? 'bg-slate-600 text-white'
                      : 'bg-slate-100 text-slate-900'
                }`}
              >
                {isMine ? '💣' : isFlag ? '🚩' : typeof cell === 'number' && cell > 0 ? cell : ''}
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  if (gameId === 'reaction') {
    const phase = typeof data.phase === 'string' ? data.phase : 'idle';
    const results = Array.isArray(data.results) ? (data.results as number[]) : [];
    const lastMs = typeof data.lastMs === 'number' ? data.lastMs : null;
    const avg = typeof data.avg === 'number' ? data.avg : null;
    const best = typeof data.best === 'number' ? data.best : null;

    return (
      <div className="w-full max-w-lg space-y-4 text-center">
        <div
          className={`w-full min-h-[240px] rounded-3xl border-4 border-slate-950 flex flex-col items-center justify-center gap-3 p-6 font-display font-extrabold ${
            phase === 'go'
              ? 'bg-emerald-500 text-slate-950'
              : phase === 'waiting'
                ? 'bg-rose-600 text-white'
                : phase === 'tooSoon'
                  ? 'bg-amber-500 text-slate-950'
                  : 'bg-[#2563EB] text-white'
          }`}
        >
          <Zap className="w-12 h-12" />
          <p className="text-2xl sm:text-4xl">
            {phase === 'idle' && 'Siap Mulai'}
            {phase === 'waiting' && 'Tunggu HIJAU...'}
            {phase === 'go' && 'TAP SEKARANG!'}
            {phase === 'tooSoon' && 'Terlalu Cepat!'}
            {phase === 'roundDone' && lastMs !== null && `${lastMs} ms!`}
            {phase === 'finished' && avg !== null && `Rata-rata ${avg} ms`}
          </p>
        </div>

        <div className="flex flex-wrap justify-center gap-2 text-xs font-mono font-bold text-slate-200">
          <span>Ronde {results.length}/5</span>
          {best !== null && <span className="text-[#FACC15]">· Terbaik {best} ms</span>}
          {avg !== null && <span className="text-emerald-400">· Avg {avg} ms</span>}
        </div>
        {results.length > 0 && (
          <div className="flex flex-wrap justify-center gap-2 text-xs font-mono">
            {results.map((ms, i) => (
              <span key={i} className="rounded-lg bg-slate-800 px-2.5 py-1 text-white">
                #{i + 1}: {ms}ms
              </span>
            ))}
          </div>
        )}
      </div>
    );
  }

  if (gameId === 'g2048') {
    const board = Array.isArray(data.board) ? (data.board as number[]) : [];
    const score = typeof data.score === 'number' ? data.score : 0;
    const best = typeof data.best === 'number' ? data.best : 0;
    if (board.length !== 16) return null;

    return (
      <div className="w-full max-w-[380px] space-y-3 text-center">
        <div className="flex items-center justify-center gap-3 text-xs font-mono font-bold">
          <span className="rounded-xl bg-[#2563EB] text-white px-3.5 py-1.5">Skor: {score}</span>
          <span className="rounded-xl bg-[#FACC15] text-[#111827] px-3.5 py-1.5">Best: {best}</span>
        </div>
        <div className="grid grid-cols-4 gap-2.5 bg-slate-950 p-3 rounded-3xl border-2 border-slate-700">
          {board.map((v, i) => (
            <div
              key={i}
              className={`aspect-square rounded-2xl flex items-center justify-center font-display font-extrabold text-2xl sm:text-3xl tabular-nums ${
                TILE_2048_COLOR[v] || 'bg-[#111827] text-[#FF5C8A]'
              }`}
            >
              {v || ''}
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (gameId === 'blocks') {
    const rows = typeof data.rows === 'number' ? data.rows : 18;
    const cols = typeof data.cols === 'number' ? data.cols : 10;
    const grid = Array.isArray(data.grid) ? (data.grid as string[]) : [];
    const piece = (data.piece as { color?: string; cells?: Array<{ r: number; c: number }> }) || null;
    const score = typeof data.score === 'number' ? data.score : 0;
    const lines = typeof data.lines === 'number' ? data.lines : 0;
    const level = typeof data.level === 'number' ? data.level : 1;
    if (grid.length !== rows * cols) return null;

    const activeSet = new Set(
      Array.isArray(piece?.cells) ? piece!.cells.map((pt) => `${pt.r},${pt.c}`) : []
    );

    return (
      <div className="space-y-3 text-center">
        <div className="flex items-center justify-center gap-4 text-xs font-mono font-bold text-slate-300">
          <span>Skor: {score}</span>
          <span>Baris: {lines}</span>
          <span className="text-[#FACC15]">Lv {level}</span>
        </div>
        <div className="mx-auto w-[260px] sm:w-[290px] grid grid-cols-10 gap-px bg-slate-950 p-2 rounded-2xl border-4 border-slate-800">
          {grid.map((cellColor, idx) => {
            const r = Math.floor(idx / cols);
            const c = idx % cols;
            const color = activeSet.has(`${r},${c}`) ? piece?.color || '#FACC15' : cellColor;
            return (
              <div
                key={idx}
                className="aspect-square rounded-[3px]"
                style={{ backgroundColor: color || '#1E293B' }}
              />
            );
          })}
        </div>
      </div>
    );
  }

  if (gameId === 'draw') {
    const imgUrl = typeof data.imageDataUrl === 'string' ? data.imageDataUrl : '';
    const hint = typeof data.hint === 'string' ? data.hint : '';
    const isSafeDataImg = imgUrl.startsWith('data:image/jpeg;base64,') || imgUrl.startsWith('data:image/png;base64,');

    return (
      <div className="w-full max-w-2xl space-y-3 text-center">
        <div className="inline-flex items-center gap-2 rounded-xl bg-slate-900 border border-slate-700 px-4 py-1.5 text-xs font-bold text-slate-300">
          <span>Kata Rahasia:</span>
          <span className="text-[#FACC15]">{hint || 'Disembunyikan'}</span>
        </div>
        {isSafeDataImg ? (
          <img
            src={imgUrl}
            alt="Kanvas gambar langsung"
            className="w-full max-h-[60vh] object-contain rounded-3xl border-4 border-slate-950 bg-white shadow-xl mx-auto"
          />
        ) : (
          <div className="w-full h-64 rounded-3xl border-4 border-slate-800 bg-slate-900 flex items-center justify-center text-sm text-slate-400">
            Menunggu goresan pertama...
          </div>
        )}
      </div>
    );
  }

  if (gameId === 'battleship') {
    const size = typeof data.size === 'number' ? data.size : 8;
    const myShots = new Set(Array.isArray(data.myShots) ? (data.myShots as number[]) : []);
    const myHits = new Set(Array.isArray(data.myHits) ? (data.myHits as number[]) : []);
    const aiShots = new Set(Array.isArray(data.aiShots) ? (data.aiShots as number[]) : []);
    const aiHits = new Set(Array.isArray(data.aiHits) ? (data.aiHits as number[]) : []);

    return (
      <div className="w-full max-w-2xl grid grid-cols-1 sm:grid-cols-2 gap-5 text-center">
        <div>
          <p className="text-xs font-bold text-slate-300 mb-2">
            Tembakan Pemain (Hit: {myHits.size})
          </p>
          <div className="grid grid-cols-8 gap-1 bg-slate-950 p-2 rounded-2xl">
            {Array.from({ length: size * size }, (_, idx) => {
              const hit = myHits.has(idx);
              const shot = myShots.has(idx);
              return (
                <div
                  key={idx}
                  className={`aspect-square rounded text-xs flex items-center justify-center font-bold ${
                    hit ? 'bg-rose-500 text-white' : shot ? 'bg-slate-400 text-slate-900' : 'bg-sky-800'
                  }`}
                >
                  {hit ? '💥' : shot ? '•' : ''}
                </div>
              );
            })}
          </div>
        </div>
        <div>
          <p className="text-xs font-bold text-slate-300 mb-2">
            Tembakan AI (Hit: {aiHits.size})
          </p>
          <div className="grid grid-cols-8 gap-1 bg-slate-950 p-2 rounded-2xl">
            {Array.from({ length: size * size }, (_, idx) => {
              const hit = aiHits.has(idx);
              const shot = aiShots.has(idx);
              return (
                <div
                  key={idx}
                  className={`aspect-square rounded text-xs flex items-center justify-center font-bold ${
                    hit ? 'bg-rose-600 text-white' : shot ? 'bg-slate-500 text-white' : 'bg-sky-900'
                  }`}
                >
                  {hit ? '💥' : shot ? '•' : ''}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  if (gameId === 'maze') {
    const size = typeof data.size === 'number' ? data.size : 9;
    const walls = Array.isArray(data.walls) ? (data.walls as boolean[][]) : [];
    const checkpoints = Array.isArray(data.checkpoints) ? (data.checkpoints as number[]) : [];
    const visitedCp = Array.isArray(data.visitedCp) ? (data.visitedCp as number[]) : [];
    const goal = typeof data.goal === 'number' ? data.goal : size * size - 1;
    const pos = typeof data.pos === 'number' ? data.pos : 0;
    if (walls.length !== size * size) return null;

    return (
      <div className="w-full max-w-[440px] space-y-3 text-center">
        <p className="text-xs font-mono font-bold text-slate-300">
          Labirin {size}×{size} · Checkpoint {visitedCp.length}/{checkpoints.length}
        </p>
        <div
          className="w-full mx-auto aspect-square grid bg-white border-4 border-slate-950 rounded-2xl overflow-hidden"
          style={{ gridTemplateColumns: `repeat(${size}, minmax(0, 1fr))` }}
        >
          {walls.map((w, idx) => {
            const isPlayer = pos === idx;
            const isGoal = idx === goal;
            const isCp = checkpoints.includes(idx);
            return (
              <div
                key={idx}
                className={`flex items-center justify-center text-xs sm:text-sm font-bold ${
                  w[0] ? 'border-t-2 border-t-slate-900' : ''
                } ${w[1] ? 'border-r-2 border-r-slate-900' : ''} ${
                  w[2] ? 'border-b-2 border-b-slate-900' : ''
                } ${w[3] ? 'border-l-2 border-l-slate-900' : ''} ${
                  isGoal ? 'bg-emerald-300' : isCp ? (visitedCp.includes(idx) ? 'bg-purple-200' : 'bg-yellow-200') : ''
                }`}
              >
                {isPlayer ? '😎' : isGoal ? '🏁' : isCp ? '★' : ''}
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  return null;
};
