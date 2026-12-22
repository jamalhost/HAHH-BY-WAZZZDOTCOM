import assert from 'node:assert/strict';
import test from 'node:test';
import {
  applyChessMove,
  chooseChessAiMove,
  createInitialChessState,
  getChessStatus,
  getLegalMoves,
  parseFen,
  squareToIndex,
  stateToFen,
} from './chessEngine';
import {
  applyCheckerMove,
  checkAllShipsSunk,
  checkCheckersWinner,
  checkConnectWinner,
  checkXoWinner,
  chooseBattleshipAiShot,
  chooseConnectAiCol,
  chooseXoAiMove,
  createCheckersBoard,
  createConnectBoard,
  dropConnectDisc,
  generateRandomFleet,
  getCheckerMoves,
} from './boardEngines';
import {
  createInitial2048,
  generateMaze,
  generateSudoku,
  generateWordSearch,
  isGameOver2048,
  isSudokuCompleteAndValid,
  move2048,
  populateMines,
  revealMineCell,
  scrambleWord,
} from './puzzleEngines';
import { computeEloDelta } from '../registry';

test('Chess engine generates 20 initial legal moves and plays Scholar Mate accurately', () => {
  let state = createInitialChessState();
  assert.equal(getLegalMoves(state).length, 20);

  const play = (fromSq: string, toSq: string) => {
    const res = applyChessMove(state, squareToIndex(fromSq), squareToIndex(toSq));
    assert.ok(res, `Expected legal move ${fromSq}->${toSq}`);
    state = res.nextState;
    return res.move;
  };

  play('e2', 'e4');
  play('e7', 'e5');
  play('f1', 'c4');
  play('b8', 'c6');
  play('d1', 'h5');
  play('g8', 'f6');
  const mate = play('h5', 'f7');

  assert.equal(getChessStatus(state), 'checkmate');
  assert.ok(mate.san?.endsWith('#'), `Expected checkmate SAN, got ${mate.san}`);
});

test('Chess engine supports castling, en passant, promotion, stalemate, and legal AI', () => {
  // Castling kingside
  let castleState = parseFen('r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1');
  const castleRes = applyChessMove(castleState, squareToIndex('e1'), squareToIndex('g1'));
  assert.ok(castleRes);
  assert.equal(castleRes.move.san, 'O-O');
  assert.equal(castleRes.nextState.board[squareToIndex('f1')]?.type, 'r');

  // En passant
  const epState = parseFen('4k3/8/8/3pP3/8/8/8/4K3 w - d6 0 1');
  const epRes = applyChessMove(epState, squareToIndex('e5'), squareToIndex('d6'));
  assert.ok(epRes);
  assert.equal(epRes.move.isEnPassant, true);
  assert.equal(epRes.nextState.board[squareToIndex('d5')], null);

  // Pawn promotion
  const promoState = parseFen('7k/P7/8/8/8/8/8/4K3 w - - 0 1');
  const promoRes = applyChessMove(promoState, squareToIndex('a7'), squareToIndex('a8'), 'q');
  assert.ok(promoRes);
  assert.equal(promoRes.nextState.board[squareToIndex('a8')]?.type, 'q');

  // Stalemate
  const staleState = parseFen('7k/5Q2/6K1/8/8/8/8/8 b - - 0 1');
  assert.equal(getChessStatus(staleState), 'stalemate');

  // Threefold repetition
  let repState = createInitialChessState();
  const seq: Array<[string, string]> = [
    ['g1', 'f3'], ['g8', 'f6'], ['f3', 'g1'], ['f6', 'g8'],
    ['g1', 'f3'], ['g8', 'f6'], ['f3', 'g1'], ['f6', 'g8'],
  ];
  for (const [f, t] of seq) {
    repState = applyChessMove(repState, squareToIndex(f), squareToIndex(t))!.nextState;
  }
  assert.equal(getChessStatus(repState), 'draw_repetition');

  // AI returns legal move
  const aiState = createInitialChessState();
  const aiMove = chooseChessAiMove(aiState, 'medium');
  assert.ok(aiMove);
  assert.ok(applyChessMove(aiState, aiMove.from, aiMove.to, aiMove.promotion));

  // FEN roundtrip
  assert.ok(stateToFen(aiState).startsWith('rnbqkbnr/pppppppp/'));
});

test('XO, Connect Four, Checkers, and Battleship engines validate rules & winners', () => {
  // XO 3x3 & 5x5
  assert.equal(checkXoWinner(['X', 'X', 'X', '', '', '', '', '', ''], 3).winner, 'X');
  assert.equal(checkXoWinner(['O', 'X', 'O', 'X', 'O', 'X', 'X', 'O', 'X'], 3).winner, 'draw');
  const xoAi = chooseXoAiMove(['X', 'X', '', '', 'O', '', '', '', ''], 3, 'O', 'hard');
  assert.equal(xoAi, 2); // Must block X win

  const b5 = Array(25).fill('');
  for (let i = 0; i < 5; i++) b5[i] = 'O';
  assert.equal(checkXoWinner(b5, 5).winner, 'O');

  // Connect Four
  let cBoard = createConnectBoard();
  for (let i = 0; i < 4; i++) {
    cBoard = dropConnectDisc(cBoard, i, 1)!.board;
  }
  assert.equal(checkConnectWinner(cBoard).winner, 1);
  const cAiCol = chooseConnectAiCol(createConnectBoard(), 2, 'medium');
  assert.ok(cAiCol >= 0 && cAiCol < 7);

  // Checkers mandatory capture & winner
  const chkBoard = createCheckersBoard();
  assert.equal(getCheckerMoves(chkBoard, 1).length, 7);
  const jumpBoard = Array(64).fill(0) as typeof chkBoard;
  jumpBoard[4 * 8 + 3] = 1;
  jumpBoard[3 * 8 + 4] = 2;
  const moves = getCheckerMoves(jumpBoard, 1);
  assert.equal(moves.length, 1);
  assert.equal(moves[0].capture, 3 * 8 + 4);
  const afterJump = applyCheckerMove(jumpBoard, moves[0]);
  assert.equal(checkCheckersWinner(afterJump.board, 2), 1);

  // Battleship
  const fleet = generateRandomFleet();
  assert.equal(fleet.length, 5);
  const allCells = fleet.flatMap((s) => s.cells);
  assert.equal(checkAllShipsSunk(fleet, allCells), true);
  const shot = chooseBattleshipAiShot([0, 1], [1]);
  assert.ok(shot >= 0 && shot < 64 && shot !== 0 && shot !== 1);
});

test('Sudoku, Minesweeper, 2048, Maze, Word, and Elo helpers work accurately', () => {
  const { puzzle, solution } = generateSudoku('easy');
  assert.equal(puzzle.length, 81);
  assert.equal(isSudokuCompleteAndValid(solution), true);
  assert.equal(isSudokuCompleteAndValid(puzzle), false);

  const mines = populateMines(8, 8, 10, 0);
  const res = revealMineCell(mines, 8, 8, 0);
  assert.equal(res.hitMine, false);
  assert.equal(res.board[0].revealed, true);

  const b2048 = createInitial2048();
  assert.equal(b2048.filter((v) => v > 0).length, 2);
  assert.equal(isGameOver2048(b2048), false);
  const moved = move2048([2, 2, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], 'left');
  assert.equal(moved.moved, true);
  assert.equal(moved.gained, 4);

  const maze = generateMaze(7, 7);
  assert.equal(maze.cells.length, 49);
  assert.equal(maze.goal, 48);

  const sc = scrambleWord('KOMODO');
  assert.equal(sc.length, 6);
  const ws = generateWordSearch(['KUCING', 'BUKU', 'ROKET'], 9);
  assert.equal(ws.grid.length, 81);
  assert.ok(ws.placedWords.length >= 2);

  assert.ok(computeEloDelta(1200, 1200, 1) > 0);
  assert.ok(computeEloDelta(1200, 1200, 0) < 0);
  assert.equal(computeEloDelta(1200, 1200, 0.5), 0);
});
