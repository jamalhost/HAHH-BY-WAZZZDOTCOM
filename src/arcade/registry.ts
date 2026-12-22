import type {
  ArcadeAchievementDef,
  ArcadeCategory,
  ArcadeGameDef,
  ArcadeGameId,
  LocalArcadeStats,
} from '../types/arcade';

export const ARCADE_CATEGORY_META: Record<
  ArcadeCategory | 'all',
  { label: string; color: string }
> = {
  all: { label: 'Semua', color: '#111827' },
  brain: { label: 'Brain Games', color: '#2563EB' },
  strategy: { label: 'Strategy', color: '#A855F7' },
  speed: { label: 'Speed', color: '#FF5C8A' },
  casual: { label: 'Casual', color: '#FACC15' },
  party: { label: 'Party', color: '#10B981' },
};

export const ARCADE_GAMES: ArcadeGameDef[] = [
  {
    id: 'chess',
    name: 'HAH?! Chess',
    tagline: 'Catur klasik penuh taktik & jam catur',
    description:
      'Engine catur legal lengkap (castling, en passant, promosi, cekmat, remis) dengan AI minimax alpha-beta hingga level Expert, duel online, dan ruang Party.',
    category: 'strategy',
    modes: ['solo', 'duel', 'party'],
    minPlayers: 1,
    maxPlayers: 12,
    difficulties: ['easy', 'medium', 'hard', 'expert'],
    rated: true,
    supportsTv: true,
    supportsAi: true,
    accent: '#2563EB',
    gradientFrom: '#1D4ED8',
    gradientTo: '#111827',
    phase: 1,
    coverEmoji: '♔',
  },
  {
    id: 'xo',
    name: 'HAH?! XO',
    tagline: 'Tic Tac Toe 3×3 & 5×5 kilat',
    description:
      'Adu strategi cepat di papan 3×3 klasik atau 5×5 (5 berurutan) melawan AI pintar, teman 1v1, atau giliran Party.',
    category: 'casual',
    modes: ['solo', 'duel', 'party'],
    minPlayers: 1,
    maxPlayers: 8,
    difficulties: ['easy', 'medium', 'hard'],
    rated: true,
    supportsTv: true,
    supportsAi: true,
    accent: '#FF5C8A',
    gradientFrom: '#EC4899',
    gradientTo: '#831843',
    phase: 1,
    coverEmoji: '✕',
  },
  {
    id: 'connect',
    name: 'HAH?! Connect',
    tagline: '4 keping berurutan langsung menang',
    description:
      'Papan 7×6 dengan animasi keping jatuh, AI alpha-beta, duel online real-time, dan tontonan langsung di HAH?! TV.',
    category: 'strategy',
    modes: ['solo', 'duel', 'party'],
    minPlayers: 1,
    maxPlayers: 8,
    difficulties: ['easy', 'medium', 'hard'],
    rated: true,
    supportsTv: true,
    supportsAi: true,
    accent: '#FACC15',
    gradientFrom: '#EAB308',
    gradientTo: '#B45309',
    phase: 2,
    coverEmoji: '◉',
  },
  {
    id: 'checkers',
    name: 'HAH?! Checkers',
    tagline: 'Dam klasik wajib makan & multi-lompat',
    description:
      'Aturan makan bidak wajib, lompatan beruntun, promosi raja (king), AI cerdas, serta duel kompetitif.',
    category: 'strategy',
    modes: ['solo', 'duel', 'party'],
    minPlayers: 1,
    maxPlayers: 8,
    difficulties: ['easy', 'medium', 'hard'],
    rated: true,
    supportsTv: true,
    supportsAi: true,
    accent: '#A855F7',
    gradientFrom: '#9333EA',
    gradientTo: '#4C1D95',
    phase: 2,
    coverEmoji: '⛃',
  },
  {
    id: 'memory',
    name: 'HAH?! Memory',
    tagline: 'Latih ingatan & cari pasangan tercepat',
    description:
      'Cocokkan kartu tertutup secepat mungkin dengan sedikit kesalahan. Tersedia Solo, Duel skor, dan Party.',
    category: 'brain',
    modes: ['solo', 'duel', 'party'],
    minPlayers: 1,
    maxPlayers: 8,
    difficulties: ['easy', 'medium', 'hard'],
    rated: false,
    supportsTv: true,
    supportsAi: false,
    accent: '#10B981',
    gradientFrom: '#059669',
    gradientTo: '#064E3B',
    phase: 2,
    coverEmoji: '🃏',
  },
  {
    id: 'word',
    name: 'HAH?! Word',
    tagline: 'Tebak kata, acak huruf & cari kata',
    description:
      '3 mode kata Bahasa Indonesia & Inggris: Tebak Kata (petunjuk), Word Scramble, dan Word Search.',
    category: 'brain',
    modes: ['solo', 'duel', 'party'],
    minPlayers: 1,
    maxPlayers: 10,
    difficulties: ['easy', 'medium', 'hard'],
    rated: true,
    supportsTv: true,
    supportsAi: false,
    accent: '#2563EB',
    gradientFrom: '#2563EB',
    gradientTo: '#7C3AED',
    phase: 2,
    coverEmoji: 'AZ',
  },
  {
    id: 'sudoku',
    name: 'HAH?! Sudoku',
    tagline: 'Puzzle 9×9 valid + catatan pensil',
    description:
      'Generator Sudoku valid 4 tingkat kesulitan lengkap dengan mode catatan angka, petunjuk, timer, dan simpan progres.',
    category: 'brain',
    modes: ['solo'],
    minPlayers: 1,
    maxPlayers: 1,
    difficulties: ['easy', 'medium', 'hard', 'expert'],
    rated: false,
    supportsTv: false,
    supportsAi: false,
    accent: '#2563EB',
    gradientFrom: '#0284C7',
    gradientTo: '#1E3A8A',
    phase: 3,
    coverEmoji: '9×9',
  },
  {
    id: 'mines',
    name: 'HAH?! Mines',
    tagline: 'Bersihkan ranjau tanpa meledak',
    description:
      'Minesweeper dengan klik pertama selalu aman, penanda bendera, 3 ukuran papan, dan catatan waktu terbaik.',
    category: 'brain',
    modes: ['solo'],
    minPlayers: 1,
    maxPlayers: 1,
    difficulties: ['easy', 'medium', 'hard'],
    rated: false,
    supportsTv: false,
    supportsAi: false,
    accent: '#EF4444',
    gradientFrom: '#DC2626',
    gradientTo: '#450A0A',
    phase: 3,
    coverEmoji: '⚑',
  },
  {
    id: 'reaction',
    name: 'HAH?! Reaction',
    tagline: 'Seberapa cepat refleks jarimu?',
    description:
      'Uji waktu reaksi dalam milidetik, anti false-start, rata-rata 5 ronde, dan papan skor refleks tercepat.',
    category: 'speed',
    modes: ['solo', 'duel', 'party'],
    minPlayers: 1,
    maxPlayers: 12,
    rated: true,
    supportsTv: true,
    supportsAi: false,
    accent: '#FF5C8A',
    gradientFrom: '#F43F5E',
    gradientTo: '#9F1239',
    phase: 3,
    coverEmoji: '⚡',
  },
  {
    id: 'g2048',
    name: 'HAH?! 2048',
    tagline: 'Gabungkan angka sampai tembus 2048+',
    description:
      'Permainan angka adiktif dengan dukungan geser/panah, undo 1 langkah, dan rekor skor tertinggi.',
    category: 'casual',
    modes: ['solo'],
    minPlayers: 1,
    maxPlayers: 1,
    rated: false,
    supportsTv: false,
    supportsAi: false,
    accent: '#FACC15',
    gradientFrom: '#F59E0B',
    gradientTo: '#B45309',
    phase: 3,
    coverEmoji: '2048',
  },
  {
    id: 'blocks',
    name: 'HAH?! Blocks',
    tagline: 'Susun balok jatuh & kejar combo baris',
    description:
      'Tantangan menyusun balok klasik dengan level progresif, kontrol sentuh & keyboard, serta mode adu skor.',
    category: 'speed',
    modes: ['solo'],
    minPlayers: 1,
    maxPlayers: 1,
    rated: false,
    supportsTv: false,
    supportsAi: false,
    accent: '#A855F7',
    gradientFrom: '#7C3AED',
    gradientTo: '#1E1B4B',
    phase: 3,
    coverEmoji: '▤',
  },
  {
    id: 'draw',
    name: 'HAH?! Draw',
    tagline: 'Gambar kata rahasia, biar teman menebak!',
    description:
      'Mode latihan menggambar Solo dan Party real-time dengan canvas multi-warna, kata rahasia otomatis tersembunyi, dan filter chat.',
    category: 'party',
    modes: ['solo', 'party'],
    minPlayers: 1,
    maxPlayers: 12,
    rated: false,
    supportsTv: true,
    supportsAi: false,
    accent: '#FF5C8A',
    gradientFrom: '#FF5C8A',
    gradientTo: '#A855F7',
    phase: 3,
    coverEmoji: '✎',
  },
  {
    id: 'battleship',
    name: 'HAH?! Battleship',
    tagline: 'Tenggelamkan armada lawan di laut!',
    description:
      'Penempatan kapal 8×8 otomatis/manual, deteksi hit/miss/tenggelam, AI pemburu cerdas, dan duel online.',
    category: 'strategy',
    modes: ['solo', 'duel', 'party'],
    minPlayers: 1,
    maxPlayers: 6,
    difficulties: ['easy', 'medium', 'hard'],
    rated: true,
    supportsTv: true,
    supportsAi: true,
    accent: '#0EA5E9',
    gradientFrom: '#0369A1',
    gradientTo: '#0F172A',
    phase: 3,
    coverEmoji: '⚓',
  },
  {
    id: 'maze',
    name: 'HAH?! Maze',
    tagline: 'Taklukkan labirin acak secepat mungkin',
    description:
      'Labirin prosedural yang selalu unik di tiap level, dilengkapi checkpoint, timer, dan kontrol D-pad sentuh.',
    category: 'speed',
    modes: ['solo', 'party'],
    minPlayers: 1,
    maxPlayers: 10,
    difficulties: ['easy', 'medium', 'hard'],
    rated: false,
    supportsTv: true,
    supportsAi: false,
    accent: '#10B981',
    gradientFrom: '#0D9488',
    gradientTo: '#111827',
    phase: 3,
    coverEmoji: '◈',
  },
];

export const ARCADE_GAMES_BY_ID: Record<ArcadeGameId, ArcadeGameDef> = ARCADE_GAMES.reduce(
  (acc, g) => {
    acc[g.id] = g;
    return acc;
  },
  {} as Record<ArcadeGameId, ArcadeGameDef>
);

export const DEFAULT_ARCADE_RATING = 1200;

export function computeEloDelta(
  myRating: number,
  oppRating: number,
  score: 1 | 0.5 | 0,
  kFactor = 24
): number {
  const expected = 1 / (1 + Math.pow(10, (oppRating - myRating) / 400));
  return Math.round(kFactor * (score - expected));
}

export const ARCADE_ACHIEVEMENTS: ArcadeAchievementDef[] = [
  {
    id: 'first_victory',
    title: 'First Victory',
    description: 'Raih kemenangan pertamamu di HAH?! Arcade.',
    color: '#10B981',
  },
  {
    id: 'chess_master',
    title: 'Chess Master',
    description: 'Menang bermain HAH?! Chess sebanyak 5 kali atau kalahkan AI Hard+.',
    color: '#2563EB',
  },
  {
    id: 'puzzle_solver',
    title: 'Puzzle Solver',
    description: 'Selesaikan Sudoku, Minesweeper, atau Maze.',
    color: '#A855F7',
  },
  {
    id: 'speed_demon',
    title: 'Speed Demon',
    description: 'Catat waktu reaksi di bawah 250ms di HAH?! Reaction.',
    color: '#FF5C8A',
  },
  {
    id: 'party_legend',
    title: 'Party Legend',
    description: 'Selesaikan 3 pertandingan Duel atau Party.',
    color: '#FACC15',
  },
  {
    id: 'unbeaten',
    title: 'Unbeaten',
    description: 'Raih win streak 5 kemenangan beruntun di Arcade.',
    color: '#EF4444',
  },
  {
    id: 'arcade_explorer',
    title: 'Arcade Explorer',
    description: 'Coba minimal 5 game berbeda di HAH?! Arcade.',
    color: '#0EA5E9',
  },
];

export const DEFAULT_LOCAL_ARCADE_STATS: LocalArcadeStats = {
  totalGames: 0,
  totalWins: 0,
  totalLosses: 0,
  totalDraws: 0,
  totalPlayTimeSec: 0,
  ratings: {},
  bestScores: {},
  gamesByGame: {},
  winsByGame: {},
  currentWinStreak: 0,
  bestWinStreak: 0,
  gamesPlayedIds: [],
  unlockedAchievements: [],
  history: [],
};

const STORAGE_KEY = 'hah_arcade_stats_v1';

export function loadLocalArcadeStats(): LocalArcadeStats {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_LOCAL_ARCADE_STATS };
    const parsed = JSON.parse(raw) as Partial<LocalArcadeStats>;
    return {
      ...DEFAULT_LOCAL_ARCADE_STATS,
      ...parsed,
      ratings: parsed.ratings || {},
      bestScores: parsed.bestScores || {},
      gamesByGame: parsed.gamesByGame || {},
      winsByGame: parsed.winsByGame || {},
      gamesPlayedIds: Array.isArray(parsed.gamesPlayedIds) ? parsed.gamesPlayedIds : [],
      unlockedAchievements: Array.isArray(parsed.unlockedAchievements) ? parsed.unlockedAchievements : [],
      history: Array.isArray(parsed.history) ? parsed.history.slice(0, 60) : [],
    };
  } catch {
    return { ...DEFAULT_LOCAL_ARCADE_STATS };
  }
}

export function saveLocalArcadeStats(stats: LocalArcadeStats): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(stats));
  } catch {
    // ignore storage quota errors
  }
}

export function evaluateArcadeAchievements(
  stats: LocalArcadeStats,
  ctx?: { gameId?: ArcadeGameId; reactionBestMs?: number; chessHardWin?: boolean }
): string[] {
  const unlocked = new Set(stats.unlockedAchievements);
  const newly: string[] = [];

  const grant = (id: string, condition: boolean) => {
    if (condition && !unlocked.has(id)) {
      unlocked.add(id);
      newly.push(id);
    }
  };

  grant('first_victory', stats.totalWins >= 1);
  grant(
    'chess_master',
    (stats.winsByGame.chess || 0) >= 5 || Boolean(ctx?.chessHardWin)
  );
  grant(
    'puzzle_solver',
    (stats.winsByGame.sudoku || 0) >= 1 ||
      (stats.winsByGame.mines || 0) >= 1 ||
      (stats.winsByGame.maze || 0) >= 1
  );
  grant(
    'speed_demon',
    typeof ctx?.reactionBestMs === 'number' && ctx.reactionBestMs > 0 && ctx.reactionBestMs <= 250
  );
  grant(
    'party_legend',
    stats.history.filter((h) => h.mode === 'duel' || h.mode === 'party').length >= 3
  );
  grant('unbeaten', stats.bestWinStreak >= 5);
  grant('arcade_explorer', stats.gamesPlayedIds.length >= 5);

  return newly;
}
