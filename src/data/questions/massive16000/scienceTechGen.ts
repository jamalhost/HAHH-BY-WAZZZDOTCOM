import { Difficulty, Question } from '../../../types';
import { makeQuestion, makeRng, numericDistractors } from '../massive5000/utils';

type ElementTuple = [z: number, sym: string, name: string, group: string, diff: Difficulty];

const ELEMENTS: ElementTuple[] = [
  [1, 'H', 'Hidrogen', 'nonlogam', 'mudah'],
  [2, 'He', 'Helium', 'gas mulia', 'mudah'],
  [3, 'Li', 'Litium', 'logam alkali', 'sedang'],
  [4, 'Be', 'Berilium', 'logam alkali tanah', 'sulit'],
  [5, 'B', 'Boron', 'metaloid', 'sedang'],
  [6, 'C', 'Karbon', 'nonlogam', 'mudah'],
  [7, 'N', 'Nitrogen', 'nonlogam', 'mudah'],
  [8, 'O', 'Oksigen', 'nonlogam', 'mudah'],
  [9, 'F', 'Fluorin', 'halogen', 'sedang'],
  [10, 'Ne', 'Neon', 'gas mulia', 'mudah'],
  [11, 'Na', 'Natrium', 'logam alkali', 'mudah'],
  [12, 'Mg', 'Magnesium', 'logam alkali tanah', 'sedang'],
  [13, 'Al', 'Aluminium', 'logam pasca-transisi', 'mudah'],
  [14, 'Si', 'Silikon', 'metaloid', 'sedang'],
  [15, 'P', 'Fosfor', 'nonlogam', 'sedang'],
  [16, 'S', 'Belerang', 'nonlogam', 'mudah'],
  [17, 'Cl', 'Klorin', 'halogen', 'mudah'],
  [18, 'Ar', 'Argon', 'gas mulia', 'sedang'],
  [19, 'K', 'Kalium', 'logam alkali', 'mudah'],
  [20, 'Ca', 'Kalsium', 'logam alkali tanah', 'mudah'],
  [22, 'Ti', 'Titanium', 'logam transisi', 'sedang'],
  [24, 'Cr', 'Kromium', 'logam transisi', 'sulit'],
  [25, 'Mn', 'Mangan', 'logam transisi', 'sulit'],
  [26, 'Fe', 'Besi', 'logam transisi', 'mudah'],
  [27, 'Co', 'Kobalt', 'logam transisi', 'sulit'],
  [28, 'Ni', 'Nikel', 'logam transisi', 'sedang'],
  [29, 'Cu', 'Tembaga', 'logam transisi', 'mudah'],
  [30, 'Zn', 'Seng', 'logam transisi', 'mudah'],
  [35, 'Br', 'Bromin', 'halogen', 'sulit'],
  [36, 'Kr', 'Kripton', 'gas mulia', 'sulit'],
  [47, 'Ag', 'Perak', 'logam transisi', 'mudah'],
  [50, 'Sn', 'Timah', 'logam pasca-transisi', 'sedang'],
  [53, 'I', 'Yodium', 'halogen', 'sedang'],
  [54, 'Xe', 'Xenon', 'gas mulia', 'sulit'],
  [56, 'Ba', 'Barium', 'logam alkali tanah', 'sulit'],
  [74, 'W', 'Wolfram', 'logam transisi', 'sulit'],
  [78, 'Pt', 'Platina', 'logam transisi', 'sedang'],
  [79, 'Au', 'Emas', 'logam transisi', 'mudah'],
  [80, 'Hg', 'Raksa', 'logam transisi', 'mudah'],
  [82, 'Pb', 'Timbal', 'logam pasca-transisi', 'sedang'],
  [86, 'Rn', 'Radon', 'gas mulia', 'sulit'],
  [92, 'U', 'Uranium', 'aktinida', 'sedang'],
];

const HTTP_CODES: Array<[code: number, meaning: string, desc: string]> = [
  [200, 'OK', 'Permintaan berhasil diproses server'],
  [201, 'Created', 'Sumber daya baru berhasil dibuat'],
  [204, 'No Content', 'Berhasil tanpa isi body respons'],
  [301, 'Moved Permanently', 'Alamat dialihkan permanen'],
  [302, 'Found', 'Alamat dialihkan sementara'],
  [304, 'Not Modified', 'Konten tidak berubah sejak cache terakhir'],
  [400, 'Bad Request', 'Format permintaan klien tidak valid'],
  [401, 'Unauthorized', 'Akses membutuhkan autentikasi'],
  [403, 'Forbidden', 'Server menolak akses meski dikenali'],
  [404, 'Not Found', 'Halaman atau resource tidak ditemukan'],
  [405, 'Method Not Allowed', 'Metode HTTP tidak didukung'],
  [408, 'Request Timeout', 'Waktu tunggu permintaan habis'],
  [409, 'Conflict', 'Terjadi bentrok status data'],
  [413, 'Payload Too Large', 'Ukuran kiriman melebihi batas'],
  [429, 'Too Many Requests', 'Terlalu banyak permintaan dalam waktu singkat'],
  [500, 'Internal Server Error', 'Kesalahan tak terduga di server'],
  [502, 'Bad Gateway', 'Respons tidak valid dari server hulu'],
  [503, 'Service Unavailable', 'Layanan sedang sibuk atau maintenance'],
  [504, 'Gateway Timeout', 'Server hulu tidak merespons tepat waktu'],
];

const TECH_TERMS: Array<[term: string, meaning: string, cat: string]> = [
  ['CPU', 'Central Processing Unit', 'perangkat keras'],
  ['GPU', 'Graphics Processing Unit', 'perangkat keras'],
  ['RAM', 'Random Access Memory', 'memori'],
  ['ROM', 'Read-Only Memory', 'memori'],
  ['SSD', 'Solid State Drive', 'penyimpanan'],
  ['HDD', 'Hard Disk Drive', 'penyimpanan'],
  ['URL', 'Uniform Resource Locator', 'web'],
  ['DNS', 'Domain Name System', 'jaringan'],
  ['HTTP', 'Hypertext Transfer Protocol', 'jaringan'],
  ['HTTPS', 'Hypertext Transfer Protocol Secure', 'keamanan'],
  ['IP', 'Internet Protocol', 'jaringan'],
  ['VPN', 'Virtual Private Network', 'keamanan'],
  ['HTML', 'HyperText Markup Language', 'web'],
  ['CSS', 'Cascading Style Sheets', 'web'],
  ['JSON', 'JavaScript Object Notation', 'data'],
  ['SQL', 'Structured Query Language', 'basis data'],
  ['API', 'Application Programming Interface', 'perangkat lunak'],
  ['SDK', 'Software Development Kit', 'perangkat lunak'],
  ['PWA', 'Progressive Web App', 'web'],
  ['PDF', 'Portable Document Format', 'dokumen'],
  ['PNG', 'Portable Network Graphics', 'gambar'],
  ['SVG', 'Scalable Vector Graphics', 'gambar'],
  ['USB', 'Universal Serial Bus', 'konektor'],
  ['HDMI', 'High-Definition Multimedia Interface', 'konektor'],
  ['LAN', 'Local Area Network', 'jaringan'],
  ['WAN', 'Wide Area Network', 'jaringan'],
  ['IOT', 'Internet of Things', 'teknologi'],
  ['QR', 'Quick Response', 'kode'],
  ['SIM', 'Subscriber Identity Module', 'seluler'],
  ['GPS', 'Global Positioning System', 'navigasi'],
];

const BODY_FACTS: Array<[organ: string, role: string, system: string]> = [
  ['Jantung', 'memompa darah ke seluruh tubuh', 'peredaran darah'],
  ['Paru-paru', 'tempat pertukaran oksigen dan karbon dioksida', 'pernapasan'],
  ['Hati', 'menawarkan racun dan memproduksi empedu', 'pencernaan'],
  ['Ginjal', 'menyaring limbah darah menjadi urine', 'ekskresi'],
  ['Lambung', 'mencerna makanan dengan asam klorida dan enzim pepsin', 'pencernaan'],
  ['Usus halus', 'menyerap sebagian besar sari-sari makanan', 'pencernaan'],
  ['Usus besar', 'menyerap air dari sisa pencernaan', 'pencernaan'],
  ['Pankreas', 'menghasilkan hormon insulin dan enzim pencernaan', 'endokrin'],
  ['Otak besar', 'mengatur berpikir sadar, memori, dan bahasa', 'saraf'],
  ['Otak kecil', 'menjaga keseimbangan dan koordinasi gerak tubuh', 'saraf'],
  ['Retina', 'menangkap bayangan cahaya pada mata', 'indra'],
  ['Koklea', 'mengubah getaran bunyi menjadi sinyal saraf di telinga', 'indra'],
  ['Trakea', 'menyalurkan udara dari laring menuju bronkus', 'pernapasan'],
  ['Diafragma', 'otot pemisah dada dan perut yang membantu bernapas', 'pernapasan'],
  ['Sumsum tulang', 'memproduksi sel darah merah dan sel darah putih', 'peredaran darah'],
  ['Limpa', 'menyaring sel darah merah tua dan mendukung imun', 'limfatik'],
  ['Kelenjar tiroid', 'mengatur laju metabolisme tubuh', 'endokrin'],
  ['Epiglotis', 'menutup saluran napas saat menelan makanan', 'pernapasan'],
];

const PLANETS: Array<[name: string, order: number, moonsInfo: string, trait: string]> = [
  ['Merkurius', 1, '0 bulan', 'planet terdekat dari Matahari dan terkecil'],
  ['Venus', 2, '0 bulan', 'planet terpanas karena efek rumah kaca tebal'],
  ['Bumi', 3, '1 bulan', 'satu-satunya planet yang diketahui memiliki kehidupan'],
  ['Mars', 4, '2 bulan', 'dikenal sebagai Planet Merah'],
  ['Jupiter', 5, 'lebih dari 90 bulan', 'planet terbesar di Tata Surya'],
  ['Saturnus', 6, 'lebih dari 140 bulan', 'terkenal dengan sistem cincin es paling mencolok'],
  ['Uranus', 7, 'sekitar 28 bulan', 'berotasi miring hampir sejajar bidang orbit'],
  ['Neptunus', 8, 'sekitar 16 bulan', 'planet terjauh dengan angin supersonik terkuat'],
];

export function generateScienceTechQuestions(): Question[] {
  const rng = makeRng(20261602);
  const out: Question[] = [];
  let seq = 1;
  const nextId = (prefix: string) => `m16_sc_${prefix}_${seq++}`;

  // 1) Newton's 2nd law: F = m × a (~300)
  for (let m = 2; m <= 21; m += 1) {
    for (let a = 2; a <= 16; a += 1) {
      const f = m * a;
      const q = makeQuestion(
        nextId('force'),
        'sains',
        m <= 10 ? 'mudah' : 'sedang',
        `Benda bermassa ${m} kg dipercepat sebesar ${a} m/s². Berapa gaya total (F) yang bekerja?`,
        `${f} N`,
        numericDistractors(f, [-m, -a, -4, 4, a, m], (n) => `${n} N`),
        `Hukum II Newton: F = m × a = ${m} × ${a} = ${f} N.`,
        rng
      );
      if (q) out.push(q);
    }
  }

  // 2) Speed / Distance / Time: s = v × t (~300)
  for (let v = 20; v <= 115; v += 5) {
    for (let t = 1; t <= 15; t += 1) {
      if (t > 9 && v % 10 !== 0) continue;
      const s = v * t;
      const q = makeQuestion(
        nextId('dist'),
        'sains',
        t <= 5 ? 'mudah' : 'sedang',
        `Kendaraan melaju konstan ${v} km/jam selama ${t} jam. Berapa jarak tempuhnya?`,
        `${s} km`,
        numericDistractors(s, [-v, -10, 10, v, 20, -20], (n) => `${n} km`),
        `Jarak s = v × t = ${v} × ${t} = ${s} km.`,
        rng
      );
      if (q) out.push(q);
    }
  }

  // 3) Ohm's Law: V = I × R (~360)
  for (let i = 1; i <= 15; i += 1) {
    for (let r = 4; r <= 48; r += 2) {
      const v = i * r;
      const q = makeQuestion(
        nextId('ohm'),
        'sains',
        i <= 5 ? 'mudah' : 'sedang',
        `Menurut Hukum Ohm, arus ${i} A melewati hambatan ${r} Ω menghasilkan tegangan berapa volt?`,
        `${v} V`,
        numericDistractors(v, [-r, -i, -2, 2, i, r], (n) => `${n} V`),
        `Tegangan V = I × R = ${i} × ${r} = ${v} V.`,
        rng
      );
      if (q) out.push(q);
    }
  }

  // 4) Gravitational potential energy: Ep = m × g × h (g = 10 m/s²) (~250)
  for (let m = 2; m <= 20; m += 2) {
    for (let h = 2; h <= 26; h += 1) {
      const ep = m * 10 * h;
      const q = makeQuestion(
        nextId('ep'),
        'sains',
        'sedang',
        `Benda ${m} kg berada di ketinggian ${h} m (g = 10 m/s²). Berapa energi potensial gravitasinya?`,
        `${ep} J`,
        numericDistractors(ep, [-20, -10, 10, 20, 50, -50], (n) => `${n} J`),
        `Ep = m × g × h = ${m} × 10 × ${h} = ${ep} Joule.`,
        rng
      );
      if (q) out.push(q);
    }
  }

  // 5) Kinetic energy: Ek = ½ × m × v² (~140)
  for (let m = 2; m <= 20; m += 2) {
    for (let v = 2; v <= 15; v += 1) {
      const ek = 0.5 * m * v * v;
      const q = makeQuestion(
        nextId('ek'),
        'sains',
        'sulit',
        `Benda bermassa ${m} kg bergerak dengan kelajuan ${v} m/s. Hitung energi kinetiknya!`,
        `${ek} J`,
        numericDistractors(ek, [-m * v, -10, 10, 20, m * v, -20], (n) => `${n} J`),
        `Ek = ½ × m × v² = ½ × ${m} × ${v}² = ${ek} J.`,
        rng
      );
      if (q) out.push(q);
    }
  }

  // 6) Power: P = W / t (~200)
  for (let p = 15; p <= 115; p += 5) {
    for (let t = 2; t <= 11; t += 1) {
      const w = p * t;
      const q = makeQuestion(
        nextId('pow'),
        'sains',
        'sedang',
        `Usaha sebesar ${w} J dikerjakan selama ${t} detik. Berapa daya yang dihasilkan?`,
        `${p} W`,
        numericDistractors(p, [-10, -5, 5, 10, 15, -15], (n) => `${n} W`),
        `Daya P = W ÷ t = ${w} ÷ ${t} = ${p} Watt.`,
        rng
      );
      if (q) out.push(q);
    }
  }

  // 7) Periodic table elements (symbol, atomic number, group) (~126)
  for (const [z, sym, name, group, diff] of ELEMENTS) {
    const otherSyms = ELEMENTS.filter((e) => e[1] !== sym).map((e) => e[1]);
    const otherNames = ELEMENTS.filter((e) => e[2] !== name).map((e) => e[2]);
    const q1 = makeQuestion(
      nextId('elsym'),
      'sains',
      diff,
      `Apa simbol kimia resmi untuk unsur ${name}?`,
      sym,
      [otherSyms[(z * 3) % otherSyms.length], otherSyms[(z * 7 + 2) % otherSyms.length], otherSyms[(z * 11 + 5) % otherSyms.length]],
      `Unsur ${name} bernomor atom ${z} dan bersimbol ${sym}.`,
      rng
    );
    if (q1) out.push(q1);

    const q2 = makeQuestion(
      nextId('elnum'),
      'sains',
      diff,
      `Nomor atom berapakah yang dimiliki unsur ${name} (${sym}) pada tabel periodik?`,
      String(z),
      numericDistractors(z, [-3, -2, -1, 1, 2, 3]),
      `${name} (${sym}) termasuk golongan ${group} dengan nomor atom ${z}.`,
      rng
    );
    if (q2) out.push(q2);

    const q3 = makeQuestion(
      nextId('elname'),
      'sains',
      diff,
      `Dalam sistem periodik, simbol "${sym}" mewakili unsur bernama ...`,
      name,
      [otherNames[(z * 5) % otherNames.length], otherNames[(z * 9 + 1) % otherNames.length], otherNames[(z * 13 + 3) % otherNames.length]],
      `Simbol ${sym} adalah lambang unsur ${name} (nomor atom ${z}).`,
      rng
    );
    if (q3) out.push(q3);
  }

  // 8) Binary to Decimal (0..255) & Decimal to Binary (~512)
  for (let n = 10; n <= 255; n += 1) {
    const bin = n.toString(2);
    const q1 = makeQuestion(
      nextId('bindec'),
      'sains',
      n < 64 ? 'mudah' : n < 160 ? 'sedang' : 'sulit',
      `Berapakah nilai desimal dari bilangan biner ${bin}₂?`,
      String(n),
      numericDistractors(n, [-8, -4, -2, -1, 1, 2, 4, 8]),
      `Bilangan biner ${bin}₂ jika dikonversi ke basis 10 bernilai ${n}.`,
      rng
    );
    if (q1) out.push(q1);

    if (n <= 128 && n % 1 === 0) {
      const hex = n.toString(16).toUpperCase();
      const hexDist = [n + 1, n - 1, n + 2, n + 16, n - 2].filter((x) => x > 0 && x !== n).map((x) => x.toString(16).toUpperCase());
      const q2 = makeQuestion(
        nextId('dechex'),
        'sains',
        n < 32 ? 'sedang' : 'sulit',
        `Dalam sistem heksadesimal (basis 16), bilangan desimal ${n} ditulis sebagai ...`,
        hex,
        hexDist,
        `${n} dalam basis 16 sama dengan 0x${hex}.`,
        rng
      );
      if (q2) out.push(q2);
    }
  }

  // 9) Digital storage conversions: MB ↔ KB, GB ↔ MB (~100)
  for (let gb = 1; gb <= 64; gb += 1) {
    if (gb > 20 && gb % 2 !== 0) continue;
    const mb = gb * 1024;
    const q = makeQuestion(
      nextId('gbmb'),
      'sains',
      gb <= 8 ? 'mudah' : 'sedang',
      `Dalam satuan biner komputer (1 GB = 1024 MB), berapa MB kapasitas ${gb} GB?`,
      `${mb.toLocaleString('id-ID')} MB`,
      numericDistractors(mb, [-1024, -24, 24, 100, 1024, -100], (n) => `${n.toLocaleString('id-ID')} MB`),
      `${gb} × 1024 MB = ${mb.toLocaleString('id-ID')} MB.`,
      rng
    );
    if (q) out.push(q);
  }

  // 10) HTTP Status Codes & Tech Acronyms (~120)
  for (let i = 0; i < HTTP_CODES.length; i += 1) {
    const [code, meaning, desc] = HTTP_CODES[i];
    const dist = HTTP_CODES.filter((h) => h[0] !== code).map((h) => `${h[0]} ${h[1]}`);
    const q = makeQuestion(
      nextId('http'),
      'sains',
      'sedang',
      `Kode status HTTP manakah yang berarti "${desc}"?`,
      `${code} ${meaning}`,
      [dist[(i * 3) % dist.length], dist[(i * 5 + 1) % dist.length], dist[(i * 7 + 2) % dist.length]],
      `Kode HTTP ${code} (${meaning}) digunakan saat: ${desc.toLowerCase()}.`,
      rng
    );
    if (q) out.push(q);
  }

  for (let i = 0; i < TECH_TERMS.length; i += 1) {
    const [term, meaning, cat] = TECH_TERMS[i];
    const dist = TECH_TERMS.filter((t) => t[0] !== term).map((t) => t[1]);
    const q = makeQuestion(
      nextId('acro'),
      'sains',
      'mudah',
      `Dalam dunia ${cat}, apa kepanjangan resmi dari singkatan "${term}"?`,
      meaning,
      [dist[(i * 3) % dist.length], dist[(i * 7 + 1) % dist.length], dist[(i * 11 + 2) % dist.length]],
      `${term} merupakan singkatan dari ${meaning}.`,
      rng
    );
    if (q) out.push(q);
  }

  // 11) Human Body & Planets (~60)
  for (let i = 0; i < BODY_FACTS.length; i += 1) {
    const [organ, role, system] = BODY_FACTS[i];
    const dist = BODY_FACTS.filter((b) => b[0] !== organ).map((b) => b[0]);
    const q = makeQuestion(
      nextId('organ'),
      'sains',
      'mudah',
      `Organ tubuh yang bertugas ${role} adalah ...`,
      organ,
      [dist[(i * 3) % dist.length], dist[(i * 5 + 1) % dist.length], dist[(i * 7 + 2) % dist.length]],
      `${organ} termasuk bagian dari sistem ${system} manusia.`,
      rng
    );
    if (q) out.push(q);
  }

  for (let i = 0; i < PLANETS.length; i += 1) {
    const [name, order, moons, trait] = PLANETS[i];
    const dist = PLANETS.filter((p) => p[0] !== name).map((p) => p[0]);
    const q = makeQuestion(
      nextId('planet'),
      'sains',
      'mudah',
      `Planet ke-${order} dari Matahari yang ${trait} adalah ...`,
      name,
      [dist[i % dist.length], dist[(i + 2) % dist.length], dist[(i + 4) % dist.length]],
      `${name} adalah planet urutan ke-${order} dan memiliki ${moons}.`,
      rng
    );
    if (q) out.push(q);
  }

  // 12) Logic gates truth table combinations (~120)
  const gateNames = ['AND', 'OR', 'XOR', 'NAND', 'NOR'] as const;
  const evalGate = (g: (typeof gateNames)[number], a: number, b: number) => {
    if (g === 'AND') return a & b;
    if (g === 'OR') return a | b;
    if (g === 'XOR') return a ^ b;
    if (g === 'NAND') return (a & b) ? 0 : 1;
    return (a | b) ? 0 : 1;
  };
  for (const g of gateNames) {
    for (const a of [0, 1]) {
      for (const b of [0, 1]) {
        const res = evalGate(g, a, b);
        const q = makeQuestion(
          nextId('gate'),
          'sains',
          'sulit',
          `Gerbang logika ${g} menerima input A = ${a} dan B = ${b}. Outputnya adalah ...`,
          String(res),
          [String(res === 1 ? 0 : 1), '2', 'Undefined'],
          `Pada gerbang ${g}, kombinasi (${a}, ${b}) menghasilkan ${res}.`,
          rng
        );
        if (q) out.push(q);
      }
    }
  }

  // 13) Density: m = ρ × V (~260)
  for (let rho = 2; rho <= 14; rho += 1) {
    for (let vol = 3; vol <= 22; vol += 1) {
      const mass = rho * vol;
      const q = makeQuestion(
        nextId('rho'),
        'sains',
        'sedang',
        `Zat bermassa jenis ${rho} g/cm³ menempati volume ${vol} cm³. Berapa massa zat tersebut?`,
        `${mass} gram`,
        numericDistractors(mass, [-rho, -vol, -3, 3, vol, rho], (n) => `${n} gram`),
        `Massa m = ρ × V = ${rho} × ${vol} = ${mass} gram.`,
        rng
      );
      if (q) out.push(q);
    }
  }

  return out;
}
