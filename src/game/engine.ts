import {
  AchievementDef,
  AnswerResult,
  CategoryId,
  CategoryMeta,
  Difficulty,
  PlayerProgress,
  Question,
  SoloPlayMode,
} from '../types';

export const CATEGORY_META: Record<CategoryId, CategoryMeta> = {
  umum: {
    id: 'umum',
    name: 'Pengetahuan Umum',
    shortName: 'Umum',
    description: 'Fakta dunia, pengetahuan sehari-hari, dan wawasan luas.',
    color: '#4F46E5',
    bgClass: 'bg-indigo-50 dark:bg-indigo-950/60',
    textClass: 'text-indigo-700 dark:text-indigo-300',
    active: true,
    order: 1,
  },
  logika: {
    id: 'logika',
    name: 'Logika',
    shortName: 'Logika',
    description: 'Teka-teki nalar, pola deret, silogisme, dan jebakan pikiran.',
    color: '#2563EB',
    bgClass: 'bg-blue-50 dark:bg-blue-950/60',
    textClass: 'text-blue-700 dark:text-blue-300',
    active: true,
    order: 2,
  },
  budaya: {
    id: 'budaya',
    name: 'Indonesia Banget',
    shortName: 'Budaya +62',
    description: 'Kuliner, adat, kebiasaan unik, dan humor khas masyarakat +62.',
    color: '#CA8A04',
    bgClass: 'bg-yellow-50 dark:bg-yellow-950/60',
    textClass: 'text-yellow-800 dark:text-yellow-300',
    active: true,
    order: 3,
  },
  meme: {
    id: 'meme',
    name: 'Meme & Budaya Internet',
    shortName: 'Internet',
    description: 'Istilah viral, slang medsos, gaming, dan literasi digital.',
    color: '#A855F7',
    bgClass: 'bg-purple-50 dark:bg-purple-950/60',
    textClass: 'text-purple-700 dark:text-purple-300',
    active: true,
    order: 4,
  },
  kata: {
    id: 'kata',
    name: 'Tebak Kata',
    shortName: 'Kata',
    description: 'Anagram, kata baku KBBI, palindrom, dan peribahasa.',
    color: '#DB2777',
    bgClass: 'bg-rose-50 dark:bg-rose-950/60',
    textClass: 'text-rose-700 dark:text-rose-300',
    active: true,
    order: 5,
  },
  sains: {
    id: 'sains',
    name: 'Sains & Teknologi',
    shortName: 'Sains & Tech',
    description: 'Biologi, fisika, kimia, astronomi, dan dunia komputer modern.',
    color: '#0891B2',
    bgClass: 'bg-cyan-50 dark:bg-cyan-950/60',
    textClass: 'text-cyan-700 dark:text-cyan-300',
    active: true,
    order: 6,
  },
  sejarah: {
    id: 'sejarah',
    name: 'Sejarah & Geografi',
    shortName: 'Sejarah & Geo',
    description: 'Peristiwa bersejarah, pahlawan, peta dunia, dan keajaiban alam.',
    color: '#D97706',
    bgClass: 'bg-amber-50 dark:bg-amber-950/60',
    textClass: 'text-amber-800 dark:text-amber-300',
    active: true,
    order: 7,
  },
  matematika: {
    id: 'matematika',
    name: 'Matematika Ringan',
    shortName: 'Matematika',
    description: 'Hitung cepat, persentase, logika angka, dan geometri dasar.',
    color: '#059669',
    bgClass: 'bg-emerald-50 dark:bg-emerald-950/60',
    textClass: 'text-emerald-700 dark:text-emerald-300',
    active: true,
    order: 8,
  },
  observasi: {
    id: 'observasi',
    name: 'Teliti & Observasi',
    shortName: 'Observasi',
    description: 'Uji kejelian mata menemukan pola, ejaan, dan detail tersembunyi.',
    color: '#0D9488',
    bgClass: 'bg-teal-50 dark:bg-teal-950/60',
    textClass: 'text-teal-700 dark:text-teal-300',
    active: true,
    order: 9,
  },
  random: {
    id: 'random',
    name: 'Random Knowledge',
    shortName: 'Random',
    description: 'Fakta unik tak terduga dari berbagai topik seru di dunia.',
    color: '#7C3AED',
    bgClass: 'bg-violet-50 dark:bg-violet-950/60',
    textClass: 'text-violet-700 dark:text-violet-300',
    active: true,
    order: 10,
  },
  absurd: {
    id: 'absurd',
    name: 'Absurd',
    shortName: 'Absurd',
    description: 'Pertanyaan kocak di luar nalar yang penuh plot twist.',
    color: '#FF5C8A',
    bgClass: 'bg-pink-50 dark:bg-pink-950/60',
    textClass: 'text-pink-700 dark:text-pink-300',
    active: true,
    order: 11,
  },
  refleks: {
    id: 'refleks',
    name: 'Refleks',
    shortName: 'Refleks',
    description: 'Soal cepat berwaktu singkat yang menguji fokus instan.',
    color: '#EA580C',
    bgClass: 'bg-orange-50 dark:bg-orange-950/60',
    textClass: 'text-orange-700 dark:text-orange-300',
    active: true,
    order: 12,
  },
  inggris: {
    id: 'inggris',
    name: 'Bahasa Inggris',
    shortName: 'Inggris',
    description: 'Kosakata EN–ID, grammar, tenses, irregular verbs, idiom, sinonim & antonim.',
    color: '#0284C7',
    bgClass: 'bg-sky-50 dark:bg-sky-950/60',
    textClass: 'text-sky-700 dark:text-sky-300',
    active: true,
    order: 13,
  },
};

export const AVATAR_OPTIONS = [
  { id: 'petir', label: 'Petir Biru', bg: '#2563EB', fg: '#FACC15', glyph: '⚡' },
  { id: 'kucing', label: 'Kucing Kaget', bg: '#A855F7', fg: '#FFFFFF', glyph: '😺' },
  { id: 'boba', label: 'Tim Boba', bg: '#FF5C8A', fg: '#FFFFFF', glyph: '🧋' },
  { id: 'sambal', label: 'Level Pedas', bg: '#DC2626', fg: '#FACC15', glyph: '🌶️' },
  { id: 'bintang', label: 'Bintang Kelas', bg: '#FACC15', fg: '#111827', glyph: '⭐' },
  { id: 'alien', label: 'Otak Alien', bg: '#0D9488', fg: '#FFFFFF', glyph: '👽' },
  { id: 'roket', label: 'Gas Terus', bg: '#111827', fg: '#FACC15', glyph: '🚀' },
  { id: 'mie', label: 'Anak Kos', bg: '#EA580C', fg: '#FFFFFF', glyph: '🍜' },
  { id: 'globe', label: 'Explorer Dunia', bg: '#0284C7', fg: '#FFFFFF', glyph: '🌍' },
  { id: 'piala', label: 'Juara Kuis', bg: '#CA8A04', fg: '#FFFFFF', glyph: '🏆' },
];

export const ACHIEVEMENTS: AchievementDef[] = [
  {
    id: 'first_game',
    title: 'First Play',
    description: 'Selesaikan ronde pertamamu di HAH?!',
    color: '#2563EB',
    iconKey: 'zap',
  },
  {
    id: 'combo_3',
    title: 'Otak Lagi Panas',
    description: 'Raih combo 3 jawaban benar beruntun.',
    color: '#EA580C',
    iconKey: 'flame',
  },
  {
    id: 'combo_5',
    title: 'Anti Nyerah',
    description: 'Raih combo 5 jawaban benar beruntun.',
    color: '#FF5C8A',
    iconKey: 'crown',
  },
  {
    id: 'perfect_round',
    title: 'Perfect Round',
    description: 'Jawab benar 100% dalam 1 ronde (min. 5 soal).',
    color: '#FACC15',
    iconKey: 'trophy',
  },
  {
    id: 'score_1000',
    title: 'Quiz Champion',
    description: 'Cetak skor 1.000+ dalam satu permainan.',
    color: '#A855F7',
    iconKey: 'target',
  },
  {
    id: 'daily_player',
    title: 'Daily Streak',
    description: 'Selesaikan tantangan Daily HAH?!',
    color: '#0D9488',
    iconKey: 'calendar',
  },
  {
    id: 'speed_master',
    title: 'Speed Master',
    description: 'Selesaikan Speed Quiz dengan akurasi minimal 70%.',
    color: '#2563EB',
    iconKey: 'zap',
  },
  {
    id: 'geography_explorer',
    title: 'Geography Explorer',
    description: 'Selesaikan ronde World Challenge (Bendera/Ibu Kota).',
    color: '#0891B2',
    iconKey: 'globe',
  },
  {
    id: 'trap_survivor',
    title: 'Gak Kena Prank',
    description: 'Selesaikan Mode Jebakan dengan akurasi min. 60%.',
    color: '#DB2777',
    iconKey: 'skull',
  },
  {
    id: 'explorer',
    title: 'Serba Bisa',
    description: 'Mainkan soal dari minimal 8 kategori berbeda.',
    color: '#4F46E5',
    iconKey: 'compass',
  },
  {
    id: 'veteran_10',
    title: '10 Games Played',
    description: 'Mainkan total 10 ronde di mode apa pun.',
    color: '#2563EB',
    iconKey: 'star',
  },
];

export const BASE_CORRECT_POINTS = 100;
export const MAX_SPEED_BONUS = 50;
export const COMBO_3_BONUS = 50;
export const COMBO_5_BONUS = 100;

export function getComboBonus(comboAfter: number): number {
  if (comboAfter >= 5 && comboAfter % 5 === 0) return COMBO_5_BONUS;
  if (comboAfter === 3) return COMBO_3_BONUS;
  return 0;
}

export function calculateAnswerScore(params: {
  question: Question;
  selectedIndex: number | null;
  remainingTime: number;
  previousCombo: number;
  untimed?: boolean;
}): AnswerResult {
  const { question, selectedIndex, remainingTime, previousCombo, untimed = false } = params;
  const clampedRemaining = untimed
    ? 0
    : Math.max(0, Math.min(question.timeLimit, remainingTime));
  const timedOut = !untimed && selectedIndex === null;
  const isCorrect = !timedOut && selectedIndex !== null && selectedIndex === question.correctIndex;

  if (!isCorrect) {
    return {
      questionId: question.id,
      category: question.category,
      difficulty: question.difficulty,
      selectedIndex,
      correctIndex: question.correctIndex,
      isCorrect: false,
      timedOut,
      remainingTime: clampedRemaining,
      timeLimit: question.timeLimit,
      basePoints: 0,
      speedBonus: 0,
      comboBonus: 0,
      totalPoints: 0,
      comboAfter: 0,
    };
  }

  const ratio = !untimed && question.timeLimit > 0 ? clampedRemaining / question.timeLimit : 0;
  const speedBonus = untimed ? 0 : Math.round(ratio * MAX_SPEED_BONUS);
  const comboAfter = previousCombo + 1;
  const comboBonus = getComboBonus(comboAfter);

  return {
    questionId: question.id,
    category: question.category,
    difficulty: question.difficulty,
    selectedIndex,
    correctIndex: question.correctIndex,
    isCorrect: true,
    timedOut: false,
    remainingTime: clampedRemaining,
    timeLimit: question.timeLimit,
    basePoints: BASE_CORRECT_POINTS,
    speedBonus,
    comboBonus,
    totalPoints: BASE_CORRECT_POINTS + speedBonus + comboBonus,
    comboAfter,
  };
}

export function computeLevelFromXp(xp: number): {
  level: number;
  currentXpInLevel: number;
  nextLevelXp: number;
  progressPercent: number;
  title: string;
} {
  const safeXp = Math.max(0, Math.floor(xp));
  const xpPerLevel = 300;
  const level = Math.floor(safeXp / xpPerLevel) + 1;
  const currentXpInLevel = safeXp % xpPerLevel;
  const progressPercent = Math.round((currentXpInLevel / xpPerLevel) * 100);

  let title = 'Pemula Kepo';
  if (level >= 15) title = 'Legenda HAH?!';
  else if (level >= 10) title = 'Sepuh Plot Twist';
  else if (level >= 7) title = 'Otak Encer +62';
  else if (level >= 4) title = 'Jagoan Tongkrongan';
  else if (level >= 2) title = 'Sobat Tebak';

  return {
    level,
    currentXpInLevel,
    nextLevelXp: xpPerLevel,
    progressPercent,
    title,
  };
}

export function calculateXpEarned(params: {
  mode: SoloPlayMode | 'world';
  score: number;
  correctCount: number;
  totalQuestions: number;
}): number {
  const base = Math.round(params.score * 0.1) + params.correctCount * 10;
  const modeBonus =
    params.mode === 'daily'
      ? 50
      : params.mode === 'trap'
        ? 25
        : params.mode === 'world'
          ? 20
          : params.mode === 'speed'
            ? 20
            : 0;
  const perfectBonus =
    params.totalQuestions >= 5 && params.correctCount === params.totalQuestions ? 40 : 0;
  return Math.max(15, base + modeBonus + perfectBonus);
}

export function hashString(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function createSeededRandom(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function shuffleWithRng<T>(items: T[], rng: () => number = Math.random): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function getTodayKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getYesterdayKey(date: Date = new Date()): string {
  const prev = new Date(date);
  prev.setDate(prev.getDate() - 1);
  return getTodayKey(prev);
}

export function getDifficultyWeight(diff: Difficulty): number {
  if (diff === 'mudah') return 1;
  if (diff === 'sedang') return 2;
  return 3;
}

export function buildSessionQuestions(params: {
  pool: Question[];
  mode: SoloPlayMode;
  category?: CategoryId | 'semua';
  difficulty?: Difficulty | 'semua';
  count?: number;
  dailyKey?: string;
  customDailyIds?: string[];
  excludeIds?: string[];
}): Question[] {
  const {
    pool,
    mode,
    category = 'semua',
    difficulty = 'semua',
    count = mode === 'daily' ? 7 : mode === 'survival' ? 30 : mode === 'practice' ? 25 : 10,
    dailyKey = getTodayKey(),
    customDailyIds = [],
    excludeIds = [],
  } = params;

  const activePool = pool.filter((q) => q.active !== false);

  const seen = new Set<string>();
  const uniquePool: Question[] = [];
  for (const q of activePool) {
    if (!seen.has(q.id)) {
      seen.add(q.id);
      uniquePool.push(q);
    }
  }

  if (mode === 'daily') {
    if (customDailyIds.length > 0) {
      const byId = new Map(uniquePool.map((q) => [q.id, q]));
      const chosen = customDailyIds
        .map((id) => byId.get(id))
        .filter((q): q is Question => Boolean(q));
      if (chosen.length >= 5) return chosen.slice(0, count);
    }
    const rng = createSeededRandom(hashString(`hah-daily-${dailyKey}`));
    const shuffled = shuffleWithRng(uniquePool, rng);
    return shuffled.slice(0, Math.min(count, shuffled.length));
  }

  let filtered = uniquePool;
  if (mode === 'trap') {
    const traps = uniquePool.filter((q) => q.isTrap);
    filtered =
      traps.length >= count
        ? traps
        : uniquePool.filter((q) => q.isTrap || q.category === 'absurd' || q.category === 'logika');
  } else if (mode === 'mix') {
    if (difficulty !== 'semua') {
      filtered = filtered.filter((q) => q.difficulty === difficulty);
    }
  } else {
    if (category !== 'semua') {
      filtered = filtered.filter((q) => q.category === category);
    }
    if (difficulty !== 'semua') {
      filtered = filtered.filter((q) => q.difficulty === difficulty);
    }
  }

  const excludeSet = new Set(excludeIds);
  const withoutExcluded = filtered.filter((q) => !excludeSet.has(q.id));
  const finalCandidates =
    withoutExcluded.length >= Math.min(count, filtered.length) ? withoutExcluded : filtered;

  let picked: Question[] = [];

  if (difficulty === 'semua' && (mode === 'solo' || mode === 'survival' || mode === 'mix')) {
    const easy = shuffleWithRng(finalCandidates.filter((q) => q.difficulty === 'mudah'));
    const medium = shuffleWithRng(finalCandidates.filter((q) => q.difficulty === 'sedang'));
    const hard = shuffleWithRng(finalCandidates.filter((q) => q.difficulty === 'sulit'));

    if (mode === 'survival') {
      const combined = [
        ...easy.slice(0, 8),
        ...medium.slice(0, 12),
        ...hard,
        ...medium.slice(12),
        ...easy.slice(8),
      ];
      picked = combined.slice(0, Math.min(count, combined.length));
    } else {
      const easyTake = Math.min(Math.ceil(count * 0.35), easy.length);
      const medTake = Math.min(Math.ceil(count * 0.4), medium.length);
      const hardTake = Math.min(Math.max(0, count - easyTake - medTake), hard.length);
      picked = [
        ...easy.slice(0, easyTake),
        ...medium.slice(0, medTake),
        ...hard.slice(0, hardTake),
      ];
      if (picked.length < count) {
        const pickedIds = new Set(picked.map((q) => q.id));
        const leftovers = shuffleWithRng(finalCandidates.filter((q) => !pickedIds.has(q.id)));
        picked.push(...leftovers.slice(0, count - picked.length));
      }
      picked = picked.slice(0, count);
    }
  } else {
    picked = shuffleWithRng(finalCandidates).slice(0, Math.min(count, finalCandidates.length));
  }

  // Speed Quiz tightens timer for fast-paced adrenaline
  if (mode === 'speed') {
    return picked.map((q) => ({ ...q, timeLimit: Math.min(q.timeLimit, 8) }));
  }

  return picked;
}

export function evaluateNewAchievements(params: {
  progress: PlayerProgress;
  mode: SoloPlayMode | 'world';
  score: number;
  correctCount: number;
  totalQuestions: number;
  maxCombo: number;
  updatedCategoriesPlayed: CategoryId[];
  updatedGamesPlayed: number;
}): string[] {
  const existing = new Set(params.progress.unlockedAchievements);
  const unlocked: string[] = [];
  const add = (id: string) => {
    if (!existing.has(id)) {
      unlocked.push(id);
      existing.add(id);
    }
  };

  add('first_game');
  if (params.maxCombo >= 3) add('combo_3');
  if (params.maxCombo >= 5) add('combo_5');
  if (params.totalQuestions >= 5 && params.correctCount === params.totalQuestions) {
    add('perfect_round');
  }
  if (params.score >= 1000) add('score_1000');
  if (params.mode === 'daily') add('daily_player');
  if (params.mode === 'world') add('geography_explorer');
  if (
    params.mode === 'speed' &&
    params.totalQuestions > 0 &&
    params.correctCount / params.totalQuestions >= 0.7
  ) {
    add('speed_master');
  }
  if (
    params.mode === 'trap' &&
    params.totalQuestions > 0 &&
    params.correctCount / params.totalQuestions >= 0.6
  ) {
    add('trap_survivor');
  }
  if (params.updatedCategoriesPlayed.length >= 8) add('explorer');
  if (params.updatedGamesPlayed >= 10) add('veteran_10');

  return unlocked;
}

export function getScoreReactionCopy(
  accuracy: number,
  mode: SoloPlayMode | 'world'
): { headline: string; subtitle: string } {
  if (mode === 'world' && accuracy >= 80) {
    return {
      headline: 'Atlas Berjalan!',
      subtitle: 'Hafalan bendera dan ibu kotamu bikin kagum satu kelas!',
    };
  }
  if (mode === 'speed' && accuracy >= 80) {
    return {
      headline: 'Refleks Kilat!',
      subtitle: 'Cepat dan akurat—jempolmu gak ada obatnya.',
    };
  }
  if (mode === 'trap' && accuracy >= 80) {
    return {
      headline: 'Gila, Anti Prank!',
      subtitle: 'Jebakan level segini gak mempan buat otakmu.',
    };
  }
  if (accuracy === 100) {
    return {
      headline: 'Sempurna Tanpa Cela!',
      subtitle: 'Fix bukan manusia biasa, otakmu mode dewa!',
    };
  }
  if (accuracy >= 80) {
    return {
      headline: 'Gokil, Encer Banget!',
      subtitle: 'Teman tongkrongan auto minder liat skor ini.',
    };
  }
  if (accuracy >= 60) {
    return {
      headline: 'Lumayan Keren!',
      subtitle: 'Dikit lagi tembus papan atas. Gas ulang biar makin pecah!',
    };
  }
  if (accuracy >= 40) {
    return {
      headline: 'HAH?! Kena Jebakan!',
      subtitle: 'Tenang, namanya juga pemanasan. Coba ronde berikutnya!',
    };
  }
  return {
    headline: 'Waduh, Plot Twist!',
    subtitle: 'Otakmu lagi mode hemat daya nih. Yuk balas dendam sekarang!',
  };
}

export function generateFriendCode(seed?: string): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const rng = seed ? createSeededRandom(hashString(seed)) : Math.random;
  let code = '';
  for (let i = 0; i < 6; i++) {
    code += chars[Math.floor(rng() * chars.length)];
  }
  return code;
}

export function maxTheoreticalScore(totalQuestions: number, correctCount: number): number {
  const safeCorrect = Math.max(0, Math.min(totalQuestions, correctCount));
  const combo3 = Math.floor(safeCorrect / 3) * COMBO_3_BONUS;
  const combo5 = Math.floor(safeCorrect / 5) * COMBO_5_BONUS;
  const doublePointExtra = safeCorrect >= 1 ? 150 : 0;
  return safeCorrect * (BASE_CORRECT_POINTS + MAX_SPEED_BONUS) + combo3 + combo5 + doublePointExtra;
}
