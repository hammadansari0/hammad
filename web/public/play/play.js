// The games. Against a friend the server holds the board and this asks it for
// changes about once a second; against the computer everything happens here.
import { GAMES, newMatch, SIZE, COLUMNS, ROWS } from './rules.js';

const $ = (id) => document.getElementById(id);
const TITLES = { tictactoe: 'Tic-Tac-Toe', dots: 'Dots and Boxes', connect4: 'Connect Four', reversi: 'Reversi', chess: 'Chess' };
const PIECES = { k: '♚', q: '♛', r: '♜', b: '♝', n: '♞', p: '♟' };
const PIECE_NAMES = { k: 'king', q: 'queen', r: 'rook', b: 'bishop', n: 'knight', p: 'pawn' };

// Kept per tab, so reloading the page puts you back in your game.
const store = {
  get: (area, key) => { try { return window[area].getItem(key); } catch { return null; } },
  set: (area, key, value) => { try { value === null ? window[area].removeItem(key) : window[area].setItem(key, value); } catch { /* private mode */ } },
};
const readJson = (key) => { try { return JSON.parse(store.get('sessionStorage', key)); } catch { return null; } };

let name = store.get('localStorage', 'play-name') || '';
let level = store.get('localStorage', 'play-level') || 'medium';
let seat = readJson('play-seat'); // { code, token } for a friend game
let solo = readJson('play-solo'); // the state of a game against the computer
// The page moves ?room= out of the address before analytics can see it.
let invited = (window.playInvite || store.get('sessionStorage', 'play-invite') || '').toUpperCase();
let state = null;
let timer = null;
let busy = false;
let pending = null; // What to do once a name is typed.
let selected = null; // The chess piece that was tapped.
let lastEdges = [];
let worker = null;
let thinking = 0;

async function api(path, body) {
  const res = await fetch(`/api/games${path}`, {
    method: body ? 'POST' : 'GET',
    headers: { 'Content-Type': 'application/json', ...(seat ? { 'X-Player-Token': seat.token } : {}) },
    body: body ? JSON.stringify(body) : undefined,
    cache: 'no-store',
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw Object.assign(new Error(data.error || 'Could not reach the server.'), { status: res.status });
  return data;
}

function showError(message) {
  $('error').textContent = message;
  $('error').hidden = !message;
}

function show(screen) {
  for (const id of ['name-screen', 'menu-screen', 'lobby-screen', 'game-screen']) $(id).hidden = id !== screen;
  // The rules text is for the menu; during a game it only pushes things around.
  document.body.classList.toggle('playing', screen === 'game-screen');
}

const inviteLink = () => `${location.origin}/play/?room=${seat.code}`;

function toMenu(message = '') {
  clearTimeout(timer);
  stopThinking();
  seat = null;
  solo = null;
  state = null;
  invited = '';
  selected = null;
  lastEdges = [];
  for (const key of ['play-seat', 'play-invite', 'play-solo']) store.set('sessionStorage', key, null);
  $('board').className = '';
  showError(message);
  show('menu-screen');
}

function askName(then) {
  pending = then;
  $('name').value = name;
  show('name-screen');
  $('name').focus();
}

const withName = (then) => (name ? then() : askName(then));

/* Against a friend */

function enterRoom(joined) {
  seat = { code: joined.code, token: joined.token };
  state = null;
  store.set('sessionStorage', 'play-seat', JSON.stringify(seat));
  store.set('sessionStorage', 'play-invite', null);
  poll();
}

async function poll() {
  clearTimeout(timer);
  if (!seat) return;
  const current = seat;
  try {
    const next = await api(`/${current.code}`);
    if (seat !== current) return;
    if (!busy) apply(next);
    showError('');
  } catch (err) {
    if (seat !== current) return;
    if (err.status === 404 || err.status === 403) return toMenu(err.message);
    showError('Connection problem. Trying again…');
  }
  clearTimeout(timer);
  if (!document.hidden) timer = setTimeout(poll, 1000);
}

// An older answer must never undo a newer board.
function apply(next) {
  if (state && next.version < state.version) return;
  const previous = state;
  state = next;
  if (!next.match) {
    $('room-code').textContent = next.code;
    return show('lobby-screen');
  }
  show('game-screen');
  render(previous);
}

// Sends a move or a rematch request and shows the answer straight away.
async function send(path, body) {
  if (busy || !seat) return;
  busy = true;
  try {
    const next = await api(`/${seat.code}/${path}`, body);
    showError('');
    apply(next);
    if (navigator.vibrate && path === 'move') navigator.vibrate(15);
  } catch (err) {
    showError(err.message);
  } finally {
    busy = false;
  }
}

async function join(code) {
  try {
    enterRoom(await api(`/${encodeURIComponent(code)}/join`, { name }));
    showError('');
  } catch (err) {
    showError(err.message);
    show('menu-screen');
  }
}

async function host(game) {
  if (busy) return;
  busy = true;
  try {
    enterRoom(await api('', { name, game }));
    showError('');
  } catch (err) {
    showError(err.message);
    show('menu-screen');
  }
  busy = false;
}

/* Against the computer: you are seat 0, it is seat 1. */

function stopThinking() {
  thinking += 1;
  worker?.terminate();
  worker = null;
}

function showSolo(previous) {
  state = solo;
  store.set('sessionStorage', 'play-solo', JSON.stringify(solo));
  show('game-screen');
  render(previous);
  think();
}

function startSolo(game, starter = 0) {
  stopThinking();
  selected = null;
  lastEdges = [];
  $('board').className = '';
  solo = { solo: true, game, you: 0, players: [{ name: name || 'You' }, { name: 'Computer' }], match: newMatch(game, starter), rematch: [] };
  showError('');
  showSolo(null);
}

function think() {
  const { match, game } = solo;
  if (match.winner !== null || match.turn !== 1) return;
  stopThinking();
  const id = thinking;
  worker = new Worker('/play/worker.js?v=3', { type: 'module' });
  const started = Date.now();
  worker.onmessage = ({ data }) => {
    // A short pause, so the move can be followed.
    setTimeout(() => {
      if (id === thinking && solo) playSolo(data.move);
    }, Math.max(0, 600 - (Date.now() - started)));
  };
  worker.onerror = () => showError('The computer could not move. Reload the page to try again.');
  worker.postMessage({ id, game, match, level });
}

function playSolo(move) {
  const previous = structuredClone(solo);
  if (!GAMES[solo.game].play(solo.match, move)) return;
  showSolo(previous);
}

function move(value) {
  selected = null;
  if (!solo) return send('move', { move: value });
  if (solo.match.turn !== 0 || solo.match.winner !== null) return;
  if (navigator.vibrate) navigator.vibrate(15);
  playSolo(value);
}

/* Drawing the board */

function element(tag, className, column, row) {
  const el = document.createElement(tag);
  el.className = className;
  if (column) {
    el.style.gridColumn = column;
    el.style.gridRow = row;
  }
  return el;
}

function button(className, label, onClick) {
  const el = element('button', className);
  el.type = 'button';
  if (label) el.setAttribute('aria-label', label);
  el.addEventListener('click', onClick);
  return el;
}

const square = (i) => `${'abcdefgh'[i & 7]}${8 - (i >> 3)}`;

// Built once per game; after that only classes and text change.
const BUILD = {
  tictactoe(board) {
    for (let i = 0; i < 9; i += 1) board.append(button('', `Square ${i + 1}`, () => move(i)));
  },
  dots(board) {
    const line = (className, i, label, column, row) => {
      const el = button(className, label, () => move(i));
      el.dataset.move = i;
      el.style.gridColumn = column;
      el.style.gridRow = row;
      return el;
    };
    for (let row = 0; row <= SIZE; row += 1) {
      for (let col = 0; col <= SIZE; col += 1) {
        const x = col * 2 + 1;
        const y = row * 2 + 1;
        board.append(element('span', 'dot', x, y));
        if (col < SIZE) board.append(line('edge h', row * SIZE + col, `Line across, row ${row + 1}, column ${col + 1}`, x + 1, y));
        if (row < SIZE) board.append(line('edge v', SIZE * (SIZE + 1) + row * (SIZE + 1) + col, `Line down, row ${row + 1}, column ${col + 1}`, x, y + 1));
        if (row < SIZE && col < SIZE) {
          const box = element('span', 'box', x + 1, y + 1);
          box.dataset.box = row * SIZE + col;
          board.append(box);
        }
      }
    }
  },
  // Every square of a column drops a disc into that column.
  connect4(board) {
    for (let i = 0; i < COLUMNS * ROWS; i += 1) {
      const col = i % COLUMNS;
      board.append(button('', `Column ${col + 1}, row ${Math.floor(i / COLUMNS) + 1}`, () => move(col)));
    }
  },
  reversi(board) {
    for (let i = 0; i < 64; i += 1) board.append(button('', square(i), () => move(i)));
  },
  chess(board) {
    // Black sees the board from the other side.
    const flipped = state.match.starter !== state.you;
    board.dataset.flipped = flipped;
    for (let n = 0; n < 64; n += 1) {
      const i = flipped ? 63 - n : n;
      const el = button((i >> 3) % 2 === (i & 7) % 2 ? 'light' : 'dark', '', () => tapChess(i));
      el.dataset.square = i;
      board.append(el);
    }
  },
};

const myTurn = () => {
  const { match, you, players } = state;
  return match.winner === null && match.turn === you && !players[1 - you].left;
};

function tapChess(i) {
  if (!myTurn()) return;
  const options = selected === null ? [] : GAMES.chess.moves(state.match).filter((m) => m.from === selected && m.to === i);
  if (options.length > 1) return askPromotion(options[0]);
  if (options.length) return move({ from: selected, to: i });
  selected = GAMES.chess.moves(state.match).some((m) => m.from === i) && selected !== i ? i : null;
  DRAW.chess();
}

function askPromotion({ from, to }) {
  const box = $('promotion');
  box.replaceChildren(...['q', 'r', 'b', 'n'].map((promo) => {
    const el = button('', PIECE_NAMES[promo], () => {
      box.hidden = true;
      move({ from, to, promo });
    });
    el.textContent = `${PIECES[promo]}︎`;
    return el;
  }));
  box.hidden = false;
}

const DRAW = {
  tictactoe() {
    const { board } = state.match;
    [...$('board').children].forEach((cell, i) => {
      const owner = board.cells[i];
      cell.textContent = owner === null ? '' : owner === state.match.starter ? 'X' : 'O';
      cell.className = owner === null ? '' : `p${owner}${board.line?.includes(i) ? ' win' : ''}`;
      cell.disabled = !myTurn() || owner !== null;
    });
  },
  dots(previous) {
    const { board } = state.match;
    // Highlight the lines drawn since your last turn.
    const before = previous?.match?.board.edges;
    if (before) {
      const fresh = board.edges.flatMap((o, i) => (o !== null && before[i] === null ? [i] : []));
      if (fresh.length) lastEdges = fresh;
    }
    for (const edge of $('board').querySelectorAll('.edge')) {
      const i = Number(edge.dataset.move);
      const owner = board.edges[i];
      edge.classList.toggle('p0', owner === 0);
      edge.classList.toggle('p1', owner === 1);
      edge.classList.toggle('last', owner !== null && lastEdges.includes(i));
      edge.disabled = !myTurn() || owner !== null;
    }
    for (const box of $('board').querySelectorAll('.box')) {
      const owner = board.boxes[box.dataset.box];
      box.className = owner === null ? 'box' : `box p${owner}`;
      box.textContent = owner === null ? '' : state.players[owner].name.slice(0, 1).toUpperCase();
    }
  },
  connect4() {
    const { board } = state.match;
    [...$('board').children].forEach((cell, i) => {
      const owner = board.cells[i];
      cell.className = owner === null ? '' : `p${owner}${board.line?.includes(i) ? ' win' : ''}${board.last === i ? ' last' : ''}`;
      cell.disabled = !myTurn() || board.cells[i % COLUMNS] !== null;
    });
  },
  reversi() {
    const { match } = state;
    const legal = myTurn() ? new Set(GAMES.reversi.moves(match)) : new Set();
    [...$('board').children].forEach((cell, i) => {
      const owner = match.board.cells[i];
      cell.className = owner === null ? (legal.has(i) ? 'hint' : '') : `p${owner}${match.board.last === i ? ' last' : ''}`;
      cell.disabled = !legal.has(i);
    });
  },
  chess() {
    const { match } = state;
    const { board } = match;
    const targets = new Set(myTurn() && selected !== null ? GAMES.chess.moves(match).filter((m) => m.from === selected).map((m) => m.to) : []);
    for (const el of $('board').children) {
      const i = Number(el.dataset.square);
      const piece = board.squares[i];
      const type = piece.toLowerCase();
      const white = piece !== type;
      // The text-style selector keeps phones from drawing pawns as emoji.
      el.textContent = piece ? `${PIECES[type]}︎` : '';
      el.setAttribute('aria-label', `${square(i)}${piece ? `, ${white ? 'white' : 'black'} ${PIECE_NAMES[type]}` : ''}`);
      const inDanger = board.check && match.winner !== 'draw' && piece === (board.turn === 'w' ? 'K' : 'k');
      el.classList.toggle('white', Boolean(piece) && white);
      el.classList.toggle('black', Boolean(piece) && !white);
      el.classList.toggle('last', board.last?.from === i || board.last?.to === i);
      el.classList.toggle('selected', selected === i);
      el.classList.toggle('target', targets.has(i));
      el.classList.toggle('check', inDanger);
    }
  },
};

// The line under a player's name.
function role(game, i) {
  const { board, starter } = state.match;
  if (game === 'tictactoe') return `Plays ${i === starter ? 'X' : 'O'}`;
  if (game === 'dots') return `Boxes: ${board.boxes.filter((o) => o === i).length}`;
  if (game === 'reversi') return `Discs: ${board.cells.filter((o) => o === i).length}`;
  if (game === 'chess') return i === starter ? 'White' : 'Black';
  return i ? 'Pink discs' : 'Purple discs';
}

function render(previous) {
  const { game, you, players, match, rematch } = state;
  const other = players[1 - you];
  const over = match.winner !== null;

  players.forEach((player, i) => {
    const card = $(`player-${i}`);
    card.querySelector('.who').textContent = i === you && player.name !== 'You' ? `${player.name} (you)` : player.name;
    const info = role(game, i);
    card.querySelector('.info').textContent = player.left ? 'Left the game' : player.away ? `${info} · away` : info;
    card.classList.toggle('turn', !over && match.turn === i);
  });

  let status;
  if (over) status = match.winner === 'draw' ? "It's a draw!" : match.winner === you ? 'You win! 🎉' : `${players[match.winner].name} wins`;
  else if (myTurn()) status = 'Your turn';
  else status = solo ? 'Computer is thinking…' : `${other.name}'s turn`;
  if (game === 'chess') {
    if (match.board.reason) status = `${status.replace(/!$/, '')}: ${match.board.reason}`;
    else if (match.board.check && !over) status = `Check! ${status}`;
  }
  if (game === 'reversi' && !over && match.board.passed !== null && match.board.passed !== undefined) {
    status = `${match.board.passed === you ? 'You have' : `${other.name} has`} no move. ${status}`;
  }
  if (other.left) status = over ? `${status} · ${other.name} left` : `${other.name} left the game`;
  $('status').textContent = status;

  const board = $('board');
  if (board.className !== game || (game === 'chess' && board.dataset.flipped !== String(match.starter !== you))) {
    board.className = game;
    board.replaceChildren();
    BUILD[game](board);
  }
  $('promotion').hidden = true;
  DRAW[game](previous);

  $('level-row').hidden = !solo;
  $('leave').textContent = solo ? 'Back to games' : 'Leave game';
  const asked = !solo && rematch.includes(you);
  $('tell').hidden = !over;
  $('rematch').hidden = solo ? false : !over || other.left;
  $('rematch').disabled = asked;
  if (solo) $('rematch').textContent = over ? 'Play again' : 'Start over';
  else $('rematch').textContent = asked ? `Waiting for ${other.name}…` : rematch.length ? `${other.name} wants a rematch. Play again` : 'Play again';
  $('rematch').className = over || !solo ? 'primary' : 'secondary';
}

/* Buttons */

$('name-screen').addEventListener('submit', (event) => {
  event.preventDefault();
  const typed = $('name').value.trim();
  if (!typed) return;
  name = typed;
  store.set('localStorage', 'play-name', name);
  showError('');
  if (pending) pending();
  else show('menu-screen');
});

for (const el of document.querySelectorAll('[data-host]')) el.addEventListener('click', () => withName(() => host(el.dataset.host)));
for (const el of document.querySelectorAll('[data-solo]')) el.addEventListener('click', () => startSolo(el.dataset.solo));

$('join-form').addEventListener('submit', (event) => {
  event.preventDefault();
  const code = $('code').value.trim().toUpperCase();
  if (code) withName(() => join(code));
});

$('change-name').addEventListener('click', () => askName(null));

$('level').value = level;
$('level').addEventListener('change', () => {
  level = $('level').value;
  store.set('localStorage', 'play-level', level);
  if (solo?.match.turn === 1) think();
});

$('share').addEventListener('click', async () => {
  const data = { title: 'Play with me', text: `${name} invites you to ${TITLES[state.game]}. Room code ${seat.code}`, url: inviteLink() };
  if (navigator.share) await navigator.share(data).catch(() => {});
  else window.open(`https://wa.me/?text=${encodeURIComponent(`${data.text} ${data.url}`)}`, '_blank', 'noopener');
});

$('copy').addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(inviteLink());
    $('copy').textContent = 'Link copied';
    setTimeout(() => ($('copy').textContent = 'Copy link'), 2000);
  } catch {
    showError(`Copy this link: ${inviteLink()}`);
  }
});

$('rematch').addEventListener('click', () => {
  if (!solo) return send('rematch', {});
  // After a finished game the other side starts; "Start over" keeps the colours.
  const { starter, winner } = solo.match;
  startSolo(solo.game, winner === null ? starter : 1 - starter);
});

$('tell').addEventListener('click', async () => {
  const data = { title: 'Free games', text: 'Play free games against the computer or a friend, no sign-up', url: `${location.origin}/play/` };
  if (navigator.share) await navigator.share(data).catch(() => {});
  else window.open(`https://wa.me/?text=${encodeURIComponent(`${data.text} ${data.url}`)}`, '_blank', 'noopener');
});

for (const el of document.querySelectorAll('[data-leave]')) {
  el.addEventListener('click', async () => {
    if (seat) await api(`/${seat.code}/leave`, {}).catch(() => {});
    toMenu();
  });
}

document.addEventListener('visibilitychange', () => {
  if (!document.hidden) poll();
});

async function start() {
  // Opening an invite for another room leaves the old game behind.
  if (seat && (!invited || invited === seat.code)) return poll();
  seat = null;
  if (!invited) {
    // Only resume a computer game on a page that offers that game.
    if (solo && document.querySelector(`[data-solo="${solo.game}"]`)) return showSolo(null);
    solo = null;
    return show('menu-screen');
  }
  solo = null;
  askName(() => join(invited));
  try {
    const invite = await api(`/${encodeURIComponent(invited)}/invite`);
    if (!invite.open) return toMenu('That room is no longer open.');
    $('invite-note').textContent = `${invite.host} invited you to play ${TITLES[invite.game]}`;
    $('invite-note').hidden = false;
  } catch (err) {
    toMenu(err.message);
  }
}

start();
