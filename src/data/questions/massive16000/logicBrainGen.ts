import { Question } from '../../../types';
import { makeQuestion, makeRng, numericDistractors } from '../massive5000/utils';

const DAYS = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu', 'Minggu'];
const DIRECTIONS = ['Utara', 'Timur', 'Selatan', 'Barat'];
const ALPHA = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';

const SHIFT_WORDS = [
  'BUMI', 'KOTA', 'DESA', 'SUNGAI', 'GUNUNG', 'PANTAI', 'HUJAN', 'ANGIN',
  'CAHAYA', 'BINTANG', 'BULAN', 'PELANGI', 'KUNCUP', 'MAWAR', 'MELATI',
  'KOMPAS', 'JADWAL', 'KAMERA', 'MUSIK', 'PUISI', 'SENJA', 'PAGI', 'MALAM',
  'ROTI', 'KOPI', 'TEH', 'BUKU', 'PENA', 'KERTAS', 'LAMPU', 'MEJA', 'KURSI',
  'KAPAL', 'KERETA', 'SEPEDA', 'JALAN', 'JEMBATAN', 'PASAR', 'TOKO', 'RUMAH',
  'TEMAN', 'SAHABAT', 'KELUARGA', 'SEKOLAH', 'GURU', 'MURID', 'ILMU', 'AKAL',
  'CINTA', 'DAMAI', 'SEMANGAT', 'SUKSES', 'JUARA', 'HEBAT', 'CERDAS', 'CEPAT',
  'LOGIKA', 'FAKTA', 'TEKA', 'QUIZ', 'GAME', 'SKOR', 'WAKTU', 'DETIK',
];

function caesar(word: string, shift: number): string {
  return word
    .split('')
    .map((ch) => {
      const idx = ALPHA.indexOf(ch);
      if (idx < 0) return ch;
      return ALPHA[(idx + shift + 26) % 26];
    })
    .join('');
}

export function generateLogicBrainQuestions(): Question[] {
  const rng = makeRng(20261603);
  const out: Question[] = [];
  let seq = 1;
  const nextId = (prefix: string) => `m16_lg_${prefix}_${seq++}`;

  // 1) Day-of-week forward & backward calendar puzzles (~420)
  for (let d = 0; d < DAYS.length; d += 1) {
    for (let offset = 10; offset <= 69; offset += 2) {
      const target = DAYS[(d + offset) % 7];
      const dist = DAYS.filter((x) => x !== target);
      const q = makeQuestion(
        nextId('dayf'),
        'logika',
        offset <= 25 ? 'mudah' : 'sedang',
        `Jika hari ini adalah hari ${DAYS[d]}, hari apakah ${offset} hari lagi dari sekarang?`,
        target,
        [dist[(d + offset) % 6], dist[(d + offset + 2) % 6], dist[(d + offset + 4) % 6]],
        `${offset} mod 7 = ${offset % 7}. Dihitung dari ${DAYS[d]} menjadi ${target}.`,
        rng
      );
      if (q) out.push(q);
    }
  }

  for (let d = 0; d < DAYS.length; d += 1) {
    for (let offset = 15; offset <= 63; offset += 3) {
      const target = DAYS[(d - (offset % 7) + 7) % 7];
      const dist = DAYS.filter((x) => x !== target);
      const q = makeQuestion(
        nextId('dayb'),
        'logika',
        'sedang',
        `Apabila sekarang hari ${DAYS[d]}, hari apakah ${offset} hari yang lalu?`,
        target,
        [dist[(d + offset) % 6], dist[(d + offset + 1) % 6], dist[(d + offset + 3) % 6]],
        `${offset} mod 7 = ${offset % 7}. Mundur ${offset % 7} hari dari ${DAYS[d]} adalah ${target}.`,
        rng
      );
      if (q) out.push(q);
    }
  }

  // 2) Clock arithmetic: HH:MM + H jam M menit (~500)
  for (let h = 0; h < 24; h += 1) {
    for (let addH = 3; addH <= 14; addH += 2) {
      for (const addM of [15, 30, 45]) {
        const startM = (h * 5) % 60;
        const total = h * 60 + startM + addH * 60 + addM;
        const endH = Math.floor(total / 60) % 24;
        const endM = total % 60;
        const fmt = (hh: number, mm: number) =>
          `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
        const ans = fmt(endH, endM);
        const q = makeQuestion(
          nextId('clk'),
          'logika',
          'mudah',
          `Jam digital menunjukkan pukul ${fmt(h, startM)}. Pukul berapakah setelah ${addH} jam ${addM} menit?`,
          ans,
          [
            fmt((endH + 1) % 24, endM),
            fmt((endH + 23) % 24, endM),
            fmt(endH, (endM + 30) % 60),
          ],
          `${fmt(h, startM)} + ${addH} jam ${addM} menit = ${ans}.`,
          rng
        );
        if (q) out.push(q);
      }
    }
  }

  // 3) Caesar cipher shift +1, +2, +3 (~192)
  for (let i = 0; i < SHIFT_WORDS.length; i += 1) {
    const w = SHIFT_WORDS[i];
    for (const shift of [1, 2, 3]) {
      const encoded = caesar(w, shift);
      const q = makeQuestion(
        nextId('csr'),
        'logika',
        shift === 1 ? 'mudah' : shift === 2 ? 'sedang' : 'sulit',
        `Jika setiap huruf digeser maju +${shift} posisi alfabet, kata "${w}" berubah menjadi ...`,
        encoded,
        [caesar(w, shift + 1), caesar(w, shift - 1 || 25), caesar(w, shift + 2)],
        `Sandi Caesar +${shift} pada "${w}" menghasilkan "${encoded}".`,
        rng
      );
      if (q) out.push(q);
    }
  }

  // 4) Compass rotation puzzles (~192)
  const turns = [
    [90, 'searah jarum jam', 1],
    [180, 'searah jarum jam', 2],
    [270, 'searah jarum jam', 3],
    [90, 'berlawanan jarum jam', -1],
    [180, 'berlawanan jarum jam', -2],
    [270, 'berlawanan jarum jam', -3],
  ] as const;
  for (let s = 0; s < DIRECTIONS.length; s += 1) {
    for (const [deg1, dir1, step1] of turns) {
      for (const [deg2, dir2, step2] of turns.slice(0, 4)) {
        const endIdx = ((s + step1 + step2) % 4 + 4) % 4;
        const ans = DIRECTIONS[endIdx];
        const dist = DIRECTIONS.filter((d) => d !== ans);
        const q = makeQuestion(
          nextId('cmp'),
          'logika',
          'mudah',
          `Kamu menghadap ${DIRECTIONS[s]}, lalu berputar ${deg1}° ${dir1}, kemudian berputar lagi ${deg2}° ${dir2}. Arah hadapmu sekarang?`,
          ans,
          dist,
          `Putaran total menggeser arah dari ${DIRECTIONS[s]} menuju ${ans}.`,
          rng
        );
        if (q) out.push(q);
      }
    }
  }

  // 5) Indonesian Timezone conversions WIB / WITA / WIT (~120)
  for (let h = 0; h < 24; h += 1) {
    const pad = (x: number) => `${String((x + 24) % 24).padStart(2, '0')}:00`;
    const pairs: Array<[string, string, number]> = [
      ['WIB', 'WITA', 1],
      ['WIB', 'WIT', 2],
      ['WITA', 'WIB', -1],
      ['WIT', 'WIB', -2],
      ['WITA', 'WIT', 1],
    ];
    for (const [from, to, diff] of pairs) {
      const ans = `${pad(h + diff)} ${to}`;
      const q = makeQuestion(
        nextId('tz'),
        'logika',
        'mudah',
        `Jika di zona ${from} menunjukkan pukul ${pad(h)}, pukul berapakah saat yang sama di zona ${to}?`,
        ans,
        [`${pad(h + diff + 1)} ${to}`, `${pad(h + diff - 1)} ${to}`, `${pad(h + diff + 2)} ${to}`],
        `Selisih ${from} ke ${to} adalah ${diff > 0 ? `+${diff}` : diff} jam.`,
        rng
      );
      if (q) out.push(q);
    }
  }

  // 6) Observation: Find the odd-one-out number in a grid/sequence (~450)
  for (let base = 11; base <= 40; base += 1) {
    for (let len = 5; len <= 7; len += 1) {
      for (const delta of [2, 3, 5, 7, 11]) {
        const idxOdd = (base + len + delta) % len;
        const arr = Array.from({ length: len }, (_, i) => (i === idxOdd ? base + delta : base));
        const oddVal = arr[idxOdd];
        const q = makeQuestion(
          nextId('odd'),
          'observasi',
          'mudah',
          `Amati deretan angka ini: ${arr.join(' · ')}. Angka mana yang berbeda sendiri?`,
          String(oddVal),
          [String(base), String(oddVal + 1), String(base - 1)],
          `Semua angka bernilai ${base} kecuali satu angka yakni ${oddVal}.`,
          rng,
          { timeLimit: 9 }
        );
        if (q) out.push(q);
      }
    }
  }

  // 7) Observation: Count occurrences of target digit/symbol in a generated string (~360)
  const symbols = ['★', '◆', '●', '▲', '■'];
  for (let seedIdx = 0; seedIdx < 360; seedIdx += 1) {
    const target = symbols[seedIdx % symbols.length];
    const len = 10 + (seedIdx % 5);
    const seqArr: string[] = [];
    let count = 0;
    for (let k = 0; k < len; k += 1) {
      const pick = symbols[Math.floor(rng() * symbols.length)];
      if (pick === target) count += 1;
      seqArr.push(pick);
    }
    if (count === 0) {
      seqArr[0] = target;
      count = 1;
    }
    const q = makeQuestion(
      nextId('cnt'),
      'observasi',
      'mudah',
      `Hitung cepat! Ada berapa simbol ${target} pada deret berikut: ${seqArr.join(' ')}`,
      `${count} buah`,
      numericDistractors(count, [-2, -1, 1, 2, 3], (n) => `${n} buah`),
      `Jika dihitung satu per satu, simbol ${target} muncul tepat ${count} kali.`,
      rng,
      { timeLimit: 10 }
    );
    if (q) out.push(q);
  }

  // 8) Reflex quick comparison & trap questions (~360)
  for (let i = 0; i < 360; i += 1) {
    const a = 15 + (i * 7) % 85;
    const b = 15 + (i * 11 + 13) % 85;
    const c = a + b + (i % 5) - 2;
    const realSum = a + b;
    const isEqual = c === realSum;
    const q = makeQuestion(
      nextId('ref'),
      'refleks',
      'mudah',
      `CEPAT! Pernyataan "${a} + ${b} = ${c}" bernilai ...`,
      isEqual ? 'BENAR' : 'SALAH',
      [
        isEqual ? 'SALAH' : 'BENAR',
        'Tidak bisa dihitung',
        'Tergantung waktu',
      ],
      `Hasil sebenarnya ${a} + ${b} = ${realSum}, sehingga pernyataan tersebut ${isEqual ? 'BENAR' : 'SALAH'}.`,
      rng,
      { timeLimit: 7, isTrap: i % 4 === 0 }
    );
    if (q) out.push(q);
  }

  // 9) Number pattern next-term puzzles (quadratic n^2 + k) (~200)
  for (let k = 1; k <= 20; k += 1) {
    for (let mult = 1; mult <= 5; mult += 1) {
      const seq1 = [1, 2, 3, 4].map((n) => mult * n * n + k);
      const ans1 = mult * 25 + k;
      const q1 = makeQuestion(
        nextId('pat1'),
        'logika',
        'sulit',
        `Lanjutkan pola angka berikut: ${seq1.join(', ')}, ...`,
        String(ans1),
        numericDistractors(ans1, [-mult * 2, -2, -1, 1, 2, mult * 2]),
        `Polanya mengikuti rumus ${mult}·n² + ${k}. Untuk n = 5 hasilnya ${ans1}.`,
        rng
      );
      if (q1) out.push(q1);

      const seq2 = [1, 2, 3, 4].map((n) => mult * n * (n + 1) + k);
      const ans2 = mult * 5 * 6 + k;
      const q2 = makeQuestion(
        nextId('pat2'),
        'logika',
        'sulit',
        `Angka selanjutnya dari deret ${seq2.join(', ')}, ... adalah ...`,
        String(ans2),
        numericDistractors(ans2, [-mult * 2, -4, -1, 1, 4, mult * 2]),
        `Rumus pola: ${mult}·n(n+1) + ${k}. Untuk n = 5 bernilai ${ans2}.`,
        rng
      );
      if (q2) out.push(q2);
    }
  }

  return out;
}
