# Brokely — web app (PWA)

Student money, sorted. The same Brokely as the Android APK, as an installable
web app: total balance, safe-to-spend, Add money / Borrowed / Lent / Spent,
names + hisab, People (who you owe / who owes you), budgets, goals, bills,
splits, semester planner, insights, backup. Offline-first, no account, no
bank login, ever.

Current web version: **1.2.3** (new logo: geometric ember b on near-black,
redrawn as vector in `site/icons/logo.svg`; favicon, apple-touch, 192/512
and maskable icons regenerated). Service-worker cache: `brokely-v1.2.3`.

## What's here

- `site/` — the deployable static site (this is what you upload).
- `brokely-web.zip` — same site zipped, for drag-and-drop deploys.
- `docs/` — screenshots from verification.
- `tests/core.test.js` — money-maths tests (`node tests/core.test.js`).

## Run locally

```bash
cd site
python3 -m http.server 8000
# open http://localhost:8000
```

Any static server works (`npx serve site`, etc.). Opening `index.html`
directly as a `file://` URL mostly works, but install/offline (service
worker) needs http(s) — use a local server or deploy.

## Deploy free (pick one)

**Netlify (easiest):** go to app.netlify.com/drop and drag `brokely-web.zip`
(or the `site` folder) onto the page. Done — you get an https URL.

**Vercel:** vercel.com → Add New Project → upload/import the folder, framework
preset "Other", output directory = the site folder. Or CLI: `npx vercel deploy site --prod`.

**Cloudflare Pages:** dash.cloudflare.com → Workers & Pages → Create → Pages →
Upload assets → drop the zip/site folder.

**GitHub Pages:** create a repo, put the *contents of `site/`* in the repo
root (or a `docs/` folder), then Settings → Pages → deploy from branch.
Your URL: `https://<username>.github.io/<repo>/`. All paths in Brokely are
relative, so subpath hosting works.

HTTPS (all of the above give it free) is required for install + offline.

## Install as an app

- **Android (Chrome):** open the URL → menu → "Install app", or use the
  **Install Brokely** button in the app's You tab.
- **iPhone/iPad (Safari):** open the URL → Share → "Add to Home Screen".
- **Desktop (Chrome/Edge):** install icon in the address bar, or You tab →
  Install Brokely.

Installed, it opens standalone (no browser chrome), with the ember coin-b
icon, and works fully offline.

## Your data

- Data lives in **localStorage in that browser on that device** — nothing is
  sent anywhere; there is no server and no account.
- Clearing browser site data / uninstalling the PWA can delete it. Export a
  backup regularly: **You → Backup (JSON) → Export**.
- **Moving between web and APK:** export the JSON backup on one, import it on
  the other (You → Backup → Import). Same format both ways. CSV export is for
  spreadsheets; JSON is the full restore file.

## Web + APK: one codebase

The Android app is a thin native shell around the same HTML/CSS/JS
(`index.html`, `css/app.css`, `js/core.js`, `js/app.js`). The web build adds
only the PWA layer: `manifest.webmanifest`, `sw.js` (offline cache),
`js/pwa.js` (install prompt + update toast), icons, and browser download /
file-picker fallbacks for export/import. Fix a bug once in the shared files,
ship it to both: redeploy the site, and rebuild the APK from the Android
project. When you ship a web update, bump the `CACHE` version string in
`sw.js` — users get an "update ready" toast.

## Privacy

No analytics, no tracking, no network calls after the page loads. The
service worker only caches Brokely's own files on your device.
