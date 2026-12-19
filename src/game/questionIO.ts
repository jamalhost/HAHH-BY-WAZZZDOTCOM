import { CategoryId, Difficulty, Question } from '../types';

const VALID_CATEGORIES = new Set<CategoryId>([
  'logika',
  'absurd',
  'budaya',
  'meme',
  'observasi',
  'refleks',
  'umum',
  'kata',
  'sains',
  'sejarah',
  'matematika',
  'random',
]);

const VALID_DIFFICULTIES = new Set<Difficulty>(['mudah', 'sedang', 'sulit']);
const SAFE_ID_REGEX = /^[a-zA-Z0-9_-]{1,64}$/;

export interface QuestionImportResult {
  valid: Question[];
  errors: Array<{ index: number; message: string }>;
}

export function validateImportedQuestion(
  raw: unknown,
  index: number
): { question?: Question; error?: string } {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return { error: `Baris ${index + 1}: Format harus berupa objek JSON/CSV.` };
  }

  const obj = raw as Record<string, unknown>;
  const text = typeof obj.question === 'string' ? obj.question.trim() : '';
  if (text.length < 5 || text.length > 320) {
    return { error: `Baris ${index + 1}: Pertanyaan harus 5–320 karakter.` };
  }

  if (!Array.isArray(obj.options) || obj.options.length !== 4) {
    return { error: `Baris ${index + 1}: Opsi jawaban harus tepat 4 pilihan.` };
  }
  const options = obj.options.map((item) => (typeof item === 'string' ? item.trim() : ''));
  if (options.some((o) => o.length < 1 || o.length > 140)) {
    return { error: `Baris ${index + 1}: Setiap opsi harus 1–140 karakter.` };
  }

  const correctIndex = Number(obj.correctIndex);
  if (!Number.isInteger(correctIndex) || correctIndex < 0 || correctIndex > 3) {
    return { error: `Baris ${index + 1}: correctIndex harus angka 0, 1, 2, atau 3.` };
  }

  const explanation = typeof obj.explanation === 'string' ? obj.explanation.trim() : '';
  if (explanation.length < 3 || explanation.length > 360) {
    return { error: `Baris ${index + 1}: Penjelasan harus 3–360 karakter.` };
  }

  const category = typeof obj.category === 'string' ? obj.category.trim().toLowerCase() : '';
  if (!VALID_CATEGORIES.has(category as CategoryId)) {
    return {
      error: `Baris ${index + 1}: Kategori "${category}" tidak valid.`,
    };
  }

  const difficulty = typeof obj.difficulty === 'string' ? obj.difficulty.trim().toLowerCase() : '';
  if (!VALID_DIFFICULTIES.has(difficulty as Difficulty)) {
    return {
      error: `Baris ${index + 1}: Tingkat kesulitan "${difficulty}" tidak valid (mudah, sedang, sulit).`,
    };
  }

  const timeLimitRaw = obj.timeLimit === undefined ? 12 : Number(obj.timeLimit);
  if (!Number.isFinite(timeLimitRaw) || timeLimitRaw < 5 || timeLimitRaw > 30) {
    return { error: `Baris ${index + 1}: timeLimit harus angka 5–30 detik.` };
  }

  const rawId = typeof obj.id === 'string' ? obj.id.trim() : '';
  const safeId = rawId && SAFE_ID_REGEX.test(rawId) ? rawId : `imp-${Date.now()}-${index}`;

  return {
    question: {
      id: safeId,
      question: text,
      options: options as [string, string, string, string],
      correctIndex: correctIndex as 0 | 1 | 2 | 3,
      explanation,
      category: category as CategoryId,
      difficulty: difficulty as Difficulty,
      timeLimit: Math.round(timeLimitRaw),
      isTrap: Boolean(obj.isTrap),
      active: obj.active !== false,
    },
  };
}

export function parseQuestionImportJson(jsonText: string): QuestionImportResult {
  const trimmed = jsonText.trim();
  if (!trimmed) {
    return { valid: [], errors: [{ index: 0, message: 'Tempel atau pilih file JSON terlebih dahulu.' }] };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(trimmed);
  } catch {
    return { valid: [], errors: [{ index: 0, message: 'Format JSON tidak valid. Periksa koma dan tanda kutip.' }] };
  }

  const list = Array.isArray(parsed)
    ? parsed
    : parsed && typeof parsed === 'object' && Array.isArray((parsed as { questions?: unknown }).questions)
      ? (parsed as { questions: unknown[] }).questions
      : null;

  if (!list) {
    return {
      valid: [],
      errors: [{ index: 0, message: 'JSON harus berupa array soal [...] atau objek { "questions": [...] }.' }],
    };
  }

  if (list.length === 0) {
    return { valid: [], errors: [{ index: 0, message: 'Daftar soal di JSON masih kosong.' }] };
  }

  if (list.length > 100) {
    return { valid: [], errors: [{ index: 0, message: 'Maksimal 100 soal per sekali impor.' }] };
  }

  const valid: Question[] = [];
  const errors: Array<{ index: number; message: string }> = [];

  list.forEach((item, idx) => {
    const res = validateImportedQuestion(item, idx);
    if (res.question) valid.push(res.question);
    else if (res.error) errors.push({ index: idx, message: res.error });
  });

  return { valid, errors };
}

/** Simple CSV parser supporting quoted fields */
function parseCsvLine(line: string): string[] {
  const out: string[] = [];
  let cur = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        cur += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === ',' && !inQuotes) {
      out.push(cur.trim());
      cur = '';
    } else {
      cur += ch;
    }
  }
  out.push(cur.trim());
  return out;
}

export function parseQuestionImportCsv(csvText: string): QuestionImportResult {
  const lines = csvText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length < 2) {
    return {
      valid: [],
      errors: [{ index: 0, message: 'CSV harus memiliki baris header dan minimal 1 baris data.' }],
    };
  }
  const header = parseCsvLine(lines[0]).map((h) => h.toLowerCase());
  const dataLines = lines.slice(1, 101);
  const valid: Question[] = [];
  const errors: Array<{ index: number; message: string }> = [];

  dataLines.forEach((line, idx) => {
    const cols = parseCsvLine(line);
    const get = (key: string) => {
      const i = header.indexOf(key);
      return i >= 0 ? cols[i] ?? '' : '';
    };
    const raw = {
      id: get('id'),
      question: get('question'),
      options: [get('optiona'), get('optionb'), get('optionc'), get('optiond')],
      correctIndex: Number(get('correctindex')),
      explanation: get('explanation'),
      category: get('category'),
      difficulty: get('difficulty'),
      timeLimit: get('timelimit') ? Number(get('timelimit')) : 12,
      isTrap: get('istrap').toLowerCase() === 'true',
      active: get('active').toLowerCase() !== 'false',
    };
    const res = validateImportedQuestion(raw, idx);
    if (res.question) valid.push(res.question);
    else if (res.error) errors.push({ index: idx, message: res.error });
  });

  return { valid, errors };
}

export function serializeQuestionsForExport(questions: Question[]): string {
  const cleaned = questions.map((q) => ({
    id: q.id,
    question: q.question,
    options: q.options,
    correctIndex: q.correctIndex,
    explanation: q.explanation,
    category: q.category,
    difficulty: q.difficulty,
    timeLimit: q.timeLimit,
    isTrap: Boolean(q.isTrap),
    active: q.active !== false,
  }));
  return JSON.stringify(cleaned, null, 2);
}

export function serializeQuestionsToCsv(questions: Question[]): string {
  const esc = (v: string | number | boolean) => `"${String(v).replace(/"/g, '""')}"`;
  const header = 'id,question,optionA,optionB,optionC,optionD,correctIndex,explanation,category,difficulty,timeLimit,isTrap,active';
  const rows = questions.map((q) =>
    [
      esc(q.id),
      esc(q.question),
      esc(q.options[0]),
      esc(q.options[1]),
      esc(q.options[2]),
      esc(q.options[3]),
      q.correctIndex,
      esc(q.explanation),
      esc(q.category),
      esc(q.difficulty),
      q.timeLimit,
      Boolean(q.isTrap),
      q.active !== false,
    ].join(',')
  );
  return [header, ...rows].join('\n');
}

export function buildSampleImportTemplate(): string {
  const sample: Question[] = [
    {
      id: 'contoh-01',
      question: 'Kalau lampu mati saat lagi main game, hal pertama yang dilakukan biasanya?',
      options: ['Cek kuota & baterai HP', 'Langsung tidur pulas', 'Menghitung bintang', 'Cuci piring'],
      correctIndex: 0,
      explanation: 'Refleks utama Gen Z saat listrik padam adalah memastikan HP masih penuh!',
      category: 'budaya',
      difficulty: 'mudah',
      timeLimit: 12,
      isTrap: false,
      active: true,
    },
  ];
  return JSON.stringify(sample, null, 2);
}
