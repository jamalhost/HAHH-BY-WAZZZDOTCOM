import React, { useEffect, useMemo, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import {
  DEFAULT_ARCADE_WORDS,
  generateWordSearch,
  scrambleWord,
} from '../../arcade/engines/puzzleEngines';
import { ArcadeLiveStateSnapshot, ArcadeWordEntry } from '../../types/arcade';

export const WordGame: React.FC<{
  customWords?: ArcadeWordEntry[];
  onFinishLocal?: (params: { result: 'win' | 'loss' | 'draw'; score: number; durationSec: number }) => void;
  onLiveState?: (snap: ArcadeLiveStateSnapshot) => void;
}> = ({ customWords = [], onFinishLocal, onLiveState }) => {
  const [subMode, setSubMode] = useState<'guess' | 'scramble' | 'search'>('guess');
  const [lang, setLang] = useState<'all' | 'id' | 'en'>('all');
  const [roundIdx, setRoundIdx] = useState(0);
  const [input, setInput] = useState('');
  const [feedback, setFeedback] = useState('');
  const [score, setScore] = useState(0);
  const [foundWords, setFoundWords] = useState<string[]>([]);
  const [searchInput, setSearchInput] = useState('');

  const pool = useMemo(() => {
    const merged = [
      ...DEFAULT_ARCADE_WORDS,
      ...customWords.filter((w) => w.active !== false).map((w) => ({
        word: w.word.toUpperCase(),
        clue: w.clue,
        language: w.language,
        category: w.category,
        difficulty: w.difficulty,
      })),
    ];
    const filtered = lang === 'all' ? merged : merged.filter((w) => w.language === lang);
    return filtered.length > 0 ? filtered : DEFAULT_ARCADE_WORDS;
  }, [customWords, lang]);

  const current = pool[roundIdx % pool.length];
  const scrambled = useMemo(() => scrambleWord(current.word), [current.word, roundIdx]);

  const wsData = useMemo(() => {
    const picks = pool.slice(roundIdx % Math.max(1, pool.length - 4)).slice(0, 5).map((p) => p.word);
    return generateWordSearch(picks.length >= 3 ? picks : DEFAULT_ARCADE_WORDS.slice(0, 5).map((p) => p.word), 9);
  }, [pool, roundIdx]);

  const nextWord = () => {
    setRoundIdx((i) => i + 1);
    setInput('');
    setFeedback('');
    setFoundWords([]);
    setSearchInput('');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const guess = input.trim().toUpperCase();
    if (!guess) return;
    if (guess === current.word.toUpperCase()) {
      const nextScore = score + 100;
      setScore(nextScore);
      setFeedback(`BENAR! Jawabannya ${current.word}! (+100 poin)`);
      onFinishLocal?.({ result: 'win', score: 100, durationSec: 10 });
    } else {
      setFeedback('Belum tepat, coba lagi!');
    }
  };

  const handleWordSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const w = searchInput.trim().toUpperCase();
    if (!w) return;
    if (foundWords.includes(w)) {
      setFeedback(`Kata ${w} sudah ditemukan!`);
      setSearchInput('');
      return;
    }
    if (wsData.placedWords.includes(w)) {
      const nextFound = [...foundWords, w];
      setFoundWords(nextFound);
      setSearchInput('');
      setScore((s) => s + 50);
      setFeedback(
        nextFound.length === wsData.placedWords.length
          ? 'Hebat! Semua kata ditemukan! (+150 bonus)'
          : `Ditemukan: ${w}! (+50 poin)`
      );
      if (nextFound.length === wsData.placedWords.length) {
        onFinishLocal?.({ result: 'win', score: 150, durationSec: 30 });
      }
    } else {
      setFeedback(`Kata "${w}" tidak ada di daftar.`);
    }
  };

  useEffect(() => {
    if (!onLiveState) return;
    const solved = feedback.startsWith('BENAR!');
    onLiveState({
      stateJson: JSON.stringify({
        subMode,
        lang: current.language,
        category: current.category,
        clue: current.clue,
        length: current.word.length,
        pattern:
          subMode === 'guess'
            ? current.word
                .split('')
                .map((ch, i) => (solved || i === 0 ? ch : '_'))
                .join(' ')
            : subMode === 'scramble'
              ? solved
                ? current.word
                : scrambled
              : '',
        wsGrid: subMode === 'search' ? wsData.grid : [],
        wsWords: subMode === 'search' ? wsData.placedWords : [],
        foundWords,
        score,
        feedback,
      }),
      label:
        subMode === 'search'
          ? `Word Search · ${foundWords.length}/${wsData.placedWords.length} kata`
          : subMode === 'scramble'
            ? `Acak Huruf · Skor ${score}`
            : `Tebak Kata · Skor ${score}`,
      score,
      status: 'playing',
    });
  }, [onLiveState, subMode, current, scrambled, wsData, foundWords, score, feedback]);

  return (
    <div className="space-y-4 max-w-lg mx-auto text-center">
      <div className="flex flex-wrap items-center justify-center gap-2 text-xs">
        {(['guess', 'scramble', 'search'] as const).map((m) => (
          <button
            key={m}
            type="button"
            onClick={() => {
              setSubMode(m);
              setFeedback('');
              setInput('');
            }}
            className={`rounded-xl px-3 py-1.5 font-bold cursor-pointer ${
              subMode === m ? 'bg-[#2563EB] text-white' : 'bg-slate-200 dark:bg-slate-800'
            }`}
          >
            {m === 'guess' ? 'Tebak Kata' : m === 'scramble' ? 'Acak Huruf' : 'Word Search'}
          </button>
        ))}
        <select
          value={lang}
          onChange={(e) => {
            setLang(e.target.value as 'all' | 'id' | 'en');
            setRoundIdx(0);
            setInput('');
            setFeedback('');
            setFoundWords([]);
            setSearchInput('');
          }}
          className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 font-semibold"
        >
          <option value="all">ID + EN</option>
          <option value="id">Bahasa Indonesia</option>
          <option value="en">English</option>
        </select>
        <span className="font-mono font-bold text-[#A855F7]">Skor: {score}</span>
      </div>

      {subMode !== 'search' ? (
        <div className="rounded-3xl bg-slate-50 dark:bg-slate-800 border-2 border-slate-900 p-6 space-y-4">
          <p className="text-xs font-bold text-slate-500">
            {current.language.toUpperCase()} · {current.category} · {current.word.length} huruf
          </p>
          {subMode === 'guess' ? (
            <>
              <p className="font-display font-extrabold text-lg">{current.clue}</p>
              <p className="font-mono text-2xl tracking-[0.35em] text-[#2563EB] font-extrabold">
                {current.word.split('').map((ch, i) => (i === 0 ? ch : '_')).join(' ')}
              </p>
            </>
          ) : (
            <>
              <p className="text-xs text-slate-500">Susun huruf acak ini menjadi kata yang benar:</p>
              <p className="font-mono text-3xl tracking-[0.25em] text-[#FF5C8A] font-extrabold">
                {scrambled}
              </p>
              <p className="text-xs text-slate-500 italic">Petunjuk: {current.clue}</p>
            </>
          )}

          <form onSubmit={handleSubmit} className="flex gap-2">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value.toUpperCase())}
              placeholder="Ketik jawaban..."
              className="flex-1 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2.5 text-sm font-bold uppercase"
            />
            <button type="submit" className="rounded-xl bg-[#FACC15] text-[#111827] border-2 border-slate-900 font-bold text-xs px-4 py-2.5 cursor-pointer">
              Cek
            </button>
          </form>
          {feedback && <p className="text-sm font-bold text-emerald-600 dark:text-emerald-400">{feedback}</p>}
          <button
            type="button"
            onClick={nextWord}
            className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 text-white text-xs font-bold px-4 py-2 cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" /> Kata Berikutnya
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          <div className="grid grid-cols-9 gap-1 max-w-[360px] mx-auto bg-slate-900 p-2 rounded-2xl">
            {wsData.grid.map((ch, idx) => (
              <div
                key={idx}
                className="aspect-square rounded bg-white text-slate-900 font-mono font-extrabold text-sm flex items-center justify-center"
              >
                {ch}
              </div>
            ))}
          </div>
          <div className="flex flex-wrap justify-center gap-2 text-xs font-mono font-bold">
            {wsData.placedWords.map((w) => (
              <span
                key={w}
                className={foundWords.includes(w) ? 'line-through text-emerald-600' : 'text-slate-700 dark:text-slate-300'}
              >
                {w}
              </span>
            ))}
          </div>
          <form onSubmit={handleWordSearchSubmit} className="flex gap-2">
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value.toUpperCase())}
              placeholder="Ketik kata yang kamu temukan..."
              className="flex-1 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm uppercase"
            />
            <button type="submit" className="rounded-xl bg-[#2563EB] text-white text-xs font-bold px-4 py-2 cursor-pointer">
              Klaim
            </button>
          </form>
          {feedback && <p className="text-xs font-bold text-emerald-600 dark:text-emerald-400">{feedback}</p>}
          <button
            type="button"
            onClick={nextWord}
            className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 text-white text-xs font-bold px-4 py-2 cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" /> Acak Papan Baru
          </button>
        </div>
      )}
    </div>
  );
};
