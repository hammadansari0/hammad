// Chess rules. Used by the server for friend games and by the browser for games
// against the computer.
//
// A position: squares is 64 strings ('' or a piece letter, capitals are white),
// index 0 is a8 and 63 is h1; turn is 'w' or 'b'; castle holds the rights left
// ('KQkq'); ep is the square a pawn may capture "in passing", or -1.

const BACK = 'rnbqkbnr';

export function startPosition() {
  const squares = [
    ...BACK,
    ...'p'.repeat(8),
    ...Array(32).fill(''),
    ...'P'.repeat(8),
    ...BACK.toUpperCase(),
  ];
  return { squares, turn: 'w', castle: 'KQkq', ep: -1, half: 0 };
}

export const colorOf = (piece) => (piece === '' ? null : piece === piece.toUpperCase() ? 'w' : 'b');
const other = (color) => (color === 'w' ? 'b' : 'w');

const KNIGHT = [[-2, -1], [-2, 1], [-1, -2], [-1, 2], [1, -2], [1, 2], [2, -1], [2, 1]];
const DIAGONAL = [[-1, -1], [-1, 1], [1, -1], [1, 1]];
const STRAIGHT = [[-1, 0], [1, 0], [0, -1], [0, 1]];
const AROUND = [...DIAGONAL, ...STRAIGHT];

const onBoard = (row, col) => row >= 0 && row < 8 && col >= 0 && col < 8;

export function isAttacked(squares, square, by) {
  const row = square >> 3;
  const col = square & 7;
  const is = (r, c, types) => {
    if (!onBoard(r, c)) return false;
    const piece = squares[r * 8 + c];
    return piece !== '' && colorOf(piece) === by && types.includes(piece.toLowerCase());
  };
  // A white pawn attacks upwards, so it sits one row below its target.
  const pawnRow = row + (by === 'w' ? 1 : -1);
  if (is(pawnRow, col - 1, 'p') || is(pawnRow, col + 1, 'p')) return true;
  if (KNIGHT.some(([r, c]) => is(row + r, col + c, 'n'))) return true;
  if (AROUND.some(([r, c]) => is(row + r, col + c, 'k'))) return true;
  for (const [directions, types] of [[DIAGONAL, 'bq'], [STRAIGHT, 'rq']]) {
    for (const [dr, dc] of directions) {
      for (let r = row + dr, c = col + dc; onBoard(r, c); r += dr, c += dc) {
        if (squares[r * 8 + c] === '') continue;
        if (is(r, c, types)) return true;
        break;
      }
    }
  }
  return false;
}

export function inCheck(position, color = position.turn) {
  const king = position.squares.indexOf(color === 'w' ? 'K' : 'k');
  return isAttacked(position.squares, king, other(color));
}

// Every move by the piece rules, including ones that leave the king in check.
export function pseudoMoves(position) {
  const { squares, turn, castle, ep } = position;
  const moves = [];
  for (let from = 0; from < 64; from += 1) {
    const piece = squares[from];
    if (piece === '' || colorOf(piece) !== turn) continue;
    const row = from >> 3;
    const col = from & 7;
    const type = piece.toLowerCase();
    const add = (to) => moves.push({ from, to });
    const free = (r, c) => onBoard(r, c) && colorOf(squares[r * 8 + c]) !== turn;

    if (type === 'p') {
      const step = turn === 'w' ? -1 : 1;
      const next = row + step;
      const push = (to) => {
        if (next === 0 || next === 7) for (const promo of 'qrbn') moves.push({ from, to, promo });
        else add(to);
      };
      if (squares[next * 8 + col] === '') {
        push(next * 8 + col);
        if (row === (turn === 'w' ? 6 : 1) && squares[(next + step) * 8 + col] === '') add((next + step) * 8 + col);
      }
      for (const c of [col - 1, col + 1]) {
        if (!onBoard(next, c)) continue;
        const to = next * 8 + c;
        if (colorOf(squares[to]) === other(turn) || to === ep) push(to);
      }
    } else if (type === 'n' || type === 'k') {
      for (const [dr, dc] of type === 'n' ? KNIGHT : AROUND) if (free(row + dr, col + dc)) add((row + dr) * 8 + col + dc);
    } else {
      const directions = type === 'b' ? DIAGONAL : type === 'r' ? STRAIGHT : AROUND;
      for (const [dr, dc] of directions) {
        for (let r = row + dr, c = col + dc; free(r, c); r += dr, c += dc) {
          add(r * 8 + c);
          if (squares[r * 8 + c] !== '') break;
        }
      }
    }

    if (type === 'k' && from === (turn === 'w' ? 60 : 4) && !inCheck(position)) {
      const [short, long] = turn === 'w' ? ['K', 'Q'] : ['k', 'q'];
      const rook = turn === 'w' ? 'R' : 'r';
      const safe = (square) => !isAttacked(squares, square, other(turn));
      // The king may not pass through an attacked square; where it lands is
      // checked like any other move.
      if (castle.includes(short) && squares[from + 3] === rook && !squares[from + 1] && !squares[from + 2] && safe(from + 1)) add(from + 2);
      if (castle.includes(long) && squares[from - 4] === rook && !squares[from - 1] && !squares[from - 2] && !squares[from - 3] && safe(from - 1)) add(from - 2);
    }
  }
  return moves;
}

const RIGHTS = { 0: 'q', 4: 'kq', 7: 'k', 56: 'Q', 60: 'KQ', 63: 'K' };

// The position after a move from pseudoMoves. The given one is not changed.
export function makeMove(position, { from, to, promo }) {
  const squares = position.squares.slice();
  const { turn } = position;
  const piece = squares[from];
  const type = piece.toLowerCase();
  const captured = squares[to];
  squares[to] = piece;
  squares[from] = '';
  if (type === 'p') {
    if (to === position.ep) squares[to + (turn === 'w' ? 8 : -8)] = '';
    if (promo) squares[to] = turn === 'w' ? promo.toUpperCase() : promo;
  }
  if (type === 'k' && Math.abs(to - from) === 2) {
    const [rookFrom, rookTo] = to > from ? [from + 3, from + 1] : [from - 4, from - 1];
    squares[rookTo] = squares[rookFrom];
    squares[rookFrom] = '';
  }
  let castle = position.castle;
  for (const square of [from, to]) {
    for (const right of RIGHTS[square] ?? '') castle = castle.replace(right, '');
  }
  return {
    squares,
    turn: other(turn),
    castle,
    ep: type === 'p' && Math.abs(to - from) === 16 ? (from + to) / 2 : -1,
    half: type === 'p' || captured !== '' ? 0 : position.half + 1,
  };
}

export function legalMoves(position) {
  return pseudoMoves(position).filter((move) => !inCheck(makeMove(position, move), position.turn));
}

export const positionKey = ({ squares, turn, castle, ep }) => `${squares.map((p) => p || '.').join('')}${turn}${castle}${ep}`;

// Neither side can force mate: bare kings, or a single bishop or knight.
export function cannotMate(squares) {
  const rest = squares.filter((p) => p !== '' && p.toLowerCase() !== 'k');
  return rest.length === 0 || (rest.length === 1 && 'bn'.includes(rest[0].toLowerCase()));
}
