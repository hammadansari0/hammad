// Turn-based rules. Seats are 0 (host) and 1 (guest). The server uses them for
// friend games; a copy goes to the browser for games against the computer.
import { startPosition, legalMoves, makeMove, inCheck, positionKey, cannotMate } from './chess.js';

const LINES = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];

// Dots and Boxes: SIZE x SIZE boxes. Edges 0..19 are the horizontal ones, row by
// row (5 rows of 4); edges 20..39 the vertical ones (4 rows of 5).
export const SIZE = 4;
const HORIZONTAL = SIZE * (SIZE + 1);
export const EDGES = HORIZONTAL * 2;

export function boxEdges(box) {
  const row = Math.floor(box / SIZE);
  const col = box % SIZE;
  const top = row * SIZE + col;
  const left = HORIZONTAL + row * (SIZE + 1) + col;
  return [top, top + SIZE, left, left + 1];
}

const openCells = (cells) => cells.flatMap((c, i) => (c === null ? [i] : []));

// Connect Four: 7 columns, 6 rows, row 0 at the top. A move is a column.
export const COLUMNS = 7;
export const ROWS = 6;

// Every run of four squares on the board.
export const FOURS = [];
for (let row = 0; row < ROWS; row += 1) {
  for (let col = 0; col < COLUMNS; col += 1) {
    for (const [dr, dc] of [[0, 1], [1, 0], [1, 1], [1, -1]]) {
      const endRow = row + dr * 3;
      const endCol = col + dc * 3;
      if (endRow < ROWS && endCol >= 0 && endCol < COLUMNS) {
        FOURS.push([0, 1, 2, 3].map((i) => (row + dr * i) * COLUMNS + col + dc * i));
      }
    }
  }
}

// Reversi: the discs that a disc on `cell` would turn over.
export function flips(cells, cell, seat) {
  if (cells[cell] !== null) return [];
  const row = cell >> 3;
  const col = cell & 7;
  const turned = [];
  for (let dr = -1; dr <= 1; dr += 1) {
    for (let dc = -1; dc <= 1; dc += 1) {
      if (!dr && !dc) continue;
      const run = [];
      let r = row + dr;
      let c = col + dc;
      while (r >= 0 && r < 8 && c >= 0 && c < 8 && cells[r * 8 + c] === 1 - seat) {
        run.push(r * 8 + c);
        r += dr;
        c += dc;
      }
      if (run.length && r >= 0 && r < 8 && c >= 0 && c < 8 && cells[r * 8 + c] === seat) turned.push(...run);
    }
  }
  return turned;
}

export const reversiMoves = (cells, seat) => cells.flatMap((_, i) => (flips(cells, i, seat).length ? [i] : []));

const byCount = (mine, theirs) => (mine === theirs ? 'draw' : mine > theirs ? 0 : 1);

export const GAMES = {
  tictactoe: {
    start: () => ({ cells: Array(9).fill(null) }),
    moves: (match) => openCells(match.board.cells),
    // Returns false for a move that isn't allowed.
    play(match, cell) {
      const { board } = match;
      if (!Number.isInteger(cell) || cell < 0 || cell > 8 || board.cells[cell] !== null) return false;
      board.cells[cell] = match.turn;
      const line = LINES.find((l) => l.every((i) => board.cells[i] === match.turn));
      if (line) {
        match.winner = match.turn;
        board.line = line;
      } else if (board.cells.every((c) => c !== null)) match.winner = 'draw';
      else match.turn = 1 - match.turn;
      return true;
    },
  },
  dots: {
    start: () => ({ edges: Array(EDGES).fill(null), boxes: Array(SIZE * SIZE).fill(null) }),
    moves: (match) => openCells(match.board.edges),
    play(match, edge) {
      const { board } = match;
      if (!Number.isInteger(edge) || edge < 0 || edge >= EDGES || board.edges[edge] !== null) return false;
      board.edges[edge] = match.turn;
      let closed = 0;
      board.boxes.forEach((owner, box) => {
        if (owner === null && boxEdges(box).every((e) => board.edges[e] !== null)) {
          board.boxes[box] = match.turn;
          closed += 1;
        }
      });
      if (board.boxes.every((o) => o !== null)) {
        const mine = board.boxes.filter((o) => o === 0).length;
        match.winner = byCount(mine, board.boxes.length - mine);
      } else if (!closed) match.turn = 1 - match.turn; // Closing a box earns another turn.
      return true;
    },
  },
  connect4: {
    start: () => ({ cells: Array(COLUMNS * ROWS).fill(null) }),
    moves: (match) => [...Array(COLUMNS).keys()].filter((col) => match.board.cells[col] === null),
    play(match, col) {
      const { board } = match;
      if (!Number.isInteger(col) || col < 0 || col >= COLUMNS || board.cells[col] !== null) return false;
      let cell = (ROWS - 1) * COLUMNS + col;
      while (board.cells[cell] !== null) cell -= COLUMNS;
      board.cells[cell] = match.turn;
      board.last = cell;
      const line = FOURS.find((f) => f.includes(cell) && f.every((i) => board.cells[i] === match.turn));
      if (line) {
        match.winner = match.turn;
        board.line = line;
      } else if (board.cells.every((c) => c !== null)) match.winner = 'draw';
      else match.turn = 1 - match.turn;
      return true;
    },
  },
  reversi: {
    start(starter) {
      const cells = Array(64).fill(null);
      cells[28] = cells[35] = starter;
      cells[27] = cells[36] = 1 - starter;
      return { cells };
    },
    moves: (match) => reversiMoves(match.board.cells, match.turn),
    play(match, cell) {
      const { board } = match;
      if (!Number.isInteger(cell) || cell < 0 || cell > 63) return false;
      const turned = flips(board.cells, cell, match.turn);
      if (!turned.length) return false;
      for (const i of [cell, ...turned]) board.cells[i] = match.turn;
      board.last = cell;
      board.passed = null;
      // A player with no move is skipped; when neither has one, discs are counted.
      if (reversiMoves(board.cells, 1 - match.turn).length) match.turn = 1 - match.turn;
      else if (reversiMoves(board.cells, match.turn).length) board.passed = 1 - match.turn;
      else match.winner = byCount(board.cells.filter((c) => c === 0).length, board.cells.filter((c) => c === 1).length);
      return true;
    },
  },
  chess: {
    // The seat that starts plays white.
    start() {
      const position = startPosition();
      return { ...position, seen: [positionKey(position)], last: null, reason: null, check: false };
    },
    moves: (match) => legalMoves(match.board),
    play(match, move) {
      const { board } = match;
      const wanted = legalMoves(board).find((m) => m.from === move?.from && m.to === move?.to && (!m.promo || m.promo === (move.promo ?? 'q')));
      if (!wanted) return false;
      const next = makeMove(board, wanted);
      Object.assign(board, next, { last: { from: wanted.from, to: wanted.to }, check: inCheck(next) });
      // Positions before a capture or pawn move can never come back.
      if (next.half === 0) board.seen = [];
      const key = positionKey(next);
      board.seen.push(key);

      const stuck = !legalMoves(next).length;
      if (stuck && board.check) {
        match.winner = match.turn;
        board.reason = 'checkmate';
        return true;
      }
      if (stuck) board.reason = 'stalemate';
      else if (cannotMate(next.squares)) board.reason = 'not enough pieces to mate';
      else if (next.half >= 100) board.reason = '50 moves without a capture or pawn move';
      else if (board.seen.filter((k) => k === key).length >= 3) board.reason = 'the same position three times';
      if (board.reason) match.winner = 'draw';
      else match.turn = 1 - match.turn;
      return true;
    },
  },
};

export function newMatch(game, starter) {
  return { board: GAMES[game].start(starter), turn: starter, starter, winner: null };
}
