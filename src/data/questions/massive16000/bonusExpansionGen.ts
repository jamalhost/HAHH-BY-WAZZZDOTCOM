import { Question } from '../../../types';
import { makeQuestion, makeRng, numericDistractors } from '../massive5000/utils';

const ROMAN_PAIRS: Array<[number, string]> = [
  [1000, 'M'],
  [900, 'CM'],
  [500, 'D'],
  [400, 'CD'],
  [100, 'C'],
  [90, 'XC'],
  [50, 'L'],
  [40, 'XL'],
  [10, 'X'],
  [9, 'IX'],
  [5, 'V'],
  [4, 'IV'],
  [1, 'I'],
];

function toRoman(num: number): string {
  let n = num;
  let out = '';
  for (const [val, sym] of ROMAN_PAIRS) {
    while (n >= val) {
      out += sym;
      n -= val;
    }
  }
  return out;
}

const ONES = [
  '', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine',
  'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen',
  'seventeen', 'eighteen', 'nineteen',
];
const TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];

function englishNumber(n: number): string {
  if (n < 20) return ONES[n];
  if (n < 100) {
    const t = Math.floor(n / 10);
    const r = n % 10;
    return r === 0 ? TENS[t] : `${TENS[t]}-${ONES[r]}`;
  }
  const h = Math.floor(n / 100);
  const r = n % 100;
  return r === 0 ? `${ONES[h]} hundred` : `${ONES[h]} hundred and ${englishNumber(r)}`;
}

function ordinalSuffix(n: number): string {
  const mod100 = n % 100;
  if (mod100 >= 11 && mod100 <= 13) return `${n}th`;
  switch (n % 10) {
    case 1: return `${n}st`;
    case 2: return `${n}nd`;
    case 3: return `${n}rd`;
    default: return `${n}th`;
  }
}

function englishTime(h: number, m: number): string {
  const hourWord = (hr: number) => ONES[((hr + 11) % 12) + 1];
  if (m === 0) return `${hourWord(h)} o'clock`;
  if (m === 15) return `quarter past ${hourWord(h)}`;
  if (m === 30) return `half past ${hourWord(h)}`;
  if (m === 45) return `quarter to ${hourWord(h + 1)}`;
  if (m < 30) return `${englishNumber(m)} past ${hourWord(h)}`;
  return `${englishNumber(60 - m)} to ${hourWord(h + 1)}`;
}

const NAMES = [
  'Budi', 'Siti', 'Andi', 'Rina', 'Dina', 'Raka', 'Tono', 'Lani',
  'Fajar', 'Nadia', 'Bayu', 'Citra', 'Eko', 'Gita', 'Hendra', 'Intan',
];

const ALPHA = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';

const LOOKALIKE_PAIRS: Array<[string, string]> = [
  ['O', 'Q'], ['E', 'F'], ['M', 'W'], ['B', '8'], ['P', 'R'],
  ['I', 'L'], ['C', 'G'], ['S', '5'], ['D', 'O'], ['K', 'X'],
  ['V', 'U'], ['Z', '2'],
];

const EXTRA_WORD_POOL = [
  'ANGKASA', 'BENDERA', 'CEMARA', 'DERMAGA', 'ENERGI', 'FAKTOR', 'GALAKSI', 'HARMONI',
  'INOVASI', 'JENDELA', 'KARAKTER', 'LENTERA', 'MENTAL', 'NARASI', 'OPTIMIS', 'PRESTASI',
  'RAGAM', 'SIMFONI', 'TELADAN', 'UPAYA', 'VARIASI', 'WISATA', 'ZAMBRUD', 'BERANI',
  'CAKRAWALA', 'DINAMIS', 'ESTETIKA', 'FILOSOFI', 'GEOGRAFI', 'HISTORI', 'INSPIRASI',
  'JARINGAN', 'KENDARAAN', 'LINGKUNGAN', 'MISTERI', 'NAVISI', 'OLAHRAGA', 'PARAGRAF',
  'REVOLUSI', 'STRATEGI', 'TEKNOLOGI', 'UNIVERSAL', 'VENTILASI', 'WIRAUSAHA',
].filter((w) => w !== 'NAVISI' && w !== 'ZAMBRUD');

const EXTRA_MEMES: Array<[prompt: string, ans: string, dist: [string, string, string], exp: string]> = [
  [
    'Saat main Mode Keluarga TV dan ayah tiba-tiba jawab benar soal meme Gen Z, reaksi seluruh ruangan adalah ...',
    'Semua terdiam lalu teriak HAH?! serempak',
    ['Langsung matiin TV', 'Minta ganti soal sejarah', 'Tidur siang bareng'],
    'Plot twist terbaik di ruang tamu keluarga!',
  ],
  [
    'Ketika tombol buzzer ditekan duluan dengan penuh percaya diri, tapi jawaban yang keluar malah lupa total',
    'Senyum canggung sambil bilang "eh kepencet!"',
    ['Langsung juara 1', 'Dapat bonus +1000 poin', 'TV otomatis restart'],
    'Jurusan klasik saat refleks lebih cepat dari memori.',
  ],
  [
    'Saat adik bilang "cuma satu ronde lagi kok" di akhir pekan',
    'Tahu-tahu sudah 12 ronde lewat',
    ['Benar-benar berhenti dalam 5 detik', 'Langsung tidur jam 8 malam', 'HP otomatis mati'],
    'Satu ronde lagi adalah janji paling tidak bisa dipercaya di game malam!',
  ],
  [
    'Saat ibu menebak skor kuis dengan akurat cuma bermodal "feeling"',
    'Ilmu feeling ibu tak terbantahkan',
    ['Kalkulator langsung kalah', 'Sistem skor error', 'Semua soal jadi mudah'],
    'Insting orang tua di sofa ruang tamu sering bikin kaget satu rumah.',
  ],
  [
    'Saat kamera HP siap foto keluarga tapi satu orang selalu kedip',
    'Ulang 15 kali tetap ada yang kedip',
    ['Foto langsung jadi poster', 'Semua otomatis merem', 'Baterai HP langsung 100%'],
    'Hukum alam foto keluarga yang tak lekang waktu.',
  ],
  [
    'Saat alarm berbunyi jam 05.30 lalu tombol snooze ditekan "cuma 5 menit"',
    'Bangun-bangun sudah jam 07.15',
    ['Langsung siap olahraga pagi', 'Waktu mundur 2 jam', 'Alarm berubah jadi musik pesta'],
    'Lima menit snooze secara ilmiah terasa seperti 0,2 detik.',
  ],
  [
    'Saat baterai HP tersisa 2% dan charger tidak ditemukan di meja',
    'Auto redupkan layar dan tahan napas',
    ['Main game berat makin ngebut', 'HP otomatis mengisi daya sendiri', 'Sinyal berubah jadi 10G'],
    'Mode bertahan hidup darurat semua pengguna smartphone!',
  ],
  [
    'Saat grup chat keluarga muncul foto bunga bertuliskan "Selamat Pagi"',
    'Refleks balas dengan stiker jempol',
    ['Langsung debat filsafat', 'Kirim kode nuklir', 'Hapus grup seketika'],
    'Tradisi hangat khas grup WhatsApp keluarga Indonesia.',
  ],
  [
    'Saat mau ambil satu kerupuk dari toples di tengah kuis',
    'Tahu-tahu setengah toples sudah habis',
    ['Kerupuknya beranak pinak', 'Toples otomatis terkunci', 'Kuis langsung selesai'],
    'Efek samping camilan saat babak rebutan poin!',
  ],
  [
    'Saat paman akhirnya menang satu ronde setelah 5 kali berturut-turut nyaris benar',
    'Selebrasi keliling sofa layaknya juara dunia',
    ['Langsung pensiun dari kuis', 'Minta skor dihapus', 'Diem aja tanpa ekspresi'],
    'Momen paling bikin heboh dan ngakak di Mode Keluarga TV.',
  ],
];

export function generateBonusExpansionQuestions(): Question[] {
  const rng = makeRng(20261607);
  const out: Question[] = [];
  let seq = 1;
  const nextId = (prefix: string) => `m16_bx_${prefix}_${seq++}`;

  // 1) Roman Numerals ↔ Arabic (40..399) (~720)
  for (let n = 40; n <= 399; n += 1) {
    const rom = toRoman(n);
    const q1 = makeQuestion(
      nextId('rom2a'),
      'umum',
      n < 150 ? 'mudah' : 'sedang',
      `Berapakah nilai angka Arab dari bilangan Romawi "${rom}"?`,
      String(n),
      numericDistractors(n, [-10, -5, -1, 1, 5, 10]),
      `Bilangan Romawi ${rom} sama dengan ${n}.`,
      rng
    );
    if (q1) out.push(q1);

    if (n % 2 === 0 || n <= 160) {
      const wrongs = [toRoman(n + 1), toRoman(n - 1), toRoman(n + 10), toRoman(n - 10), toRoman(n + 4)]
        .filter((r) => r && r !== rom);
      const q2 = makeQuestion(
        nextId('a2rom'),
        'umum',
        n < 120 ? 'mudah' : 'sedang',
        `Bagaimana penulisan bilangan ${n} dalam angka Romawi yang benar?`,
        rom,
        wrongs,
        `${n} ditulis dalam angka Romawi sebagai ${rom}.`,
        rng
      );
      if (q2) out.push(q2);
    }
  }

  // 2) English Number Words (21..340) & Ordinal Numbers (~400)
  for (let n = 21; n <= 340; n += 1) {
    const word = englishNumber(n);
    const dist = [englishNumber(n + 1), englishNumber(n - 1), englishNumber(n + 10), englishNumber(n + 2)]
      .filter((w) => w !== word);
    const q = makeQuestion(
      nextId('ennum'),
      'inggris',
      n < 100 ? 'mudah' : 'sedang',
      `What is the correct English spelling for the number ${n}?`,
      word,
      dist,
      `Angka ${n} dalam Bahasa Inggris ditulis "${word}".`,
      rng
    );
    if (q) out.push(q);
  }

  for (let n = 1; n <= 100; n += 1) {
    const ord = ordinalSuffix(n);
    const wrongSuffixes = ['st', 'nd', 'rd', 'th'].filter((s) => `${n}${s}` !== ord).map((s) => `${n}${s}`);
    const q = makeQuestion(
      nextId('enord'),
      'inggris',
      'mudah',
      `Choose the correct English ordinal form for position number ${n}.`,
      ord,
      wrongSuffixes,
      `Untuk urutan ke-${n} dalam Bahasa Inggris, penulisan ordinal yang tepat adalah "${ord}".`,
      rng
    );
    if (q) out.push(q);
  }

  // 3) English Clock Time Reading (~288)
  for (let h = 1; h <= 12; h += 1) {
    for (let m = 0; m < 60; m += 5) {
      if (m === 0 || m === 15 || m === 30 || m === 45 || m === 10 || m === 20 || m === 40 || m === 50) {
        const hh = String(h).padStart(2, '0');
        const mm = String(m).padStart(2, '0');
        const ans = englishTime(h, m);
        const dist = [
          englishTime(h, (m + 15) % 60),
          englishTime((h % 12) + 1, m),
          englishTime(h, (m + 30) % 60),
          englishTime(((h + 10) % 12) + 1, (m + 45) % 60),
        ].filter((t) => t !== ans);
        const q = makeQuestion(
          nextId('entim'),
          'inggris',
          m % 15 === 0 ? 'mudah' : 'sedang',
          `How do you read the time ${hh}:${mm} in English?`,
          ans,
          dist,
          `Jam ${hh}:${mm} dalam Bahasa Inggris dibaca "${ans}".`,
          rng
        );
        if (q) out.push(q);
      }
    }
  }

  // 4) Sum & Difference Two-Variable Systems: A + B = S, A - B = D (~400)
  for (let a = 12; a <= 48; a += 2) {
    for (let b = 3; b < a; b += 3) {
      const sum = a + b;
      const diff = a - b;
      const askLarger = (a + b) % 2 === 0;
      const ans = askLarger ? a : b;
      const q = makeQuestion(
        nextId('sys'),
        'matematika',
        'sedang',
        `Dua bilangan memiliki jumlah ${sum} dan selisih ${diff}. Berapa nilai bilangan yang ${askLarger ? 'lebih besar' : 'lebih kecil'}?`,
        String(ans),
        numericDistractors(ans, [-4, -2, -1, 1, 2, 4]),
        `Jumlah = ${sum}, selisih = ${diff} → bilangan besar (${sum}+${diff})/2 = ${a}, kecil (${sum}−${diff})/2 = ${b}.`,
        rng
      );
      if (q) out.push(q);
    }
  }

  // 4b) Weeks + days conversion & Roman up to 499
  for (let w = 2; w <= 24; w += 1) {
    for (let d = 1; d <= 6; d += 1) {
      const total = w * 7 + d;
      const q = makeQuestion(
        nextId('wkd'),
        'logika',
        'mudah',
        `Total berapa harikah gabungan dari ${w} minggu dan ${d} hari?`,
        `${total} hari`,
        numericDistractors(total, [-7, -2, -1, 1, 2, 7], (n) => `${n} hari`),
        `${w} minggu = ${w * 7} hari, ditambah ${d} hari menjadi ${total} hari.`,
        rng
      );
      if (q) out.push(q);
    }
  }

  for (let n = 400; n <= 499; n += 1) {
    const rom = toRoman(n);
    const q = makeQuestion(
      nextId('rom4'),
      'umum',
      'sedang',
      `Berapakah nilai angka Arab dari bilangan Romawi "${rom}"?`,
      String(n),
      numericDistractors(n, [-10, -5, -1, 1, 5, 10]),
      `Bilangan Romawi ${rom} sama dengan ${n}.`,
      rng
    );
    if (q) out.push(q);
  }

  // 5) Squares, Cubes & Exact Roots (~160) + Circles & Trapezoids (~200)
  for (let x = 13; x <= 60; x += 1) {
    const sq = x * x;
    const q1 = makeQuestion(
      nextId('sq'),
      'matematika',
      x <= 30 ? 'mudah' : 'sedang',
      `Berapakah nilai kuadrat dari ${x} (${x}²)?`,
      String(sq),
      numericDistractors(sq, [-2 * x, -x, -2, 2, x, 2 * x]),
      `${x} × ${x} = ${sq}.`,
      rng
    );
    if (q1) out.push(q1);

    const q2 = makeQuestion(
      nextId('sqrt'),
      'matematika',
      x <= 30 ? 'mudah' : 'sedang',
      `Berapakah akar kuadrat dari ${sq} (√${sq})?`,
      String(x),
      numericDistractors(x, [-3, -2, -1, 1, 2, 3]),
      `Karena ${x} × ${x} = ${sq}, maka √${sq} = ${x}.`,
      rng
    );
    if (q2) out.push(q2);
  }

  for (let mult = 1; mult <= 20; mult += 1) {
    const r = mult * 7;
    const area = 22 * mult * r;
    const circ = 2 * 22 * mult;
    const qA = makeQuestion(
      nextId('cira'),
      'matematika',
      'sedang',
      `Dengan π = 22/7, berapa luas lingkaran berjari-jari ${r} cm?`,
      `${area} cm²`,
      numericDistractors(area, [-r, -22, 22, r, 44, -44], (n) => `${n} cm²`),
      `Luas = (22/7) × ${r} × ${r} = ${area} cm².`,
      rng
    );
    if (qA) out.push(qA);

    const qC = makeQuestion(
      nextId('circ'),
      'matematika',
      'mudah',
      `Dengan π = 22/7, berapa keliling lingkaran berjari-jari ${r} cm?`,
      `${circ} cm`,
      numericDistractors(circ, [-14, -7, 7, 14, 22, -22], (n) => `${n} cm`),
      `Keliling = 2 × (22/7) × ${r} = ${circ} cm.`,
      rng
    );
    if (qC) out.push(qC);
  }

  // Trapezoid area: ½ × (a + b) × t (~180)
  for (let a = 6; a <= 20; a += 2) {
    for (let b = a + 4; b <= 28; b += 4) {
      for (let t = 4; t <= 12; t += 2) {
        const area = ((a + b) * t) / 2;
        const q = makeQuestion(
          nextId('trap'),
          'matematika',
          'sedang',
          `Trapesium memiliki sisi sejajar ${a} cm dan ${b} cm dengan tinggi ${t} cm. Luasnya adalah ...`,
          `${area} cm²`,
          numericDistractors(area, [-t, -4, 4, t, 8, -8], (n) => `${n} cm²`),
          `Luas trapesium = ½ × (${a} + ${b}) × ${t} = ${area} cm².`,
          rng
        );
        if (q) out.push(q);
      }
    }
  }

  // 6) Physics: Pressure (P=F/A), Work (W=F*s), Wave speed (v=λ*f), Series Resistors (~800)
  for (let p = 5; p <= 45; p += 2) {
    for (let area = 2; area <= 12; area += 1) {
      const f = p * area;
      const q = makeQuestion(
        nextId('pres'),
        'sains',
        'sedang',
        `Gaya sebesar ${f} N menekan bidang seluas ${area} m². Berapa tekanan yang dihasilkan?`,
        `${p} Pa`,
        numericDistractors(p, [-4, -2, -1, 1, 2, 4], (n) => `${n} Pa`),
        `Tekanan P = F ÷ A = ${f} ÷ ${area} = ${p} Pascal (Pa).`,
        rng
      );
      if (q) out.push(q);
    }
  }

  for (let f = 15; f <= 85; f += 5) {
    for (let s = 3; s <= 18; s += 1) {
      const w = f * s;
      const q = makeQuestion(
        nextId('work'),
        'sains',
        'mudah',
        `Gaya ${f} N menggeser sebuah peti sejauh ${s} meter searah gaya. Berapa usaha (W) yang dilakukan?`,
        `${w} J`,
        numericDistractors(w, [-f, -s, -10, 10, s, f], (n) => `${n} J`),
        `Usaha W = F × s = ${f} × ${s} = ${w} Joule.`,
        rng
      );
      if (q) out.push(q);
    }
  }

  for (let lam = 2; lam <= 16; lam += 1) {
    for (let freq = 5; freq <= 30; freq += 5) {
      const v = lam * freq;
      const q = makeQuestion(
        nextId('wave'),
        'sains',
        'sedang',
        `Sebuah gelombang memiliki panjang gelombang ${lam} m dan frekuensi ${freq} Hz. Berapa cepat rambatnya?`,
        `${v} m/s`,
        numericDistractors(v, [-freq, -lam, 5, -5, lam, freq], (n) => `${n} m/s`),
        `Cepat rambat v = λ × f = ${lam} × ${freq} = ${v} m/s.`,
        rng
      );
      if (q) out.push(q);
    }
  }

  for (let r1 = 4; r1 <= 24; r1 += 2) {
    for (let r2 = 6; r2 <= 30; r2 += 3) {
      const rs = r1 + r2;
      const q = makeQuestion(
        nextId('res'),
        'sains',
        'mudah',
        `Dua resistor ${r1} Ω dan ${r2} Ω dirangkai SERI. Berapa hambatan total penggantinya?`,
        `${rs} Ω`,
        numericDistractors(rs, [-4, -2, -1, 1, 2, 4], (n) => `${n} Ω`),
        `Pada rangkaian seri, hambatan total = R1 + R2 = ${r1} + ${r2} = ${rs} Ω.`,
        rng
      );
      if (q) out.push(q);
    }
  }

  // Unit conversion km/h to m/s (multiples of 18) (~40)
  for (let k = 1; k <= 30; k += 1) {
    const kmh = k * 18;
    const ms = k * 5;
    const q = makeQuestion(
      nextId('kmhms'),
      'sains',
      'sedang',
      `Kelajuan ${kmh} km/jam setara dengan berapa meter per detik (m/s)?`,
      `${ms} m/s`,
      numericDistractors(ms, [-10, -5, -2, 2, 5, 10], (n) => `${n} m/s`),
      `Konversi km/jam ke m/s dibagi 3,6: ${kmh} ÷ 3,6 = ${ms} m/s.`,
      rng
    );
    if (q) out.push(q);
  }

  // 7) Observation: Find the lookalike odd character in a grid (~480)
  for (let i = 0; i < 480; i += 1) {
    const [normCh, oddCh] = LOOKALIKE_PAIRS[i % LOOKALIKE_PAIRS.length];
    const swap = i % 2 === 1;
    const main = swap ? oddCh : normCh;
    const target = swap ? normCh : oddCh;
    const cols = 6;
    const rows = 2 + (i % 2);
    const total = cols * rows;
    const oddIdx = (i * 7 + 3) % total;
    const rowStrings: string[] = [];
    for (let r = 0; r < rows; r += 1) {
      const cells: string[] = [];
      for (let c = 0; c < cols; c += 1) {
        cells.push(r * cols + c === oddIdx ? target : main);
      }
      rowStrings.push(cells.join(' '));
    }
    const oddRow = Math.floor(oddIdx / cols) + 1;
    const oddCol = (oddIdx % cols) + 1;
    const ans = `Baris ${oddRow}, Kolom ${oddCol}`;
    const q = makeQuestion(
      nextId('lk'),
      'observasi',
      'mudah',
      `Temukan posisi karakter "${target}" yang berbeda di antara "${main}":\n${rowStrings.join(' / ')}`,
      ans,
      [
        `Baris ${oddRow}, Kolom ${(oddCol % cols) + 1}`,
        `Baris ${(oddRow % rows) + 1}, Kolom ${oddCol}`,
        `Baris ${(oddRow % rows) + 1}, Kolom ${((oddCol + 1) % cols) + 1}`,
      ],
      `Karakter "${target}" tersembunyi tepat pada baris ke-${oddRow}, kolom ke-${oddCol}.`,
      rng,
      { timeLimit: 10 }
    );
    if (q) out.push(q);
  }

  // 8) Reflex Quick Comparison: A × B vs C + D (~640)
  for (let i = 0; i < 640; i += 1) {
    const a = 3 + (i * 5) % 14;
    const b = 3 + (i * 3 + 2) % 11;
    const prod = a * b;
    const delta = ((i % 7) - 3) * 4;
    const c = 10 + (i * 9) % 45;
    const d = Math.max(2, prod + delta - c);
    const sum = c + d;
    const ans = prod > sum ? `${a} × ${b}` : sum > prod ? `${c} + ${d}` : 'Sama besar';
    const q = makeQuestion(
      nextId('cmp'),
      'refleks',
      'mudah',
      `REFLEKS CEPAT! Mana yang nilainya lebih besar: "${a} × ${b}" atau "${c} + ${d}"?`,
      ans,
      [
        ans === `${a} × ${b}` ? `${c} + ${d}` : `${a} × ${b}`,
        ans === 'Sama besar' ? 'Keduanya nol' : 'Sama besar',
        'Tidak bisa dibandingkan',
      ],
      `${a} × ${b} = ${prod}, sedangkan ${c} + ${d} = ${sum}.`,
      rng,
      { timeLimit: 8 }
    );
    if (q) out.push(q);
  }

  // 9) Logic: Alphabet position & Age puzzles (~520)
  for (let i = 0; i < 26; i += 1) {
    for (let j = i + 2; j < Math.min(26, i + 12); j += 1) {
      const sum = (i + 1) + (j + 1);
      const q = makeQuestion(
        nextId('alps'),
        'logika',
        'sedang',
        `Jika A=1, B=2, ..., Z=26, berapa jumlah nilai huruf "${ALPHA[i]}" + "${ALPHA[j]}"?`,
        String(sum),
        numericDistractors(sum, [-3, -2, -1, 1, 2, 3]),
        `Huruf ${ALPHA[i]} bernilai ${i + 1} dan ${ALPHA[j]} bernilai ${j + 1}, jumlahnya ${sum}.`,
        rng
      );
      if (q) out.push(q);
    }
  }

  for (let i = 0; i < 280; i += 1) {
    const n1 = NAMES[i % NAMES.length];
    const n2 = NAMES[(i + 3 + (i % 5)) % NAMES.length];
    if (n1 === n2) continue;
    const young = 8 + (i % 25);
    const gap = 3 + ((i * 2) % 14);
    const yearsAhead = 4 + (i % 9);
    const ans = young + gap + yearsAhead;
    const q = makeQuestion(
      nextId('age'),
      'logika',
      'mudah',
      `Sekarang umur ${n1} adalah ${young} tahun. ${n2} lebih tua ${gap} tahun dari ${n1}. Berapa umur ${n2} pada ${yearsAhead} tahun mendatang?`,
      `${ans} tahun`,
      numericDistractors(ans, [-yearsAhead, -gap, -2, 2, gap, yearsAhead], (n) => `${n} tahun`),
      `Umur ${n2} sekarang = ${young} + ${gap} = ${young + gap}. Ditambah ${yearsAhead} tahun = ${ans} tahun.`,
      rng
    );
    if (q) out.push(q);
  }

  // 10) Word position & alphabetical order (~380)
  for (let i = 0; i < EXTRA_WORD_POOL.length; i += 1) {
    const w = EXTRA_WORD_POOL[i];
    const rev = w.split('').reverse().join('');
    const revBad = rev.slice(0, -2) + rev[rev.length - 1] + rev[rev.length - 2];
    const q1 = makeQuestion(
      nextId('erev'),
      'kata',
      'mudah',
      `Kebalikan urutan huruf dari kata "${w}" adalah ...`,
      rev,
      [revBad, w.slice(1) + w[0], w.slice(-1) + w.slice(0, -1)],
      `Jika dibaca mundur, "${w}" menjadi "${rev}".`,
      rng
    );
    if (q1) out.push(q1);

    const midPos = Math.ceil(w.length / 2);
    const midChar = w[midPos - 1];
    const otherLetters = ALPHA.split('').filter((ch) => ch !== midChar);
    const q2 = makeQuestion(
      nextId('pos'),
      'kata',
      'mudah',
      `Huruf ke-${midPos} dari kata "${w}" (dihitung dari kiri) adalah ...`,
      midChar,
      [otherLetters[i % 25], otherLetters[(i * 5 + 3) % 25], otherLetters[(i * 9 + 7) % 25]],
      `Posisi ke-${midPos} pada "${w}" adalah huruf "${midChar}".`,
      rng
    );
    if (q2) out.push(q2);

    for (let j = i + 1; j < Math.min(EXTRA_WORD_POOL.length, i + 9); j += 1) {
      const w2 = EXTRA_WORD_POOL[j];
      if (w === w2) continue;
      const first = w.localeCompare(w2, 'id') < 0 ? w : w2;
      const second = first === w ? w2 : w;
      const q3 = makeQuestion(
        nextId('abc'),
        'kata',
        'mudah',
        `Berdasarkan urutan abjad kamus, kata mana yang muncul lebih dulu: "${w}" atau "${w2}"?`,
        first,
        [second, 'Keduanya sama persis', 'Urutannya bebas'],
        `Sesuai urutan abjad, "${first}" mendahului "${second}".`,
        rng
      );
      if (q3) out.push(q3);
    }
  }

  // 11) Polygon interior angle sums: (n-2)*180 for n=3..32 (~30)
  for (let n = 3; n <= 32; n += 1) {
    const sum = (n - 2) * 180;
    const q = makeQuestion(
      nextId('poly'),
      'matematika',
      n <= 8 ? 'mudah' : 'sedang',
      `Berapa jumlah seluruh sudut dalam pada bangun datar segi-${n}?`,
      `${sum}°`,
      numericDistractors(sum, [-360, -180, -90, 90, 180, 360], (x) => `${x}°`),
      `Rumus jumlah sudut dalam segi-n = (${n} − 2) × 180° = ${sum}°.`,
      rng
    );
    if (q) out.push(q);
  }

  // 12) Extra curated Indonesian meme/family moments
  for (let i = 0; i < EXTRA_MEMES.length; i += 1) {
    const [prompt, ans, dist, exp] = EXTRA_MEMES[i];
    const q = makeQuestion(nextId('xmem'), 'meme', 'mudah', prompt, ans, dist, exp, rng);
    if (q) out.push(q);
  }

  return out;
}
