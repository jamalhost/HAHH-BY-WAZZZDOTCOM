import { Question } from '../../../types';
import { makeQuestion, makeRng, numericDistractors } from '../massive5000/utils';

const DAYS_ID = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu', 'Minggu'];

export function generateLogicExpandedQuestions(): Question[] {
  const rng = makeRng(20260804);
  const out: Question[] = [];
  let seq = 1;
  const nextId = (p: string) => `m8_lg_${p}_${seq++}`;

  // 1) Alternating / Growing-difference number sequences (~260 unique)
  for (let start = 2; start <= 27; start += 1) {
    for (let step = 2; step <= 11; step += 1) {
      const a = start;
      const b = a + step;
      const c = b + step * 2;
      const d = c + step * 3;
      const ans = d + step * 4;
      const q = makeQuestion(
        nextId('seqg'),
        'logika',
        step <= 5 ? 'sedang' : 'sulit',
        `Tentukan angka berikutnya pada pola: ${a}, ${b}, ${c}, ${d}, ...?`,
        String(ans),
        numericDistractors(ans, [-step, step, -2, 2, step * 2, -4]),
        `Selisih bertambah kelipatan ${step}: +${step}, +${step * 2}, +${step * 3}, +${step * 4} → ${ans}.`,
        rng
      );
      if (q) out.push(q);
    }
  }

  // 2) Two-step multiply-then-add sequence (~200 unique)
  for (let start = 1; start <= 10; start += 1) {
    for (let add = 1; add <= 10; add += 1) {
      const a = start;
      const b = a * 2 + add;
      const c = b * 2 + add;
      const ans = c * 2 + add;
      const q = makeQuestion(
        nextId('seqm'),
        'logika',
        'sulit',
        `Pola angka: ${a}, ${b}, ${c}, ... Berapakah bilangan selanjutnya?`,
        String(ans),
        numericDistractors(ans, [-add, add, -2, 2, 4, -4]),
        `Setiap suku dikali 2 lalu ditambah ${add}: ${c} × 2 + ${add} = ${ans}.`,
        rng
      );
      if (q) out.push(q);
    }
  }

  // 3) Day-of-week forward/backward logic (~220 unique)
  for (let dIdx = 0; dIdx < DAYS_ID.length; dIdx += 1) {
    const offsets = [10, 15, 20, 25, 30, 40, 45, 50, 60, 75, 100, 120, 145, 200, 365];
    for (const off of offsets) {
      const targetIdx = (dIdx + off) % 7;
      const q = makeQuestion(
        nextId('day'),
        'logika',
        off <= 30 ? 'mudah' : 'sedang',
        `Jika hari ini adalah ${DAYS_ID[dIdx]}, hari apakah ${off} hari lagi?`,
        DAYS_ID[targetIdx],
        DAYS_ID.filter((_, i) => i !== targetIdx).sort(() => rng() - 0.5).slice(0, 4),
        `${off} mod 7 = ${off % 7}. Geser ${off % 7} hari dari ${DAYS_ID[dIdx]} → ${DAYS_ID[targetIdx]}.`,
        rng
      );
      if (q) out.push(q);
    }
  }

  // 4) Reverse 24-hour clock addition (~220 unique)
  for (let startH = 0; startH < 24; startH += 2) {
    const deltas = [5, 7, 9, 11, 13, 15, 17, 19, 25, 29, 31, 35, 40, 45, 50, 55, 73, 100];
    for (const dh of deltas) {
      const ans = (startH + dh) % 24;
      const fmt = (h: number) => `${String(h).padStart(2, '0')}:00`;
      const q = makeQuestion(
        nextId('clk'),
        'logika',
        dh <= 20 ? 'mudah' : 'sedang',
        `Sekarang pukul ${fmt(startH)}. Pukul berapakah ${dh} jam kemudian (format 24 jam)?`,
        fmt(ans),
        numericDistractors(ans, [-2, -1, 1, 2, 3, -3]).map((s) => fmt(((Number(s) % 24) + 24) % 24)),
        `(${startH} + ${dh}) mod 24 = ${ans} → pukul ${fmt(ans)}.`,
        rng
      );
      if (q) out.push(q);
    }
  }

  // 5) "Think of a number" reverse algebra (~160 unique)
  const names = ['Rina', 'Budi', 'Sari', 'Dito', 'Fani', 'Andi', 'Lia', 'Eko'];
  for (let x = 5; x <= 24; x += 1) {
    for (let k = 0; k < names.length; k += 1) {
      const name = names[k];
      const mult = (k % 3) + 2; // 2, 3, or 4
      const add = ((k + x) % 9) + 3;
      const res = x * mult + add;
      const q = makeQuestion(
        nextId('rev'),
        'logika',
        mult === 2 ? 'mudah' : 'sedang',
        `${name} memikirkan sebuah angka, mengalikannya dengan ${mult}, lalu menambah ${add}. Hasilnya ${res}. Angka awal ${name} adalah?`,
        String(x),
        numericDistractors(x, [-2, -1, 1, 2, 3, -3]),
        `Balik operasinya: (${res} − ${add}) ÷ ${mult} = ${x}.`,
        rng
      );
      if (q) out.push(q);
    }
  }

  // 6) Angle between clock hands (~60 unique exact hours & half-hours)
  for (let h = 1; h <= 12; h += 1) {
    for (const m of [0, 30]) {
      const raw = Math.abs(30 * h - 5.5 * m);
      const angle = Math.min(raw, 360 - raw);
      const hh = String(h).padStart(2, '0');
      const mm = String(m).padStart(2, '0');
      const q = makeQuestion(
        nextId('ang'),
        'logika',
        m === 0 ? 'sedang' : 'sulit',
        `Berapakah sudut terkecil antara jarum jam dan jarum menit pada pukul ${hh}:${mm}?`,
        `${angle}°`,
        numericDistractors(angle, [-30, -15, 15, 30, 45, -45]).map((s) => `${s}°`),
        `Sudut = |30(${h}) − 5,5(${m})| = ${raw}°. Sudut terkecilnya ${angle}°.`,
        rng
      );
      if (q) out.push(q);
    }
  }

  return out;
}
