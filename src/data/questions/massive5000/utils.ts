import { CategoryId, Difficulty, Question } from '../../../types';

/** Deterministic PRNG (Mulberry32) so question sets & option shuffling are stable across runs. */
export function makeRng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function normalizePrompt(text: string): string {
  return text.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
}

export function shuffleDeterministic<T>(items: T[], rng: () => number): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function makeQuestion(
  id: string,
  category: CategoryId,
  difficulty: Difficulty,
  question: string,
  correct: string,
  distractors: string[],
  explanation: string,
  rng: () => number,
  options?: { timeLimit?: number; isTrap?: boolean }
): Question | null {
  const cleanCorrect = String(correct).trim();
  if (!cleanCorrect || !question.trim()) return null;

  const uniqueDist: string[] = [];
  const seen = new Set<string>([cleanCorrect.toLowerCase()]);
  for (const d of distractors) {
    const clean = String(d).trim();
    if (!clean) continue;
    const key = clean.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      uniqueDist.push(clean);
      if (uniqueDist.length === 3) break;
    }
  }
  if (uniqueDist.length < 3) return null;

  const shuffled = shuffleDeterministic([cleanCorrect, ...uniqueDist], rng);
  const correctIndex = shuffled.indexOf(cleanCorrect) as 0 | 1 | 2 | 3;

  return {
    id,
    question: question.trim(),
    options: shuffled as [string, string, string, string],
    correctIndex,
    explanation: explanation.trim(),
    category,
    difficulty,
    timeLimit: options?.timeLimit ?? (difficulty === 'mudah' ? 12 : difficulty === 'sedang' ? 15 : 18),
    isTrap: Boolean(options?.isTrap),
    active: true,
  };
}

export function numericDistractors(
  answer: number,
  stepCandidates: number[],
  format?: (n: number) => string,
  allowNegative = false
): string[] {
  const fmt = format ?? ((n: number) => String(n));
  const out: string[] = [];
  const used = new Set<number>([answer]);
  for (const s of stepCandidates) {
    const cand = answer + s;
    if (!allowNegative && cand < 0) continue;
    if (used.has(cand)) continue;
    used.add(cand);
    out.push(fmt(cand));
    if (out.length === 6) break;
  }
  let fallback = 1;
  while (out.length < 6) {
    const cand = answer + fallback;
    fallback += 1;
    if (!allowNegative && cand < 0) continue;
    if (used.has(cand)) continue;
    used.add(cand);
    out.push(fmt(cand));
  }
  return out;
}

export function gcd(a: number, b: number): number {
  let x = Math.abs(a);
  let y = Math.abs(b);
  while (y !== 0) {
    const t = y;
    y = x % y;
    x = t;
  }
  return x;
}

export function lcm(a: number, b: number): number {
  return Math.abs(a * b) / gcd(a, b);
}

export function formatRupiah(n: number): string {
  return `Rp${Math.round(n).toLocaleString('id-ID')}`;
}
