import { WordFilterEntry } from '../types/social';

export interface FilterResult {
  allowed: boolean;
  censored: boolean;
  action: 'allow' | 'censor' | 'warn' | 'block';
  cleanedText: string;
  reason?: string;
  matchedCategory?: WordFilterEntry['category'];
}

export const DEFAULT_FILTER_WORDS: Array<{
  word: string;
  severity: 'warn' | 'censor' | 'block';
  category: WordFilterEntry['category'];
}> = [
  { word: 'anjing', severity: 'censor', category: 'profanity' },
  { word: 'bangsat', severity: 'censor', category: 'profanity' },
  { word: 'kontol', severity: 'block', category: 'profanity' },
  { word: 'memek', severity: 'block', category: 'profanity' },
  { word: 'ngentot', severity: 'block', category: 'profanity' },
  { word: 'jancok', severity: 'censor', category: 'profanity' },
  { word: 'tolol', severity: 'warn', category: 'harassment' },
  { word: 'goblok', severity: 'warn', category: 'harassment' },
  { word: 'bunuh diri', severity: 'block', category: 'harassment' },
  { word: 'ancaman', severity: 'warn', category: 'harassment' },
  { word: 'kafir', severity: 'warn', category: 'hate' },
  { word: 'judi slot', severity: 'block', category: 'spam' },
  { word: 'gacor maxwin', severity: 'block', category: 'spam' },
];

export type FilterSensitivity = 'low' | 'medium' | 'high';

const LEET_MAP: Record<string, string> = {
  '0': 'o',
  '1': 'i',
  '!': 'i',
  '3': 'e',
  '4': 'a',
  '@': 'a',
  '5': 's',
  '$': 's',
  '7': 't',
  '8': 'b',
};

export function normalizeLeetspeak(input: string): string {
  return input
    .toLowerCase()
    .split('')
    .map((ch) => LEET_MAP[ch] ?? ch)
    .join('')
    .replace(/(.)\1{2,}/g, '$1$1');
}

function escapeRegex(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function maskTerm(term: string): string {
  if (term.length <= 2) return '**';
  return `${term[0]}${'*'.repeat(Math.max(2, term.length - 2))}${term[term.length - 1]}`;
}

export function detectSpamPatterns(text: string): { isSpam: boolean; reason?: string } {
  const trimmed = text.trim();
  if (!trimmed) return { isSpam: true, reason: 'Pesan tidak boleh kosong.' };
  if (trimmed.length > 400) return { isSpam: true, reason: 'Pesan terlalu panjang (maks. 400 karakter).' };

  // Character flood (e.g. aaaaaaaaaaa)
  if (/(.)\1{9,}/i.test(trimmed)) {
    return { isSpam: true, reason: 'Terlalu banyak karakter berulang dalam satu pesan.' };
  }

  // Excessive links
  const urlMatches = trimmed.match(/https?:\/\/[^\s]+/gi) || [];
  if (urlMatches.length >= 2) {
    return { isSpam: true, reason: 'Maksimal 1 tautan per pesan untuk mencegah spam.' };
  }

  // Personal info safeguard (phone numbers or emails in public chat)
  const phonePattern = /(?:\+62|62|0)8[1-9][0-9]{7,10}/;
  if (phonePattern.test(trimmed.replace(/[\s\-]/g, ''))) {
    return { isSpam: true, reason: 'Demi privasi, jangan bagikan nomor HP pribadi di chat publik.' };
  }

  const emailPattern = /[a-zA-Z0-9._%+\-]+@[a-zA-Z0-9.\-]+\.[a-zA-Z]{2,}/;
  if (emailPattern.test(trimmed)) {
    return { isSpam: true, reason: 'Demi privasi, jangan bagikan alamat email di chat publik.' };
  }

  return { isSpam: false };
}

export function evaluateChatMessage(
  rawText: string,
  customRules: Array<Pick<WordFilterEntry, 'word' | 'severity' | 'category' | 'active'>> = [],
  options?: { sensitivity?: FilterSensitivity; checkPii?: boolean }
): FilterResult {
  const sensitivity = options?.sensitivity ?? 'medium';
  const checkPii = options?.checkPii ?? true;
  const trimmed = rawText.trim();

  if (!trimmed) {
    return { allowed: false, censored: false, action: 'block', cleanedText: '', reason: 'Pesan kosong.' };
  }

  if (checkPii) {
    const spamCheck = detectSpamPatterns(trimmed);
    if (spamCheck.isSpam) {
      return {
        allowed: false,
        censored: false,
        action: 'block',
        cleanedText: trimmed,
        reason: spamCheck.reason,
        matchedCategory: spamCheck.reason?.includes('privasi') ? 'pii' : 'spam',
      };
    }
  } else if (trimmed.length > 400 || /(.)\1{11,}/i.test(trimmed)) {
    return {
      allowed: false,
      censored: false,
      action: 'block',
      cleanedText: trimmed,
      reason: 'Pesan melebihi batas panjang atau mengandung spam karakter.',
      matchedCategory: 'spam',
    };
  }

  const rules = [
    ...DEFAULT_FILTER_WORDS.map((w) => ({ ...w, active: true })),
    ...customRules.filter((r) => r.active),
  ];

  const normalized = normalizeLeetspeak(trimmed);
  let cleaned = trimmed;
  let censored = false;
  let warned = false;
  let matchedCategory: WordFilterEntry['category'] | undefined;
  let blockedReason: string | undefined;

  for (const rule of rules) {
    const term = rule.word.trim().toLowerCase();
    if (term.length < 2) continue;

    // Word boundary check avoids false positives inside normal words
    const pattern = new RegExp(`\\b${escapeRegex(term)}\\b`, 'gi');
    const normPattern = new RegExp(`\\b${escapeRegex(normalizeLeetspeak(term))}\\b`, 'gi');

    if (normPattern.test(normalized)) {
      matchedCategory = rule.category;
      const effectiveSeverity =
        sensitivity === 'high' && rule.severity === 'warn'
          ? 'censor'
          : sensitivity === 'low' && rule.severity === 'censor'
            ? 'warn'
            : rule.severity;

      if (effectiveSeverity === 'block') {
        blockedReason = 'Pesan mengandung kata atau konten yang melanggar aturan komunitas HAH?!.';
        break;
      }
      if (effectiveSeverity === 'censor') {
        censored = true;
        cleaned = cleaned.replace(pattern, (m) => maskTerm(m));
        if (cleaned === trimmed) {
          // Handle leetspeak substitution replacement cleanly
          const leetRegex = new RegExp(
            term
              .split('')
              .map((c) => {
                if (c === 'o') return '[o0]';
                if (c === 'i') return '[i1!]';
                if (c === 'e') return '[e3]';
                if (c === 'a') return '[a4@]';
                if (c === 's') return '[s5$]';
                if (c === 't') return '[t7]';
                return escapeRegex(c);
              })
              .join(''),
            'gi'
          );
          cleaned = cleaned.replace(leetRegex, (m) => maskTerm(m));
        }
      } else {
        warned = true;
      }
    }
  }

  if (blockedReason) {
    return {
      allowed: false,
      censored: false,
      action: 'block',
      cleanedText: '',
      reason: blockedReason,
      matchedCategory,
    };
  }

  if (censored) {
    return {
      allowed: true,
      censored: true,
      action: 'censor',
      cleanedText: cleaned,
      reason: 'Sebagian kata disensor otomatis untuk menjaga kenyamanan komunitas.',
      matchedCategory,
    };
  }

  if (warned) {
    return {
      allowed: true,
      censored: false,
      action: 'warn',
      cleanedText: cleaned,
      reason: 'Harap tetap gunakan bahasa yang ramah dan sopan ya!',
      matchedCategory,
    };
  }

  return {
    allowed: true,
    censored: false,
    action: 'allow',
    cleanedText: cleaned,
  };
}

export function checkRateLimit(
  recentTimestampsMs: number[],
  nowMs: number,
  options?: { maxPerWindow?: number; windowMs?: number; minIntervalMs?: number }
): { allowed: boolean; retryAfterSec: number } {
  const maxPerWindow = options?.maxPerWindow ?? 5;
  const windowMs = options?.windowMs ?? 12_000;
  const minIntervalMs = options?.minIntervalMs ?? 1_200;

  const sorted = [...recentTimestampsMs].filter((t) => nowMs - t < windowMs).sort((a, b) => a - b);

  if (sorted.length > 0) {
    const sinceLast = nowMs - sorted[sorted.length - 1];
    if (sinceLast < minIntervalMs) {
      return { allowed: false, retryAfterSec: Math.ceil((minIntervalMs - sinceLast) / 1000) };
    }
  }

  if (sorted.length >= maxPerWindow) {
    const retryMs = windowMs - (nowMs - sorted[0]);
    return { allowed: false, retryAfterSec: Math.max(1, Math.ceil(retryMs / 1000)) };
  }

  return { allowed: true, retryAfterSec: 0 };
}

export function extractRoomInviteCode(text: string): string | null {
  const match = text.match(/#ROOM:([A-Z0-9]{6})/i);
  return match ? match[1].toUpperCase() : null;
}
