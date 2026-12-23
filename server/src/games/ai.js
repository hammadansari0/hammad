// The computer opponent. It runs in a web worker in the player's browser, so it
// costs the server nothing.
import { GAMES, FOURS, SIZE, EDGES, COLUMNS, boxEdges, flips, reversiMoves } from './rules.js';
import { pseudoMoves, makeMove, inCheck, legalMoves, positionKey } from './chess.js';

const WIN = 1e6;
const pick = (list) => list[Math.floor(Math.random() * list.length)];
const shuffle = (list) => list.map((v) => [Math.random(), v]).sort((a, b) => a[0] - b[0]).map(([, v]) => v);

class OutOfTime extends Error {}

// Searches one move deeper each round until the depth or the time runs out, and
// answers with the best move of the last full round.
function deepen(moves, score, { depth, ms }) {
  const deadline = Date.now() + ms;
  let ordered = shuffle(moves);
  for (let d = 1; d <= depth; d += 1) {
    const results = [];
    let alpha = -Infinity;
    try {
      for (const move of ordered) {
        const value = score(move, d, alpha, d === 1 ? Infinity : deadline);
        results.push([value, move]);
        alpha = Math.max(alpha, value);
      }
    } catch (err) {
      if (!(err instanceof OutOfTime)) throw err;
      break;
    }
    ordered = results.sort((a, b) => b[0] - a[0]).map(([, move]) => move);
    if (alpha >= WIN || alpha <= -WIN || Date.now() > deadline) break;
  }
  return ordered[0];
}

const check = (deadline) => {
  if (Date.now() > deadline) throw new OutOfTime();
};

/* Tic-Tac-Toe: small enough to play perfectly. */

function tictactoeValue(match, seat) {
  if (match.winner !== null) return match.winner === 'draw' ? 0 : match.winner === seat ? 10 : -10;
  const values = GAMES.tictactoe.moves(match).map((move) => {
    const next = structuredClone(match);
    GAMES.tictactoe.play(next, move);
    return tictactoeValue(next, seat) * 0.9; // Win soon, lose late.
  });
  return match.turn === seat ? Math.max(...values) : Math.min(...values);
}

function tictactoe(match, level) {
  const moves = GAMES.tictactoe.moves(match);
  if (level === 'easy' || (level === 'medium' && Math.random() < 0.3)) return pick(moves);
  return shuffle(moves)
    .map((move) => {
      const next = structuredClone(match);
      GAMES.tictactoe.play(next, move);
      return [tictactoeValue(next, match.turn), move];
    })
    .sort((a, b) => b[0] - a[0])[0][1];
}

/* Connect Four */

const WEIGHT = [0, 1, 8, 60];

function fourScore(cells, seat) {
  let score = 0;
  for (const four of FOURS) {
    let mine = 0;
    let theirs = 0;
    for (const i of four) {
      if (cells[i] === seat) mine += 1;
      else if (cells[i] !== null) theirs += 1;
    }
    if (!theirs) score += mine === 4 ? WIN : WEIGHT[mine];
    else if (!mine) score -= theirs === 4 ? WIN : WEIGHT[theirs] * 1.2;
  }
  return score;
}

const CENTRE_FIRST = [3, 2, 4, 1, 5, 0, 6];

function drop(cells, col, seat) {
  let cell = cells.length - COLUMNS + col;
  while (cells[cell] !== null) cell -= COLUMNS;
  cells[cell] = seat;
  return cell;
}

const wins = (cells, cell, seat) => FOURS.some((f) => f.includes(cell) && f.every((i) => cells[i] === seat));

function fourSearch(cells, seat, depth, alpha, beta, deadline) {
  const moves = CENTRE_FIRST.filter((col) => cells[col] === null);
  if (!moves.length) return 0;
  if (depth === 0) return fourScore(cells, seat);
  check(deadline);
  let best = -Infinity;
  for (const col of moves) {
    const cell = drop(cells, col, seat);
    const value = wins(cells, cell, seat) ? WIN + depth : -fourSearch(cells, 1 - seat, depth - 1, -beta, -alpha, deadline);
    cells[cell] = null;
    best = Math.max(best, value);
    alpha = Math.max(alpha, value);
    if (alpha >= beta) break;
  }
  return best;
}

function connect4(match, level) {
  const cells = match.board.cells.slice();
  const seat = match.turn;
  const moves = GAMES.connect4.moves(match);
  if (level === 'easy' && Math.random() < 0.4) return pick(moves);
  const limits = { easy: { depth: 2, ms: 300 }, medium: { depth: 4, ms: 800 }, hard: { depth: 14, ms: 1500 } }[level];
  return deepen(
    moves,
    (col, depth, alpha, deadline) => {
      const cell = drop(cells, col, seat);
      try {
        return wins(cells, cell, seat) ? WIN + depth : -fourSearch(cells, 1 - seat, depth - 1, -Infinity, -alpha, deadline);
      } finally {
        cells[cell] = null;
      }
    },
    limits
  );
}

/* Reversi */

// Corners can never be turned back; the squares next to them give them away.
const SQUARE = [
  [100, -20, 10, 5, 5, 10, -20, 100],
  [-20, -50, -2, -2, -2, -2, -50, -20],
  [10, -2, 5, 1, 1, 5, -2, 10],
  [5, -2, 1, 0, 0, 1, -2, 5],
].flatMap((row) => row);
const SQUARES = [...SQUARE, ...[24, 16, 8, 0].flatMap((start) => SQUARE.slice(start, start + 8))];

const countDiscs = (cells, seat) => cells.reduce((n, c) => n + (c === seat ? 1 : c === null ? 0 : -1), 0);

function reversiScore(cells, seat) {
  let score = 0;
  for (let i = 0; i < 64; i += 1) if (cells[i] !== null) score += cells[i] === seat ? SQUARES[i] : -SQUARES[i];
  return score + 8 * (reversiMoves(cells, seat).length - reversiMoves(cells, 1 - seat).length);
}

function turnOver(cells, move, seat) {
  const next = cells.slice();
  for (const i of [move, ...flips(cells, move, seat)]) next[i] = seat;
  return next;
}

function reversiSearch(cells, seat, depth, alpha, beta, deadline) {
  const moves = reversiMoves(cells, seat);
  if (!moves.length) {
    // Nobody can move: the game is decided by the discs.
    if (!reversiMoves(cells, 1 - seat).length) return countDiscs(cells, seat) * 1000;
    return -reversiSearch(cells, 1 - seat, depth, -beta, -alpha, deadline);
  }
  if (depth === 0) return reversiScore(cells, seat);
  check(deadline);
  moves.sort((a, b) => SQUARES[b] - SQUARES[a]);
  let best = -Infinity;
  for (const move of moves) {
    const value = -reversiSearch(turnOver(cells, move, seat), 1 - seat, depth - 1, -beta, -alpha, deadline);
    best = Math.max(best, value);
    alpha = Math.max(alpha, value);
    if (alpha >= beta) break;
  }
  return best;
}

function reversi(match, level) {
  const { cells } = match.board;
  const seat = match.turn;
  const moves = GAMES.reversi.moves(match);
  if (level === 'easy' && Math.random() < 0.5) return pick(moves);
  const empty = cells.filter((c) => c === null).length;
  const limits = {
    easy: { depth: 1, ms: 200 },
    medium: { depth: 3, ms: 800 },
    // Near the end the whole game can be searched.
    hard: { depth: empty <= 11 ? empty : 8, ms: 2000 },
  }[level];
  return deepen(moves, (move, depth, alpha, deadline) => -reversiSearch(turnOver(cells, move, seat), 1 - seat, depth - 1, -Infinity, -alpha, deadline), limits);
}

/* Dots and Boxes */

const BOXES = [...Array(SIZE * SIZE).keys()].map(boxEdges);
const BOXES_OF = [...Array(EDGES).keys()].map((e) => BOXES.filter((edges) => edges.includes(e)));

const sides = (drawn, edges) => edges.reduce((n, e) => n + (drawn[e] ? 1 : 0), 0);
const closes = (drawn, edge) => BOXES_OF[edge].filter((edges) => sides(drawn, edges) === 3).length;
const isSafe = (drawn, edge) => BOXES_OF[edge].every((edges) => sides(drawn, edges) < 2);

// How many boxes the opponent can take straight away after this line.
function givenAway(drawn, edge) {
  const board = drawn.slice();
  board[edge] = true;
  let taken = 0;
  for (;;) {
    const next = board.findIndex((d, e) => !d && closes(board, e));
    if (next < 0) return taken;
    taken += closes(board, next);
    board[next] = true;
  }
}

// With few lines left, every order of them is tried. The answer is how many more
// boxes the player to move gets than the other one.
function solve(drawn, open, mask, memo) {
  if (memo.has(mask)) return memo.get(mask);
  let best = mask ? -Infinity : 0;
  for (let i = 0; i < open.length; i += 1) {
    if (!(mask & (1 << i))) continue;
    const edge = open[i];
    const got = closes(drawn, edge);
    drawn[edge] = true;
    const rest = solve(drawn, open, mask & ~(1 << i), memo);
    drawn[edge] = false;
    best = Math.max(best, got ? got + rest : -rest);
  }
  memo.set(mask, best);
  return best;
}

function dots(match, level) {
  const drawn = match.board.edges.map((o) => o !== null);
  const open = GAMES.dots.moves(match);
  const capture = open.filter((e) => closes(drawn, e));
  const safe = open.filter((e) => !closes(drawn, e) && isSafe(drawn, e));

  if (level === 'easy') return capture.length && Math.random() < 0.7 ? pick(capture) : pick(open);

  if (level === 'hard' && open.length <= 16) {
    const memo = new Map();
    const all = (1 << open.length) - 1;
    return shuffle(open.map((_, i) => i))
      .map((i) => {
        const edge = open[i];
        const got = closes(drawn, edge);
        drawn[edge] = true;
        const rest = solve(drawn, open, all & ~(1 << i), memo);
        drawn[edge] = false;
        return [got ? got + rest : -rest, edge];
      })
      .sort((a, b) => b[0] - a[0])[0][1];
  }

  if (capture.length) return pick(capture);
  if (safe.length) return pick(safe);
  return shuffle(open).map((e) => [givenAway(drawn, e), e]).sort((a, b) => a[0] - b[0])[0][1];
}

/* Chess */

const VALUE = { p: 100, n: 320, b: 330, r: 500, q: 900, k: 0 };

// A small bonus for where a piece stands.
function placing(type, row, col, endgame) {
  // row 0 is the far side, seen by the piece's owner.
  const centre = 3.5 - Math.max(Math.abs(row - 3.5), Math.abs(col - 3.5));
  if (type === 'p') return (6 - row) * (endgame ? 12 : 5) + (col === 3 || col === 4 ? (6 - row) * 4 : 0);
  if (type === 'n') return centre * 14 - 20;
  if (type === 'b') return centre * 8 - 8;
  if (type === 'r') return row === 1 ? 20 : col === 3 || col === 4 ? 8 : 0;
  if (type === 'q') return centre * 4;
  // The king hides until the pieces are gone, then heads for the middle.
  return endgame ? centre * 16 : (row === 7 ? 20 : row === 6 ? 0 : -40) + (col <= 2 || col >= 6 ? 20 : 0);
}

// Seen from the side to move.
function chessScore({ squares, turn }) {
  let heavy = 0;
  for (const piece of squares) if (piece && !'pPkK'.includes(piece)) heavy += VALUE[piece.toLowerCase()];
  const endgame = heavy <= 2600;
  let score = 0;
  for (let i = 0; i < 64; i += 1) {
    const piece = squares[i];
    if (!piece) continue;
    const type = piece.toLowerCase();
    const white = piece !== type;
    const row = white ? i >> 3 : 7 - (i >> 3);
    const value = VALUE[type] + placing(type, row, i & 7, endgame);
    score += white === (turn === 'w') ? value : -value;
  }
  return score;
}

// Best captures first, so that the search can skip more of the rest.
function inOrder(position, moves) {
  const { squares } = position;
  const rank = (m) => (squares[m.to] ? 10 * VALUE[squares[m.to].toLowerCase()] - VALUE[squares[m.from].toLowerCase()] / 10 + 10000 : 0) + (m.promo === 'q' ? 9000 : 0);
  return moves.sort((a, b) => rank(b) - rank(a));
}

// Follows captures to the end, so a piece is never judged mid-exchange.
function quiet(position, alpha, beta, deadline) {
  const stand = chessScore(position);
  if (stand >= beta) return stand;
  alpha = Math.max(alpha, stand);
  check(deadline);
  const captures = pseudoMoves(position).filter((m) => position.squares[m.to] || m.promo === 'q');
  let best = stand;
  for (const move of inOrder(position, captures)) {
    const next = makeMove(position, move);
    if (inCheck(next, position.turn)) continue;
    const value = -quiet(next, -beta, -alpha, deadline);
    best = Math.max(best, value);
    alpha = Math.max(alpha, value);
    if (alpha >= beta) break;
  }
  return best;
}

function chessSearch(position, depth, alpha, beta, ply, deadline) {
  if (position.half >= 100) return 0;
  const checked = inCheck(position);
  if (checked && ply < 8) depth += 1; // Look further while the king is attacked.
  if (depth <= 0) return quiet(position, alpha, beta, deadline);
  check(deadline);
  let best = -Infinity;
  for (const move of inOrder(position, pseudoMoves(position))) {
    const next = makeMove(position, move);
    if (inCheck(next, position.turn)) continue;
    const value = -chessSearch(next, depth - 1, -beta, -alpha, ply + 1, deadline);
    best = Math.max(best, value);
    alpha = Math.max(alpha, value);
    if (alpha >= beta) break;
  }
  if (best === -Infinity) return checked ? -WIN - 100 + ply : 0; // Mate or stalemate.
  return best;
}

function chess(match, level) {
  const position = match.board;
  const moves = legalMoves(position);
  if (level === 'easy' && Math.random() < 0.35) return pick(moves);
  const limits = { easy: { depth: 1, ms: 300 }, medium: { depth: 3, ms: 1200 }, hard: { depth: 8, ms: 3000 } }[level];
  return deepen(
    moves,
    (move, depth, alpha, deadline) => {
      const next = makeMove(position, move);
      // Going back to an earlier position heads for a draw.
      if (position.seen.includes(positionKey(next))) return 0;
      return -chessSearch(next, depth - 1, -Infinity, -alpha, 1, deadline);
    },
    limits
  );
}

const PLAYERS = { tictactoe, dots, connect4, reversi, chess };

export function chooseMove(game, match, level = 'medium') {
  return PLAYERS[game](match, level);
}
