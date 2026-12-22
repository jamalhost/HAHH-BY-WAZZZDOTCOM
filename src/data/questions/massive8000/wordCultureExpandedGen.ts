import { Question } from '../../../types';
import { makeQuestion, makeRng, numericDistractors } from '../massive5000/utils';

const KBBI_BAKU: Array<[baku: string, tidakBaku: string, trap2: string, trap3: string]> = [
  ['Apotek', 'Apotik', 'Apoteck', 'Apotk'],
  ['Aktivitas', 'Aktifitas', 'Aktipitas', 'Aktivtas'],
  ['Analisis', 'Analisa', 'Analisys', 'Anlisis'],
  ['Atlet', 'Atlit', 'Attlet', 'Atlete'],
  ['Cendekiawan', 'Cendikiawan', 'Cendikiwan', 'Cendekiawn'],
  ['Cokelat', 'Coklat', 'Cokelattt', 'Coklatt'],
  ['Daftar', 'Daptar', 'Daftaar', 'Dafrat'],
  ['Detail', 'Detil', 'Detaiil', 'Ditail'],
  ['Diagnosis', 'Diagnosa', 'Diagnois', 'Diagnoss'],
  ['Efektif', 'Efektip', 'Effektif', 'Epektif'],
  ['Ekstrem', 'Ekstrim', 'Exstrem', 'Ekstreme'],
  ['Elite', 'Elit', 'Elitte', 'Eliit'],
  ['Februari', 'Pebruari', 'Febuary', 'Februrai'],
  ['Foto', 'Photo', 'Poto', 'Fotto'],
  ['Frekuensi', 'Frekwensi', 'Frekunsi', 'Freguensi'],
  ['Gizi', 'Gisi', 'Gizii', 'Giizi'],
  ['Gladi', 'Geladi kotor', 'Gladdy', 'Glaadi'],
  ['Hafal', 'Hapal', 'Hafall', 'Apal'],
  ['Hakikat', 'Hakekat', 'Hakikatt', 'Hakeekat'],
  ['Hierarki', 'Hirarki', 'Heirarki', 'Hierraki'],
  ['Ijazah', 'Ijasah', 'Ijazzah', 'Ijah'],
  ['Ikhlas', 'Ihlas', 'Iklas', 'Ikhlass'],
  ['Indra', 'Indera', 'Indraa', 'Inderr'],
  ['Izin', 'Ijin', 'Izinn', 'Ijinn'],
  ['Jadwal', 'Jadual', 'Jaddwal', 'Jadwaal'],
  ['Jenderal', 'Jendral', 'Jenderaal', 'Jenderl'],
  ['Karier', 'Karir', 'Karrier', 'Kareir'],
  ['Kategori', 'Katagori', 'Kategorry', 'Kategorri'],
  ['Kompleks', 'Komplek', 'Komplex', 'Kompleksx'],
  ['Konkret', 'Kongkrit', 'Konkrit', 'Kongkret'],
  ['Kreativitas', 'Kreatifitas', 'Kretivitas', 'Kreativtas'],
  ['Kualitas', 'Kwalitas', 'Kualitass', 'Kualitasss'],
  ['Kuitansi', 'Kwitansi', 'Quitansi', 'Kwitansy'],
  ['Lembap', 'Lembab', 'Lembapp', 'Lembba'],
  ['Maaf', 'Maap', 'Maaff', 'Maafh'],
  ['Manajer', 'Menejer', 'Maneger', 'Menajer'],
  ['Merek', 'Merk', 'Merrek', 'Mereek'],
  ['Meterai', 'Materai', 'Matere', 'Metere'],
  ['Metode', 'Metoda', 'Metodde', 'Metod'],
  ['Miliar', 'Milyar', 'Millyar', 'Miliyar'],
  ['Napas', 'Nafas', 'Nappas', 'Nafaas'],
  ['Nasihat', 'Nasehat', 'Nasihatt', 'Nsehat'],
  ['November', 'Nopember', 'Novembar', 'Novamber'],
  ['Objek', 'Obyek', 'Objekt', 'Objekk'],
  ['Obrolan', 'Obrollan', 'Oborolan', 'Obrlan'],
  ['Olahraga', 'Olah raga', 'Olahragga', 'Olaraga'],
  ['Otomatis', 'Automat', 'Otmatis', 'Otomattis'],
  ['Paham', 'Faham', 'Pahamm', 'Fahamm'],
  ['Praktik', 'Praktek', 'Praktiik', 'Prakteck'],
  ['Provinsi', 'Propinsi', 'Provinsy', 'Provinsii'],
  ['Putra', 'Putera', 'Putrra', 'Puter'],
  ['Rapi', 'Rapih', 'Rappii', 'Rapiih'],
  ['Rasio', 'Ratio', 'Rasoi', 'Rasioo'],
  ['Risiko', 'Resiko', 'Risikoo', 'Risic'],
  ['Rute', 'Route', 'Rutte', 'Rutee'],
  ['Saksama', 'Seksama', 'Saksamaa', 'Seksamaa'],
  ['Salat', 'Sholat', 'Shalat', 'Salatt'],
  ['Sanksi', 'Sangsi', 'Sanksii', 'Sanxi'],
  ['Sekadar', 'Sekedar', 'Sekadarr', 'Sekedarr'],
  ['Sekretaris', 'Sekertaris', 'Sekretariss', 'Sektaris'],
  ['Seluler', 'Selular', 'Celluler', 'Seluleer'],
  ['Sertifikat', 'Sertipikat', 'Sertifikatt', 'Sertifiket'],
  ['Sistem', 'Sistim', 'System', 'Sistm'],
  ['Standardisasi', 'Standarisasi', 'Standartisasi', 'Standarissasi'],
  ['Subjek', 'Subyek', 'Subjekt', 'Subjekk'],
  ['Sumatra', 'Sumatera', 'Sumatrra', 'Sumatrea'],
  ['Surga', 'Sorga', 'Syurga', 'Surgga'],
  ['Teknik', 'Tehnik', 'Tekhnik', 'Tecknik'],
  ['Teori', 'Teory', 'Tiori', 'Teorii'],
  ['Terampil', 'Trampil', 'Terampill', 'Trampill'],
  ['Utang', 'Hutang', 'Uttang', 'Huttang'],
  ['Zaman', 'Jaman', 'Zamann', 'Jamann'],
  ['Antre', 'Antri', 'Antree', 'Antrri'],
  ['Asas', 'Azas', 'Asass', 'Azass'],
  ['Atmosfer', 'Atmosfir', 'Atmospfer', 'Atmosfeer'],
  ['Bus', 'Bis', 'Buss', 'Bies'],
  ['Capai', 'Capek', 'Cappek', 'Capaii'],
  ['Cedera', 'Cidera', 'Cederra', 'Ciderra'],
  ['Definisi', 'Defenisi', 'Devinisi', 'Definisii'],
  ['Desain', 'Disain', 'Designn', 'Desaain'],
  ['Esai', 'Esei', 'Essai', 'Essayy'],
  ['Formulasi', 'Formulasy', 'Formulasii', 'Formulsi'],
  ['Gua', 'Goa', 'Guua', 'Gooa'],
  ['Handai', 'Handaiy', 'Handay', 'Hndai'],
  ['Hieroglif', 'Hiroglif', 'Heiroglif', 'Hieroglip'],
  ['Hipotesis', 'Hipotesa', 'Hypotesa', 'Hipotesiss'],
  ['Humor', 'Humorr', 'Hummor', 'Humour'],
  ['Imbau', 'Himbau', 'Imbauu', 'Himbauu'],
  ['Isi', 'Issi', 'Iysi', 'Izzy'],
  ['Jenis', 'Jennis', 'Jeniis', 'Jnis'],
];

const PROVINSI_ID: Array<[prov: string, cap: string, pulau: string]> = [
  ['Aceh', 'Banda Aceh', 'Sumatra'],
  ['Sumatra Utara', 'Medan', 'Sumatra'],
  ['Sumatra Barat', 'Padang', 'Sumatra'],
  ['Riau', 'Pekanbaru', 'Sumatra'],
  ['Kepulauan Riau', 'Tanjung Pinang', 'Sumatra'],
  ['Jambi', 'Jambi', 'Sumatra'],
  ['Sumatra Selatan', 'Palembang', 'Sumatra'],
  ['Bengkulu', 'Bengkulu', 'Sumatra'],
  ['Lampung', 'Bandar Lampung', 'Sumatra'],
  ['Bangka Belitung', 'Pangkal Pinang', 'Sumatra'],
  ['Banten', 'Serang', 'Jawa'],
  ['DKI Jakarta', 'Jakarta', 'Jawa'],
  ['Jawa Barat', 'Bandung', 'Jawa'],
  ['Jawa Tengah', 'Semarang', 'Jawa'],
  ['DI Yogyakarta', 'Yogyakarta', 'Jawa'],
  ['Jawa Timur', 'Surabaya', 'Jawa'],
  ['Bali', 'Denpasar', 'Bali & Nusa Tenggara'],
  ['Nusa Tenggara Barat', 'Mataram', 'Bali & Nusa Tenggara'],
  ['Nusa Tenggara Timur', 'Kupang', 'Bali & Nusa Tenggara'],
  ['Kalimantan Barat', 'Pontianak', 'Kalimantan'],
  ['Kalimantan Tengah', 'Palangka Raya', 'Kalimantan'],
  ['Kalimantan Selatan', 'Banjarbaru', 'Kalimantan'],
  ['Kalimantan Timur', 'Samarinda', 'Kalimantan'],
  ['Kalimantan Utara', 'Tanjung Selor', 'Kalimantan'],
  ['Sulawesi Utara', 'Manado', 'Sulawesi'],
  ['Sulawesi Tengah', 'Palu', 'Sulawesi'],
  ['Sulawesi Selatan', 'Makassar', 'Sulawesi'],
  ['Sulawesi Tenggara', 'Kendari', 'Sulawesi'],
  ['Gorontalo', 'Gorontalo', 'Sulawesi'],
  ['Sulawesi Barat', 'Mamuju', 'Sulawesi'],
  ['Maluku', 'Ambon', 'Maluku & Papua'],
  ['Maluku Utara', 'Sofifi', 'Maluku & Papua'],
  ['Papua', 'Jayapura', 'Maluku & Papua'],
  ['Papua Barat', 'Manokwari', 'Maluku & Papua'],
  ['Papua Selatan', 'Merauke', 'Maluku & Papua'],
  ['Papua Tengah', 'Nabire', 'Maluku & Papua'],
  ['Papua Pegunungan', 'Wamena', 'Maluku & Papua'],
  ['Papua Barat Daya', 'Sorong', 'Maluku & Papua'],
];

const CULINARY_ID: Array<[food: string, origin: string]> = [
  ['Rendang', 'Sumatra Barat'], ['Pempek', 'Sumatra Selatan'], ['Gudeg', 'DI Yogyakarta'],
  ['Rawon', 'Jawa Timur'], ['Coto Makassar', 'Sulawesi Selatan'], ['Bika Ambon', 'Sumatra Utara'],
  ['Sate Lilit', 'Bali'], ['Papeda', 'Papua & Maluku'], ['Kerak Telor', 'DKI Jakarta'],
  ['Seblak', 'Jawa Barat'], ['Ayam Taliwang', 'Nusa Tenggara Barat'], ['Mie Aceh', 'Aceh'],
  ['Tinutuan (Bubur Manado)', 'Sulawesi Utara'], ['Soto Banjar', 'Kalimantan Selatan'],
  ['Lumpia', 'Jawa Tengah'], ['Tahu Gejrot', 'Cirebon'], ['Rujak Cingur', 'Surabaya'],
  ['Sate Padang', 'Sumatra Barat'], ['Tahu Sumedang', 'Jawa Barat'], ['Es Pisang Ijo', 'Makassar'],
  ['Garang Asem', 'Jawa Tengah'], ['Seruit', 'Lampung'], ['Otak-Otak', 'Kepulauan Riau'],
  ['Nasi Liwet', 'Solo'], ['Bakpia Pathok', 'DI Yogyakarta'], ['Sate Maranggi', 'Purwakarta'],
  ['Mie Kocok', 'Bandung'], ['Nasi Jamblang', 'Cirebon'], ['Sate Bandeng', 'Banten'],
  ['Tengkleng', 'Solo'],
];

const MEME_TERMS: Array<[term: string, mean: string, wrong: string[]]> = [
  ['AFK', 'Away From Keyboard — lagi ninggalin layar sebentar', ['Always Fighting Kids', 'Auto Fire Kill', 'All Friends Know']],
  ['GGWP', 'Good Game Well Played — pujian sportif setelah main', ['Great Gift With Prize', 'Go Get Water Please', 'Game Glitch Will Patch']],
  ['RNG', 'Random Number Generator — unsur acak/keberuntungan game', ['Run Next Game', 'Real New Gamer', 'Rank Not Good']],
  ['NPC', 'Non-Playable Character — karakter dikendalikan komputer', ['New Player Club', 'Next Patch Coming', 'Night Party Crew']],
  ['POV', 'Point Of View — sudut pandang cerita/video', ['Power Of Victory', 'Play On Video', 'Part Of Value']],
  ['FOMO', 'Fear Of Missing Out — takut ketinggalan tren', ['Focus On My Office', 'Fast Online Mode Only', 'Friend Of My Own']],
  ['ICYMI', 'In Case You Missed It — kalau-kalau kamu kelewatan info', ['I Can Yell Much louder', 'Instant Chat You Made It', 'Important Call You Mean It']],
  ['TL;DR', 'Too Long; Didn’t Read — ringkasan singkat dari teks panjang', ['Today Live Daily Report', 'Try Later Do Reset', 'Top Level Dark Room']],
  ['SMH', 'Shaking My Head — geleng-geleng kepala', ['Send Me Home', 'So Much Hope', 'See My Hat']],
  ['TBH', 'To Be Honest — sejujurnya nih', ['Take Back Home', 'Time Before Holiday', 'Two Big Hands']],
  ['IRL', 'In Real Life — di kehidupan nyata', ['Internet Radio Live', 'In Race League', 'Instant Replay Link']],
  ['DIY', 'Do It Yourself — bikin atau perbaiki sendiri', ['Date Is Yesterday', 'Data In Yard', 'Drive It Yearly']],
  ['ASAP', 'As Soon As Possible — secepat mungkin', ['Always Stay At Park', 'After School All Play', 'Ask Someone And Pay']],
  ['OOT', 'Out Of Topic — melenceng dari bahasan utama', ['On Our Time', 'Open Only Today', 'Order On Table']],
  ['IMHO', 'In My Humble Opinion — menurut pendapat pribadi saya', ['I Miss Home Often', 'In Modern House Only', 'Instant Message Hold On']],
  ['DM', 'Direct Message — pesan pribadi langsung', ['Daily Mode', 'Data Map', 'Digital Menu']],
  ['OTP', 'One-Time Password — kode rahasia sekali pakai', ['On The Phone', 'Only Two Players', 'Open Time Pass']],
  ['UX', 'User Experience — pengalaman kenyamanan pengguna', ['Ultra Xtreme', 'Upload X-ray', 'Unique Exit']],
  ['BUFF', 'Memperkuat statistik karakter/item di game', ['Menghapus akun pemain', 'Mengurangi damage senjata', 'Menonaktifkan server']],
  ['NERF', 'Melemahkan statistik karakter/item agar seimbang', ['Menaikkan kecepatan penuh', 'Menambah nyawa tak terbatas', 'Mengganti nama peta']],
  ['GRINDING', 'Mengulang aktivitas demi naik level atau loot', ['Mematikan perangkat keras', 'Melaporkan pemain curang', 'Menonton trailer saja']],
  ['EASTER EGG', 'Pesan atau fitur rahasia yang diselipkan developer', ['Bug yang menghapus data', 'Menu pengaturan suara', 'Iklan wajib di awal']],
  ['SPOILER', 'Bocoran alur cerita yang belum ditonton orang lain', ['Daftar pemain film', 'Judul musik tema', 'Durasi episode']],
  ['CLICKBAIT', 'Judul heboh demi memancing klik', ['Arsip berita resmi', 'Backup basis data', 'Tautan dokumentasi']],
  ['GHOSTING', 'Menghilang tiba-tiba tanpa kabar saat berkomunikasi', ['Membalas pesan sangat cepat', 'Membuat grup obrolan baru', 'Mengirim stiker lucu']],
];

export function generateWordCultureExpandedQuestions(): Question[] {
  const rng = makeRng(20260805);
  const out: Question[] = [];
  let seq = 1;
  const nextId = (p: string) => `m8_wc_${p}_${seq++}`;

  // 1) KBBI Baku vs Tidak Baku (~90 unique)
  for (const [baku, non, t2, t3] of KBBI_BAKU) {
    const q = makeQuestion(
      nextId('kbbi'),
      'kata',
      'sedang',
      `Manakah bentuk kata BAKU menurut KBBI dari pilihan berikut?`,
      baku,
      [non, t2, t3],
      `Menurut KBBI, penulisan baku yang benar adalah "${baku}" (bukan "${non}").`,
      rng
    );
    if (q) out.push(q);
  }

  // 2) Indonesian Provinces Capitals & Islands (~114 unique)
  const caps = PROVINSI_ID.map((p) => p[1]);
  const islands = Array.from(new Set(PROVINSI_ID.map((p) => p[2])));
  for (const [prov, cap, pulau] of PROVINSI_ID) {
    const q1 = makeQuestion(
      nextId('prvc'),
      'sejarah',
      'mudah',
      `Apa ibu kota provinsi ${prov}?`,
      cap,
      caps.filter((c) => c !== cap).sort(() => rng() - 0.5).slice(0, 4),
      `Ibu kota Provinsi ${prov} adalah ${cap}.`,
      rng
    );
    if (q1) out.push(q1);

    const q2 = makeQuestion(
      nextId('prvp'),
      'sejarah',
      'sedang',
      `Provinsi ${prov} terletak di gugusan pulau/wilayah mana?`,
      pulau,
      islands.filter((i) => i !== pulau).sort(() => rng() - 0.5).slice(0, 4),
      `Provinsi ${prov} berada di wilayah ${pulau}.`,
      rng
    );
    if (q2) out.push(q2);

    const q3 = makeQuestion(
      nextId('prvr'),
      'sejarah',
      'sedang',
      `Kota ${cap} merupakan ibu kota dari provinsi mana?`,
      prov,
      PROVINSI_ID.map((x) => x[0]).filter((n) => n !== prov).sort(() => rng() - 0.5).slice(0, 4),
      `${cap} adalah ibu kota Provinsi ${prov}.`,
      rng
    );
    if (q3) out.push(q3);
  }

  // 3) Indonesian Culinary (~60 unique)
  const origins = Array.from(new Set(CULINARY_ID.map((c) => c[1])));
  const foods = CULINARY_ID.map((c) => c[0]);
  for (const [food, origin] of CULINARY_ID) {
    const q1 = makeQuestion(
      nextId('kul'),
      'budaya',
      'mudah',
      `Kuliner khas "${food}" berasal dari daerah/provinsi mana?`,
      origin,
      origins.filter((o) => o !== origin).sort(() => rng() - 0.5).slice(0, 4),
      `${food} merupakan hidangan khas dari ${origin}.`,
      rng
    );
    if (q1) out.push(q1);

    const q2 = makeQuestion(
      nextId('kulr'),
      'budaya',
      'sedang',
      `Manakah makanan khas yang berasal dari ${origin}?`,
      food,
      foods.filter((f) => f !== food).sort(() => rng() - 0.5).slice(0, 4),
      `${food} adalah kuliner ikonik asal ${origin}.`,
      rng
    );
    if (q2) out.push(q2);
  }

  // 4) Meme & Internet Terms (~50 unique)
  for (const [term, mean, wrong] of MEME_TERMS) {
    const q = makeQuestion(
      nextId('mm'),
      'meme',
      'mudah',
      `Dalam dunia internet & gaming, apa arti istilah "${term}"?`,
      mean,
      wrong,
      `${term} artinya: ${mean}.`,
      rng
    );
    if (q) out.push(q);
  }

  // 5) Observation: Count target digit in generated numeric string (~260 unique)
  for (let i = 0; i < 260; i += 1) {
    const target = String(Math.floor(rng() * 9) + 1);
    const len = 14 + (i % 7);
    let str = '';
    for (let k = 0; k < len; k += 1) {
      str += String(Math.floor(rng() * 9) + 1);
    }
    const count = str.split('').filter((ch) => ch === target).length;
    const q = makeQuestion(
      nextId('obsd'),
      'observasi',
      len <= 16 ? 'mudah' : 'sedang',
      `Hitung cepat! Ada berapa kali angka "${target}" muncul pada deret: ${str}?`,
      String(count),
      numericDistractors(count, [-2, -1, 1, 2, 3, -3]),
      `Pada deret "${str}", angka ${target} muncul tepat ${count} kali.`,
      rng,
      { timeLimit: 12 }
    );
    if (q) out.push(q);
  }

  // 6) Observation: Find unique odd character in grid (~180 unique)
  const PAIRS: Array<[string, string, string]> = [
    ['O', 'Q', 'huruf Q'], ['I', 'l', 'huruf l kecil'], ['B', '8', 'angka 8'], ['S', '5', 'angka 5'],
    ['M', 'W', 'huruf W'], ['E', 'F', 'huruf F'], ['P', 'R', 'huruf R'], ['C', 'G', 'huruf G'],
    ['V', 'Y', 'huruf Y'], ['b', 'd', 'huruf d'], ['p', 'q', 'huruf q'], ['m', 'n', 'huruf n'],
  ];
  for (let i = 0; i < 180; i += 1) {
    const [base, odd, label] = PAIRS[i % PAIRS.length];
    const total = 10;
    const pos = Math.floor(rng() * total); // 0-indexed
    const row = Array.from({ length: total }, (_, idx) => (idx === pos ? odd : base)).join(' ');
    const q = makeQuestion(
      nextId('obso'),
      'observasi',
      'sedang',
      `Di posisi urutan ke berapa dari kiri terdapat karakter berbeda (${label}) pada baris: [ ${row} ]?`,
      `Ke-${pos + 1}`,
      numericDistractors(pos + 1, [-2, -1, 1, 2, 3, -3]).map((x) => `Ke-${x}`),
      `Karakter ${label} berada tepat di urutan ke-${pos + 1} dari kiri.`,
      rng,
      { timeLimit: 11 }
    );
    if (q) out.push(q);
  }

  // 7) Reflex: Fast double/triple & quick comparison (~260 unique)
  for (let i = 0; i < 260; i += 1) {
    const a = 11 + (i % 79);
    const b = 12 + ((i * 7) % 73);
    const c = 13 + ((i * 11) % 69);
    if (a === b || b === c || a === c) continue;
    const mode = i % 3;
    if (mode === 0) {
      const mx = Math.max(a, b, c);
      const q = makeQuestion(
        nextId('rfx_max'),
        'refleks',
        'mudah',
        `CEPAT! Pilih angka PALING BESAR: ${a} | ${b} | ${c}`,
        String(mx),
        [String(a), String(b), String(c), String(mx + 1)].filter((v, idx, arr) => arr.indexOf(v) === idx),
        `Angka terbesar dari ketiga bilangan tersebut adalah ${mx}.`,
        rng,
        { timeLimit: 7 }
      );
      if (q) out.push(q);
    } else if (mode === 1) {
      const mn = Math.min(a, b, c);
      const q = makeQuestion(
        nextId('rfx_min'),
        'refleks',
        'mudah',
        `CEPAT! Pilih angka PALING KECIL: ${a} | ${b} | ${c}`,
        String(mn),
        [String(a), String(b), String(c), String(mn - 1)].filter((v, idx, arr) => arr.indexOf(v) === idx),
        `Angka terkecil dari ketiga bilangan tersebut adalah ${mn}.`,
        rng,
        { timeLimit: 7 }
      );
      if (q) out.push(q);
    } else {
      const sum = a + b;
      const q = makeQuestion(
        nextId('rfx_sum'),
        'refleks',
        'mudah',
        `Kilat! ${a} + ${b} = ?`,
        String(sum),
        numericDistractors(sum, [-10, -1, 1, 10, 2, -2]),
        `${a} + ${b} = ${sum}.`,
        rng,
        { timeLimit: 7 }
      );
      if (q) out.push(q);
    }
  }

  // 8) Random / Umum / Absurd bonus batch (~220 unique)
  const MONTHS = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
  for (let m = 0; m < MONTHS.length; m += 1) {
    for (let step = 2; step <= 11; step += 1) {
      const nextIdx = (m + step) % 12;
      const q = makeQuestion(
        nextId('rnd_m'),
        'umum',
        'mudah',
        `Jika sekarang bulan ${MONTHS[m]}, bulan apakah ${step} bulan dari sekarang?`,
        MONTHS[nextIdx],
        MONTHS.filter((_, i) => i !== nextIdx).sort(() => rng() - 0.5).slice(0, 4),
        `Geser ${step} bulan ke depan dari ${MONTHS[m]} menghasilkan bulan ${MONTHS[nextIdx]}.`,
        rng
      );
      if (q) out.push(q);
    }
  }

  const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
  for (let i = 0; i < LETTERS.length; i += 1) {
    for (const shift of [2, 3, 4, 5]) {
      const ans = LETTERS[(i + shift) % 26];
      const q = makeQuestion(
        nextId('kata_c'),
        'kata',
        'sedang',
        `Dalam sandi geser Caesar (+${shift}), huruf "${LETTERS[i]}" berubah menjadi huruf apa?`,
        ans,
        LETTERS.filter((l) => l !== ans).sort(() => rng() - 0.5).slice(0, 4),
        `Geser huruf ${LETTERS[i]} (urutan ${i + 1}) sebanyak +${shift} posisi → ${ans}.`,
        rng
      );
      if (q) out.push(q);
    }
  }

  return out;
}
