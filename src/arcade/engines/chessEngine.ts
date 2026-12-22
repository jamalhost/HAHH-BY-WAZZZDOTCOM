export type ChessColor = 'w' | 'b';
export type ChessPieceType = 'p' | 'n' | 'b' | 'r' | 'q' | 'k';

export interface ChessPiece {
  type: ChessPieceType;
  color: ChessColor;
}

export interface ChessCastlingRights {
  wk: boolean;
  wq: boolean;
  bk: boolean;
  bq: boolean;
}

export interface ChessMove {
  from: number; // 0..63 (row*8 + col, row 0 = rank 8, row 7 = rank 1)
  to: number;
  promotion?: 'q' | 'r' | 'b' | 'n';
  isCapture?: boolean;
  isEnPassant?: boolean;
  isCastle?: 'k' | 'q';
  san?: string;
}

export type ChessGameStatus =
  | 'playing'
  | 'check'
  | 'checkmate'
  | 'stalemate'
  | 'draw_repetition'
  | 'draw_fifty'
  | 'draw_insufficient';

export interface ChessState {
  board: Array<ChessPiece | null>; // 64 squares
  turn: ChessColor;
  castling: ChessCastlingRights;
  enPassant: number | null; // target square index
  halfmoveClock: number;
  fullmoveNumber: number;
  positionCounts: Record<string, number>;
  history: string[]; // SAN moves
  lastMove: { from: number; to: number } | null;
}

const FILES = 'abcdefgh';
const RANKS = '87654321';

export const PIECE_UNICODE: Record<string, string> = {
  wk: '♔',
  wq: '♕',
  wr: '♖',
  wb: '♗',
  wn: '♘',
  wp: '♙',
  bk: '♚',
  bq: '♛',
  br: '♜',
  bb: '♝',
  bn: '♞',
  bp: '♟',
};

export const INITIAL_FEN = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

export function indexToSquare(idx: number): string {
  return `${FILES[idx % 8]}${RANKS[Math.floor(idx / 8)]}`;
}

export function squareToIndex(sq: string): number {
  const c = FILES.indexOf(sq[0]);
  const r = RANKS.indexOf(sq[1]);
  if (c < 0 || r < 0) return -1;
  return r * 8 + c;
}

export function oppositeColor(c: ChessColor): ChessColor {
  return c === 'w' ? 'b' : 'w';
}

export function positionKey(state: Omit<ChessState, 'positionCounts' | 'history' | 'lastMove'>): string {
  let rows = '';
  for (let r = 0; r < 8; r++) {
    let empty = 0;
    for (let c = 0; c < 8; c++) {
      const p = state.board[r * 8 + c];
      if (!p) {
        empty += 1;
      } else {
        if (empty > 0) {
          rows += empty;
          empty = 0;
        }
        rows += p.color === 'w' ? p.type.toUpperCase() : p.type;
      }
    }
    if (empty > 0) rows += empty;
    if (r < 7) rows += '/';
  }
  const cast =
    (state.castling.wk ? 'K' : '') +
      (state.castling.wq ? 'Q' : '') +
      (state.castling.bk ? 'k' : '') +
      (state.castling.bq ? 'q' : '') || '-';
  const ep = state.enPassant !== null ? indexToSquare(state.enPassant) : '-';
  return `${rows} ${state.turn} ${cast} ${ep}`;
}

export function stateToFen(state: ChessState): string {
  return `${positionKey(state)} ${state.halfmoveClock} ${state.fullmoveNumber}`;
}

export function createInitialChessState(): ChessState {
  return parseFen(INITIAL_FEN);
}

export function parseFen(fen: string): ChessState {
  const parts = fen.trim().split(/\s+/);
  const rows = (parts[0] || '').split('/');
  const board: Array<ChessPiece | null> = Array(64).fill(null);

  for (let r = 0; r < 8 && r < rows.length; r++) {
    let c = 0;
    for (const ch of rows[r]) {
      if (ch >= '1' && ch <= '8') {
        c += Number(ch);
      } else {
        const lower = ch.toLowerCase() as ChessPieceType;
        if ('pnbrqk'.includes(lower) && c < 8) {
          board[r * 8 + c] = {
            type: lower,
            color: ch === ch.toUpperCase() ? 'w' : 'b',
          };
          c += 1;
        }
      }
    }
  }

  const turn: ChessColor = parts[1] === 'b' ? 'b' : 'w';
  const castStr = parts[2] || 'KQkq';
  const castling: ChessCastlingRights = {
    wk: castStr.includes('K'),
    wq: castStr.includes('Q'),
    bk: castStr.includes('k'),
    bq: castStr.includes('q'),
  };
  const epIdx = parts[3] && parts[3] !== '-' ? squareToIndex(parts[3]) : -1;
  const enPassant = epIdx >= 0 ? epIdx : null;
  const halfmoveClock = Math.max(0, parseInt(parts[4] || '0', 10) || 0);
  const fullmoveNumber = Math.max(1, parseInt(parts[5] || '1', 10) || 1);

  const base = { board, turn, castling, enPassant, halfmoveClock, fullmoveNumber };
  const key = positionKey(base);
  return {
    ...base,
    positionCounts: { [key]: 1 },
    history: [],
    lastMove: null,
  };
}

function findKing(board: Array<ChessPiece | null>, color: ChessColor): number {
  for (let i = 0; i < 64; i++) {
    const p = board[i];
    if (p && p.type === 'k' && p.color === color) return i;
  }
  return -1;
}

export function isSquareAttacked(
  board: Array<ChessPiece | null>,
  square: number,
  byColor: ChessColor
): boolean {
  const tr = Math.floor(square / 8);
  const tc = square % 8;

  // Pawns
  const pawnRow = byColor === 'w' ? tr + 1 : tr - 1;
  if (pawnRow >= 0 && pawnRow < 8) {
    for (const dc of [-1, 1]) {
      const pc = tc + dc;
      if (pc >= 0 && pc < 8) {
        const p = board[pawnRow * 8 + pc];
        if (p && p.color === byColor && p.type === 'p') return true;
      }
    }
  }

  // Knights
  const knightOffsets = [
    [-2, -1], [-2, 1], [-1, -2], [-1, 2],
    [1, -2], [1, 2], [2, -1], [2, 1],
  ];
  for (const [dr, dc] of knightOffsets) {
    const r = tr + dr;
    const c = tc + dc;
    if (r >= 0 && r < 8 && c >= 0 && c < 8) {
      const p = board[r * 8 + c];
      if (p && p.color === byColor && p.type === 'n') return true;
    }
  }

  // King
  for (let dr = -1; dr <= 1; dr++) {
    for (let dc = -1; dc <= 1; dc++) {
      if (dr === 0 && dc === 0) continue;
      const r = tr + dr;
      const c = tc + dc;
      if (r >= 0 && r < 8 && c >= 0 && c < 8) {
        const p = board[r * 8 + c];
        if (p && p.color === byColor && p.type === 'k') return true;
      }
    }
  }

  // Diagonal sliders (B, Q)
  for (const [dr, dc] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) {
    let r = tr + dr;
    let c = tc + dc;
    while (r >= 0 && r < 8 && c >= 0 && c < 8) {
      const p = board[r * 8 + c];
      if (p) {
        if (p.color === byColor && (p.type === 'b' || p.type === 'q')) return true;
        break;
      }
      r += dr;
      c += dc;
    }
  }

  // Orthogonal sliders (R, Q)
  for (const [dr, dc] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
    let r = tr + dr;
    let c = tc + dc;
    while (r >= 0 && r < 8 && c >= 0 && c < 8) {
      const p = board[r * 8 + c];
      if (p) {
        if (p.color === byColor && (p.type === 'r' || p.type === 'q')) return true;
        break;
      }
      r += dr;
      c += dc;
    }
  }

  return false;
}

export function isInCheck(board: Array<ChessPiece | null>, color: ChessColor): boolean {
  const k = findKing(board, color);
  if (k < 0) return false;
  return isSquareAttacked(board, k, oppositeColor(color));
}

function generatePseudoLegalMoves(state: ChessState): ChessMove[] {
  const moves: ChessMove[] = [];
  const { board, turn, castling, enPassant } = state;
  const opp = oppositeColor(turn);

  for (let idx = 0; idx < 64; idx++) {
    const piece = board[idx];
    if (!piece || piece.color !== turn) continue;
    const r = Math.floor(idx / 8);
    const c = idx % 8;

    if (piece.type === 'p') {
      const dir = turn === 'w' ? -1 : 1;
      const startRow = turn === 'w' ? 6 : 1;
      const promoRow = turn === 'w' ? 0 : 7;

      const oneR = r + dir;
      if (oneR >= 0 && oneR < 8) {
        const oneIdx = oneR * 8 + c;
        if (!board[oneIdx]) {
          if (oneR === promoRow) {
            for (const promo of ['q', 'r', 'b', 'n'] as const) {
              moves.push({ from: idx, to: oneIdx, promotion: promo });
            }
          } else {
            moves.push({ from: idx, to: oneIdx });
            if (r === startRow) {
              const twoIdx = (r + dir * 2) * 8 + c;
              if (!board[twoIdx]) {
                moves.push({ from: idx, to: twoIdx });
              }
            }
          }
        }

        // Captures
        for (const dc of [-1, 1]) {
          const nc = c + dc;
          if (nc < 0 || nc >= 8) continue;
          const capIdx = oneR * 8 + nc;
          const target = board[capIdx];
          if (target && target.color === opp) {
            if (oneR === promoRow) {
              for (const promo of ['q', 'r', 'b', 'n'] as const) {
                moves.push({ from: idx, to: capIdx, promotion: promo, isCapture: true });
              }
            } else {
              moves.push({ from: idx, to: capIdx, isCapture: true });
            }
          } else if (enPassant !== null && capIdx === enPassant) {
            moves.push({ from: idx, to: capIdx, isCapture: true, isEnPassant: true });
          }
        }
      }
    } else if (piece.type === 'n') {
      for (const [dr, dc] of [[-2, -1], [-2, 1], [-1, -2], [-1, 2], [1, -2], [1, 2], [2, -1], [2, 1]]) {
        const nr = r + dr;
        const nc = c + dc;
        if (nr < 0 || nr >= 8 || nc < 0 || nc >= 8) continue;
        const to = nr * 8 + nc;
        const target = board[to];
        if (!target || target.color === opp) {
          moves.push({ from: idx, to, isCapture: Boolean(target) });
        }
      }
    } else if (piece.type === 'b' || piece.type === 'r' || piece.type === 'q') {
      const dirs: Array<[number, number]> = [];
      if (piece.type !== 'r') dirs.push([-1, -1], [-1, 1], [1, -1], [1, 1]);
      if (piece.type !== 'b') dirs.push([-1, 0], [1, 0], [0, -1], [0, 1]);
      for (const [dr, dc] of dirs) {
        let nr = r + dr;
        let nc = c + dc;
        while (nr >= 0 && nr < 8 && nc >= 0 && nc < 8) {
          const to = nr * 8 + nc;
          const target = board[to];
          if (!target) {
            moves.push({ from: idx, to });
          } else {
            if (target.color === opp) {
              moves.push({ from: idx, to, isCapture: true });
            }
            break;
          }
          nr += dr;
          nc += dc;
        }
      }
    } else if (piece.type === 'k') {
      for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -1; dc <= 1; dc++) {
          if (dr === 0 && dc === 0) continue;
          const nr = r + dr;
          const nc = c + dc;
          if (nr < 0 || nr >= 8 || nc < 0 || nc >= 8) continue;
          const to = nr * 8 + nc;
          const target = board[to];
          if (!target || target.color === opp) {
            moves.push({ from: idx, to, isCapture: Boolean(target) });
          }
        }
      }
      // Castling
      if (turn === 'w' && idx === 60 && !isSquareAttacked(board, 60, 'b')) {
        if (castling.wk && !board[61] && !board[62] && board[63]?.type === 'r' && board[63]?.color === 'w' &&
          !isSquareAttacked(board, 61, 'b') && !isSquareAttacked(board, 62, 'b')) {
          moves.push({ from: 60, to: 62, isCastle: 'k' });
        }
        if (castling.wq && !board[59] && !board[58] && !board[57] && board[56]?.type === 'r' && board[56]?.color === 'w' &&
          !isSquareAttacked(board, 59, 'b') && !isSquareAttacked(board, 58, 'b')) {
          moves.push({ from: 60, to: 58, isCastle: 'q' });
        }
      } else if (turn === 'b' && idx === 4 && !isSquareAttacked(board, 4, 'w')) {
        if (castling.bk && !board[5] && !board[6] && board[7]?.type === 'r' && board[7]?.color === 'b' &&
          !isSquareAttacked(board, 5, 'w') && !isSquareAttacked(board, 6, 'w')) {
          moves.push({ from: 4, to: 6, isCastle: 'k' });
        }
        if (castling.bq && !board[3] && !board[2] && !board[1] && board[0]?.type === 'r' && board[0]?.color === 'b' &&
          !isSquareAttacked(board, 3, 'w') && !isSquareAttacked(board, 2, 'w')) {
          moves.push({ from: 4, to: 2, isCastle: 'q' });
        }
      }
    }
  }
  return moves;
}

function applyRawMove(state: ChessState, move: ChessMove): Array<ChessPiece | null> {
  const board = state.board.slice();
  const moving = board[move.from];
  if (!moving) return board;

  board[move.from] = null;
  if (move.isEnPassant) {
    const capSq = state.turn === 'w' ? move.to + 8 : move.to - 8;
    board[capSq] = null;
  }
  if (move.isCastle === 'k') {
    const rFrom = state.turn === 'w' ? 63 : 7;
    const rTo = state.turn === 'w' ? 61 : 5;
    board[rTo] = board[rFrom];
    board[rFrom] = null;
  } else if (move.isCastle === 'q') {
    const rFrom = state.turn === 'w' ? 56 : 0;
    const rTo = state.turn === 'w' ? 59 : 3;
    board[rTo] = board[rFrom];
    board[rFrom] = null;
  }

  board[move.to] = move.promotion ? { type: move.promotion, color: moving.color } : moving;
  return board;
}

export function getLegalMoves(state: ChessState, fromSquare?: number): ChessMove[] {
  const pseudo = generatePseudoLegalMoves(state);
  const legal: ChessMove[] = [];
  for (const m of pseudo) {
    if (fromSquare !== undefined && m.from !== fromSquare) continue;
    const nextBoard = applyRawMove(state, m);
    if (!isInCheck(nextBoard, state.turn)) {
      legal.push(m);
    }
  }
  return legal;
}

function formatSan(state: ChessState, move: ChessMove, allLegal: ChessMove[], nextState: ChessState): string {
  if (move.isCastle === 'k') {
    return appendCheckSuffix('O-O', nextState);
  }
  if (move.isCastle === 'q') {
    return appendCheckSuffix('O-O-O', nextState);
  }
  const piece = state.board[move.from];
  if (!piece) return '';
  let san = '';
  if (piece.type === 'p') {
    if (move.isCapture) {
      san += FILES[move.from % 8] + 'x';
    }
    san += indexToSquare(move.to);
    if (move.promotion) {
      san += '=' + move.promotion.toUpperCase();
    }
  } else {
    san += piece.type.toUpperCase();
    const ambig = allLegal.filter(
      (o) => o.from !== move.from && o.to === move.to && state.board[o.from]?.type === piece.type
    );
    if (ambig.length > 0) {
      const sameFile = ambig.some((o) => o.from % 8 === move.from % 8);
      const sameRank = ambig.some((o) => Math.floor(o.from / 8) === Math.floor(move.from / 8));
      if (!sameFile) san += FILES[move.from % 8];
      else if (!sameRank) san += RANKS[Math.floor(move.from / 8)];
      else san += indexToSquare(move.from);
    }
    if (move.isCapture) san += 'x';
    san += indexToSquare(move.to);
  }
  return appendCheckSuffix(san, nextState);
}

function appendCheckSuffix(san: string, nextState: ChessState): string {
  const status = getChessStatus(nextState);
  if (status === 'checkmate') return `${san}#`;
  if (status === 'check') return `${san}+`;
  return san;
}

export function applyChessMove(
  state: ChessState,
  from: number,
  to: number,
  promotion?: 'q' | 'r' | 'b' | 'n'
): { nextState: ChessState; move: ChessMove } | null {
  const allLegal = getLegalMoves(state);
  const match = allLegal.find(
    (m) => m.from === from && m.to === to && (!m.promotion || m.promotion === (promotion || 'q'))
  );
  if (!match) return null;

  const moving = state.board[match.from]!;
  const board = applyRawMove(state, match);
  const castling: ChessCastlingRights = { ...state.castling };

  if (moving.type === 'k') {
    if (moving.color === 'w') {
      castling.wk = false;
      castling.wq = false;
    } else {
      castling.bk = false;
      castling.bq = false;
    }
  }
  if (match.from === 63 || match.to === 63) castling.wk = false;
  if (match.from === 56 || match.to === 56) castling.wq = false;
  if (match.from === 7 || match.to === 7) castling.bk = false;
  if (match.from === 0 || match.to === 0) castling.bq = false;

  let enPassant: number | null = null;
  if (moving.type === 'p' && Math.abs(Math.floor(match.to / 8) - Math.floor(match.from / 8)) === 2) {
    enPassant = (match.from + match.to) / 2;
  }

  const nextTurn = oppositeColor(state.turn);
  const halfmoveClock =
    moving.type === 'p' || match.isCapture ? 0 : state.halfmoveClock + 1;
  const fullmoveNumber = state.turn === 'b' ? state.fullmoveNumber + 1 : state.fullmoveNumber;

  const base = { board, turn: nextTurn, castling, enPassant, halfmoveClock, fullmoveNumber };
  const key = positionKey(base);
  const positionCounts = { ...state.positionCounts, [key]: (state.positionCounts[key] || 0) + 1 };

  const draftNext: ChessState = {
    ...base,
    positionCounts,
    history: state.history,
    lastMove: { from: match.from, to: match.to },
  };
  const san = formatSan(state, match, allLegal, draftNext);
  const moveWithSan: ChessMove = { ...match, san };

  return {
    nextState: {
      ...draftNext,
      history: [...state.history, san],
    },
    move: moveWithSan,
  };
}

export function isInsufficientMaterial(board: Array<ChessPiece | null>): boolean {
  const minors: Array<{ type: ChessPieceType; color: ChessColor; sq: number }> = [];
  for (let i = 0; i < 64; i++) {
    const p = board[i];
    if (!p || p.type === 'k') continue;
    if (p.type === 'p' || p.type === 'r' || p.type === 'q') return false;
    minors.push({ type: p.type, color: p.color, sq: i });
  }
  if (minors.length <= 1) return true;
  if (minors.length === 2 && minors[0].type === 'b' && minors[1].type === 'b') {
    const sqColor = (sq: number) => (Math.floor(sq / 8) + (sq % 8)) % 2;
    return sqColor(minors[0].sq) === sqColor(minors[1].sq);
  }
  return false;
}

export function getChessStatus(state: ChessState): ChessGameStatus {
  const legal = getLegalMoves(state);
  const inCheck = isInCheck(state.board, state.turn);
  if (legal.length === 0) {
    return inCheck ? 'checkmate' : 'stalemate';
  }
  if (state.halfmoveClock >= 100) return 'draw_fifty';
  const key = positionKey(state);
  if ((state.positionCounts[key] || 0) >= 3) return 'draw_repetition';
  if (isInsufficientMaterial(state.board)) return 'draw_insufficient';
  return inCheck ? 'check' : 'playing';
}

// Piece-square tables (from White's perspective)
const PIECE_VALUES: Record<ChessPieceType, number> = {
  p: 100,
  n: 320,
  b: 330,
  r: 500,
  q: 900,
  k: 20000,
};

const PAWN_PST = [
  0,  0,  0,  0,  0,  0,  0,  0,
  50, 50, 50, 50, 50, 50, 50, 50,
  10, 10, 20, 30, 30, 20, 10, 10,
  5,  5, 10, 25, 25, 10,  5,  5,
  0,  0,  0, 20, 20,  0,  0,  0,
  5, -5,-10,  0,  0,-10, -5,  5,
  5, 10, 10,-20,-20, 10, 10,  5,
  0,  0,  0,  0,  0,  0,  0,  0,
];

const KNIGHT_PST = [
  -50,-40,-30,-30,-30,-30,-40,-50,
  -40,-20,  0,  0,  0,  0,-20,-40,
  -30,  0, 10, 15, 15, 10,  0,-30,
  -30,  5, 15, 20, 20, 15,  5,-30,
  -30,  0, 15, 20, 20, 15,  0,-30,
  -30,  5, 10, 15, 15, 10,  5,-30,
  -40,-20,  0,  5,  5,  0,-20,-40,
  -50,-40,-30,-30,-30,-30,-40,-50,
];

const BISHOP_PST = [
  -20,-10,-10,-10,-10,-10,-10,-20,
  -10,  0,  0,  0,  0,  0,  0,-10,
  -10,  0,  5, 10, 10,  5,  0,-10,
  -10,  5,  5, 10, 10,  5,  5,-10,
  -10,  0, 10, 10, 10, 10,  0,-10,
  -10, 10, 10, 10, 10, 10, 10,-10,
  -10,  5,  0,  0,  0,  0,  5,-10,
  -20,-10,-10,-10,-10,-10,-10,-20,
];

const CENTER_PST = [
  0, 0, 0, 0, 0, 0, 0, 0,
  5, 10, 10, 10, 10, 10, 10, 5,
  -5, 0, 0, 0, 0, 0, 0, -5,
  -5, 0, 0, 0, 0, 0, 0, -5,
  -5, 0, 0, 0, 0, 0, 0, -5,
  -5, 0, 0, 0, 0, 0, 0, -5,
  -5, 0, 0, 0, 0, 0, 0, -5,
  0, 0, 0, 5, 5, 0, 0, 0,
];

export function evaluateChessBoard(state: ChessState): number {
  let score = 0;
  for (let i = 0; i < 64; i++) {
    const p = state.board[i];
    if (!p) continue;
    const pstIdx = p.color === 'w' ? i : (7 - Math.floor(i / 8)) * 8 + (i % 8);
    let bonus = 0;
    if (p.type === 'p') bonus = PAWN_PST[pstIdx];
    else if (p.type === 'n') bonus = KNIGHT_PST[pstIdx];
    else if (p.type === 'b') bonus = BISHOP_PST[pstIdx];
    else if (p.type === 'r') bonus = CENTER_PST[pstIdx];
    const val = PIECE_VALUES[p.type] + bonus;
    score += p.color === 'w' ? val : -val;
  }
  return state.turn === 'w' ? score : -score;
}

function orderMoves(board: Array<ChessPiece | null>, moves: ChessMove[]): ChessMove[] {
  return moves.slice().sort((a, b) => {
    const scoreOf = (m: ChessMove) => {
      let s = 0;
      if (m.isCapture) {
        const victim = board[m.to];
        const attacker = board[m.from];
        s += 1000 + (victim ? PIECE_VALUES[victim.type] : 100) - (attacker ? PIECE_VALUES[attacker.type] / 10 : 0);
      }
      if (m.promotion) s += 800;
      if (m.isCastle) s += 60;
      return s;
    };
    return scoreOf(b) - scoreOf(a);
  });
}

function negamax(
  state: ChessState,
  depth: number,
  alpha: number,
  beta: number
): number {
  const legal = getLegalMoves(state);
  if (legal.length === 0) {
    if (isInCheck(state.board, state.turn)) {
      return -100000 - depth;
    }
    return 0;
  }
  if (depth === 0) return evaluateChessBoard(state);

  const ordered = orderMoves(state.board, legal);
  let best = -Infinity;
  for (const m of ordered) {
    const nextBoard = applyRawMove(state, m);
    const nextState: ChessState = {
      ...state,
      board: nextBoard,
      turn: oppositeColor(state.turn),
      enPassant:
        state.board[m.from]?.type === 'p' && Math.abs(Math.floor(m.to / 8) - Math.floor(m.from / 8)) === 2
          ? (m.from + m.to) / 2
          : null,
    };
    const val = -negamax(nextState, depth - 1, -beta, -alpha);
    if (val > best) best = val;
    if (val > alpha) alpha = val;
    if (alpha >= beta) break;
  }
  return best;
}

export function chooseChessAiMove(
  state: ChessState,
  difficulty: 'easy' | 'medium' | 'hard' | 'expert'
): ChessMove | null {
  const legal = getLegalMoves(state);
  if (legal.length === 0) return null;

  if (difficulty === 'easy') {
    const captures = legal.filter((m) => m.isCapture);
    if (captures.length > 0 && Math.random() < 0.45) {
      return captures[Math.floor(Math.random() * captures.length)];
    }
    return legal[Math.floor(Math.random() * legal.length)];
  }

  const depth = difficulty === 'medium' ? 1 : difficulty === 'hard' ? 2 : 3;
  const ordered = orderMoves(state.board, legal);
  let bestScore = -Infinity;
  const scored: Array<{ move: ChessMove; score: number }> = [];

  for (const m of ordered) {
    const applied = applyChessMove(state, m.from, m.to, m.promotion);
    if (!applied) continue;
    const score = -negamax(applied.nextState, depth - 1, -Infinity, Infinity);
    scored.push({ move: m, score });
    if (score > bestScore) bestScore = score;
  }

  const threshold = difficulty === 'medium' ? 60 : difficulty === 'hard' ? 10 : 0;
  const top = scored.filter((s) => s.score >= bestScore - threshold);
  return (top[Math.floor(Math.random() * top.length)] || scored[0]).move;
}

export function getMaterialAdvantage(board: Array<ChessPiece | null>): { white: number; black: number } {
  let white = 0;
  let black = 0;
  for (const p of board) {
    if (!p || p.type === 'k') continue;
    const v = Math.round(PIECE_VALUES[p.type] / 100);
    if (p.color === 'w') white += v;
    else black += v;
  }
  return { white, black };
}
