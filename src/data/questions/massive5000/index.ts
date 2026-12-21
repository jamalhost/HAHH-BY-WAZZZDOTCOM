import { Question } from '../../../types';
import { generateMathQuestions } from './mathGen';
import { generateGeoQuestions } from './geoGen';
import { generateLogicQuestions } from './logicGen';
import { generateScienceQuestions } from './scienceGen';
import { generateWordQuestions } from './wordGen';
import { generateIndoCultureQuestions } from './indoCultureGen';
import { generateObsQuestions } from './obsGen';
import { generateGeneralAbsurdQuestions } from './generalAbsurdGen';
import { normalizePrompt } from './utils';

export function buildMassive5000Pack(existingPrompts: Set<string>): Question[] {
  const raw = [
    ...generateMathQuestions(),
    ...generateGeoQuestions(),
    ...generateLogicQuestions(),
    ...generateScienceQuestions(),
    ...generateWordQuestions(),
    ...generateIndoCultureQuestions(),
    ...generateObsQuestions(),
    ...generateGeneralAbsurdQuestions(),
  ];

  const seenPrompt = new Set<string>(existingPrompts);
  const seenId = new Set<string>();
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
