import './testEnv.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import express from 'express';

const { pool } = await import('../src/db.js');
const { runMigrations } = await import('../migrations/run.js');
const { createGamesRouter } = await import('../src/routes/games.js');
const { GAMES, newMatch, boxEdges } = await import('../src/games/rules.js');

await runMigrations(pool);

async function withServer(run) {
  const server = express().use(express.json()).use('/api/games', createGamesRouter()).listen(0);
  const base = `http://127.0.0.1:${server.address().port}/api/games`;
  const call = async (path, token, body) => {
    const res = await fetch(base + path, {
      method: body ? 'POST' : 'GET',
      headers: { 'Content-Type': 'application/json', ...(token ? { 'X-Player-Token': token } : {}) },
      body: body ? JSON.stringify(body) : undefined,
    });
    return { status: res.status, ...(await res.json()) };
  };
  try {
    await run(call);
  } finally {
    server.close();
  }
}

test('two players host, join, play to a win and rematch; leaving deletes the room', () =>
  withServer(async (call) => {
    const host = await call('', null, { name: '  Asha  ', game: 'tictactoe' });
    assert.match(host.code, /^[A-Z2-9]{5}$/);
    assert.equal((await call(`/${host.code}`, host.token)).match, null);
    assert.deepEqual(await call(`/${host.code}/invite`), { status: 200, code: host.code, game: 'tictactoe', host: 'Asha', open: true });

    const guest = await call(`/${host.code.toLowerCase()}/join`, null, { name: 'Ben' });
    assert.equal(guest.status, 200);
    assert.equal((await call(`/${host.code}/join`, null, { name: 'Third' })).status, 409);
    assert.equal((await call(`/${host.code}`, 'wrong')).status, 403);
    assert.equal((await call(`/${host.code}/move`, guest.token, { move: 0 })).status, 409, 'not the guest’s turn');

    const move = (player, cell) => call(`/${host.code}/move`, player.token, { move: cell });
    await move(host, 0);
    assert.equal((await move(guest, 0)).status, 400, 'taken square');
    await move(guest, 3);
    await move(host, 1);
    await move(guest, 4);
    const end = await move(host, 2);
    assert.equal(end.match.winner, 0);
    assert.deepEqual(end.match.board.line, [0, 1, 2]);
    assert.doesNotMatch(JSON.stringify(end), new RegExp(`${host.token}|${guest.token}`));

    await call(`/${host.code}/rematch`, host.token, {});
    const again = await call(`/${host.code}/rematch`, guest.token, {});
    assert.equal(again.match.winner, null);
    assert.equal(again.match.turn, 1, 'the other player starts');

    await call(`/${host.code}/leave`, host.token, {});
    assert.equal((await call(`/${host.code}`, guest.token)).players[0].left, true);
    await call(`/${host.code}/leave`, guest.token, {});
    const [rows] = await pool.query('SELECT * FROM game_rooms');
    assert.equal(rows.length, 0);
  }));

test('bad input and idle rooms are refused', () =>
  withServer(async (call) => {
    assert.equal((await call('', null, { name: '', game: 'dots' })).status, 400);
    assert.equal((await call('', null, { name: 'A', game: 'toString' })).status, 400);
    const { code, token } = await call('', null, { name: 'A', game: 'dots' });
    await pool.execute('UPDATE game_rooms SET host_seen = 1 WHERE code = ?', [code]);
    assert.equal((await call(`/${code}`, token)).status, 404);
  }));

test('closing a box scores it and gives another turn', () => {
  const match = newMatch('dots', 0);
  const [top, bottom, left, right] = boxEdges(0);
  for (const edge of [top, bottom, left]) assert.ok(GAMES.dots.play(match, edge));
  assert.equal(match.turn, 1);
  GAMES.dots.play(match, right);
  assert.equal(match.board.boxes[0], 1);
  assert.equal(match.turn, 1);
  assert.equal(GAMES.dots.play(match, right), false);
  for (let edge = 0; edge < match.board.edges.length; edge += 1) GAMES.dots.play(match, edge);
  assert.notEqual(match.winner, null);
});
