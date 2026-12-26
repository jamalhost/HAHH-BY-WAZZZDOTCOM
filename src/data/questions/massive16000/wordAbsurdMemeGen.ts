import { Question } from '../../../types';
import { makeQuestion, makeRng, numericDistractors } from '../massive5000/utils';

const BAKU_PAIRS: Array<[baku: string, nonBaku: string]> = [
  ['apotek', 'apotik'],
  ['atlet', 'atlit'],
  ['aktivitas', 'aktifitas'],
  ['analisis', 'analisa'],
  ['antre', 'antri'],
  ['bus', 'bis'],
  ['cabai', 'cabe'],
  ['cedera', 'cidera'],
  ['cenderamata', 'cinderamata'],
  ['diagnosis', 'diagnosa'],
  ['ekosistem', 'ekosistim'],
  ['februari', 'pebruari'],
  ['fondasi', 'pondasi'],
  ['foto', 'photo'],
  ['frekuensi', 'frekwensi'],
  ['gizi', 'gisi'],
  ['hierarki', 'hirarki'],
  ['hipotesis', 'hipotesa'],
  ['ijazah', 'ijasah'],
  ['izin', 'ijin'],
  ['jadwal', 'jadual'],
  ['karier', 'karir'],
  ['kategori', 'katagori'],
  ['komplet', 'komplit'],
  ['konkret', 'konkrit'],
  ['kreativitas', 'kreatifitas'],
  ['kualitas', 'kwalitas'],
  ['kuitansi', 'kwitansi'],
  ['lembap', 'lembab'],
  ['metode', 'metoda'],
  ['miliar', 'milyar'],
  ['nasihat', 'nasehat'],
  ['objek', 'obyek'],
  ['praktik', 'praktek'],
  ['provinsi', 'propinsi'],
  ['risiko', 'resiko'],
  ['sekadar', 'sekedar'],
  ['sistem', 'sistim'],
  ['standardisasi', 'standarisasi'],
  ['subjek', 'subyek'],
  ['teknik', 'tehnik'],
  ['terima kasih', 'terimakasih'],
  ['utang', 'hutang'],
  ['zaman', 'jaman'],
];

const PERIBAHASA: Array<[pb: string, meaning: string]> = [
  ['Air beriak tanda tak dalam', 'orang yang banyak bicara biasanya kurang ilmunya'],
  ['Bagai pinang dibelah dua', 'dua hal atau orang yang sangat mirip'],
  ['Berat sama dipikul, ringan sama dijinjing', 'gotong royong menghadapi suka dan duka bersama'],
  ['Besar pasak daripada tiang', 'pengeluaran lebih besar daripada pendapatan'],
  ['Buah jatuh tak jauh dari pohonnya', 'sifat anak umumnya tidak jauh berbeda dari orang tuanya'],
  ['Duduk sama rendah, berdiri sama tinggi', 'memiliki derajat dan kedudukan yang setara'],
  ['Gajah di pelupuk mata tak tampak, semut di seberang lautan tampak', 'kesalahan kecil orang lain terlihat, kesalahan besar sendiri tidak disadari'],
  ['Harimau mati meninggalkan belang, manusia mati meninggalkan nama', 'nama baik dan perbuatan baik akan selalu dikenang'],
  ['Hemat pangkal kaya, rajin pangkal pandai', 'sikap hemat dan tekun membawa kesuksesan'],
  ['Ilmu padi, kian berisi kian merunduk', 'semakin berilmu seseorang semakin rendah hati'],
  ['Malu bertanya sesat di jalan', 'enggan mencari tahu akan membuat kesulitan'],
  ['Menepuk air di dulang, terpercik muka sendiri', 'membuka aib sendiri atau keluarga akan mempermalukan diri sendiri'],
  ['Pagar makan tanaman', 'orang yang dipercaya malah merusak atau mengkhianati'],
  ['Sambil menyelam minum air', 'menyelesaikan dua pekerjaan dalam satu waktu'],
  ['Sedia payung sebelum hujan', 'bersiap-siap sebelum masalah atau kesulitan datang'],
  ['Sepandai-pandai tupai melompat, akhirnya jatuh juga', 'sepintar apa pun seseorang pasti pernah melakukan kesalahan'],
  ['Tak ada gading yang tak retak', 'tidak ada sesuatu di dunia ini yang benar-benar sempurna'],
  ['Tong kosong nyaring bunyinya', 'orang yang sedikit ilmunya sering berbicara paling keras'],
  ['Ada udang di balik batu', 'memiliki maksud tersembunyi di balik suatu tindakan'],
  ['Buruk muka cermin dibelah', 'menyalahkan orang lain atas kekurangan diri sendiri'],
];

const ID_WORDS = [
  'KEMEJA', 'SEPATU', 'SENYUM', 'TAWA', 'BINTANG', 'LANGIT', 'PELANGI', 'SAMUDRA',
  'NUSANTARA', 'PERPUSTAKAAN', 'KEDAI', 'PASAR', 'SEKOLAH', 'KAMPUS', 'KELUARGA',
  'SAHABAT', 'TETANGGA', 'MENTARI', 'REMBULAN', 'KUPU', 'BURUNG', 'KELINCI',
  'GAJAH', 'HARIMAU', 'KUCING', 'KOMPUTER', 'LAYAR', 'TELEVISI', 'RADIO',
  'PESAWAT', 'KERETA', 'SEPEDA', 'PERAHU', 'JEMBATAN', 'TAMAN', 'KEBUN', 'SAWAH',
  'HUJAN', 'ANGIN', 'OMBAK', 'PASIR', 'BATU', 'KAYU', 'DAUN', 'BUNGA', 'BUAH',
  'MANGGA', 'DURIAN', 'RAMBUTAN', 'SALAK', 'JERUK', 'MELON', 'SEMANGKA', 'APEL',
  'PISANG', 'BAKSO', 'SATE', 'SOTO', 'RENDANG', 'GUDEG', 'PEMPEK', 'TEMPE', 'TAHU',
  'NASI', 'ROTI', 'KEJU', 'SUSU', 'KOPI', 'TEH', 'ESKRIM', 'COKELAT', 'PERMEN',
  'JUARA', 'MEDALI', 'PIALA', 'HADIAH', 'MUSIK', 'GITAR', 'PIANO', 'DRUM', 'BIOLA',
  'WARNA', 'MERAH', 'BIRU', 'HIJAU', 'KUNING', 'UNGU', 'ORANYE', 'HITAM', 'PUTIH',
];

const FAMILY_RIDDLES: Array<[q: string, ans: string, dist: [string, string, string], exp: string]> = [
  ['Punya jarum tapi tidak pernah menjahit, punya angka tapi tidak pernah berhitung. Benda apa aku?', 'Jam dinding', ['Kompas', 'Kalkulator', 'Gunting'], 'Jam dinding memiliki jarum penunjuk waktu dan angka 1–12.'],
  ['Semakin dikeringkan, benda ini justru semakin basah. Benda apakah itu?', 'Handuk', ['Spons laut', 'Baju hujan', 'Payung'], 'Saat mengeringkan tubuh, handuk menyerap air dan jadi basah.'],
  ['Apa yang punya banyak gigi tetapi tidak pernah bisa menggigit?', 'Sisir', ['Gergaji', 'Buaya mainan', 'Garukan'], 'Sisir punya deretan gigi namun dipakai untuk merapikan rambut.'],
  ['Makin banyak diambil, benda ini justru makin besar. Apakah itu?', 'Lubang di tanah', ['Balon', 'Bantal', 'Dompet'], 'Semakin banyak tanah digali/diambil, lubangnya makin besar.'],
  ['Punya kaki empat tetapi tidak bisa berjalan, sangat akrab dengan nasi. Siapakah aku?', 'Meja makan', ['Kursi goyang', 'Kompor', 'Kulkas'], 'Meja makan berkaki empat tapi selalu diam di tempat.'],
  ['Benda apa yang selalu naik tetapi tidak pernah turun?', 'Umur', ['Lift gedung', 'Balon gas', 'Harga tiket'], 'Umur seseorang selalu bertambah naik setiap tahun.'],
  ['Kalau dilihat penuh isi, tapi kalau dibalik jadi kosong. Apa maksudnya?', 'Dompet kebalik', ['Gelas kaca', 'Botol air', 'Ember'], 'Kalau dompet dibalik, isinya bisa berjatuhan semua — receh khas HAH?!'],
  ['Hewan apa yang selalu mengantuk karena sering merem?', 'Burung hantu di siang hari', ['Kelelawar', 'Koala', 'Kucing'], 'Burung hantu aktif di malam hari (nokturnal) dan tidur saat siang.'],
  ['Kunci apa yang bisa membuat orang ikut bergoyang?', 'Kunci gitar', ['Kunci rumah', 'Kunci motor', 'Kunci inggris'], 'Kunci nada gitar dipakai mengiringi lagu supaya seru.'],
  ['Bulan apa yang semua orang di seluruh dunia punya 28 hari?', 'Semua bulan', ['Hanya Februari', 'April saja', 'Desember'], 'Semua 12 bulan minimal memiliki 28 hari!'],
  ['Apa yang selalu datang tetapi tidak pernah benar-benar tiba?', 'Hari esok', ['Paket kilat', 'Hujan sore', 'Kereta malam'], 'Begitu kita sampai, hari esok berubah menjadi hari ini.'],
  ['Makanan apa yang namanya terdengar seperti lagi marah?', 'Mie sewot', ['Sate padang', 'Bakso urat', 'Soto betawi'], 'Tebakan receh keluarga: sewot artinya kesal atau marah!'],
  ['Apa yang pecah hanya dengan diucapkan?', 'Keheningan', ['Kaca jendela', 'Cangkir keramik', 'Balon ulang tahun'], 'Begitu seseorang bicara, keheningan langsung pecah.'],
  ['Punya mata banyak tapi tidak bisa melihat apa pun?', 'Nanas', ['Kentang rebus', 'Cermin retak', 'Lampu taman'], 'Nanas terkenal memiliki banyak "mata" pada kulitnya.'],
  ['Kalau disimpan di kulkas tidak dingin, tapi selalu dicari saat makan bakso. Apa hayo?', 'Sambal & kecap', ['Es batu', 'Air dingin', 'Agar-agar'], 'Tebakan ringan ruang tamu — teman wajib bakso di meja!'],
  ['Apa yang bisa mengelilingi seluruh dunia tetapi tetap diam di pojok?', 'Prangko', ['Kipas angin', 'Globe meja', 'Remot TV'], 'Prangko menempel di pojok amplop dan ikut terkirim ke berbagai negara.'],
];

const MEME_SITUATION: Array<[ctx: string, react: string, exp: string]> = [
  ['Saat paket yang dipesan 3 hari lalu akhirnya bunyi "Pakett!" di depan rumah', 'Auto lari ke pagar lebih cepat dari Wi-Fi', 'Momen paling relatable buat semua keluarga Indonesia!'],
  ['Saat remote TV hilang lalu ternyata selama ini ada di tangan sendiri', 'Mode pura-pura tidak terjadi apa-apa', 'Plot twist klasik di sofa ruang tamu.'],
  ['Saat emak bilang "taruh di tempat yang kelihatan" lalu pas dicari hilang', 'Langsung keluar jurus "coba kamu yang cari!"', 'Misteri paling abadi di setiap rumah tangga.'],
  ['Saat nge-charge HP 2 jam tapi lupa mencolok saklar stop kontak', 'Duduk merenung menatap layar 1%', 'Momen bikin spontan teriak HAH?!'],
  ['Saat mau tidur cepat jam 21.00 tapi keasyikan scroll sampai jam 01.00', 'Besok janji tidur cepat (yang ke-99 kalinya)', 'Refleks klasik generasi internet.'],
  ['Saat masuk minimarket niat beli air mineral tapi keluar bawa 2 kantong', 'Diskon warna kuning berhasil menang telak', 'Kekuatan promosi kasir memang tak tertandingi.'],
  ['Saat teman bilang "OTW nih" padahal suara kipas angin & mandi masih terdengar', 'OTW = On The Water (masih mandi)', 'Kamus tak resmi tongkrongan Indonesia.'],
  ['Saat Wi-Fi tiba-tiba mati di tengah kuis keluarga babak penentuan', 'Semua auto serempak teriak ke arah router', 'Kompak dalam satu detik!'],
  ['Saat baterai laptop 4% dan charger ternyata ketinggalan di kamar sebelah', 'Mode sprint Olimpiade di dalam rumah', 'Kecepatan mendadak naik 300%.'],
  ['Saat pesan makanan pedas level 1 tapi rasanya seperti level 10', 'Minum susu sambil bilang "nggak pedas kok"', 'Gengsi melawan lidah kepedasan.'],
];

export function generateWordAbsurdMemeQuestions(): Question[] {
  const rng = makeRng(20261606);
  const out: Question[] = [];
  let seq = 1;
  const nextId = (prefix: string) => `m16_wm_${prefix}_${seq++}`;

  // 1) Baku vs Non-Baku KBBI (~44)
  for (let i = 0; i < BAKU_PAIRS.length; i += 1) {
    const [baku, nonBaku] = BAKU_PAIRS[i];
    const q = makeQuestion(
      nextId('baku'),
      'kata',
      'mudah',
      `Manakah penulisan kata BAKU menurut KBBI di antara pasangan ini?`,
      baku,
      [nonBaku, `${baku}h`, `${nonBaku}s`],
      `Menurut KBBI, bentuk bakunya adalah "${baku}" (bukan "${nonBaku}").`,
      rng
    );
    if (q) out.push(q);
  }

  // 2) Peribahasa (~40)
  for (let i = 0; i < PERIBAHASA.length; i += 1) {
    const [pb, meaning] = PERIBAHASA[i];
    const otherMeanings = PERIBAHASA.filter((p) => p[0] !== pb).map((p) => p[1]);
    const otherPbs = PERIBAHASA.filter((p) => p[0] !== pb).map((p) => p[0]);

    const q1 = makeQuestion(
      nextId('pb1'),
      'kata',
      'sedang',
      `Apa arti peribahasa "${pb}"?`,
      meaning,
      [otherMeanings[(i * 3) % otherMeanings.length], otherMeanings[(i * 7 + 1) % otherMeanings.length], otherMeanings[(i * 11 + 2) % otherMeanings.length]],
      `Peribahasa "${pb}" bermakna ${meaning}.`,
      rng
    );
    if (q1) out.push(q1);

    const q2 = makeQuestion(
      nextId('pb2'),
      'kata',
      'sulit',
      `Peribahasa yang memiliki makna "${meaning}" adalah ...`,
      pb,
      [otherPbs[(i * 4) % otherPbs.length], otherPbs[(i * 6 + 2) % otherPbs.length], otherPbs[(i * 9 + 1) % otherPbs.length]],
      `Makna tersebut sesuai dengan peribahasa "${pb}".`,
      rng
    );
    if (q2) out.push(q2);
  }

  // 3) Word reversal, letter count, vowel count, alphabet position across ID_WORDS (~720)
  const vowels = new Set(['A', 'I', 'U', 'E', 'O']);
  for (let i = 0; i < ID_WORDS.length; i += 1) {
    const w = ID_WORDS[i];
    const rev = w.split('').reverse().join('');
    const vowelCount = w.split('').filter((ch) => vowels.has(ch)).length;
    const consCount = w.length - vowelCount;
    const scrambled = w.slice(1) + w[0];
    const scrambled2 = w.slice(-2) + w.slice(0, -2);
    const revWrong = rev.length > 2 ? rev.slice(0, -2) + rev[rev.length - 1] + rev[rev.length - 2] : `${rev}A`;

    const q1 = makeQuestion(
      nextId('rev'),
      'kata',
      'mudah',
      `Jika kata "${w}" ditulis terbalik dari belakang ke depan, hasilnya adalah ...`,
      rev,
      [revWrong, scrambled, scrambled2],
      `Membalik urutan huruf "${w}" menghasilkan "${rev}".`,
      rng
    );
    if (q1) out.push(q1);

    const q2 = makeQuestion(
      nextId('vwl'),
      'kata',
      'mudah',
      `Ada berapa huruf vokal (A, I, U, E, O) di dalam kata "${w}"?`,
      `${vowelCount} huruf`,
      numericDistractors(vowelCount, [-1, 1, 2, -2, 3], (n) => `${n} huruf`),
      `Huruf vokal pada "${w}" berjumlah ${vowelCount} huruf.`,
      rng
    );
    if (q2) out.push(q2);

    const q3 = makeQuestion(
      nextId('cns'),
      'kata',
      'sedang',
      `Ada berapa huruf konsonan (huruf mati) dalam kata "${w}"?`,
      `${consCount} huruf`,
      numericDistractors(consCount, [-2, -1, 1, 2, 3], (n) => `${n} huruf`),
      `Total ${w.length} huruf dikurangi ${vowelCount} vokal = ${consCount} konsonan.`,
      rng
    );
    if (q3) out.push(q3);

    // Pairwise word length comparison (~1,200 absurd/fun quick questions!)
    for (let j = i + 1; j < Math.min(ID_WORDS.length, i + 14); j += 1) {
      const w2 = ID_WORDS[j];
      const longer = w.length > w2.length ? w : w2.length > w.length ? w2 : 'Sama panjang';
      const qLen = makeQuestion(
        nextId('len'),
        'random',
        'mudah',
        `Mana yang jumlah hurufnya lebih banyak: "${w}" atau "${w2}"?`,
        longer,
        longer === 'Sama panjang'
          ? [w, w2, 'Tidak bisa dihitung']
          : [longer === w ? w2 : w, 'Sama panjang', 'Keduanya 1 huruf'],
        `"${w}" punya ${w.length} huruf, sedangkan "${w2}" punya ${w2.length} huruf.`,
        rng,
        { timeLimit: 8 }
      );
      if (qLen) out.push(qLen);
    }
  }

  // 4) Family riddles (absurd) (~16)
  for (let i = 0; i < FAMILY_RIDDLES.length; i += 1) {
    const [text, ans, dist, exp] = FAMILY_RIDDLES[i];
    const q = makeQuestion(nextId('rid'), 'absurd', 'mudah', text, ans, dist, exp, rng);
    if (q) out.push(q);
  }

  // 5) Meme relatable questions (~10)
  for (let i = 0; i < MEME_SITUATION.length; i += 1) {
    const [ctx, react, exp] = MEME_SITUATION[i];
    const dist = MEME_SITUATION.filter((_, idx) => idx !== i).map((m) => m[1]);
    const q = makeQuestion(
      nextId('mem'),
      'meme',
      'mudah',
      `Situasi: "${ctx}". Respons paling relate adalah ...`,
      react,
      [dist[(i * 2) % dist.length], dist[(i * 4 + 1) % dist.length], dist[(i * 6 + 3) % dist.length]],
      exp,
      rng
    );
    if (q) out.push(q);
  }

  // 6) Fun absurd combo questions: "Jika X punya A kaki dan Y punya B kaki..." (~500)
  const animals: Array<[name: string, legs: number]> = [
    ['ayam', 2],
    ['bebek', 2],
    ['kucing', 4],
    ['kelinci', 4],
    ['kambing', 4],
    ['sapi', 4],
    ['laba-laba', 8],
    ['semut', 6],
    ['kumbang', 6],
    ['gurita', 8],
  ];
  for (let i = 0; i < animals.length; i += 1) {
    for (let j = i + 1; j < animals.length; j += 1) {
      const [a1, l1] = animals[i];
      const [a2, l2] = animals[j];
      for (let c1 = 2; c1 <= 6; c1 += 1) {
        const c2 = 3 + ((i + j + c1) % 5);
        const total = c1 * l1 + c2 * l2;
        const q = makeQuestion(
          nextId('abs'),
          'absurd',
          'mudah',
          `Di dunia paralel HAH?! ada ${c1} ${a1} dan ${c2} ${a2}. Berapa total kaki/lengan mereka semua?`,
          `${total} buah`,
          numericDistractors(total, [-4, -2, 2, 4, 6, -6], (n) => `${n} buah`),
          `${c1} × ${l1} + ${c2} × ${l2} = ${c1 * l1} + ${c2 * l2} = ${total}.`,
          rng
        );
        if (q) out.push(q);
      }
    }
  }

  return out;
}
