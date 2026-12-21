import { Question } from '../../../types';
import { makeQuestion, makeRng, normalizePrompt, numericDistractors } from './utils';

const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';

export function generateObsQuestions(): Question[] {
  const rng = makeRng(20250707);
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

  // 1. Exact digit counting inside random-looking codes (150)
  for (let i = 0; i < 150; i += 1) {
    const target = String(1 + (i % 9));
    let code = '';
    for (let j = 0; j < 14; j += 1) {
      const r = rng();
      if (r < 0.34) {
        code += target;
      } else {
        code += String(Math.floor(rng() * 10));
      }
    }
    const count = code.split('').filter((c) => c === target).length;
    push(
      makeQuestion(
        `m5k-obs-cnt-${idx}`,
        'observasi',
        'mudah',
        `Hitung teliti: berapa kali angka "${target}" muncul pada deret ${code}?`,
        `${count} kali`,
        numericDistractors(count, [1, -1, 2, -2, 3], (n) => `${n} kali`),
        `Pada deret "${code}", angka "${target}" muncul tepat ${count} kali.`,
        rng,
        { timeLimit: 14 }
      )
    );
  }

  // 2. Odd-one-out character visual pattern (120)
  const pairs: Array<[normal: string, odd: string]> = [
    ['8', 'B'], ['O', '0'], ['I', 'l'], ['M', 'W'], ['5', 'S'], ['6', '9'], ['b', 'd'],
    ['p', 'q'], ['m', 'n'], ['E', 'F'], ['C', 'G'], ['K', 'X'], ['P', 'R'], ['U', 'V'],
    ['H', 'N'], ['Z', '2'], ['T', 'Y'], ['A', '4'], ['3', '8'], ['7', '1'],
  ];
  for (let i = 0; i < 120; i += 1) {
    const [normal, odd] = pairs[i % pairs.length];
    const len = 7 + (i % 4);
    const pos = 1 + Math.floor(rng() * (len - 2));
    const seqArr = Array.from({ length: len }, () => normal);
    seqArr[pos] = odd;
    const seqStr = seqArr.join(' ');
    push(
      makeQuestion(
        `m5k-obs-odd-${idx}`,
        'observasi',
        'mudah',
        `Pada urutan "${seqStr}", karakter penyusup berada di urutan ke berapa (mulai dari kiri)?`,
        `Ke-${pos + 1}`,
        numericDistractors(pos + 1, [1, -1, 2, -2, 3], (n) => `Ke-${n}`),
        `Karakter "${odd}" di antara "${normal}" terletak pada posisi ke-${pos + 1}.`,
        rng,
        { timeLimit: 12 }
      )
    );
  }

  // 3. Alphabet positions (26 * 2 = 52)
  for (let i = 0; i < ALPHABET.length; i += 1) {
    const ch = ALPHABET[i];
    const pos = i + 1;
    push(
      makeQuestion(
        `m5k-obs-ap-${idx}`,
        'observasi',
        'mudah',
        `Dalam alfabet Latin (A=1 sampai Z=26), huruf "${ch}" adalah urutan ke berapa?`,
        String(pos),
        numericDistractors(pos, [1, -1, 2, -2, 3, -3]),
        `Huruf "${ch}" berada pada urutan ke-${pos} dalam alfabet.`,
        rng
      )
    );
    const revPos = 26 - i;
    push(
      makeQuestion(
        `m5k-obs-aprev-${idx}`,
        'observasi',
        'sedang',
        `Jika alfabet dibalik (Z=1 sampai A=26), huruf "${ch}" menempati posisi ke berapa?`,
        String(revPos),
        numericDistractors(revPos, [1, -1, 2, -2, 3, -3]),
        `Dalam urutan terbalik (Z→A), "${ch}" berada di posisi ke-${revPos}.`,
        rng
      )
    );
  }

  // 4. Letter shift / Caesar cipher (+1/+2/+3) (78)
  for (let i = 0; i < 78; i += 1) {
    const shift = 1 + (i % 3);
    const baseIdx = i % 22;
    const ch = ALPHABET[baseIdx];
    const ans = ALPHABET[baseIdx + shift];
    push(
      makeQuestion(
        `m5k-obs-shift-${idx}`,
        'observasi',
        'sedang',
        `Jika huruf "${ch}" digeser maju +${shift} posisi di alfabet, menjadi huruf apa?`,
        ans,
        [ALPHABET[(baseIdx + shift + 1) % 26], ALPHABET[(baseIdx + shift + 25) % 26], ALPHABET[(baseIdx + shift + 2) % 26]],
        `${ch} (${baseIdx + 1}) + ${shift} = posisi ${baseIdx + shift + 1}, yaitu huruf "${ans}".`,
        rng
      )
    );
  }

  // 5. Counting specific symbol inside noisy token string (60)
  const symbols = ['#', '@', '$', '&', '*', '%'];
  for (let i = 0; i < 60; i += 1) {
    const target = symbols[i % symbols.length];
    let str = '';
    for (let j = 0; j < 12; j += 1) {
      str += rng() < 0.35 ? target : symbols[Math.floor(rng() * symbols.length)];
    }
    const count = str.split('').filter((c) => c === target).length;
    push(
      makeQuestion(
        `m5k-obs-sym-${idx}`,
        'observasi',
        'sedang',
        `Berapa jumlah simbol "${target}" pada pola "${str}"?`,
        String(count),
        numericDistractors(count, [1, -1, 2, -2, 3]),
        `Terdapat tepat ${count} simbol "${target}" dalam "${str}".`,
        rng,
        { timeLimit: 13 }
      )
    );
  }

  return out;
}
