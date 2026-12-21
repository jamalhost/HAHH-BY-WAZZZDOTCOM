import { Question } from '../../../types';
import { makeQuestion, makeRng, normalizePrompt, numericDistractors } from './utils';

const ELEMENTS: Array<[num: number, sym: string, name: string]> = [
  [1, 'H', 'Hidrogen'], [2, 'He', 'Helium'], [3, 'Li', 'Litium'], [4, 'Be', 'Berilium'],
  [5, 'B', 'Boron'], [6, 'C', 'Karbon'], [7, 'N', 'Nitrogen'], [8, 'O', 'Oksigen'],
  [9, 'F', 'Fluorin'], [10, 'Ne', 'Neon'], [11, 'Na', 'Natrium'], [12, 'Mg', 'Magnesium'],
  [13, 'Al', 'Aluminium'], [14, 'Si', 'Silikon'], [15, 'P', 'Fosfor'], [16, 'S', 'Belerang'],
  [17, 'Cl', 'Klorin'], [18, 'Ar', 'Argon'], [19, 'K', 'Kalium'], [20, 'Ca', 'Kalsium'],
  [22, 'Ti', 'Titanium'], [24, 'Cr', 'Kromium'], [25, 'Mn', 'Mangan'], [26, 'Fe', 'Besi'],
  [27, 'Co', 'Kobalt'], [28, 'Ni', 'Nikel'], [29, 'Cu', 'Tembaga'], [30, 'Zn', 'Seng'],
  [35, 'Br', 'Bromin'], [36, 'Kr', 'Kripton'], [47, 'Ag', 'Perak'], [50, 'Sn', 'Timah'],
  [53, 'I', 'Yodium'], [54, 'Xe', 'Xenon'], [56, 'Ba', 'Barium'], [74, 'W', 'Wolfram'],
  [78, 'Pt', 'Platina'], [79, 'Au', 'Emas'], [80, 'Hg', 'Raksa'], [82, 'Pb', 'Timbal'],
  [86, 'Rn', 'Radon'], [88, 'Ra', 'Radium'], [92, 'U', 'Uranium'], [33, 'As', 'Arsen'],
  [38, 'Sr', 'Stronsium'], [42, 'Mo', 'Molibdenum'], [46, 'Pd', 'Paladium'], [48, 'Cd', 'Kadmium'],
  [55, 'Cs', 'Sesium'], [83, 'Bi', 'Bismut'],
];

const SI_UNITS: Array<[quantity: string, unit: string]> = [
  ['Gaya', 'Newton (N)'], ['Energi dan Usaha', 'Joule (J)'], ['Daya', 'Watt (W)'],
  ['Tekanan', 'Pascal (Pa)'], ['Frekuensi', 'Hertz (Hz)'], ['Arus Listrik', 'Ampere (A)'],
  ['Tegangan Listrik', 'Volt (V)'], ['Hambatan Listrik', 'Ohm (Ω)'], ['Muatan Listrik', 'Coulomb (C)'],
  ['Suhu Termodinamika', 'Kelvin (K)'], ['Panjang', 'Meter (m)'], ['Massa', 'Kilogram (kg)'],
  ['Waktu', 'Sekon (s)'], ['Intensitas Cahaya', 'Candela (cd)'], ['Jumlah Zat', 'Mol (mol)'],
];

export function generateScienceQuestions(): Question[] {
  const rng = makeRng(20250404);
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

  // 1. Periodic table (50 * 3 = 150)
  for (let i = 0; i < ELEMENTS.length; i += 1) {
    const [num, sym, name] = ELEMENTS[i];
    const otherSyms = ELEMENTS.filter((e) => e[1] !== sym).map((e) => e[1]);
    const otherNames = ELEMENTS.filter((e) => e[2] !== name).map((e) => e[2]);
    const symOffset = (i * 7) % otherSyms.length;
    const nameOffset = (i * 11) % otherNames.length;

    push(
      makeQuestion(
        `m5k-sci-sym-${idx}`,
        'sains',
        num <= 20 ? 'mudah' : 'sedang',
        `Apa simbol kimia untuk unsur ${name}?`,
        sym,
        [otherSyms[symOffset], otherSyms[(symOffset + 5) % otherSyms.length], otherSyms[(symOffset + 13) % otherSyms.length]],
        `Unsur ${name} memiliki simbol kimia "${sym}" dengan nomor atom ${num}.`,
        rng
      )
    );
    push(
      makeQuestion(
        `m5k-sci-el-${idx}`,
        'sains',
        num <= 20 ? 'mudah' : 'sedang',
        `Simbol kimia "${sym}" dalam tabel periodik adalah unsur...`,
        name,
        [otherNames[nameOffset], otherNames[(nameOffset + 7) % otherNames.length], otherNames[(nameOffset + 17) % otherNames.length]],
        `"${sym}" mewakili unsur ${name} (nomor atom ${num}).`,
        rng
      )
    );
    push(
      makeQuestion(
        `m5k-sci-at-${idx}`,
        'sains',
        num <= 18 ? 'sedang' : 'sulit',
        `Berapakah nomor atom unsur ${name} (${sym})?`,
        String(num),
        numericDistractors(num, [1, -1, 2, -2, 3, -3, 4]),
        `Unsur ${name} (${sym}) berada pada nomor atom ${num} di tabel periodik.`,
        rng
      )
    );
  }

  // 2. Temperature conversions C -> K & C -> F (120)
  for (let c = 0; c <= 100; c += 2) {
    const k = c + 273;
    push(
      makeQuestion(
        `m5k-sci-kel-${idx}`,
        'sains',
        'mudah',
        `Suhu ${c}°C jika dikonversi ke Kelvin (dibulatkan 273) menjadi...`,
        `${k} K`,
        numericDistractors(k, [10, -10, 27, -27, 100, -100], (n) => `${n} K`),
        `Rumus: K = °C + 273 = ${c} + 273 = ${k} K.`,
        rng
      )
    );
  }
  for (let c = 0; c <= 150; c += 5) {
    const f = Math.round((c * 9) / 5 + 32);
    push(
      makeQuestion(
        `m5k-sci-fah-${idx}`,
        'sains',
        'sedang',
        `Berapakah suhu ${c}°C dalam skala Fahrenheit (°F)?`,
        `${f}°F`,
        numericDistractors(f, [10, -10, 18, -18, 9, -9], (n) => `${n}°F`),
        `°F = (9/5 × ${c}) + 32 = ${f}°F.`,
        rng
      )
    );
  }

  // 3. Physics F = m * a (100)
  for (let m = 2; m <= 21; m += 1) {
    for (const a of [2, 3, 4, 5, 6]) {
      const f = m * a;
      push(
        makeQuestion(
          `m5k-sci-f-${idx}`,
          'sains',
          'mudah',
          `Benda bermassa ${m} kg diberi percepatan ${a} m/s². Berapa gaya (F) yang bekerja?`,
          `${f} N`,
          numericDistractors(f, [m, a, -a, 5, -5, 10], (n) => `${n} N`),
          `Hukum II Newton: F = m × a = ${m} × ${a} = ${f} N.`,
          rng
        )
      );
    }
  }

  // 4. Ohm's law V = I * R (100)
  for (let i = 1; i <= 10; i += 1) {
    for (let r = 2; r <= 20; r += 2) {
      const v = i * r;
      push(
        makeQuestion(
          `m5k-sci-ohm-${idx}`,
          'sains',
          'sedang',
          `Rangkaian dialiri arus ${i} A dengan hambatan ${r} Ω. Berapa tegangan listrik (V)?`,
          `${v} V`,
          numericDistractors(v, [i, r, -r, 4, -4, 10], (n) => `${n} V`),
          `Hukum Ohm: V = I × R = ${i} × ${r} = ${v} V.`,
          rng
        )
      );
    }
  }

  // 5. Potential energy E = m * g * h (g = 10) (80)
  for (let m = 1; m <= 16; m += 1) {
    for (const h of [2, 3, 4, 5, 6]) {
      const ep = m * 10 * h;
      push(
        makeQuestion(
          `m5k-sci-ep-${idx}`,
          'sains',
          'sedang',
          `Benda bermassa ${m} kg berada di ketinggian ${h} m (g = 10 m/s²). Berapa energi potensialnya?`,
          `${ep} J`,
          numericDistractors(ep, [10, -10, 20, -20, 50, -50], (n) => `${n} J`),
          `Ep = m × g × h = ${m} × 10 × ${h} = ${ep} Joule.`,
          rng
        )
      );
    }
  }

  // 6. Data storage conversions (60)
  for (let gb = 1; gb <= 30; gb += 1) {
    const mb = gb * 1024;
    push(
      makeQuestion(
        `m5k-sci-gb-${idx}`,
        'sains',
        gb <= 8 ? 'sedang' : 'sulit',
        `Dalam sistem biner komputer (1 GB = 1024 MB), ${gb} GB setara dengan berapa MB?`,
        `${mb.toLocaleString('id-ID')} MB`,
        numericDistractors(mb, [24, -24, 512, -512, 1000 - 1024, 1024], (n) => `${n.toLocaleString('id-ID')} MB`),
        `${gb} × 1024 MB = ${mb.toLocaleString('id-ID')} MB.`,
        rng
      )
    );
  }
  for (let byteVal = 1; byteVal <= 30; byteVal += 1) {
    const bits = byteVal * 8;
    push(
      makeQuestion(
        `m5k-sci-bit-${idx}`,
        'sains',
        'mudah',
        `${byteVal} byte sama dengan berapa bit?`,
        `${bits} bit`,
        numericDistractors(bits, [2, -2, 4, -4, 8, -8], (n) => `${n} bit`),
        `1 byte = 8 bit, sehingga ${byteVal} byte = ${bits} bit.`,
        rng
      )
    );
  }

  // 7. SI Units (15)
  for (let i = 0; i < SI_UNITS.length; i += 1) {
    const [qty, unit] = SI_UNITS[i];
    const others = SI_UNITS.filter((x) => x[1] !== unit).map((x) => x[1]);
    push(
      makeQuestion(
        `m5k-sci-si-${idx}`,
        'sains',
        'mudah',
        `Apa satuan SI (Sistem Internasional) untuk besaran ${qty}?`,
        unit,
        [others[i % others.length], others[(i + 4) % others.length], others[(i + 8) % others.length]],
        `Satuan resmi SI untuk ${qty} adalah ${unit}.`,
        rng
      )
    );
  }

  return out;
}
