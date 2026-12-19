import { Question } from '../../types';
import { LOGIKA_ABSURD_QUESTIONS } from './logikaAbsurd';
import { BUDAYA_MEME_QUESTIONS } from './budayaMeme';
import { OBSERVASI_REFLEKS_QUESTIONS } from './observasiRefleks';
import { UMUM_KATA_QUESTIONS } from './umumKata';

export const LOCAL_QUESTIONS: Question[] = [
  ...LOGIKA_ABSURD_QUESTIONS,
  ...BUDAYA_MEME_QUESTIONS,
  ...OBSERVASI_REFLEKS_QUESTIONS,
  ...UMUM_KATA_QUESTIONS,
];
