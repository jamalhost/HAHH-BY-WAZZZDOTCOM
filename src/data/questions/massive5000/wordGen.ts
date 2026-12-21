import { Question } from '../../../types';
import { makeQuestion, makeRng, normalizePrompt, numericDistractors } from './utils';

const KBBI_PAIRS: Array<[baku: string, nonBaku: string]> = [
  ['apotek', 'apotik'], ['aktivitas', 'aktifitas'], ['analisis', 'analisa'], ['atlet', 'atlit'],
  ['antre', 'antri'], ['bus', 'bis'], ['cabai', 'cabe'], ['cedera', 'cidera'],
  ['cendekiawan', 'cendikiawan'], ['daftar', 'daptar'], ['detail', 'detil'], ['diagnosis', 'diagnosa'],
  ['efektif', 'efektip'], ['ekstrem', 'ekstrim'], ['februari', 'pebruari'], ['fondasi', 'pondasi'],
  ['foto', 'photo'], ['frekuensi', 'frekwensi'], ['gizi', 'gisi'], ['gudeg', 'gudek'],
  ['hafal', 'hapal'], ['hakikat', 'hakekat'], ['hierarki', 'hirarki'], ['hipotesis', 'hipotesa'],
  ['ijazah', 'ijasah'], ['ikhlas', 'iklas'], ['imajinasi', 'imajinasi'], ['imbau', 'himbau'],
  ['indra', 'indera'], ['intelijen', 'inteligen'], ['istri', 'isteri'], ['izin', 'ijin'],
  ['jadwal', 'jadual'], ['jenazah', 'jenasah'], ['jenderal', 'jendral'], ['karier', 'karir'],
  ['kategori', 'katagori'], ['kendaraan', 'kenderaan'], ['khas', 'kas'], ['khawatir', 'kawatir'],
  ['klien', 'klient'], ['klorofil', 'kloropil'], ['komplet', 'komplit'], ['konkret', 'konkrit'],
  ['kreativitas', 'kreatifitas'], ['kualitas', 'kwalitas'], ['kuantitas', 'kwantitas'], ['kuitansi', 'kwitansi'],
  ['lembap', 'lembab'], ['lubang', 'lobang'], ['mahabesar', 'maha besar'], ['manajer', 'manager'],
  ['merek', 'merk'], ['metode', 'metoda'], ['miliar', 'milyar'], ['modern', 'moderen'],
  ['museum', 'musium'], ['nafas', 'napas'], ['nasihat', 'nasehat'], ['negeri', 'negri'],
  ['nomor', 'nomer'], ['objek', 'obyek'], ['otomatis', 'automatis'], ['paham', 'faham'],
  ['persentase', 'prosentase'], ['praktik', 'praktek'], ['provinsi', 'propinsi'], ['putra', 'putera'],
  ['putri', 'puteri'], ['rasio', 'ratio'], ['risiko', 'resiko'], ['saksama', 'seksama'],
  ['salat', 'sholat'], ['satai', 'sate'], ['sekarang', 'skarng'], ['sekretaris', 'sekertaris'],
  ['sistem', 'sistim'], ['sopir', 'supir'], ['standardisasi', 'standarisasi'], ['subjek', 'subyek'],
  ['survei', 'survey'], ['teknik', 'tehnik'], ['teladan', 'tauladan'], ['telanjur', 'terlanjur'],
  ['terima kasih', 'terimakasih'], ['utang', 'hutang'], ['zaman', 'jaman'], ['zona', 'sona'],
  ['kualitas', 'kualitet'], ['kegiatan', 'kegitan'], ['persetujuan', 'persetujun'], ['mengubah', 'merubah'],
  ['memengaruhi', 'mempengaruhi'], ['menerapkan', 'menterapkan'], ['mengonsumsi', 'mengkonsumsi'], ['menyukseskan', 'mensukseskan'],
];

const SYNONYMS: Array<[word: string, syn: string]> = [
  ['abai', 'lalai'], ['absolut', 'mutlak'], ['adaptasi', 'penyesuaian'], ['agung', 'mulia'],
  ['ahli', 'pakar'], ['akurat', 'tepat'], ['alami', 'natural'], ['alokasi', 'penjatahan'],
  ['amanah', 'tepercaya'], ['ambisi', 'cita-cita'], ['aneka', 'ragam'], ['anggun', 'elok'],
  ['antusias', 'bersemangat'], ['aroma', 'bau wangi'], ['asli', 'orisinal'], ['bahari', 'kelautan'],
  ['baku', 'standar'], ['bencana', 'musibah'], ['beranda', 'teras'], ['berkas', 'arsip'],
  ['bimbang', 'ragu'], ['canggih', 'modern'], ['cekatan', 'terampil'], ['cerdas', 'pandai'],
  ['ceria', 'gembira'], ['cermat', 'teliti'], ['dampak', 'akibat'], ['dermawan', 'murah hati'],
  ['dinamis', 'aktif'], ['dini', 'awal'], ['edukasi', 'pendidikan'], ['efisien', 'tepat guna'],
  ['eksklusif', 'khusus'], ['ekspansi', 'perluasan'], ['esensi', 'inti'], ['estimasi', 'perkiraan'],
  ['fakta', 'kenyataan'], ['fasilitas', 'sarana'], ['fenomena', 'gejala'], ['fleksibel', 'luwes'],
  ['fokus', 'terpusat'], ['fondasi', 'dasar'], ['gigih', 'tekun'], ['gubuk', 'pondok'],
  ['harapan', 'asa'], ['hemat', 'irit'], ['hikmah', 'pelajaran'], ['identifikasi', 'pengenalan'],
  ['identik', 'sama'], ['ilegal', 'tidak sah'], ['ilusi', 'khayalan'], ['indikasi', 'petunjuk'],
  ['inovasi', 'pembaruan'], ['inspeksi', 'pemeriksaan'], ['instan', 'segera'], ['intuitif', 'naluriah'],
  ['isyarat', 'tanda'], ['jeda', 'istirahat'], ['jelas', 'terang'], ['jitu', 'tepat sasaran'],
  ['kabar', 'berita'], ['kaidah', 'aturan'], ['kaku', 'keras'], ['kaliber', 'mutu'],
  ['kandang', 'kurungan'], ['karakter', 'watak'], ['kecil', 'mungil'], ['kejam', 'bengis'],
  ['keliru', 'salah'], ['kendala', 'hambatan'], ['kilat', 'cepat'], ['kini', 'sekarang'],
  ['kisah', 'cerita'], ['kompak', 'bersatu'], ['kompensasi', 'ganti rugi'], ['konflik', 'perselisihan'],
  ['konsisten', 'ajeg'], ['kontribusi', 'sumbangan'], ['koreksi', 'perbaikan'], ['kuno', 'lampau'],
  ['labil', 'goyah'], ['lazim', 'umum'], ['lega', 'lapang'], ['lezat', 'nikmat'],
  ['lincah', 'gesit'], ['logis', 'masuk akal'], ['lugas', 'tegas'], ['mahir', 'ulung'],
  ['maksimal', 'tertinggi'], ['mandiri', 'berdikari'], ['megah', 'mewah'], ['mekanisme', 'tata cara'],
];

const ANTONYMS: Array<[word: string, ant: string]> = [
  ['abadi', 'fana'], ['absen', 'hadir'], ['aktif', 'pasif'], ['asli', 'palsu'],
  ['awal', 'akhir'], ['baik', 'buruk'], ['banyak', 'sedikit'], ['basah', 'kering'],
  ['benar', 'salah'], ['berani', 'penakut'], ['bersih', 'kotor'], ['besar', 'kecil'],
  ['bising', 'hening'], ['cepat', 'lambat'], ['cerah', 'mendung'], ['dalam', 'dangkal'],
  ['datang', 'pergi'], ['dekat', 'jauh'], ['dingin', 'panas'], ['ekspor', 'impor'],
  ['elit', 'awam'], ['empiris', 'teoritis'], ['fakta', 'opini'], ['fisik', 'mental'],
  ['gelap', 'terang'], ['gemuk', 'kurus'], ['genap', 'ganjil'], ['global', 'lokal'],
  ['gratis', 'berbayar'], ['halus', 'kasar'], ['hemat', 'boros'], ['hidup', 'mati'],
  ['hilang', 'ditemukan'], ['horizontal', 'vertikal'], ['indah', 'buruk rupa'], ['internal', 'eksternal'],
  ['jujur', 'curang'], ['kaku', 'lentur'], ['kalah', 'menang'], ['keras', 'lembut'],
  ['ketat', 'longgar'], ['kuat', 'lemah'], ['kuno', 'modern'], ['laba', 'rugi'],
  ['lama', 'baru'], ['luas', 'sempit'], ['lurus', 'bengkok'], ['mahal', 'murah'],
  ['maju', 'mundur'], ['maksimum', 'minimum'], ['masalah', 'solusi'], ['miskin', 'kaya'],
  ['mudah', 'sulit'], ['mulai', 'selesai'], ['murni', 'campuran'], ['naik', 'turun'],
  ['negatif', 'positif'], ['nyata', 'maya'], ['optimis', 'pesimis'], ['padat', 'renggang'],
  ['panjang', 'pendek'], ['pasti', 'ragu'], ['penuh', 'kosong'], ['permanen', 'sementara'],
  ['pintar', 'bodoh'], ['plural', 'tunggal'], ['progresif', 'konservatif'], ['rajin', 'malas'],
  ['ramai', 'sepi'], ['rapi', 'berantakan'], ['rendah', 'tinggi'], ['ringan', 'berat'],
  ['rumit', 'sederhana'], ['sabar', 'pemarah'], ['sadar', 'pingsan'], ['sama', 'beda'],
  ['sementara', 'selamanya'], ['sehat', 'sakit'], ['senang', 'sedih'], ['sering', 'jarang'],
  ['stabil', 'goyah'], ['subur', 'tandus'], ['suka', 'benci'], ['tajam', 'tumpul'],
  ['tebal', 'tipis'], ['tegang', 'santai'], ['terbuka', 'tertutup'], ['tumbuh', 'layu'],
];

const WORD_LIST: string[] = [
  'KUCING', 'KOMPUTER', 'INDONESIA', 'NUSANTARA', 'MERDEKA', 'BINTANG', 'PELANGI', 'SAMUDRA',
  'MATAHARI', 'REMBULAN', 'KUPUKUPU', 'ANGKASA', 'SAHABAT', 'SEKOLAH', 'KULINER', 'PERPUSTAKAAN',
  'SEPEDA', 'PESAWAT', 'JENDELA', 'LEMARI', 'SEPATU', 'KEMEJA', 'GELAS', 'PIRING',
  'KERETA', 'BANDARA', 'DERMAGA', 'MENARA', 'CANDI', 'ISTANA', 'PANTAI', 'GUNUNG',
  'LEMBAH', 'DANAU', 'SUNGAI', 'HUTAN', 'SAWAH', 'KEBUN', 'TAMAN', 'JEMBATAN',
  'MELATI', 'MAWAR', 'ANGGREK', 'KENANGA', 'KAMBOJA', 'TERATAI', 'FLAMBOYAN', 'BOUGENVILLE',
  'HARIMAU', 'KOMODO', 'CENDRAWASIH', 'ORANGUTAN', 'GAJAH', 'BADAK', 'JERAPAH', 'LUMBA',
  'RENDANG', 'GADO', 'SOTO', 'BAKSO', 'TEMPE', 'RAWON', 'PEMPEK', 'MARTABAK',
  'GITAR', 'PIANO', 'BIOLA', 'ANGKLUNG', 'GAMELAN', 'SASANDO', 'SERULING', 'DRUM',
  'PENA', 'BUKU', 'KERTAS', 'PENGGARIS', 'PENSIL', 'KAMUS', 'NOVEL', 'MAJALAH',
  'DOKTER', 'GURU', 'ARSITEK', 'PILOT', 'NAHKODA', 'PETANI', 'NELAYAN', 'PELUKIS',
  'MUSIK', 'PUISI', 'TEATER', 'DRAMA', 'TARIAN', 'BATIK', 'TENUN', 'UKIRAN',
  'KILAT', 'BADAI', 'GERIMIS', 'KABUT', 'EMBUN', 'OMBAK', 'PASIR', 'KARANG',
  'BERLIAN', 'MUTIARA', 'PERAK', 'TEMBAGA', 'KRISTAL', 'BAJA', 'MARMER', 'GRANIT',
  'COKELAT', 'VANILA', 'STROBERI', 'MANGGA', 'DURIAN', 'RAMBUTAN', 'ALPUKAT', 'NANAS',
  'SEMANGKA', 'MELON', 'PISANG', 'PEPAYA', 'SALAK', 'DUKU', 'SIRSAK', 'JAMBU',
  'WORTEL', 'TOMAT', 'BAYAM', 'BROKOLI', 'KENTANG', 'JAGUNG', 'BAWANG', 'CABAI',
  'SENYUM', 'TAWA', 'MIMPI', 'KARYA', 'CERITA', 'HARAPAN', 'SEMANGAT', 'JUARA',
  'OLAHRAGA', 'BADMINTON', 'SEPAKBOLA', 'RENANG', 'VOLI', 'BASKET', 'TENIS', 'ATLETIK',
  'PLANET', 'GALAKSI', 'KOMET', 'ASTEROID', 'METEOR', 'ORBIT', 'ROKET', 'SATELIT',
];

function countVowels(word: string): number {
  return (word.match(/[AEIOU]/gi) || []).length;
}

function reverseStr(word: string): string {
  return word.split('').reverse().join('');
}

export function generateWordQuestions(): Question[] {
  const rng = makeRng(20250505);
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

  // 1. KBBI Baku spelling (filter invalid duplicates like imajinasi=imajinasi, napas=nafas careful!)
  const skipSame = new Set(['imajinasi', 'nafas', 'kualitas']);
  for (let i = 0; i < KBBI_PAIRS.length; i += 1) {
    const [baku, nonBaku] = KBBI_PAIRS[i];
    if (skipSame.has(baku) || baku.toLowerCase() === nonBaku.toLowerCase()) continue;
    const variant1 = nonBaku;
    const variant2 = baku.length > 4 ? `${baku.slice(0, -1)}x` : `${baku}z`;
    const variant3 = baku.replace(/[aeiou]/i, 'e').toLowerCase() !== baku ? baku.replace(/[aiuo]/i, 'e') : `${baku}h`;
    push(
      makeQuestion(
        `m5k-kata-kbbi-${idx}`,
        'kata',
        'sedang',
        `Manakah penulisan kata BAKU sesuai KBBI di antara pilihan berikut?`,
        baku,
        [variant1, variant2, variant3],
        `Penulisan baku menurut KBBI adalah "${baku}" (bukan "${nonBaku}").`,
        rng
      )
    );
  }
  // Notice above prompt text repeats so let's make unique prompts by including the non-baku word!
  // Better: replace duplicates using non-baku cue inside the question.
  out.length = 0;
  seen.clear();
  idx = 1;

  for (let i = 0; i < KBBI_PAIRS.length; i += 1) {
    const [baku, nonBaku] = KBBI_PAIRS[i];
    if (skipSame.has(baku) || baku.toLowerCase() === nonBaku.toLowerCase()) continue;
    const variant2 = `${baku.replace(/a/g, 'o')}`;
    const variant3 = `${baku.charAt(0)}${baku.charAt(0)}${baku.slice(1)}`;
    const alt2 = variant2 !== baku && variant2 !== nonBaku ? variant2 : `${baku}k`;
    const alt3 = variant3 !== baku && variant3 !== nonBaku ? variant3 : `${nonBaku}h`;
    push(
      makeQuestion(
        `m5k-kata-kbbi-${idx}`,
        'kata',
        'sedang',
        `Bentuk baku KBBI dari kata tidak baku "${nonBaku}" adalah...`,
        baku,
        [nonBaku, alt2, alt3],
        `Menurut KBBI, bentuk baku dari "${nonBaku}" adalah "${baku}".`,
        rng
      )
    );
  }

  // 2. Synonyms
  for (let i = 0; i < SYNONYMS.length; i += 1) {
    const [word, syn] = SYNONYMS[i];
    const pool = SYNONYMS.filter((x) => x[1] !== syn).map((x) => x[1]);
    push(
      makeQuestion(
        `m5k-kata-syn-${idx}`,
        'kata',
        i < 45 ? 'mudah' : 'sedang',
        `Apa sinonim (persamaan kata) yang tepat untuk "${word}"?`,
        syn,
        [pool[(i * 7) % pool.length], pool[(i * 13 + 3) % pool.length], pool[(i * 19 + 5) % pool.length]],
        `Sinonim dari "${word}" adalah "${syn}".`,
        rng
      )
    );
  }

  // 3. Antonyms
  for (let i = 0; i < ANTONYMS.length; i += 1) {
    const [word, ant] = ANTONYMS[i];
    const pool = ANTONYMS.filter((x) => x[1] !== ant).map((x) => x[1]);
    push(
      makeQuestion(
        `m5k-kata-ant-${idx}`,
        'kata',
        i < 45 ? 'mudah' : 'sedang',
        `Apa antonim (lawan kata) dari "${word}"?`,
        ant,
        [pool[(i * 5 + 1) % pool.length], pool[(i * 11 + 2) % pool.length], pool[(i * 17 + 4) % pool.length]],
        `Lawan kata (antonim) dari "${word}" adalah "${ant}".`,
        rng
      )
    );
  }

  // 4. Letter counts & vowel counts & reversed words (from WORD_LIST)
  for (let i = 0; i < WORD_LIST.length; i += 1) {
    const w = WORD_LIST[i];
    const len = w.length;
    const vow = countVowels(w);
    const rev = reverseStr(w);

    // Letter count
    push(
      makeQuestion(
        `m5k-kata-len-${idx}`,
        'kata',
        'mudah',
        `Ada berapa jumlah huruf pada kata "${w}"?`,
        `${len} huruf`,
        numericDistractors(len, [1, -1, 2, -2, 3], (n) => `${n} huruf`),
        `Kata "${w}" tersusun atas tepat ${len} huruf.`,
        rng
      )
    );

    // Vowel count
    if (i < 100) {
      push(
        makeQuestion(
          `m5k-kata-vow-${idx}`,
          'kata',
          'mudah',
          `Berapa banyak huruf vokal (A, I, U, E, O) pada kata "${w}"?`,
          `${vow} vokal`,
          numericDistractors(vow, [1, -1, 2, -2, 3], (n) => `${n} vokal`),
          `Huruf vokal dalam "${w}" berjumlah ${vow}.`,
          rng
        )
      );
    }

    // Reversed word
    if (i < 90 && w.length >= 5 && rev !== w) {
      const fake1 = w.slice(1).split('').reverse().join('') + w[0];
      const fake2 = rev.slice(0, -2) + rev.slice(-1) + rev.slice(-2, -1);
      const fake3 = rev.slice(1, 2) + rev.slice(0, 1) + rev.slice(2);
      push(
        makeQuestion(
          `m5k-kata-rev-${idx}`,
          'kata',
          'sedang',
          `Jika huruf pada kata "${w}" dibalik urutannya, menjadi...`,
          rev,
          [fake1, fake2, fake3],
          `Susunan terbalik dari "${w}" adalah "${rev}".`,
          rng
        )
      );
    }
  }

  return out;
}
