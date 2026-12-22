// The /play/ pages: the game itself plus the text people search for. They are
// plain HTML (no React) so they open fast on a phone; play.js runs the game.

const escape = (value) =>
  String(value ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

const NAMES = { tictactoe: 'Tic-Tac-Toe', dots: 'Dots and Boxes' };

const COMMON_QUESTIONS = [
  ['Do I need to sign up or install an app?', 'No. It runs in your phone or computer browser. You only type the name your friend will see.'],
  ['How do I play with a friend on another phone?', 'Enter your name, host a game and send the invite link. Your friend opens it, types a name and the game starts. They can also type the five-letter room code.'],
  ['Are results or scores saved?', 'No. There is no score history. Names and the board are kept only while the room is open, and an idle room closes after 30 minutes.'],
];

export const PLAY_PAGES = [
  {
    path: '/play/',
    games: ['tictactoe', 'dots'],
    title: 'Free 2 Player Games Online: Play with a Friend, No Sign-Up',
    description: 'Play Tic-Tac-Toe and Dots and Boxes online with a friend on your phone. Send a link and start. Free, no sign-up, no app to install.',
    heading: 'Play 2 player games with a friend',
    label: 'Games',
    intro: 'Two quick pencil-and-paper classics for two phones. Create a room, send the link and play.',
    sections: [
      ['Which game should we play?', ['Tic-Tac-Toe takes under a minute, so it suits a quick rematch. Dots and Boxes takes a few minutes and rewards planning ahead.']],
    ],
    questions: COMMON_QUESTIONS,
  },
  {
    path: '/play/tic-tac-toe/',
    games: ['tictactoe'],
    title: 'Tic-Tac-Toe Online: 2 Player Game with a Friend (Free)',
    description: 'Play 2 player Tic-Tac-Toe (noughts and crosses) online with a friend. Share a link and play on any phone. Free and without sign-up.',
    heading: 'Tic-Tac-Toe online with a friend',
    label: 'Tic-Tac-Toe',
    intro: 'Noughts and crosses for two players, each on their own phone.',
    sections: [
      ['How to play', ['Players take turns marking a square on a 3 by 3 grid. The host plays X and the guest plays O. The first to get three in a row, column or diagonal wins. If all nine squares fill up first, it is a draw.', 'In a rematch, the other player starts.']],
      ['Tips to stop losing', ['Take a corner when you start: it gives your friend the most ways to go wrong. If they start in a corner, answer in the centre.', 'Look for a fork, a move that creates two winning lines at once, and block theirs before it appears. Two players who make no mistakes will always draw.']],
    ],
    questions: COMMON_QUESTIONS,
  },
  {
    path: '/play/dots-and-boxes/',
    games: ['dots'],
    title: 'Dots and Boxes Online: 2 Player Game with a Friend (Free)',
    description: 'Play Dots and Boxes online with a friend. Take turns drawing lines and claim the most boxes. Works on any phone, free, no sign-up.',
    heading: 'Dots and Boxes online with a friend',
    label: 'Dots and Boxes',
    intro: 'Draw lines, close boxes, claim the board. A 4 by 4 game for two players.',
    sections: [
      ['How to play', ['Players take turns drawing one line between two neighbouring dots. Draw the fourth side of a box and it is yours, and you move again.', 'When all 16 boxes are taken, the player with more boxes wins. Eight each is a draw.']],
      ['Strategy', ['Early on, avoid drawing the third side of a box, because that hands it to your friend.', 'When no safe line is left, give away the shortest chain of boxes. In a long chain of three or more, you can take all but the last two and leave those, so that your friend has to open the next chain for you.']],
    ],
    questions: COMMON_QUESTIONS,
  },
];

function app(games) {
  const host = games.map((g) => `<button class="primary" data-host="${g}">${NAMES[g]}</button>`).join('\n        ');
  return `<p id="error" role="alert" hidden></p>
    <noscript><p>The games need JavaScript.</p></noscript>

    <form id="name-screen" class="card">
      <p id="invite-note" class="note" hidden></p>
      <label for="name">Your name</label>
      <input id="name" maxlength="20" autocomplete="nickname" required>
      <button class="primary">Start playing</button>
    </form>

    <section id="menu-screen" hidden>
      <div class="card">
        <h2>Host a game</h2>
        ${host}
      </div>
      <form id="join-form" class="card">
        <h2>Join a game</h2>
        <label for="code">Room code</label>
        <input id="code" maxlength="5" autocapitalize="characters" autocomplete="off" spellcheck="false" required>
        <button class="secondary">Join</button>
      </form>
      <button class="link" id="change-name">Change name</button>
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
      <button class="primary" id="rematch" hidden>Play again</button>
      <button class="secondary" id="tell" hidden>Share these games</button>
      <button class="link" data-leave>Leave game</button>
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
      { '@type': 'BreadcrumbList', itemListElement: trail.map(([name, path], i) => ({ '@type': 'ListItem', position: i + 1, name, item: siteUrl + path })) },
      { '@type': 'FAQPage', mainEntity: page.questions.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) },
    ],
  };
}

// `extra` is the analytics tag, or ''.
export function playHtml(page, { siteUrl, author, extra = '' }) {
  const url = siteUrl + page.path;
  const image = `${siteUrl}/play/share.png`;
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
<link rel="stylesheet" href="/play/play.css?v=2">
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

  ${app(page.games)}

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
<script src="/play/play.js?v=2"></script>
</body>
</html>
`;
}
