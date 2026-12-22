// Pure engines for Sudoku, Minesweeper, 2048, Maze, and Word Bank

// ======================== HAH?! SUDOKU ========================
export type SudokuDifficulty = 'easy' | 'medium' | 'hard' | 'expert';

function isValidSudokuPlacement(grid: number[], row: number, col: number, num: number): boolean {
  for (let i = 0; i < 9; i++) {
    if (grid[row * 9 + i] === num) return false;
    if (grid[i * 9 + col] === num) return false;
  }
  const br = Math.floor(row / 3) * 3;
  const bc = Math.floor(col / 3) * 3;
  for (let r = br; r < br + 3; r++) {
    for (let c = bc; c < bc + 3; c++) {
      if (grid[r * 9 + c] === num) return false;
    }
  }
  return true;
}

function shuffle<T>(arr: T[]): T[] {
  const copy = arr.slice();
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function fillSudoku(grid: number[]): boolean {
  for (let idx = 0; idx < 81; idx++) {
    if (grid[idx] !== 0) continue;
    const r = Math.floor(idx / 9);
    const c = idx % 9;
    const nums = shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9]);
    for (const n of nums) {
      if (isValidSudokuPlacement(grid, r, c, n)) {
        grid[idx] = n;
        if (fillSudoku(grid)) return true;
        grid[idx] = 0;
      }
    }
    return false;
  }
  return true;
}

export function generateSudoku(difficulty: SudokuDifficulty): {
  puzzle: number[];
  solution: number[];
} {
  const solution = Array(81).fill(0);
  fillSudoku(solution);
  const puzzle = solution.slice();
  const removeCount =
    difficulty === 'easy' ? 32 : difficulty === 'medium' ? 42 : difficulty === 'hard' ? 50 : 56;
  const positions = shuffle(Array.from({ length: 81 }, (_, i) => i));
  for (let i = 0; i < removeCount; i++) {
    puzzle[positions[i]] = 0;
  }
  return { puzzle, solution };
}

export function isSudokuCompleteAndValid(grid: number[]): boolean {
  if (grid.length !== 81 || grid.some((v) => v < 1 || v > 9)) return false;
  const checkUnit = (vals: number[]) => new Set(vals).size === 9;
  for (let i = 0; i < 9; i++) {
    const row = grid.slice(i * 9, i * 9 + 9);
    const col = Array.from({ length: 9 }, (_, r) => grid[r * 9 + i]);
    if (!checkUnit(row) || !checkUnit(col)) return false;
  }
  for (let br = 0; br < 9; br += 3) {
    for (let bc = 0; bc < 9; bc += 3) {
      const box: number[] = [];
      for (let r = br; r < br + 3; r++) {
        for (let c = bc; c < bc + 3; c++) box.push(grid[r * 9 + c]);
      }
      if (!checkUnit(box)) return false;
    }
  }
  return true;
}

// ======================== HAH?! MINESWEEPER ========================
export interface MineCell {
  isMine: boolean;
  revealed: boolean;
  flagged: boolean;
  adj: number;
}

export function createEmptyMinesBoard(rows: number, cols: number): MineCell[] {
  return Array.from({ length: rows * cols }, () => ({
    isMine: false,
    revealed: false,
    flagged: false,
    adj: 0,
  }));
}

export function populateMines(
  rows: number,
  cols: number,
  mineCount: number,
  safeIdx: number
): MineCell[] {
  const board = createEmptyMinesBoard(rows, cols);
  const safeR = Math.floor(safeIdx / cols);
  const safeC = safeIdx % cols;
  const forbidden = new Set<number>();
  for (let dr = -1; dr <= 1; dr++) {
    for (let dc = -1; dc <= 1; dc++) {
      const r = safeR + dr;
      const c = safeC + dc;
      if (r >= 0 && r < rows && c >= 0 && c < cols) forbidden.add(r * cols + c);
    }
  }
  const pool: number[] = [];
  for (let i = 0; i < rows * cols; i++) {
    if (!forbidden.has(i)) pool.push(i);
  }
  const chosen = shuffle(pool).slice(0, Math.min(mineCount, pool.length));
  for (const idx of chosen) board[idx].isMine = true;

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const idx = r * cols + c;
      if (board[idx].isMine) continue;
      let count = 0;
      for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -1; dc <= 1; dc++) {
          if (dr === 0 && dc === 0) continue;
          const nr = r + dr;
          const nc = c + dc;
          if (nr >= 0 && nr < rows && nc >= 0 && nc < cols && board[nr * cols + nc].isMine) {
            count += 1;
          }
        }
      }
      board[idx].adj = count;
    }
  }
  return board;
}

export function revealMineCell(
  board: MineCell[],
  rows: number,
  cols: number,
  startIdx: number
): { board: MineCell[]; hitMine: boolean; won: boolean } {
  const next = board.map((c) => ({ ...c }));
  if (next[startIdx].revealed || next[startIdx].flagged) {
    return { board: next, hitMine: false, won: false };
  }
  if (next[startIdx].isMine) {
    for (const c of next) {
      if (c.isMine) c.revealed = true;
    }
    return { board: next, hitMine: true, won: false };
  }
  const queue = [startIdx];
  while (queue.length > 0) {
    const idx = queue.shift()!;
    if (next[idx].revealed || next[idx].flagged) continue;
    next[idx].revealed = true;
    if (next[idx].adj === 0) {
      const r = Math.floor(idx / cols);
      const c = idx % cols;
      for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -1; dc <= 1; dc++) {
          if (dr === 0 && dc === 0) continue;
          const nr = r + dr;
          const nc = c + dc;
          if (nr >= 0 && nr < rows && nc >= 0 && nc < cols) {
            const nIdx = nr * cols + nc;
            if (!next[nIdx].revealed && !next[nIdx].isMine) queue.push(nIdx);
          }
        }
      }
    }
  }
  const won = next.every((c) => c.isMine || c.revealed);
  return { board: next, hitMine: false, won };
}

// ======================== HAH?! 2048 ========================
export type Dir2048 = 'up' | 'down' | 'left' | 'right';

export function spawnTile2048(board: number[]): number[] {
  const empties = board.map((v, i) => (v === 0 ? i : -1)).filter((i) => i >= 0);
  if (empties.length === 0) return board;
  const next = board.slice();
  const idx = empties[Math.floor(Math.random() * empties.length)];
  next[idx] = Math.random() < 0.9 ? 2 : 4;
  return next;
}

export function createInitial2048(): number[] {
  return spawnTile2048(spawnTile2048(Array(16).fill(0)));
}

function slideLine(line: number[]): { out: number[]; gained: number } {
  const nums = line.filter((n) => n !== 0);
  const out: number[] = [];
  let gained = 0;
  for (let i = 0; i < nums.length; i++) {
    if (i + 1 < nums.length && nums[i] === nums[i + 1]) {
      const merged = nums[i] * 2;
      out.push(merged);
      gained += merged;
      i += 1;
    } else {
      out.push(nums[i]);
    }
  }
  while (out.length < 4) out.push(0);
  return { out, gained };
}

export function move2048(board: number[], dir: Dir2048): { board: number[]; gained: number; moved: boolean } {
  const next = Array(16).fill(0);
  let gained = 0;

  for (let i = 0; i < 4; i++) {
    let line: number[] = [];
    if (dir === 'left') line = [board[i * 4], board[i * 4 + 1], board[i * 4 + 2], board[i * 4 + 3]];
    else if (dir === 'right') line = [board[i * 4 + 3], board[i * 4 + 2], board[i * 4 + 1], board[i * 4]];
    else if (dir === 'up') line = [board[i], board[4 + i], board[8 + i], board[12 + i]];
    else line = [board[12 + i], board[8 + i], board[4 + i], board[i]];

    const res = slideLine(line);
    gained += res.gained;
    if (dir === 'left') res.out.forEach((v, c) => (next[i * 4 + c] = v));
    else if (dir === 'right') res.out.reverse().forEach((v, c) => (next[i * 4 + c] = v));
    else if (dir === 'up') res.out.forEach((v, r) => (next[r * 4 + i] = v));
    else res.out.reverse().forEach((v, r) => (next[r * 4 + i] = v));
  }

  const moved = next.some((v, idx) => v !== board[idx]);
  return { board: moved ? spawnTile2048(next) : board, gained, moved };
}

export function isGameOver2048(board: number[]): boolean {
  if (board.some((v) => v === 0)) return false;
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 4; c++) {
      const v = board[r * 4 + c];
      if (c < 3 && board[r * 4 + c + 1] === v) return false;
      if (r < 3 && board[(r + 1) * 4 + c] === v) return false;
    }
  }
  return true;
}

// ======================== HAH?! MAZE ========================
export interface MazeCell {
  walls: [boolean, boolean, boolean, boolean]; // top, right, bottom, left
  visited?: boolean;
}

export function generateMaze(rows: number, cols: number): {
  cells: MazeCell[];
  checkpoints: number[];
  goal: number;
} {
  const cells: MazeCell[] = Array.from({ length: rows * cols }, () => ({
    walls: [true, true, true, true],
    visited: false,
  }));

  const stack: number[] = [0];
  cells[0].visited = true;

  while (stack.length > 0) {
    const curr = stack[stack.length - 1];
    const r = Math.floor(curr / cols);
    const c = curr % cols;
    const neighbors: Array<{ idx: number; wall: number; opp: number }> = [];
    if (r > 0 && !cells[(r - 1) * cols + c].visited) neighbors.push({ idx: (r - 1) * cols + c, wall: 0, opp: 2 });
    if (c < cols - 1 && !cells[r * cols + c + 1].visited) neighbors.push({ idx: r * cols + c + 1, wall: 1, opp: 3 });
    if (r < rows - 1 && !cells[(r + 1) * cols + c].visited) neighbors.push({ idx: (r + 1) * cols + c, wall: 2, opp: 0 });
    if (c > 0 && !cells[r * cols + c - 1].visited) neighbors.push({ idx: r * cols + c - 1, wall: 3, opp: 1 });

    if (neighbors.length === 0) {
      stack.pop();
    } else {
      const pick = neighbors[Math.floor(Math.random() * neighbors.length)];
      cells[curr].walls[pick.wall] = false;
      cells[pick.idx].walls[pick.opp] = false;
      cells[pick.idx].visited = true;
      stack.push(pick.idx);
    }
  }

  const cp1 = Math.floor(rows / 2) * cols + Math.floor(cols / 2);
  const cp2 = Math.floor(rows / 3) * cols + Math.max(1, cols - 2);
  return {
    cells: cells.map((c) => ({ walls: c.walls })),
    checkpoints: Array.from(new Set([cp1, cp2])).filter((i) => i !== 0 && i !== rows * cols - 1),
    goal: rows * cols - 1,
  };
}

// ======================== HAH?! WORD BANK ========================
export interface ArcadeWordDef {
  word: string;
  clue: string;
  language: 'id' | 'en';
  category: string;
  difficulty: 'easy' | 'medium' | 'hard';
}

export const DEFAULT_ARCADE_WORDS: ArcadeWordDef[] = [
  { word: 'KOMODO', clue: 'Kadal raksasa endemik dari NTT Indonesia', language: 'id', category: 'Alam', difficulty: 'easy' },
  { word: 'RENDANG', clue: 'Masakan daging santan pedas khas Minang', language: 'id', category: 'Kuliner', difficulty: 'easy' },
  { word: 'ANGKLUNG', clue: 'Alat musik bambu digoyang dari Jawa Barat', language: 'id', category: 'Budaya', difficulty: 'medium' },
  { word: 'GARUDA', clue: 'Burung lambang negara Indonesia', language: 'id', category: 'Umum', difficulty: 'easy' },
  { word: 'BOROBUDUR', clue: 'Candi Buddha terbesar di dunia di Magelang', language: 'id', category: 'Sejarah', difficulty: 'medium' },
  { word: 'PELANGI', clue: 'Lengkung warna-warni setelah hujan', language: 'id', category: 'Alam', difficulty: 'easy' },
  { word: 'ASTRONOT', clue: 'Penjelajah luar angkasa', language: 'id', category: 'Sains', difficulty: 'medium' },
  { word: 'ALGORITMA', clue: 'Urutan langkah logis memecahkan masalah komputer', language: 'id', category: 'Teknologi', difficulty: 'hard' },
  { word: 'MARTABAK', clue: 'Camilan malam populer versi manis dan telur', language: 'id', category: 'Kuliner', difficulty: 'easy' },
  { word: 'PINISI', clue: 'Kapal layar tradisional khas suku Bugis Makassar', language: 'id', category: 'Budaya', difficulty: 'hard' },
  { word: 'KOPI', clue: 'Minuman kafein favorit begadang ngerjain tugas', language: 'id', category: 'Kuliner', difficulty: 'easy' },
  { word: 'GALAKSI', clue: 'Kumpulan miliaran bintang seperti Bima Sakti', language: 'id', category: 'Sains', difficulty: 'medium' },
  { word: 'VULKAN', clue: 'Istilah untuk gunung berapi aktif', language: 'id', category: 'Alam', difficulty: 'medium' },
  { word: 'BATIK', clue: 'Kain bermotif malam warisan budaya Indonesia', language: 'id', category: 'Budaya', difficulty: 'easy' },
  { word: 'SERULING', clue: 'Alat musik tiup tradisional dari bambu', language: 'id', category: 'Budaya', difficulty: 'medium' },
  { word: 'TSUNAMI', clue: 'Gelombang laut besar akibat gempa bawah laut', language: 'id', category: 'Alam', difficulty: 'medium' },
  { word: 'PLANET', clue: 'Benda langit yang mengorbit matahari', language: 'en', category: 'Science', difficulty: 'easy' },
  { word: 'KEYBOARD', clue: 'Input device with keys for typing', language: 'en', category: 'Tech', difficulty: 'easy' },
  { word: 'GALAXY', clue: 'Massive system of stars and dust like Milky Way', language: 'en', category: 'Science', difficulty: 'easy' },
  { word: 'PYRAMID', clue: 'Famous triangular monument in Egypt', language: 'en', category: 'History', difficulty: 'medium' },
  { word: 'CHAMPION', clue: 'Winner of a tournament or competition', language: 'en', category: 'General', difficulty: 'medium' },
  { word: 'ALGORITHM', clue: 'Step-by-step problem solving procedure', language: 'en', category: 'Tech', difficulty: 'hard' },
  { word: 'COMPASS', clue: 'Tool pointing north for navigation', language: 'en', category: 'General', difficulty: 'easy' },
  { word: 'DOLPHIN', clue: 'Intelligent marine mammal known for clicks', language: 'en', category: 'Nature', difficulty: 'easy' },
  { word: 'VOLCANO', clue: 'Mountain that erupts lava and ash', language: 'en', category: 'Nature', difficulty: 'medium' },
  { word: 'MYSTERY', clue: 'Something difficult to understand or explain', language: 'en', category: 'General', difficulty: 'medium' },
];

export const DEFAULT_DRAW_WORDS = [
  'KUCING', 'SEPEDA', 'RUMAH', 'PISANG', 'ROKET', 'GITAR', 'BINTANG',
  'ES KRIM', 'PELANGI', 'PAYUNG', 'JAM TANGAN', 'BALON', 'KOMPUTER',
  'MOBIL', 'IKAN', 'POHON', 'BUKU', 'KOPi', 'TOPI', 'MATAHARI', 'KAMERA',
  'PIZZA', 'PESAWAT', 'ROBOT', 'PERAHU', 'BURUNG',
].map((w) => w.toUpperCase());

export function scrambleWord(word: string): string {
  if (word.length <= 2) return word;
  const chars = word.split('');
  for (let attempt = 0; attempt < 10; attempt++) {
    const shuffled = shuffle(chars).join('');
    if (shuffled !== word) return shuffled;
  }
  return chars.reverse().join('');
}

export function generateWordSearch(words: string[], size = 9): {
  grid: string[];
  placedWords: string[];
} {
  const cleanWords = words.map((w) => w.toUpperCase().replace(/[^A-Z]/g, '')).filter((w) => w.length >= 3 && w.length <= size);
  const grid = Array(size * size).fill('');
  const placedWords: string[] = [];
  const dirs = [
    [0, 1],
    [1, 0],
    [1, 1],
  ];

  for (const word of cleanWords.slice(0, 5)) {
    let placed = false;
    for (let attempt = 0; attempt < 60; attempt++) {
      const [dr, dc] = dirs[Math.floor(Math.random() * dirs.length)];
      const r0 = Math.floor(Math.random() * size);
      const c0 = Math.floor(Math.random() * size);
      const endR = r0 + dr * (word.length - 1);
      const endC = c0 + dc * (word.length - 1);
      if (endR < 0 || endR >= size || endC < 0 || endC >= size) continue;
      let ok = true;
      for (let i = 0; i < word.length; i++) {
        const ch = grid[(r0 + dr * i) * size + (c0 + dc * i)];
        if (ch !== '' && ch !== word[i]) {
          ok = false;
          break;
        }
      }
      if (!ok) continue;
      for (let i = 0; i < word.length; i++) {
        grid[(r0 + dr * i) * size + (c0 + dc * i)] = word[i];
      }
      placedWords.push(word);
      placed = true;
      break;
    }
    if (!placed) continue;
  }

  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  for (let i = 0; i < grid.length; i++) {
    if (!grid[i]) grid[i] = alphabet[Math.floor(Math.random() * alphabet.length)];
  }
  return { grid, placedWords };
}
