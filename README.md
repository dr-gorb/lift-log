# Lift Log

An offline workout tracker for a 4-day hypertrophy + golf-fitness program. Static site, vanilla JS, no build step. Hosted on GitHub Pages at `https://dr-gorb.github.io/lift-log/`.

- **Today:** stats, "Up next" in the A → B → C → D rotation, and set-by-set logging with prefilled suggestions and a rest timer.
- **History:** every session, expandable, with edit and delete.
- **Progress:** estimated 1RM and top-weight charts per exercise, recent sessions, all-time bests, sessions per week.
- **Plan:** the program and the rules.
- **Settings:** weekly goal, JSON backup, optional Google Sheet sync.

Data is stored on your phone in `localStorage` (`liftlog.v1`). On a new device the Today tab first asks whether to start fresh or load the Dec 8 trainer session, so anyone can use the app without GitHub. An in-progress workout is saved on every keystroke, so closing the tab loses nothing.

## Install on iPhone

1. Open `https://dr-gorb.github.io/lift-log/` in Safari.
2. Tap Share → **Add to Home Screen**.
3. Open it from the home screen. It runs full screen and works offline after the first load.

Tip: the rest-timer beep needs one tap in the app first (iOS rule), and iPhones ignore the vibration API.

## How progression works

Each exercise has a rep range, such as 8–12. The app looks at your last session's **working sets at the hardest weight you used** (drop sets don't count):

| What happened last time | Suggestion |
|---|---|
| Every set at that weight hit the top of the range | Go up one increment |
| Inside the range | Keep the weight, beat each set by +1 rep |
| Best set below the bottom of the range | Hold the weight; if it happens twice in a row at the same weight, drop one increment |
| Same weight 3 sessions with no rep gain | Deload ~10% or swap to a variation |

- **Assisted** lifts (assisted pull-up): the number is assistance, so everything is inverted: lower = stronger, "go up" means less assistance.
- **Bodyweight** (knee raises): progress on reps. At the top of the range, add load or slow the tempo.
- **Power** (med ball throw): no failure, no auto-progression. Add weight when every rep is explosive.
- **Dumbbells** are logged per hand.
- **PRs** use Epley estimated 1RM, `w × (1 + r/30)`. For assisted lifts, a PR is the lowest assistance with at least the minimum reps.

Tapping ✓ on an empty set fills it from the grey placeholders (the suggestion) and starts the rest timer.

## Editing the program

Everything lives in [`program.js`](program.js). Each exercise looks like:

```js
{ id: 'machine_row', name: 'Machine Row', sets: 3, min: 8, max: 12, rest: 120, inc: 5, failure: 'last', cue: 'Chest on pad, pull to lower ribs' }
```

- History is keyed by `id`. You can rename `name` freely; **don't change `id`** once you've logged it.
- Optional fields: `type: 'assisted' | 'bodyweight' | 'power'`, `perHand: true`, `perSide: true`, `dropLast: true`.
- `failure`: `last`, `all`, `near` or `none` (see the Plan tab).
- How-to guides (the "How to do it" dropdown) live in [`guides.js`](guides.js), keyed by the same `id`. Start/finish photos are `images/guides/<id>-0.jpg` and `-1.jpg`, from [free-exercise-db](https://github.com/yuhonas/free-exercise-db) (public domain). The Med Ball Rotational Throw has no photo because the database has no good match.
- After editing, bump `CACHE` in `sw.js` (for example `liftlog-v5`) and the `?v=` numbers in `index.html` so phones pick up the change. The app reloads itself once when the update installs.

## GitHub backup (recommended)

Saves your whole history to one file (`lift-log.json`) in a **private** GitHub repository. The app loads it when it opens and saves after every workout, edit or delete. Set it up on each device you use and they stay in sync. If a phone is wiped, set it up again and your history comes back.

1. Create a **private** repository, for example `dr-gorb/lift-log-data`. Leave it empty.
2. Create a token: GitHub → Settings → Developer settings → **Fine-grained tokens** → Generate new token.
   - Repository access: **Only select repositories** → `lift-log-data`.
   - Permissions → Repository permissions → **Contents: Read and write**. Nothing else.
   - Pick an expiry (up to a year) and copy the token.
3. In Lift Log → Settings → **GitHub backup**, enter `dr-gorb/lift-log-data` and paste the token. Tap **Sync now**.

The token is stored only on that device and can only touch that one repository. If it expires, sync shows "token rejected": make a new one and paste it in. Logging works offline as always; changes sync the next time the app is online. If two devices change things at once, both changes are kept (deletes win over older copies).

## Google Sheet sync (optional)

Mirrors your log into a spreadsheet, one row per set.

1. Create a new Google Sheet → **Extensions → Apps Script** → replace the code with [`apps-script/Code.gs`](apps-script/Code.gs) → Save.
2. **Project Settings → Script properties → Add**: `TOKEN` = a long random secret.
3. **Deploy → New deployment → Web app**. Execute as **Me**, Who has access **Anyone**. Copy the `/exec` URL.
4. In Lift Log → Settings, paste the URL and token. Tap **Push to Sheet**.

After that, each finished workout auto-pushes. **Pull from Sheet** merges rows back by session id (useful on a new phone). Columns: `session_id, date, day_id, day_name, exercise_id, exercise, set, weight, reps, rir, start, end, notes`. Push replaces the whole "Log" tab, so edit data in the app, not the sheet.

## Backup

Settings → **Export JSON** downloads everything. **Import JSON** merges by session id, so importing twice is safe.

## Files

```
index.html  styles.css  app.js  program.js  guides.js  manifest.json  sw.js
icons/      apps-script/Code.gs
```

## Run locally

```sh
python3 -m http.server 8000   # then open http://localhost:8000
```
