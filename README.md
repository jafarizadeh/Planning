# Planning — personal app (v3.0)

Planning is a mobile-first Progressive Web App for morning and evening shifts
and monthly pay. The personal app uses `app/personal`. The employer app is
separate on `app/equipe`.

## Calendar and history

- **Calendrier** shows the month's pay and worked days above the calendar.
  Tap a date to edit its two shifts or **Aujourd’hui** to open today's editor.
  The editor shows the day and month totals. Use its arrows to move between
  days. Changes save automatically.
- Tap the month heading to choose a month and year. The calendar arrows move
  one month at a time.
- In split payment mode, tap **Fiche de paie** for the cap and progress meter.
  **Enveloppe** stays locked until the amount above the cap is positive.
  Tap to reveal that amount and tap again to hide it.
- **Historique** lists recorded months and their pay details in a separate tab.
  Tap a month to return to its calendar.

## Appearance

The five palettes are available only at the top of **Réglages**. Tap a swatch
under **Palette de couleurs** to apply **Océan** (default), **Terracotta**,
**Cinéma**, **Olive** or **Soleil** immediately. Choose **Clair** or **Sombre**
independently under **Apparence**. New installations start in dark mode.
Existing appearance preferences are preserved.

The palette is stored on this device under `planning-palette-v1` and shared
across open tabs. If storage is unavailable, the selection applies to the
current page. It stays separate from work records, pay settings and backups.

**Réglages → Ambiance d’hiver** adds winter details to the landscape in the
pay summary. With winter mode on, tap the right side of the landscape to see
the sleigh. The winter switch defaults to on, works year-round and saves its
own local preference under `planning-winter-theme-v1`.

## Pay and settings

**Réglages → Rémunération** offers two modes.

- **Par créneau** pays a flat rate per worked shift (default €40).
- **À l’heure** uses an independent hourly rate (default €10/hour).

Settings save **automatically**. **Mode de calcul** (shift/hourly) and
**Versement** (single/split) apply to every month, even when changed while
viewing an earlier month. If worked shifts exist, a confirmation explains
that switching either mode recalculates pay using each month's own rates
and times. Cancelling restores that switch and leaves other saved edits intact.
Work statuses and personal times are preserved.

### Languages and shift labels

The language picker supports **French (default), English, German, Persian,
Spanish, Simplified Chinese (简体中文), Hindi (हिन्दी) and Urdu (اردو)**.
Language selection saves automatically, survives reloads and backup restoration,
and remains available offline. It never converts payroll from EUR to another
currency or changes recorded dates, work times or pay values.

Urdu and Persian use right-to-left layout. Calendars remain Gregorian, and
clock values and time wheels keep their left-to-right numeric order. Manrope
is bundled locally in `manrope.ttf` under the [SIL Open Font License 1.1](manrope-OFL.txt).
System fonts cover additional scripts.

Shift labels follow the selected language. Their keys remain `morning` and
`evening`. Backup imports and exports preserve legacy custom-name metadata.
`language-config.mjs` is the shared registry for validation, the calendar and
the language picker.

### Automatic settings

- Language, first weekday, theme and confirmed mode changes save immediately.
- Rates save 450 ms after typing stops, when the field loses focus, and before
  leaving Settings, hiding the page or exporting a backup.
- Amounts must be between 0 and 100,000 with up to two decimal places. Empty
  or invalid drafts show inline feedback. Leaving restores the last valid value.
- A status shows when changes are saving, saved, invalid or unsaved. If
  localStorage fails, the app can save to IndexedDB. If both fail, it retries
  on focus, reconnection or return to the app.

Rates, payslip caps and default schedules belong to each recorded month. Editing
an earlier month keeps the defaults for future months intact.

### Default hours and personal overrides

In hourly mode, set **Horaires par défaut** in Settings. The starting values
are **10:00–14:00** for Matin and **18:00–22:00** for Soir. Only worked shifts
earn pay. Tap **Début** or **Fin** on a worked shift, choose a time on the
24-hour wheels and tap **Valider**. Equal or overlapping default times stay
as drafts until corrected.

A personal start or end overrides that month's default for that boundary.
**Par défaut** in the time picker resets that boundary. The per-shift reset
restores both. Changing default hours, mode or work status keeps personal
times intact. For example, 09:15–12:45 at €10/hour pays €35 for 210 minutes.

### Calculation rules

- Each worked shift counts as half a day. A bar marks a worked shift, a solid
  dot marks rest and a hollow dot marks an unrecorded shift.
- Hourly pay uses exact minutes and rates in cents. The app rounds the monthly
  sum once to the nearest cent.
- **Versement → En une fois** hides the payslip, envelope, cap and meter.
  **En deux fois** applies the cap. For example, €800 with a €711 cap gives
  €711 on the payslip and €89 in the envelope. Hidden fields stay disabled
  and retain their saved values.
- For months with default hours, an end earlier than the start crosses midnight
  and shows +1 day. The shift belongs to its start date and month. Older manual
  entries keep their overnight rules until edited.
- Missing, equal or overlapping times are flagged and excluded from hourly pay.
  Durations use the entered clock times without adjustments for unpaid breaks,
  overtime, taxes or daylight saving time.

### History and storage

Work records stay on the device in localStorage and IndexedDB. Archive schema 5
stores global modes, both rates, monthly schedules and overrides. Versions
1–4 still import. Conflicts keep current records, monthly values and global
mode choices. Historical manual entries with missing times remain pending.

Export a separate backup before clearing browser data or changing devices.
Automatic saving is local to this device.

## Run locally

```sh
python3 -m http.server 8080
```

Open `http://localhost:8080`. The optional `run.py` starts a narrow desktop
Chrome window on Ubuntu, using the app's dedicated local profile.

## Tests

```sh
node --test tests.mjs hourly-tests.mjs default-pay-tests.mjs global-modes-tests.mjs languages-tests.mjs release-build-tests.mjs
```

Run the optional mobile browser checks with Puppeteer.

```sh
# Serve this directory separately before running the browser tests.
PLANNING_TEST_URL=http://127.0.0.1:8080/ node hourly-browser-test.cjs
PLANNING_TEST_URL=http://127.0.0.1:8080/ node default-pay-browser-test.cjs
PLANNING_TEST_URL=http://127.0.0.1:8080/ node global-modes-browser-test.cjs
PLANNING_TEST_URL=http://127.0.0.1:8080/ node history-layout-browser-test.cjs
PLANNING_TEST_URL=http://127.0.0.1:8080/ node settings-autosave-browser-test.cjs
PLANNING_TEST_URL=http://127.0.0.1:8080/ node languages-browser-test.cjs
PLANNING_TEST_URL=http://127.0.0.1:8080/ node icons-browser-test.cjs
PLANNING_TEST_URL=http://127.0.0.1:8080/ node palette-browser-test.cjs
PLANNING_TEST_URL=http://127.0.0.1:8080/ node winter-browser-test.cjs
PLANNING_TEST_URL=http://127.0.0.1:8080/ node install-count-browser-test.cjs
```

Set `PUPPETEER_MODULE` to an installed Puppeteer module when it is outside the
normal Node module path. Set `CHROME_PATH` when Chrome is not at
`/usr/bin/google-chrome`. Browser tests use a temporary browser profile and
synthetic work records, never the user's actual profile. Screenshots go to
`PLANNING_SCREENSHOTS` (default `/tmp`).

## Prepare a release

```sh
python3 prepare_publish.py
```

The builder writes static assets to `publish/` and excludes tests, work data,
backups and screenshots. Deployment is separate. Check real phones separately
from desktop browser emulation.

## Interface icons

The inline Tabler sun and moon icons are shared by the appearance controls and
the morning and evening shifts. Decorative SVGs are hidden from screen readers.
The labels are localized.

## Installation counter

Tap the group icon beside **Planning** to see the full count and what it
measures. A clock marks the last known count when the service is unreachable.
An unknown count displays a dash. The static development server has no counter API.

A browser visit only reads the shared count. An installation event or a launch
in standalone mode registers the app once per storage profile. Existing
installations are included when next opened in that mode and online. Clearing
site data, using another device or a separate browser profile can lead to
more than one registration per person. Uninstalling does not subtract from the
total. Clients with Global Privacy Control enabled do not register. These are
client-reported installations, not authenticated users.

A random UUID stays on the device until the server confirms the registration.
Retries use the same UUID. The browser then retains only a registration marker
and the last displayed total. The private Blob store keeps a set of SHA-256
digests to handle retries and concurrent submissions. The API returns just
the total. It never uses the work archive, pay, backups or analytics events.

## Web Analytics

The two production domains load Vercel Web Analytics after the app has loaded
online. Only visits to the app entry page are counted. The loader skips URLs
with parameters or fragments, detailed referrers and browsers signaling Global
Privacy Control. The analytics script is outside the offline cache.

No custom events are sent for shifts, pay, settings, exports or installations.
The [Vercel dashboard](https://vercel.com/jafarizadeh89-2733/planning/analytics)
reports visitors and page views. These metrics cannot establish the number of
people who installed the app.

## Safe PWA updates

Web updates do not require a reinstall. Planning checks for changes on return,
reconnection and hourly in the foreground. When a different version finishes
installing, choose **Update now** or **Later**. Updating waits for the editor,
wheels and pickers to close, valid settings to save and a matching local archive
snapshot to be available. The previous app shell stays cached for other tabs.
Offline users keep their installed version until they reconnect.

### GitHub and Vercel

For the [personal site](https://planning-xi-ruby.vercel.app), connect
[jafarizadeh/Planning](https://github.com/jafarizadeh/Planning/tree/app/personal)
to the existing `planning` project in **Project Settings → Git**. Use
`app/personal` as the production branch. The `main` branch contains the index
and `app/equipe` contains the employer app.

Use **Other** as the framework preset, the repository root as the project root,
`node prepare_publish.mjs` as the build command and `publish` as the output
directory. Use Node.js 22 or later and `npm ci --ignore-scripts` for the
server dependency. Connect a private Vercel Blob store to this project. The
function at `api/installations.mjs` uses the server-only `BLOB_READ_WRITE_TOKEN`
and separates production from preview data using `VERCEL_ENV`. Keep the API,
server files and dependencies outside the static output.

The Python wrapper runs the same dependency-free Node builder. Its fingerprint
of public assets determines `version.json` and the service worker cache name.
GitHub Actions runs unit and build checks on pushes to `app/personal`. Review
changes before pushing to the production branch.

To check the PWA update flow on Ubuntu, run `node pwa-update-browser-test.cjs`.
For the v2 to v3 migration check, keep a separate v2 `publish/` directory and
build v3 in this checkout first. Both builds are served from one test origin.

```sh
node prepare_publish.mjs
PLANNING_BASE_DIR=/path/to/v2/publish node v3-upgrade-browser-test.cjs
```
