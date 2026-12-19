import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowRight,
  CheckCircle2,
  Flag,
  Flame,
  Heart,
  Pause,
  Play,
  RotateCcw,
  Volume2,
  VolumeX,
  XCircle,
  Home,
} from 'lucide-react';
import { AnswerResult, CategoryId, Difficulty, Question } from '../types';
import { CATEGORY_META, calculateAnswerScore } from '../game/engine';
import { playClickSound, playCorrectSound, playTickSound, playWrongSound } from '../game/sound';
import { ReportQuestionModal } from '../components/ReportQuestionModal';

interface QuizPlayPageProps {
  mode: 'solo' | 'daily' | 'survival' | 'trap';
  categoryFilter: CategoryId | 'semua';
  difficultyFilter: Difficulty | 'semua';
  questions: Question[];
  soundEnabled: boolean;
  onToggleSound: () => void;
  onComplete: (answers: AnswerResult[], durationSec: number) => void;
  onRestart: () => void;
  onExit: () => void;
  isSignedIn: boolean;
  onRequestSignIn: () => void;
}

const OPTION_LETTERS = ['A', 'B', 'C', 'D'] as const;
const MODE_TITLES: Record<QuizPlayPageProps['mode'], string> = {
  solo: 'Solo Mode',
  daily: 'Daily HAH?!',
  survival: 'Survival Mode',
  trap: 'Mode Jebakan',
};
const DIFF_LABELS: Record<Difficulty, string> = {
  mudah: 'Mudah',
  sedang: 'Sedang',
  sulit: 'Sulit',
};

export const QuizPlayPage: React.FC<QuizPlayPageProps> = ({
  mode,
  questions,
  soundEnabled,
  onToggleSound,
  onComplete,
  onRestart,
  onExit,
  isSignedIn,
  onRequestSignIn,
}) => {
  const [index, setIndex] = useState(0);
  const [remaining, setRemaining] = useState(questions[0]?.timeLimit ?? 12);
  const [paused, setPaused] = useState(false);
  const [combo, setCombo] = useState(0);
  const [score, setScore] = useState(0);
  const [lives, setLives] = useState(mode === 'survival' ? 3 : 99);
  const [answers, setAnswers] = useState<AnswerResult[]>([]);
  const [currentResult, setCurrentResult] = useState<AnswerResult | null>(null);
  const [reportTarget, setReportTarget] = useState<Question | null>(null);
  const [shakeCard, setShakeCard] = useState(false);
  const sessionStartRef = useRef<number>(Date.now());
  const pausedAtRef = useRef<number | null>(null);
  const pausedTotalMsRef = useRef<number>(0);
  const lastTickSecRef = useRef<number>(999);

  const currentQ = questions[index];
  const isAnswered = currentResult !== null;

  useEffect(() => {
    document.body.dataset.state = paused ? 'paused' : 'playing';
    return () => {
      document.body.dataset.state = 'idle';
    };
  }, [paused]);

  const handleTogglePause = useCallback(() => {
    if (reportTarget) return;
    setPaused((prev) => {
      const next = !prev;
      if (next) {
        pausedAtRef.current = Date.now();
      } else if (pausedAtRef.current !== null) {
        pausedTotalMsRef.current += Date.now() - pausedAtRef.current;
        pausedAtRef.current = null;
      }
      return next;
    });
  }, [reportTarget]);

  const submitAnswer = useCallback(
    (selectedIndex: number | null) => {
      if (!currentQ || currentResult !== null) return;
      const result = calculateAnswerScore({
        question: currentQ,
        selectedIndex,
        remainingTime: remaining,
        previousCombo: combo,
      });
      setCurrentResult(result);
      setAnswers((prev) => [...prev, result]);
      setScore((prev) => prev + result.totalPoints);
      setCombo(result.comboAfter);

      if (result.isCorrect) {
        playCorrectSound(soundEnabled, result.comboAfter);
      } else {
        playWrongSound(soundEnabled);
        setShakeCard(true);
        setTimeout(() => setShakeCard(false), 380);
        if (mode === 'survival') {
          setLives((l) => Math.max(0, l - 1));
        }
      }
    },
    [currentQ, currentResult, remaining, combo, soundEnabled, mode]
  );

  const handleNext = useCallback(() => {
    if (!currentResult) return;
    playClickSound(soundEnabled);
    const outOfLives = mode === 'survival' && lives <= 0;
    const isLast = index + 1 >= questions.length;
    if (outOfLives || isLast) {
      const elapsedSec = Math.max(
        1,
        Math.round((Date.now() - sessionStartRef.current - pausedTotalMsRef.current) / 1000)
      );
      onComplete(answers, elapsedSec);
      return;
    }
    const nextIdx = index + 1;
    setIndex(nextIdx);
    setRemaining(questions[nextIdx].timeLimit);
    setCurrentResult(null);
    lastTickSecRef.current = 999;
  }, [currentResult, mode, lives, index, questions, onComplete, answers, soundEnabled]);

  // Countdown timer
  useEffect(() => {
    if (!currentQ || isAnswered || paused || reportTarget) return;
    const timer = window.setInterval(() => {
      setRemaining((prev) => {
        const next = Math.max(0, prev - 0.1);
        const sec = Math.ceil(next);
        if (sec <= 3 && sec >= 1 && sec !== lastTickSecRef.current) {
          lastTickSecRef.current = sec;
          playTickSound(soundEnabled);
        }
        return next;
      });
    }, 100);
    return () => window.clearInterval(timer);
  }, [currentQ, isAnswered, paused, reportTarget, soundEnabled]);

  // Auto-timeout trigger
  useEffect(() => {
    if (!currentQ || isAnswered || paused || reportTarget) return;
    if (remaining <= 0) {
      submitAnswer(null);
    }
  }, [remaining, currentQ, isAnswered, paused, reportTarget, submitAnswer]);

  // Keyboard shortcuts: 1-4 / A-D to answer, Enter/Space for next, Esc/P for pause
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (reportTarget) return;
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      const key = e.key.toLowerCase();
      if (key === 'escape' || key === 'p') {
        e.preventDefault();
        handleTogglePause();
        return;
      }
      if (paused) return;
      if (!isAnswered) {
        if (key === '1' || key === 'a') submitAnswer(0);
        else if (key === '2' || key === 'b') submitAnswer(1);
        else if (key === '3' || key === 'c') submitAnswer(2);
        else if (key === '4' || key === 'd') submitAnswer(3);
      } else if (key === 'enter' || key === ' ') {
        e.preventDefault();
        handleNext();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [paused, isAnswered, reportTarget, handleTogglePause, submitAnswer, handleNext]);

  if (!currentQ) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center p-6 text-center">
        <p className="font-display font-bold text-lg text-slate-900 dark:text-white">
          Tidak ada soal untuk kombinasi filter ini.
        </p>
        <button
          type="button"
          onClick={onExit}
          className="mt-4 rounded-2xl bg-[#2563EB] text-white font-bold px-6 py-3 cursor-pointer"
        >
          Kembali
        </button>
      </div>
    );
  }

  const catMeta = CATEGORY_META[currentQ.category];
  const timeRatio = Math.max(0, Math.min(1, remaining / currentQ.timeLimit));
  const timerUrgent = remaining <= 3.5;

  return (
    <div className="min-h-screen flex flex-col max-w-3xl mx-auto px-4 md:px-6 py-4 md:py-6">
      {/* Compact Game HUD */}
      <header className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleTogglePause}
            aria-label="Jeda permainan"
            className="w-11 h-11 rounded-2xl bg-white dark:bg-slate-900 border-2 border-slate-900 dark:border-slate-700 inline-flex items-center justify-center text-slate-900 dark:text-white hah-card-shadow-soft cursor-pointer"
          >
            <Pause className="w-5 h-5" />
          </button>
          <div className="leading-tight">
            <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
              {MODE_TITLES[mode]}
            </p>
            <p className="font-display font-extrabold text-base text-slate-900 dark:text-white tabular-nums">
              {index + 1} / {questions.length}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 sm:gap-3">
          {mode === 'survival' && (
            <div className="flex items-center gap-1" aria-label={`Sisa ${lives} nyawa`}>
              {[0, 1, 2].map((heartIdx) => (
                <Heart
                  key={heartIdx}
                  className={`w-5 h-5 ${
                    heartIdx < lives
                      ? 'text-[#FF5C8A] fill-[#FF5C8A]'
                      : 'text-slate-300 dark:text-slate-700'
                  }`}
                />
              ))}
            </div>
          )}

          {combo >= 2 && (
            <div className="inline-flex items-center gap-1 rounded-xl bg-[#FF5C8A] text-white px-2.5 py-1.5 text-xs font-extrabold border-2 border-slate-900 tabular-nums">
              <Flame className="w-3.5 h-3.5" />
              {combo}x
            </div>
          )}

          <div className="rounded-2xl bg-[#111827] text-[#FACC15] px-3.5 py-1.5 border-2 border-slate-900 font-display font-extrabold text-base tabular-nums min-w-[76px] text-center">
            {score.toLocaleString('id-ID')}
          </div>

          <button
            type="button"
            onClick={onToggleSound}
            aria-label={soundEnabled ? 'Matikan suara' : 'Aktifkan suara'}
            className="w-11 h-11 rounded-2xl bg-white dark:bg-slate-900 border-2 border-slate-900 dark:border-slate-700 inline-flex items-center justify-center text-slate-900 dark:text-white hah-card-shadow-soft cursor-pointer"
          >
            {soundEnabled ? <Volume2 className="w-5 h-5" /> : <VolumeX className="w-5 h-5" />}
          </button>
        </div>
      </header>

      {/* Progress & Countdown Bar */}
      <div className="mt-4 space-y-1.5">
        <div className="flex items-center justify-between text-xs font-bold tabular-nums">
          <span className="text-slate-500 dark:text-slate-400">
            {catMeta.name} · {DIFF_LABELS[currentQ.difficulty]}
            {currentQ.isTrap ? ' · Jebakan' : ''}
          </span>
          <span className={!isAnswered && timerUrgent ? 'text-[#FF5C8A]' : 'text-slate-700 dark:text-slate-200'}>
            {isAnswered ? 'Dijawab' : `${Math.ceil(remaining)} dtk`}
          </span>
        </div>
        <div className="h-3 rounded-full bg-slate-200 dark:bg-slate-800 border border-slate-900/20 dark:border-slate-700 overflow-hidden">
          <div
            style={{
              transform: `scaleX(${timeRatio})`,
              transformOrigin: 'left center',
              backgroundColor: isAnswered
                ? currentResult.isCorrect
                  ? '#10B981'
                  : '#F43F5E'
                : timerUrgent
                  ? '#FF5C8A'
                  : remaining / currentQ.timeLimit < 0.5
                    ? '#FACC15'
                    : '#2563EB',
            }}
            className="h-full w-full transition-transform duration-100 ease-linear"
          />
        </div>
      </div>

      {/* Main Question Card */}
      <main className="flex-1 flex flex-col justify-center py-5">
        <AnimatePresence mode="wait">
          <motion.div
            key={currentQ.id}
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.18 }}
            className={shakeCard ? 'animate-shake' : ''}
          >
            <div className="rounded-3xl bg-white dark:bg-slate-900 border-2 border-slate-900 dark:border-slate-700 p-6 md:p-8 hah-card-shadow-soft">
              <h1 className="font-display font-extrabold text-xl sm:text-2xl md:text-[26px] leading-snug text-slate-900 dark:text-white">
                {currentQ.question}
              </h1>

              <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-3">
                {currentQ.options.map((opt, optIdx) => {
                  const isCorrectOpt = optIdx === currentQ.correctIndex;
                  const isSelected = currentResult?.selectedIndex === optIdx;

                  let styleClass =
                    'bg-slate-50 dark:bg-slate-800/80 border-slate-900/15 dark:border-slate-700 text-slate-900 dark:text-slate-100 hover:border-[#2563EB] hover:bg-blue-50/70 dark:hover:bg-blue-950/40';
                  let letterBg = 'bg-white dark:bg-slate-700 text-slate-700 dark:text-slate-200 border-slate-300 dark:border-slate-600';

                  if (isAnswered) {
                    if (isCorrectOpt) {
                      styleClass =
                        'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-600 text-emerald-950 dark:text-emerald-100';
                      letterBg = 'bg-emerald-600 text-white border-emerald-700';
                    } else if (isSelected && !isCorrectOpt) {
                      styleClass =
                        'bg-rose-50 dark:bg-rose-950/60 border-rose-600 text-rose-950 dark:text-rose-100';
                      letterBg = 'bg-rose-600 text-white border-rose-700';
                    } else {
                      styleClass =
                        'bg-slate-50 dark:bg-slate-900/60 border-slate-200 dark:border-slate-800 text-slate-400 dark:text-slate-500 opacity-75';
                    }
                  }

                  return (
                    <button
                      key={optIdx}
                      type="button"
                      disabled={isAnswered}
                      onClick={() => submitAnswer(optIdx)}
                      className={`min-h-[58px] w-full text-left rounded-2xl border-2 px-4 py-3 flex items-center gap-3 transition-colors hah-btn-press ${
                        isAnswered ? 'cursor-default' : 'cursor-pointer'
                      } ${styleClass}`}
                    >
                      <span
                        className={`w-8 h-8 rounded-xl border text-xs font-extrabold inline-flex items-center justify-center shrink-0 ${letterBg}`}
                      >
                        {OPTION_LETTERS[optIdx]}
                      </span>
                      <span className="text-sm sm:text-[15px] font-semibold leading-snug flex-1">
                        {opt}
                      </span>
                      {isAnswered && isCorrectOpt && (
                        <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                      )}
                      {isAnswered && isSelected && !isCorrectOpt && (
                        <XCircle className="w-5 h-5 text-rose-600 shrink-0" />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Instant Feedback & Explanation */}
            {currentResult && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.18 }}
                className={`mt-4 rounded-3xl border-2 p-5 ${
                  currentResult.isCorrect
                    ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-600'
                    : 'bg-rose-50 dark:bg-rose-950/40 border-rose-600'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    {currentResult.isCorrect ? (
                      <CheckCircle2 className="w-5 h-5 text-emerald-700 dark:text-emerald-400" />
                    ) : (
                      <XCircle className="w-5 h-5 text-rose-700 dark:text-rose-400" />
                    )}
                    <p className="font-display font-extrabold text-base text-slate-900 dark:text-white">
                      {currentResult.isCorrect
                        ? 'Mantap, Benar!'
                        : currentResult.timedOut
                          ? 'Waktu Habis!'
                          : 'HAH?! Kurang Tepat!'}
                    </p>
                  </div>

                  {currentResult.isCorrect && (
                    <p className="text-xs font-extrabold text-emerald-800 dark:text-emerald-300 tabular-nums">
                      +{currentResult.totalPoints} poin
                      {currentResult.speedBonus > 0 ? ` (cepat +${currentResult.speedBonus})` : ''}
                      {currentResult.comboBonus > 0 ? ` (combo +${currentResult.comboBonus})` : ''}
                    </p>
                  )}
                </div>

                <p className="mt-2 text-sm text-slate-700 dark:text-slate-200 leading-relaxed">
                  {currentQ.explanation}
                </p>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => setReportTarget(currentQ)}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white cursor-pointer"
                  >
                    <Flag className="w-3.5 h-3.5" />
                    Laporkan Soal
                  </button>

                  <button
                    type="button"
                    onClick={handleNext}
                    className="inline-flex items-center justify-center gap-2 rounded-2xl bg-[#111827] dark:bg-[#FACC15] text-white dark:text-[#111827] font-display font-extrabold text-sm px-6 py-3 border-2 border-slate-900 hah-card-shadow-dark hah-btn-press cursor-pointer"
                  >
                    {mode === 'survival' && lives <= 0
                      ? 'Lihat Hasil'
                      : index + 1 >= questions.length
                        ? 'Lihat Skor Akhir'
                        : 'Soal Berikutnya'}
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </motion.div>
            )}
          </motion.div>
        </AnimatePresence>
      </main>

      <p className="text-center text-xs text-slate-400 dark:text-slate-500 hidden sm:block">
        Pintasan keyboard: 1–4 atau A–D untuk menjawab · Enter untuk lanjut · Esc untuk jeda
      </p>

      {/* Pause Modal */}
      {paused && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Permainan dijeda"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
        >
          <div className="w-full max-w-sm rounded-3xl bg-white dark:bg-slate-900 border-2 border-slate-900 dark:border-slate-700 p-6 text-center hah-card-shadow-soft">
            <h2 className="font-display font-extrabold text-2xl text-slate-900 dark:text-white">
              Istirahat Dulu
            </h2>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-300 tabular-nums">
              Soal {index + 1} dari {questions.length} · Skor {score.toLocaleString('id-ID')}
            </p>
            <div className="mt-6 space-y-3">
              <button
                type="button"
                onClick={handleTogglePause}
                className="w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-[#2563EB] text-white font-bold text-sm py-3 border-2 border-slate-900 hah-card-shadow-dark cursor-pointer"
              >
                <Play className="w-4 h-4 fill-current" />
                Lanjutkan Main
              </button>
              <button
                type="button"
                onClick={() => {
                  setPaused(false);
                  onRestart();
                }}
                className="w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-[#FACC15] text-[#111827] font-bold text-sm py-3 border-2 border-slate-900 hah-card-shadow-dark cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                Ulang Ronde Ini
              </button>
              <button
                type="button"
                onClick={onExit}
                className="w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-100 font-semibold text-sm py-3 cursor-pointer"
              >
                <Home className="w-4 h-4" />
                Keluar ke Beranda
              </button>
            </div>
          </div>
        </div>
      )}

      <ReportQuestionModal
        question={reportTarget}
        onClose={() => setReportTarget(null)}
        isSignedIn={isSignedIn}
        onRequestSignIn={onRequestSignIn}
      />
    </div>
  );
};
