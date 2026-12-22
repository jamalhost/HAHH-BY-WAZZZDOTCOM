import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildAdminStatsCsv,
  computeCountryStats,
  computeLeaderboardStats,
  computePlayerAggregates,
  computeQuestionStats,
  FullWebsiteStats,
} from './adminStats';
import type { LeaderboardEntry, PublicProfile, Question, WorldCountry } from '../types';
import type { ExtendedUserProfile } from '../types/social';

test('computeQuestionStats counts categories, difficulties, traps, and explanations', () => {
  const sample: Question[] = [
    {
      id: 'q1',
      question: 'Apa ibukota Indonesia?',
      options: ['Jakarta', 'Bandung', 'Surabaya', 'Medan'],
      correctIndex: 0,
      explanation: 'Jakarta adalah ibu kota Indonesia.',
      category: 'umum',
      difficulty: 'mudah',
      timeLimit: 10,
      isTrap: false,
      active: true,
    },
    {
      id: 'q2',
      question: '1 + 1 = ?',
      options: ['2', '11', '3', '4'],
      correctIndex: 0,
      explanation: 'Penjumlahan dasar.',
      category: 'logika',
      difficulty: 'sulit',
      timeLimit: 10,
      isTrap: true,
      active: true,
    },
  ];

  const stats = computeQuestionStats(sample);
  assert.equal(stats.total, 2);
  assert.equal(stats.trapCount, 1);
  assert.equal(stats.nonTrapCount, 1);
  assert.equal(stats.withExplanationCount, 2);
  assert.equal(stats.activeCount, 2);
  assert.equal(stats.byDifficulty.find((d) => d.name === 'Mudah')?.jumlah, 1);
  assert.equal(stats.byDifficulty.find((d) => d.name === 'Sulit')?.jumlah, 1);
  assert.equal(stats.byDifficulty.find((d) => d.name === 'Jebakan')?.jumlah, 1);
});

test('computeCountryStats groups countries by continent and difficulty', () => {
  const countries: WorldCountry[] = [
    { iso: 'id', name: 'Indonesia', nameEn: 'Indonesia', capital: 'Jakarta', continent: 'Asia', difficulty: 'mudah', fact: 'x' },
    { iso: 'jp', name: 'Jepang', nameEn: 'Japan', capital: 'Tokyo', continent: 'Asia', difficulty: 'mudah', fact: 'x' },
    { iso: 'fr', name: 'Prancis', nameEn: 'France', capital: 'Paris', continent: 'Eropa', difficulty: 'sedang', fact: 'x' },
  ];
  const stats = computeCountryStats(countries);
  assert.equal(stats.total, 3);
  assert.equal(stats.byContinent[0].name, 'Asia');
  assert.equal(stats.byContinent[0].jumlah, 2);
  assert.equal(stats.byContinent[1].name, 'Eropa');
  assert.equal(stats.byContinent[1].jumlah, 1);
});

test('computeLeaderboardStats aggregates mode popularity, 7-day rolling window, and anomalies', () => {
  const now = new Date('2026-12-21T12:00:00Z').getTime();
  const scores: LeaderboardEntry[] = [
    {
      id: 's1',
      uid: 'u1',
      displayName: 'Budi',
      avatarId: 'zap',
      mode: 'solo',
      score: 1000,
      correctCount: 8,
      totalQuestions: 10,
      maxCombo: 4,
      durationSec: 30,
      createdAt: { toMillis: () => now },
    },
    {
      id: 's2',
      uid: 'u2',
      displayName: 'Siti',
      avatarId: 'star',
      mode: 'daily',
      score: 500,
      correctCount: 5,
      totalQuestions: 10,
      maxCombo: 2,
      durationSec: 2, // suspiciously fast (< 10 * 0.5)
      createdAt: { toMillis: () => now - 86_400_000 },
    },
  ];

  const result = computeLeaderboardStats(scores, now);
  assert.equal(result.byMode.find((m) => m.name === 'Solo Quiz')?.jumlah, 1);
  assert.equal(result.byMode.find((m) => m.name === 'Daily HAH?!')?.jumlah, 1);
  assert.equal(result.avgScore, 750);
  assert.equal(result.accuracyPct, 65);
  assert.equal(result.anomalyCount, 1);
  assert.equal(result.last7Days.length, 7);
  assert.equal(result.last7Days[6].skorCount, 1);
  assert.equal(result.last7Days[5].skorCount, 1);
});

test('computePlayerAggregates and buildAdminStatsCsv return valid values', () => {
  const profiles: PublicProfile[] = [
    {
      uid: 'u1',
      displayName: 'A',
      avatarId: 'zap',
      xp: 300,
      level: 3,
      bestScore: 1200,
      gamesPlayed: 5,
      totalCorrect: 30,
      bestCombo: 5,
      dailyStreak: 2,
      unlockedAchievements: [],
      friendCode: 'ABC123',
    },
  ];
  const social: ExtendedUserProfile[] = [
    {
      uid: 'u1',
      username: 'user_a',
      displayName: 'A',
      avatarId: 'zap',
      hasCustomPhoto: false,
      bio: '',
      level: 3,
      xp: 300,
      unlockedAchievements: [],
      gamesPlayed: 5,
      totalWins: 2,
      totalCorrect: 30,
      totalAnswered: 40,
      bestScore: 1200,
      bestCombo: 5,
      dailyStreak: 2,
      favoriteCategory: 'logika',
      isOnline: true,
      socialLinks: {},
      profilePrivacy: 'public',
      messagePrivacy: 'everyone',
      allowIncomingCalls: true,
      friendsOnlyVoice: false,
      visibility: {
        photo: true,
        bio: true,
        socialLinks: true,
        stats: true,
        onlineStatus: true,
        matchHistory: true,
      },
      friendCode: 'ABC123',
    },
  ];
  const scores: LeaderboardEntry[] = [
    {
      id: 's1',
      uid: 'u1',
      displayName: 'A',
      avatarId: 'zap',
      mode: 'solo',
      score: 1200,
      correctCount: 9,
      totalQuestions: 10,
      maxCombo: 6,
      durationSec: 40,
    },
  ];
  const agg = computePlayerAggregates(profiles, social, scores);
  assert.equal(agg.totalXp, 300);
  assert.equal(agg.avgLevel, 3);
  assert.equal(agg.globalAccuracyPct, 90);
  assert.equal(agg.onlineCount, 1);

  const mockFull: FullWebsiteStats = {
    fetchedAtIso: '2026-12-21T00:00:00.000Z',
    counts: {
      publicProfiles: 10,
      socialProfiles: 8,
      friendships: 5,
      leaderboardEntries: 42,
      remoteQuestions: 3,
      remoteCountries: 1,
      multiplayerRooms: 4,
      globalMessages: 19,
      tournaments: 2,
      adminEvents: 1,
      broadcastSessions: 2,
      questionReports: 3,
      socialReports: 1,
      announcements: 2,
    },
    sampleProfiles: profiles,
    sampleSocialProfiles: social,
    sampleScores: scores,
    openQuestionReports: 1,
    openSocialReports: 0,
    activeAnnouncements: 2,
    onlinePlayersCount: 1,
  };
  const csv = buildAdminStatsCsv(mockFull, 6135, 195);
  assert.ok(csv.includes('Metrik,Nilai'));
  assert.ok(csv.includes('6135'));
  assert.ok(csv.includes('42'));
});
