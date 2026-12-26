import { Question } from '../../../types';
import { normalizePrompt } from '../massive5000/utils';
import { generateMathMasterQuestions } from './mathMasterGen';
import { generateScienceTechQuestions } from './scienceTechGen';
import { generateLogicBrainQuestions } from './logicBrainGen';
import { generateEnglishProQuestions } from './englishProGen';
import { generateIndoWorldCultureQuestions } from './indoWorldCultureGen';
import { generateWordAbsurdMemeQuestions } from './wordAbsurdMemeGen';
import { generateBonusExpansionQuestions } from './bonusExpansionGen';

export function buildMassive16000Pack(
  existingPrompts: Set<string>,
  existingIds: Set<string>
): Question[] {
  const raw = [
    ...generateMathMasterQuestions(),
    ...generateScienceTechQuestions(),
    ...generateLogicBrainQuestions(),
    ...generateEnglishProQuestions(),
    ...generateIndoWorldCultureQuestions(),
    ...generateWordAbsurdMemeQuestions(),
    ...generateBonusExpansionQuestions(),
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
