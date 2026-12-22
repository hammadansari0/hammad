// Two-player rooms for /play/. No accounts: each seat is held by a random token.
import crypto from 'node:crypto';
import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { pool } from '../db.js';
import { GAMES, newMatch } from '../games/rules.js';

const IDLE_MS = 30 * 60 * 1000;
const AWAY_MS = 10 * 1000;
const MAX_ROOMS = 500;
// No 0/O or 1/I/L, so a code can be read out loud.
const ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';

const limit = (max, minutes) =>
  rateLimit({
    windowMs: minutes * 60 * 1000,
    max,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: 'Too many requests. Please wait a few minutes.' },
  });

const newCode = () => Array.from({ length: 5 }, () => ALPHABET[crypto.randomInt(ALPHABET.length)]).join('');
const newToken = () => crypto.randomBytes(16).toString('hex');
const cleanName = (name) => String(name ?? '').replace(/[\p{C}]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 20);

class Problem extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

let lastPurge = 0;
async function purge(now = Date.now()) {
  if (now - lastPurge < 60 * 1000) return;
  lastPurge = now;
  await pool.execute('DELETE FROM game_rooms WHERE MAX(host_seen, guest_seen) < ?', [now - IDLE_MS]);
}

async function load(code) {
  const [[row]] = await pool.query('SELECT * FROM game_rooms WHERE code = ?', [String(code).toUpperCase()]);
  if (!row || Math.max(row.host_seen, row.guest_seen) < Date.now() - IDLE_MS) throw new Problem(404, 'That room does not exist or has closed.');
  return { ...row, state: JSON.parse(row.state) };
}

function seatOf(room, req) {
  const token = req.get('x-player-token');
  const seat = token ? room.state.players.findIndex((p) => p.token === token) : -1;
  if (seat < 0) throw new Problem(403, 'You are not a player in this room.');
  return seat;
}

// Saves only if nobody else changed the room since it was read; otherwise the
// change is redone on the fresh copy.
async function update(code, change) {
  for (let attempt = 0; attempt < 5; attempt += 1) {
    const room = await load(code);
    const result = change(room);
    const [{ affectedRows }] = await pool.execute(
      'UPDATE game_rooms SET state = ?, version = version + 1 WHERE code = ? AND version = ?',
      [JSON.stringify(room.state), room.code, room.version]
    );
    if (affectedRows) return { room: { ...room, version: room.version + 1 }, result };
  }
  throw new Problem(409, 'The room is busy. Try again.');
}

async function touch(room, seat) {
  const column = seat === 0 ? 'host_seen' : 'guest_seen';
  const now = Date.now();
  if (now - room[column] < 3000) return;
  await pool.execute(`UPDATE game_rooms SET ${column} = ? WHERE code = ?`, [now, room.code]);
  room[column] = now;
}

// What a player may see: never the other player's token.
function view(room, seat) {
  const { game, players, match, rematch, left } = room.state;
  const seen = [room.host_seen, room.guest_seen];
  return {
    code: room.code,
    version: room.version,
    game,
    you: seat,
    players: players.map((p, i) => ({ name: p.name, away: left.includes(i) || Date.now() - seen[i] > AWAY_MS, left: left.includes(i) })),
    match,
    rematch,
  };
}

const handle = (fn) => async (req, res) => {
  res.set('Cache-Control', 'no-store');
  try {
    res.json(await fn(req));
  } catch (err) {
    if (err instanceof Problem) return res.status(err.status).json({ error: err.message });
    console.error(`${req.method} /api/games${req.path} failed:`, err);
    res.status(500).json({ error: 'Something went wrong.' });
  }
};

export function createGamesRouter() {
  const router = Router();
  const creating = limit(20, 10);
  const joining = limit(40, 10); // Also slows down guessing room codes.
  const playing = limit(900, 1); // Both players may share one address.

  router.post('/', creating, handle(async (req) => {
    const name = cleanName(req.body?.name);
    const game = req.body?.game;
    if (!name) throw new Problem(400, 'Enter your name first.');
    if (!Object.hasOwn(GAMES, game)) throw new Problem(400, 'Pick a game.');
    await purge();
    const [[{ rooms }]] = await pool.query('SELECT COUNT(*) AS rooms FROM game_rooms');
    if (rooms >= MAX_ROOMS) throw new Problem(503, 'All rooms are in use. Please try again later.');

    const token = newToken();
    const state = { game, players: [{ name, token }], match: null, rematch: [], left: [] };
    for (let attempt = 0; attempt < 5; attempt += 1) {
      const code = newCode();
      const [{ affectedRows }] = await pool.execute(
        'INSERT OR IGNORE INTO game_rooms (code, state, host_seen) VALUES (?, ?, ?)',
        [code, JSON.stringify(state), Date.now()]
      );
      if (affectedRows) return { code, token };
    }
    throw new Problem(503, 'Could not open a room. Please try again.');
  }));

  // What an invite link shows before joining.
  router.get('/:code/invite', joining, handle(async (req) => {
    const { code, state } = await load(req.params.code);
    return { code, game: state.game, host: state.players[0].name, open: state.players.length === 1 && !state.left.length };
  }));

  router.post('/:code/join', joining, handle(async (req) => {
    const name = cleanName(req.body?.name);
    if (!name) throw new Problem(400, 'Enter your name first.');
    const token = newToken();
    const { room } = await update(req.params.code, ({ state }) => {
      if (state.left.length) throw new Problem(409, 'The host has left that room.');
      if (state.players.length > 1) throw new Problem(409, 'That room already has two players.');
      state.players.push({ name, token });
      state.match = newMatch(state.game, 0);
    });
    await touch(room, 1);
    return { code: room.code, token };
  }));

  router.get('/:code', playing, handle(async (req) => {
    const room = await load(req.params.code);
    const seat = seatOf(room, req);
    await touch(room, seat);
    return view(room, seat);
  }));

  router.post('/:code/move', playing, handle(async (req) => {
    const { room, result: seat } = await update(req.params.code, (current) => {
      const me = seatOf(current, req);
      const { game, match } = current.state;
      if (!match || match.winner !== null || match.turn !== me) throw new Problem(409, 'It is not your turn.');
      if (!GAMES[game].play(match, req.body?.move)) throw new Problem(400, 'That move is not allowed.');
      return me;
    });
    await touch(room, seat);
    return view(room, seat);
  }));

  // Both players must ask before the board is cleared. The other one starts.
  router.post('/:code/rematch', playing, handle(async (req) => {
    const { room, result: seat } = await update(req.params.code, (current) => {
      const me = seatOf(current, req);
      const { state } = current;
      if (!state.match || state.match.winner === null) throw new Problem(409, 'This game is still being played.');
      if (!state.rematch.includes(me)) state.rematch.push(me);
      if (state.rematch.length === 2) {
        state.match = newMatch(state.game, 1 - state.match.starter);
        state.rematch = [];
      }
      return me;
    });
    await touch(room, seat);
    return view(room, seat);
  }));

  // The room is deleted as soon as nobody is left in it.
  router.post('/:code/leave', playing, handle(async (req) => {
    const { room } = await update(req.params.code, (current) => {
      const me = seatOf(current, req);
      if (!current.state.left.includes(me)) current.state.left.push(me);
    });
    if (room.state.left.length === room.state.players.length) await pool.execute('DELETE FROM game_rooms WHERE code = ?', [room.code]);
    return { ok: true };
  }));

  return router;
}
