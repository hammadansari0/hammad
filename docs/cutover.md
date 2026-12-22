# Going live

## Before anything else

- **Switch the server to Node 22.** cPanel > Setup Node.js App > the `hammad-app`
  application > Node.js version 22 > Save. The database is now SQLite, built into
  Node 22.13 and newer. The deploy checks this and stops if it isn't so. If your
  host doesn't offer Node 22, don't deploy; the database layer needs changing.
- If your cron job runs Node by a full path (`.../nodevenv/hammad-app/20/...`),
  change `20` to `22`.
- Keep the `DB_*` lines in `server/.env` for now: they are how the first deploy
  finds the old data.
- Optional, for new-mail notifications: run `npx web-push generate-vapid-keys`
  in `server/` and put the two keys in `server/.env` as `VAPID_PUBLIC_KEY` and
  `VAPID_PRIVATE_KEY`.

## A. Deploy (the public site does not change yet)

1. In the server's `server/.env`, check `NODE_ENV=production`. Leave `WEB_ROOT` unset.
2. Copy the current content somewhere, if you want a way back:
   `curl https://hammadansari.com.np/api/sections > sections-before.json`
3. Push to `main`. Both deploys run. The CMS one runs `npm run migrate`, which creates
   `server/data/cms.sqlite`, copies everything from MySQL into it (your login,
   sections, messages) and prints a row count per table. MySQL is only read. If
   the copy fails, the app is not restarted.
4. In the CMS, check every entry under Content and Pages. Experience and Education
   arrive hidden, as they are today. Check the dates. Read the new **Privacy
   Policy** and **Terms of Use** pages: they are published under your name.
5. Open Preview, then press **Publish site**. From this moment the public domain
   serves the new static pages (still through Node).

To undo step 5: delete `server/published-manifest.json` and the `site/` folder on
the server. The old build is served again.

## B. Serve the site without Node

1. Save a copy of the public domain's `.htaccess`.
2. Set `WEB_ROOT` in `server/.env` to the full path of the public domain's folder,
   restart the app, and press **Publish site**.
3. Move any old `index.html` or `assets/` you no longer need out of that folder.
   Publishing overwrites files with the same name and leaves all others.
4. Replace the Passenger lines in that `.htaccess` using `docs/htaccess.example`.
   Do not touch the CMS subdomain's `.htaccess`.
5. Check: every menu page, a project page, a made-up address (should say "Page not
   found"), the contact form, and the CMS.

To undo: put the saved `.htaccess` back.

## C. Switch on the mailbox (after step A3)

The CMS now works on the real mailbox: deleting, moving and marking mail there
does the same in webmail.

1. Keep a cron job running the sync, for example every 5 minutes:
   `cd ~/hammad-app/server && npm run poll-inbox` (with the Node environment
   activated, as your deploy script does). An existing cron job for the old
   poller keeps working.
2. Open **Mail** and press **Refresh**. A large mailbox arrives 200 messages per
   folder at a time, oldest first, so it takes several runs to catch up.
3. Once, to bring over old website messages and mail sent from the old CMS:
   `npm run import-mail-history`. It adds them to your real Inbox and Sent
   folders, and is safe to run again.
4. Send yourself a test message, reply to it, delete it, and compare with webmail.

## D. Remove the MySQL database (last, and permanent)

Only after the CMS and website have run on SQLite for a while and you have
checked your content, messages and login.

1. Download `server/data/cms.sqlite` somewhere safe. It is now the only copy.
2. In cPanel > MySQL Databases, delete the database `hammadan_cms` and the user
   `hammadan_cmsuser`. Delete nothing else there.
3. Remove the `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME` and
   `DB_SOCKET_PATH` lines from `server/.env` and restart the app.

