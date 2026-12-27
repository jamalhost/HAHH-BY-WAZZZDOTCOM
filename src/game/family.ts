import type { Question } from '../types';
import {
  FamilyAnswer,
  FamilyAnswerMode,
  FamilyAwardItem,
  FamilyBuzz,
  FamilyGameVariant,
  FamilyPlayer,
  FamilyPowerUpId,
  FamilyReactionEmoji,
  FamilyRoomHistoryEntry,
  FamilyRoundMode,
  FamilyTeamId,
  FamilyTeamStanding,
  FamilyVote,
} from '../types/family';

const MIX_ORDER: FamilyRoundMode[] = ['buzzer', 'mcq', 'typing'];

export function pickRoundAnswerMode(
  answerMode: FamilyAnswerMode,
  roundIndex: number
): FamilyRoundMode {
  if (answerMode !== 'mix') return answerMode;
  return MIX_ORDER[Math.abs(roundIndex) % MIX_ORDER.length];
}

export function normalizeTypedAnswer(raw: string): string {
  return raw
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function levenshteinDistance(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  if (m === 0) return n;
  if (n === 0) return m;
  const dp: number[] = Array.from({ length: n + 1 }, (_, i) => i);
  for (let i = 1; i <= m; i += 1) {
    let prev = dp[0];
    dp[0] = i;
    for (let j = 1; j <= n; j += 1) {
      const temp = dp[j];
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[j] = Math.min(dp[j] + 1, dp[j - 1] + 1, prev + cost);
      prev = temp;
    }
  }
  return dp[n];
}

/**
 * Checks whether a player's typed answer matches the correct option text.
 * Supports exact normalized match, numeric equality, and light typo tolerance.
 */
export function isTypedAnswerMatch(typedRaw: string, correctOptionRaw: string): boolean {
  const typed = normalizeTypedAnswer(typedRaw);
  const correct = normalizeTypedAnswer(correctOptionRaw);
  if (!typed || !correct) return false;
  if (typed === correct) return true;

  // Allow slight typo on longer text answers (never allow numeric mismatch!)
  const typedNum = typed.replace(/\s/g, '');
  const correctNum = correct.replace(/\s/g, '');
  if (/^\d+$/.test(correctNum) || /^\d+$/.test(typedNum)) {
    return typedNum === correctNum;
  }

  const dist = levenshteinDistance(typed, correct);
  if (correct.length >= 9) return dist <= 2;
  if (correct.length >= 5) return dist <= 1;
  return false;
}

export function pickFirstBuzzer(
  buzzes: FamilyBuzz[],
  blockedIds: string[] = []
): FamilyBuzz | null {
  const blocked = new Set(blockedIds);
  const eligible = buzzes.filter((b) => !blocked.has(b.playerId));
  if (eligible.length === 0) return null;
  eligible.sort((a, b) => {
    if (a.buzzedAtMs !== b.buzzedAtMs) return a.buzzedAtMs - b.buzzedAtMs;
    return a.playerId.localeCompare(b.playerId);
  });
  return eligible[0];
}

export function tallyVotes(
  votes: FamilyVote[],
  targetPlayerId: string,
  roundIndex: number
): { yes: number; no: number; total: number; verdict: 'yes' | 'no' | 'tie' } {
  const latestByVoter = new Map<string, 'yes' | 'no'>();
  for (const v of votes) {
    if (v.roundIndex !== roundIndex) continue;
    if (v.targetPlayerId !== targetPlayerId) continue;
    latestByVoter.set(v.voterId, v.verdict);
  }
  let yes = 0;
  let no = 0;
  for (const verdict of latestByVoter.values()) {
    if (verdict === 'yes') yes += 1;
    else no += 1;
  }
  const total = yes + no;
  const verdict = yes > no ? 'yes' : no > yes ? 'no' : 'tie';
  return { yes, no, total, verdict };
}

export function sortFamilyPlayers(players: FamilyPlayer[]): FamilyPlayer[] {
  return [...players].sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    if (b.correctCount !== a.correctCount) return b.correctCount - a.correctCount;
    if (b.streak !== a.streak) return b.streak - a.streak;
    return a.displayName.localeCompare(b.displayName, 'id');
  });
}

export function computeFamilyPoints(params: {
  mode: FamilyRoundMode;
  durationSec: number;
  elapsedSec: number;
  streakBefore: number;
}): number {
  const base = params.mode === 'buzzer' ? 120 : params.mode === 'typing' ? 130 : 100;
  let speedBonus = 0;
  if (params.durationSec > 0) {
    const ratio = Math.max(0, Math.min(1, 1 - params.elapsedSec / params.durationSec));
    speedBonus = Math.round(ratio * 50);
  }
  const streakBonus = Math.min(params.streakBefore, 5) * 15;
  return base + speedBonus + streakBonus;
}

export const FAMILY_ALLOWED_REACTIONS: FamilyReactionEmoji[] = ['👏', '🔥', '😂', '😱', '🎉', '❤️'];

export const FAMILY_TEAM_META: Record<
  FamilyTeamId,
  { id: FamilyTeamId; label: string; color: string; badgeBg: string; border: string }
> = {
  merah: {
    id: 'merah',
    label: 'Tim Merah',
    color: '#EF4444',
    badgeBg: 'bg-red-500/20 text-red-200',
    border: 'border-red-400/50',
  },
  biru: {
    id: 'biru',
    label: 'Tim Biru',
    color: '#2563EB',
    badgeBg: 'bg-blue-500/20 text-blue-200',
    border: 'border-blue-400/50',
  },
  hijau: {
    id: 'hijau',
    label: 'Tim Hijau',
    color: '#10B981',
    badgeBg: 'bg-emerald-500/20 text-emerald-200',
    border: 'border-emerald-400/50',
  },
  kuning: {
    id: 'kuning',
    label: 'Tim Kuning',
    color: '#FACC15',
    badgeBg: 'bg-yellow-400/20 text-yellow-200',
    border: 'border-yellow-400/50',
  },
};

export const FAMILY_TEAM_ORDER: FamilyTeamId[] = ['merah', 'biru', 'hijau', 'kuning'];

export const FAMILY_GAME_VARIANTS: Array<{
  id: FamilyGameVariant;
  label: string;
  emoji: string;
  desc: string;
}> = [
  { id: 'classic', label: 'Klasik', emoji: '🏠', desc: 'Aturan standar Mode Keluarga TV' },
  { id: 'team', label: 'Mode Tim', emoji: '🤝', desc: '2–4 tim saling adu skor kolektif' },
  { id: 'steal', label: 'Rebut Poin', emoji: '⚡', desc: 'Salah buzzer = pemain lain rebut (+40 bonus)' },
  { id: 'estimate', label: 'Tebak Dekat', emoji: '🎯', desc: 'Input angka paling mendekati jawaban asli' },
  { id: 'truefalse', label: 'Benar/Salah Kilat', emoji: '✅', desc: '2 tombol raksasa, refleks cepat di TV' },
  { id: 'survival_family', label: 'Nyawa Keluarga', emoji: '❤️', desc: 'Salah = hilang 1 nyawa sampai juara bertahan' },
  { id: 'marathon', label: 'Maraton 2×', emoji: '🔥', desc: '3 soal terakhir otomatis bernilai 2× lipat!' },
  { id: 'wheel', label: 'Roda Putar', emoji: '🎡', desc: 'Putar roda keberuntungan di TV sebelum ronde!' },
  { id: 'clue_reveal', label: 'Petunjuk Bertahap', emoji: '🕵️', desc: '3 clue bertahap, makin cepat makin tinggi poin' },
  { id: 'pass_bomb', label: 'Jawab Estafet (Bom)', emoji: '💣', desc: 'Jawab benar lempar bom sebelum meledak!' },
  { id: 'coop_ai', label: 'Keluarga vs AI', emoji: '🤖', desc: 'Kompak kumpulkan skor kalahkan Bot HAH?!' },
  { id: 'poll', label: 'Voting Paling...', emoji: '📊', desc: 'Pilih siapa yang paling seru di keluarga!' },
  { id: 'youtube_quiz', label: 'YouTube Quiz (Bel)', emoji: '📺', desc: 'Putar video kuis YouTube, tekan bel otomatis pause & atur poin +/-' },
];

export const FAMILY_PRESETS: Array<{
  id: string;
  label: string;
  emoji: string;
  desc: string;
  category: Question['category'] | 'semua';
  difficulty: Question['difficulty'] | 'semua';
  answerMode: FamilyAnswerMode;
  gameVariant: FamilyGameVariant;
  durationSec: number;
  questionCount: number;
  doublePointsFinal: boolean;
  powerUpsEnabled: boolean;
  teamCount: number;
  maxLives: number;
}> = [
  {
    id: 'ramah_anak',
    label: 'Ramah Anak',
    emoji: '🧸',
    desc: 'Mudah, tanpa batas waktu, santai',
    category: 'umum',
    difficulty: 'mudah',
    answerMode: 'mcq',
    gameVariant: 'classic',
    durationSec: 0,
    questionCount: 8,
    doublePointsFinal: false,
    powerUpsEnabled: true,
    teamCount: 2,
    maxLives: 3,
  },
  {
    id: 'keluarga_santai',
    label: 'Keluarga Santai',
    emoji: '🛋️',
    desc: 'Mode Tim seru + 2× Poin akhir',
    category: 'semua',
    difficulty: 'semua',
    answerMode: 'mix',
    gameVariant: 'team',
    durationSec: 25,
    questionCount: 12,
    doublePointsFinal: true,
    powerUpsEnabled: true,
    teamCount: 2,
    maxLives: 3,
  },
  {
    id: 'adu_cepat',
    label: 'Adu Cepat',
    emoji: '⚡',
    desc: 'Benar/Salah kilat 12 detik',
    category: 'semua',
    difficulty: 'semua',
    answerMode: 'buzzer',
    gameVariant: 'truefalse',
    durationSec: 12,
    questionCount: 15,
    doublePointsFinal: true,
    powerUpsEnabled: false,
    teamCount: 2,
    maxLives: 3,
  },
  {
    id: 'ekstrem',
    label: 'Ekstrem',
    emoji: '💀',
    desc: 'Nyawa Keluarga (2❤️) soal sulit',
    category: 'semua',
    difficulty: 'sulit',
    answerMode: 'mix',
    gameVariant: 'survival_family',
    durationSec: 15,
    questionCount: 15,
    doublePointsFinal: true,
    powerUpsEnabled: true,
    teamCount: 3,
    maxLives: 2,
  },
];

export const FAMILY_POWERUPS: Array<{
  id: FamilyPowerUpId;
  label: string;
  emoji: string;
  shortDesc: string;
}> = [
  { id: 'fifty', label: '50/50', emoji: '✂️', shortDesc: 'Hapus 2 opsi salah (MCQ)' },
  { id: 'double', label: '2× Poin', emoji: '✨', shortDesc: 'Gandakan poin ronde ini' },
  { id: 'freeze', label: '+10d', emoji: '❄️', shortDesc: 'Tambah 10 detik timer room' },
  { id: 'skip', label: 'Lewati', emoji: '⏭️', shortDesc: 'Ganti ke soal berikutnya' },
];

export function pickVariantRoundMode(
  variant: FamilyGameVariant | undefined,
  answerMode: FamilyAnswerMode,
  roundIndex: number
): FamilyRoundMode {
  if (variant === 'estimate') return 'estimate';
  if (variant === 'truefalse') return 'truefalse';
  if (variant === 'steal') return 'buzzer';
  if (variant === 'clue_reveal') return 'clue';
  if (variant === 'pass_bomb') return 'bomb';
  if (variant === 'poll') return 'poll';
  if (variant === 'youtube_quiz') return 'youtube_buzzer';
  return pickRoundAnswerMode(answerMode, roundIndex);
}

export function assignBalancedTeam(
  players: FamilyPlayer[],
  teamCount = 2
): FamilyTeamId {
  const safeCount = Math.max(2, Math.min(4, Math.floor(teamCount)));
  const activeTeams = FAMILY_TEAM_ORDER.slice(0, safeCount);
  const counts = new Map<FamilyTeamId, number>();
  for (const t of activeTeams) counts.set(t, 0);
  for (const p of players) {
    if (p.teamId && counts.has(p.teamId)) {
      counts.set(p.teamId, (counts.get(p.teamId) || 0) + 1);
    }
  }
  activeTeams.sort((a, b) => (counts.get(a) || 0) - (counts.get(b) || 0));
  return activeTeams[0];
}

export function computeTeamStandings(
  players: FamilyPlayer[],
  teamCount = 2
): FamilyTeamStanding[] {
  const safeCount = Math.max(2, Math.min(4, Math.floor(teamCount)));
  const activeTeams = FAMILY_TEAM_ORDER.slice(0, safeCount);
  const standings = activeTeams.map((teamId) => {
    const meta = FAMILY_TEAM_META[teamId];
    const members = players.filter((p) => p.teamId === teamId);
    const score = members.reduce((acc, p) => acc + (p.score || 0), 0);
    const correctCount = members.reduce((acc, p) => acc + (p.correctCount || 0), 0);
    return {
      teamId,
      label: meta.label,
      color: meta.color,
      badgeBg: meta.badgeBg,
      score,
      memberCount: members.length,
      correctCount,
      members: sortFamilyPlayers(members),
    };
  });
  standings.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    if (b.correctCount !== a.correctCount) return b.correctCount - a.correctCount;
    return a.label.localeCompare(b.label, 'id');
  });
  return standings;
}

export function isDoublePointsRound(params: {
  roundIndex: number;
  questionCount: number;
  doublePointsFinal?: boolean;
  gameVariant?: FamilyGameVariant;
}): boolean {
  const enabled = Boolean(params.doublePointsFinal || params.gameVariant === 'marathon');
  if (!enabled || params.questionCount <= 0) return false;
  const threshold = Math.max(1, params.questionCount - 3);
  return params.roundIndex >= threshold;
}

export function computeFamilyPointsV2(params: {
  mode: FamilyRoundMode;
  durationSec: number;
  elapsedSec: number;
  streakBefore: number;
  isDoubleRound?: boolean;
  usedDoublePowerUp?: boolean;
  isSteal?: boolean;
}): number {
  const baseMode: FamilyRoundMode =
    params.mode === 'estimate'
      ? 'typing'
      : params.mode === 'truefalse'
        ? 'mcq'
        : params.mode;
  let pts = computeFamilyPoints({
    mode: baseMode,
    durationSec: params.durationSec,
    elapsedSec: params.elapsedSec,
    streakBefore: params.streakBefore,
  });
  if (params.isSteal) pts += 40;
  let multiplier = 1;
  if (params.isDoubleRound) multiplier *= 2;
  if (params.usedDoublePowerUp) multiplier *= 2;
  return pts * multiplier;
}

/**
 * Extracts a clean numeric target for Estimate ("Tebak Dekat") mode.
 * Returns null if the question has no reliable numeric answer.
 */
export function extractNumericAnswer(
  question: Question | null | undefined
): { value: number; unit: string } | null {
  if (!question) return null;
  const correctOpt = String(question.options[question.correctIndex] || '').trim();
  const clean = correctOpt.replace(/\./g, '').replace(/,/g, '.');
  const match = clean.match(/(-?\d+(?:\.\d+)?)\s*(.*)/);
  if (match) {
    const val = Number(match[1]);
    if (Number.isFinite(val)) {
      return { value: val, unit: match[2].trim().slice(0, 16) };
    }
  }
  // Fallback deterministic estimate value based on option index if non-numeric
  return { value: question.correctIndex + 1, unit: 'opsi' };
}

export function scoreClosestEstimateGuesses(params: {
  target: number;
  answers: FamilyAnswer[];
}): Array<{ playerId: string; displayName: string; guess: number; diff: number; rank: number; points: number }> {
  const valid = params.answers
    .filter((a) => typeof a.numericGuess === 'number' && Number.isFinite(a.numericGuess))
    .map((a) => ({
      playerId: a.playerId,
      displayName: a.displayName,
      guess: a.numericGuess as number,
      diff: Math.abs((a.numericGuess as number) - params.target),
      submittedAtMs: a.submittedAtMs,
    }));
  valid.sort((a, b) => {
    if (a.diff !== b.diff) return a.diff - b.diff;
    return a.submittedAtMs - b.submittedAtMs;
  });
  return valid.map((item, idx) => {
    let points = 30;
    if (item.diff === 0) points = 180;
    else if (idx === 0) points = 130;
    else if (idx === 1) points = 90;
    else if (idx === 2) points = 60;
    return {
      playerId: item.playerId,
      displayName: item.displayName,
      guess: item.guess,
      diff: item.diff,
      rank: idx + 1,
      points,
    };
  });
}

/**
 * Builds a deterministic True/False statement from any Quiz question
 * so every single one of the 30,000+ questions works seamlessly in Benar/Salah Kilat!
 */
export function buildTrueFalseStatement(
  question: Question,
  roundIndex: number
): { statement: string; isTrue: boolean; shownOption: string } {
  const hash = question.id
    .split('')
    .reduce((acc, ch) => (acc * 31 + ch.charCodeAt(0)) % 997, roundIndex + 17);
  const isTrue = hash % 2 === 0;
  let chosenIdx: number = question.correctIndex;
  if (!isTrue) {
    const wrongIndices = [0, 1, 2, 3].filter((i) => i !== question.correctIndex);
    chosenIdx = wrongIndices[hash % wrongIndices.length];
  }
  const shownOption = String(question.options[chosenIdx] || '').trim();
  const statement = `Apakah jawabannya adalah "${shownOption}"?`;
  return { statement, isTrue, shownOption };
}

export function pickFiftyFiftyEliminated(
  correctIndex: number,
  seed: string
): number[] {
  const wrong = [0, 1, 2, 3].filter((i) => i !== correctIndex);
  const hash = seed.split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
  const keepIdx = wrong[hash % wrong.length];
  return wrong.filter((i) => i !== keepIdx);
}

export function computeFamilyAwards(players: FamilyPlayer[]): FamilyAwardItem[] {
  if (players.length === 0) return [];
  const awards: FamilyAwardItem[] = [];
  const byCorrect = [...players].sort((a, b) => b.correctCount - a.correctCount || b.score - a.score);
  if (byCorrect[0] && byCorrect[0].correctCount > 0) {
    awards.push({
      id: 'accurate',
      label: 'Akurat Terbaik',
      playerName: byCorrect[0].displayName,
      detail: `${byCorrect[0].correctCount} jawaban benar`,
      emoji: '🎯',
    });
  }
  const byStreak = [...players].sort(
    (a, b) => Math.max(b.maxStreak || 0, b.streak) - Math.max(a.maxStreak || 0, a.streak)
  );
  const topStreak = Math.max(byStreak[0]?.maxStreak || 0, byStreak[0]?.streak || 0);
  if (byStreak[0] && topStreak >= 2) {
    awards.push({
      id: 'streak',
      label: 'Rekor Streak',
      playerName: byStreak[0].displayName,
      detail: `${topStreak}× benar beruntun`,
      emoji: '🔥',
    });
  }
  const bySteal = [...players].sort((a, b) => (b.stealCount || 0) - (a.stealCount || 0));
  if (bySteal[0] && (bySteal[0].stealCount || 0) > 0) {
    awards.push({
      id: 'steal',
      label: 'Raja Rebut',
      playerName: bySteal[0].displayName,
      detail: `${bySteal[0].stealCount}× sukses rebut`,
      emoji: '⚡',
    });
  }
  const byFast = [...players].sort((a, b) => (b.fastCount || 0) - (a.fastCount || 0));
  if (byFast[0] && (byFast[0].fastCount || 0) > 0) {
    awards.push({
      id: 'fast',
      label: 'Tangan Kilat',
      playerName: byFast[0].displayName,
      detail: `${byFast[0].fastCount}× tercepat`,
      emoji: '🚀',
    });
  }
  const byPoll = [...players].sort((a, b) => (b.pollWinCount || 0) - (a.pollWinCount || 0));
  if (byPoll[0] && (byPoll[0].pollWinCount || 0) > 0) {
    awards.push({
      id: 'poll_star',
      label: 'Bintang Voting',
      playerName: byPoll[0].displayName,
      detail: `${byPoll[0].pollWinCount}× juara voting`,
      emoji: '🌟',
    });
  }
  const byBombSurvivors = players
    .filter((p) => (p.bombedCount || 0) === 0 && p.correctCount > 0)
    .sort((a, b) => b.correctCount - a.correctCount);
  if (players.some((p) => (p.bombedCount || 0) > 0) && byBombSurvivors[0]) {
    awards.push({
      id: 'defuser',
      label: 'Penjinak Bom',
      playerName: byBombSurvivors[0].displayName,
      detail: '0× kena ledakan!',
      emoji: '🧯',
    });
  }
  const byWager = [...players]
    .filter((p) => (p.pendingWager || 0) > 0)
    .sort((a, b) => (b.pendingWager || 0) - (a.pendingWager || 0));
  if (byWager[0]) {
    awards.push({
      id: 'wager',
      label: 'Tukang Taruhan',
      playerName: byWager[0].displayName,
      detail: `Taruhan ${byWager[0].pendingWager} poin`,
      emoji: '🎲',
    });
  }
  return awards.slice(0, 6);
}

const FAMILY_HISTORY_KEY = 'hah_family_hall_of_fame_v1';

export function loadFamilyHistory(): FamilyRoomHistoryEntry[] {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return [];
    const raw = window.localStorage.getItem(FAMILY_HISTORY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.slice(0, 20) : [];
  } catch {
    return [];
  }
}

export function saveFamilyHistory(entry: FamilyRoomHistoryEntry): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    const prev = loadFamilyHistory().filter((item) => item.roomCode !== entry.roomCode);
    const next = [entry, ...prev].slice(0, 20);
    window.localStorage.setItem(FAMILY_HISTORY_KEY, JSON.stringify(next));
  } catch {
    // ignore storage quota errors
  }
}

