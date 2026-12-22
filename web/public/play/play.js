// Two-player games. The server holds the board; this asks it for changes about
// once a second while the page is on screen.
(() => {
  const $ = (id) => document.getElementById(id);
  const TITLES = { tictactoe: 'Tic-Tac-Toe', dots: 'Dots and Boxes' };
  const SIZE = 4;

  // Kept per tab, so reloading the page puts you back in your seat.
  const store = {
    get: (area, key) => { try { return window[area].getItem(key); } catch { return null; } },
    set: (area, key, value) => { try { value === null ? window[area].removeItem(key) : window[area].setItem(key, value); } catch { /* private mode */ } },
  };

  let name = store.get('localStorage', 'play-name') || '';
  let seat = JSON.parse(store.get('sessionStorage', 'play-seat') || 'null'); // { code, token }
  // The page moves ?room= out of the address before analytics can see it.
  let invited = (window.playInvite || store.get('sessionStorage', 'play-invite') || '').toUpperCase();
  let state = null;
  let timer = null;
  let busy = false;
  let lastEdges = [];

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
  }

  const inviteLink = () => `${location.origin}/play/?room=${seat.code}`;

  function forgetRoom(message = '') {
    clearTimeout(timer);
    seat = null;
    state = null;
    invited = '';
    store.set('sessionStorage', 'play-seat', null);
    store.set('sessionStorage', 'play-invite', null);
    showError(message);
    show(name ? 'menu-screen' : 'name-screen');
  }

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
      if (err.status === 404 || err.status === 403) return forgetRoom(err.message);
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
  async function act(path, body) {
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

  function element(tag, className, column, row) {
    const el = document.createElement(tag);
    el.className = className;
    if (column) {
      el.style.gridColumn = column;
      el.style.gridRow = row;
    }
    return el;
  }

  function moveButton(el, move, label) {
    el.type = 'button';
    el.dataset.move = move;
    el.setAttribute('aria-label', label);
    el.addEventListener('click', () => act('move', { move }));
    return el;
  }

  // Built once per game type; after that only classes and text change.
  function buildBoard(game) {
    const board = $('board');
    board.className = game;
    board.replaceChildren();
    if (game === 'tictactoe') {
      for (let i = 0; i < 9; i += 1) board.append(moveButton(element('button', ''), i, `Square ${i + 1}`));
      return;
    }
    for (let row = 0; row <= SIZE; row += 1) {
      for (let col = 0; col <= SIZE; col += 1) {
        const x = col * 2 + 1;
        const y = row * 2 + 1;
        board.append(element('span', 'dot', x, y));
        if (col < SIZE) board.append(moveButton(element('button', 'edge h', x + 1, y), row * SIZE + col, `Line across, row ${row + 1}, column ${col + 1}`));
        if (row < SIZE) board.append(moveButton(element('button', 'edge v', x, y + 1), SIZE * (SIZE + 1) + row * (SIZE + 1) + col, `Line down, row ${row + 1}, column ${col + 1}`));
        if (row < SIZE && col < SIZE) {
          const box = element('span', 'box', x + 1, y + 1);
          box.dataset.box = row * SIZE + col;
          board.append(box);
        }
      }
    }
  }

  function render(previous) {
    const { game, you, players, match, rematch } = state;
    const other = players[1 - you];
    const over = match.winner !== null;
    const myTurn = !over && match.turn === you && !other.left;

    players.forEach((player, i) => {
      const card = $(`player-${i}`);
      card.querySelector('.who').textContent = i === you ? `${player.name} (you)` : player.name;
      const role = game === 'tictactoe' ? `Plays ${i ? 'O' : 'X'}` : `Boxes: ${match.board.boxes.filter((o) => o === i).length}`;
      card.querySelector('.info').textContent = player.left ? 'Left the game' : player.away ? `${role} · away` : role;
      card.classList.toggle('turn', !over && match.turn === i);
    });

    let status;
    if (over) status = match.winner === 'draw' ? "It's a draw!" : match.winner === you ? 'You win! 🎉' : `${players[match.winner].name} wins`;
    else status = myTurn ? 'Your turn' : `${other.name}'s turn`;
    if (other.left) status = over ? `${status} · ${other.name} left` : `${other.name} left the game`;
    $('status').textContent = status;

    if ($('board').className !== game) buildBoard(game);
    if (game === 'tictactoe') {
      [...$('board').children].forEach((cell, i) => {
        const owner = match.board.cells[i];
        cell.textContent = owner === null ? '' : owner ? 'O' : 'X';
        cell.className = owner === null ? '' : `p${owner}${match.board.line?.includes(i) ? ' win' : ''}`;
        cell.disabled = !myTurn || owner !== null;
      });
    } else {
      // Highlight the lines drawn since the last change.
      const before = previous?.match?.board.edges;
      if (before) {
        const fresh = match.board.edges.flatMap((o, i) => (o !== null && before[i] === null ? [i] : []));
        if (fresh.length) lastEdges = fresh;
      }
      for (const edge of $('board').querySelectorAll('.edge')) {
        const i = Number(edge.dataset.move);
        const owner = match.board.edges[i];
        edge.classList.toggle('p0', owner === 0);
        edge.classList.toggle('p1', owner === 1);
        edge.classList.toggle('last', owner !== null && lastEdges.includes(i));
        edge.disabled = !myTurn || owner !== null;
      }
      for (const box of $('board').querySelectorAll('.box')) {
        const owner = match.board.boxes[box.dataset.box];
        box.className = owner === null ? 'box' : `box p${owner}`;
        box.textContent = owner === null ? '' : players[owner].name.slice(0, 1).toUpperCase();
      }
    }

    const asked = rematch.includes(you);
    $('tell').hidden = !over;
    $('rematch').hidden = !over || other.left;
    $('rematch').disabled = asked;
    $('rematch').textContent = asked ? `Waiting for ${other.name}…` : rematch.length ? `${other.name} wants a rematch. Play again` : 'Play again';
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

  $('name-screen').addEventListener('submit', (event) => {
    event.preventDefault();
    name = $('name').value.trim();
    if (!name) return;
    store.set('localStorage', 'play-name', name);
    showError('');
    if (invited) join(invited);
    else show('menu-screen');
  });

  for (const button of document.querySelectorAll('[data-host]')) {
    button.addEventListener('click', async () => {
      button.disabled = true;
      try {
        enterRoom(await api('', { name, game: button.dataset.host }));
        showError('');
      } catch (err) {
        showError(err.message);
      }
      button.disabled = false;
    });
  }

  $('join-form').addEventListener('submit', (event) => {
    event.preventDefault();
    const code = $('code').value.trim().toUpperCase();
    if (code) join(code);
  });

  $('change-name').addEventListener('click', () => {
    $('name').value = name;
    show('name-screen');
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

  $('rematch').addEventListener('click', () => act('rematch', {}));

  $('tell').addEventListener('click', async () => {
    const data = { title: 'Play with a friend', text: 'Free 2 player games, no sign-up', url: `${location.origin}/play/` };
    if (navigator.share) await navigator.share(data).catch(() => {});
    else window.open(`https://wa.me/?text=${encodeURIComponent(`${data.text} ${data.url}`)}`, '_blank', 'noopener');
  });

  for (const button of document.querySelectorAll('[data-leave]')) {
    button.addEventListener('click', async () => {
      if (seat) await api(`/${seat.code}/leave`, {}).catch(() => {});
      forgetRoom();
    });
  }

  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) poll();
  });

  async function start() {
    $('name').value = name;
    // Opening an invite for another room leaves the old seat behind.
    if (seat && (!invited || invited === seat.code)) {
      return poll();
    }
    seat = null;
    if (!invited) return show(name ? 'menu-screen' : 'name-screen');
    show('name-screen');
    try {
      const invite = await api(`/${encodeURIComponent(invited)}/invite`);
      if (!invite.open) return forgetRoom('That room is no longer open.');
      $('invite-note').textContent = `${invite.host} invited you to play ${TITLES[invite.game]}`;
      $('invite-note').hidden = false;
    } catch (err) {
      forgetRoom(err.message);
    }
  }

  start();
})();
