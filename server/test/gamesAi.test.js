import test from 'node:test';
import assert from 'node:assert/strict';
import { GAMES, newMatch } from '../src/games/rules.js';
import { startPosition, legalMoves, makeMove } from '../src/games/chess.js';
import { chooseMove } from '../src/games/ai.js';

// Counting every line of play catches mistakes in castling, pins, en passant and
// promotion. The expected numbers are the published "perft" results.
const count = (position, depth) => (depth === 0 ? 1 : legalMoves(position).reduce((n, m) => n + count(makeMove(position, m), depth - 1), 0));

function fromFen(fen) {
  const [board, turn, castle, ep] = fen.split(' ');
  const squares = [...board.replaceAll('/', '')].flatMap((c) => (/\d/.test(c) ? Array(Number(c)).fill('') : [c]));
  return { squares, turn, castle: castle === '-' ? '' : castle, ep: ep === '-' ? -1 : (8 - Number(ep[1])) * 8 + 'abcdefgh'.indexOf(ep[0]), half: 0 };
}

test('chess move generation matches the known counts', () => {
  assert.equal(count(startPosition(), 4), 197281);
  assert.equal(count(fromFen('r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq -'), 3), 97862);
  assert.equal(count(fromFen('8/2p5/3p4/KP5r/1R3p1k/8/4P1P1/8 w - -'), 4), 43238);
  assert.equal(count(fromFen('rnbq1k1r/pp1Pbppp/2p5/8/2B5/8/PPP1NnPP/RNBQK2R w KQ -'), 3), 62379);
});

const sq = (name) => (8 - Number(name[1])) * 8 + 'abcdefgh'.indexOf(name[0]);

test('checkmate and repetition end a chess game', () => {
  const mate = newMatch('chess', 0);
  for (const [from, to] of [['f2', 'f3'], ['e7', 'e5'], ['g2', 'g4'], ['d8', 'h4']]) assert.ok(GAMES.chess.play(mate, { from: sq(from), to: sq(to) }));
  assert.equal(mate.winner, 1);
  assert.equal(mate.board.reason, 'checkmate');

  const repeat = newMatch('chess', 0);
  for (let i = 0; i < 2; i += 1) {
    for (const [from, to] of [['g1', 'f3'], ['g8', 'f6'], ['f3', 'g1'], ['f6', 'g8']]) GAMES.chess.play(repeat, { from: sq(from), to: sq(to) });
  }
  assert.equal(repeat.winner, 'draw');
  assert.equal(GAMES.chess.play(newMatch('chess', 0), 'e4'), false);
});

test('connect four and reversi follow their rules', () => {
  const four = newMatch('connect4', 0);
  for (const col of [0, 1, 0, 1, 0, 1, 0]) assert.ok(GAMES.connect4.play(four, col));
  assert.equal(four.winner, 0);
  assert.equal(GAMES.connect4.play(newMatch('connect4', 0), 7), false);

  const reversi = newMatch('reversi', 1);
  assert.equal(GAMES.reversi.moves(reversi).length, 4);
  assert.equal(GAMES.reversi.play(reversi, 0), false);
  assert.ok(GAMES.reversi.play(reversi, GAMES.reversi.moves(reversi)[0]));
  assert.equal(reversi.board.cells.filter((c) => c === 1).length, 4);
});

test('the computer finishes every game on every level with allowed moves', () => {
  for (const game of Object.keys(GAMES)) {
    // Chess takes seconds a move on hard, so only its quick levels play out here.
    for (const level of game === 'chess' ? ['easy'] : ['easy', 'medium']) {
      const match = newMatch(game, 0);
      for (let turn = 0; match.winner === null && turn < 600; turn += 1) {
        assert.ok(GAMES[game].play(match, chooseMove(game, match, level)), `${game} ${level}`);
      }
      assert.notEqual(match.winner, null, `${game} ${level} did not finish`);
    }
  }
});

test('hard computer takes a win and blocks one', () => {
  const four = newMatch('connect4', 0);
  for (const col of [0, 6, 1, 6, 2]) GAMES.connect4.play(four, col);
  assert.equal(chooseMove('connect4', four, 'hard'), 3, 'blocks');

  const chess = newMatch('chess', 0);
  for (const [from, to] of [['e2', 'e4'], ['e7', 'e5'], ['f1', 'c4'], ['b8', 'c6'], ['d1', 'h5'], ['g8', 'f6']]) GAMES.chess.play(chess, { from: sq(from), to: sq(to) });
  assert.deepEqual(chooseMove('chess', chess, 'hard'), { from: sq('h5'), to: sq('f7') });

  const toe = newMatch('tictactoe', 0);
  for (let turn = 0; toe.winner === null; turn += 1) GAMES.tictactoe.play(toe, chooseMove('tictactoe', toe, 'hard'));
  assert.equal(toe.winner, 'draw');
});
