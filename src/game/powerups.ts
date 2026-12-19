import { AnswerResult, Question } from '../types';

export type PowerUpId = 'fifty_fifty' | 'freeze' | 'double_points';

export const FREEZE_DURATION_SEC = 5;
export const DOUBLE_POINTS_MAX_EXTRA = 150;

export interface PowerUpState {
  fifty_fifty: boolean;
  freeze: boolean;
  double_points: boolean;
}

export function createInitialPowerUpState(): PowerUpState {
  return {
    fifty_fifty: true,
    freeze: true,
    double_points: true,
  };
}

/** Deterministic-friendly selector that hides exactly 2 wrong options (never the correct answer). */
export function pickFiftyFiftyEliminations(
  question: Question,
  rng: () => number = Math.random
): number[] {
  const wrongIndices = [0, 1, 2, 3].filter((i) => i !== question.correctIndex);
  const copy = [...wrongIndices];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy.slice(0, 2).sort((a, b) => a - b);
}

/** Applies the 2x Poin power-up to a base + speed score (capped safely at +150 extra). */
export function applyDoublePoints(result: AnswerResult): AnswerResult {
  if (!result.isCorrect) return result;
  const extra = Math.min(DOUBLE_POINTS_MAX_EXTRA, result.basePoints + result.speedBonus);
  return {
    ...result,
    basePoints: result.basePoints,
    speedBonus: result.speedBonus,
    totalPoints: result.totalPoints + extra,
  };
}
