import { Question } from '../../../types';
import { normalizePrompt } from '../massive5000/utils';
import { generateEnglishQuestions } from './englishGen';
import { generateMathExpandedQuestions } from './mathExpandedGen';
import { generateScienceExpandedQuestions } from './scienceExpandedGen';
import { generateLogicExpandedQuestions } from './logicExpandedGen';
import { generateWordCultureExpandedQuestions } from './wordCultureExpandedGen';

export function buildMassive8000Pack(existingPrompts: Set<string>, existingIds: Set<string>): Question[] {
  const raw = [
    ...generateEnglishQuestions(),
    ...generateMathExpandedQuestions(),
    ...generateScienceExpandedQuestions(),
    ...generateLogicExpandedQuestions(),
    ...generateWordCultureExpandedQuestions(),
  ];

  const seenPrompt = new Set<string>(existingPrompts);
  const seenId = new Set<string>(existingIds);
  const unique: Question[] = [];

  for (const q of raw) {
    const key = normalizePrompt(q.question);
    if (!key || seenPrompt.has(key) || seenId.has(q.id)) continue;
    seenPrompt.add(key);
    seenId.add(q.id);
    unique.push(q);
  }

  return unique;
}
