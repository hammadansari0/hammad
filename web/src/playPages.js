// The /play/ pages: the game itself plus the text people search for. They are
// plain HTML (no React) so they open fast on a phone; play.js runs the game.

const escape = (value) =>
  String(value ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

export const CARDS = {
  chess: { name: 'Chess', icon: '♞︎', level: 'Hardest', text: 'Outthink your opponent and trap the king.', path: '/play/chess/' },
  reversi: { name: 'Reversi', icon: '◐', level: 'Tricky', text: 'Trap discs to flip them. The lead can swing on one move.', path: '/play/reversi/' },
  connect4: { name: 'Connect Four', icon: '⬤', level: 'Sharp', text: 'Line up four before your opponent blocks you.', path: '/play/connect-four/' },
  dots: { name: 'Dots and Boxes', icon: '∷', level: 'Clever', text: 'Draw lines, close boxes and plan your chains.', path: '/play/dots-and-boxes/' },
  tictactoe: { name: 'Tic-Tac-Toe', icon: '✕○', level: 'Quick', text: 'Three in a row. Over in under a minute.', path: '/play/tic-tac-toe/' },
};

const COMMON_QUESTIONS = [
  ['Do I need to sign up or install an app?', 'No. The games run in your phone or computer browser. You only type a name when you play with a friend.'],
  ['Can I play against the computer?', 'Yes. Press "Vs computer" on a game and pick easy, medium or hard. The computer runs in your own browser.'],
  ['How do I play with a friend on another phone?', 'Press "With a friend", enter your name and send the invite link. Your friend opens it, types a name and the game starts. They can also type the five-letter room code.'],
  ['Are results or scores saved?', 'No. There is no score history. Names and the board are kept only while the room is open, and an idle room closes after 30 minutes.'],
];

export const PLAY_PAGES = [
  {
    path: '/play/',
    games: ['chess', 'reversi', 'connect4', 'dots', 'tictactoe'],
    title: 'Free Strategy Games Online: vs Computer or 2 Player',
    description: 'Play Chess, Reversi, Connect Four, Dots and Boxes and Tic-Tac-Toe free online, against the computer or with a friend. No sign-up, no app.',
    heading: 'Free games: play the computer or a friend',
    label: 'Games',
    intro: 'Five strategy games for your phone or computer. Pick a card and start.',
    sections: [
      ['Which game should we play?', ['Chess is the deepest of the five. Reversi and Connect Four take a minute to learn and a long time to master. Dots and Boxes rewards planning ahead, and Tic-Tac-Toe is for a quick rematch.']],
    ],
    questions: COMMON_QUESTIONS,
  },
  {
    path: '/play/chess/',
    games: ['chess'],
    title: 'Play Chess Online Free: vs Computer or a Friend',
    description: 'Play chess free in your browser against the computer (easy, medium, hard) or with a friend by sending a link. No sign-up and no app.',
    heading: 'Chess online against the computer or a friend',
    label: 'Chess',
    intro: 'The full game, including castling, en passant and promotion.',
    sections: [
      ['How to play', ['White moves first. Tap one of your pieces to see where it can go, then tap a square. You win by checkmate: the enemy king is attacked and cannot escape.', 'A game is drawn by stalemate, by the same position appearing three times, after 50 moves without a capture or pawn move, or when too few pieces are left to mate.']],
      ['Tips', ['Bring your knights and bishops out early, fight for the four centre squares and castle before you attack.', 'Before every move, ask what your opponent’s last move threatens.']],
    ],
    questions: COMMON_QUESTIONS,
  },
  {
    path: '/play/reversi/',
    games: ['reversi'],
    title: 'Reversi Online Free: vs Computer or a Friend',
    description: 'Play Reversi, the classic disc-flipping strategy game, free online against the computer or with a friend. No sign-up and no app.',
    heading: 'Reversi online against the computer or a friend',
    label: 'Reversi',
    intro: 'Surround your opponent’s discs to turn them into yours.',
    sections: [
      ['How to play', ['Place a disc so that one or more of your opponent’s discs sit in a straight line between it and another of yours. Those discs flip to your colour. The dots show where you may play.', 'If you have no move, your turn is skipped. When neither player can move, the one with more discs wins.']],
      ['Strategy', ['Corners can never be flipped back, so aim for them and avoid the squares next to an empty corner.', 'Early in the game, fewer discs is often better: it leaves your opponent with fewer good moves.']],
    ],
    questions: COMMON_QUESTIONS,
  },
  {
    path: '/play/connect-four/',
    games: ['connect4'],
    title: 'Connect Four Online: 4 in a Row vs Computer or Friend',
    description: 'Play 4 in a row free online against the computer or with a friend. Drop discs, block your opponent and connect four. No sign-up.',
    heading: 'Connect Four online against the computer or a friend',
    label: 'Connect Four',
    intro: 'Four in a row on a board 7 wide and 6 high.',
    sections: [
      ['How to play', ['Players take turns dropping a disc into a column, where it falls to the lowest free space. The first to line up four across, down or diagonally wins. A full board with no line is a draw.']],
      ['Strategy', ['The centre column is part of the most lines, so it is the best place to start.', 'Make two threats at once: your opponent can only block one of them.']],
    ],
    questions: COMMON_QUESTIONS,
  },
  {
    path: '/play/tic-tac-toe/',
    games: ['tictactoe'],
    title: 'Tic-Tac-Toe Online: vs Computer or 2 Player (Free)',
    description: 'Play Tic-Tac-Toe (noughts and crosses) free online against the computer or with a friend on another phone. No sign-up.',
    heading: 'Tic-Tac-Toe online against the computer or a friend',
    label: 'Tic-Tac-Toe',
    intro: 'Noughts and crosses against the computer, or with a friend on their own phone.',
    sections: [
      ['How to play', ['Players take turns marking a square on a 3 by 3 grid. Whoever starts plays X. The first to get three in a row, column or diagonal wins. If all nine squares fill up first, it is a draw.', 'In a rematch, the other player starts.']],
      ['Tips to stop losing', ['Take a corner when you start: it gives your opponent the most ways to go wrong. If they start in a corner, answer in the centre.', 'Look for a fork, a move that creates two winning lines at once, and block theirs before it appears. On hard, the computer never loses.']],
    ],
    questions: COMMON_QUESTIONS,
  },
  {
    path: '/play/dots-and-boxes/',
    games: ['dots'],
    title: 'Dots and Boxes Online: vs Computer or 2 Player (Free)',
    description: 'Play Dots and Boxes free online against the computer or with a friend. Draw lines and claim the most boxes. Works on any phone.',
    heading: 'Dots and Boxes online against the computer or a friend',
    label: 'Dots and Boxes',
    intro: 'Draw lines, close boxes, claim the board. A 4 by 4 game for two.',
    sections: [
      ['How to play', ['Players take turns drawing one line between two neighbouring dots. Draw the fourth side of a box and it is yours, and you move again.', 'When all 16 boxes are taken, the player with more boxes wins. Eight each is a draw.']],
      ['Strategy', ['Early on, avoid drawing the third side of a box, because that hands it to your opponent.', 'When no safe line is left, give away the shortest chain of boxes. In a long chain of three or more, you can take all but the last two and leave those, so that your opponent has to open the next chain for you.']],
    ],
    questions: COMMON_QUESTIONS,
  },
];

function card(game, page) {
  const c = CARDS[game];
  // On a game's own page the name is not a link back to the same page.
  const title = page.path === c.path ? escape(c.name) : `<a href="${c.path}">${escape(c.name)}</a>`;
  return `<div class="game-card">
          <span class="icon icon-${game}" aria-hidden="true">${c.icon}</span>
          <div><h2>${title}</h2><span class="tag">${c.level}</span><p>${escape(c.text)}</p></div>
          <div class="actions">
            <button type="button" class="primary" data-solo="${game}">Vs computer</button>
            <button type="button" class="secondary" data-host="${game}">With a friend</button>
          </div>
        </div>`;
}

function app(page) {
  return `<p id="error" role="alert" hidden></p>
    <noscript><p>The games need JavaScript.</p></noscript>

    <form id="name-screen" class="card" hidden>
      <p id="invite-note" class="note" hidden></p>
      <label for="name">Your name</label>
      <input id="name" maxlength="20" autocomplete="nickname" required>
      <button class="primary">Start playing</button>
    </form>

    <section id="menu-screen">
      <div class="cards">
        ${page.games.map((g) => card(g, page)).join('\n        ')}
      </div>
      <form id="join-form" class="card">
        <h2>Join a friend&rsquo;s game</h2>
        <label for="code">Room code</label>
        <input id="code" maxlength="5" autocapitalize="characters" autocomplete="off" spellcheck="false" required>
        <button class="secondary">Join</button>
      </form>
      <button type="button" class="link" id="change-name">Change name</button>
    </section>

    <section id="lobby-screen" class="card" hidden>
      <p class="note">Room code</p>
      <p id="room-code" class="code"></p>
      <button class="primary" id="share">Send invite link</button>
      <button class="secondary" id="copy">Copy link</button>
      <p class="note">Waiting for your friend to join&hellip;</p>
      <button class="link" data-leave>Close room</button>
    </section>

    <section id="game-screen" hidden>
      <div class="players">
        <div id="player-0" class="player"><span class="who"></span><span class="info"></span></div>
        <div id="player-1" class="player"><span class="who"></span><span class="info"></span></div>
      </div>
      <p id="status" aria-live="polite"></p>
      <div id="board"></div>
      <div id="promotion" hidden></div>
      <label id="level-row" hidden>Computer level
        <select id="level"><option value="easy">Easy</option><option value="medium">Medium</option><option value="hard">Hard</option></select>
      </label>
      <button class="primary" id="rematch" hidden>Play again</button>
      <button class="secondary" id="tell" hidden>Share these games</button>
      <button class="link" id="leave" data-leave>Leave game</button>
    </section>`;
}

function structured(page, siteUrl, author) {
  const url = siteUrl + page.path;
  const trail = [['Home', '/'], ['Games', '/play/']];
  if (page.path !== '/play/') trail.push([page.label, page.path]);
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebApplication',
        name: page.heading,
        url,
        description: page.description,
        applicationCategory: 'GameApplication',
        operatingSystem: 'Any',
        offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
        author: { '@type': 'Person', '@id': `${siteUrl}/#person`, name: author, url: `${siteUrl}/` },
      },
      ...(page.games.length > 1
        ? [{ '@type': 'ItemList', itemListElement: page.games.map((g, i) => ({ '@type': 'ListItem', position: i + 1, name: CARDS[g].name, url: siteUrl + CARDS[g].path })) }]
        : []),
      { '@type': 'BreadcrumbList', itemListElement: trail.map(([name, path], i) => ({ '@type': 'ListItem', position: i + 1, name, item: siteUrl + path })) },
      { '@type': 'FAQPage', mainEntity: page.questions.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) },
    ],
  };
}

// `extra` is the analytics tag, or ''.
export function playHtml(page, { siteUrl, author, extra = '' }) {
  const url = siteUrl + page.path;
  const image = `${siteUrl}/play/share.png?v=2`;
  const others = PLAY_PAGES.filter((p) => p !== page);
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${escape(page.title)}</title>
<meta name="description" content="${escape(page.description)}">
<link rel="canonical" href="${escape(url)}">
<meta property="og:type" content="website">
<meta property="og:title" content="${escape(page.title)}">
<meta property="og:description" content="${escape(page.description)}">
<meta property="og:url" content="${escape(url)}">
<meta property="og:image" content="${escape(image)}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" type="image/png" href="/favicon-32x32.png">
<link rel="icon" type="image/png" sizes="192x192" href="/favicon-192.png">
<link rel="stylesheet" href="/play/play.css?v=3">
<script type="application/ld+json">${JSON.stringify(structured(page, siteUrl, author)).replace(/</g, '\\u003c')}</script>
<script>var q=new URLSearchParams(location.search).get('room');if(q){window.playInvite=q;try{sessionStorage.setItem('play-invite',q)}catch(e){}history.replaceState(null,'',location.pathname)}</script>
${extra}
</head>
<body>
<main>
  <header>
    <a href="/" class="home">&larr; ${escape(author)}'s portfolio</a>
    <h1>${escape(page.heading)}</h1>
    <p class="intro">${escape(page.intro)}</p>
  </header>

  ${app(page)}

  <p class="privacy">No sign-up and no score history. Names and the board are kept only while a room is open.</p>

  <article>
    ${page.sections.map(([h, texts]) => `<h2>${escape(h)}</h2>${texts.map((t) => `<p>${escape(t)}</p>`).join('')}`).join('\n    ')}
    <h2>Questions</h2>
    ${page.questions.map(([q, a]) => `<h3>${escape(q)}</h3><p>${escape(a)}</p>`).join('\n    ')}
    <h2>More</h2>
    <ul>
      ${others.map((p) => `<li><a href="${p.path}">${escape(p.heading)}</a></li>`).join('\n      ')}
      <li><a href="/">Built by ${escape(author)}: see the portfolio and projects</a></li>
    </ul>
  </article>
</main>
<script type="module" src="/play/play.js?v=3"></script>
</body>
</html>
`;
}
