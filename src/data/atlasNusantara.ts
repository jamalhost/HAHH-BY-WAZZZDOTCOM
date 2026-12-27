export type NusantaraRegion =
  | 'Sumatra'
  | 'Jawa'
  | 'Kalimantan'
  | 'Sulawesi'
  | 'Bali & Nusa Tenggara'
  | 'Maluku'
  | 'Papua';

export interface NusantaraProvince {
  id: string;
  name: string;
  capital: string;
  region: NusantaraRegion;
  traditionalFood: string;
  traditionalHouse: string;
  regionalSong: string;
  funFact: string;
}

export const NUSANTARA_REGIONS: NusantaraRegion[] = [
  'Sumatra',
  'Jawa',
  'Kalimantan',
  'Sulawesi',
  'Bali & Nusa Tenggara',
  'Maluku',
  'Papua',
];

export const INDONESIA_PROVINCES: NusantaraProvince[] = [
  // Sumatra (10)
  { id: 'aceh', name: 'Aceh', capital: 'Banda Aceh', region: 'Sumatra', traditionalFood: 'Mie Aceh', traditionalHouse: 'Rumoh Aceh', regionalSong: 'Bungong Jeumpa', funFact: 'Dijuluki Serambi Mekkah dan menjadi titik paling barat Indonesia (Sabang).' },
  { id: 'sumut', name: 'Sumatera Utara', capital: 'Medan', region: 'Sumatra', traditionalFood: 'Bika Ambon', traditionalHouse: 'Rumah Bolon', regionalSong: 'Butet', funFact: 'Memiliki Danau Toba, danau vulkanik terbesar di dunia.' },
  { id: 'sumbar', name: 'Sumatera Barat', capital: 'Padang', region: 'Sumatra', traditionalFood: 'Rendang', traditionalHouse: 'Rumah Gadang', regionalSong: 'Kampuang Nan Jauh di Mato', funFact: 'Rendang asal Minangkabau berkali-kali dinobatkan sebagai makanan terenak dunia.' },
  { id: 'riau', name: 'Riau', capital: 'Pekanbaru', region: 'Sumatra', traditionalFood: 'Gulai Patin', traditionalHouse: 'Selaso Jatuh Kembar', regionalSong: 'Soleram', funFact: 'Dikenal dengan budaya Melayu yang kental serta Istana Siak Sri Indrapura.' },
  { id: 'kepri', name: 'Kepulauan Riau', capital: 'Tanjung Pinang', region: 'Sumatra', traditionalFood: 'Gonggong', traditionalHouse: 'Belah Bubung', regionalSong: 'Segantang Lada', funFact: 'Provinsi kepulauan dengan ribuan pulau cantik termasuk Batam dan Bintan.' },
  { id: 'jambi', name: 'Jambi', capital: 'Jambi', region: 'Sumatra', traditionalFood: 'Tempoyak Ikan Patin', traditionalHouse: 'Rumah Panggung Kajang Leko', regionalSong: 'Injit-Injit Semut', funFact: 'Memiliki kompleks Candi Muaro Jambi, kawasan percandian terluas di Asia Tenggara.' },
  { id: 'sumsel', name: 'Sumatera Selatan', capital: 'Palembang', region: 'Sumatra', traditionalFood: 'Pempek', traditionalHouse: 'Rumah Limas', regionalSong: 'Dek Sangke', funFact: 'Ikonnya Jembatan Ampera membentang gagah di atas Sungai Musi.' },
  { id: 'babel', name: 'Kepulauan Bangka Belitung', capital: 'Pangkal Pinang', region: 'Sumatra', traditionalFood: 'Lempah Kuning', traditionalHouse: 'Rumah Rakit Limas', regionalSong: 'Yok Miak', funFact: 'Terkenal sebagai penghasil timah serta pantai granit raksasa di Belitung.' },
  { id: 'bengkulu', name: 'Bengkulu', capital: 'Bengkulu', region: 'Sumatra', traditionalFood: 'Pendap', traditionalHouse: 'Rumah Bubungan Lima', regionalSong: 'Lalan Belek', funFact: 'Habitat bunga langka raksasa Rafflesia arnoldii dan lokasi Benteng Marlborough.' },
  { id: 'lampung', name: 'Lampung', capital: 'Bandar Lampung', region: 'Sumatra', traditionalFood: 'Seruit', traditionalHouse: 'Nuwou Sesat', regionalSong: 'Sang Bumi Ruwa Jurai', funFact: 'Terkenal dengan kain Tapis dan konservasi gajah di Taman Nasional Way Kambas.' },

  // Jawa (6)
  { id: 'banten', name: 'Banten', capital: 'Serang', region: 'Jawa', traditionalFood: 'Sate Bandeng', traditionalHouse: 'Rumah Sulah Nyanda', regionalSong: 'Dayung Sampan', funFact: 'Rumah bagi Taman Nasional Ujung Kulon, habitat asli badak Jawa bercula satu.' },
  { id: 'jakarta', name: 'DKI Jakarta', capital: 'Jakarta', region: 'Jawa', traditionalFood: 'Kerak Telor', traditionalHouse: 'Rumah Kebaya', regionalSong: 'Kicir-Kicir', funFact: 'Kota metropolitan dengan Monas, Kota Tua, dan budaya Betawi yang khas.' },
  { id: 'jabar', name: 'Jawa Barat', capital: 'Bandung', region: 'Jawa', traditionalFood: 'Surabi', traditionalHouse: 'Rumah Kasepuhan', regionalSong: 'Manuk Dadali', funFact: 'Pusat kebudayaan Sunda, alat musik angklung, dan wisata kawah gunung.' },
  { id: 'jateng', name: 'Jawa Tengah', capital: 'Semarang', region: 'Jawa', traditionalFood: 'Lumpia Semarang', traditionalHouse: 'Rumah Joglo', regionalSong: 'Gundul-Gundul Pacul', funFact: 'Memiliki Candi Borobudur, candi Buddha terbesar di dunia.' },
  { id: 'diy', name: 'DI Yogyakarta', capital: 'Yogyakarta', region: 'Jawa', traditionalFood: 'Gudeg', traditionalHouse: 'Bangsal Kencono', regionalSong: 'Suwe Ora Jamu', funFact: 'Daerah Istimewa dengan Keraton Yogyakarta, Kota Pelajar, dan Malioboro.' },
  { id: 'jatim', name: 'Jawa Timur', capital: 'Surabaya', region: 'Jawa', traditionalFood: 'Rawon', traditionalHouse: 'Joglo Situbondo', regionalSong: 'Rek Ayo Rek', funFact: 'Memiliki Gunung Bromo, Kawah Ijen berapi biru, dan Jembatan Suramadu.' },

  // Bali & Nusa Tenggara (3)
  { id: 'bali', name: 'Bali', capital: 'Denpasar', region: 'Bali & Nusa Tenggara', traditionalFood: 'Ayam Betutu', traditionalHouse: 'Gapura Candi Bentar', regionalSong: 'Janger', funFact: 'Dijuluki Pulau Dewata dengan sistem irigasi tradisional Subak yang diakui UNESCO.' },
  { id: 'ntb', name: 'Nusa Tenggara Barat', capital: 'Mataram', region: 'Bali & Nusa Tenggara', traditionalFood: 'Ayam Taliwang', traditionalHouse: 'Dalam Loka', regionalSong: 'Helele U Ala De Teang', funFact: 'Rumah bagi Gunung Rinjani dan Sirkuit Internasional Mandalika di Lombok.' },
  { id: 'ntt', name: 'Nusa Tenggara Timur', capital: 'Kupang', region: 'Bali & Nusa Tenggara', traditionalFood: 'Se’i Sapi', traditionalHouse: 'Musalaki', regionalSong: 'Bolelebo', funFact: 'Satu-satunya habitat alami kadal raksasa purba Komodo di dunia.' },

  // Kalimantan (5)
  { id: 'kalbar', name: 'Kalimantan Barat', capital: 'Pontianak', region: 'Kalimantan', traditionalFood: 'Bubur Pedas', traditionalHouse: 'Rumah Panjang', regionalSong: 'Cik Cik Periuk', funFact: 'Pontianak tepat dilalui garis Khatulistiwa sehingga punya Tugu Khatulistiwa.' },
  { id: 'kalteng', name: 'Kalimantan Tengah', capital: 'Palangka Raya', region: 'Kalimantan', traditionalFood: 'Juhu Singkah', traditionalHouse: 'Rumah Betang', regionalSong: 'Tumpi Wayu', funFact: 'Memiliki Taman Nasional Tanjung Puting yang menjadi surga konservasi orangutan.' },
  { id: 'kalsel', name: 'Kalimantan Selatan', capital: 'Banjarbaru', region: 'Kalimantan', traditionalFood: 'Soto Banjar', traditionalHouse: 'Bubungan Tinggi', regionalSong: 'Ampar-Ampar Pisang', funFact: 'Terkenal dengan Pasar Terapung Lok Baintan dan julukan Kota Seribu Sungai.' },
  { id: 'kaltim', name: 'Kalimantan Timur', capital: 'Samarinda', region: 'Kalimantan', traditionalFood: 'Ayam Cincane', traditionalHouse: 'Rumah Lamin', regionalSong: 'Indung-Indung', funFact: 'Lokasi pembangunan Ibu Kota Nusantara (IKN) dan keindahan Kepulauan Derawan.' },
  { id: 'kaltara', name: 'Kalimantan Utara', capital: 'Tanjung Selor', region: 'Kalimantan', traditionalFood: 'Kepiting Soka', traditionalHouse: 'Rumah Baloy', regionalSong: 'Bebilin', funFact: 'Provinsi termuda di Pulau Kalimantan yang berbatasan langsung dengan Malaysia.' },

  // Sulawesi (6)
  { id: 'sulut', name: 'Sulawesi Utara', capital: 'Manado', region: 'Sulawesi', traditionalFood: 'Tinutuan (Bubur Manado)', traditionalHouse: 'Rumah Walewangko', regionalSong: 'O Ina Ni Keke', funFact: 'Memiliki Taman Laut Bunaken dengan keanekaragaman terumbu karang kelas dunia.' },
  { id: 'gorontalo', name: 'Gorontalo', capital: 'Gorontalo', region: 'Sulawesi', traditionalFood: 'Binte Biluhuta', traditionalHouse: 'Dulohupa', regionalSong: 'Binde Biluhuta', funFact: 'Dijuluki Serambi Madinah dan punya wisata hiu paus di Botubarani.' },
  { id: 'sulteng', name: 'Sulawesi Tengah', capital: 'Palu', region: 'Sulawesi', traditionalFood: 'Kaledo', traditionalHouse: 'Souraja', regionalSong: 'Tope Gugu', funFact: 'Memiliki Taman Nasional Lore Lindu dengan patung megalitikum kuno.' },
  { id: 'sulbar', name: 'Sulawesi Barat', capital: 'Mamuju', region: 'Sulawesi', traditionalFood: 'Jepa', traditionalHouse: 'Boyang', regionalSong: 'Tenggang-Tenggang Lopi', funFact: 'Rumah bagi suku Mandar yang tersohor dengan perahu layar tradisional Sandeq.' },
  { id: 'sulsel', name: 'Sulawesi Selatan', capital: 'Makassar', region: 'Sulawesi', traditionalFood: 'Coto Makassar', traditionalHouse: 'Tongkonan', regionalSong: 'Anging Mammiri', funFact: 'Terkenal dengan kapal Phinisi dan tradisi unik di dataran tinggi Tana Toraja.' },
  { id: 'sultra', name: 'Sulawesi Tenggara', capital: 'Kendari', region: 'Sulawesi', traditionalFood: 'Sinonggi', traditionalHouse: 'Banua Tada', regionalSong: 'Peia Tawa-Tawa', funFact: 'Memiliki Taman Nasional Wakatobi, salah satu surga menyelam terbaik dunia.' },

  // Maluku (2)
  { id: 'maluku', name: 'Maluku', capital: 'Ambon', region: 'Maluku', traditionalFood: 'Papeda Ikan Kuah Kuning', traditionalHouse: 'Baileo', regionalSong: 'Rasa Sayange', funFact: 'Sejak dulu dikenal sebagai Kepulauan Rempah penghasil pala dan cengkih.' },
  { id: 'malut', name: 'Maluku Utara', capital: 'Sofifi', region: 'Maluku', traditionalFood: 'Gohu Ikan', traditionalHouse: 'Sasadu', regionalSong: 'Borero', funFact: 'Menyimpan sejarah kesultanan Ternate dan Tidore serta panorama Danau Tolire.' },

  // Papua (6)
  { id: 'papua', name: 'Papua', capital: 'Jayapura', region: 'Papua', traditionalFood: 'Papeda', traditionalHouse: 'Honai', regionalSong: 'Yamko Rambe Yamko', funFact: 'Memiliki Danau Sentani dan perbatasan timur Indonesia di Skouw.' },
  { id: 'papbar', name: 'Papua Barat', capital: 'Manokwari', region: 'Papua', traditionalFood: 'Ikan Bakar Manokwari', traditionalHouse: 'Mod Aki Aksa', regionalSong: 'Apuse', funFact: 'Terkenal dengan Pegunungan Arfak dan taman laut Teluk Cenderawasih.' },
  { id: 'papsel', name: 'Papua Selatan', capital: 'Merauke', region: 'Papua', traditionalFood: 'Sagu Sep', traditionalHouse: 'Gotad', regionalSong: 'Izakod Bekai', funFact: 'Wilayah paling timur Indonesia yang menjadi lokasi Tugu Merauke dan Taman Wasur.' },
  { id: 'papteng', name: 'Papua Tengah', capital: 'Nabire', region: 'Papua', traditionalFood: 'Udang Selingkuh', traditionalHouse: 'Karapao', regionalSong: 'E Mambo Simbo', funFact: 'Memiliki Puncak Jaya (Carstensz Pyramid), puncak tertinggi di Indonesia.' },
  { id: 'pappeg', name: 'Papua Pegunungan', capital: 'Wamena', region: 'Papua', traditionalFood: 'Bakar Batu', traditionalHouse: 'Honai', regionalSong: 'Sajojo', funFact: 'Satu-satunya provinsi di Indonesia yang tidak memiliki wilayah pantai (terkurung daratan).' },
  { id: 'papbardaya', name: 'Papua Barat Daya', capital: 'Sorong', region: 'Papua', traditionalFood: 'Ikan Kuah Pala', traditionalHouse: 'Rumah Kaki Seribu', regionalSong: 'Sajojo', funFact: 'Gerbang utama menuju kepulauan Raja Ampat yang terkenal di seluruh dunia.' },
];

export type NusantaraQuizKind = 'capital' | 'food' | 'house' | 'song' | 'mix';

export interface NusantaraQuestion {
  id: string;
  provinceId: string;
  kind: Exclude<NusantaraQuizKind, 'mix'>;
  prompt: string;
  hint: string;
  options: [string, string, string, string];
  correctIndex: 0 | 1 | 2 | 3;
  explanation: string;
}

function deterministicShuffle<T>(arr: T[], seed: number): T[] {
  const out = [...arr];
  let s = seed >>> 0;
  for (let i = out.length - 1; i > 0; i--) {
    s = (s * 1664525 + 1013904223) >>> 0;
    const j = s % (i + 1);
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

export function buildNusantaraQuestions(
  kind: NusantaraQuizKind,
  region: NusantaraRegion | 'semua',
  count = 10,
  seed = Date.now()
): NusantaraQuestion[] {
  const pool =
    region === 'semua'
      ? INDONESIA_PROVINCES
      : INDONESIA_PROVINCES.filter((p) => p.region === region);
  if (pool.length === 0) return [];

  const shuffled = deterministicShuffle(pool, seed).slice(0, Math.min(count, pool.length));
  const kinds: Array<Exclude<NusantaraQuizKind, 'mix'>> = ['capital', 'food', 'house', 'song'];

  return shuffled.map((prov, idx) => {
    const k = kind === 'mix' ? kinds[(idx + seed) % kinds.length] : kind;
    const getter = (p: NusantaraProvince) => {
      if (k === 'capital') return p.capital;
      if (k === 'food') return p.traditionalFood;
      if (k === 'house') return p.traditionalHouse;
      return p.regionalSong;
    };

    const correctValue = getter(prov);
    const distractors = deterministicShuffle(
      INDONESIA_PROVINCES.filter((p) => p.id !== prov.id && getter(p) !== correctValue),
      seed + idx * 31
    )
      .map(getter)
      .filter((val, i, self) => self.indexOf(val) === i)
      .slice(0, 3);

    const rawOptions = deterministicShuffle([correctValue, ...distractors], seed + idx * 17);
    const correctIndex = Math.max(0, rawOptions.indexOf(correctValue)) as 0 | 1 | 2 | 3;

    const promptMap: Record<Exclude<NusantaraQuizKind, 'mix'>, string> = {
      capital: `Apa ibu kota Provinsi ${prov.name}?`,
      food: `Makanan khas dari Provinsi ${prov.name} adalah...`,
      house: `Rumah adat dari Provinsi ${prov.name} adalah...`,
      song: `Lagu daerah yang berasal dari Provinsi ${prov.name} adalah...`,
    };

    return {
      id: `nus_${prov.id}_${k}_${idx}`,
      provinceId: prov.id,
      kind: k,
      prompt: promptMap[k],
      hint: `Wilayah: ${prov.region}`,
      options: [
        rawOptions[0] || correctValue,
        rawOptions[1] || 'Tidak Ada',
        rawOptions[2] || 'Lainnya',
        rawOptions[3] || 'Umum',
      ],
      correctIndex,
      explanation: `${prov.name} (${prov.region}) — Ibu kota: ${prov.capital}. Fakta: ${prov.funFact}`,
    };
  });
}
