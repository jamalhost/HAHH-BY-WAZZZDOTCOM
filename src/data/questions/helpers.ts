import { CategoryId, Difficulty, Question } from '../../types';

export type QuestionTuple = [
  id: string,
  question: string,
  options: [string, string, string, string],
  correctIndex: 0 | 1 | 2 | 3,
  explanation: string,
  difficulty: Difficulty,
  timeLimit?: number,
  isTrap?: boolean,
];

export function expandQuestions(category: CategoryId, rows: QuestionTuple[]): Question[] {
  return rows.map(([id, question, options, correctIndex, explanation, difficulty, timeLimit, isTrap]) => ({
    id,
    question,
    options,
    correctIndex,
    explanation,
    category,
    difficulty,
    timeLimit: timeLimit ?? (difficulty === 'mudah' ? 12 : difficulty === 'sedang' ? 14 : 16),
    isTrap: Boolean(isTrap),
    active: true,
  }));
}
