export interface EmojiRebusItem {
  id: string;
  emojis: string;
  hint: string;
  options: [string, string, string, string];
  correctIndex: 0 | 1 | 2 | 3;
  explanation: string;
}

export interface SilhouetteItem {
  id: string;
  viewBox: string;
  path: string;
  hint: string;
  options: [string, string, string, string];
  correctIndex: 0 | 1 | 2 | 3;
  explanation: string;
}

export interface SynthMelodyItem {
  id: string;
  title: string;
  hint: string;
  /** Frequency in Hz (0 = rest) and duration in ms */
  notes: Array<{ freq: number; ms: number }>;
  options: [string, string, string, string];
  correctIndex: 0 | 1 | 2 | 3;
  explanation: string;
}

export const EMOJI_REBUS_ITEMS: EmojiRebusItem[] = [
  { id: 'em1', emojis: '🌙 + 🍯', hint: 'Liburan romantis', options: ['Bulan Madu', 'Kue Bulan', 'Madu Hutan', 'Malam Minggu'], correctIndex: 0, explanation: 'Bulan + Madu = Bulan Madu!' },
  { id: 'em2', emojis: '👀 + ☀️', hint: 'Bunga kuning', options: ['Kacamata', 'Matahari', 'Bintang Pagi', 'Cahaya Mata'], correctIndex: 1, explanation: 'Mata + Hari (matahari)!' },
  { id: 'em3', emojis: '🦶 + ⛰️', hint: 'Area bawah gunung', options: ['Puncak Gunung', 'Kaki Gunung', 'Batu Besar', 'Jalan Naik'], correctIndex: 1, explanation: 'Kaki + Gunung = Kaki Gunung.' },
  { id: 'em4', emojis: '🍎 + 🍐 + 🍊', hint: 'Kumpulan vitamin', options: ['Sayuran', 'Buah-Buahan', 'Jus Dingin', 'Pasar Malam'], correctIndex: 1, explanation: 'Tiga buah melambangkan Buah-Buahan.' },
  { id: 'em5', emojis: '🔥 + 🏠', hint: 'Peristiwa darurat', options: ['Kebakaran', 'Api Unggun', 'Dapur Panas', 'Lampu Merah'], correctIndex: 0, explanation: 'Api melalap rumah = Kebakaran!' },
  { id: 'em6', emojis: '🌧️ + 🌈', hint: 'Setelah badai', options: ['Pelangi', 'Hujan Es', 'Awan Gelap', 'Gerimis'], correctIndex: 0, explanation: 'Hujan bertemu cahaya memunculkan Pelangi.' },
  { id: 'em7', emojis: '🐭 + 🐱', hint: 'Kartun klasik kejar-kejaran', options: ['Doraemon', 'Tom & Jerry', 'SpongeBob', 'Naruto'], correctIndex: 1, explanation: 'Kucing dan tikus terkenal: Tom & Jerry.' },
  { id: 'em8', emojis: '☕ + 📖', hint: 'Suasana santai', options: ['Ngopi & Baca', 'Tidur Siang', 'Olahraga Pagi', 'Belanja Online'], correctIndex: 0, explanation: 'Kopi dan buku = santai sambil Ngopi & Baca.' },
  { id: 'em9', emojis: '✈️ + 🏝️', hint: 'Rencana liburan', options: ['Kerja Lembur', 'Liburan ke Pulau', 'Ujian Akhir', 'Pindah Rumah'], correctIndex: 1, explanation: 'Pesawat menuju pulau tropis = Liburan ke Pulau.' },
  { id: 'em10', emojis: '🧊 + ☕', hint: 'Minuman favorit kafe', options: ['Es Kopi', 'Teh Panas', 'Susu Hangat', 'Cokelat Panas'], correctIndex: 0, explanation: 'Es + Kopi = Es Kopi!' },
  { id: 'em11', emojis: '🦁 + 👑', hint: 'Film animasi Disney', options: ['The Lion King', 'Finding Nemo', 'Toy Story', 'Cars'], correctIndex: 0, explanation: 'Singa bermahkota = The Lion King.' },
  { id: 'em12', emojis: '🐢 + 🐇', hint: 'Dongeng klasik balapan', options: ['Kancil & Buaya', 'Kura-Kura & Kelinci', 'Malin Kundang', 'Timun Mas'], correctIndex: 1, explanation: 'Balapan legendaris Kura-Kura dan Kelinci.' },
  { id: 'em13', emojis: '🍜 + 🥚 + 🌶️', hint: 'Makanan sejuta umat', options: ['Mie Pedas Telur', 'Sate Ayam', 'Soto Kudus', 'Gado-Gado'], correctIndex: 0, explanation: 'Mie + telur + cabai = Mie Pedas Telur.' },
  { id: 'em14', emojis: '🎸 + 🎤 + 🥁', hint: 'Acara musik langsung', options: ['Konser Band', 'Kelas Matematika', 'Lomba Lari', 'Rapat Kantor'], correctIndex: 0, explanation: 'Gitar, mikrofon, dan drum = Konser Band.' },
  { id: 'em15', emojis: '🧠 + ⚡', hint: 'Ide datang mendadak', options: ['Lupa Nama', 'Ide Brilian', 'Sakit Kepala', 'Ngantuk Berat'], correctIndex: 1, explanation: 'Otak + petir = Ide Brilian!' },
  { id: 'em16', emojis: '🚀 + 🌙', hint: 'Misi luar angkasa', options: ['Misi ke Bulan', 'Kapal Selam', 'Kereta Cepat', 'Sepeda Gunung'], correctIndex: 0, explanation: 'Roket menuju bulan = Misi ke Bulan.' },
  { id: 'em17', emojis: '🧊 + 🐻‍❄️', hint: 'Hewan kutub', options: ['Beruang Kutub', 'Panda', 'Harimau', 'Singa Laut'], correctIndex: 0, explanation: 'Es + beruang putih = Beruang Kutub.' },
  { id: 'em18', emojis: '🎂 + 🕯️ + 🎁', hint: 'Perayaan tahunan', options: ['Ulang Tahun', 'Hari Libur', 'Upacara', 'Piknik'], correctIndex: 0, explanation: 'Kue, lilin, dan kado = Ulang Tahun!' },
];

export const SVG_SILHOUETTE_ITEMS: SilhouetteItem[] = [
  {
    id: 'sil_monas',
    viewBox: '0 0 120 120',
    path: 'M57 12 C62 12 64 20 60 25 C56 20 58 12 57 12 Z M52 27 H68 L66 86 H54 Z M32 86 H88 L94 94 H26 Z M44 94 H76 L79 108 H41 Z',
    hint: 'Ikon Jakarta',
    options: ['Menara Eiffel', 'Monas', 'Candi Prambanan', 'Tugu Jogja'],
    correctIndex: 1,
    explanation: 'Monumen Nasional (Monas) dengan lidah api emas di puncaknya.',
  },
  {
    id: 'sil_heart',
    viewBox: '0 0 120 120',
    path: 'M60 100 C25 78 16 54 20 38 C24 22 44 18 60 36 C76 18 96 22 100 38 C104 54 95 78 60 100 Z',
    hint: 'Simbol perasaan',
    options: ['Daun', 'Hati', 'Bintang', 'Segitiga'],
    correctIndex: 1,
    explanation: 'Siluet klasik simbol Hati.',
  },
  {
    id: 'sil_star',
    viewBox: '0 0 120 120',
    path: 'M60 12 L74 44 L108 48 L82 70 L89 104 L60 86 L31 104 L38 70 L12 48 L46 44 Z',
    hint: 'Benda langit malam',
    options: ['Bulan Sabit', 'Bintang', 'Matahari', 'Awan'],
    correctIndex: 1,
    explanation: 'Siluet Bintang bersudut lima.',
  },
  {
    id: 'sil_crescent',
    viewBox: '0 0 120 120',
    path: 'M78 16 A46 46 0 1 0 78 104 A36 36 0 1 1 78 16 Z',
    hint: 'Muncul malam hari',
    options: ['Bulan Sabit', 'Sabit Panen', 'Pisang', 'Bumerang'],
    correctIndex: 0,
    explanation: 'Siluet Bulan Sabit di langit malam.',
  },
  {
    id: 'sil_house',
    viewBox: '0 0 120 120',
    path: 'M60 18 L18 54 H30 V102 H52 V76 H68 V102 H90 V54 H102 Z',
    hint: 'Tempat tinggal',
    options: ['Tenda', 'Rumah', 'Gedung', 'Jembatan'],
    correctIndex: 1,
    explanation: 'Siluet Rumah beratap segitiga.',
  },
  {
    id: 'sil_crown',
    viewBox: '0 0 120 120',
    path: 'M18 92 L24 38 L46 62 L60 28 L74 62 L96 38 L102 92 Z M20 96 H100 V104 H20 Z',
    hint: 'Aksesoris raja',
    options: ['Mahkota', 'Topi Pantai', 'Helm', 'Kacamata'],
    correctIndex: 0,
    explanation: 'Siluet Mahkota kerajaan dengan tiga puncak.',
  },
  {
    id: 'sil_bolt',
    viewBox: '0 0 120 120',
    path: 'M68 12 L26 68 H56 L48 108 L94 50 H64 Z',
    hint: 'Saat hujan deras',
    options: ['Pedang', 'Petir', 'Panah', 'Pohon'],
    correctIndex: 1,
    explanation: 'Siluet sambaran Petir yang jadi maskot kecepatan.',
  },
  {
    id: 'sil_fish',
    viewBox: '0 0 120 120',
    path: 'M16 60 C32 32 68 28 88 52 L106 36 V84 L88 68 C68 92 32 88 16 60 Z',
    hint: 'Hidup di air',
    options: ['Burung', 'Ikan', 'Kupu-kupu', 'Kelinci'],
    correctIndex: 1,
    explanation: 'Siluet Ikan dengan ekor di sebelah kanan.',
  },
  {
    id: 'sil_tree',
    viewBox: '0 0 120 120',
    path: 'M60 14 L26 52 H42 L20 78 H50 V106 H70 V78 H100 L78 52 H94 Z',
    hint: 'Tumbuhan hijau',
    options: ['Pohon Cemara', 'Bunga', 'Jamur', 'Kaktus'],
    correctIndex: 0,
    explanation: 'Siluet Pohon Cemara bertingkat.',
  },
  {
    id: 'sil_plane',
    viewBox: '0 0 120 120',
    path: 'M60 14 C65 14 68 22 68 32 V50 L106 72 V84 L68 70 V92 L82 102 V110 L60 104 L38 110 V102 L52 92 V70 L14 84 V72 L52 50 V32 C52 22 55 14 60 14 Z',
    hint: 'Transportasi udara',
    options: ['Roket', 'Pesawat Terbang', 'Helikopter', 'Perahu'],
    correctIndex: 1,
    explanation: 'Siluet Pesawat Terbang tampak dari atas.',
  },
  {
    id: 'sil_music',
    viewBox: '0 0 120 120',
    path: 'M46 28 L96 18 V82 C96 92 86 98 76 96 C66 94 62 84 68 76 C73 70 81 70 86 74 V38 L56 44 V90 C56 100 46 106 36 104 C26 102 22 92 28 84 C33 78 41 78 46 82 Z',
    hint: 'Berkaitan dengan lagu',
    options: ['Not Balok', 'Kunci Pas', 'Gitar', 'Sendok'],
    correctIndex: 0,
    explanation: 'Siluet Not Balok ganda.',
  },
  {
    id: 'sil_shield',
    viewBox: '0 0 120 120',
    path: 'M60 14 L98 28 V60 C98 84 80 100 60 108 C40 100 22 84 22 60 V28 Z',
    hint: 'Alat pelindung',
    options: ['Perisai', 'Topi', 'Sepatu', 'Jam'],
    correctIndex: 0,
    explanation: 'Siluet Perisai pelindung.',
  },
];

// Standard note frequencies (Hz)
const C4 = 261.63, D4 = 293.66, E4 = 329.63, F4 = 349.23, G4 = 392.0, A4 = 440.0, B4 = 493.88;
const C5 = 523.25, D5 = 587.33, E5 = 659.25, G5 = 783.99;

export const SYNTH_MELODY_ITEMS: SynthMelodyItem[] = [
  {
    id: 'mel_twinkle',
    title: 'Twinkle Twinkle Little Star',
    hint: 'Lagu pengantar tidur internasional',
    notes: [
      { freq: C4, ms: 260 }, { freq: C4, ms: 260 }, { freq: G4, ms: 260 }, { freq: G4, ms: 260 },
      { freq: A4, ms: 260 }, { freq: A4, ms: 260 }, { freq: G4, ms: 460 },
    ],
    options: ['Happy Birthday', 'Twinkle Twinkle Little Star', 'Balonku', 'Pelangi'],
    correctIndex: 1,
    explanation: 'Pola nada ikonik C-C-G-G-A-A-G adalah Twinkle Twinkle Little Star.',
  },
  {
    id: 'mel_hbd',
    title: 'Happy Birthday',
    hint: 'Lagu saat meniup lilin',
    notes: [
      { freq: C4, ms: 180 }, { freq: C4, ms: 140 }, { freq: D4, ms: 320 },
      { freq: C4, ms: 320 }, { freq: F4, ms: 320 }, { freq: E4, ms: 520 },
    ],
    options: ['Happy Birthday', 'Jingle Bells', 'Cicak di Dinding', 'Topi Saya Bundar'],
    correctIndex: 0,
    explanation: 'Melodi pembuka Happy Birthday to You!',
  },
  {
    id: 'mel_jingle',
    title: 'Jingle Bells',
    hint: 'Lagu lonceng ceria musim dingin',
    notes: [
      { freq: E4, ms: 220 }, { freq: E4, ms: 220 }, { freq: E4, ms: 400 },
      { freq: E4, ms: 220 }, { freq: E4, ms: 220 }, { freq: E4, ms: 400 },
      { freq: E4, ms: 220 }, { freq: G4, ms: 220 }, { freq: C4, ms: 280 }, { freq: D4, ms: 180 }, { freq: E4, ms: 460 },
    ],
    options: ['Gundul Pacul', 'Jingle Bells', 'Bintang Kecil', 'Soleram'],
    correctIndex: 1,
    explanation: 'Pengulangan nada E-E-E khas Jingle Bells.',
  },
  {
    id: 'mel_ode',
    title: 'Ode to Joy (Beethoven)',
    hint: 'Karya klasik terkenal',
    notes: [
      { freq: E4, ms: 260 }, { freq: E4, ms: 260 }, { freq: F4, ms: 260 }, { freq: G4, ms: 260 },
      { freq: G4, ms: 260 }, { freq: F4, ms: 260 }, { freq: E4, ms: 260 }, { freq: D4, ms: 260 },
      { freq: C4, ms: 260 }, { freq: C4, ms: 260 }, { freq: D4, ms: 260 }, { freq: E4, ms: 260 },
    ],
    options: ['Ode to Joy', 'Twinkle Twinkle', 'Balonku', 'Ampar-Ampar Pisang'],
    correctIndex: 0,
    explanation: 'Pembukaan Symphony No. 9 karya Beethoven: Ode to Joy.',
  },
  {
    id: 'mel_balonku',
    title: 'Balonku Ada Lima',
    hint: 'Lagu anak Indonesia tentang warna',
    notes: [
      { freq: E4, ms: 220 }, { freq: F4, ms: 220 }, { freq: G4, ms: 340 },
      { freq: C5, ms: 320 }, { freq: G4, ms: 220 }, { freq: E4, ms: 220 }, { freq: G4, ms: 420 },
    ],
    options: ['Balonku Ada Lima', 'Happy Birthday', 'Ode to Joy', 'Mary Had a Little Lamb'],
    correctIndex: 0,
    explanation: 'Nada naik ceria khas Balonku Ada Lima!',
  },
  {
    id: 'mel_mary',
    title: 'Mary Had a Little Lamb',
    hint: 'Lagu anak sederhana 3 nada',
    notes: [
      { freq: E4, ms: 250 }, { freq: D4, ms: 250 }, { freq: C4, ms: 250 }, { freq: D4, ms: 250 },
      { freq: E4, ms: 250 }, { freq: E4, ms: 250 }, { freq: E4, ms: 450 },
    ],
    options: ['Jingle Bells', 'Mary Had a Little Lamb', 'Twinkle Twinkle', 'Cicak di Dinding'],
    correctIndex: 1,
    explanation: 'Pola turun-naik E-D-C-D-E-E-E adalah Mary Had a Little Lamb.',
  },
  {
    id: 'mel_scale',
    title: 'Tangga Nada Do-Re-Mi',
    hint: 'Urutan nada naik berturut-turut',
    notes: [
      { freq: C4, ms: 200 }, { freq: D4, ms: 200 }, { freq: E4, ms: 200 }, { freq: F4, ms: 200 },
      { freq: G4, ms: 200 }, { freq: A4, ms: 200 }, { freq: B4, ms: 200 }, { freq: C5, ms: 400 },
    ],
    options: ['Tangga Nada Do-Re-Mi', 'Fanfare Juara', 'Alarm Pagi', 'Lagu Sedih'],
    correctIndex: 0,
    explanation: '8 nada mayor berurutan: Do-Re-Mi-Fa-Sol-La-Si-Do.',
  },
  {
    id: 'mel_fanfare',
    title: 'Fanfare Kemenangan',
    hint: 'Bunyi khas saat menang game',
    notes: [
      { freq: C5, ms: 160 }, { freq: C5, ms: 160 }, { freq: C5, ms: 160 },
      { freq: G4, ms: 260 }, { freq: A4, ms: 260 }, { freq: C5, ms: 200 }, { freq: E5, ms: 180 }, { freq: G5, ms: 480 },
    ],
    options: ['Fanfare Kemenangan', 'Ode to Joy', 'Mary Had a Little Lamb', 'Balonku'],
    correctIndex: 0,
    explanation: 'Melodi arpeggio naik C5-E5-G5 adalah Fanfare Kemenangan!',
  },
];

let activeAudioCtx: AudioContext | null = null;

export function playSynthMelody(notes: Array<{ freq: number; ms: number }>): () => void {
  if (typeof window === 'undefined') return () => {};
  const AudioCtx =
    window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return () => {};

  try {
    if (!activeAudioCtx || activeAudioCtx.state === 'closed') {
      activeAudioCtx = new AudioCtx();
    }
    if (activeAudioCtx.state === 'suspended') {
      activeAudioCtx.resume().catch(() => {});
    }
    const ctx = activeAudioCtx;
    const oscs: OscillatorNode[] = [];
    let t = ctx.currentTime + 0.04;

    for (const n of notes) {
      const dur = n.ms / 1000;
      if (n.freq > 0) {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(n.freq, t);
        gain.gain.setValueAtTime(0.001, t);
        gain.gain.exponentialRampToValueAtTime(0.22, t + 0.025);
        gain.gain.exponentialRampToValueAtTime(0.001, t + Math.max(0.06, dur - 0.02));
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(t);
        osc.stop(t + dur);
        oscs.push(osc);
      }
      t += dur;
    }

    return () => {
      for (const o of oscs) {
        try {
          o.stop();
        } catch {
          // ignore already stopped
        }
      }
    };
  } catch {
    return () => {};
  }
}
