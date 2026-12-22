import type { LeaderboardEntry, PublicProfile, Question, WorldCountry } from '../types';
import type { ExtendedUserProfile } from '../types/social';
import { CATEGORY_META } from './engine';

export interface WebsiteCollectionCounts {
  publicProfiles: number;
  socialProfiles: number;
  friendships: number;
  leaderboardEntries: number;
  remoteQuestions: number;
  remoteCountries: number;
  multiplayerRooms: number;
  globalMessages: number;
  tournaments: number;
  adminEvents: number;
  broadcastSessions: number;
  questionReports: number;
  socialReports: number;
  announcements: number;
}

export interface FullWebsiteStats {
  fetchedAtIso: string;
  counts: WebsiteCollectionCounts;
  sampleProfiles: PublicProfile[];
  sampleSocialProfiles: ExtendedUserProfile[];
  sampleScores: LeaderboardEntry[];
  openQuestionReports: number;
  openSocialReports: number;
  activeAnnouncements: number;
  onlinePlayersCount: number;
}

export interface NamedCount {
  name: string;
  jumlah: number;
  fill?: string;
}

export interface DailyActivityPoint {
  date: string;
  label: string;
  skorCount: number;
  avgScore: number;
}

export interface PlayerAggregates {
  totalXp: number;
  avgLevel: number;
  avgBestScore: number;
  highestScore: number;
  totalGamesPlayed: number;
  totalCorrectAnswers: number;
  globalAccuracyPct: number;
  activeStreaksCount: number;
  onlineCount: number;
}

const MODE_LABELS: Record<string, string> = {
  solo: 'Solo Quiz',
  daily: 'Daily HAH?!',
  survival: 'Survival',
  trap: 'Jebakan',
};

const MODE_COLORS: Record<string, string> = {
  solo: '#2563EB',
  daily: '#A855F7',
  survival: '#FF5C8A',
  trap: '#FACC15',
};

export function toMillisSafe(ts: unknown): number | null {
  if (!ts) return null;
  if (typeof ts === 'number' && Number.isFinite(ts)) return ts;
  if (typeof ts === 'string') {
    const parsed = Date.parse(ts);
    return Number.isNaN(parsed) ? null : parsed;
  }
  if (typeof ts === 'object') {
    const obj = ts as { toMillis?: () => number; seconds?: number };
    if (typeof obj.toMillis === 'function') {
      const val = obj.toMillis();
      return Number.isFinite(val) ? val : null;
    }
    if (typeof obj.seconds === 'number' && Number.isFinite(obj.seconds)) {
      return obj.seconds * 1000;
    }
  }
  return null;
}

export function computeQuestionStats(questions: Question[]): {
  total: number;
  byCategory: NamedCount[];
  byDifficulty: NamedCount[];
  trapCount: number;
  nonTrapCount: number;
  withExplanationCount: number;
  activeCount: number;
} {
  const catCounts: Record<string, number> = {};
  let mudah = 0;
  let sedang = 0;
  let sulit = 0;
  let trapCount = 0;
  let withExplanationCount = 0;
  let activeCount = 0;

  for (const q of questions) {
    catCounts[q.category] = (catCounts[q.category] || 0) + 1;
    if (q.difficulty === 'mudah') mudah += 1;
    else if (q.difficulty === 'sedang') sedang += 1;
    else sulit += 1;
    if (q.isTrap) trapCount += 1;
    if (q.explanation && q.explanation.trim().length > 0) withExplanationCount += 1;
    if (q.active !== false) activeCount += 1;
  }

  const byCategory: NamedCount[] = Object.values(CATEGORY_META)
    .sort((a, b) => (a.order ?? 99) - (b.order ?? 99))
    .map((c) => ({
      name: c.shortName,
      jumlah: catCounts[c.id] || 0,
      fill: c.color,
    }));

  const byDifficulty: NamedCount[] = [
    { name: 'Mudah', jumlah: mudah, fill: '#10B981' },
    { name: 'Sedang', jumlah: sedang, fill: '#2563EB' },
    { name: 'Sulit', jumlah: sulit, fill: '#FF5C8A' },
    { name: 'Jebakan', jumlah: trapCount, fill: '#FACC15' },
  ];

  return {
    total: questions.length,
    byCategory,
    byDifficulty,
    trapCount,
    nonTrapCount: Math.max(0, questions.length - trapCount),
    withExplanationCount,
    activeCount,
  };
}

export function computeCountryStats(countries: WorldCountry[]): {
  total: number;
  byContinent: NamedCount[];
  byDifficulty: NamedCount[];
} {
  const continents = new Map<string, number>();
  let mudah = 0;
  let sedang = 0;
  let sulit = 0;

  for (const c of countries) {
    continents.set(c.continent, (continents.get(c.continent) || 0) + 1);
    if (c.difficulty === 'mudah') mudah += 1;
    else if (c.difficulty === 'sedang') sedang += 1;
    else sulit += 1;
  }

  const byContinent: NamedCount[] = Array.from(continents.entries())
    .sort((a, b) => b[1] - a[1])
    .map(([name, jumlah]) => ({ name, jumlah }));

  return {
    total: countries.length,
    byContinent,
    byDifficulty: [
      { name: 'Mudah', jumlah: mudah, fill: '#10B981' },
      { name: 'Sedang', jumlah: sedang, fill: '#2563EB' },
      { name: 'Sulit', jumlah: sulit, fill: '#FF5C8A' },
    ],
  };
}

export function computeLeaderboardStats(
  scores: LeaderboardEntry[],
  nowMs = Date.now()
): {
  byMode: NamedCount[];
  last7Days: DailyActivityPoint[];
  avgScore: number;
  totalCorrect: number;
  totalQuestions: number;
  accuracyPct: number;
  anomalyCount: number;
} {
  const modeCounts: Record<string, number> = {
    solo: 0,
    daily: 0,
    survival: 0,
    trap: 0,
  };
  let scoreSum = 0;
  let totalCorrect = 0;
  let totalQuestions = 0;
  let anomalyCount = 0;

  // Build 7-day rolling bucket map (YYYY-MM-DD in local time)
  const dayBuckets = new Map<string, { sum: number; count: number }>();
  const dayOrder: Array<{ date: string; label: string }> = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date(nowMs - i * 86_400_000);
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    const key = `${yyyy}-${mm}-${dd}`;
    const label = `${dd}/${mm}`;
    dayBuckets.set(key, { sum: 0, count: 0 });
    dayOrder.push({ date: key, label });
  }

  for (const s of scores) {
    if (s.mode in modeCounts) {
      modeCounts[s.mode] += 1;
    } else {
      modeCounts[s.mode] = (modeCounts[s.mode] || 0) + 1;
    }
    scoreSum += s.score || 0;
    totalCorrect += s.correctCount || 0;
    totalQuestions += s.totalQuestions || 0;
    if (s.totalQuestions > 0 && s.durationSec < s.totalQuestions * 0.5) {
      anomalyCount += 1;
    }

    const ms = toMillisSafe(s.createdAt);
    if (ms !== null) {
      const d = new Date(ms);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      const bucket = dayBuckets.get(key);
      if (bucket) {
        bucket.sum += s.score || 0;
        bucket.count += 1;
      }
    }
  }

  const byMode: NamedCount[] = Object.entries(modeCounts).map(([mode, jumlah]) => ({
    name: MODE_LABELS[mode] || mode,
    jumlah,
    fill: MODE_COLORS[mode] || '#64748B',
  }));

  const last7Days: DailyActivityPoint[] = dayOrder.map(({ date, label }) => {
    const bucket = dayBuckets.get(date) || { sum: 0, count: 0 };
    return {
      date,
      label,
      skorCount: bucket.count,
      avgScore: bucket.count > 0 ? Math.round(bucket.sum / bucket.count) : 0,
    };
  });

  return {
    byMode,
    last7Days,
    avgScore: scores.length > 0 ? Math.round(scoreSum / scores.length) : 0,
    totalCorrect,
    totalQuestions,
    accuracyPct: totalQuestions > 0 ? Math.round((totalCorrect / totalQuestions) * 100) : 0,
    anomalyCount,
  };
}

export function computePlayerAggregates(
  profiles: PublicProfile[],
  socialProfiles: ExtendedUserProfile[],
  scores: LeaderboardEntry[]
): PlayerAggregates {
  let totalXp = 0;
  let totalLevel = 0;
  let bestSum = 0;
  let highestScore = 0;
  let totalGamesPlayed = 0;
  let totalCorrectAnswers = 0;
  let activeStreaksCount = 0;

  for (const p of profiles) {
    totalXp += p.xp || 0;
    totalLevel += p.level || 1;
    bestSum += p.bestScore || 0;
    if ((p.bestScore || 0) > highestScore) highestScore = p.bestScore || 0;
    totalGamesPlayed += p.gamesPlayed || 0;
    totalCorrectAnswers += p.totalCorrect || 0;
    if ((p.dailyStreak || 0) > 0) activeStreaksCount += 1;
  }

  const onlineCount = socialProfiles.filter((s) => s.isOnline === true).length;

  let qCorrect = 0;
  let qTotal = 0;
  for (const s of scores) {
    qCorrect += s.correctCount || 0;
    qTotal += s.totalQuestions || 0;
  }

  return {
    totalXp,
    avgLevel: profiles.length > 0 ? Number((totalLevel / profiles.length).toFixed(1)) : 0,
    avgBestScore: profiles.length > 0 ? Math.round(bestSum / profiles.length) : 0,
    highestScore,
    totalGamesPlayed,
    totalCorrectAnswers,
    globalAccuracyPct: qTotal > 0 ? Math.round((qCorrect / qTotal) * 100) : 0,
    activeStreaksCount,
    onlineCount,
  };
}

export function buildAdminStatsCsv(
  stats: FullWebsiteStats,
  totalQuestions: number,
  totalCountries: number
): string {
  const esc = (v: string | number) => {
    const str = String(v);
    if (/[",\n]/.test(str)) return `"${str.replace(/"/g, '""')}"`;
    return str;
  };
  const rows: Array<[string, string | number]> = [
    ['Waktu Ekspor', stats.fetchedAtIso],
    ['Total Pemain Terdaftar (publicProfiles)', stats.counts.publicProfiles],
    ['Pemain Online Saat Ini', stats.onlinePlayersCount],
    ['Profil Sosial Lengkap (user_profiles)', stats.counts.socialProfiles],
    ['Koneksi Teman (friendships)', stats.counts.friendships],
    ['Total Entri Skor (leaderboardEntries)', stats.counts.leaderboardEntries],
    ['Total Bank Soal Aktif (Lokal + Online)', totalQuestions],
    ['Soal Online Tambahan (questions)', stats.counts.remoteQuestions],
    ['Total Database Negara (Lokal + Online)', totalCountries],
    ['Override Negara Online (countries)', stats.counts.remoteCountries],
    ['Room Multiplayer (rooms)', stats.counts.multiplayerRooms],
    ['Pesan Chat Global (global_messages)', stats.counts.globalMessages],
    ['Turnamen (tournaments)', stats.counts.tournaments],
    ['Event Admin Abuse (admin_events)', stats.counts.adminEvents],
    ['Sesi Broadcast TV (broadcast_sessions)', stats.counts.broadcastSessions],
    ['Laporan Soal Total', stats.counts.questionReports],
    ['Laporan Soal Terbuka', stats.openQuestionReports],
    ['Laporan Sosial Total', stats.counts.socialReports],
    ['Laporan Sosial Terbuka', stats.openSocialReports],
    ['Pengumuman Total', stats.counts.announcements],
    ['Pengumuman Aktif', stats.activeAnnouncements],
  ];
  return ['Metrik,Nilai', ...rows.map(([k, v]) => `${esc(k)},${esc(v)}`)].join('\n');
}
