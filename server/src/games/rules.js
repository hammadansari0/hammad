// Turn-based rules for the two games. Seats are 0 (host) and 1 (guest).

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

export const GAMES = {
  tictactoe: {
    start: () => ({ cells: Array(9).fill(null) }),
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
        const theirs = board.boxes.length - mine;
        match.winner = mine === theirs ? 'draw' : mine > theirs ? 0 : 1;
      } else if (!closed) match.turn = 1 - match.turn; // Closing a box earns another turn.
      return true;
    },
  },
};

export function newMatch(game, starter) {
  return { board: GAMES[game].start(), turn: starter, starter, winner: null };
}
