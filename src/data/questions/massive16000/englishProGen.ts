import { Difficulty, Question } from '../../../types';
import { makeQuestion, makeRng } from '../massive5000/utils';

type EnVerb = [v1: string, v2: string, v3: string, meaning: string, diff: Difficulty];

const IRREGULAR_VERBS: EnVerb[] = [
  ['go', 'went', 'gone', 'pergi', 'mudah'],
  ['eat', 'ate', 'eaten', 'makan', 'mudah'],
  ['drink', 'drank', 'drunk', 'minum', 'mudah'],
  ['see', 'saw', 'seen', 'melihat', 'mudah'],
  ['take', 'took', 'taken', 'mengambil', 'mudah'],
  ['give', 'gave', 'given', 'memberi', 'mudah'],
  ['make', 'made', 'made', 'membuat', 'mudah'],
  ['write', 'wrote', 'written', 'menulis', 'mudah'],
  ['read', 'read', 'read', 'membaca', 'mudah'],
  ['speak', 'spoke', 'spoken', 'berbicara', 'mudah'],
  ['buy', 'bought', 'bought', 'membeli', 'mudah'],
  ['bring', 'brought', 'brought', 'membawa', 'mudah'],
  ['think', 'thought', 'thought', 'berpikir', 'mudah'],
  ['teach', 'taught', 'taught', 'mengajar', 'mudah'],
  ['catch', 'caught', 'caught', 'menangkap', 'mudah'],
  ['come', 'came', 'come', 'datang', 'mudah'],
  ['run', 'ran', 'run', 'berlari', 'mudah'],
  ['begin', 'began', 'begun', 'memulai', 'sedang'],
  ['break', 'broke', 'broken', 'memecahkan', 'mudah'],
  ['choose', 'chose', 'chosen', 'memilih', 'sedang'],
  ['drive', 'drove', 'driven', 'mengemudi', 'mudah'],
  ['fall', 'fell', 'fallen', 'jatuh', 'mudah'],
  ['fly', 'flew', 'flown', 'terbang', 'sedang'],
  ['forget', 'forgot', 'forgotten', 'lupa', 'mudah'],
  ['forgive', 'forgave', 'forgiven', 'memaafkan', 'sedang'],
  ['freeze', 'froze', 'frozen', 'membeku', 'sedang'],
  ['grow', 'grew', 'grown', 'tumbuh', 'sedang'],
  ['hide', 'hid', 'hidden', 'bersembunyi', 'sedang'],
  ['know', 'knew', 'known', 'mengetahui', 'mudah'],
  ['leave', 'left', 'left', 'meninggalkan', 'mudah'],
  ['lose', 'lost', 'lost', 'kehilangan', 'mudah'],
  ['meet', 'met', 'met', 'bertemu', 'mudah'],
  ['pay', 'paid', 'paid', 'membayar', 'mudah'],
  ['ride', 'rode', 'ridden', 'mengendarai', 'sedang'],
  ['ring', 'rang', 'rung', 'berdering', 'sedang'],
  ['rise', 'rose', 'risen', 'terbit / naik', 'sedang'],
  ['send', 'sent', 'sent', 'mengirim', 'mudah'],
  ['shake', 'shook', 'shaken', 'menggoyangkan', 'sedang'],
  ['sing', 'sang', 'sung', 'bernyanyi', 'mudah'],
  ['sink', 'sank', 'sunk', 'tenggelam', 'sedang'],
  ['sleep', 'slept', 'slept', 'tidur', 'mudah'],
  ['spend', 'spent', 'spent', 'menghabiskan', 'mudah'],
  ['steal', 'stole', 'stolen', 'mencuri', 'sedang'],
  ['swim', 'swam', 'swum', 'berenang', 'mudah'],
  ['tear', 'tore', 'torn', 'merobek', 'sulit'],
  ['throw', 'threw', 'thrown', 'melempar', 'sedang'],
  ['understand', 'understood', 'understood', 'memahami', 'mudah'],
  ['wake', 'woke', 'woken', 'bangun', 'mudah'],
  ['wear', 'wore', 'worn', 'memakai', 'mudah'],
  ['win', 'won', 'won', 'menang', 'mudah'],
  ['build', 'built', 'built', 'membangun', 'mudah'],
  ['draw', 'drew', 'drawn', 'menggambar', 'mudah'],
  ['feel', 'felt', 'felt', 'merasakan', 'mudah'],
  ['find', 'found', 'found', 'menemukan', 'mudah'],
  ['hold', 'held', 'held', 'memegang', 'mudah'],
  ['keep', 'kept', 'kept', 'menjaga', 'mudah'],
  ['lead', 'led', 'led', 'memimpin', 'sedang'],
  ['lend', 'lent', 'lent', 'meminjamkan', 'sedang'],
  ['light', 'lit', 'lit', 'menyalakan', 'sedang'],
  ['mean', 'meant', 'meant', 'berarti', 'sedang'],
  ['shine', 'shone', 'shone', 'bersinar', 'sedang'],
  ['shoot', 'shot', 'shot', 'menembak', 'sedang'],
  ['show', 'showed', 'shown', 'menunjukkan', 'sedang'],
  ['sit', 'sat', 'sat', 'duduk', 'mudah'],
  ['stand', 'stood', 'stood', 'berdiri', 'mudah'],
  ['stick', 'stuck', 'stuck', 'menempel', 'sulit'],
  ['strike', 'struck', 'struck', 'memukul', 'sulit'],
  ['swear', 'swore', 'sworn', 'bersumpah', 'sulit'],
  ['sweep', 'swept', 'swept', 'menyapu', 'sedang'],
  ['swell', 'swelled', 'swollen', 'membengkak', 'sulit'],
];

const ANTONYMS: Array<[w: string, opp: string, idMeaning: string]> = [
  ['ancient', 'modern', 'kuno ↔ modern'],
  ['brave', 'cowardly', 'berani ↔ penakut'],
  ['bright', 'dim', 'terang ↔ redup'],
  ['cheap', 'expensive', 'murah ↔ mahal'],
  ['clean', 'dirty', 'bersih ↔ kotor'],
  ['clever', 'foolish', 'cerdas ↔ bodoh'],
  ['cruel', 'kind', 'kejam ↔ baik hati'],
  ['deep', 'shallow', 'dalam ↔ dangkal'],
  ['dense', 'sparse', 'padat ↔ jarang'],
  ['empty', 'full', 'kosong ↔ penuh'],
  ['expand', 'contract', 'memuai ↔ menyusut'],
  ['frequent', 'rare', 'sering ↔ langka'],
  ['generous', 'stingy', 'dermawan ↔ pelit'],
  ['guilty', 'innocent', 'bersalah ↔ tidak bersalah'],
  ['honest', 'dishonest', 'jujur ↔ tidak jujur'],
  ['humble', 'arrogant', 'rendah hati ↔ sombong'],
  ['include', 'exclude', 'menyertakan ↔ mengecualikan'],
  ['junior', 'senior', 'yunior ↔ senior'],
  ['liquid', 'solid', 'cair ↔ padat'],
  ['loud', 'quiet', 'keras ↔ pelan'],
  ['major', 'minor', 'utama ↔ kecil'],
  ['natural', 'artificial', 'alami ↔ buatan'],
  ['noisy', 'silent', 'bising ↔ sunyi'],
  ['optimistic', 'pessimistic', 'optimistis ↔ pesimistis'],
  ['patient', 'impatient', 'sabar ↔ tidak sabar'],
  ['permanent', 'temporary', 'permanen ↔ sementara'],
  ['polite', 'rude', 'sopan ↔ kasar'],
  ['positive', 'negative', 'positif ↔ negatif'],
  ['private', 'public', 'pribadi ↔ umum'],
  ['proud', 'modest', 'bangga ↔ sederhana'],
  ['rapid', 'slow', 'cepat ↔ lambat'],
  ['remember', 'forget', 'ingat ↔ lupa'],
  ['rough', 'smooth', 'kasar ↔ halus'],
  ['safe', 'dangerous', 'aman ↔ berbahaya'],
  ['sharp', 'blunt', 'tajam ↔ tumpul'],
  ['simple', 'complex', 'sederhana ↔ rumit'],
  ['strength', 'weakness', 'kekuatan ↔ kelemahan'],
  ['success', 'failure', 'sukses ↔ gagal'],
  ['thick', 'thin', 'tebal ↔ tipis'],
  ['tight', 'loose', 'ketat ↔ longgar'],
  ['victory', 'defeat', 'kemenangan ↔ kekalahan'],
  ['visible', 'invisible', 'terlihat ↔ tak terlihat'],
  ['wide', 'narrow', 'lebar ↔ sempit'],
  ['wild', 'tame', 'liar ↔ jinak'],
  ['young', 'elderly', 'muda ↔ lanjut usia'],
  ['accept', 'reject', 'menerima ↔ menolak'],
  ['arrive', 'depart', 'tiba ↔ berangkat'],
  ['borrow', 'lend', 'meminjam ↔ meminjamkan'],
  ['buy', 'sell', 'membeli ↔ menjual'],
  ['create', 'destroy', 'mencipta ↔ menghancurkan'],
  ['encourage', 'discourage', 'mendorong ↔ melemahkan semangat'],
  ['enter', 'exit', 'masuk ↔ keluar'],
  ['float', 'sink', 'mengapung ↔ tenggelam'],
  ['gain', 'lose', 'mendapat ↔ kehilangan'],
  ['increase', 'decrease', 'meningkat ↔ menurun'],
  ['laugh', 'cry', 'tertawa ↔ menangis'],
  ['lead', 'follow', 'memimpin ↔ mengikuti'],
  ['marry', 'divorce', 'menikah ↔ bercerai'],
  ['open', 'shut', 'terbuka ↔ tertutup'],
  ['push', 'pull', 'mendorong ↔ menarik'],
  ['rise', 'fall', 'naik ↔ turun'],
  ['save', 'waste', 'menghemat ↔ memboroskan'],
  ['win', 'lose', 'menang ↔ kalah'],
  ['fresh', 'stale', 'segar ↔ basi'],
];

const ADJECTIVES: Array<[adj: string, comp: string, sup: string, id: string]> = [
  ['tall', 'taller', 'tallest', 'tinggi'],
  ['short', 'shorter', 'shortest', 'pendek'],
  ['fast', 'faster', 'fastest', 'cepat'],
  ['slow', 'slower', 'slowest', 'lambat'],
  ['big', 'bigger', 'biggest', 'besar'],
  ['small', 'smaller', 'smallest', 'kecil'],
  ['hot', 'hotter', 'hottest', 'panas'],
  ['cold', 'colder', 'coldest', 'dingin'],
  ['bright', 'brighter', 'brightest', 'cerah'],
  ['dark', 'darker', 'darkest', 'gelap'],
  ['happy', 'happier', 'happiest', 'bahagia'],
  ['funny', 'funnier', 'funniest', 'lucu'],
  ['busy', 'busier', 'busiest', 'sibuk'],
  ['easy', 'easier', 'easiest', 'mudah'],
  ['heavy', 'heavier', 'heaviest', 'berat'],
  ['light', 'lighter', 'lightest', 'ringan'],
  ['smart', 'smarter', 'smartest', 'pintar'],
  ['strong', 'stronger', 'strongest', 'kuat'],
  ['weak', 'weaker', 'weakest', 'lemah'],
  ['good', 'better', 'best', 'baik'],
  ['bad', 'worse', 'worst', 'buruk'],
  ['far', 'farther', 'farthest', 'jauh'],
  ['beautiful', 'more beautiful', 'most beautiful', 'indah'],
  ['important', 'more important', 'most important', 'penting'],
  ['expensive', 'more expensive', 'most expensive', 'mahal'],
  ['dangerous', 'more dangerous', 'most dangerous', 'berbahaya'],
  ['interesting', 'more interesting', 'most interesting', 'menarik'],
  ['comfortable', 'more comfortable', 'most comfortable', 'nyaman'],
  ['popular', 'more popular', 'most popular', 'populer'],
  ['confident', 'more confident', 'most confident', 'percaya diri'],
];

const PLURALS: Array<[s: string, p: string, id: string]> = [
  ['child', 'children', 'anak'],
  ['person', 'people', 'orang'],
  ['man', 'men', 'pria'],
  ['woman', 'women', 'wanita'],
  ['tooth', 'teeth', 'gigi'],
  ['foot', 'feet', 'kaki'],
  ['mouse', 'mice', 'tikus'],
  ['goose', 'geese', 'angsa'],
  ['ox', 'oxen', 'lembu'],
  ['cactus', 'cacti', 'kaktus'],
  ['focus', 'foci', 'fokus'],
  ['fungus', 'fungi', 'jamur'],
  ['radius', 'radii', 'jari-jari'],
  ['leaf', 'leaves', 'daun'],
  ['knife', 'knives', 'pisau'],
  ['wolf', 'wolves', 'serigala'],
  ['shelf', 'shelves', 'rak'],
  ['wife', 'wives', 'istri'],
  ['life', 'lives', 'kehidupan'],
  ['loaf', 'loaves', 'potong roti'],
  ['city', 'cities', 'kota'],
  ['story', 'stories', 'cerita'],
  ['baby', 'babies', 'bayi'],
  ['party', 'parties', 'pesta'],
  ['cherry', 'cherries', 'ceri'],
  ['potato', 'potatoes', 'kentang'],
  ['tomato', 'tomatoes', 'tomat'],
  ['hero', 'heroes', 'pahlawan'],
  ['echo', 'echoes', 'gema'],
  ['box', 'boxes', 'kotak'],
  ['bus', 'buses', 'bus'],
  ['watch', 'watches', 'jam tangan'],
  ['brush', 'brushes', 'sikat'],
  ['sheep', 'sheep', 'domba'],
  ['deer', 'deer', 'rusa'],
  ['fish', 'fish', 'ikan'],
  ['criterion', 'criteria', 'kriteria'],
  ['phenomenon', 'phenomena', 'fenomena'],
  ['analysis', 'analyses', 'analisis'],
  ['crisis', 'crises', 'krisis'],
];

const SUBJECTS = ['Rina', 'Budi', 'Siti', 'Andi', 'Dina', 'Farhan', 'Nadia', 'Raka', 'Tono', 'Lina'];
const PLACES = ['to the library', 'to the market', 'at home', 'in the park', 'at school', 'to Jakarta', 'on Monday', 'yesterday', 'last night', 'every morning'];

const IDIOMS: Array<[idiom: string, meaning: string]> = [
  ['break the ice', 'mencairkan suasana canggung'],
  ['piece of cake', 'sesuatu yang sangat mudah'],
  ['once in a blue moon', 'sangat jarang terjadi'],
  ['under the weather', 'merasa kurang sehat'],
  ['hit the sack', 'pergi tidur'],
  ['spill the beans', 'membocorkan rahasia'],
  ['cost an arm and a leg', 'berharga sangat mahal'],
  ['bite the bullet', 'menghadapi situasi sulit dengan berani'],
  ['burn the midnight oil', 'begadang belajar atau bekerja'],
  ['cut corners', 'mengambil jalan pintas dengan mengorbankan kualitas'],
  ['hit the nail on the head', 'menyebutkan sesuatu dengan tepat sasaran'],
  ['kill two birds with one stone', 'menyelesaikan dua tujuan sekaligus'],
  ['let the cat out of the bag', 'tidak sengaja membocorkan rahasia'],
  ['miss the boat', 'kehilangan kesempatan emas'],
  ['no pain, no gain', 'tidak ada hasil tanpa usaha keras'],
  ['on cloud nine', 'merasa sangat bahagia'],
  ['pull someone’s leg', 'menggoda atau bercanda dengan seseorang'],
  ['see eye to eye', 'memiliki pendapat yang sama'],
  ['speak of the devil', 'orang yang dibicarakan baru saja muncul'],
  ['the ball is in your court', 'keputusan sekarang ada di tanganmu'],
  ['time flies', 'waktu terasa berjalan sangat cepat'],
  ['better late than never', 'lebih baik terlambat daripada tidak sama sekali'],
  ['actions speak louder than words', 'tindakan lebih nyata daripada sekadar kata'],
  ['every cloud has a silver lining', 'di balik kesulitan selalu ada hikmah'],
];

const COLLOCATIONS: Array<[phrase: string, prep: string, opts: [string, string, string]]> = [
  ['interested ___ music', 'in', ['on', 'at', 'for']],
  ['afraid ___ spiders', 'of', ['from', 'at', 'with']],
  ['good ___ mathematics', 'at', ['in', 'on', 'of']],
  ['married ___ a doctor', 'to', ['with', 'for', 'at']],
  ['proud ___ your progress', 'of', ['with', 'by', 'for']],
  ['famous ___ its coffee', 'for', ['with', 'about', 'of']],
  ['depend ___ the weather', 'on', ['in', 'at', 'from']],
  ['listen ___ the teacher', 'to', ['at', 'with', 'on']],
  ['apologize ___ being late', 'for', ['to', 'with', 'of']],
  ['agree ___ your idea', 'with', ['to', 'on', 'by']],
  ['belong ___ my sister', 'to', ['with', 'for', 'of']],
  ['believe ___ yourself', 'in', ['on', 'to', 'at']],
  ['different ___ the original', 'from', ['with', 'to', 'by']],
  ['excited ___ the trip', 'about', ['for', 'in', 'on']],
  ['responsible ___ this task', 'for', ['to', 'of', 'with']],
  ['similar ___ my phone', 'to', ['with', 'from', 'as']],
  ['tired ___ waiting', 'of', ['from', 'with', 'at']],
  ['worried ___ the exam', 'about', ['for', 'of', 'on']],
  ['born ___ May', 'in', ['on', 'at', 'by']],
  ['born ___ Monday', 'on', ['in', 'at', 'by']],
  ['arrive ___ 7:30 AM', 'at', ['in', 'on', 'to']],
  ['dream ___ traveling', 'of', ['on', 'at', 'with']],
  ['focus ___ the goal', 'on', ['in', 'at', 'to']],
  ['recover ___ the flu', 'from', ['of', 'by', 'with']],
];

export function generateEnglishProQuestions(): Question[] {
  const rng = makeRng(20261604);
  const out: Question[] = [];
  let seq = 1;
  const nextId = (prefix: string) => `m16_en_${prefix}_${seq++}`;

  // 1) Irregular verbs: V1->V2, V1->V3, meaning, and sentence completion (~2,100)
  for (let i = 0; i < IRREGULAR_VERBS.length; i += 1) {
    const [v1, v2, v3, meaning, diff] = IRREGULAR_VERBS[i];
    const othersV2 = IRREGULAR_VERBS.filter((v) => v[0] !== v1).map((v) => v[1]);
    const othersV3 = IRREGULAR_VERBS.filter((v) => v[0] !== v1).map((v) => v[2]);

    const qV2 = makeQuestion(
      nextId('v2'),
      'inggris',
      diff,
      `Past tense (V2) dari kata kerja tidak beraturan "${v1}" (${meaning}) adalah ...`,
      v2,
      [`${v1}ed`, othersV2[(i * 3) % othersV2.length], othersV2[(i * 7 + 1) % othersV2.length]],
      `Bentuk V1–V2–V3: ${v1} – ${v2} – ${v3} (${meaning}).`,
      rng
    );
    if (qV2) out.push(qV2);

    const qV3 = makeQuestion(
      nextId('v3'),
      'inggris',
      diff,
      `Past participle (V3) yang tepat untuk verb "${v1}" adalah ...`,
      v3,
      [`${v1}ed`, othersV3[(i * 5) % othersV3.length], othersV3[(i * 11 + 2) % othersV3.length]],
      `Bentuk lampau ketiga (V3) dari "${v1}" adalah "${v3}".`,
      rng
    );
    if (qV3) out.push(qV3);

    // Contextual sentence fill-ins across subjects (unique combos!)
    for (let s = 0; s < SUBJECTS.length; s += 1) {
      const subj = SUBJECTS[s];
      const tail = PLACES[(i + s) % PLACES.length];
      if ((i + s) % 3 === 0) {
        const q = makeQuestion(
          nextId('ctx2'),
          'inggris',
          diff,
          `Lengkapi kalimat Simple Past: "Last week, ${subj} ___ (${v1}) ${tail}."`,
          v2,
          [v1, `${v1}s`, `${v1}ing`],
          `Keterangan lampau "Last week" menggunakan V2 yaitu "${v2}".`,
          rng
        );
        if (q) out.push(q);
      } else if ((i + s) % 3 === 1) {
        const q = makeQuestion(
          nextId('ctx3'),
          'inggris',
          diff,
          `Lengkapi kalimat Present Perfect: "${subj} has already ___ (${v1}) ${tail}."`,
          v3,
          [v1, `${v1}s`, `${v1}ing`],
          `Setelah "has already", gunakan bentuk past participle (V3): "${v3}".`,
          rng
        );
        if (q) out.push(q);
      } else {
        const doubleCons = new Set(['run', 'swim', 'sit', 'begin', 'win', 'forget', 'get', 'put', 'stop', 'cut', 'hit', 'let', 'set', 'shut']);
        const ingForm = doubleCons.has(v1)
          ? `${v1}${v1[v1.length - 1]}ing`
          : v1.endsWith('ie')
            ? `${v1.slice(0, -2)}ying`
            : v1.endsWith('e') && !['be', 'see', 'agree', 'free'].includes(v1)
              ? `${v1.slice(0, -1)}ing`
              : `${v1}ing`;
        const q = makeQuestion(
          nextId('ctxc'),
          'inggris',
          'mudah',
          `Lengkapi kalimat Present Continuous: "Look! ${subj} is ___ (${v1}) right now."`,
          ingForm,
          [v1, v2, `${v1}s`],
          `Kejadian sedang berlangsung ("Look! ... right now") menggunakan bentuk Verb-ing: "${ingForm}".`,
          rng
        );
        if (q) out.push(q);
      }
    }
  }

  // 2) Antonyms bidirectional + quiz format (~256)
  for (let i = 0; i < ANTONYMS.length; i += 1) {
    const [w, opp, id] = ANTONYMS[i];
    const distOpp = ANTONYMS.filter((x) => x[0] !== w && x[1] !== opp).map((x) => x[1]);
    const distW = ANTONYMS.filter((x) => x[0] !== w && x[1] !== opp).map((x) => x[0]);

    const q1 = makeQuestion(
      nextId('ant1'),
      'inggris',
      'mudah',
      `Apa lawan kata (antonym) dari kata bahasa Inggris "${w}"?`,
      opp,
      [distOpp[(i * 3) % distOpp.length], distOpp[(i * 5 + 1) % distOpp.length], distOpp[(i * 7 + 2) % distOpp.length]],
      `Pasangan antonim: ${id}.`,
      rng
    );
    if (q1) out.push(q1);

    const q2 = makeQuestion(
      nextId('ant2'),
      'inggris',
      'mudah',
      `Pilih kata Inggris yang berlawanan makna dengan "${opp}":`,
      w,
      [distW[(i * 3 + 1) % distW.length], distW[(i * 7) % distW.length], distW[(i * 11 + 2) % distW.length]],
      `Lawan kata dari "${opp}" adalah "${w}" (${id}).`,
      rng
    );
    if (q2) out.push(q2);
  }

  // 3) Comparatives & Superlatives in sentence context (~180)
  for (let i = 0; i < ADJECTIVES.length; i += 1) {
    const [adj, comp, sup, id] = ADJECTIVES[i];
    const s1 = SUBJECTS[i % SUBJECTS.length];
    const s2 = SUBJECTS[(i + 3) % SUBJECTS.length];
    const q1 = makeQuestion(
      nextId('cmp1'),
      'inggris',
      'mudah',
      `Complete the comparative: "${s1} is ___ (${adj}) than ${s2}."`,
      comp,
      [adj, sup, `very ${adj}`],
      `Perbandingan dua hal ("than") menggunakan comparative "${comp}" (${id}).`,
      rng
    );
    if (q1) out.push(q1);

    const q2 = makeQuestion(
      nextId('sup1'),
      'inggris',
      'sedang',
      `Complete the superlative: "${s1} is the ___ (${adj}) student in the class."`,
      sup,
      [adj, comp, `more ${adj}`],
      `Paling/ter- ("the ... in the class") menggunakan superlative "${sup}" (${id}).`,
      rng
    );
    if (q2) out.push(q2);
  }

  // 4) Plural nouns (~80)
  for (let i = 0; i < PLURALS.length; i += 1) {
    const [s, p, id] = PLURALS[i];
    const q = makeQuestion(
      nextId('plu'),
      'inggris',
      'sedang',
      `Apa bentuk jamak (plural) bahasa Inggris yang benar untuk kata "${s}" (${id})?`,
      p,
      [`${s}s`, `${s}es`, `${s}ies`],
      `Bentuk plural resmi untuk "${s}" adalah "${p}".`,
      rng
    );
    if (q) out.push(q);
  }

  // 5) Idioms (~48)
  for (let i = 0; i < IDIOMS.length; i += 1) {
    const [idiom, meaning] = IDIOMS[i];
    const dist = IDIOMS.filter((x) => x[0] !== idiom).map((x) => x[1]);
    const q = makeQuestion(
      nextId('idm'),
      'inggris',
      'sedang',
      `Apa makna ungkapan (idiom) Inggris "${idiom}"?`,
      meaning,
      [dist[(i * 3) % dist.length], dist[(i * 5 + 1) % dist.length], dist[(i * 7 + 2) % dist.length]],
      `"${idiom}" artinya ${meaning}.`,
      rng
    );
    if (q) out.push(q);
  }

  // 6) Preposition Collocations across subjects (~240)
  for (let i = 0; i < COLLOCATIONS.length; i += 1) {
    const [phrase, prep, opts] = COLLOCATIONS[i];
    for (let s = 0; s < 10; s += 1) {
      const subj = SUBJECTS[s];
      const q = makeQuestion(
        nextId('col'),
        'inggris',
        'sedang',
        `Pilih preposisi yang benar: "${subj} is ${phrase}."`.replace('is depend', 'always depends').replace('is listen', 'should listen').replace('is apologize', 'must apologize').replace('is agree', 'tends to agree').replace('is belong', 'has a bag that belongs').replace('is believe', 'must believe').replace('is arrive', 'will arrive').replace('is dream', 'loves to dream').replace('is focus', 'tries to focus').replace('is recover', 'started to recover'),
        prep,
        opts,
        `Pasangan kata baku dalam bahasa Inggris adalah "${phrase.replace('___', prep)}".`,
        rng
      );
      if (q) out.push(q);
    }
  }

  return out;
}
