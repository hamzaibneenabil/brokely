# Brokely

Student money, sorted.

Brokely is an offline-first finance tracker built for students: school, college and university. It answers one question every morning: **how much can I safely spend today?**

![Brokely logo](icons/icon-512.png)

## Why

Student money is not salary money. It comes as allowance, pocket money, tuition income, freelance gigs and family support, often irregularly. It goes out as canteen food, transport, mobile recharge, mess bills, semester fees, and money lent to friends that may or may not come back.

Most finance apps are built for salaries, bank accounts and subscriptions. Brokely is built for student life.

## Features

- **Safe-to-spend** — one clear daily number, with a full breakdown of how it was calculated
- **Total balance** across cash, bank and mobile money accounts
- **Add money / Borrowed / Lent / Spent** — amount-first quick actions
- **People hisab** — who you owe, who owes you, partial repayments, full history per person
- **Names for everything** — what you spent on, where money came from, searchable history
- **Budgets** with rollover and cover-overspend
- **Goals and semester planner** — save for exam fees, a laptop, anything
- **Bills and subscriptions** with due dates
- **Split bills** with fewest-payments settle-up
- **Favourites** — one-tap logging for your regular spends
- **Quick text** — type `coffee 120` or `borrowed 500 from Rahim`
- **Insights** — where it went, where it came from, weekly review, forecast
- **Backup** — JSON export/import and CSV export
- **Hide balances**, dark and light themes, currency picker with ৳ as default

## Privacy

No account. No bank login. No analytics. No tracking.

Your data stays on your device in local storage. Nothing is sent to a server, because there is no server.

Export a JSON backup regularly from **You → Backup**. Clearing browser data or uninstalling the app can delete local data.

## Run the web app

```bash
python3 -m http.server 8000
```

Then open `http://localhost:8000`.

Any static server works. Opening `index.html` directly mostly works, but install and offline support need http(s).

## Install as an app

- **Android (Chrome):** open the site, then menu → Install app, or use the Install button in Brokely's You tab
- **iPhone/iPad (Safari):** Share → Add to Home Screen
- **Desktop (Chrome/Edge):** install icon in the address bar

Installed, Brokely opens standalone and works fully offline.

## Android APK

Download `brokely.apk` from this repository and install it on Android 7.0 or newer. It needs zero permissions and works fully offline.

Data moves between the web app and the APK with JSON backup export/import.

## Tech

- Vanilla HTML, CSS and JavaScript. No framework, no build step
- Money maths in integer minor units, covered by automated tests
- PWA: manifest, service worker, offline cache, maskable icons
- Android: thin native shell around the same codebase

## Design

Minimal, Apple-inspired, quiet-luxury dark theme: near-black background, frosted charcoal cards, one ember-orange accent, floating pill navigation, monochrome outline icons.

## Licence

MIT. See [LICENSE](LICENSE).
