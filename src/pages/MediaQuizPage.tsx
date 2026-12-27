import React, { useEffect, useRef, useState } from 'react';
import { ArrowLeft, CheckCircle2, Eye, Loader2, Music, RotateCcw, Smile, Users, Volume2, XCircle } from 'lucide-react';
import {
  EMOJI_REBUS_ITEMS,
  playSynthMelody,
  SVG_SILHOUETTE_ITEMS,
  SYNTH_MELODY_ITEMS,
} from '../data/mediaQuizBank';
import { createFamilyRoom } from '../lib/familyService';
import type { FamilyCustomQuestion } from '../types/family';

type MediaMode = 'emoji' | 'silhouette' | 'audio';

interface MediaQuizPageProps {
  onBack: () => void;
  onAwardCoins?: (coins: number, label: string) => void;
  hostName?: string;
  onOpenMultiplayerRoom?: (roomCode: string) => void;
}

export const MediaQuizPage: React.FC<MediaQuizPageProps> = ({
  onBack,
  onAwardCoins,
  hostName = 'Host Visual',
  onOpenMultiplayerRoom,
}) => {
  const [mode, setMode] = useState<MediaMode>('emoji');
  const [creatingMp, setCreatingMp] = useState(false);

  const handleStartMultiplayer = async () => {
    if (!onOpenMultiplayerRoom) return;
    setCreatingMp(true);
    try {
      const source = EMOJI_REBUS_ITEMS.slice(0, 12);
      const customQuestions: FamilyCustomQuestion[] = source.map((item, idx) => ({
        id: `emo_${idx}_${Date.now().toString(36)}`,
        question: `Tebak Emoji: ${item.emojis} (${item.hint})`,
        options: [item.options[0], item.options[1], item.options[2], item.options[3]],
        answerIndex: item.correctIndex as 0 | 1 | 2 | 3,
        category: 'meme',
        explanation: item.explanation,
      }));
      const res = await createFamilyRoom({
        title: 'Tebak Emoji Multiplayer',
        hostName,
        category: 'meme',
        difficulty: 'mudah',
        answerMode: 'mcq',
        durationSec: 20,
        questionCount: customQuestions.length,
        showOptionsOnTv: true,
        questionPool: [],
        gameVariant: 'classic',
        customQuestions,
        customOnly: true,
      });
      onOpenMultiplayerRoom(res.code);
    } catch {
      // ignore
    } finally {
      setCreatingMp(false);
    }
  };
  const [idx, setIdx] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [correct, setCorrect] = useState(0);
  const [score, setScore] = useState(0);
  const [finished, setFinished] = useState(false);
  const stopAudioRef = useRef<(() => void) | null>(null);

  const items =
    mode === 'emoji'
      ? EMOJI_REBUS_ITEMS
      : mode === 'silhouette'
        ? SVG_SILHOUETTE_ITEMS
        : SYNTH_MELODY_ITEMS;
  const total = Math.min(8, items.length);
  const current = items[idx % items.length];

  useEffect(() => {
    return () => {
      stopAudioRef.current?.();
    };
  }, []);

  const switchMode = (next: MediaMode) => {
    stopAudioRef.current?.();
    setMode(next);
    setIdx(0);
    setSelected(null);
    setCorrect(0);
    setScore(0);
    setFinished(false);
  };

  const handlePlayAudio = () => {
    if (mode !== 'audio') return;
    stopAudioRef.current?.();
    const mel = SYNTH_MELODY_ITEMS[idx % SYNTH_MELODY_ITEMS.length];
    stopAudioRef.current = playSynthMelody(mel.notes);
  };

  const handlePick = (optIdx: number) => {
    if (selected !== null) return;
    setSelected(optIdx);
    if (optIdx === current.correctIndex) {
      setCorrect((c) => c + 1);
      setScore((s) => s + 100);
    }
  };

  const handleNext = () => {
    stopAudioRef.current?.();
    if (idx + 1 >= total) {
      setFinished(true);
      const earned = 10 + correct * 6;
      onAwardCoins?.(earned, `Kuis Visual/Audio (+${earned} koin)`);
    } else {
      setIdx((i) => i + 1);
      setSelected(null);
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => {
              stopAudioRef.current?.();
              onBack();
            }}
            className="w-10 h-10 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 inline-flex items-center justify-center cursor-pointer hover:border-[#2563EB]"
            aria-label="Kembali"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h1 className="font-display font-extrabold text-2xl md:text-3xl text-slate-900 dark:text-white">
              Tebak Emoji, Siluet & Audio
            </h1>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300">
              100% offline & ringan dengan SVG tajam dan synth melodi Web Audio.
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          {onOpenMultiplayerRoom && (
            <button
              type="button"
              disabled={creatingMp}
              onClick={handleStartMultiplayer}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#2563EB] text-white px-3.5 py-2 text-xs font-extrabold cursor-pointer disabled:opacity-50"
            >
              {creatingMp ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Users className="w-3.5 h-3.5" />}
              Main Multiplayer
            </button>
          )}
          <span className="rounded-xl bg-[#111827] text-[#FACC15] px-4 py-2 text-xs font-extrabold tabular-nums">
            Skor: {score}
          </span>
        </div>
      </div>

      {/* Mode Switcher */}
      <div className="grid grid-cols-3 gap-2.5">
        {([
          { id: 'emoji', label: 'Tebak Emoji', Icon: Smile },
          { id: 'silhouette', label: 'Tebak Siluet', Icon: Eye },
          { id: 'audio', label: 'Tebak Melodi', Icon: Music },
        ] as const).map(({ id, label, Icon }) => {
          const active = mode === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => switchMode(id)}
              className={`rounded-2xl border-2 p-3 flex flex-col sm:flex-row items-center justify-center gap-2 text-xs sm:text-sm font-extrabold cursor-pointer transition ${
                active
                  ? 'bg-[#2563EB] text-white border-[#111827] hah-card-shadow-blue'
                  : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:border-[#2563EB]'
              }`}
            >
              <Icon className="w-4 h-4" />
              {label}
            </button>
          );
        })}
      </div>

      {finished ? (
        <section className="rounded-3xl bg-[#111827] text-white border-2 border-[#111827] p-8 text-center space-y-5 hah-card-shadow-dark">
          <h2 className="font-display font-extrabold text-3xl">Ronde Selesai!</h2>
          <p className="text-xl font-extrabold text-[#FACC15] tabular-nums">
            {correct}/{total} benar · {score} poin
          </p>
          <button
            type="button"
            onClick={() => switchMode(mode)}
            className="inline-flex items-center gap-2 rounded-2xl bg-[#FACC15] text-[#111827] font-display font-extrabold text-sm px-6 py-3 border-2 border-[#111827] cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" /> Main Lagi
          </button>
        </section>
      ) : (
        <section className="rounded-3xl bg-white dark:bg-slate-900 border-2 border-slate-900 dark:border-slate-700 p-6 md:p-8 space-y-6 hah-card-shadow-soft">
          <div className="flex items-center justify-between text-xs font-bold text-slate-500 dark:text-slate-400">
            <span>Petunjuk: {current.hint}</span>
            <span className="tabular-nums">Soal {idx + 1}/{total}</span>
          </div>

          {/* Stimulus Display */}
          <div className="min-h-[160px] rounded-3xl bg-slate-100 dark:bg-slate-800/80 border-2 border-slate-200 dark:border-slate-700 flex flex-col items-center justify-center p-6 text-center gap-3">
            {mode === 'emoji' && (
              <p className="text-5xl sm:text-6xl tracking-wide select-none">
                {EMOJI_REBUS_ITEMS[idx % EMOJI_REBUS_ITEMS.length].emojis}
              </p>
            )}

            {mode === 'silhouette' && (
              <svg
                viewBox={SVG_SILHOUETTE_ITEMS[idx % SVG_SILHOUETTE_ITEMS.length].viewBox}
                className="w-36 h-36 text-[#111827] dark:text-[#FACC15] transition-all"
                fill="currentColor"
                aria-label="Siluet misterius"
              >
                <path d={SVG_SILHOUETTE_ITEMS[idx % SVG_SILHOUETTE_ITEMS.length].path} />
              </svg>
            )}

            {mode === 'audio' && (
              <button
                type="button"
                onClick={handlePlayAudio}
                className="inline-flex items-center gap-2.5 rounded-2xl bg-[#A855F7] hover:bg-purple-600 text-white font-display font-extrabold text-base px-6 py-4 border-2 border-[#111827] hah-card-shadow-purple hah-btn-press cursor-pointer"
              >
                <Volume2 className="w-6 h-6" />
                Putar Melodi Misterius
              </button>
            )}
          </div>

          {/* Options */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {current.options.map((opt, optIdx) => {
              const isPicked = selected === optIdx;
              const isRight = optIdx === current.correctIndex;
              let cls =
                'bg-slate-50 dark:bg-slate-800 border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white hover:border-[#2563EB]';
              if (selected !== null) {
                if (isRight) cls = 'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-600 text-emerald-800 dark:text-emerald-200';
                else if (isPicked) cls = 'bg-rose-50 dark:bg-rose-950/60 border-rose-600 text-rose-800 dark:text-rose-200';
                else cls = 'bg-slate-50 dark:bg-slate-800/50 border-slate-200 dark:border-slate-800 opacity-60';
              }
              return (
                <button
                  key={opt + optIdx}
                  type="button"
                  disabled={selected !== null}
                  onClick={() => handlePick(optIdx)}
                  className={`rounded-2xl border-2 p-4 text-left font-bold text-sm transition cursor-pointer flex items-center justify-between gap-2 ${cls}`}
                >
                  <span>{opt}</span>
                  {selected !== null && isRight && <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />}
                  {selected !== null && isPicked && !isRight && <XCircle className="w-5 h-5 text-rose-600 shrink-0" />}
                </button>
              );
            })}
          </div>

          {selected !== null && (
            <div className="rounded-2xl bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <p className="text-xs text-slate-700 dark:text-slate-200">{current.explanation}</p>
              <button
                type="button"
                onClick={handleNext}
                className="rounded-xl bg-[#2563EB] text-white font-bold text-xs px-5 py-2.5 cursor-pointer shrink-0"
              >
                {idx + 1 >= total ? 'Lihat Hasil' : 'Lanjut →'}
              </button>
            </div>
          )}
        </section>
      )}
    </div>
  );
};
