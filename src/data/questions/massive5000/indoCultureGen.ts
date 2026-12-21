import { Question } from '../../../types';
import { makeQuestion, makeRng, normalizePrompt } from './utils';

// All 38 Indonesian provinces with verified capitals, island groups, and cultural signature!
const PROVINCES: Array<[name: string, capital: string, region: string, clue: string]> = [
  ['Aceh', 'Banda Aceh', 'Sumatera', 'Dijuluki Serambi Mekkah dan terkenal dengan Tari Saman.'],
  ['Sumatera Utara', 'Medan', 'Sumatera', 'Memiliki Danau Toba, danau vulkanik terbesar di dunia.'],
  ['Sumatera Barat', 'Padang', 'Sumatera', 'Rumah adatnya bernama Rumah Gadang dan terkenal dengan masakan rendang.'],
  ['Riau', 'Pekanbaru', 'Sumatera', 'Dikenal dengan budaya Melayu dan Sungai Siak.'],
  ['Kepulauan Riau', 'Tanjungpinang', 'Sumatera', 'Provinsi kepulauan strategis dekat Singapura dengan Pulau Batam dan Bintan.'],
  ['Jambi', 'Jambi', 'Sumatera', 'Memiliki kompleks candi Hindu-Buddha terluas di Indonesia, Candi Muaro Jambi.'],
  ['Sumatera Selatan', 'Palembang', 'Sumatera', 'Ikonnya adalah Jembatan Ampera dan kuliner pempek.'],
  ['Bangka Belitung', 'Pangkalpinang', 'Sumatera', 'Terkenal dengan pantai berbatu granit besar seperti di film Laskar Pelangi.'],
  ['Bengkulu', 'Bengkulu', 'Sumatera', 'Terkenal sebagai habitat bunga raksasa Rafflesia arnoldii dan rumah pengasingan Bung Karno.'],
  ['Lampung', 'Bandar Lampung', 'Sumatera', 'Terdapat Taman Nasional Way Kambas sebagai pusat konservasi gajah sumatera.'],
  ['DKI Jakarta', 'Jakarta', 'Jawa', 'Ikonnya adalah Monumen Nasional (Monas) dan menjadi pusat bisnis nasional.'],
  ['Banten', 'Serang', 'Jawa', 'Ujung Kulon di provinsi ini adalah habitat badak jawa bercula satu.'],
  ['Jawa Barat', 'Bandung', 'Jawa', 'Terkenal dengan alat musik angklung dan Gedung Sate.'],
  ['Jawa Tengah', 'Semarang', 'Jawa', 'Menjadi lokasi Candi Borobudur dan Candi Prambanan bagian utara.'],
  ['DI Yogyakarta', 'Yogyakarta', 'Jawa', 'Dikenal sebagai Kota Pelajar dan Kota Gudeg dengan keraton kesultanan yang aktif.'],
  ['Jawa Timur', 'Surabaya', 'Jawa', 'Terkenal dengan Gunung Bromo, Tugu Pahlawan, dan rawon.'],
  ['Bali', 'Denpasar', 'Bali & Nusa Tenggara', 'Dijuluki Pulau Dewata dan terkenal dengan Tari Kecak serta subak.'],
  ['Nusa Tenggara Barat', 'Mataram', 'Bali & Nusa Tenggara', 'Terdiri atas Pulau Lombok dan Sumbawa dengan Gunung Rinjani.'],
  ['Nusa Tenggara Timur', 'Kupang', 'Bali & Nusa Tenggara', 'Habitat alami komodo dan lokasi Danau Kelimutu yang berwarna-warni.'],
  ['Kalimantan Barat', 'Pontianak', 'Kalimantan', 'Ibu kotanya dilalui langsung oleh garis khatulistiwa dengan Tugu Khatulistiwa.'],
  ['Kalimantan Tengah', 'Palangka Raya', 'Kalimantan', 'Memiliki Taman Nasional Tanjung Puting sebagai kawasan konservasi orangutan.'],
  ['Kalimantan Selatan', 'Banjarbaru', 'Kalimantan', 'Terkenal dengan pasar terapung di sungai dan kuliner soto banjar.'],
  ['Kalimantan Timur', 'Samarinda', 'Kalimantan', 'Menjadi wilayah lokasi pembangunan Ibu Kota Nusantara (IKN).'],
  ['Kalimantan Utara', 'Tanjung Selor', 'Kalimantan', 'Provinsi termuda di Pulau Kalimantan yang berbatasan langsung dengan Malaysia.'],
  ['Sulawesi Utara', 'Manado', 'Sulawesi', 'Terkenal dengan Taman Laut Bunaken dan bubur manado (tinutuan).'],
  ['Gorontalo', 'Gorontalo', 'Sulawesi', 'Dijuluki Serambi Madinah di pesisir utara Teluk Tomini.'],
  ['Sulawesi Tengah', 'Palu', 'Sulawesi', 'Memiliki lembah megah, Danau Poso, dan situs megalitikum Lore Lindu.'],
  ['Sulawesi Barat', 'Mamuju', 'Sulawesi', 'Terkenal dengan perahu tradisional Sandeq khas suku Mandar.'],
  ['Sulawesi Selatan', 'Makassar', 'Sulawesi', 'Rumah bagi suku Bugis-Makassar, kapal Phinisi, dan kuliner coto.'],
  ['Sulawesi Tenggara', 'Kendari', 'Sulawesi', 'Terkenal dengan keindahan bawah laut Taman Nasional Wakatobi.'],
  ['Maluku', 'Ambon', 'Maluku', 'Dijuluki Kepulauan Rempah dan Ambon Manise sebagai Kota Musik Dunia.'],
  ['Maluku Utara', 'Sofifi', 'Maluku', 'Memiliki sejarah kesultanan besar Ternate dan Tidore.'],
  ['Papua', 'Jayapura', 'Papua', 'Ibu kotanya berada di pesisir Teluk Yos Sudarso dengan Danau Sentani.'],
  ['Papua Barat', 'Manokwari', 'Papua', 'Berada di kawasan Kepala Burung Pulau Papua dengan Teluk Cenderawasih.'],
  ['Papua Barat Daya', 'Sorong', 'Papua', 'Menjadi pintu gerbang utama menuju kepulauan wisata bahari Raja Ampat.'],
  ['Papua Selatan', 'Merauke', 'Papua', 'Titik paling timur wilayah Indonesia di perbatasan Papua Nugini.'],
  ['Papua Tengah', 'Nabire', 'Papua', 'Menjadi kawasan Puncak Jaya (Carstensz Pyramid), titik tertinggi di Indonesia.'],
  ['Papua Pegunungan', 'Wamena', 'Papua', 'Satu-satunya provinsi di Indonesia yang tidak memiliki wilayah laut (landlocked).'],
];

const REGIONS = ['Sumatera', 'Jawa', 'Bali & Nusa Tenggara', 'Kalimantan', 'Sulawesi', 'Maluku', 'Papua'];

const CITY_NICKNAMES: Array<[nick: string, city: string]> = [
  ['Kota Kembang', 'Bandung'], ['Kota Pahlawan', 'Surabaya'], ['Kota Gudeg', 'Yogyakarta'],
  ['Kota Lumpia', 'Semarang'], ['Kota Hujan', 'Bogor'], ['Kota Apel', 'Malang'],
  ['Kota Khatulistiwa', 'Pontianak'], ['Kota Angin Mamiri', 'Makassar'], ['Kota Pempek', 'Palembang'],
  ['Kota Reog', 'Ponorogo'], ['Kota Kretek', 'Kudus'], ['Kota Tahu', 'Kediri'],
  ['Kota Batik', 'Pekalongan'], ['Kota Ukir', 'Jepara'], ['Kota Bandeng', 'Sidoarjo'],
  ['Kota Minyak', 'Balikpapan'], ['Kota Tepian', 'Samarinda'], ['Kota Bengawan', 'Surakarta (Solo)'],
  ['Kota Seribu Sungai', 'Banjarmasin'], ['Kota Bahari', 'Tegal'], ['Kota Udang', 'Cirebon'],
  ['Kota Beriman', 'Balikpapan'], ['Kota Patriot', 'Bekasi'], ['Kota Belimbing', 'Depok'],
  ['Kota Pisang', 'Lumajang'], ['Kota Ledre', 'Bojonegoro'], ['Kota Pendekar', 'Madiun'],
  ['Kota Dawet Ayu', 'Banjarnegara'], ['Kota Getuk', 'Magelang'], ['Kota Mendoan', 'Banyumas'],
];

export function generateIndoCultureQuestions(): Question[] {
  const rng = makeRng(20250606);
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

  // 1. Provinces: Capital, Reverse Capital, Region, Cultural Clue (38 * 4 = ~150)
  for (let i = 0; i < PROVINCES.length; i += 1) {
    const [name, capital, region, clue] = PROVINCES[i];
    const otherCaps = PROVINCES.filter((p) => p[1] !== capital).map((p) => p[1]);
    const otherProvs = PROVINCES.filter((p) => p[0] !== name).map((p) => p[0]);

    push(
      makeQuestion(
        `m5k-id-cap-${idx}`,
        'budaya',
        i < 20 ? 'mudah' : 'sedang',
        `Apa ibu kota provinsi ${name}?`,
        capital,
        [otherCaps[(i * 7 + 1) % otherCaps.length], otherCaps[(i * 11 + 3) % otherCaps.length], otherCaps[(i * 17 + 5) % otherCaps.length]],
        `Ibu kota provinsi ${name} adalah ${capital}.`,
        rng
      )
    );

    if (capital.toLowerCase() !== name.toLowerCase()) {
      push(
        makeQuestion(
          `m5k-id-rev-${idx}`,
          'budaya',
          'sedang',
          `Kota ${capital} merupakan ibu kota dari provinsi mana?`,
          name,
          [otherProvs[(i * 5 + 2) % otherProvs.length], otherProvs[(i * 13 + 4) % otherProvs.length], otherProvs[(i * 19 + 6) % otherProvs.length]],
          `${capital} adalah ibu kota provinsi ${name} (wilayah ${region}).`,
          rng
        )
      );
    }

    push(
      makeQuestion(
        `m5k-id-reg-${idx}`,
        'budaya',
        'mudah',
        `Provinsi ${name} berada di pulau atau gugusan wilayah mana?`,
        region,
        REGIONS.filter((r) => r !== region),
        `Provinsi ${name} terletak di wilayah ${region}.`,
        rng
      )
    );

    push(
      makeQuestion(
        `m5k-id-clue-${idx}`,
        'budaya',
        'sedang',
        `Provinsi Indonesia manakah ini? "${clue}"`,
        name,
        [otherProvs[(i * 3 + 5) % otherProvs.length], otherProvs[(i * 9 + 7) % otherProvs.length], otherProvs[(i * 15 + 9) % otherProvs.length]],
        `Ciri khas tersebut berasal dari provinsi ${name} (${capital}).`,
        rng
      )
    );
  }

  // 2. City nicknames (29 unique)
  const usedNicks = new Set<string>();
  for (let i = 0; i < CITY_NICKNAMES.length; i += 1) {
    const [nick, city] = CITY_NICKNAMES[i];
    if (usedNicks.has(nick)) continue;
    usedNicks.add(nick);
    const others = CITY_NICKNAMES.filter((x) => x[1] !== city).map((x) => x[1]);
    push(
      makeQuestion(
        `m5k-id-nick-${idx}`,
        'budaya',
        'mudah',
        `Kota manakah di Indonesia yang memiliki julukan "${nick}"?`,
        city,
        [others[(i * 5 + 1) % others.length], others[(i * 11 + 2) % others.length], others[(i * 17 + 3) % others.length]],
        `"${nick}" adalah julukan populer bagi Kota ${city}.`,
        rng
      )
    );
  }

  // 3. WIB / WITA / WIT time zone conversions (24 * 4 = 96)
  for (let h = 0; h < 24; h += 1) {
    const wib = `${String(h).padStart(2, '0')}.00`;
    const wita = `${String((h + 1) % 24).padStart(2, '0')}.00`;
    const wit = `${String((h + 2) % 24).padStart(2, '0')}.00`;

    push(
      makeQuestion(
        `m5k-id-wita-${idx}`,
        'budaya',
        'mudah',
        `Jika di Jakarta (WIB) pukul ${wib}, pukul berapakah di Bali atau Makassar (WITA)?`,
        `${wita} WITA`,
        [
          `${String((h + 2) % 24).padStart(2, '0')}.00 WITA`,
          `${String((h + 23) % 24).padStart(2, '0')}.00 WITA`,
          `${String((h + 3) % 24).padStart(2, '0')}.00 WITA`,
        ],
        `WITA lebih cepat 1 jam daripada WIB (${wib} WIB = ${wita} WITA).`,
        rng
      )
    );

    push(
      makeQuestion(
        `m5k-id-wit-${idx}`,
        'budaya',
        'mudah',
        `Jika di Bandung (WIB) pukul ${wib}, pukul berapakah di Jayapura (WIT)?`,
        `${wit} WIT`,
        [
          `${String((h + 1) % 24).padStart(2, '0')}.00 WIT`,
          `${String((h + 3) % 24).padStart(2, '0')}.00 WIT`,
          `${String((h + 23) % 24).padStart(2, '0')}.00 WIT`,
        ],
        `WIT lebih cepat 2 jam daripada WIB (${wib} WIB = ${wit} WIT).`,
        rng
      )
    );

    if (h % 2 === 0) {
      push(
        makeQuestion(
          `m5k-id-wibback-${idx}`,
          'budaya',
          'sedang',
          `Jika di Ambon (WIT) pukul ${wit}, pukul berapakah di Yogyakarta (WIB)?`,
          `${wib} WIB`,
          [
            `${String((h + 1) % 24).padStart(2, '0')}.00 WIB`,
            `${String((h + 4) % 24).padStart(2, '0')}.00 WIB`,
            `${String((h + 23) % 24).padStart(2, '0')}.00 WIB`,
          ],
          `WIB lebih lambat 2 jam dibanding WIT (${wit} WIT = ${wib} WIB).`,
          rng
        )
      );
    }
  }

  return out;
}
