// Pure logic helpers, constants, and custom-deck storage for Mode Keluarga TV additions.
// All features here are strictly additive and decoupled from Firestore / React.

export type WheelEffectKind =
  | 'bonus_50'
  | 'double_round'
  | 'swap_scores'
  | 'speed_10s'
  | 'all_plus_25'
  | 'minus_25'
  | 'bonus_100'
  | 'random_cat';

export interface WheelSegment {
  id: string;
  label: string;
  shortLabel: string;
  description: string;
  effect: WheelEffectKind;
  color: string;
  textColor: string;
}

export const WHEEL_SEGMENTS: WheelSegment[] = [
  {
    id: 'bonus_50',
    label: 'Bonus +50',
    shortLabel: '+50',
    description: 'Pemimpin atau pemain acak dapat tambahan +50 poin!',
    effect: 'bonus_50',
    color: '#2563EB',
    textColor: '#FFFFFF',
  },
  {
    id: 'double_round',
    label: '2× Ronde Ini',
    shortLabel: '2× POIN',
    description: 'Semua poin benar di ronde ini digandakan 2×!',
    effect: 'double_round',
    color: '#A855F7',
    textColor: '#FFFFFF',
  },
  {
    id: 'swap_scores',
    label: 'Tukar Skor!',
    shortLabel: 'TUKAR',
    description: 'Skor dua pemain acak langsung bertukar tempat!',
    effect: 'swap_scores',
    color: '#FF5C8A',
    textColor: '#FFFFFF',
  },
  {
    id: 'speed_10s',
    label: 'Kilat 10 Detik',
    shortLabel: 'KILAT',
    description: 'Ronde berikutnya super cepat — semua harus sigap!',
    effect: 'speed_10s',
    color: '#FACC15',
    textColor: '#111827',
  },
  {
    id: 'all_plus_25',
    label: 'Semua +25',
    shortLabel: 'SEMUA+25',
    description: 'Rezeki keluarga! Semua pemain dapat +25 poin.',
    effect: 'all_plus_25',
    color: '#10B981',
    textColor: '#FFFFFF',
  },
  {
    id: 'minus_25',
    label: 'Hati-Hati -25',
    shortLabel: '-25',
    description: 'Satu pemain acak kehilangan 25 poin (tidak minus).',
    effect: 'minus_25',
    color: '#F97316',
    textColor: '#FFFFFF',
  },
  {
    id: 'bonus_100',
    label: 'Jackpot +100',
    shortLabel: '+100!',
    description: 'Jackpot! Satu pemain acak dapat bonus besar +100 poin!',
    effect: 'bonus_100',
    color: '#0EA5E9',
    textColor: '#FFFFFF',
  },
  {
    id: 'random_cat',
    label: 'Kejutan Acak',
    shortLabel: 'ACAK',
    description: 'Ronde spesial dengan kejutan poin +30 bagi yang berani!',
    effect: 'random_cat',
    color: '#EC4899',
    textColor: '#FFFFFF',
  },
];

export function pickWheelSpin(
  seedInput?: number,
  prevRotationDeg = 0
): { segment: WheelSegment; index: number; targetRotationDeg: number } {
  const raw =
    typeof seedInput === 'number' && Number.isFinite(seedInput)
      ? Math.abs(Math.sin(seedInput * 12.9898 + 78.233) * 43758.5453) % 1
      : Math.random();
  const count = WHEEL_SEGMENTS.length;
  const index = Math.floor(raw * count) % count;
  const segAngle = 360 / count;
  // Pointer is at the top (0 deg). To bring segment `index` center to top:
  const centerAngle = index * segAngle + segAngle / 2;
  const desiredMod = (360 - centerAngle) % 360;
  const currentMod = ((prevRotationDeg % 360) + 360) % 360;
  const delta = (desiredMod - currentMod + 360) % 360;
  const extraSpins = 5 * 360;
  const targetRotationDeg = prevRotationDeg + extraSpins + delta;
  return { segment: WHEEL_SEGMENTS[index], index, targetRotationDeg };
}

export const FAMILY_POLL_PROMPTS: string[] = [
  'Siapa yang paling jago masak di keluarga ini?',
  'Siapa yang paling sering bangun kesiangan?',
  'Siapa yang paling lucu saat bercanda?',
  'Siapa yang paling hemat dan pintar menabung?',
  'Siapa yang paling lama mandi atau bersiap?',
  'Siapa yang paling sering main HP?',
  'Siapa yang paling jago menyanyi di rumah?',
  'Siapa yang paling sabar menghadapi macet?',
  'Siapa yang paling sering lupa menaruh barang?',
  'Siapa yang paling cocok jadi ketua liburan keluarga?',
  'Siapa yang paling heboh saat nonton bola atau film?',
  'Siapa yang paling rapi menjaga kamarnya?',
  'Siapa yang paling jago bikin suasana ramai?',
  'Siapa yang paling cepat lapar lagi setelah makan?',
  'Siapa yang paling sering bilang "sebentar lagi"?',
  'Siapa yang paling jago kasih nasihat bijak?',
  'Siapa yang paling berani naik wahana ekstrem?',
  'Siapa yang paling sering selfie atau foto-foto?',
  'Siapa yang paling jago main game di keluarga?',
  'Siapa yang paling perhatian sama anggota keluarga?',
];

export function pickPollPrompt(roundIndex: number, seed = 0): string {
  const idx = Math.abs(Math.floor(roundIndex * 7 + seed)) % FAMILY_POLL_PROMPTS.length;
  return FAMILY_POLL_PROMPTS[idx];
}

export interface ProgressiveClueSource {
  question: string;
  options: string[];
  answerIndex: number;
  category: string;
  explanation?: string;
}

export interface ProgressiveClueView {
  stage: 1 | 2 | 3;
  points: number;
  clues: string[];
  maskedAnswer: string;
}

export function maskAnswerText(answer: string, stage: 1 | 2 | 3): string {
  const trimmed = answer.trim();
  if (!trimmed) return '___';
  const chars = [...trimmed];
  const letterIndices = chars
    .map((ch, idx) => (/[A-Za-z0-9À-ÿ]/.test(ch) ? idx : -1))
    .filter((idx) => idx >= 0);

  if (letterIndices.length === 0) return trimmed;

  const revealSet = new Set<number>();
  if (stage >= 2) {
    revealSet.add(letterIndices[0]);
  }
  if (stage >= 3) {
    if (letterIndices.length > 2) {
      revealSet.add(letterIndices[Math.floor(letterIndices.length / 2)]);
      revealSet.add(letterIndices[letterIndices.length - 1]);
    } else if (letterIndices.length === 2) {
      revealSet.add(letterIndices[1]);
    }
  }

  return chars
    .map((ch, idx) => {
      if (!/[A-Za-z0-9À-ÿ]/.test(ch)) return ch;
      if (revealSet.has(idx)) return ch.toUpperCase();
      return '_';
    })
    .join(' ');
}

export function buildProgressiveClues(
  src: ProgressiveClueSource,
  stage: number
): ProgressiveClueView {
  const clampedStage: 1 | 2 | 3 = stage <= 1 ? 1 : stage === 2 ? 2 : 3;
  const answer = src.options[src.answerIndex] ?? '';
  const wordCount = answer.trim().split(/\s+/).filter(Boolean).length || 1;
  const letterCount = answer.replace(/[^A-Za-z0-9À-ÿ]/g, '').length;

  const clue1 = `Kategori: ${src.category} • Jawaban terdiri dari ${wordCount} kata (${letterCount} huruf).`;
  const clue2 = src.question.trim();

  let clue3 = `Huruf awal "${answer.trim().charAt(0).toUpperCase()}"`;
  const cleanExp = (src.explanation ?? '').trim();
  if (cleanExp && !cleanExp.toLowerCase().includes(answer.trim().toLowerCase())) {
    const snippet = cleanExp.length > 90 ? `${cleanExp.slice(0, 87)}...` : cleanExp;
    clue3 = `Petunjuk tambahan: ${snippet}`;
  } else if (src.options.length >= 2) {
    const wrong = src.options.filter((_, i) => i !== src.answerIndex).slice(0, 2);
    clue3 = `Bukan ${wrong.join(' dan bukan ')}.`;
  }

  const allClues = [clue1, clue2, clue3];
  const points = clampedStage === 1 ? 180 : clampedStage === 2 ? 120 : 70;

  return {
    stage: clampedStage,
    points,
    clues: allClues.slice(0, clampedStage),
    maskedAnswer: maskAnswerText(answer, clampedStage),
  };
}

export function computeBombFuseSec(passCount: number): number {
  const base = 18;
  const tightened = base - Math.max(0, Math.floor(passCount)) * 2;
  return Math.max(6, tightened);
}

export function computeBombNextHolder<T extends { id: string; connected?: boolean }>(
  players: T[],
  currentHolderId?: string | null
): T | null {
  const active = players.filter((p) => p.connected !== false);
  const pool = active.length > 0 ? active : players;
  if (pool.length === 0) return null;
  if (pool.length === 1) return pool[0];
  const idx = pool.findIndex((p) => p.id === currentHolderId);
  if (idx < 0) return pool[0];
  return pool[(idx + 1) % pool.length];
}

export type FamilyAiDifficulty = 'mudah' | 'sedang' | 'sulit';

export function computeAiRoundPoints(
  difficulty: FamilyAiDifficulty,
  roundIndex: number,
  maxRoundPts = 100
): number {
  const safeMax = Math.max(20, maxRoundPts);
  const wave = (Math.abs(Math.floor(roundIndex)) % 3) * 0.08;
  if (difficulty === 'mudah') return Math.round(safeMax * (0.4 + wave));
  if (difficulty === 'sulit') return Math.round(safeMax * (0.85 + Math.min(0.15, wave)));
  return Math.round(safeMax * (0.62 + wave));
}

export function computeWagerOutcome(
  currentScore: number,
  wager: number,
  isCorrect: boolean
): number {
  const safeScore = Math.max(0, Math.round(currentScore));
  const safeWager = Math.max(0, Math.min(Math.round(wager), safeScore));
  return isCorrect ? safeScore + safeWager : Math.max(0, safeScore - safeWager);
}

export function clampWager(wager: number, currentScore: number): number {
  const max = Math.max(0, Math.floor(currentScore));
  if (!Number.isFinite(wager)) return 0;
  return Math.max(0, Math.min(Math.floor(wager), max));
}

export interface PollVoteTallyRow {
  playerId: string;
  displayName: string;
  avatarId: string;
  uid?: string;
  photoUrl?: string;
  votes: number;
  pct: number;
}

export function tallyPollVotes<
  P extends {
    id: string;
    displayName: string;
    avatarId: string;
    uid?: string;
    photoUrl?: string;
  },
  A extends { roundIndex: number; typedText?: string }
>(answers: A[], roundIndex: number, players: P[]): PollVoteTallyRow[] {
  const counts = new Map<string, number>();
  for (const p of players) counts.set(p.id, 0);

  let total = 0;
  for (const a of answers) {
    if (a.roundIndex !== roundIndex) continue;
    const targetId = (a.typedText ?? '').trim();
    if (!targetId || !counts.has(targetId)) continue;
    counts.set(targetId, (counts.get(targetId) ?? 0) + 1);
    total += 1;
  }

  return players
    .map((p) => {
      const votes = counts.get(p.id) ?? 0;
      return {
        playerId: p.id,
        displayName: p.displayName,
        avatarId: p.avatarId,
        uid: p.uid,
        photoUrl: p.photoUrl,
        votes,
        pct: total > 0 ? Math.round((votes / total) * 100) : 0,
      };
    })
    .sort((a, b) => b.votes - a.votes || a.displayName.localeCompare(b.displayName));
}

export function detectLeaderComeback<
  P extends { id: string; displayName: string; score: number }
>(prevLeaderId: string | null, sortedPlayers: P[]): P | null {
  if (!prevLeaderId || sortedPlayers.length < 2) return null;
  const top = sortedPlayers[0];
  if (!top || top.score <= 0) return null;
  if (top.id === prevLeaderId) return null;
  if (top.score === sortedPlayers[1].score) return null;
  return top;
}

export function generateHostPin(seed?: number): string {
  const val =
    typeof seed === 'number' && Number.isFinite(seed)
      ? Math.floor(Math.abs(Math.sin(seed * 91.7) * 9000)) % 9000
      : Math.floor(Math.random() * 9000);
  return String(1000 + val);
}

export function verifyHostPin(roomPin: string | undefined, inputPin: string): boolean {
  const a = (roomPin ?? '').replace(/\D/g, '');
  const b = inputPin.replace(/\D/g, '');
  return a.length === 4 && b.length === 4 && a === b;
}

// ── Custom Family Deck (localStorage + compact Firestore payload) ──

export const FAMILY_CUSTOM_DECKS_STORAGE_KEY = 'hah_family_custom_decks_v1';
export const MAX_CUSTOM_QUESTIONS_PER_ROOM = 15;

export interface FamilyCustomQuestion {
  id: string;
  question: string;
  options: [string, string, string, string];
  answerIndex: 0 | 1 | 2 | 3;
  category: string;
  explanation?: string;
}

export function sanitizeCustomQuestion(
  raw: Partial<FamilyCustomQuestion>,
  index = 0
): FamilyCustomQuestion | null {
  const question = (raw.question ?? '').trim().slice(0, 160);
  if (question.length < 3) return null;
  const opts = Array.isArray(raw.options) ? raw.options : [];
  const cleanedOpts = [0, 1, 2, 3].map((i) =>
    String(opts[i] ?? '').trim().slice(0, 60)
  ) as [string, string, string, string];
  if (cleanedOpts.some((o) => o.length === 0)) return null;
  const idxNum = Number(raw.answerIndex);
  const answerIndex: 0 | 1 | 2 | 3 =
    idxNum === 1 ? 1 : idxNum === 2 ? 2 : idxNum === 3 ? 3 : 0;
  const idRaw = String(raw.id ?? `famc_${Date.now()}_${index}`).replace(
    /[^A-Za-z0-9_-]/g,
    ''
  );
  const id = idRaw.startsWith('famc_') ? idRaw.slice(0, 40) : `famc_${idRaw.slice(0, 32)}`;
  const category = (raw.category ?? 'Keluarga').trim().slice(0, 32) || 'Keluarga';
  const explanation = (raw.explanation ?? '').trim().slice(0, 140) || undefined;
  return {
    id,
    question,
    options: cleanedOpts,
    answerIndex,
    category,
    ...(explanation ? { explanation } : {}),
  };
}

export function loadCustomDecks(): FamilyCustomQuestion[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(FAMILY_CUSTOM_DECKS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .map((item, idx) => sanitizeCustomQuestion(item, idx))
      .filter((x): x is FamilyCustomQuestion => x !== null)
      .slice(0, MAX_CUSTOM_QUESTIONS_PER_ROOM);
  } catch {
    return [];
  }
}

export function saveCustomDecks(items: FamilyCustomQuestion[]): void {
  if (typeof window === 'undefined') return;
  try {
    const clean = items
      .map((item, idx) => sanitizeCustomQuestion(item, idx))
      .filter((x): x is FamilyCustomQuestion => x !== null)
      .slice(0, MAX_CUSTOM_QUESTIONS_PER_ROOM);
    window.localStorage.setItem(FAMILY_CUSTOM_DECKS_STORAGE_KEY, JSON.stringify(clean));
  } catch {
    // Ignore quota errors.
  }
}

export function customQuestionToBankItem(cq: FamilyCustomQuestion) {
  return {
    id: cq.id,
    category: cq.category,
    question: cq.question,
    options: [...cq.options] as [string, string, string, string],
    correctIndex: cq.answerIndex,
    explanation: cq.explanation || 'Soal buatan keluarga sendiri!',
    difficulty: 'mudah' as const,
  };
}

export function createPollQuestionItem(roundIndex: number, prompt: string) {
  return {
    id: `poll_${roundIndex}`,
    category: 'umum' as const,
    question: prompt,
    options: ['Pilih Anggota', 'Keluarga', 'di Layar', 'HP Kamu'] as [
      string,
      string,
      string,
      string
    ],
    correctIndex: 0 as const,
    explanation: 'Hasil voting anggota keluarga yang paling banyak dipilih!',
    difficulty: 'mudah' as const,
  };
}
