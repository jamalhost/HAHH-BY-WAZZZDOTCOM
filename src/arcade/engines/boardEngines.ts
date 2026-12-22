// Pure engines for XO (3x3 & 5x5), Connect Four (7x6), Checkers (8x8), and Battleship (8x8)

// ======================== HAH?! XO ========================
export type XoCell = '' | 'X' | 'O';
export interface XoResult {
  winner: 'X' | 'O' | 'draw' | null;
  line: number[];
}

export function checkXoWinner(board: XoCell[], size: 3 | 5): XoResult {
  const winLen = size === 3 ? 3 : 5;
  const dirs = [
    [0, 1],
    [1, 0],
    [1, 1],
    [1, -1],
  ];
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      const start = board[r * size + c];
      if (!start) continue;
      for (const [dr, dc] of dirs) {
        const line: number[] = [r * size + c];
        let ok = true;
        for (let k = 1; k < winLen; k++) {
          const nr = r + dr * k;
          const nc = c + dc * k;
          if (nr < 0 || nr >= size || nc < 0 || nc >= size || board[nr * size + nc] !== start) {
            ok = false;
            break;
          }
          line.push(nr * size + nc);
        }
        if (ok) return { winner: start, line };
      }
    }
  }
  if (board.every((cell) => cell !== '')) return { winner: 'draw', line: [] };
  return { winner: null, line: [] };
}

function xoMinimax(board: XoCell[], isMax: boolean, aiMark: 'X' | 'O', humanMark: 'X' | 'O', depth: number): number {
  const res = checkXoWinner(board, 3);
  if (res.winner === aiMark) return 10 - depth;
  if (res.winner === humanMark) return depth - 10;
  if (res.winner === 'draw') return 0;

  let best = isMax ? -Infinity : Infinity;
  for (let i = 0; i < 9; i++) {
    if (board[i] !== '') continue;
    board[i] = isMax ? aiMark : humanMark;
    const score = xoMinimax(board, !isMax, aiMark, humanMark, depth + 1);
    board[i] = '';
    best = isMax ? Math.max(best, score) : Math.min(best, score);
  }
  return best;
}

export function chooseXoAiMove(
  board: XoCell[],
  size: 3 | 5,
  aiMark: 'X' | 'O',
  difficulty: 'easy' | 'medium' | 'hard'
): number {
  const empties = board.map((v, i) => (v === '' ? i : -1)).filter((i) => i >= 0);
  if (empties.length === 0) return -1;
  if (difficulty === 'easy') return empties[Math.floor(Math.random() * empties.length)];

  const humanMark: 'X' | 'O' = aiMark === 'X' ? 'O' : 'X';

  // Immediate win / block
  for (const idx of empties) {
    const copy = board.slice();
    copy[idx] = aiMark;
    if (checkXoWinner(copy, size).winner === aiMark) return idx;
  }
  for (const idx of empties) {
    const copy = board.slice();
    copy[idx] = humanMark;
    if (checkXoWinner(copy, size).winner === humanMark) return idx;
  }

  if (size === 3 && difficulty === 'hard') {
    const copy = board.slice();
    let bestScore = -Infinity;
    let bestIdx = empties[0];
    for (const idx of empties) {
      copy[idx] = aiMark;
      const s = xoMinimax(copy, false, aiMark, humanMark, 0);
      copy[idx] = '';
      if (s > bestScore) {
        bestScore = s;
        bestIdx = idx;
      }
    }
    return bestIdx;
  }

  // Heuristic center preference for 5x5 or medium 3x3
  const center = Math.floor((size * size) / 2);
  if (board[center] === '' && Math.random() < 0.75) return center;
  return empties[Math.floor(Math.random() * empties.length)];
}

// ======================== HAH?! CONNECT FOUR (7x6) ========================
export const CONNECT_ROWS = 6;
export const CONNECT_COLS = 7;
export type ConnectCell = 0 | 1 | 2; // 0 empty, 1 yellow/p1, 2 pink/p2

export function createConnectBoard(): ConnectCell[] {
  return Array(CONNECT_ROWS * CONNECT_COLS).fill(0);
}

export function dropConnectDisc(
  board: ConnectCell[],
  col: number,
  player: 1 | 2
): { board: ConnectCell[]; row: number } | null {
  if (col < 0 || col >= CONNECT_COLS) return null;
  for (let r = CONNECT_ROWS - 1; r >= 0; r--) {
    const idx = r * CONNECT_COLS + col;
    if (board[idx] === 0) {
      const next = board.slice();
      next[idx] = player;
      return { board: next, row: r };
    }
  }
  return null;
}

export function checkConnectWinner(board: ConnectCell[]): { winner: 0 | 1 | 2 | 'draw'; line: number[] } {
  const dirs = [
    [0, 1],
    [1, 0],
    [1, 1],
    [1, -1],
  ];
  for (let r = 0; r < CONNECT_ROWS; r++) {
    for (let c = 0; c < CONNECT_COLS; c++) {
      const p = board[r * CONNECT_COLS + c];
      if (!p) continue;
      for (const [dr, dc] of dirs) {
        const line = [r * CONNECT_COLS + c];
        let ok = true;
        for (let k = 1; k < 4; k++) {
          const nr = r + dr * k;
          const nc = c + dc * k;
          if (
            nr < 0 ||
            nr >= CONNECT_ROWS ||
            nc < 0 ||
            nc >= CONNECT_COLS ||
            board[nr * CONNECT_COLS + nc] !== p
          ) {
            ok = false;
            break;
          }
          line.push(nr * CONNECT_COLS + nc);
        }
        if (ok) return { winner: p, line };
      }
    }
  }
  if (board.every((v) => v !== 0)) return { winner: 'draw', line: [] };
  return { winner: 0, line: [] };
}

function scoreConnectBoard(board: ConnectCell[], ai: 1 | 2): number {
  const opp: 1 | 2 = ai === 1 ? 2 : 1;
  let score = 0;
  // Center preference
  for (let r = 0; r < CONNECT_ROWS; r++) {
    if (board[r * CONNECT_COLS + 3] === ai) score += 3;
  }
  const evalWindow = (vals: ConnectCell[]) => {
    const aCount = vals.filter((v) => v === ai).length;
    const oCount = vals.filter((v) => v === opp).length;
    const eCount = vals.filter((v) => v === 0).length;
    if (aCount === 4) score += 1000;
    else if (aCount === 3 && eCount === 1) score += 8;
    else if (aCount === 2 && eCount === 2) score += 3;
    if (oCount === 3 && eCount === 1) score -= 12;
  };
  for (let r = 0; r < CONNECT_ROWS; r++) {
    for (let c = 0; c <= CONNECT_COLS - 4; c++) {
      evalWindow([board[r * 7 + c], board[r * 7 + c + 1], board[r * 7 + c + 2], board[r * 7 + c + 3]]);
    }
  }
  for (let r = 0; r <= CONNECT_ROWS - 4; r++) {
    for (let c = 0; c < CONNECT_COLS; c++) {
      evalWindow([board[r * 7 + c], board[(r + 1) * 7 + c], board[(r + 2) * 7 + c], board[(r + 3) * 7 + c]]);
    }
  }
  for (let r = 0; r <= CONNECT_ROWS - 4; r++) {
    for (let c = 0; c <= CONNECT_COLS - 4; c++) {
      evalWindow([board[r * 7 + c], board[(r + 1) * 7 + c + 1], board[(r + 2) * 7 + c + 2], board[(r + 3) * 7 + c + 3]]);
      evalWindow([board[(r + 3) * 7 + c], board[(r + 2) * 7 + c + 1], board[(r + 1) * 7 + c + 2], board[r * 7 + c + 3]]);
    }
  }
  return score;
}

function connectMinimax(board: ConnectCell[], depth: number, alpha: number, beta: number, maximizing: boolean, ai: 1 | 2): number {
  const opp: 1 | 2 = ai === 1 ? 2 : 1;
  const check = checkConnectWinner(board);
  if (check.winner === ai) return 100000 + depth;
  if (check.winner === opp) return -100000 - depth;
  if (check.winner === 'draw' || depth === 0) return scoreConnectBoard(board, ai);

  const validCols = [3, 2, 4, 1, 5, 0, 6].filter((c) => board[c] === 0);
  if (maximizing) {
    let value = -Infinity;
    for (const c of validCols) {
      const next = dropConnectDisc(board, c, ai);
      if (!next) continue;
      value = Math.max(value, connectMinimax(next.board, depth - 1, alpha, beta, false, ai));
      alpha = Math.max(alpha, value);
      if (alpha >= beta) break;
    }
    return value;
  } else {
    let value = Infinity;
    for (const c of validCols) {
      const next = dropConnectDisc(board, c, opp);
      if (!next) continue;
      value = Math.min(value, connectMinimax(next.board, depth - 1, alpha, beta, true, ai));
      beta = Math.min(beta, value);
      if (alpha >= beta) break;
    }
    return value;
  }
}

export function chooseConnectAiCol(
  board: ConnectCell[],
  ai: 1 | 2,
  difficulty: 'easy' | 'medium' | 'hard'
): number {
  const validCols = [0, 1, 2, 3, 4, 5, 6].filter((c) => board[c] === 0);
  if (validCols.length === 0) return -1;
  if (difficulty === 'easy') return validCols[Math.floor(Math.random() * validCols.length)];

  const depth = difficulty === 'medium' ? 2 : 4;
  let bestCol = validCols[0];
  let bestScore = -Infinity;
  for (const c of [3, 2, 4, 1, 5, 0, 6]) {
    if (board[c] !== 0) continue;
    const next = dropConnectDisc(board, c, ai);
    if (!next) continue;
    const s = connectMinimax(next.board, depth - 1, -Infinity, Infinity, false, ai);
    if (s > bestScore) {
      bestScore = s;
      bestCol = c;
    }
  }
  return bestCol;
}

// ======================== HAH?! CHECKERS (8x8) ========================
export type CheckerCell = 0 | 1 | 2 | 3 | 4; // 1=p1 man, 2=p2 man, 3=p1 king, 4=p2 king
export interface CheckerMove {
  from: number;
  to: number;
  capture?: number;
}

export function createCheckersBoard(): CheckerCell[] {
  const b: CheckerCell[] = Array(64).fill(0);
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      if ((r + c) % 2 === 1) {
        if (r < 3) b[r * 8 + c] = 2; // top (AI / P2)
        else if (r > 4) b[r * 8 + c] = 1; // bottom (P1)
      }
    }
  }
  return b;
}

function checkerOwner(cell: CheckerCell): 0 | 1 | 2 {
  if (cell === 1 || cell === 3) return 1;
  if (cell === 2 || cell === 4) return 2;
  return 0;
}

export function getCheckerMoves(board: CheckerCell[], player: 1 | 2, restrictFrom?: number): CheckerMove[] {
  const captures: CheckerMove[] = [];
  const quiet: CheckerMove[] = [];
  const opp: 1 | 2 = player === 1 ? 2 : 1;

  for (let idx = 0; idx < 64; idx++) {
    if (restrictFrom !== undefined && idx !== restrictFrom) continue;
    const cell = board[idx];
    if (checkerOwner(cell) !== player) continue;
    const r = Math.floor(idx / 8);
    const c = idx % 8;
    const isKing = cell === 3 || cell === 4;
    const rowDirs = isKing ? [-1, 1] : player === 1 ? [-1] : [1];

    for (const dr of rowDirs) {
      for (const dc of [-1, 1]) {
        const nr = r + dr;
        const nc = c + dc;
        if (nr < 0 || nr >= 8 || nc < 0 || nc >= 8) continue;
        const nIdx = nr * 8 + nc;
        if (board[nIdx] === 0 && restrictFrom === undefined) {
          quiet.push({ from: idx, to: nIdx });
        } else if (checkerOwner(board[nIdx]) === opp) {
          const jr = nr + dr;
          const jc = nc + dc;
          if (jr >= 0 && jr < 8 && jc >= 0 && jc < 8 && board[jr * 8 + jc] === 0) {
            captures.push({ from: idx, to: jr * 8 + jc, capture: nIdx });
          }
        }
      }
    }
  }
  // Mandatory capture rule
  return captures.length > 0 ? captures : quiet;
}

export function applyCheckerMove(
  board: CheckerCell[],
  move: CheckerMove
): { board: CheckerCell[]; promoted: boolean; canMultiJump: boolean } {
  const next = board.slice();
  const cell = next[move.from];
  const player = checkerOwner(cell) as 1 | 2;
  next[move.from] = 0;
  if (move.capture !== undefined) {
    next[move.capture] = 0;
  }
  const toRow = Math.floor(move.to / 8);
  let promoted = false;
  if (cell === 1 && toRow === 0) {
    next[move.to] = 3;
    promoted = true;
  } else if (cell === 2 && toRow === 7) {
    next[move.to] = 4;
    promoted = true;
  } else {
    next[move.to] = cell;
  }
  const canMultiJump =
    move.capture !== undefined &&
    !promoted &&
    getCheckerMoves(next, player, move.to).some((m) => m.capture !== undefined);
  return { board: next, promoted, canMultiJump };
}

export function checkCheckersWinner(board: CheckerCell[], nextTurn: 1 | 2): 0 | 1 | 2 {
  const p1Count = board.filter((c) => checkerOwner(c) === 1).length;
  const p2Count = board.filter((c) => checkerOwner(c) === 2).length;
  if (p1Count === 0) return 2;
  if (p2Count === 0) return 1;
  if (getCheckerMoves(board, nextTurn).length === 0) return nextTurn === 1 ? 2 : 1;
  return 0;
}

export function chooseCheckersAiMove(
  board: CheckerCell[],
  player: 1 | 2,
  difficulty: 'easy' | 'medium' | 'hard',
  restrictFrom?: number
): CheckerMove | null {
  const moves = getCheckerMoves(board, player, restrictFrom);
  if (moves.length === 0) return null;
  if (difficulty === 'easy') return moves[Math.floor(Math.random() * moves.length)];

  const evalBoard = (b: CheckerCell[]) => {
    let score = 0;
    for (const c of b) {
      if (c === 1) score += player === 1 ? 10 : -10;
      else if (c === 2) score += player === 2 ? 10 : -10;
      else if (c === 3) score += player === 1 ? 18 : -18;
      else if (c === 4) score += player === 2 ? 18 : -18;
    }
    return score;
  };

  let bestScore = -Infinity;
  let bestMoves: CheckerMove[] = [];
  for (const m of moves) {
    const res = applyCheckerMove(board, m);
    let score = evalBoard(res.board) + (res.promoted ? 6 : 0) + (m.capture !== undefined ? 4 : 0);
    if (difficulty === 'hard' && !res.canMultiJump) {
      const opp: 1 | 2 = player === 1 ? 2 : 1;
      const oppMoves = getCheckerMoves(res.board, opp);
      if (oppMoves.some((om) => om.capture !== undefined)) {
        score -= 7;
      }
    }
    if (score > bestScore) {
      bestScore = score;
      bestMoves = [m];
    } else if (score === bestScore) {
      bestMoves.push(m);
    }
  }
  return bestMoves[Math.floor(Math.random() * bestMoves.length)];
}

// ======================== HAH?! BATTLESHIP (8x8) ========================
export const BS_SIZE = 8;
export const SHIP_LENGTHS = [4, 3, 3, 2, 2];

export interface ShipPlacement {
  id: string;
  length: number;
  cells: number[];
}

export function canPlaceShip(occupied: Set<number>, row: number, col: number, length: number, horizontal: boolean): number[] | null {
  const cells: number[] = [];
  for (let i = 0; i < length; i++) {
    const r = horizontal ? row : row + i;
    const c = horizontal ? col + i : col;
    if (r < 0 || r >= BS_SIZE || c < 0 || c >= BS_SIZE) return null;
    const idx = r * BS_SIZE + c;
    if (occupied.has(idx)) return null;
    cells.push(idx);
  }
  return cells;
}

export function generateRandomFleet(): ShipPlacement[] {
  const occupied = new Set<number>();
  const fleet: ShipPlacement[] = [];
  for (let s = 0; s < SHIP_LENGTHS.length; s++) {
    const length = SHIP_LENGTHS[s];
    let placed: number[] | null = null;
    for (let tries = 0; tries < 200; tries++) {
      const horizontal = Math.random() < 0.5;
      const r = Math.floor(Math.random() * BS_SIZE);
      const c = Math.floor(Math.random() * BS_SIZE);
      const candidate = canPlaceShip(occupied, r, c, length, horizontal);
      if (candidate) {
        placed = candidate;
        break;
      }
    }
    if (placed) {
      placed.forEach((i) => occupied.add(i));
      fleet.push({ id: `ship_${s}`, length, cells: placed });
    }
  }
  return fleet;
}

export function checkAllShipsSunk(fleet: ShipPlacement[], shots: number[]): boolean {
  const shotSet = new Set(shots);
  return fleet.every((ship) => ship.cells.every((c) => shotSet.has(c)));
}

export function chooseBattleshipAiShot(shots: number[], hits: number[]): number {
  const shotSet = new Set(shots);
  const hitSet = new Set(hits);
  // Target adjacent to unsunk hits first
  const candidates: number[] = [];
  for (const h of hitSet) {
    const r = Math.floor(h / BS_SIZE);
    const c = h % BS_SIZE;
    for (const [dr, dc] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
      const nr = r + dr;
      const nc = c + dc;
      if (nr >= 0 && nr < BS_SIZE && nc >= 0 && nc < BS_SIZE) {
        const idx = nr * BS_SIZE + nc;
        if (!shotSet.has(idx)) candidates.push(idx);
      }
    }
  }
  if (candidates.length > 0) {
    return candidates[Math.floor(Math.random() * candidates.length)];
  }
  const available: number[] = [];
  for (let i = 0; i < BS_SIZE * BS_SIZE; i++) {
    if (!shotSet.has(i)) available.push(i);
  }
  // Prefer checkerboard parity for efficiency
  const parity = available.filter((i) => (Math.floor(i / BS_SIZE) + (i % BS_SIZE)) % 2 === 0);
  const pool = parity.length > 0 ? parity : available;
  return pool[Math.floor(Math.random() * pool.length)];
}
