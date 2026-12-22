# Connecting Search Console and Analytics

Both servers are installed in `%LOCALAPPDATA%\google-mcp` and registered for this
project in Claude Code. They need one sign-in from you.

## Sign in (about 10 minutes, once)

1. Open <https://console.cloud.google.com/> and create a project, e.g. `portfolio-seo`.
2. APIs & Services > Library: enable **Google Search Console API**,
   **Google Analytics Admin API** and **Google Analytics Data API**.
3. Google Auth Platform (OAuth consent screen): choose **External** and fill in the
   app name and your email. Under Audience, press **Publish app**. Left in
   "Testing", the sign-in expires after 7 days. You will see an "unverified app"
   warning when signing in, because it is your own unreviewed app.
4. Clients > Create client > **Desktop app**. Download the JSON and save it as
   `%LOCALAPPDATA%\google-mcp\client_secret.json`.
5. In a terminal:

       & "$env:LOCALAPPDATA\google-mcp\ga\Scripts\python.exe" "$env:LOCALAPPDATA\google-mcp\login.py"

6. Sign in with the Google account that owns Search Console, then restart Claude Code.

The saved sign-in can change your Search Console and Analytics. Keep the folder
private and never commit it.

## What can then be done for you

| Task | Possible? |
|---|---|
| Read searches, clicks, indexing status | Yes |
| Submit the sitemap (after the new site is live) | Yes |
| Create the Analytics property and web data stream | Yes, with a short script after sign-in |
| Analytics reports | Yes |
| "Request indexing" button | No. Google offers no API for it on ordinary pages |
| Add a new Search Console property | Not through the server as configured; a short script or by hand |

After the Analytics property exists, put its `G-...` ID in CMS > SEO > Settings and
publish. Analytics sets cookies; visitors in some places (the EU, for one) are
entitled to be asked first, and no consent banner is built.

## Publishing the app (after the new site is live)

Publishing makes the sign-in permanent; in "Testing" it expires every 7 days.
The pages must be live first: deploy, then press **Publish site** in the CMS.

In Google Cloud > Google Auth Platform > **Branding**:

| Field | Value |
|---|---|
| App name | Portfolio SEO |
| User support email | your address |
| Application home page | https://hammadansari.com.np/ |
| Privacy policy link | https://hammadansari.com.np/privacy/ |
| Terms of service link | https://hammadansari.com.np/terms/ |
| Authorised domain | hammadansari.com.np |
| Developer contact | your address |

Leave the logo empty (a logo triggers a brand review). Save, then **Audience** >
**Publish app**, and sign in once more. Google verification is not needed for
your own use: you will still see the "unverified app" warning at sign-in.
