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
  const activeAll = pool.filter((c) => c.active !== false && /^[a-z]{2}$/i.test(c.iso));
  if (activeAll.length === 0) return [];

  const exactFiltered = filterCountries(activeAll, config.region, config.difficulty);
  const continentPool = filterCountries(activeAll, config.region, 'semua');

  // Build ordered unique country list up to config.count:
  // 1) exact region + difficulty, 2) backfill from same continent, 3) do not duplicate countries
  const chosen: WorldCountry[] = [];
  const usedIso = new Set<string>();
  const addFrom = (source: WorldCountry[]) => {
    for (const c of shuffleWithRng(source)) {
      if (chosen.length >= config.count) break;
      const key = c.iso.toLowerCase();
      if (!usedIso.has(key)) {
        usedIso.add(key);
        chosen.push(c);
      }
    }
  };

  addFrom(exactFiltered);
  if (chosen.length < config.count) {
    addFrom(continentPool);
  }
  if (chosen.length < config.count && config.region === 'semua') {
    addFrom(activeAll);
  }

  return chosen.map((country, idx) => {
    const iso = country.iso.toLowerCase();
    const isFlagMode =
      config.kind === 'flag' ? true : config.kind === 'capital' ? false : idx % 2 === 0;

    const getLabel = (c: WorldCountry) => (isFlagMode ? c.name : c.capital).trim();
    const correctLabel = getLabel(country);

    // Prefer distractors from same continent when available, guaranteeing 4 distinct option labels
    const sameContinent = activeAll.filter(
      (c) => c.iso.toLowerCase() !== iso && c.continent === country.continent
    );
    const otherContinent = activeAll.filter(
      (c) => c.iso.toLowerCase() !== iso && c.continent !== country.continent
    );

    const distractors: WorldCountry[] = [];
    const usedLabels = new Set<string>([correctLabel.toLowerCase()]);

    const pickDistractors = (source: WorldCountry[]) => {
      for (const candidate of shuffleWithRng(source)) {
        if (distractors.length >= 3) break;
        const lbl = getLabel(candidate).toLowerCase();
        if (lbl && !usedLabels.has(lbl)) {
          usedLabels.add(lbl);
          distractors.push(candidate);
        }
      }
    };

    pickDistractors(sameContinent);
    if (distractors.length < 3) {
      pickDistractors(otherContinent);
    }

    const rawOptions = shuffleWithRng([country, ...distractors]);
    const correctIndex = rawOptions.findIndex((c) => c.iso.toLowerCase() === iso) as 0 | 1 | 2 | 3;

    const timeLimit = country.difficulty === 'mudah' ? 12 : country.difficulty === 'sedang' ? 14 : 16;

    if (isFlagMode) {
      return {
        id: `world-flag-${iso}-${idx}`,
        question: 'Bendera negara manakah ini?',
        options: rawOptions.map((c) => c.name) as [string, string, string, string],
        correctIndex,
        explanation: `${country.name} (${country.continent}) — Ibu kota: ${country.capital}. ${country.fact}`,
        category: 'sejarah',
        difficulty: country.difficulty,
        timeLimit,
        flagIso: iso,
        tags: ['world', 'flag', country.continent],
      };
    }

    return {
      id: `world-cap-${iso}-${idx}`,
      question: `Apa ibu kota negara ${country.name}?`,
      options: rawOptions.map((c) => c.capital) as [string, string, string, string],
      correctIndex,
      explanation: `Ibu kota ${country.name} (${country.continent}) adalah ${country.capital}. ${country.fact}`,
      category: 'sejarah',
      difficulty: country.difficulty,
      timeLimit,
      flagIso: iso,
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
