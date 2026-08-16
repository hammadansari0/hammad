// app.js — cPanel/LiteSpeed Node.js App entrypoint.
// LiteSpeed's lsnode.js launcher always `require()`s this file, so it must stay
// CommonJS. It delegates to the real (ESM) Express server via dynamic import,
// which serves the public site (dist/), the CMS admin app (cms-dist/), uploaded
// media, and the /api routes.
import('./server/src/index.js');
