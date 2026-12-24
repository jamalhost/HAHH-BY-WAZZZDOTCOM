import { ARCADE_GAMES } from './registry';
import { PLAYROOM_GAMES } from '../playroom/catalog';
import type { UnifiedGameCategory, UnifiedGameEntry } from '../game/ecosystemLogic';

const ARCADE_EXTRA_CATS: Record<string, UnifiedGameCategory[]> = {
  chess: ['strategy', 'brain', 'multiplayer'],
  xo: ['casual', 'strategy', 'multiplayer', 'family'],
  connect: ['strategy', 'casual', 'multiplayer', 'family'],
  checkers: ['strategy', 'multiplayer'],
  memory: ['brain', 'puzzle', 'family', 'multiplayer'],
  word: ['brain', 'puzzle', 'party', 'multiplayer', 'family'],
  sudoku: ['brain', 'puzzle'],
  mines: ['brain', 'puzzle'],
  reaction: ['arcade', 'casual', 'multiplayer'],
  g2048: ['puzzle', 'casual', 'brain'],
  blocks: ['arcade', 'puzzle'],
  draw: ['party', 'family', 'casual', 'multiplayer'],
  battleship: ['strategy', 'multiplayer'],
  maze: ['puzzle', 'arcade', 'multiplayer'],
};

const PLAYROOM_EXTRA_CATS: Record<string, UnifiedGameCategory[]> = {
  snake: ['arcade', 'party', 'multiplayer', 'family'],
  race: ['racing', 'arcade', 'party', 'multiplayer', 'family'],
  quiz: ['party', 'brain', 'family', 'multiplayer'],
  pong: ['arcade', 'multiplayer', 'casual'],
  bluff: ['party', 'family', 'multiplayer'],
  action: ['party', 'family', 'multiplayer'],
};

const PLAYROOM_EMOJI: Record<string, string> = {
  snake: '🐍',
  race: '🏎️',
  quiz: '❓',
  pong: '🏓',
  bluff: '🎭',
  action: '🎬',
};

/**
 * Single unified game registry merging HAH?! Arcade (14 engines) and
 * HAH?! Playroom (real-time Socket.IO TV + phone games) with ZERO duplicates.
 * Incomplete games are honestly tagged `availability: 'coming_soon'`.
 */
export function buildUnifiedGameRegistry(): UnifiedGameEntry[] {
  const entries: UnifiedGameEntry[] = [];
  const seenIds = new Set<string>();

  // 1. Add Playroom real-time Socket.IO exclusive games (TV + 8 Phones)
  for (const pg of PLAYROOM_GAMES) {
    if (pg.engineType !== 'playroom_live') continue;
    // Skip duplicates that already have richer Arcade equivalents unless it's a Playroom-exclusive engine
    if (['draw', 'word', 'memory', 'xo', 'connect'].includes(pg.id)) continue;

    seenIds.add(pg.id);
    const cats = PLAYROOM_EXTRA_CATS[pg.id] || [pg.category as UnifiedGameCategory];
    entries.push({
      id: pg.id,
      name: pg.name,
      tagline: pg.tagline,
      description: pg.description,
      primaryCategory: cats[0],
      categories: cats,
      modes: pg.modes,
      minPlayers: pg.minPlayers,
      maxPlayers: pg.maxPlayers,
      controllers: pg.controllers,
      supportsTv: true,
      supportsAi: pg.id === 'pong' || pg.id === 'race',
      rated: Boolean(pg.rated),
      availability: 'live',
      engine: 'playroom_live',
      playroomGameId: pg.id,
      accent: pg.accent,
      gradientFrom: pg.gradientFrom,
      gradientTo: pg.gradientTo,
      coverEmoji: PLAYROOM_EMOJI[pg.id] || '🎮',
      featured: pg.featured,
      popular: pg.popular,
      isNew: true,
    });
  }

  // 2. Add all 14 complete HAH?! Arcade engines (with Playroom bridge where live)
  for (const ag of ARCADE_GAMES) {
    if (seenIds.has(ag.id)) continue;
    seenIds.add(ag.id);

    const matchingPlayroom = PLAYROOM_GAMES.find(
      (p) => p.engineType === 'playroom_live' && p.id === ag.id
    );
    const cats = ARCADE_EXTRA_CATS[ag.id] || [ag.category as UnifiedGameCategory];
    const hasFamily = cats.includes('family');
    entries.push({
      id: ag.id,
      name: ag.name,
      tagline: ag.tagline,
      description: ag.description,
      primaryCategory: cats[0],
      categories: cats,
      modes: hasFamily ? [...ag.modes, 'family'] : ag.modes,
      minPlayers: ag.minPlayers,
      maxPlayers: ag.maxPlayers,
      controllers: matchingPlayroom ? matchingPlayroom.controllers : ['touch'],
      supportsTv: true,
      supportsAi: ag.supportsAi,
      rated: ag.rated,
      availability: 'live',
      engine: 'arcade',
      arcadeGameId: ag.id,
      playroomGameId: matchingPlayroom?.id,
      accent: ag.accent,
      gradientFrom: ag.gradientFrom,
      gradientTo: ag.gradientTo,
      coverEmoji: ag.coverEmoji,
      featured: ['chess', 'draw', 'battleship'].includes(ag.id),
      popular: ['chess', 'xo', 'connect', 'word', 'reaction', 'g2048'].includes(ag.id),
      isNew: ['draw', 'battleship', 'maze'].includes(ag.id),
    });
  }

  // 3. Add Mode Keluarga TV entry (existing live Firestore buzzer/MCQ/typing show)
  if (!seenIds.has('family_quiz')) {
    seenIds.add('family_quiz');
    entries.push({
      id: 'family_quiz',
      name: 'Mode Keluarga TV',
      tagline: 'Kuis buzzer ruang tamu bersama keluarga besar',
      description: 'Tampilkan soal di TV, tekan buzzer dari HP masing-masing dengan sistem voting & penilaian host.',
      primaryCategory: 'family',
      categories: ['family', 'party', 'brain', 'multiplayer'],
      modes: ['family', 'party'],
      minPlayers: 2,
      maxPlayers: 8,
      controllers: ['touch'],
      supportsTv: true,
      supportsAi: false,
      rated: false,
      availability: 'live',
      engine: 'family',
      accent: '#10B981',
      gradientFrom: '#059669',
      gradientTo: '#064E3B',
      coverEmoji: '📺',
      featured: true,
      popular: true,
    });
  }

  // 4. Honest Coming Soon entries (no fake Play buttons!)
  const upcoming: UnifiedGameEntry[] = [
    {
      id: 'jump',
      name: 'HAH?! Jump',
      tagline: 'Platformer refleks multiplayer (Segera hadir)',
      description: 'Lompati rintangan bersama hingga 4 pemain di satu layar TV. Saat ini sedang tahap pengembangan engine.',
      primaryCategory: 'arcade',
      categories: ['arcade', 'multiplayer', 'casual'],
      modes: ['solo', 'duel', 'party'],
      minPlayers: 1,
      maxPlayers: 4,
      controllers: ['touch', 'hybrid'],
      supportsTv: true,
      supportsAi: false,
      rated: false,
      availability: 'coming_soon',
      engine: 'coming_soon',
      accent: '#3B82F6',
      gradientFrom: '#2563EB',
      gradientTo: '#1E293B',
      coverEmoji: '🦘',
    },
    {
      id: 'rhythm',
      name: 'HAH?! Rhythm',
      tagline: 'Adu ketepatan ketukan & combo (Segera hadir)',
      description: 'Permainan ritme dengan audio orisinal Web Audio API sedang disiapkan di pembaruan berikutnya.',
      primaryCategory: 'rhythm',
      categories: ['rhythm', 'party', 'multiplayer'],
      modes: ['solo', 'duel', 'party'],
      minPlayers: 1,
      maxPlayers: 8,
      controllers: ['touch'],
      supportsTv: true,
      supportsAi: false,
      rated: false,
      availability: 'coming_soon',
      engine: 'coming_soon',
      accent: '#DB2777',
      gradientFrom: '#BE185D',
      gradientTo: '#500724',
      coverEmoji: '🎵',
    },
    {
      id: 'pattern_master',
      name: 'HAH?! Pattern Master',
      tagline: 'Tantangan pola visual cepat (Segera hadir)',
      description: 'Hafalkan dan ulangi pola warna & simbol dengan kecepatan meningkat tiap ronde.',
      primaryCategory: 'brain',
      categories: ['brain', 'puzzle', 'casual'],
      modes: ['solo', 'duel'],
      minPlayers: 1,
      maxPlayers: 2,
      controllers: ['touch'],
      supportsTv: true,
      supportsAi: false,
      rated: false,
      availability: 'coming_soon',
      engine: 'coming_soon',
      accent: '#8B5CF6',
      gradientFrom: '#7C3AED',
      gradientTo: '#312E81',
      coverEmoji: '🔮',
    },
  ];

  for (const item of upcoming) {
    if (!seenIds.has(item.id)) {
      seenIds.add(item.id);
      entries.push(item);
    }
  }

  return entries;
}

export const UNIFIED_GAMES: UnifiedGameEntry[] = buildUnifiedGameRegistry();

export const UNIFIED_GAMES_BY_ID: Record<string, UnifiedGameEntry> = UNIFIED_GAMES.reduce(
  (acc, g) => {
    acc[g.id] = g;
    return acc;
  },
  {} as Record<string, UnifiedGameEntry>
);

export function filterUnifiedGames(
  games: UnifiedGameEntry[],
  opts: {
    category: UnifiedGameCategory | 'all';
    search: string;
    tvOnly?: boolean;
    liveOnly?: boolean;
  }
): UnifiedGameEntry[] {
  const q = opts.search.trim().toLowerCase();
  return games.filter((g) => {
    if (opts.liveOnly && g.availability !== 'live') return false;
    if (opts.tvOnly && !g.supportsTv) return false;
    if (opts.category !== 'all' && !g.categories.includes(opts.category)) return false;
    if (q) {
      const hay = `${g.name} ${g.tagline} ${g.description} ${g.categories.join(' ')}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
}

// Recently played helper (localStorage wrapped safely)
const RECENT_KEY = 'hah_arcade_recent_games_v1';

export function recordRecentlyPlayedGame(gameId: string): string[] {
  try {
    const raw = window.localStorage.getItem(RECENT_KEY);
    const list: string[] = raw ? (JSON.parse(raw) as string[]) : [];
    const next = [gameId, ...list.filter((id) => id !== gameId)].slice(0, 8);
    window.localStorage.setItem(RECENT_KEY, JSON.stringify(next));
    return next;
  } catch {
    return [gameId];
  }
}

export function loadRecentlyPlayedGames(): string[] {
  try {
    const raw = window.localStorage.getItem(RECENT_KEY);
    const list = raw ? (JSON.parse(raw) as unknown) : [];
    return Array.isArray(list) ? list.filter((x): x is string => typeof x === 'string').slice(0, 8) : [];
  } catch {
    return [];
  }
}
