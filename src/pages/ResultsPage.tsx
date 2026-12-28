import React, { useState } from 'react';
import {
  Award,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Copy,
  RotateCcw,
  Share2,
  Smartphone,
  Swords,
  Trophy,
  XCircle,
} from 'lucide-react';
import { GameSessionSummary, PageRoute, Question } from '../types';
import { ACHIEVEMENTS, computeLevelFromXp, getScoreReactionCopy } from '../game/engine';
import { ShareScoreModal } from '../components/ShareScoreModal';
import { StoryCardModal } from '../components/StoryCardModal';
import { QuestionFormulaHint } from '../components/QuestionFormulaHint';

interface ResultsPageProps {
  summary: GameSessionSummary;
  questions: Question[];
  playerName: string;
  totalXp: number;
  onReplay: () => void;
  onNavigate: (route: PageRoute) => void;
}

const MODE_LABELS: Record<GameSessionSummary['mode'], string> = {
  solo: 'Solo Quiz',
  daily: 'Daily HAH?!',
  survival: 'Survival Mode',
  trap: 'Mode Jebakan',
  speed: 'Speed Quiz',
  mix: 'Mix Quiz',
  practice: 'Practice Mode',
  world: 'World Challenge',
};

export const ResultsPage: React.FC<ResultsPageProps> = ({
  summary,
  questions,
  playerName,
  totalXp,
  onReplay,
  onNavigate,
}) => {
  const [shareOpen, setShareOpen] = useState(false);
  const [storyOpen, setStoryOpen] = useState(false);
  const [showReview, setShowReview] = useState(false);
  const [copiedText, setCopiedText] = useState(false);
  const reaction = getScoreReactionCopy(summary.accuracy, summary.mode);
  const levelInfo = computeLevelFromXp(totalXp);
  const questionById = new Map(questions.map((q) => [q.id, q]));

  const handleCopySummaryText = async () => {
    const label = MODE_LABELS[summary.mode];
    const regionPart = summary.worldRegion ? ` (${summary.worldRegion === 'semua' ? 'Semua Benua' : summary.worldRegion})` : '';
    const text = [
      `HAH?! — ${label}${regionPart}`,
      `Skor: ${summary.score.toLocaleString('id-ID')} poin`,
      `Benar: ${summary.correctCount}/${summary.totalQuestions} (${summary.accuracy}%)`,
      `Max Combo: ${summary.maxCombo}x | Waktu: ${summary.durationSec} dtk`,
      `Coba kalahin skorku di HAH?! THINK. GUESS. WHAT?!`,
    ].join('\n');
    try {
      await navigator.clipboard.writeText(text);
      setCopiedText(true);
      setTimeout(() => setCopiedText(false), 2200);
    } catch {
      // Ignore clipboard failures
    }
  };

  const unlockedDefs = ACHIEVEMENTS.filter((a) =>
    summary.newlyUnlockedAchievements.includes(a.id)
  );

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      {/* Main Score Card */}
      <section className="rounded-3xl bg-[#111827] text-white border-2 border-[#111827] p-6 sm:p-8 text-center hah-card-shadow-dark relative overflow-hidden">
        <div
          aria-hidden="true"
          className="absolute -top-12 -right-12 w-40 h-40 rounded-full bg-[#2563EB]/30 pointer-events-none"
        />
        <div
          aria-hidden="true"
          className="absolute -bottom-12 -left-12 w-40 h-40 rounded-full bg-[#FF5C8A]/25 pointer-events-none"
        />

        <div className="relative z-10">
          <p className="text-xs font-bold tracking-wider text-[#FACC15]">
            {MODE_LABELS[summary.mode]} {summary.isNewBest ? '· REKOR BARU!' : '· SELESAI'}
          </p>
          <h1 className="mt-2 font-display font-extrabold text-3xl sm:text-4xl">
            {reaction.headline}
          </h1>
          <p className="mt-1.5 text-sm text-slate-300">{reaction.subtitle}</p>

          <div className="mt-6 rounded-2xl bg-[#2563EB] border-2 border-[#111827] py-6 px-4 max-w-sm mx-auto">
            <p className="text-xs font-semibold text-blue-100">Total Skor</p>
            <p
              data-testid="results-score"
              className="mt-1 font-display font-extrabold text-5xl text-[#FACC15] tabular-nums"
            >
              {summary.score.toLocaleString('id-ID')}
            </p>
            <p className="mt-1 text-xs font-semibold text-white/90 tabular-nums">
              +{summary.xpEarned} XP didapat · Level {levelInfo.level}
            </p>
          </div>

          <div className="mt-6 grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
            <div className="rounded-2xl bg-white/10 p-3">
              <p className="text-[11px] text-slate-300">Benar</p>
              <p className="font-display font-extrabold text-xl tabular-nums">
                {summary.correctCount}/{summary.totalQuestions}
              </p>
            </div>
            <div className="rounded-2xl bg-white/10 p-3">
              <p className="text-[11px] text-slate-300">Akurasi</p>
              <p className="font-display font-extrabold text-xl tabular-nums">{summary.accuracy}%</p>
            </div>
            <div className="rounded-2xl bg-white/10 p-3">
              <p className="text-[11px] text-slate-300">Max Combo</p>
              <p className="font-display font-extrabold text-xl text-[#FF5C8A] tabular-nums">
                {summary.maxCombo}x
              </p>
            </div>
            <div className="rounded-2xl bg-white/10 p-3">
              <p className="text-[11px] text-slate-300">Bonus Cepat</p>
              <p className="font-display font-extrabold text-xl text-[#FACC15] tabular-nums">
                +{summary.totalSpeedBonus}
              </p>
            </div>
          </div>

          <div className="mt-7 flex flex-wrap items-stretch sm:items-center justify-center gap-2.5">
            <button
              type="button"
              onClick={onReplay}
              className="inline-flex items-center justify-center gap-2 rounded-2xl bg-[#FACC15] text-[#111827] font-display font-extrabold text-sm px-6 py-3.5 border-2 border-[#111827] hah-card-shadow-yellow hah-btn-press cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              Main Lagi
            </button>
            <button
              type="button"
              onClick={() => onNavigate('multiplayer')}
              className="inline-flex items-center justify-center gap-2 rounded-2xl bg-emerald-500 hover:bg-emerald-600 text-white font-display font-extrabold text-sm px-5 py-3.5 border-2 border-[#111827] cursor-pointer"
            >
              <Swords className="w-4 h-4" />
              Tantang Lagi
            </button>
            <button
              type="button"
              onClick={() => setShareOpen(true)}
              className="inline-flex items-center justify-center gap-2 rounded-2xl bg-[#FF5C8A] text-white font-bold text-sm px-5 py-3.5 border-2 border-[#111827] hah-card-shadow-pink hah-btn-press cursor-pointer"
            >
              <Share2 className="w-4 h-4" />
              Gambar Skor
            </button>
            <button
              type="button"
              onClick={() => setStoryOpen(true)}
              className="inline-flex items-center justify-center gap-2 rounded-2xl bg-[#A855F7] text-white font-bold text-sm px-5 py-3.5 border-2 border-[#111827] hah-card-shadow-purple hah-btn-press cursor-pointer"
            >
              <Smartphone className="w-4 h-4" />
              Story 9:16
            </button>
            <button
              type="button"
              onClick={handleCopySummaryText}
              className="inline-flex items-center justify-center gap-2 rounded-2xl bg-white/10 hover:bg-white/20 text-white font-bold text-sm px-4 py-3.5 border border-white/20 cursor-pointer"
            >
              {copiedText ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
              {copiedText ? 'Disalin!' : 'Salin Teks'}
            </button>
            <button
              type="button"
              onClick={() => onNavigate('leaderboard')}
              className="inline-flex items-center justify-center gap-2 rounded-2xl bg-white/10 hover:bg-white/20 text-white font-bold text-sm px-4 py-3.5 border border-white/20 cursor-pointer"
            >
              <Trophy className="w-4 h-4 text-[#FACC15]" />
              Peringkat
            </button>
          </div>
        </div>
      </section>

      {/* Newly Unlocked Achievements */}
      {unlockedDefs.length > 0 && (
        <section className="rounded-3xl bg-white dark:bg-slate-900 border-2 border-slate-900 dark:border-slate-700 p-5 hah-card-shadow-soft">
          <div className="flex items-center gap-2 mb-3">
            <Award className="w-5 h-5 text-[#FACC15]" />
            <h2 className="font-display font-extrabold text-base text-slate-900 dark:text-white">
              Pencapaian Baru Terbuka!
            </h2>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {unlockedDefs.map((ach) => (
              <div
                key={ach.id}
                className="rounded-2xl bg-slate-50 dark:bg-slate-800 p-3.5 flex items-center gap-3"
              >
                <span
                  style={{ backgroundColor: ach.color }}
                  className="w-10 h-10 rounded-xl border-2 border-slate-900 text-white font-display font-extrabold inline-flex items-center justify-center shrink-0"
                >
                  ★
                </span>
                <div>
                  <p className="font-display font-bold text-sm text-slate-900 dark:text-white">
                    {ach.title}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">{ach.description}</p>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Answer Review */}
      <section className="rounded-3xl bg-white dark:bg-slate-900 border-2 border-slate-900 dark:border-slate-700 overflow-hidden hah-card-shadow-soft">
        <button
          type="button"
          onClick={() => setShowReview((v) => !v)}
          className="w-full p-5 flex items-center justify-between text-left cursor-pointer"
        >
          <span className="font-display font-extrabold text-base text-slate-900 dark:text-white">
            Pembahasan Soal ({summary.answers.length})
          </span>
          {showReview ? (
            <ChevronUp className="w-5 h-5 text-slate-500" />
          ) : (
            <ChevronDown className="w-5 h-5 text-slate-500" />
          )}
        </button>

        {showReview && (
          <div className="px-5 pb-5 divide-y divide-slate-100 dark:divide-slate-800">
            {summary.answers.map((ans, idx) => {
              const q = questionById.get(ans.questionId);
              if (!q) return null;
              return (
                <div key={`${ans.questionId}-${idx}`} className="py-4 first:pt-0">
                  <div className="flex items-start gap-2.5">
                    {ans.isCorrect ? (
                      <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                    ) : (
                      <XCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
                    )}
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-bold text-slate-900 dark:text-white">
                        {idx + 1}. {q.question}
                      </p>
                      <QuestionFormulaHint question={q} compact className="mt-1.5" />
                      <p className="mt-1 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                        Jawaban benar: {q.options[q.correctIndex]}
                      </p>
                      {!ans.isCorrect && ans.selectedIndex !== null && (
                        <p className="text-xs text-rose-600 dark:text-rose-400">
                          Pilihanmu: {q.options[ans.selectedIndex]}
                        </p>
                      )}
                      <p className="mt-1 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                        {q.explanation}
                      </p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      <ShareScoreModal
        open={shareOpen}
        onClose={() => setShareOpen(false)}
        summary={summary}
        playerName={playerName}
        level={levelInfo.level}
      />

      <StoryCardModal
        open={storyOpen}
        onClose={() => setStoryOpen(false)}
        summary={summary}
        playerName={playerName}
        level={levelInfo.level}
      />
    </div>
  );
};
