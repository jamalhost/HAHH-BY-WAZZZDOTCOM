import {
  FamilyAnswerMode,
  FamilyBuzz,
  FamilyPlayer,
  FamilyRoundMode,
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
