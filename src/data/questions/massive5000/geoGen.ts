import { Question } from '../../../types';
import { WORLD_CONTINENTS, WORLD_COUNTRIES } from '../../worldCountries';
import { makeQuestion, makeRng, normalizePrompt } from './utils';

export function generateGeoQuestions(): Question[] {
  const rng = makeRng(20250202);
  const out: Question[] = [];
  const seen = new Set<string>();
  let idx = 1;

  const push = (q: Question | null) => {
    if (!q) return;
    const key = normalizePrompt(q.question);
    if (seen.has(key)) return;
    seen.add(key);
    out.push(q);
    idx += 1;
  };

  const byContinent = new Map<string, typeof WORLD_COUNTRIES>();
  for (const c of WORLD_COUNTRIES) {
    const arr = byContinent.get(c.continent) ?? [];
    arr.push(c);
    byContinent.set(c.continent, arr);
  }

  const pickOtherCapitals = (targetIso: string, continent: string): string[] => {
    const same = (byContinent.get(continent) ?? []).filter((x) => x.iso !== targetIso);
    const pool = same.length >= 6 ? same : WORLD_COUNTRIES.filter((x) => x.iso !== targetIso);
    const res: string[] = [];
    const offset = Math.floor(rng() * pool.length);
    for (let i = 0; i < pool.length && res.length < 6; i += 1) {
      const c = pool[(offset + i * 3) % pool.length];
      if (c.capital) res.push(c.capital);
    }
    return res;
  };

  const pickOtherCountries = (targetIso: string, continent: string): string[] => {
    const same = (byContinent.get(continent) ?? []).filter((x) => x.iso !== targetIso);
    const pool = same.length >= 6 ? same : WORLD_COUNTRIES.filter((x) => x.iso !== targetIso);
    const res: string[] = [];
    const offset = Math.floor(rng() * pool.length);
    for (let i = 0; i < pool.length && res.length < 6; i += 1) {
      res.push(pool[(offset + i * 5) % pool.length].name);
    }
    return res;
  };

  const pickOtherEnglishNames = (targetIso: string): string[] => {
    const pool = WORLD_COUNTRIES.filter((x) => x.iso !== targetIso);
    const res: string[] = [];
    const offset = Math.floor(rng() * pool.length);
    for (let i = 0; i < pool.length && res.length < 6; i += 1) {
      res.push(pool[(offset + i * 7) % pool.length].nameEn);
    }
    return res;
  };

  for (const c of WORLD_COUNTRIES) {
    // 1. Capital of country
    if (c.capital && c.capital.toLowerCase() !== c.name.toLowerCase()) {
      push(
        makeQuestion(
          `m5k-geo-cap-${idx}`,
          'sejarah',
          c.difficulty,
          `Apa ibu kota resmi negara ${c.name}?`,
          c.capital,
          pickOtherCapitals(c.iso, c.continent),
          `${c.capital} adalah ibu kota ${c.name} (${c.continent}). ${c.fact}`,
          rng
        )
      );
    }

    // 2. Country from capital
    if (c.capital && c.capital.toLowerCase() !== c.name.toLowerCase()) {
      push(
        makeQuestion(
          `m5k-geo-rev-${idx}`,
          'sejarah',
          c.difficulty,
          `${c.capital} adalah ibu kota dari negara mana?`,
          c.name,
          pickOtherCountries(c.iso, c.continent),
          `${c.capital} merupakan ibu kota negara ${c.name} di kawasan ${c.continent}.`,
          rng
        )
      );
    }

    // 3. Continent of country
    push(
      makeQuestion(
        `m5k-geo-cont-${idx}`,
        'sejarah',
        c.difficulty === 'sulit' ? 'sedang' : 'mudah',
        `Negara ${c.name} terletak di benua atau kawasan mana?`,
        c.continent,
        WORLD_CONTINENTS.filter((ct) => ct !== c.continent),
        `${c.name} berada di kawasan ${c.continent} dengan ibu kota ${c.capital}.`,
        rng
      )
    );

    // 4. Fact / clue about country (skip clues containing the country's own name)
    const lowerFact = c.fact.toLowerCase();
    if (
      c.fact.length >= 28 &&
      !lowerFact.includes(c.name.toLowerCase()) &&
      !lowerFact.includes(c.nameEn.toLowerCase()) &&
      !lowerFact.includes(c.capital.toLowerCase())
    ) {
      push(
        makeQuestion(
          `m5k-geo-fact-${idx}`,
          'sejarah',
          'sedang',
          `Negara manakah yang cocok dengan fakta ini: "${c.fact}"`,
          c.name,
          pickOtherCountries(c.iso, c.continent),
          `Jawabannya adalah ${c.name} (ibu kota: ${c.capital}, benua: ${c.continent}).`,
          rng
        )
      );
    }

    // 5. English name translation (only when distinct from Indonesian name)
    if (c.nameEn.toLowerCase() !== c.name.toLowerCase()) {
      push(
        makeQuestion(
          `m5k-geo-en-${idx}`,
          'sejarah',
          c.difficulty === 'mudah' ? 'mudah' : 'sedang',
          `Apa nama bahasa Inggris dari negara ${c.name}?`,
          c.nameEn,
          pickOtherEnglishNames(c.iso),
          `Dalam bahasa Inggris, ${c.name} ditulis "${c.nameEn}".`,
          rng
        )
      );
    }
  }

  return out;
}
