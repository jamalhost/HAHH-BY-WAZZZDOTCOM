import { Question } from '../../../types';
import { makeQuestion, makeRng, numericDistractors } from '../massive5000/utils';

const ELEMENTS: Array<[num: number, sym: string, name: string, group: string]> = [
  [1, 'H', 'Hidrogen', 'Nonlogam'], [2, 'He', 'Helium', 'Gas mulia'], [3, 'Li', 'Litium', 'Logam alkali'],
  [4, 'Be', 'Berilium', 'Alkali tanah'], [5, 'B', 'Boron', 'Metaloid'], [6, 'C', 'Karbon', 'Nonlogam'],
  [7, 'N', 'Nitrogen', 'Nonlogam'], [8, 'O', 'Oksigen', 'Nonlogam'], [9, 'F', 'Fluorin', 'Halogen'],
  [10, 'Ne', 'Neon', 'Gas mulia'], [11, 'Na', 'Natrium', 'Logam alkali'], [12, 'Mg', 'Magnesium', 'Alkali tanah'],
  [13, 'Al', 'Aluminium', 'Logam'], [14, 'Si', 'Silikon', 'Metaloid'], [15, 'P', 'Fosfor', 'Nonlogam'],
  [16, 'S', 'Belerang', 'Nonlogam'], [17, 'Cl', 'Klorin', 'Halogen'], [18, 'Ar', 'Argon', 'Gas mulia'],
  [19, 'K', 'Kalium', 'Logam alkali'], [20, 'Ca', 'Kalsium', 'Alkali tanah'], [22, 'Ti', 'Titanium', 'Logam transisi'],
  [24, 'Cr', 'Kromium', 'Logam transisi'], [25, 'Mn', 'Mangan', 'Logam transisi'], [26, 'Fe', 'Besi', 'Logam transisi'],
  [27, 'Co', 'Kobalt', 'Logam transisi'], [28, 'Ni', 'Nikel', 'Logam transisi'], [29, 'Cu', 'Tembaga', 'Logam transisi'],
  [30, 'Zn', 'Seng', 'Logam transisi'], [33, 'As', 'Arsenik', 'Metaloid'], [35, 'Br', 'Bromin', 'Halogen'],
  [36, 'Kr', 'Kripton', 'Gas mulia'], [47, 'Ag', 'Perak', 'Logam transisi'], [50, 'Sn', 'Timah', 'Logam'],
  [53, 'I', 'Yodium', 'Halogen'], [54, 'Xe', 'Xenon', 'Gas mulia'], [56, 'Ba', 'Barium', 'Alkali tanah'],
  [74, 'W', 'Wolfram', 'Logam transisi'], [78, 'Pt', 'Platina', 'Logam transisi'], [79, 'Au', 'Emas', 'Logam transisi'],
  [80, 'Hg', 'Raksa', 'Logam transisi'], [82, 'Pb', 'Timbal', 'Logam'], [92, 'U', 'Uranium', 'Aktinida'],
];

const TECH_ACRONYMS: Array<[string, string]> = [
  ['HTML', 'HyperText Markup Language'], ['CSS', 'Cascading Style Sheets'], ['HTTP', 'HyperText Transfer Protocol'],
  ['HTTPS', 'HyperText Transfer Protocol Secure'], ['DNS', 'Domain Name System'], ['IP', 'Internet Protocol'],
  ['URL', 'Uniform Resource Locator'], ['SQL', 'Structured Query Language'], ['API', 'Application Programming Interface'],
  ['JSON', 'JavaScript Object Notation'], ['XML', 'Extensible Markup Language'], ['CPU', 'Central Processing Unit'],
  ['GPU', 'Graphics Processing Unit'], ['RAM', 'Random Access Memory'], ['ROM', 'Read-Only Memory'],
  ['SSD', 'Solid State Drive'], ['HDD', 'Hard Disk Drive'], ['USB', 'Universal Serial Bus'],
  ['LAN', 'Local Area Network'], ['WAN', 'Wide Area Network'], ['VPN', 'Virtual Private Network'],
  ['PDF', 'Portable Document Format'], ['PNG', 'Portable Network Graphics'], ['SVG', 'Scalable Vector Graphics'],
  ['GIF', 'Graphics Interchange Format'], ['GPS', 'Global Positioning System'], ['NFC', 'Near Field Communication'],
  ['LED', 'Light Emitting Diode'], ['LCD', 'Liquid Crystal Display'], ['AI', 'Artificial Intelligence'],
  ['ML', 'Machine Learning'], ['OS', 'Operating System'], ['UI', 'User Interface'], ['UX', 'User Experience'],
  ['SDK', 'Software Development Kit'], ['CLI', 'Command Line Interface'], ['SMTP', 'Simple Mail Transfer Protocol'],
  ['FTP', 'File Transfer Protocol'], ['SSH', 'Secure Shell'], ['TCP', 'Transmission Control Protocol'],
  ['UDP', 'User Datagram Protocol'], ['IoT', 'Internet of Things'], ['RGB', 'Red Green Blue'],
  ['CMOS', 'Complementary Metal-Oxide-Semiconductor'], ['BIOS', 'Basic Input Output System'],
  ['JWT', 'JSON Web Token'], ['REST', 'Representational State Transfer'], ['CORS', 'Cross-Origin Resource Sharing'],
];

const SI_UNITS: Array<[qty: string, unit: string, sym: string]> = [
  ['Panjang', 'Meter', 'm'], ['Massa', 'Kilogram', 'kg'], ['Waktu', 'Sekon', 's'],
  ['Arus listrik', 'Ampere', 'A'], ['Suhu termodinamika', 'Kelvin', 'K'], ['Jumlah zat', 'Mol', 'mol'],
  ['Intensitas cahaya', 'Kandela', 'cd'], ['Gaya', 'Newton', 'N'], ['Energi / Usaha', 'Joule', 'J'],
  ['Daya', 'Watt', 'W'], ['Tekanan', 'Pascal', 'Pa'], ['Frekuensi', 'Hertz', 'Hz'],
  ['Muatan listrik', 'Coulomb', 'C'], ['Tegangan listrik', 'Volt', 'V'], ['Hambatan listrik', 'Ohm', 'Ω'],
  ['Kapasitansi', 'Farad', 'F'], ['Medan magnet', 'Tesla', 'T'], ['Induktansi', 'Henry', 'H'],
  ['Fluks cahaya', 'Lumen', 'lm'], ['Radioaktivitas', 'Becquerel', 'Bq'],
];

const PORTS: Array<[number, string]> = [
  [21, 'FTP'], [22, 'SSH'], [23, 'Telnet'], [25, 'SMTP'], [53, 'DNS'],
  [80, 'HTTP'], [110, 'POP3'], [143, 'IMAP'], [443, 'HTTPS'], [3306, 'MySQL'],
  [5432, 'PostgreSQL'], [6379, 'Redis'], [8080, 'HTTP Alternatif'], [27017, 'MongoDB'],
];

export function generateScienceExpandedQuestions(): Question[] {
  const rng = makeRng(20260803);
  const out: Question[] = [];
  let seq = 1;
  const nextId = (p: string) => `m8_sc_${p}_${seq++}`;

  // 1) Binary -> Decimal (values 18..255) (~200 unique)
  for (let n = 18; n <= 217; n += 1) {
    const bin = n.toString(2);
    const q = makeQuestion(
      nextId('b2d'),
      'sains',
      n < 64 ? 'sedang' : 'sulit',
      `Berapakah nilai desimal dari bilangan biner ${bin}₂?`,
      String(n),
      numericDistractors(n, [-2, -1, 1, 2, 4, -4]),
      `Konversi basis-2: ${bin}₂ = ${n}₁₀.`,
      rng
    );
    if (q) out.push(q);
  }

  // 2) Decimal -> Binary (values 16..155) (~140 unique)
  for (let n = 16; n <= 155; n += 1) {
    const bin = n.toString(2);
    const d1 = (n + 1).toString(2);
    const d2 = (n - 1).toString(2);
    const d3 = (n + 2).toString(2);
    const d4 = (n ^ 4).toString(2);
    const q = makeQuestion(
      nextId('d2b'),
      'sains',
      n < 64 ? 'sedang' : 'sulit',
      `Bagaimana penulisan bilangan desimal ${n} dalam bentuk biner (basis-2)?`,
      bin,
      [d1, d2, d3, d4],
      `${n}₁₀ jika dikonversi ke biner menjadi ${bin}₂.`,
      rng
    );
    if (q) out.push(q);
  }

  // 3) Hexadecimal -> Decimal (~150 unique)
  for (let n = 20; n <= 169; n += 1) {
    const hex = n.toString(16).toUpperCase();
    const q = makeQuestion(
      nextId('h2d'),
      'sains',
      'sulit',
      `Berapakah nilai desimal dari bilangan heksadesimal 0x${hex}?`,
      String(n),
      numericDistractors(n, [-4, -1, 1, 4, 16, -16]),
      `Konversi basis-16: 0x${hex} = ${n}₁₀.`,
      rng
    );
    if (q) out.push(q);
  }

  // 4) Physics: Ohm's Law V = I * R (~140 unique)
  for (let i = 2; i <= 15; i += 1) {
    for (let r = 3; r <= 21; r += 2) {
      const v = i * r;
      const q = makeQuestion(
        nextId('ohm'),
        'sains',
        'sedang',
        `Arus listrik ${i} A mengalir melalui resistor ${r} Ω. Berapakah tegangannya (Hukum Ohm)?`,
        `${v} Volt`,
        numericDistractors(v, [-r, r, -i, i, 5, -5], (x) => `${x} Volt`),
        `Hukum Ohm: V = I × R = ${i} × ${r} = ${v} Volt.`,
        rng
      );
      if (q) out.push(q);
    }
  }

  // 5) Physics: Force F = m * a (~120 unique)
  for (let m = 2; m <= 20; m += 2) {
    for (let a = 3; a <= 14; a += 1) {
      const f = m * a;
      const q = makeQuestion(
        nextId('frc'),
        'sains',
        'mudah',
        `Sebuah benda bermassa ${m} kg dipercepat ${a} m/s². Berapakah besar gaya (F = m·a)?`,
        `${f} N`,
        numericDistractors(f, [-m, m, -a, a, 6, -6], (x) => `${x} N`),
        `Hukum Newton II: F = m × a = ${m} × ${a} = ${f} Newton.`,
        rng
      );
      if (q) out.push(q);
    }
  }

  // 6) Physics: Electrical Power P = V * I (~90 unique)
  for (let v = 10; v <= 100; v += 10) {
    for (let i = 2; i <= 10; i += 1) {
      const p = v * i;
      const q = makeQuestion(
        nextId('pwr'),
        'sains',
        'sedang',
        `Alat listrik bekerja pada tegangan ${v} V dengan arus ${i} A. Berapa daya listriknya?`,
        `${p} Watt`,
        numericDistractors(p, [-v, v, -10, 10, 20, -20], (x) => `${x} Watt`),
        `Daya listrik P = V × I = ${v} × ${i} = ${p} Watt.`,
        rng
      );
      if (q) out.push(q);
    }
  }

  // 7) Temperature C <-> K and C -> F (~120 unique)
  for (let c = -20; c <= 115; c += 5) {
    const k = c + 273;
    const f = Math.round((c * 9) / 5 + 32);
    const qk = makeQuestion(
      nextId('c2k'),
      'sains',
      'mudah',
      `Suhu ${c}°C setara dengan berapa Kelvin (pembulatan 273)?`,
      `${k} K`,
      numericDistractors(k, [-10, -5, 5, 10, 20, -20], (x) => `${x} K`),
      `K = °C + 273 = ${c} + 273 = ${k} K.`,
      rng
    );
    if (qk) out.push(qk);

    const qf = makeQuestion(
      nextId('c2f'),
      'sains',
      'sedang',
      `Suhu ${c}°C jika diubah ke skala Fahrenheit (°F) adalah?`,
      `${f}°F`,
      numericDistractors(f, [-9, -5, 5, 9, 12, -12], (x) => `${x}°F`),
      `°F = (9/5 × ${c}) + 32 = ${f}°F.`,
      rng
    );
    if (qf) out.push(qf);
  }

  // 8) Chemical elements (Symbol -> Atomic Number, Name -> Group, Symbol -> Name) (~126 unique)
  const syms = ELEMENTS.map((e) => e[1]);
  const names = ELEMENTS.map((e) => e[2]);
  const groups = Array.from(new Set(ELEMENTS.map((e) => e[3])));
  for (const [num, sym, name, grp] of ELEMENTS) {
    const q1 = makeQuestion(
      nextId('el_n'),
      'sains',
      num <= 20 ? 'mudah' : 'sulit',
      `Berapakah nomor atom unsur kimia "${name}" (${sym})?`,
      String(num),
      numericDistractors(num, [-2, -1, 1, 2, 3, -3]),
      `Pada tabel periodik, ${name} (${sym}) memiliki nomor atom ${num}.`,
      rng
    );
    if (q1) out.push(q1);

    const q2 = makeQuestion(
      nextId('el_s'),
      'sains',
      num <= 20 ? 'mudah' : 'sedang',
      `Apa lambang kimia resmi untuk unsur "${name}"?`,
      sym,
      syms.filter((s) => s !== sym).sort(() => rng() - 0.5).slice(0, 4),
      `Lambang kimia untuk ${name} adalah "${sym}".`,
      rng
    );
    if (q2) out.push(q2);

    const q3 = makeQuestion(
      nextId('el_g'),
      'sains',
      'sulit',
      `Termasuk golongan/kelompok apakah unsur "${name}" (${sym})?`,
      grp,
      groups.filter((g) => g !== grp).sort(() => rng() - 0.5).slice(0, 4),
      `Unsur ${name} (${sym}) tergolong ${grp}.`,
      rng
    );
    if (q3) out.push(q3);

    void names;
  }

  // 9) Tech acronyms & SI Units & Network Ports (~82 unique)
  const allFull = TECH_ACRONYMS.map((t) => t[1]);
  for (const [acr, full] of TECH_ACRONYMS) {
    const q = makeQuestion(
      nextId('acr'),
      'sains',
      'sedang',
      `Apa kepanjangan singkatan teknologi "${acr}"?`,
      full,
      allFull.filter((x) => x !== full).sort(() => rng() - 0.5).slice(0, 4),
      `${acr} adalah singkatan dari "${full}".`,
      rng
    );
    if (q) out.push(q);
  }
  const allUnits = SI_UNITS.map((u) => `${u[1]} (${u[2]})`);
  for (const [qty, unit, sym] of SI_UNITS) {
    const ans = `${unit} (${sym})`;
    const q = makeQuestion(
      nextId('si'),
      'sains',
      'mudah',
      `Apa satuan SI untuk besaran fisika "${qty}"?`,
      ans,
      allUnits.filter((x) => x !== ans).sort(() => rng() - 0.5).slice(0, 4),
      `Satuan SI dari ${qty} adalah ${unit} (${sym}).`,
      rng
    );
    if (q) out.push(q);
  }
  const allSvc = PORTS.map((p) => p[1]);
  for (const [port, svc] of PORTS) {
    const q = makeQuestion(
      nextId('prt'),
      'sains',
      'sulit',
      `Protokol/layanan jaringan apakah yang secara default memakai port ${port}?`,
      svc,
      allSvc.filter((x) => x !== svc).sort(() => rng() - 0.5).slice(0, 4),
      `Port default ${port} digunakan oleh ${svc}.`,
      rng
    );
    if (q) out.push(q);
  }

  // 10) Data storage conversion (GB <-> MB, MB <-> KB using 1024 binary) (~80 unique)
  for (let g = 2; g <= 40; g += 1) {
    const mb = g * 1024;
    const q = makeQuestion(
      nextId('gb'),
      'sains',
      'sedang',
      `Dalam perhitungan biner (1 GB = 1.024 MB), ${g} GB setara dengan berapa MB?`,
      `${mb.toLocaleString('id-ID')} MB`,
      numericDistractors(mb, [-1024, 1024, -24, 24, -100, 100], (x) => `${x.toLocaleString('id-ID')} MB`),
      `${g} × 1.024 MB = ${mb.toLocaleString('id-ID')} MB.`,
      rng
    );
    if (q) out.push(q);
  }

  return out;
}
