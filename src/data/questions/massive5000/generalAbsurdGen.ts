import { Question } from '../../../types';
import { makeQuestion, makeRng, normalizePrompt, numericDistractors } from './utils';

function toRoman(num: number): string {
  const table: Array<[number, string]> = [
    [1000, 'M'], [900, 'CM'], [500, 'D'], [400, 'CD'],
    [100, 'C'], [90, 'XC'], [50, 'L'], [40, 'XL'],
    [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I'],
  ];
  let n = num;
  let res = '';
  for (const [val, sym] of table) {
    while (n >= val) {
      res += sym;
      n -= val;
    }
  }
  return res;
}

const MONTHS: Array<[name: string, num: number, days: number]> = [
  ['Januari', 1, 31], ['Februari', 2, 28], ['Maret', 3, 31], ['April', 4, 30],
  ['Mei', 5, 31], ['Juni', 6, 30], ['Juli', 7, 31], ['Agustus', 8, 31],
  ['September', 9, 30], ['Oktober', 10, 31], ['November', 11, 30], ['Desember', 12, 31],
];

function isPrime(n: number): boolean {
  if (n < 2) return false;
  for (let i = 2; i * i <= n; i += 1) {
    if (n % i === 0) return false;
  }
  return true;
}

export function generateGeneralAbsurdQuestions(): Question[] {
  const rng = makeRng(20250808);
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

  // 1. Roman numerals -> Decimal & Decimal -> Roman (240)
  for (let n = 4; n <= 123; n += 1) {
    const r = toRoman(n);
    push(
      makeQuestion(
        `m5k-um-rom-${idx}`,
        'umum',
        n <= 30 ? 'mudah' : n <= 80 ? 'sedang' : 'sulit',
        `Angka Romawi "${r}" bernilai berapa dalam sistem desimal?`,
        String(n),
        numericDistractors(n, [1, -1, 2, -2, 5, -5, 10]),
        `Konversi tepat dari angka Romawi "${r}" adalah ${n}.`,
        rng
      )
    );
    push(
      makeQuestion(
        `m5k-rnd-rom-${idx}`,
        'random',
        n <= 30 ? 'mudah' : 'sedang',
        `Bagaimana penulisan angka ${n} dalam angka Romawi yang benar?`,
        r,
        [toRoman(n + 1), toRoman(n - 1), toRoman(n + 2)],
        `${n} ditulis sebagai "${r}" dalam sistem angka Romawi.`,
        rng
      )
    );
  }

  // 2. Binary <-> Decimal (120)
  for (let n = 2; n <= 61; n += 1) {
    const bin = n.toString(2);
    push(
      makeQuestion(
        `m5k-rnd-bin-${idx}`,
        'random',
        n <= 15 ? 'sedang' : 'sulit',
        `Bilangan biner "${bin}" jika diubah ke desimal bernilai...`,
        String(n),
        numericDistractors(n, [1, -1, 2, -2, 4, -4]),
        `Bilangan biner ${bin}₂ sama dengan ${n}₁₀ dalam desimal.`,
        rng
      )
    );
    push(
      makeQuestion(
        `m5k-um-tobin-${idx}`,
        'umum',
        n <= 15 ? 'sedang' : 'sulit',
        `Berapakah bentuk biner (basis 2) dari angka desimal ${n}?`,
        bin,
        [(n + 1).toString(2), (n - 1).toString(2), (n + 2).toString(2)],
        `${n}₁₀ = ${bin}₂ dalam representasi biner komputer.`,
        rng
      )
    );
  }

  // 3. Calendar / month facts (36)
  for (let i = 0; i < MONTHS.length; i += 1) {
    const [name, num, days] = MONTHS[i];
    const others = MONTHS.filter((m) => m[0] !== name).map((m) => m[0]);
    push(
      makeQuestion(
        `m5k-um-mon-${idx}`,
        'umum',
        'mudah',
        `Bulan ke-${num} dalam kalender Masehi adalah bulan...`,
        name,
        [others[(i * 3) % others.length], others[(i * 5 + 1) % others.length], others[(i * 7 + 2) % others.length]],
        `Bulan ke-${num} dalam kalender Masehi adalah ${name} (${days} hari${num === 2 ? ' pada tahun biasa' : ''}).`,
        rng
      )
    );
    if (num !== 2) {
      push(
        makeQuestion(
          `m5k-um-days-${idx}`,
          'umum',
          'mudah',
          `Berapa jumlah hari pada bulan ${name}?`,
          `${days} hari`,
          ['28 hari', '29 hari', '30 hari', '31 hari'].filter((x) => x !== `${days} hari`),
          `Bulan ${name} selalu memiliki ${days} hari setiap tahunnya.`,
          rng
        )
      );
    }
    const nextIdx = (i + 1) % 12;
    const prevIdx = (i + 11) % 12;
    push(
      makeQuestion(
        `m5k-um-mnext-${idx}`,
        'umum',
        'mudah',
        `Bulan apakah yang berada tepat setelah ${name} dan sebelum ${MONTHS[(i + 2) % 12][0]}?`,
        MONTHS[nextIdx][0],
        [MONTHS[prevIdx][0], name, MONTHS[(i + 3) % 12][0]],
        `Urutannya adalah ${name} → ${MONTHS[nextIdx][0]} → ${MONTHS[(i + 2) % 12][0]}.`,
        rng
      )
    );
  }

  // 4. Quick Reflex: Prime number hunt (80)
  for (let start = 10; start < 90; start += 1) {
    const candidates = [start, start + 1, start + 2, start + 3, start + 4, start + 5, start + 6, start + 7];
    const primes = candidates.filter(isPrime);
    const nonPrimes = candidates.filter((n) => !isPrime(n));
    if (primes.length >= 1 && nonPrimes.length >= 3) {
      const ans = primes[0];
      push(
        makeQuestion(
          `m5k-ref-pr-${idx}`,
          'refleks',
          'sedang',
          `Cepat pilih! Mana satu-satunya bilangan PRIMA di kelompok angka sekitar ${start}?`,
          String(ans),
          nonPrimes.slice(0, 3).map(String),
          `${ans} adalah bilangan prima (hanya habis dibagi 1 dan ${ans}).`,
          rng,
          { timeLimit: 10 }
        )
      );
    }
  }

  // 5. Playful Gen Z / Absurd twist mini-scenarios (120)
  const items = ['kucing oren', 'bebek saldo nol', 'ayam kosan', 'sendal jepit kiri', 'remot AC', 'charger pinjaman', 'mie instan', 'es teh jumbo', 'helm bogo', 'payung lipat'];
  const places = ['kamar mandi', 'atap rumah', 'minimarket', 'parkiran mall', 'ruang tamu', 'teras kos', 'dapur', 'lampu merah', 'stasiun', 'meja makan', 'halte bus', 'kantin'];
  for (let i = 0; i < items.length; i += 1) {
    for (let j = 0; j < places.length; j += 1) {
      const a = 3 + ((i * 3 + j) % 9);
      const b = 1 + ((i + j * 2) % (a - 1));
      const stay = a - b;
      const item = items[i];
      const place = places[j];
      push(
        makeQuestion(
          `m5k-abs-tw-${idx}`,
          'absurd',
          'mudah',
          `Ada ${a} ${item} di ${place}. Kalau ${b} di antaranya cuma lewat lalu pulang, sisa berapa yang masih di ${place}?`,
          `${stay}`,
          numericDistractors(stay, [1, -1, b, 2, -2, a]),
          `Plot twist: yang benar-benar pergi ${b}, jadi masih tersisa ${a} − ${b} = ${stay}.`,
          rng,
          { isTrap: true }
        )
      );
    }
  }

  // 6. Hexadecimal -> Decimal (120)
  for (let n = 16; n <= 135; n += 1) {
    const hex = n.toString(16).toUpperCase();
    push(
      makeQuestion(
        `m5k-um-hex-${idx}`,
        'umum',
        'sulit',
        `Dalam sistem heksadesimal (basis 16), nilai "0x${hex}" sama dengan angka desimal berapa?`,
        String(n),
        numericDistractors(n, [1, -1, 4, -4, 16, -16]),
        `0x${hex} dalam basis 16 bernilai ${n} dalam sistem desimal.`,
        rng
      )
    );
  }

  // 7. Quick Reflex: Divisible-by hunt (100)
  for (let i = 0; i < 100; i += 1) {
    const div = [3, 4, 6, 7, 8, 9][i % 6];
    const k = 4 + Math.floor(i / 6) * 2 + (i % 3);
    const ans = div * k;
    const d1 = ans + 1;
    const d2 = ans + 2;
    const d3 = ans - 1;
    push(
      makeQuestion(
        `m5k-ref-div-${idx}`,
        'refleks',
        'mudah',
        `Refleks cepat! Angka mana yang HABIS dibagi ${div} tanpa sisa (sekitar ${ans})?`,
        String(ans),
        [String(d1), String(d2), String(d3)],
        `${ans} ÷ ${div} = ${k} tepat tanpa sisa.`,
        rng,
        { timeLimit: 9 }
      )
    );
  }

  return out;
}
