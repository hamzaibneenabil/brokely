# Brokely — student money, sorted

A real, installable Android app: offline-first student finance tracker.
Know what you can spend today — without the guilt trip.

## Install (sideload)

1. Copy **`brokely.apk`** to your Android phone.
2. Tap it. Android will ask to allow installs from your file manager/browser — allow it.
3. Install → open **Brokely**. Pick Bangladesh or Global, sample month or fresh start.

Requires Android 7.0+ (API 24). The APK is **debug-signed**: perfect for
installing on your own phone and sharing with friends, but Google Play needs a
release-signed AAB + your Play developer account (see below).

## What's inside

- **Today** — total balance across accounts, safe-to-spend with tap-to-see maths
  (balance − bills − goal set-asides − what you owe − buffer, ÷ days left),
  one-tap favourites, next bill, recent activity.
- **Add money instantly** — Add money / Borrowed / Lent / Spent quick actions,
  centre **+** "What happened?" picker, and type-it entries:
  `cha 20`, `borrowed 500 from Rahim`, `received 1000 bkash`.
- **Names everywhere** — what you spent on, where money came from, who it
  involves. Create your own names inline (＋ New), repeat chips remember your
  habits, quick amounts ৳20/50/100/500.
- **People** — who you owe and who owes you, net position, per-person hisab
  history, Pay back / Got it back with partial amounts.
- **Plan** — budgets with rollover + cover-overspend, goals and semester/exam
  fees with required-per-month, recurring bills, split bills with exact shares
  and fewest-payments settle-up.
- **Activity** — list + calendar, search, filter, edit / duplicate / delete
  with undo.
- **You** — insights (where it went / where it came from, tap a name for its
  hisab), accounts, rename/merge names, currency picker (৳ default, ⓑ $ € £ ₹
  Rs none), Bangladesh/Global presets, dark/light, hide balances.
- **Your data** — CSV export and full JSON backup export/import, saved to
  Downloads. Honest maths throughout: borrowed ≠ income, lent ≠ spending,
  transfers ≠ either, split shares exact to the poisha.

## Privacy

Offline-first. **No internet permission at all** — the app cannot phone home.
No account, no bank login, no tracking. All data lives in the app's on-device
storage. Export a backup before uninstalling or switching phones.

## Project layout

```
project/
  app/src/main/java/app/brokely/MainActivity.java   Android WebView shell + file bridge
  app/src/main/assets/index.html                    app entry
  app/src/main/assets/css/app.css                   Hume dark quiet-luxury design
  app/src/main/assets/js/core.js                    pure money maths (unit-tested)
  app/src/main/assets/js/app.js                     UI, flows, state (localStorage)
  app/src/main/res/                                 launcher icons, theme
  tests/core.test.js                                Node tests for the maths
  build-apk.sh                                      build APK without Gradle
  build.gradle / app/build.gradle / settings.gradle Gradle project (AGP 8.5.2)
docs/                                               screenshots
```

## Build it yourself

**Option A — Android Studio (easiest):** open `project/`, let it sync, Run ▶,
or Build → Build APK(s). Needs JDK 17 + Android SDK 34.

**Option B — command line, no Gradle:**

```bash
export JAVA_HOME=/path/to/jdk17
export ANDROID_HOME=/path/to/android-sdk   # build-tools 34 + platform 34
cd project && ./build-apk.sh               # -> project/brokely.apk
```

**Option C — Gradle CLI:** `gradle assembleDebug` (Gradle 8.7).

**Run the maths tests:** `node project/tests/core.test.js` (43 checks:
classification, balances + transfer fees, exact splits, settle-up,
safe-to-spend, rollover, quick-text parsing, CSV escaping).

**Try the web app alone:** open `project/app/src/main/assets/index.html`
in any browser — same app, data in that browser's localStorage.

## Going to Google Play later

1. Create a Play Console developer account ($25 one-time).
2. Generate your own release keystore — keep it safe forever; updates must be
   signed with the same key.
3. Build a signed **AAB**: Android Studio → Build → Generate Signed App Bundle.
4. Store listing, privacy policy (easy: "no data collected"), screenshots in
   `docs/`, then submit for review.

## Design

Hume quiet-luxury: flat near-black `#101011`, frosted charcoal cards,
ember-orange pilot-light accent, geometric ember b logo, sage for money-in, floating pill nav
(Today · Activity · + · Plan · You), aligned ৳, smooth press with no layout
shift. Global design with Bangladesh as a first-class preset.

*Brokely 1.2.3 · app.brokely · minSdk 24 · targetSdk 34*
