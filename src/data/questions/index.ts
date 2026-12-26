import { Question } from '../../types';
import { LOGIKA_ABSURD_QUESTIONS } from './logikaAbsurd';
import { BUDAYA_MEME_QUESTIONS } from './budayaMeme';
import { OBSERVASI_REFLEKS_QUESTIONS } from './observasiRefleks';
import { UMUM_KATA_QUESTIONS } from './umumKata';
import { BONUS_PACK_QUESTIONS } from './bonusPack';
import { PACK_UMUM_150 } from './packUmum150';
import { PACK_LOGIKA_150 } from './packLogika150';
import { PACK_BUDAYA_120 } from './packBudaya120';
import { PACK_MEME_100 } from './packMeme100';
import { PACK_KATA_100 } from './packKata100';
import { PACK_SAINS_100 } from './packSains100';
import { PACK_SEJARAH_100 } from './packSejarah100';
import { PACK_MATEMATIKA_80 } from './packMatematika80';
import { PACK_OBSERVASI_50 } from './packObservasi50';
import { PACK_RANDOM_50 } from './packRandom50';
import { buildMassive5000Pack } from './massive5000';
import { buildMassive8000Pack } from './massive8000';
import { buildMassive16000Pack } from './massive16000';
import { normalizePrompt } from './massive5000/utils';

const BASE_QUESTIONS: Question[] = [
  ...LOGIKA_ABSURD_QUESTIONS,
  ...BUDAYA_MEME_QUESTIONS,
  ...OBSERVASI_REFLEKS_QUESTIONS,
  ...UMUM_KATA_QUESTIONS,
  ...BONUS_PACK_QUESTIONS,
  ...PACK_UMUM_150,
  ...PACK_LOGIKA_150,
  ...PACK_BUDAYA_120,
  ...PACK_MEME_100,
  ...PACK_KATA_100,
  ...PACK_SAINS_100,
  ...PACK_SEJARAH_100,
  ...PACK_MATEMATIKA_80,
  ...PACK_OBSERVASI_50,
  ...PACK_RANDOM_50,
];

const BASE_PROMPT_KEYS = new Set(BASE_QUESTIONS.map((q) => normalizePrompt(q.question)));

export const MASSIVE_5000_QUESTIONS: Question[] = buildMassive5000Pack(BASE_PROMPT_KEYS);

const EXISTING_PROMPT_KEYS = new Set([
  ...BASE_PROMPT_KEYS,
  ...MASSIVE_5000_QUESTIONS.map((q) => normalizePrompt(q.question)),
]);
const EXISTING_IDS = new Set([
  ...BASE_QUESTIONS.map((q) => q.id),
  ...MASSIVE_5000_QUESTIONS.map((q) => q.id),
]);

export const MASSIVE_8000_QUESTIONS: Question[] = buildMassive8000Pack(
  EXISTING_PROMPT_KEYS,
  EXISTING_IDS
);

for (const q of MASSIVE_8000_QUESTIONS) {
  EXISTING_PROMPT_KEYS.add(normalizePrompt(q.question));
  EXISTING_IDS.add(q.id);
}

export const MASSIVE_16000_QUESTIONS: Question[] = buildMassive16000Pack(
  EXISTING_PROMPT_KEYS,
  EXISTING_IDS
);

export const LOCAL_QUESTIONS: Question[] = [
  ...BASE_QUESTIONS,
  ...MASSIVE_5000_QUESTIONS,
  ...MASSIVE_8000_QUESTIONS,
  ...MASSIVE_16000_QUESTIONS,
];
