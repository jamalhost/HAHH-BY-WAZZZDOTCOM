import { Difficulty, Question, WorldContinent, WorldCountry, WorldSessionConfig } from '../types';
import { shuffleWithRng } from './engine';

export function filterCountries(
  pool: WorldCountry[],
  region: WorldContinent | 'semua',
  difficulty: Difficulty | 'semua'
): WorldCountry[] {
  let list = pool.filter((c) => c.active !== false);
  if (region !== 'semua') {
    list = list.filter((c) => c.continent === region);
  }
  if (difficulty !== 'semua') {
    list = list.filter((c) => c.difficulty === difficulty);
  }
  return list;
}

export function buildWorldChallengeQuestions(
  pool: WorldCountry[],
  config: WorldSessionConfig
): Question[] {
  const activeAll = pool.filter((c) => c.active !== false);
  const filtered = filterCountries(activeAll, config.region, config.difficulty);
  // Fall back to continent-only if difficulty slice is smaller than requested count
  const candidates =
    filtered.length >= Math.min(config.count, 5)
      ? filtered
      : filterCountries(activeAll, config.region, 'semua');

  const chosen = shuffleWithRng(candidates).slice(0, Math.min(config.count, candidates.length));

  return chosen.map((country, idx) => {
    const isFlagMode =
      config.kind === 'flag' ? true : config.kind === 'capital' ? false : idx % 2 === 0;

    // Prefer distractors from same continent when available for fairer gameplay
    const sameContinent = activeAll.filter(
      (c) => c.iso !== country.iso && c.continent === country.continent
    );
    const distractorPool =
      sameContinent.length >= 3
        ? sameContinent
        : activeAll.filter((c) => c.iso !== country.iso);

    const distractors = shuffleWithRng(distractorPool).slice(0, 3);
    const rawOptions = shuffleWithRng([country, ...distractors]);
    const correctIndex = rawOptions.findIndex((c) => c.iso === country.iso) as 0 | 1 | 2 | 3;

    const timeLimit = country.difficulty === 'mudah' ? 12 : country.difficulty === 'sedang' ? 14 : 16;

    if (isFlagMode) {
      return {
        id: `world-flag-${country.iso}-${idx}`,
        question: 'Bendera negara manakah ini?',
        options: rawOptions.map((c) => c.name) as [string, string, string, string],
        correctIndex,
        explanation: `${country.name} (${country.continent}) — Ibu kota: ${country.capital}. ${country.fact}`,
        category: 'sejarah',
        difficulty: country.difficulty,
        timeLimit,
        flagIso: country.iso,
        tags: ['world', 'flag', country.continent],
      };
    }

    return {
      id: `world-cap-${country.iso}-${idx}`,
      question: `Apa ibu kota negara ${country.name}?`,
      options: rawOptions.map((c) => c.capital) as [string, string, string, string],
      correctIndex,
      explanation: `Ibu kota ${country.name} (${country.continent}) adalah ${country.capital}. ${country.fact}`,
      category: 'sejarah',
      difficulty: country.difficulty,
      timeLimit,
      flagIso: country.iso,
      tags: ['world', 'capital', country.continent],
    };
  });
}

export function validateCountryRecord(raw: unknown): { country?: WorldCountry; error?: string } {
  if (!raw || typeof raw !== 'object') return { error: 'Objek negara tidak valid.' };
  const obj = raw as Record<string, unknown>;
  const iso = typeof obj.iso === 'string' ? obj.iso.trim().toLowerCase() : '';
  const name = typeof obj.name === 'string' ? obj.name.trim() : '';
  const capital = typeof obj.capital === 'string' ? obj.capital.trim() : '';
  const continent = obj.continent as WorldContinent;
  const validContinents: WorldContinent[] = [
    'Asia',
    'Eropa',
    'Afrika',
    'Amerika Utara',
    'Amerika Selatan',
    'Oseania',
  ];
  const validDiffs: Difficulty[] = ['mudah', 'sedang', 'sulit'];
  const difficulty = (validDiffs.includes(obj.difficulty as Difficulty)
    ? obj.difficulty
    : 'sedang') as Difficulty;

  if (!/^[a-z]{2}$/.test(iso)) return { error: `Kode ISO "${iso}" harus 2 huruf (mis. id, jp).` };
  if (name.length < 2) return { error: `Nama negara (${iso}) terlalu pendek.` };
  if (capital.length < 2) return { error: `Ibu kota (${iso}) tidak valid.` };
  if (!validContinents.includes(continent)) {
    return { error: `Benua (${iso}) harus salah satu dari: ${validContinents.join(', ')}.` };
  }

  return {
    country: {
      iso,
      name: name.slice(0, 64),
      nameEn: typeof obj.nameEn === 'string' && obj.nameEn.trim() ? obj.nameEn.trim().slice(0, 64) : name.slice(0, 64),
      capital: capital.slice(0, 64),
      continent,
      difficulty,
      fact: typeof obj.fact === 'string' && obj.fact.trim() ? obj.fact.trim().slice(0, 220) : `Negara di kawasan ${continent}.`,
      specialStatus: Boolean(obj.specialStatus),
      active: obj.active !== false,
    },
  };
}
