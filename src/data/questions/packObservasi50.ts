import { Question } from '../../types';
import { expandQuestions, QuestionTuple } from './helpers';

const ROWS: QuestionTuple[] = [
  ['obs-x001', 'Hitung jumlah huruf "a" pada kalimat: "Saya makan banana setiap malam"', ['8', '9', '10', '11'], 2, 'S-a-y-a (2) m-a-k-a-n (2) b-a-n-a-n-a (3) s-e-t-i-a-p (1) m-a-l-a-m (2) = 10 huruf a!', 'sedang', 14],
  ['obs-x002', 'Simbol mana yang BERBEDA dari lainnya: ● ● ● ○ ● ● ?', ['Pertama', 'Kedua', 'Keempat', 'Keenam'], 2, 'Simbol ke-4 adalah lingkaran kosong (○), sisanya terisi (●).', 'mudah', 10],
  ['obs-x003', 'Temukan angka yang berbeda pada deret: 88 88 88 8B 88 88', ['Posisi 2', 'Posisi 3', 'Posisi 4', 'Posisi 6'], 2, 'Posisi ke-4 berisi angka 8 dan huruf kapital B (8B).', 'mudah', 10],
  ['obs-x004', 'Berapa jumlah tanda seru (!) di sini: "HAH?! WAH!! SERIUS?! GAS!!!"', ['5', '6', '7', '8'], 2, '1 + 2 + 1 + 3 = 7 tanda seru!', 'mudah', 12],
  ['obs-x005', 'Mana kata yang ejaannya SALAH di sini?', ['Kreativitas', 'Efektifitas', 'Kualitas', 'Analisis'], 1, 'Ejaan bakunya adalah "Efektivitas" (pakai v, bukan f).', 'sedang', 12],
  ['obs-x006', 'Hitung ada berapa huruf kapital pada teks: "HaH?!KuIsGeNz!"', ['6', '7', '8', '9'], 0, 'Huruf kapitalnya adalah H, H, K, I, G, N — tepat 6 huruf kapital!', 'sedang', 14],
  ['obs-x007', 'Temukan angka "9" yang menyempil: 66666696666', ['Posisi 6', 'Posisi 7', 'Posisi 8', 'Posisi 9'], 1, 'Enam angka 6 di depan, lalu angka 9 tepat di posisi ke-7.', 'mudah', 10],
  ['obs-x008', 'Berapa jumlah kata di kalimat ini: "Aku suka kuis seru dan lucu banget"?', ['6', '7', '8', '9'], 1, 'Aku(1) suka(2) kuis(3) seru(4) dan(5) lucu(6) banget(7) = 7 kata.', 'mudah', 10],
  ['obs-x009', 'Mana pasangan huruf kembar yang hilang: AA BB CC __ EE?', ['DD', 'DE', 'DF', 'ED'], 0, 'Pola huruf ganda berurutan: AA, BB, CC, DD, EE.', 'mudah', 10],
  ['obs-x010', 'Mana kode yang BERBEDA: X7K9 - X7K9 - X7R9 - X7K9', ['Pertama', 'Kedua', 'Ketiga', 'Keempat'], 2, 'Kode ketiga memakai huruf R (X7R9), bukan K.', 'mudah', 10],
  ['obs-x011', 'Berapa jumlah emoji bintang di sini: ⭐⭐✨⭐⭐★⭐?', ['5', '6', '7', '4'], 0, 'Hanya ada 5 emoji bintang kuning ⭐; dua lainnya adalah ✨ dan ★.', 'sedang', 12],
  ['obs-x012', 'Kata mana yang muncul DUA kali: kopi teh susu kopi jus matcha?', ['teh', 'susu', 'kopi', 'jus'], 2, '"kopi" muncul di posisi pertama dan keempat.', 'mudah', 10],
  ['obs-x013', 'Temukan angka genap satu-satunya di sini: 13, 27, 45, 58, 71, 93', ['27', '45', '58', '93'], 2, '58 berakhiran 8 sehingga satu-satunya bilangan genap.', 'mudah', 10],
  ['obs-x014', 'Hitung jumlah angka "1" pada barisan: 10110100110', ['4', '5', '6', '7'], 2, '1-0-1-1-0-1-0-0-1-1-0 berisi 6 angka 1.', 'sedang', 12],
  ['obs-x015', 'Mana buah yang tertulis terbalik: "L-E-P-A"?', ['Apel', 'Pear', 'Lepa', 'Pala'], 0, 'L-E-P-A dibaca dari kanan ke kiri menjadi A-P-E-L.', 'mudah', 10],
  ['obs-x016', 'Jika kamu membaca warna tulisan "MERAH" tapi warnanya BIRU, huruf kedua dari kata tersebut adalah?', ['I', 'E', 'R', 'A'], 1, 'Fokus pada kata "MERAH": huruf keduanya adalah E.', 'mudah', 10, true],
  ['obs-x017', 'Berapa huruf vokal (a,i,u,e,o) dalam kata "INDONESIA"?', ['3', '4', '5', '6'], 2, 'I-O-E-I-A -> tepat 5 huruf vokal!', 'mudah', 12],
  ['obs-x018', 'Mana pasangan tanda kurung yang TIDAK seimbang?', ['(())', '()()', '(()()', '(())()'], 2, '(()() memiliki 3 kurung buka dan hanya 2 kurung tutup.', 'sedang', 12],
];

export const PACK_OBSERVASI_50: Question[] = expandQuestions('observasi', ROWS);
