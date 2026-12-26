export interface FormulaHint {
  label: string;
  formula: string;
  note?: string;
}

export interface FormulaQuestionInput {
  question: string;
  category?: string;
  formula?: string;
}

const NON_FORMULA_CATEGORIES = new Set([
  'inggris',
  'sejarah',
  'budaya',
  'meme',
  'absurd',
  'kata',
  'refleks',
]);

const SKIP_TRIVIA_RE =
  /\b(apa simbol kimia|simbol kimia .* adalah|nomor atom|apa kepanjangan|siapa penemu|siapa yang dianggap|kode status http|bagian bunga|hewan yang berdarah|penyakit pada mata|nama satelit|satuan si|satuan resmi si|satuan hambatan|satuan daya|satuan untuk mengukur|berapa jumlah rusuk|berapa banyak simetri lipat|manakah bilangan prima|bilangan prima genap|angka romawi|nilai π|nilai pi|pendekatan 2 desimal|satu rim kertas|satu lusin|berapa derajat total sudut pada bangun segi empat|gerbang logika|tabel kebenaran|wib|wita|wit|sandi caesar|arah mata angin|berubah huruf|berapa kali angka|karakter penyusup|alfabet latin|urutan terbalik|urutan ke berapa)\b/i;

interface FormulaRule {
  test: (text: string) => boolean;
  hint: FormulaHint;
}

const FORMULA_RULES: FormulaRule[] = [
  // --- FISIKA & SAINS ---
  {
    test: (t) =>
      /energi kinetik/.test(t) &&
      /(massa|kg|kecepatan|m\/s|berapa)/.test(t),
    hint: {
      label: 'Energi Kinetik',
      formula: 'Ek = ½ × m × v²',
      note: 'm = massa (kg), v = kecepatan (m/s)',
    },
  },
  {
    test: (t) =>
      /energi potensial/.test(t) &&
      /(massa|kg|ketinggian|g\s*=|berapa)/.test(t),
    hint: {
      label: 'Energi Potensial Gravitasi',
      formula: 'Ep = m × g × h',
      note: 'm = massa (kg), g = gravitasi (m/s²), h = tinggi (m)',
    },
  },
  {
    test: (t) =>
      /(hukum ii newton|bermassa.*(?:percepatan|dipercepat)|gaya\s*\(f|f\s*=\s*m|percepatan.*m\/s²)/.test(t) &&
      /(kg|m\/s²|gaya|newton|percepatan|dipercepat)/.test(t),
    hint: {
      label: 'Hukum II Newton',
      formula: 'F = m × a',
      note: 'F = gaya (N), m = massa (kg), a = percepatan (m/s²)',
    },
  },
  {
    test: (t) =>
      /(hukum ohm|arus.*hambatan|tegangan listrik\s*\(v\)|hambatan\s*\(r\)|dialiri arus.*Ω)/.test(t),
    hint: {
      label: 'Hukum Ohm',
      formula: 'V = I × R',
      note: 'V = tegangan (V), I = arus (A), R = hambatan (Ω)',
    },
  },
  {
    test: (t) =>
      /daya listrik/.test(t) && /(volt|ampere|\bv\b|\bi\b|watt)/.test(t),
    hint: {
      label: 'Daya Listrik',
      formula: 'P = V × I',
      note: 'P = daya (W), V = tegangan (V), I = arus (A)',
    },
  },
  {
    test: (t) =>
      /\bdaya\b/.test(t) && /(usaha|joule|\bj\b)/.test(t) && /(detik|sekon|\bs\b|waktu)/.test(t),
    hint: {
      label: 'Daya Mekanik',
      formula: 'P = W / t',
      note: 'P = daya (W), W = usaha (J), t = waktu (s)',
    },
  },
  {
    test: (t) =>
      /\busaha\b/.test(t) && /(gaya|newton|\bn\b)/.test(t) && /(jarak|meter|perpindahan)/.test(t),
    hint: {
      label: 'Usaha',
      formula: 'W = F × s',
      note: 'W = usaha (J), F = gaya (N), s = perpindahan (m)',
    },
  },
  {
    test: (t) =>
      /(massa jenis|kerapatan|ρ\s*=)/.test(t) && /(massa|volume|kg|m³|cm³|g\/cm³|kg\/m³)/.test(t),
    hint: {
      label: 'Massa Jenis',
      formula: 'ρ = m / V  (atau  m = ρ × V)',
      note: 'ρ = massa jenis, m = massa, V = volume',
    },
  },
  {
    test: (t) =>
      /\btekanan\b/.test(t) && /(gaya|newton|luas|m²|cm²)/.test(t),
    hint: {
      label: 'Tekanan',
      formula: 'P = F / A',
      note: 'P = tekanan (Pa), F = gaya (N), A = luas bidang (m²)',
    },
  },

  // --- KONVERSI SUHU ---
  {
    test: (t) => /°c|celsius|celcius/.test(t) && /fahrenheit|°f/.test(t),
    hint: {
      label: 'Konversi Celsius ke Fahrenheit',
      formula: '°F = (9/5 × °C) + 32',
    },
  },
  {
    test: (t) => /fahrenheit|°f/.test(t) && /°c|celsius|celcius/.test(t),
    hint: {
      label: 'Konversi Fahrenheit ke Celsius',
      formula: '°C = 5/9 × (°F − 32)',
    },
  },
  {
    test: (t) => /°c|celsius|celcius/.test(t) && /kelvin|\bk\b/.test(t),
    hint: {
      label: 'Konversi Celsius ke Kelvin',
      formula: 'K = °C + 273',
    },
  },
  {
    test: (t) => /°c|celsius|celcius/.test(t) && /reamur|°r/.test(t),
    hint: {
      label: 'Konversi Celsius ke Reamur',
      formula: '°R = 4/5 × °C',
    },
  },

  // --- KECEPATAN, JARAK, WAKTU ---
  {
    test: (t) =>
      /(km\/jam|m\/s)/.test(t) &&
      /(jarak|waktu|berapa jam|berapa detik|menempuh|melaju|kecepatan)/.test(t),
    hint: {
      label: 'Kecepatan, Jarak & Waktu',
      formula: 'v = s / t  ·  s = v × t  ·  t = s / v',
      note: 'v = kecepatan, s = jarak, t = waktu',
    },
  },

  // --- GEOMETRI 3D ---
  {
    test: (t) => /volume/.test(t) && /kubus/.test(t),
    hint: {
      label: 'Volume Kubus',
      formula: 'V = s³ = s × s × s',
      note: 's = panjang rusuk/sisi',
    },
  },
  {
    test: (t) => /volume/.test(t) && /balok/.test(t),
    hint: {
      label: 'Volume Balok',
      formula: 'V = p × l × t',
      note: 'p = panjang, l = lebar, t = tinggi',
    },
  },
  {
    test: (t) => /volume/.test(t) && /tabung/.test(t),
    hint: {
      label: 'Volume Tabung',
      formula: 'V = π × r² × t',
      note: 'π ≈ 22/7 atau 3,14',
    },
  },
  {
    test: (t) => /volume/.test(t) && /kerucut/.test(t),
    hint: {
      label: 'Volume Kerucut',
      formula: 'V = ⅓ × π × r² × t',
      note: 'π ≈ 22/7 atau 3,14',
    },
  },
  {
    test: (t) => /volume/.test(t) && /\bbola\b/.test(t),
    hint: {
      label: 'Volume Bola',
      formula: 'V = ⁴⁄₃ × π × r³',
      note: 'π ≈ 22/7 atau 3,14',
    },
  },

  // --- GEOMETRI 2D ---
  {
    test: (t) => /sisi miring|pythagoras|hipotenusa/.test(t) && /segitiga/.test(t),
    hint: {
      label: 'Teorema Pythagoras',
      formula: 'c = √(a² + b²)',
      note: 'c = sisi miring, a & b = sisi tegak',
    },
  },
  {
    test: (t) => /luas/.test(t) && /persegi panjang/.test(t),
    hint: {
      label: 'Luas Persegi Panjang',
      formula: 'L = p × l',
    },
  },
  {
    test: (t) => /keliling/.test(t) && /persegi panjang/.test(t),
    hint: {
      label: 'Keliling Persegi Panjang',
      formula: 'K = 2 × (p + l)',
    },
  },
  {
    test: (t) => /luas/.test(t) && /\bpersegi\b/.test(t) && !/persegi panjang/.test(t),
    hint: {
      label: 'Luas Persegi',
      formula: 'L = s² = s × s',
    },
  },
  {
    test: (t) => /keliling/.test(t) && /\bpersegi\b/.test(t) && !/persegi panjang/.test(t),
    hint: {
      label: 'Keliling Persegi',
      formula: 'K = 4 × s',
    },
  },
  {
    test: (t) => /luas/.test(t) && /segitiga/.test(t),
    hint: {
      label: 'Luas Segitiga',
      formula: 'L = ½ × a × t',
      note: 'a = alas, t = tinggi',
    },
  },
  {
    test: (t) => /keliling/.test(t) && /segitiga/.test(t),
    hint: {
      label: 'Keliling Segitiga',
      formula: 'K = a + b + c',
    },
  },
  {
    test: (t) => /luas/.test(t) && /lingkaran/.test(t),
    hint: {
      label: 'Luas Lingkaran',
      formula: 'L = π × r²',
      note: 'π ≈ 22/7 atau 3,14',
    },
  },
  {
    test: (t) => /keliling/.test(t) && /lingkaran/.test(t),
    hint: {
      label: 'Keliling Lingkaran',
      formula: 'K = 2 × π × r',
      note: 'π ≈ 22/7 atau 3,14',
    },
  },
  {
    test: (t) => /luas/.test(t) && /trapesium/.test(t),
    hint: {
      label: 'Luas Trapesium',
      formula: 'L = ½ × (a + b) × t',
      note: 'a & b = sisi sejajar, t = tinggi',
    },
  },
  {
    test: (t) => /luas/.test(t) && /jajar genjang|jajargenjang/.test(t),
    hint: {
      label: 'Luas Jajar Genjang',
      formula: 'L = a × t',
    },
  },
  {
    test: (t) => /luas/.test(t) && /belah ketupat|layang-layang/.test(t),
    hint: {
      label: 'Luas Belah Ketupat / Layang-Layang',
      formula: 'L = ½ × d₁ × d₂',
    },
  },
  {
    test: (t) => /sudut dalam/.test(t) && /(segi|poligon|bangun)/.test(t),
    hint: {
      label: 'Jumlah Sudut Dalam Segi-n',
      formula: 'Σ sudut = (n − 2) × 180°',
      note: 'n = jumlah sisi bangun',
    },
  },
  {
    test: (t) => /diagonal/.test(t) && /(segi|poligon|bangun)/.test(t) && !/segi empat/.test(t),
    hint: {
      label: 'Banyak Diagonal Segi-n',
      formula: 'D = n × (n − 3) / 2',
      note: 'n = jumlah sisi bangun',
    },
  },
  {
    test: (t) => /sudut segitiga/.test(t) && /sudut ketiga/.test(t),
    hint: {
      label: 'Jumlah Sudut Segitiga',
      formula: '∠C = 180° − (∠A + ∠B)',
    },
  },
  {
    test: (t) => /sudut/.test(t) && /jarum jam/.test(t),
    hint: {
      label: 'Sudut Jarum Jam',
      formula: 'θ = |30 × jam − 5,5 × menit|',
      note: 'Ambil sudut terkecil (≤ 180°)',
    },
  },
  {
    test: (t) => /radian/.test(t) && /°|derajat/.test(t),
    hint: {
      label: 'Derajat ke Radian',
      formula: 'rad = derajat × (π / 180°)',
    },
  },

  // --- SISTEM BILANGAN & DATA KOMPUTER ---
  {
    test: (t) => /biner/.test(t) && /desimal/.test(t),
    hint: {
      label: 'Konversi Biner ↔ Desimal',
      formula: 'Desimal = Σ (digit × 2ⁿ)',
      note: 'pangkat n dimulai dari kanan (0, 1, 2, ...)',
    },
  },
  {
    test: (t) => /heksadesimal|hex/.test(t) && /desimal/.test(t),
    hint: {
      label: 'Konversi Heksadesimal ke Desimal',
      formula: 'Desimal = Σ (digit × 16ⁿ)',
      note: 'A=10, B=11, C=12, D=13, E=14, F=15',
    },
  },
  {
    test: (t) => /\b(gb|mb|kb)\b/.test(t) && /\b(gb|mb|kb)\b/.test(t) && /(setara|berapa|sama dengan|konversi)/.test(t),
    hint: {
      label: 'Konversi Ukuran Data (Biner)',
      formula: '1 GB = 1024 MB  ·  1 MB = 1024 KB',
    },
  },
  {
    test: (t) => /\bbyte\b/.test(t) && /\bbit\b/.test(t),
    hint: {
      label: 'Konversi Byte ↔ Bit',
      formula: '1 byte = 8 bit',
    },
  },

  // --- BARISAN, DERET & ALJABAR ---
  {
    test: (t) => /barisan aritmatika|deret aritmatika/.test(t) && /jumlah .* suku pertama/.test(t),
    hint: {
      label: 'Jumlah Deret Aritmatika',
      formula: 'Sn = (n / 2) × (2a + (n − 1) × b)',
      note: 'a = suku awal, b = beda, n = banyak suku',
    },
  },
  {
    test: (t) => /barisan aritmatika/.test(t) && /suku ke-/.test(t),
    hint: {
      label: 'Barisan Aritmatika',
      formula: 'Un = a + (n − 1) × b',
      note: 'a = suku awal, b = beda tetap',
    },
  },
  {
    test: (t) => /barisan geometri/.test(t) && /suku ke-/.test(t),
    hint: {
      label: 'Barisan Geometri',
      formula: 'Un = a × r^(n−1)',
      note: 'a = suku awal, r = rasio pengali',
    },
  },
  {
    test: (t) => /jumlah bilangan asli dari 1 sampai/.test(t),
    hint: {
      label: 'Rumus Gauss (Jumlah 1..n)',
      formula: 'Sn = n × (n + 1) / 2',
    },
  },
  {
    test: (t) => /log₁₀|log\(|logaritma/.test(t),
    hint: {
      label: 'Definisi Logaritma',
      formula: 'logₐ(b) = c  ⇔  aᶜ = b',
    },
  },
  {
    test: (t) => /faktorial|\d+!/.test(t),
    hint: {
      label: 'Faktorial',
      formula: 'n! = n × (n − 1) × ... × 1',
    },
  },
  {
    test: (t) => /\d+\s*²\s*[−-]\s*\d+\s*²/.test(t),
    hint: {
      label: 'Selisih Kuadrat',
      formula: 'a² − b² = (a − b)(a + b)',
    },
  },
  {
    test: (t) => /\d+x\s*[+−-]\s*\d+\s*=\s*-?\d+/.test(t) || /\bx\s*[+−-]\s*\d+\s*=\s*-?\d+/.test(t),
    hint: {
      label: 'Persamaan Linear Satu Variabel',
      formula: 'ax ± b = c  ⇒  x = (c ∓ b) / a',
    },
  },
  {
    test: (t) => /jika x\s*=\s*-?\d+/.test(t) && /x²|x\^2/.test(t),
    hint: {
      label: 'Substitusi Nilai x',
      formula: 'Ganti x dengan angka lalu kerjakan pangkat dulu',
    },
  },
  {
    test: (t) => /⁰/.test(t) && /nilai/.test(t),
    hint: {
      label: 'Sifat Pangkat Nol',
      formula: 'a⁰ = 1  (untuk a ≠ 0)',
    },
  },

  // --- PERSENTASE, DISKON, UNTUNG & PERBANDINGAN ---
  {
    test: (t) => /(diskon|didiskon)/.test(t) && /%/.test(t),
    hint: {
      label: 'Harga Setelah Diskon',
      formula: 'Harga akhir = harga − (diskon% × harga)',
    },
  },
  {
    test: (t) => /untung/.test(t) && /%/.test(t) && /(modal|harga jual)/.test(t),
    hint: {
      label: 'Harga Jual & Untung',
      formula: 'Harga jual = modal + (untung% × modal)',
    },
  },
  {
    test: (t) => /harga naik/.test(t) && /%/.test(t),
    hint: {
      label: 'Kenaikan Persentase',
      formula: 'Harga baru = harga awal + (naik% × harga awal)',
    },
  },
  {
    test: (t) => /\d+%\s*dari\s*/.test(t),
    hint: {
      label: 'Persentase',
      formula: 'Nilai = (p / 100) × total',
    },
  },
  {
    test: (t) => /perbandingan/.test(t) && /\d+\s*:\s*\d+/.test(t),
    hint: {
      label: 'Perbandingan',
      formula: 'Bagian = (rasio bagian / jumlah rasio) × total',
    },
  },
  {
    test: (t) => /pekerja/.test(t) && /hari/.test(t),
    hint: {
      label: 'Perbandingan Berbalik Nilai',
      formula: 'p₁ × t₁ = p₂ × t₂',
      note: 'p = banyak pekerja, t = lama waktu (hari)',
    },
  },

  // --- FPB, KPK, MODULO, STATISTIKA & PELUANG ---
  {
    test: (t) => /\bkpk\b|kelipatan persekutuan terkecil/.test(t),
    hint: {
      label: 'Hubungan KPK & FPB',
      formula: 'KPK(a, b) = (a × b) / FPB(a, b)',
    },
  },
  {
    test: (t) => /sisa pembagian|modulo/.test(t),
    hint: {
      label: 'Sisa Pembagian (Modulo)',
      formula: 'n = q × pembagi + sisa  (0 ≤ sisa < pembagi)',
    },
  },
  {
    test: (t) =>
      /(rata-rata|\bmean\b)/.test(t) &&
      /(dari\s+(tiga|dua|empat|lima|angka|bilangan|data|nilai|\d)|:\s*\d|\d+,\s*\d+)/.test(t) &&
      !/(suhu rata-rata|tubuh manusia|sidik jari|berapa lama|berapa persen)/.test(t),
    hint: {
      label: 'Rata-Rata (Mean)',
      formula: 'x̄ = (jumlah semua nilai) / banyak data',
    },
  },
  {
    test: (t) => /\bmedian\b/.test(t),
    hint: {
      label: 'Median',
      formula: 'Urutkan data, lalu ambil nilai tepat di tengah',
    },
  },
  {
    test: (t) => /\bpeluang\b/.test(t),
    hint: {
      label: 'Peluang Kejadian',
      formula: 'P(A) = n(A) / n(S)',
      note: 'n(A) = kejadian diinginkan, n(S) = semua kemungkinan',
    },
  },
  {
    test: (t) => /ruang sampel/.test(t),
    hint: {
      label: 'Aturan Perkalian Ruang Sampel',
      formula: 'n(S) = n₁ × n₂',
    },
  },

  // --- KONVERSI SATUAN & LOGIKA ANTREAN ---
  {
    test: (t) => /antrean/.test(t) && /dari depan/.test(t) && /dari belakang/.test(t),
    hint: {
      label: 'Jumlah Orang dalam Antrean',
      formula: 'Total = posisi depan + posisi belakang − 1',
    },
  },
  {
    test: (t) => /kilometer/.test(t) && /meter/.test(t),
    hint: {
      label: 'Konversi Jarak',
      formula: '1 km = 1.000 meter',
    },
  },
  {
    test: (t) => /\bjam\b/.test(t) && /\bmenit\b/.test(t) && /(berapa menit|sama dengan)/.test(t),
    hint: {
      label: 'Konversi Waktu',
      formula: '1 jam = 60 menit',
    },
  },
  {
    test: (t) => /\bhari\b/.test(t) && /\bjam\b/.test(t) && /(berapa jam|sama dengan)/.test(t),
    hint: {
      label: 'Konversi Waktu',
      formula: '1 hari = 24 jam',
    },
  },
];

export function detectQuestionFormula(
  input: string | FormulaQuestionInput | null | undefined
): FormulaHint | null {
  if (!input) return null;
  const isObj = typeof input === 'object';
  const rawQuestion = isObj ? input.question : input;
  const explicitFormula = isObj ? input.formula?.trim() : '';
  if (explicitFormula) {
    return {
      label: 'Rumus',
      formula: explicitFormula,
    };
  }
  const text = (rawQuestion || '').trim();
  if (!text) return null;

  const category = isObj ? (input.category || '').toLowerCase() : '';
  if (category && NON_FORMULA_CATEGORIES.has(category)) {
    return null;
  }

  const lower = text.toLowerCase();
  if (SKIP_TRIVIA_RE.test(lower)) {
    return null;
  }

  for (const rule of FORMULA_RULES) {
    if (rule.test(lower)) {
      return rule.hint;
    }
  }
  return null;
}
