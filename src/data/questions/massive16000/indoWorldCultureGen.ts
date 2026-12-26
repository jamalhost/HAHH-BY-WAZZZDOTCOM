import { Question } from '../../../types';
import { WORLD_COUNTRIES } from '../../worldCountries';
import { makeQuestion, makeRng, numericDistractors } from '../massive5000/utils';

type ProvTuple = [prov: string, capital: string, island: string, food: string, danceOrMusic: string];

const PROVINCES: ProvTuple[] = [
  ['Aceh', 'Banda Aceh', 'Sumatra', 'Mie Aceh', 'Tari Saman'],
  ['Sumatera Utara', 'Medan', 'Sumatra', 'Bika Ambon', 'Tari Tor-Tor'],
  ['Sumatera Barat', 'Padang', 'Sumatra', 'Rendang', 'Tari Piring'],
  ['Riau', 'Pekanbaru', 'Sumatra', 'Gulai Ikan Patin', 'Tari Zapin'],
  ['Kepulauan Riau', 'Tanjungpinang', 'Sumatra', 'Gonggong', 'Tari Mak Yong'],
  ['Jambi', 'Jambi', 'Sumatra', 'Tempoyak', 'Tari Sekapur Sirih'],
  ['Sumatera Selatan', 'Palembang', 'Sumatra', 'Pempek', 'Tari Gending Sriwijaya'],
  ['Bangka Belitung', 'Pangkalpinang', 'Sumatra', 'Lempah Kuning', 'Tari Campak'],
  ['Bengkulu', 'Bengkulu', 'Sumatra', 'Pendap', 'Tari Andun'],
  ['Lampung', 'Bandar Lampung', 'Sumatra', 'Seruit', 'Tari Sigeh Penguten'],
  ['Banten', 'Serang', 'Jawa', 'Sate Bandeng', 'Tari Rampak Bedug'],
  ['DKI Jakarta', 'Jakarta', 'Jawa', 'Kerak Telor', 'Tari Yapong'],
  ['Jawa Barat', 'Bandung', 'Jawa', 'Batagor', 'Tari Jaipong'],
  ['Jawa Tengah', 'Semarang', 'Jawa', 'Lumpia Semarang', 'Tari Gambyong'],
  ['DI Yogyakarta', 'Yogyakarta', 'Jawa', 'Gudeg', 'Tari Serimpi'],
  ['Jawa Timur', 'Surabaya', 'Jawa', 'Rujak Cingur', 'Reog Ponorogo'],
  ['Bali', 'Denpasar', 'Bali & Nusa Tenggara', 'Ayam Betutu', 'Tari Kecak'],
  ['Nusa Tenggara Barat', 'Mataram', 'Bali & Nusa Tenggara', 'Ayam Taliwang', 'Tari Gandrung Lombok'],
  ['Nusa Tenggara Timur', 'Kupang', 'Bali & Nusa Tenggara', 'Se’i Sapi', 'Sasando'],
  ['Kalimantan Barat', 'Pontianak', 'Kalimantan', 'Bubur Pedas', 'Tari Monong'],
  ['Kalimantan Tengah', 'Palangka Raya', 'Kalimantan', 'Juhu Singkah', 'Tari Tambun dan Bungai'],
  ['Kalimantan Selatan', 'Banjarbaru', 'Kalimantan', 'Soto Banjar', 'Tari Baksa Kembang'],
  ['Kalimantan Timur', 'Samarinda', 'Kalimantan', 'Ayam Cincane', 'Tari Gong'],
  ['Kalimantan Utara', 'Tanjung Selor', 'Kalimantan', 'Kepiting Soka', 'Tari Jugit'],
  ['Sulawesi Utara', 'Manado', 'Sulawesi', 'Tinutuan', 'Kolintang'],
  ['Gorontalo', 'Gorontalo', 'Sulawesi', 'Binte Biluhuta', 'Tari Dana-Dana'],
  ['Sulawesi Tengah', 'Palu', 'Sulawesi', 'Kaledo', 'Tari Dero'],
  ['Sulawesi Barat', 'Mamuju', 'Sulawesi', 'Jepa', 'Tari Pattuddu'],
  ['Sulawesi Selatan', 'Makassar', 'Sulawesi', 'Coto Makassar', 'Tari Pakarena'],
  ['Sulawesi Tenggara', 'Kendari', 'Sulawesi', 'Sinonggi', 'Tari Lulo'],
  ['Maluku', 'Ambon', 'Maluku', 'Papeda Ikan Kuah Kuning', 'Tari Cakalele'],
  ['Maluku Utara', 'Sofifi', 'Maluku', 'Gohu Ikan', 'Tari Soya-Soya'],
  ['Papua', 'Jayapura', 'Papua', 'Papeda', 'Tifa'],
  ['Papua Barat', 'Manokwari', 'Papua', 'Ikan Bakar Manokwari', 'Tari Yospan'],
];

const HISTORY_EVENTS: Array<[year: number, event: string]> = [
  [1908, 'berdirinya organisasi Budi Utomo'],
  [1928, 'ikrar Sumpah Pemuda pada 28 Oktober'],
  [1945, 'Proklamasi Kemerdekaan Indonesia'],
  [1949, 'Konferensi Meja Bundar di Den Haag'],
  [1955, 'Konferensi Asia-Afrika di Bandung'],
  [1961, 'berdirinya Gerakan Non-Blok'],
  [1967, 'berdirinya organisasi ASEAN di Bangkok'],
  [1969, 'pendaratan manusia pertama di Bulan (Apollo 11)'],
  [1989, 'runtuhnya Tembok Berlin'],
  [1991, 'peluncuran World Wide Web ke publik'],
  [1998, 'awal era Reformasi di Indonesia'],
  [2004, 'terjadinya gempa dan tsunami Samudra Hindia'],
  [2007, 'peluncuran ponsel pintar layar sentuh modern generasi pertama'],
  [2018, 'Indonesia menjadi tuan rumah Asian Games Jakarta–Palembang'],
  [2022, 'Indonesia menjadi presidensi KTT G20 di Bali'],
  [1876, 'penemuan telepon oleh Alexander Graham Bell'],
  [1879, 'pengembangan lampu pijar praktis oleh Thomas Edison'],
  [1903, 'penerbangan bermesin pertama Wright Bersaudara'],
  [1912, 'tenggelamnya kapal RMS Titanic'],
  [1914, 'dimulainya Perang Dunia I'],
  [1918, 'berakhirnya Perang Dunia I'],
  [1939, 'dimulainya Perang Dunia II'],
  [1945, 'berakhirnya Perang Dunia II dan berdirinya PBB'],
  [1957, 'peluncuran satelit buatan pertama Sputnik 1'],
  [1965, 'berdirinya Singapura sebagai negara merdeka'],
  [1971, 'dikirimnya email jaringan pertama oleh Ray Tomlinson'],
];

const CURRENCIES: Array<[country: string, currency: string, code: string]> = [
  ['Indonesia', 'Rupiah', 'IDR'],
  ['Jepang', 'Yen', 'JPY'],
  ['Korea Selatan', 'Won', 'KRW'],
  ['Amerika Serikat', 'Dolar AS', 'USD'],
  ['Inggris', 'Pound Sterling', 'GBP'],
  ['Singapura', 'Dolar Singapura', 'SGD'],
  ['Malaysia', 'Ringgit', 'MYR'],
  ['Thailand', 'Baht', 'THB'],
  ['Filipina', 'Peso Filipina', 'PHP'],
  ['Vietnam', 'Dong', 'VND'],
  ['India', 'Rupee India', 'INR'],
  ['Tiongkok', 'Yuan / Renminbi', 'CNY'],
  ['Australia', 'Dolar Australia', 'AUD'],
  ['Selandia Baru', 'Dolar Selandia Baru', 'NZD'],
  ['Arab Saudi', 'Riyal', 'SAR'],
  ['Uni Emirat Arab', 'Dirham', 'AED'],
  ['Turki', 'Lira Turki', 'TRY'],
  ['Rusia', 'Rubel', 'RUB'],
  ['Brasil', 'Real Brasil', 'BRL'],
  ['Meksiko', 'Peso Meksiko', 'MXN'],
  ['Swiss', 'Franc Swiss', 'CHF'],
  ['Kanada', 'Dolar Kanada', 'CAD'],
  ['Afrika Selatan', 'Rand', 'ZAR'],
  ['Mesir', 'Pound Mesir', 'EGP'],
  ['Jerman', 'Euro', 'EUR'],
  ['Prancis', 'Euro', 'EUR'],
  ['Italia', 'Euro', 'EUR'],
  ['Spanyol', 'Euro', 'EUR'],
  ['Belanda', 'Euro', 'EUR'],
  ['Swedia', 'Krona Swedia', 'SEK'],
];

const HEROES: Array<[name: string, origin: string, role: string]> = [
  ['Cut Nyak Dhien', 'Aceh', 'pejuang perempuan Perang Aceh'],
  ['Tuanku Imam Bonjol', 'Sumatera Barat', 'pemimpin Perang Padri'],
  ['Pangeran Diponegoro', 'Yogyakarta', 'pemimpin Perang Jawa 1825–1830'],
  ['Kapitan Pattimura', 'Maluku', 'pejuang perlawanan rakyat Maluku'],
  ['Sultan Hasanuddin', 'Sulawesi Selatan', 'raja Gowa berjuluk Ayam Jantan dari Timur'],
  ['R.A. Kartini', 'Jawa Tengah', 'pelopor emansipasi perempuan Indonesia'],
  ['Ki Hajar Dewantara', 'Yogyakarta', 'Bapak Pendidikan Nasional Indonesia'],
  ['Sisingamangaraja XII', 'Sumatera Utara', 'raja dan pejuang tanah Batak'],
  ['Pangeran Antasari', 'Kalimantan Selatan', 'pemimpin Perang Banjar'],
  ['Frans Kaisiepo', 'Papua', 'pahlawan pengintegrasi Papua ke Indonesia'],
  ['Dewi Sartika', 'Jawa Barat', 'pendiri sekolah perempuan Sakola Istri'],
  ['Mohammad Hatta', 'Sumatera Barat', 'Proklamator dan Wakil Presiden RI pertama'],
  ['Soekarno', 'Jawa Timur', 'Proklamator dan Presiden RI pertama'],
  ['Jenderal Soedirman', 'Jawa Tengah', 'Panglima Besar Tentara Nasional Indonesia pertama'],
  ['Cut Meutia', 'Aceh', 'pahlawan nasional perempuan dari Aceh Utara'],
  ['I Gusti Ngurah Rai', 'Bali', 'pemimpin pertempuran Puputan Margarana'],
];

export function generateIndoWorldCultureQuestions(): Question[] {
  const rng = makeRng(20261605);
  const out: Question[] = [];
  let seq = 1;
  const nextId = (prefix: string) => `m16_cw_${prefix}_${seq++}`;

  // 1) Indonesian provinces: capital, food, dance/music, island (~136)
  for (let i = 0; i < PROVINCES.length; i += 1) {
    const [prov, cap, island, food, dance] = PROVINCES[i];
    const otherCaps = PROVINCES.filter((p) => p[1] !== cap).map((p) => p[1]);
    const otherFoods = PROVINCES.filter((p) => p[3] !== food).map((p) => p[3]);
    const otherDances = PROVINCES.filter((p) => p[4] !== dance).map((p) => p[4]);
    const otherProvs = PROVINCES.filter((p) => p[0] !== prov).map((p) => p[0]);

    const qCap = makeQuestion(
      nextId('pcap'),
      'budaya',
      'mudah',
      `Kota manakah yang menjadi ibu kota Provinsi ${prov}?`,
      cap,
      [otherCaps[(i * 3) % otherCaps.length], otherCaps[(i * 7 + 1) % otherCaps.length], otherCaps[(i * 11 + 2) % otherCaps.length]],
      `Ibu kota Provinsi ${prov} (wilayah ${island}) adalah ${cap}.`,
      rng
    );
    if (qCap) out.push(qCap);

    const qFood = makeQuestion(
      nextId('pfod'),
      'budaya',
      'mudah',
      `Kuliner tradisional "${food}" berasal dari provinsi manakah?`,
      prov,
      [otherProvs[(i * 5) % otherProvs.length], otherProvs[(i * 9 + 2) % otherProvs.length], otherProvs[(i * 13 + 3) % otherProvs.length]],
      `${food} adalah makanan khas Provinsi ${prov}.`,
      rng
    );
    if (qFood) out.push(qFood);

    const qDance = makeQuestion(
      nextId('pdnc'),
      'budaya',
      'sedang',
      `Tarian atau alat musik tradisional khas ${prov} di bawah ini adalah ...`,
      dance,
      [otherDances[(i * 4) % otherDances.length], otherDances[(i * 8 + 1) % otherDances.length], otherDances[(i * 12 + 3) % otherDances.length]],
      `${dance} merupakan warisan seni budaya dari Provinsi ${prov}.`,
      rng
    );
    if (qDance) out.push(qDance);

    const qRev = makeQuestion(
      nextId('pisp'),
      'budaya',
      'sedang',
      `Berasal dari daerah/provinsi manakah seni tradisional "${dance}"?`,
      prov,
      [otherProvs[(i * 3 + 2) % otherProvs.length], otherProvs[(i * 6 + 4) % otherProvs.length], otherProvs[(i * 10 + 1) % otherProvs.length]],
      `${dance} berasal dari Provinsi ${prov} (${island}).`,
      rng
    );
    if (qRev) out.push(qRev);
  }

  // 2) History event years & pairwise year gaps (~350)
  for (let i = 0; i < HISTORY_EVENTS.length; i += 1) {
    const [yr, ev] = HISTORY_EVENTS[i];
    const q1 = makeQuestion(
      nextId('hy'),
      'sejarah',
      yr >= 1945 ? 'mudah' : 'sedang',
      `Pada tahun berapakah terjadi peristiwa ${ev}?`,
      String(yr),
      numericDistractors(yr, [-10, -5, -2, -1, 1, 2, 5, 10]),
      `Peristiwa ${ev} tercatat pada tahun ${yr}.`,
      rng
    );
    if (q1) out.push(q1);
  }

  for (let i = 0; i < HISTORY_EVENTS.length; i += 1) {
    for (let j = i + 1; j < HISTORY_EVENTS.length; j += 1) {
      const [y1, e1] = HISTORY_EVENTS[i];
      const [y2, e2] = HISTORY_EVENTS[j];
      const diff = Math.abs(y2 - y1);
      if (diff < 2) continue;
      const q = makeQuestion(
        nextId('hgap'),
        'sejarah',
        diff <= 20 ? 'sedang' : 'sulit',
        `Berapa tahun jarak waktu antara ${e1} (${y1}) dan ${e2} (${y2})?`,
        `${diff} tahun`,
        numericDistractors(diff, [-10, -5, -2, 2, 5, 10], (n) => `${n} tahun`),
        `|${y2} − ${y1}| = ${diff} tahun.`,
        rng
      );
      if (q) out.push(q);
    }
  }

  // 3) National heroes (~32)
  for (let i = 0; i < HEROES.length; i += 1) {
    const [name, origin, role] = HEROES[i];
    const otherNames = HEROES.filter((h) => h[0] !== name).map((h) => h[0]);
    const otherOrigins = HEROES.filter((h) => h[1] !== origin).map((h) => h[1]);
    const q1 = makeQuestion(
      nextId('hrn'),
      'sejarah',
      'mudah',
      `Pahlawan nasional yang dikenal sebagai ${role} adalah ...`,
      name,
      [otherNames[(i * 3) % otherNames.length], otherNames[(i * 5 + 2) % otherNames.length], otherNames[(i * 7 + 1) % otherNames.length]],
      `${name} berasal dari ${origin} dan dikenal sebagai ${role}.`,
      rng
    );
    if (q1) out.push(q1);

    const q2 = makeQuestion(
      nextId('hro'),
      'sejarah',
      'sedang',
      `Dari daerah manakah pahlawan nasional ${name} berasal?`,
      origin,
      [otherOrigins[(i * 2) % otherOrigins.length], otherOrigins[(i * 5 + 1) % otherOrigins.length], otherOrigins[(i * 9 + 3) % otherOrigins.length]],
      `${name} berasal dari ${origin}.`,
      rng
    );
    if (q2) out.push(q2);
  }

  // 4) World countries: English name, capital, continent across all 195 countries (~585)
  for (let i = 0; i < WORLD_COUNTRIES.length; i += 1) {
    const c = WORLD_COUNTRIES[i];
    const otherEn = WORLD_COUNTRIES.filter((x) => x.iso !== c.iso).map((x) => x.nameEn);
    const otherCap = WORLD_COUNTRIES.filter((x) => x.iso !== c.iso && x.capital !== c.capital).map((x) => x.capital);
    const otherName = WORLD_COUNTRIES.filter((x) => x.iso !== c.iso).map((x) => x.name);

    const qEn = makeQuestion(
      nextId('wen'),
      'umum',
      c.difficulty,
      `Dalam bahasa Inggris, negara "${c.name}" dikenal dengan nama ...`,
      c.nameEn,
      [otherEn[(i * 11 + 3) % otherEn.length], otherEn[(i * 17 + 7) % otherEn.length], otherEn[(i * 23 + 13) % otherEn.length]],
      `Nama internasional negara ${c.name} adalah ${c.nameEn} (ibu kota: ${c.capital}).`,
      rng
    );
    if (qEn) out.push(qEn);

    const qCap = makeQuestion(
      nextId('wcap'),
      'umum',
      c.difficulty,
      `Negara manakah di benua ${c.continent} yang beribu kota di ${c.capital}?`,
      c.name,
      [otherName[(i * 13 + 5) % otherName.length], otherName[(i * 19 + 9) % otherName.length], otherName[(i * 29 + 1) % otherName.length]],
      `${c.capital} adalah ibu kota resmi negara ${c.name} di ${c.continent}.`,
      rng
    );
    if (qCap) out.push(qCap);

    const qIso = makeQuestion(
      nextId('wiso'),
      'umum',
      c.difficulty,
      `Apa ibu kota negara ${c.nameEn} (${c.continent})?`,
      c.capital,
      [otherCap[(i * 7 + 1) % otherCap.length], otherCap[(i * 13 + 4) % otherCap.length], otherCap[(i * 21 + 8) % otherCap.length]],
      `Ibu kota ${c.name} (${c.nameEn}) adalah ${c.capital}.`,
      rng
    );
    if (qIso) out.push(qIso);
  }

  // 5) World currencies & ISO codes (~60)
  for (let i = 0; i < CURRENCIES.length; i += 1) {
    const [country, curr, code] = CURRENCIES[i];
    const otherCurr = CURRENCIES.filter((x) => x[1] !== curr).map((x) => x[1]);
    const otherCode = CURRENCIES.filter((x) => x[2] !== code).map((x) => x[2]);
    const q1 = makeQuestion(
      nextId('cur1'),
      'umum',
      'mudah',
      `Apa nama mata uang resmi negara ${country}?`,
      curr,
      [otherCurr[(i * 3) % otherCurr.length], otherCurr[(i * 7 + 2) % otherCurr.length], otherCurr[(i * 11 + 1) % otherCurr.length]],
      `Mata uang resmi ${country} adalah ${curr} (${code}).`,
      rng
    );
    if (q1) out.push(q1);

    const q2 = makeQuestion(
      nextId('cur2'),
      'umum',
      'sedang',
      `Kode mata uang internasional (ISO 4217) untuk ${curr} (${country}) adalah ...`,
      code,
      [otherCode[(i * 4) % otherCode.length], otherCode[(i * 6 + 3) % otherCode.length], otherCode[(i * 9 + 2) % otherCode.length]],
      `${curr} menggunakan kode resmi ${code}.`,
      rng
    );
    if (q2) out.push(q2);
  }

  // 6) Pairwise Indonesian province island grouping & cultural pairing (~1,200+)
  for (let i = 0; i < PROVINCES.length; i += 1) {
    for (let j = i + 1; j < PROVINCES.length; j += 1) {
      if (out.length > 2600) break;
      const p1 = PROVINCES[i];
      const p2 = PROVINCES[j];
      const sameIsland = p1[2] === p2[2];
      const q = makeQuestion(
        nextId('psame'),
        'budaya',
        'mudah',
        `Apakah Provinsi ${p1[0]} dan ${p2[0]} berada pada wilayah pulau/kepulauan yang sama?`,
        sameIsland ? 'Ya, sama' : 'Tidak, berbeda',
        [
          sameIsland ? 'Tidak, berbeda' : 'Ya, sama',
          'Keduanya di luar Indonesia',
          'Belum dapat ditentukan',
        ],
        `${p1[0]} berada di ${p1[2]}, sedangkan ${p2[0]} berada di ${p2[2]}.`,
        rng
      );
      if (q) out.push(q);
    }
  }

  return out;
}
