import { LOCAL_QUESTIONS } from '../src/data/questions/index.ts';
import type {
  PlayroomGameId,
  PlayroomGameStatePayload,
  PlayroomPlayer,
  PlayroomPrivatePrompt,
  PlayroomUniversalInput,
} from '../src/playroom/types/playroom';

export interface ActiveGameInstance {
  gameId: PlayroomGameId;
  matchId: string;
  round: number;
  totalRounds: number;
  timeRemainingSec: number;
  durationSec: number;
  phase: 'playing' | 'reveal' | 'finished';
  revealTimerSec: number;
  turnPlayerId: string | null;
  playerOrder: string[];
  playerScores: Record<string, number>;
  // Internal server-only secret state (NEVER sent raw to clients!)
  internal: Record<string, unknown>;
  // Public state emitted to TV / controllers / spectators
  publicData: Record<string, unknown>;
  // Optional callbacks queued for private player messages
  pendingPrivatePrompts: Array<{ playerId: string; prompt: PlayroomPrivatePrompt }>;
  finished: boolean;
}

const DRAW_WORDS = [
  'Kucing', 'Bakso', 'Sepeda', 'Pesawat', 'Komputer', 'Pelangi', 'Pisang',
  'Rumah', 'Gitar', 'Payung', 'Kopi', 'Kamera', 'Bintang', 'Nanas', 'Kapal',
  'Gunung', 'Kursi', 'Sepatu', 'Topi', 'Kunci', 'Burung', 'Pohon', 'Bola',
  'Lampu', 'Gelas', 'Kue', 'Kacamata', 'Jam Tangan', 'Helm', 'Kipas',
];

const WORD_PUZZLES = [
  { category: 'Kuliner Nusantara', word: 'RENDANG', hint: 'Masakan daging santan khas Minang' },
  { category: 'Kuliner Nusantara', word: 'MARTABAK', hint: 'Camilan malam manis atau telur' },
  { category: 'Teknologi', word: 'INTERNET', hint: 'Jaringan komunikasi global' },
  { category: 'Teknologi', word: 'KOMPUTER', hint: 'Alat kerja digital berlayar & keyboard' },
  { category: 'Geografi', word: 'INDONESIA', hint: 'Negara kepulauan terbesar di dunia' },
  { category: 'Geografi', word: 'SURABAYA', hint: 'Kota Pahlawan di Jawa Timur' },
  { category: 'Hewan', word: 'KOMODO', hint: 'Kadal raksasa asli NTT' },
  { category: 'Hewan', word: 'ORANGUTAN', hint: 'Primata cerdas dari Kalimantan & Sumatera' },
  { category: 'Olahraga', word: 'BADMINTON', hint: 'Olahraga raket dan kok andalan Indonesia' },
  { category: 'Sehari-hari', word: 'SELIMUT', hint: 'Teman hangat saat tidur di malam hari' },
  { category: 'Kuliner Nusantara', word: 'PEMPEK', hint: 'Ikan sagu khas Palembang dengan cuko' },
  { category: 'Teknologi', word: 'APLIKASI', hint: 'Program di smartphone yang sering kamu buka' },
];

const ACTION_PROMPTS = [
  'Naik Ojol Kena Macet', 'Lupa Password Wi-Fi', 'Makan Bakso Kepedasan',
  'Foto Selfie Gagal', 'Ngepel Lantai Licin', 'Main Gitar Air',
  'Kucing Kaget Lihat Timun', 'Antre Toilet Darurat', 'Ngetik Cepat Skripsi',
  'Nangkap Nyamuk Malam', 'Bangun Kesiangan Sekolah', 'Panco Serius',
  'Berenang Gaya Bebas', 'Meniup Lilin Ulang Tahun', 'Minum Es Teh Tawar',
  'Naik Roller Coaster', 'Tertidur di Kereta', 'Bikin Kopi Susu',
];

const BLUFF_QUESTIONS = [
  { prompt: 'Apa nama ilmiah ketakutan terhadap warna kuning?', answer: 'Xanthophobia' },
  { prompt: 'Hewan apa yang punya tiga jantung dan darah biru?', answer: 'Gurita' },
  { prompt: 'Kota mana di dunia yang berada di dua benua sekaligus?', answer: 'Istanbul' },
  { prompt: 'Apa nama alat musik tradisional dari bambu asal Jawa Barat?', answer: 'Angklung' },
  { prompt: 'Planet mana yang memiliki hari lebih panjang dari tahunnya?', answer: 'Venus' },
  { prompt: 'Buah apa yang secara botani termasuk berry tapi stroberi bukan?', answer: 'Pisang' },
  { prompt: 'Negara mana yang tidak memiliki ibu kota resmi di konstitusinya?', answer: 'Nauru' },
  { prompt: 'Berapa jumlah total tulang pada tubuh manusia dewasa?', answer: '206' },
];

const MEMORY_SYMBOLS = ['⚡', '🔥', '🚀', '🎮', '🏆', '💎', '🌟', '🎯'];

function shuffle<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function normWord(raw: string): string {
  return (raw || '').toUpperCase().replace(/[^A-Z0-9 ]/g, '').replace(/\s+/g, ' ').trim();
}

export function createGameInstance(params: {
  gameId: PlayroomGameId;
  matchId: string;
  players: PlayroomPlayer[];
  rounds: number;
  durationSec: number;
}): ActiveGameInstance {
  const { gameId, matchId, players } = params;
  const order = [...players].sort((a, b) => a.slot - b.slot).map((p) => p.id);
  const scores: Record<string, number> = {};
  for (const p of players) scores[p.id] = 0;

  const base: ActiveGameInstance = {
    gameId,
    matchId,
    round: 1,
    totalRounds: Math.max(1, Math.min(15, params.rounds)),
    timeRemainingSec: Math.max(20, Math.min(600, params.durationSec)),
    durationSec: Math.max(20, Math.min(600, params.durationSec)),
    phase: 'playing',
    revealTimerSec: 0,
    turnPlayerId: order[0] || null,
    playerOrder: order,
    playerScores: scores,
    internal: {},
    publicData: {},
    pendingPrivatePrompts: [],
    finished: false,
  };

  switch (gameId) {
    case 'snake': {
      const W = 32;
      const H = 20;
      const snakes = players.slice(0, 8).map((p, idx) => {
        const startX = 4 + (idx % 4) * 7;
        const startY = idx < 4 ? 5 : 14;
        const dir = idx < 4 ? 'RIGHT' : 'LEFT';
        return {
          playerId: p.id,
          slotLabel: p.slotLabel,
          name: p.displayName,
          color: p.color,
          dir,
          nextDir: dir,
          alive: true,
          body: [
            { x: startX, y: startY },
            { x: startX + (dir === 'RIGHT' ? -1 : 1), y: startY },
            { x: startX + (dir === 'RIGHT' ? -2 : 2), y: startY },
          ],
        };
      });
      const food = spawnFood(W, H, snakes, 5);
      base.totalRounds = 1;
      base.timeRemainingSec = Math.min(180, Math.max(60, params.durationSec));
      base.internal = { width: W, height: H, snakes, food, tickAcc: 0 };
      base.publicData = { width: W, height: H, snakes, food };
      return base;
    }

    case 'pong': {
      const p1 = players[0];
      const p2 = players[1] || null;
      base.totalRounds = 1;
      base.timeRemainingSec = 180;
      const state = {
        width: 100,
        height: 60,
        ball: { x: 50, y: 30, vx: Math.random() > 0.5 ? 42 : -42, vy: (Math.random() - 0.5) * 32 },
        p1: { id: p1.id, name: p1.displayName, color: p1.color, y: 30, score: 0, isAi: false },
        p2: {
          id: p2 ? p2.id : 'ai_pong',
          name: p2 ? p2.displayName : 'HAH?! BOT',
          color: p2 ? p2.color : '#FF5C8A',
          y: 30,
          score: 0,
          isAi: !p2,
        },
        targetScore: 7,
      };
      base.internal = state;
      base.publicData = state;
      return base;
    }

    case 'race': {
      const cars = players.slice(0, 4).map((p, idx) => ({
        playerId: p.id,
        slotLabel: p.slotLabel,
        name: p.displayName,
        color: p.color,
        x: 42 + (idx % 2) * 5,
        y: 80 + Math.floor(idx / 2) * 5,
        angle: 0,
        speed: 0,
        lap: 1,
        checkpoint: 0,
        boostFuel: 100,
        boosting: false,
        finishedLap: false,
        rank: idx + 1,
        input: { steer: 0, gas: false, brake: false, boost: false },
      }));
      base.totalRounds = 1;
      base.timeRemainingSec = Math.min(180, Math.max(60, params.durationSec));
      base.internal = { cars, targetLaps: 3, finishedOrder: [] as string[] };
      syncRacePublic(base);
      return base;
    }

    case 'quiz': {
      const picked = shuffle(LOCAL_QUESTIONS).slice(0, Math.max(3, Math.min(15, params.rounds)));
      base.totalRounds = picked.length;
      base.timeRemainingSec = 15;
      base.internal = {
        questions: picked,
        answered: {} as Record<string, { choice: number; points: number; correct: boolean }>,
      };
      loadQuizRound(base);
      return base;
    }

    case 'xo': {
      base.totalRounds = 1;
      base.timeRemainingSec = 180;
      const board: Array<string | null> = Array(9).fill(null);
      base.internal = { board, winner: null as string | null, draw: false, symbols: {} as Record<string, 'X' | 'O'> };
      if (order[0]) (base.internal.symbols as Record<string, 'X' | 'O'>)[order[0]] = 'X';
      if (order[1]) (base.internal.symbols as Record<string, 'X' | 'O'>)[order[1]] = 'O';
      base.publicData = {
        board,
        symbols: base.internal.symbols,
        turnPlayerId: base.turnPlayerId,
        winnerId: null,
        draw: false,
      };
      return base;
    }

    case 'connect': {
      base.totalRounds = 1;
      base.timeRemainingSec = 240;
      const rows = 6;
      const cols = 7;
      const grid: Array<Array<string | null>> = Array.from({ length: rows }, () =>
        Array(cols).fill(null)
      );
      base.internal = { grid, rows, cols, winnerId: null as string | null, draw: false };
      base.publicData = {
        grid,
        rows,
        cols,
        turnPlayerId: base.turnPlayerId,
        winnerId: null,
        draw: false,
      };
      return base;
    }

    case 'memory': {
      base.totalRounds = 1;
      base.timeRemainingSec = 180;
      const deck = shuffle([...MEMORY_SYMBOLS, ...MEMORY_SYMBOLS]);
      const matched = Array(deck.length).fill(false);
      base.internal = {
        deck,
        matched,
        flipped: [] as number[],
        lockTimer: 0,
      };
      syncMemoryPublic(base);
      return base;
    }

    case 'draw': {
      base.totalRounds = Math.min(Math.max(players.length, 2), Math.max(2, params.rounds));
      base.timeRemainingSec = 60;
      base.internal = {
        words: shuffle(DRAW_WORDS),
        strokes: [] as Array<{ x1: number; y1: number; x2: number; y2: number; color: string; size: number }>,
        guesses: [] as Array<{ name: string; text: string; correct: boolean }>,
        solvedBy: [] as string[],
      };
      loadDrawRound(base);
      return base;
    }

    case 'bluff': {
      base.totalRounds = Math.min(BLUFF_QUESTIONS.length, Math.max(2, params.rounds));
      base.internal = {
        questions: shuffle(BLUFF_QUESTIONS),
        subPhase: 'write', // 'write' | 'vote' | 'reveal'
        lies: {} as Record<string, string>,
        options: [] as Array<{ id: string; text: string; authorId: string | 'REAL' }>,
        votes: {} as Record<string, string>,
      };
      loadBluffRound(base);
      return base;
    }

    case 'word': {
      base.totalRounds = Math.min(WORD_PUZZLES.length, Math.max(3, params.rounds));
      base.internal = {
        puzzles: shuffle(WORD_PUZZLES),
        solvedBy: [] as string[],
      };
      loadWordRound(base);
      return base;
    }

    case 'action': {
      base.totalRounds = Math.min(Math.max(players.length, 2), Math.max(2, params.rounds));
      base.internal = {
        prompts: shuffle(ACTION_PROMPTS),
        promptIdx: 0,
        roundCorrect: 0,
        roundSkip: 0,
      };
      loadActionRound(base);
      return base;
    }

    default:
      base.finished = true;
      base.phase = 'finished';
      return base;
  }
}

function spawnFood(
  W: number,
  H: number,
  snakes: Array<{ body: Array<{ x: number; y: number }> }>,
  count: number
): Array<{ x: number; y: number }> {
  const occupied = new Set<string>();
  for (const s of snakes) {
    for (const seg of s.body) occupied.add(`${seg.x},${seg.y}`);
  }
  const food: Array<{ x: number; y: number }> = [];
  let tries = 0;
  while (food.length < count && tries < 200) {
    tries++;
    const x = Math.floor(Math.random() * (W - 2)) + 1;
    const y = Math.floor(Math.random() * (H - 2)) + 1;
    const k = `${x},${y}`;
    if (!occupied.has(k)) {
      occupied.add(k);
      food.push({ x, y });
    }
  }
  return food;
}

function syncRacePublic(inst: ActiveGameInstance) {
  const cars = inst.internal.cars as Array<Record<string, unknown>>;
  inst.publicData = {
    targetLaps: inst.internal.targetLaps,
    cars: cars.map((c) => ({
      playerId: c.playerId,
      slotLabel: c.slotLabel,
      name: c.name,
      color: c.color,
      x: Math.round((c.x as number) * 10) / 10,
      y: Math.round((c.y as number) * 10) / 10,
      angle: Math.round((c.angle as number) * 100) / 100,
      speed: Math.round(c.speed as number),
      lap: c.lap,
      boostFuel: Math.round(c.boostFuel as number),
      boosting: c.boosting,
      rank: c.rank,
      finishedLap: c.finishedLap,
    })),
  };
}

function loadQuizRound(inst: ActiveGameInstance) {
  const qs = inst.internal.questions as typeof LOCAL_QUESTIONS;
  const q = qs[inst.round - 1];
  if (!q) {
    inst.finished = true;
    inst.phase = 'finished';
    return;
  }
  inst.phase = 'playing';
  inst.timeRemainingSec = 15;
  inst.revealTimerSec = 0;
  inst.internal.answered = {};
  inst.publicData = {
    questionId: q.id,
    category: q.category,
    question: q.question,
    options: q.options,
    answeredPlayerIds: [],
    correctIndex: null,
    explanation: null,
  };
}

function syncMemoryPublic(inst: ActiveGameInstance) {
  const deck = inst.internal.deck as string[];
  const matched = inst.internal.matched as boolean[];
  const flipped = inst.internal.flipped as number[];
  // Strictly hide symbols of closed cards!
  const visibleCards = deck.map((sym, idx) => ({
    idx,
    revealed: matched[idx] || flipped.includes(idx),
    matched: matched[idx],
    symbol: matched[idx] || flipped.includes(idx) ? sym : null,
  }));
  inst.publicData = {
    cards: visibleCards,
    turnPlayerId: inst.turnPlayerId,
  };
}

function loadDrawRound(inst: ActiveGameInstance) {
  const words = inst.internal.words as string[];
  const word = words[(inst.round - 1) % words.length];
  const drawerId = inst.playerOrder[(inst.round - 1) % inst.playerOrder.length];
  inst.turnPlayerId = drawerId;
  inst.phase = 'playing';
  inst.timeRemainingSec = 60;
  inst.internal.secretWord = word;
  inst.internal.strokes = [];
  inst.internal.guesses = [];
  inst.internal.solvedBy = [];
  inst.publicData = {
    drawerId,
    wordLength: word.length,
    hint: word.replace(/[A-Za-z]/g, '_ '),
    revealedWord: null,
    strokes: [],
    guesses: [],
  };
  inst.pendingPrivatePrompts.push({
    playerId: drawerId,
    prompt: {
      role: 'drawer',
      title: 'Kamu yang Menggambar!',
      secretWord: word,
      message: 'Gambar kata ini di layar HP-mu. Jangan tulis hurufnya!',
    },
  });
}

function loadBluffRound(inst: ActiveGameInstance) {
  const qs = inst.internal.questions as typeof BLUFF_QUESTIONS;
  const q = qs[(inst.round - 1) % qs.length];
  inst.phase = 'playing';
  inst.timeRemainingSec = 35;
  inst.internal.subPhase = 'write';
  inst.internal.current = q;
  inst.internal.lies = {};
  inst.internal.votes = {};
  inst.internal.options = [];
  inst.publicData = {
    subPhase: 'write',
    prompt: q.prompt,
    submittedCount: 0,
    votedCount: 0,
    options: [],
    correctText: null,
  };
}

function loadWordRound(inst: ActiveGameInstance) {
  const puzzles = inst.internal.puzzles as typeof WORD_PUZZLES;
  const p = puzzles[(inst.round - 1) % puzzles.length];
  const scrambled = shuffle(p.word.split('')).join(' ');
  inst.phase = 'playing';
  inst.timeRemainingSec = 35;
  inst.internal.current = p;
  inst.internal.solvedBy = [];
  inst.publicData = {
    category: p.category,
    hint: p.hint,
    letters: scrambled,
    length: p.word.length,
    solvedNames: [],
    revealedWord: null,
  };
}

function loadActionRound(inst: ActiveGameInstance) {
  const prompts = inst.internal.prompts as string[];
  const actorId = inst.playerOrder[(inst.round - 1) % inst.playerOrder.length];
  const word = prompts[Number(inst.internal.promptIdx || 0) % prompts.length];
  inst.internal.promptIdx = Number(inst.internal.promptIdx || 0) + 1;
  inst.internal.currentWord = word;
  inst.internal.roundCorrect = 0;
  inst.internal.roundSkip = 0;
  inst.turnPlayerId = actorId;
  inst.phase = 'playing';
  inst.timeRemainingSec = 45;
  inst.publicData = {
    actorId,
    roundCorrect: 0,
    roundSkip: 0,
  };
  inst.pendingPrivatePrompts.push({
    playerId: actorId,
    prompt: {
      role: 'actor',
      title: 'Peragakan Tanpa Suara!',
      secretWord: word,
      message: 'Tap BENAR jika temanmu berhasil menebak!',
    },
  });
}

export function applyPlayroomInput(
  inst: ActiveGameInstance,
  input: PlayroomUniversalInput,
  players: PlayroomPlayer[]
): void {
  if (inst.finished || inst.phase !== 'playing') return;
  const sender = players.find((p) => p.id === input.playerId);
  if (!sender) return;
  const payload = input.payload || {};

  switch (inst.gameId) {
    case 'snake': {
      const snakes = inst.internal.snakes as Array<{
        playerId: string; dir: string; nextDir: string; alive: boolean;
      }>;
      const s = snakes.find((x) => x.playerId === sender.id);
      if (!s || !s.alive) return;
      const map: Record<string, string> = {
        MOVE_UP: 'UP',
        MOVE_DOWN: 'DOWN',
        MOVE_LEFT: 'LEFT',
        MOVE_RIGHT: 'RIGHT',
      };
      const next = map[input.inputType];
      if (!next) return;
      const opposite: Record<string, string> = {
        UP: 'DOWN', DOWN: 'UP', LEFT: 'RIGHT', RIGHT: 'LEFT',
      };
      if (opposite[s.dir] !== next) s.nextDir = next;
      break;
    }

    case 'pong': {
      const p1 = inst.internal.p1 as { id: string; y: number };
      const p2 = inst.internal.p2 as { id: string; y: number; isAi: boolean };
      const target = p1.id === sender.id ? p1 : !p2.isAi && p2.id === sender.id ? p2 : null;
      if (!target) return;
      if (input.inputType === 'PADDLE_SET' && typeof payload.y === 'number') {
        target.y = Math.max(8, Math.min(52, payload.y * 60));
      } else if (input.inputType === 'MOVE_UP' || input.inputType === 'MOVE_LEFT') {
        target.y = Math.max(8, target.y - 6);
      } else if (input.inputType === 'MOVE_DOWN' || input.inputType === 'MOVE_RIGHT') {
        target.y = Math.min(52, target.y + 6);
      } else if (input.inputType === 'STEER' && typeof payload.steer === 'number') {
        target.y = Math.max(8, Math.min(52, 30 + payload.steer * 26));
      }
      break;
    }

    case 'race': {
      const cars = inst.internal.cars as Array<{
        playerId: string;
        input: { steer: number; gas: boolean; brake: boolean; boost: boolean };
      }>;
      const car = cars.find((c) => c.playerId === sender.id);
      if (!car) return;
      if (input.inputType === 'STEER') {
        car.input.steer = Math.max(-1, Math.min(1, Number(payload.steer) || 0));
      } else if (input.inputType === 'MOVE_LEFT') {
        car.input.steer = -1;
      } else if (input.inputType === 'MOVE_RIGHT') {
        car.input.steer = 1;
      } else if (input.inputType === 'STOP') {
        car.input.steer = 0;
        car.input.gas = false;
        car.input.brake = false;
        car.input.boost = false;
      } else if (input.inputType === 'GAS') {
        car.input.gas = Boolean(payload.pressed ?? true);
      } else if (input.inputType === 'BRAKE') {
        car.input.brake = Boolean(payload.pressed ?? true);
      } else if (input.inputType === 'BOOST') {
        car.input.boost = Boolean(payload.pressed ?? true);
      }
      break;
    }

    case 'quiz': {
      if (input.inputType !== 'QUIZ_ANSWER') return;
      const answered = inst.internal.answered as Record<string, { choice: number; points: number; correct: boolean }>;
      if (answered[sender.id]) return;
      const choice = Number(payload.choice);
      if (!Number.isInteger(choice) || choice < 0 || choice > 3) return;
      const qs = inst.internal.questions as typeof LOCAL_QUESTIONS;
      const q = qs[inst.round - 1];
      if (!q) return;
      const correct = choice === q.correctIndex;
      const speedBonus = Math.round(Math.max(0, inst.timeRemainingSec) * 6);
      const points = correct ? 100 + speedBonus : 0;
      answered[sender.id] = { choice, points, correct };
      inst.playerScores[sender.id] = (inst.playerScores[sender.id] || 0) + points;
      inst.publicData = {
        ...inst.publicData,
        answeredPlayerIds: Object.keys(answered),
      };
      inst.pendingPrivatePrompts.push({
        playerId: sender.id,
        prompt: {
          role: 'quiz_feedback',
          title: correct ? 'Mantap, Benar!' : 'Kurang tepat!',
          correct,
          points,
        },
      });
      if (Object.keys(answered).length >= players.filter((p) => p.connected).length) {
        revealQuizRound(inst);
      }
      break;
    }

    case 'xo': {
      if (input.inputType !== 'XO_MOVE') return;
      if (inst.turnPlayerId !== sender.id) return;
      const idx = Number(payload.index);
      const board = inst.internal.board as Array<string | null>;
      if (!Number.isInteger(idx) || idx < 0 || idx > 8 || board[idx]) return;
      const symbols = inst.internal.symbols as Record<string, 'X' | 'O'>;
      const sym = symbols[sender.id] || (sender.slot % 2 === 1 ? 'X' : 'O');
      board[idx] = sym;

      const lines = [
        [0, 1, 2], [3, 4, 5], [6, 7, 8],
        [0, 3, 6], [1, 4, 7], [2, 5, 8],
        [0, 4, 8], [2, 4, 6],
      ];
      const won = lines.some(([a, b, c]) => board[a] && board[a] === board[b] && board[b] === board[c]);
      const draw = !won && board.every(Boolean);

      if (won) {
        inst.playerScores[sender.id] = (inst.playerScores[sender.id] || 0) + 100;
        inst.phase = 'finished';
        inst.finished = true;
        inst.publicData = { board, symbols, turnPlayerId: null, winnerId: sender.id, draw: false };
      } else if (draw) {
        inst.phase = 'finished';
        inst.finished = true;
        inst.publicData = { board, symbols, turnPlayerId: null, winnerId: null, draw: true };
      } else {
        const nextIdx = (inst.playerOrder.indexOf(sender.id) + 1) % inst.playerOrder.length;
        inst.turnPlayerId = inst.playerOrder[nextIdx];
        inst.publicData = { board, symbols, turnPlayerId: inst.turnPlayerId, winnerId: null, draw: false };
      }
      break;
    }

    case 'connect': {
      if (input.inputType !== 'CONNECT_DROP') return;
      if (inst.turnPlayerId !== sender.id) return;
      const col = Number(payload.col);
      const rows = inst.internal.rows as number;
      const cols = inst.internal.cols as number;
      const grid = inst.internal.grid as Array<Array<string | null>>;
      if (!Number.isInteger(col) || col < 0 || col >= cols) return;
      let targetRow = -1;
      for (let r = rows - 1; r >= 0; r--) {
        if (!grid[r][col]) {
          targetRow = r;
          break;
        }
      }
      if (targetRow < 0) return;
      grid[targetRow][col] = sender.id;
      const won = checkConnectFourWin(grid, rows, cols, sender.id);
      const draw = !won && grid[0].every(Boolean);
      if (won) {
        inst.playerScores[sender.id] = (inst.playerScores[sender.id] || 0) + 150;
        inst.phase = 'finished';
        inst.finished = true;
        inst.publicData = { grid, rows, cols, turnPlayerId: null, winnerId: sender.id, draw: false };
      } else if (draw) {
        inst.phase = 'finished';
        inst.finished = true;
        inst.publicData = { grid, rows, cols, turnPlayerId: null, winnerId: null, draw: true };
      } else {
        const nextIdx = (inst.playerOrder.indexOf(sender.id) + 1) % inst.playerOrder.length;
        inst.turnPlayerId = inst.playerOrder[nextIdx];
        inst.publicData = { grid, rows, cols, turnPlayerId: inst.turnPlayerId, winnerId: null, draw: false };
      }
      break;
    }

    case 'memory': {
      if (input.inputType !== 'MEMORY_FLIP') return;
      if (inst.turnPlayerId !== sender.id) return;
      if ((inst.internal.lockTimer as number) > 0) return;
      const idx = Number(payload.index);
      const deck = inst.internal.deck as string[];
      const matched = inst.internal.matched as boolean[];
      const flipped = inst.internal.flipped as number[];
      if (!Number.isInteger(idx) || idx < 0 || idx >= deck.length) return;
      if (matched[idx] || flipped.includes(idx)) return;

      flipped.push(idx);
      if (flipped.length === 2) {
        const [a, b] = flipped;
        if (deck[a] === deck[b]) {
          matched[a] = true;
          matched[b] = true;
          inst.internal.flipped = [];
          inst.playerScores[sender.id] = (inst.playerScores[sender.id] || 0) + 100;
          if (matched.every(Boolean)) {
            inst.phase = 'finished';
            inst.finished = true;
          }
        } else {
          inst.internal.lockTimer = 1.1;
          const nextIdx = (inst.playerOrder.indexOf(sender.id) + 1) % inst.playerOrder.length;
          inst.turnPlayerId = inst.playerOrder[nextIdx];
        }
      }
      syncMemoryPublic(inst);
      break;
    }

    case 'draw': {
      const drawerId = inst.turnPlayerId;
      const strokes = inst.internal.strokes as Array<{ x1: number; y1: number; x2: number; y2: number; color: string; size: number }>;
      if (input.inputType === 'DRAW_STROKE' && sender.id === drawerId) {
        if (strokes.length > 1500) return;
        const x1 = Math.max(0, Math.min(1, Number(payload.x1) || 0));
        const y1 = Math.max(0, Math.min(1, Number(payload.y1) || 0));
        const x2 = Math.max(0, Math.min(1, Number(payload.x2) || 0));
        const y2 = Math.max(0, Math.min(1, Number(payload.y2) || 0));
        const color = typeof payload.color === 'string' && /^#[0-9a-fA-F]{6}$/.test(payload.color)
          ? payload.color
          : '#111827';
        const size = Math.max(2, Math.min(24, Number(payload.size) || 4));
        strokes.push({ x1, y1, x2, y2, color, size });
        inst.publicData = { ...inst.publicData, strokes };
      } else if (input.inputType === 'DRAW_CLEAR' && sender.id === drawerId) {
        inst.internal.strokes = [];
        inst.publicData = { ...inst.publicData, strokes: [] };
      } else if (input.inputType === 'DRAW_GUESS' && sender.id !== drawerId) {
        const text = String(payload.text || '').replace(/[<>]/g, '').trim().slice(0, 40);
        if (!text) return;
        const secret = String(inst.internal.secretWord || '');
        const solvedBy = inst.internal.solvedBy as string[];
        const guesses = inst.internal.guesses as Array<{ name: string; text: string; correct: boolean }>;
        const isCorrect = normWord(text) === normWord(secret);
        if (isCorrect && !solvedBy.includes(sender.id)) {
          solvedBy.push(sender.id);
          const pts = 120 + Math.round(inst.timeRemainingSec * 2);
          inst.playerScores[sender.id] = (inst.playerScores[sender.id] || 0) + pts;
          inst.playerScores[drawerId!] = (inst.playerScores[drawerId!] || 0) + 40;
          guesses.push({ name: sender.displayName, text: '✅ Berhasil menebak!', correct: true });
        } else if (!isCorrect) {
          guesses.push({ name: sender.displayName, text, correct: false });
        }
        inst.publicData = { ...inst.publicData, guesses: guesses.slice(-8) };
        if (solvedBy.length >= Math.max(1, players.length - 1)) {
          revealDrawRound(inst);
        }
      }
      break;
    }

    case 'bluff': {
      const subPhase = inst.internal.subPhase as string;
      const lies = inst.internal.lies as Record<string, string>;
      const votes = inst.internal.votes as Record<string, string>;
      const current = inst.internal.current as { prompt: string; answer: string };
      if (input.inputType === 'BLUFF_SUBMIT' && subPhase === 'write') {
        const text = String(payload.text || '').replace(/[<>]/g, '').trim().slice(0, 40);
        if (!text) return;
        lies[sender.id] = text;
        inst.publicData = { ...inst.publicData, submittedCount: Object.keys(lies).length };
        if (Object.keys(lies).length >= players.filter((p) => p.connected).length) {
          startBluffVote(inst, current);
        }
      } else if (input.inputType === 'BLUFF_VOTE' && subPhase === 'vote') {
        const optId = String(payload.optionId || '');
        const options = inst.internal.options as Array<{ id: string; text: string; authorId: string }>;
        const chosen = options.find((o) => o.id === optId);
        if (!chosen || chosen.authorId === sender.id || votes[sender.id]) return;
        votes[sender.id] = optId;
        inst.publicData = { ...inst.publicData, votedCount: Object.keys(votes).length };
        if (Object.keys(votes).length >= players.filter((p) => p.connected).length) {
          revealBluffRound(inst, current);
        }
      }
      break;
    }

    case 'word': {
      if (input.inputType !== 'WORD_SUBMIT') return;
      const p = inst.internal.current as { word: string };
      const solvedBy = inst.internal.solvedBy as string[];
      if (solvedBy.includes(sender.id)) return;
      const guess = normWord(String(payload.text || ''));
      if (guess === normWord(p.word)) {
        solvedBy.push(sender.id);
        const pts = 100 + Math.round(inst.timeRemainingSec * 3) + (solvedBy.length === 1 ? 50 : 0);
        inst.playerScores[sender.id] = (inst.playerScores[sender.id] || 0) + pts;
        const solvedNames = solvedBy.map(
          (id) => players.find((x) => x.id === id)?.displayName || 'Pemain'
        );
        inst.publicData = { ...inst.publicData, solvedNames };
        if (solvedBy.length >= players.filter((x) => x.connected).length) {
          revealWordRound(inst);
        }
      }
      break;
    }

    case 'action': {
      if (input.inputType !== 'ACTION_RESULT') return;
      if (sender.id !== inst.turnPlayerId) return;
      const didGuess = Boolean(payload.correct);
      if (didGuess) {
        inst.internal.roundCorrect = Number(inst.internal.roundCorrect || 0) + 1;
        inst.playerScores[sender.id] = (inst.playerScores[sender.id] || 0) + 100;
      } else {
        inst.internal.roundSkip = Number(inst.internal.roundSkip || 0) + 1;
      }
      const prompts = inst.internal.prompts as string[];
      const nextWord = prompts[Number(inst.internal.promptIdx || 0) % prompts.length];
      inst.internal.promptIdx = Number(inst.internal.promptIdx || 0) + 1;
      inst.internal.currentWord = nextWord;
      inst.publicData = {
        ...inst.publicData,
        roundCorrect: inst.internal.roundCorrect,
        roundSkip: inst.internal.roundSkip,
      };
      inst.pendingPrivatePrompts.push({
        playerId: sender.id,
        prompt: {
          role: 'actor',
          title: didGuess ? 'Mantap! Kata berikutnya:' : 'Lanjut kata berikutnya:',
          secretWord: nextWord,
          message: 'Tap BENAR jika berhasil ditebak!',
        },
      });
      break;
    }
  }
}

function checkConnectFourWin(
  grid: Array<Array<string | null>>,
  rows: number,
  cols: number,
  id: string
): boolean {
  const dirs = [[0, 1], [1, 0], [1, 1], [1, -1]];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (grid[r][c] !== id) continue;
      for (const [dr, dc] of dirs) {
        let count = 0;
        for (let k = 0; k < 4; k++) {
          const nr = r + dr * k;
          const nc = c + dc * k;
          if (nr >= 0 && nr < rows && nc >= 0 && nc < cols && grid[nr][nc] === id) count++;
          else break;
        }
        if (count === 4) return true;
      }
    }
  }
  return false;
}

function revealQuizRound(inst: ActiveGameInstance) {
  const qs = inst.internal.questions as typeof LOCAL_QUESTIONS;
  const q = qs[inst.round - 1];
  inst.phase = 'reveal';
  inst.revealTimerSec = 3.5;
  inst.publicData = {
    ...inst.publicData,
    correctIndex: q?.correctIndex ?? 0,
    explanation: q?.explanation ?? '',
  };
}

function revealDrawRound(inst: ActiveGameInstance) {
  inst.phase = 'reveal';
  inst.revealTimerSec = 3.5;
  inst.publicData = {
    ...inst.publicData,
    revealedWord: inst.internal.secretWord,
  };
}

function startBluffVote(inst: ActiveGameInstance, current: { prompt: string; answer: string }) {
  const lies = inst.internal.lies as Record<string, string>;
  const rawOptions: Array<{ id: string; text: string; authorId: string }> = [
    { id: 'real', text: current.answer, authorId: 'REAL' },
  ];
  for (const [pid, text] of Object.entries(lies)) {
    if (normWord(text) !== normWord(current.answer)) {
      rawOptions.push({ id: `lie_${pid}`, text, authorId: pid });
    }
  }
  const options = shuffle(rawOptions);
  inst.internal.subPhase = 'vote';
  inst.internal.options = options;
  inst.timeRemainingSec = 25;
  // Never expose authorId during voting!
  inst.publicData = {
    subPhase: 'vote',
    prompt: current.prompt,
    submittedCount: Object.keys(lies).length,
    votedCount: 0,
    options: options.map((o) => ({ id: o.id, text: o.text })),
    correctText: null,
  };
}

function revealBluffRound(inst: ActiveGameInstance, current: { prompt: string; answer: string }) {
  const votes = inst.internal.votes as Record<string, string>;
  const options = inst.internal.options as Array<{ id: string; text: string; authorId: string }>;
  for (const [voterId, optId] of Object.entries(votes)) {
    const opt = options.find((o) => o.id === optId);
    if (!opt) continue;
    if (opt.authorId === 'REAL') {
      inst.playerScores[voterId] = (inst.playerScores[voterId] || 0) + 150;
    } else if (opt.authorId !== voterId) {
      inst.playerScores[opt.authorId] = (inst.playerScores[opt.authorId] || 0) + 75;
    }
  }
  inst.internal.subPhase = 'reveal';
  inst.phase = 'reveal';
  inst.revealTimerSec = 4;
  inst.publicData = {
    ...inst.publicData,
    subPhase: 'reveal',
    correctText: current.answer,
  };
}

function revealWordRound(inst: ActiveGameInstance) {
  const p = inst.internal.current as { word: string };
  inst.phase = 'reveal';
  inst.revealTimerSec = 3;
  inst.publicData = {
    ...inst.publicData,
    revealedWord: p.word,
  };
}

export function tickPlayroomGame(inst: ActiveGameInstance, dtSec: number): void {
  if (inst.finished) return;

  if (inst.phase === 'reveal') {
    inst.revealTimerSec -= dtSec;
    if (inst.revealTimerSec <= 0) {
      if (inst.round >= inst.totalRounds) {
        inst.phase = 'finished';
        inst.finished = true;
      } else {
        inst.round += 1;
        if (inst.gameId === 'quiz') loadQuizRound(inst);
        else if (inst.gameId === 'draw') loadDrawRound(inst);
        else if (inst.gameId === 'bluff') loadBluffRound(inst);
        else if (inst.gameId === 'word') loadWordRound(inst);
        else if (inst.gameId === 'action') loadActionRound(inst);
      }
    }
    return;
  }

  inst.timeRemainingSec = Math.max(0, inst.timeRemainingSec - dtSec);

  if (inst.gameId === 'snake') {
    inst.internal.tickAcc = (inst.internal.tickAcc as number) + dtSec;
    if ((inst.internal.tickAcc as number) >= 0.14) {
      inst.internal.tickAcc = 0;
      stepSnakeArena(inst);
    }
  } else if (inst.gameId === 'pong') {
    stepPong(inst, dtSec);
  } else if (inst.gameId === 'race') {
    stepRace(inst, dtSec);
  } else if (inst.gameId === 'memory') {
    const lock = inst.internal.lockTimer as number;
    if (lock > 0) {
      const next = lock - dtSec;
      inst.internal.lockTimer = next;
      if (next <= 0) {
        inst.internal.flipped = [];
        syncMemoryPublic(inst);
      }
    }
  }

  if (inst.timeRemainingSec <= 0) {
    if (inst.gameId === 'quiz') revealQuizRound(inst);
    else if (inst.gameId === 'draw') revealDrawRound(inst);
    else if (inst.gameId === 'word') revealWordRound(inst);
    else if (inst.gameId === 'bluff') {
      const current = inst.internal.current as { prompt: string; answer: string };
      if (inst.internal.subPhase === 'write') startBluffVote(inst, current);
      else revealBluffRound(inst, current);
    } else if (inst.gameId === 'action') {
      if (inst.round >= inst.totalRounds) {
        inst.phase = 'finished';
        inst.finished = true;
      } else {
        inst.round += 1;
        loadActionRound(inst);
      }
    } else {
      inst.phase = 'finished';
      inst.finished = true;
    }
  }
}

function stepSnakeArena(inst: ActiveGameInstance) {
  const W = inst.internal.width as number;
  const H = inst.internal.height as number;
  const snakes = inst.internal.snakes as Array<{
    playerId: string; dir: string; nextDir: string; alive: boolean;
    body: Array<{ x: number; y: number }>;
  }>;
  const food = inst.internal.food as Array<{ x: number; y: number }>;

  const nextHeads = new Map<string, { x: number; y: number }>();
  for (const s of snakes) {
    if (!s.alive) continue;
    s.dir = s.nextDir;
    const h = s.body[0];
    let nx = h.x;
    let ny = h.y;
    if (s.dir === 'RIGHT') nx++;
    else if (s.dir === 'LEFT') nx--;
    else if (s.dir === 'UP') ny--;
    else ny++;
    nextHeads.set(s.playerId, { x: nx, y: ny });
  }

  const occupied = new Set<string>();
  for (const s of snakes) {
    if (!s.alive) continue;
    for (const seg of s.body) occupied.add(`${seg.x},${seg.y}`);
  }

  for (const s of snakes) {
    if (!s.alive) continue;
    const nh = nextHeads.get(s.playerId)!;
    if (nh.x < 0 || nh.x >= W || nh.y < 0 || nh.y >= H || occupied.has(`${nh.x},${nh.y}`)) {
      s.alive = false;
      continue;
    }
    s.body.unshift(nh);
    const fIdx = food.findIndex((f) => f.x === nh.x && f.y === nh.y);
    if (fIdx >= 0) {
      food.splice(fIdx, 1);
      inst.playerScores[s.playerId] = (inst.playerScores[s.playerId] || 0) + 25;
      food.push(...spawnFood(W, H, snakes, 1));
    } else {
      s.body.pop();
    }
  }

  const aliveCount = snakes.filter((s) => s.alive).length;
  inst.publicData = { width: W, height: H, snakes, food };
  if (snakes.length === 1 && aliveCount === 0) {
    inst.finished = true;
    inst.phase = 'finished';
  } else if (snakes.length > 1 && aliveCount <= 1) {
    const survivor = snakes.find((s) => s.alive);
    if (survivor) inst.playerScores[survivor.playerId] = (inst.playerScores[survivor.playerId] || 0) + 100;
    inst.finished = true;
    inst.phase = 'finished';
  }
}

function stepPong(inst: ActiveGameInstance, dt: number) {
  const s = inst.internal as {
    width: number; height: number;
    ball: { x: number; y: number; vx: number; vy: number };
    p1: { id: string; y: number; score: number };
    p2: { id: string; y: number; score: number; isAi: boolean };
    targetScore: number;
  };
  s.ball.x += s.ball.vx * dt;
  s.ball.y += s.ball.vy * dt;

  // AI paddle smoothly tracks ball when playing solo
  if (s.p2.isAi) {
    const diff = s.ball.y - s.p2.y;
    s.p2.y = Math.max(8, Math.min(52, s.p2.y + Math.sign(diff) * Math.min(Math.abs(diff), 34 * dt)));
  }

  if (s.ball.y <= 2 || s.ball.y >= s.height - 2) {
    s.ball.vy = -s.ball.vy;
    s.ball.y = Math.max(2, Math.min(s.height - 2, s.ball.y));
  }

  // Left paddle collision
  if (s.ball.x <= 6 && s.ball.vx < 0 && Math.abs(s.ball.y - s.p1.y) <= 9) {
    s.ball.vx = Math.min(78, Math.abs(s.ball.vx) * 1.05);
    s.ball.vy += (s.ball.y - s.p1.y) * 2.2;
    s.ball.x = 6;
  }
  // Right paddle collision
  if (s.ball.x >= s.width - 6 && s.ball.vx > 0 && Math.abs(s.ball.y - s.p2.y) <= 9) {
    s.ball.vx = -Math.min(78, Math.abs(s.ball.vx) * 1.05);
    s.ball.vy += (s.ball.y - s.p2.y) * 2.2;
    s.ball.x = s.width - 6;
  }

  if (s.ball.x < 0) {
    s.p2.score += 1;
    if (!s.p2.isAi) inst.playerScores[s.p2.id] = s.p2.score * 50;
    s.ball = { x: 50, y: 30, vx: 42, vy: (Math.random() - 0.5) * 30 };
  } else if (s.ball.x > s.width) {
    s.p1.score += 1;
    inst.playerScores[s.p1.id] = s.p1.score * 50;
    s.ball = { x: 50, y: 30, vx: -42, vy: (Math.random() - 0.5) * 30 };
  }

  if (s.p1.score >= s.targetScore || s.p2.score >= s.targetScore) {
    inst.finished = true;
    inst.phase = 'finished';
  }
  inst.publicData = s;
}

function stepRace(inst: ActiveGameInstance, dt: number) {
  const cars = inst.internal.cars as Array<{
    playerId: string; x: number; y: number; angle: number; speed: number;
    lap: number; checkpoint: number; boostFuel: number; boosting: boolean;
    finishedLap: boolean; rank: number;
    input: { steer: number; gas: boolean; brake: boolean; boost: boolean };
  }>;
  const targetLaps = inst.internal.targetLaps as number;
  const finishedOrder = inst.internal.finishedOrder as string[];

  for (const c of cars) {
    if (c.finishedLap) continue;
    const accel = c.input.gas ? 36 : c.input.brake ? -28 : -10;
    c.boosting = Boolean(c.input.boost && c.boostFuel > 5);
    if (c.boosting) c.boostFuel = Math.max(0, c.boostFuel - 35 * dt);
    else c.boostFuel = Math.min(100, c.boostFuel + 12 * dt);

    const maxSpeed = c.boosting ? 56 : 38;
    c.speed = Math.max(0, Math.min(maxSpeed, c.speed + (accel + (c.boosting ? 30 : 0)) * dt));
    const turnRate = (c.speed > 2 ? 2.8 : 0.4) * c.input.steer;
    c.angle += turnRate * dt;

    c.x = Math.max(8, Math.min(92, c.x + Math.cos(c.angle) * c.speed * dt));
    c.y = Math.max(10, Math.min(90, c.y + Math.sin(c.angle) * c.speed * dt));

    // Simple 4-quadrant checkpoint progress around oval center (50, 50)
    if (c.checkpoint === 0 && c.x > 74) c.checkpoint = 1;
    else if (c.checkpoint === 1 && c.y < 32) c.checkpoint = 2;
    else if (c.checkpoint === 2 && c.x < 26) c.checkpoint = 3;
    else if (c.checkpoint === 3 && c.y > 68 && c.x > 40) {
      c.checkpoint = 0;
      c.lap += 1;
      inst.playerScores[c.playerId] = (inst.playerScores[c.playerId] || 0) + 100;
      if (c.lap > targetLaps) {
        c.finishedLap = true;
        finishedOrder.push(c.playerId);
        inst.playerScores[c.playerId] += Math.max(0, (5 - finishedOrder.length) * 100);
      }
    }
  }

  const ranked = [...cars].sort((a, b) => {
    if (a.finishedLap && !b.finishedLap) return -1;
    if (!a.finishedLap && b.finishedLap) return 1;
    if (b.lap !== a.lap) return b.lap - a.lap;
    return b.checkpoint - a.checkpoint;
  });
  ranked.forEach((c, i) => {
    c.rank = i + 1;
    if (!c.finishedLap) {
      inst.playerScores[c.playerId] = Math.max(
        inst.playerScores[c.playerId] || 0,
        (c.lap - 1) * 100 + c.checkpoint * 20
      );
    }
  });

  if (finishedOrder.length >= cars.length) {
    inst.finished = true;
    inst.phase = 'finished';
  }
  syncRacePublic(inst);
}

export function serializeGameState(inst: ActiveGameInstance): PlayroomGameStatePayload {
  return {
    gameId: inst.gameId,
    matchId: inst.matchId,
    phase: inst.phase,
    round: inst.round,
    totalRounds: inst.totalRounds,
    timeRemainingSec: Math.ceil(inst.timeRemainingSec),
    turnPlayerId: inst.turnPlayerId,
    data: inst.publicData,
  };
}
