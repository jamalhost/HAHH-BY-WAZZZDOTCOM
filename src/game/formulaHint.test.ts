import test from 'node:test';
import assert from 'node:assert/strict';
import { detectQuestionFormula } from './formulaHint';

test('returns explicit formula when provided on question object', () => {
  const hint = detectQuestionFormula({
    question: 'Hitung gaya pegas.',
    category: 'sains',
    formula: 'F = k × Δx',
  });
  assert.ok(hint);
  assert.equal(hint.formula, 'F = k × Δx');
});

test('detects geometry formulas accurately', () => {
  assert.equal(
    detectQuestionFormula('Luas persegi panjang dengan panjang 12 cm dan lebar 5 cm adalah...')?.formula,
    'L = p × l'
  );
  assert.equal(
    detectQuestionFormula('Berapakah keliling persegi panjang berukuran 8 cm × 5 cm?')?.formula,
    'K = 2 × (p + l)'
  );
  assert.equal(
    detectQuestionFormula('Hitung luas segitiga dengan alas 10 cm dan tinggi 6 cm.')?.formula,
    'L = ½ × a × t'
  );
  assert.equal(
    detectQuestionFormula('Luas lingkaran dengan jari-jari 7 cm (π = 22/7) adalah?')?.formula,
    'L = π × r²'
  );
  assert.equal(
    detectQuestionFormula('Berapakah volume balok berukuran panjang 6 cm, lebar 3 cm, dan tinggi 4 cm?')?.formula,
    'V = p × l × t'
  );
  assert.equal(
    detectQuestionFormula('Volume kubus dengan panjang rusuk 3 cm adalah?')?.formula,
    'V = s³ = s × s × s'
  );
  assert.equal(
    detectQuestionFormula('Sisi miring segitiga siku-siku dengan sisi tegak 3 cm dan 4 cm adalah?')?.formula,
    'c = √(a² + b²)'
  );
  assert.equal(
    detectQuestionFormula('Berapakah jumlah seluruh sudut dalam pada bangun datar segilima (segi-5)?')?.formula,
    'Σ sudut = (n − 2) × 180°'
  );
});

test('detects physics, temperature, and speed formulas', () => {
  assert.equal(
    detectQuestionFormula('Benda bermassa 5 kg diberi percepatan 3 m/s². Berapa gaya (F) yang bekerja?')?.formula,
    'F = m × a'
  );
  assert.equal(
    detectQuestionFormula('Rangkaian dialiri arus 2 A dengan hambatan 10 Ω. Berapa tegangan listrik (V)?')?.formula,
    'V = I × R'
  );
  assert.equal(
    detectQuestionFormula('Benda bermassa 4 kg berada di ketinggian 5 m (g = 10 m/s²). Berapa energi potensialnya?')?.formula,
    'Ep = m × g × h'
  );
  assert.ok(
    detectQuestionFormula('Hitung energi kinetik benda bermassa 2 kg bergerak 6 m/s.')?.formula.includes('½ × m × v²')
  );
  assert.equal(
    detectQuestionFormula('Berapakah suhu 25°C dalam skala Fahrenheit (°F)?')?.formula,
    '°F = (9/5 × °C) + 32'
  );
  assert.equal(
    detectQuestionFormula('Suhu 27°C jika dikonversi ke Kelvin menjadi...')?.formula,
    'K = °C + 273'
  );
  assert.ok(
    detectQuestionFormula('Sebuah kendaraan melaju konstan 60 km/jam selama 3 jam. Berapa total jarak tempuhnya?')?.formula.includes('s = v × t')
  );
});

test('detects algebra, progression, discount, statistics, and queue formulas', () => {
  assert.ok(
    detectQuestionFormula('Jika 3x + 5 = 20, berapakah nilai x?')?.formula.includes('x = (c ∓ b) / a')
  );
  assert.equal(
    detectQuestionFormula('Pada barisan aritmatika 3, 7, 11, ..., berapa nilai suku ke-8?')?.formula,
    'Un = a + (n − 1) × b'
  );
  assert.equal(
    detectQuestionFormula('Berapa jumlah 5 suku pertama deret aritmatika dengan suku awal 2 dan beda 3?')?.formula,
    'Sn = (n / 2) × (2a + (n − 1) × b)'
  );
  assert.equal(
    detectQuestionFormula('Diketahui barisan geometri 2, 6, 18, ... Berapakah suku ke-5?')?.formula,
    'Un = a × r^(n−1)'
  );
  assert.equal(
    detectQuestionFormula('Harga barang Rp100.000 mendapat diskon 20%. Berapa harga yang harus dibayar?')?.formula,
    'Harga akhir = harga − (diskon% × harga)'
  );
  assert.equal(
    detectQuestionFormula('Berapakah rata-rata dari tiga bilangan: 10, 14, dan 18?')?.formula,
    'x̄ = (jumlah semua nilai) / banyak data'
  );
  assert.equal(
    detectQuestionFormula('Dalam satu antrean, posisi Dina urutan ke-4 dari depan dan ke-6 dari belakang. Ada berapa orang seluruhnya?')?.formula,
    'Total = posisi depan + posisi belakang − 1'
  );
  assert.equal(
    detectQuestionFormula('Berapakah 15² − 7²?')?.formula,
    'a² − b² = (a − b)(a + b)'
  );
});

test('returns null on trivia, non-formula categories, and basic arithmetic', () => {
  assert.equal(detectQuestionFormula('Berapakah hasil dari 8 × 9?'), null);
  assert.equal(detectQuestionFormula('Berapakah hasil dari 15 + 27?'), null);
  assert.equal(detectQuestionFormula('Apa simbol kimia untuk unsur Oksigen?'), null);
  assert.equal(detectQuestionFormula('Apa satuan SI (Sistem Internasional) untuk besaran Gaya?'), null);
  assert.equal(detectQuestionFormula('Berapa jumlah rusuk pada sebuah kubus?'), null);
  assert.equal(detectQuestionFormula('Siapa penemu lampu pijar?'), null);
  assert.equal(
    detectQuestionFormula('Apa nama fenomena naiknya suhu rata-rata permukaan Bumi akibat penumpukan gas rumah kaca?'),
    null
  );
  assert.equal(
    detectQuestionFormula('Berapa persen rata-rata tubuh manusia dewasa yang tersusun dari air?'),
    null
  );
  assert.equal(
    detectQuestionFormula('Sebuah benda bermassa 2 kg dipercepat 3 m/s². Berapakah besar gaya (F = m·a)?')?.formula,
    'F = m × a'
  );
  assert.equal(
    detectQuestionFormula({
      question: 'Luas persegi panjang dalam bahasa Inggris adalah...',
      category: 'inggris',
    }),
    null
  );
});
