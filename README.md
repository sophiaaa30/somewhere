# Somewhere

**Places to go. Memories to keep.**

Somewhere is a local-first personal trip planner and memory collection web app. It covers half-day, day and multi-day trips. The interface supports English and Traditional Chinese.

## Run locally

Requires Node.js 22.12+.

```sh
npm ci
npm run dev
```

Use `npm run build` and `npm run preview` to try the production build, including the service worker. The `dist/` directory is suitable for an HTTPS static host. Hash URLs support refreshing nested views on static hosting. Keep the same origin when upgrading to retain access to the existing database.

## Main workflows

- **Home** shows the next trip, recent memories, recently saved place and travel totals. Start a new trip with **Plan a trip**.
- **Trips** supports planning, an activity inbox, manual ordering and day moves, expenses, bookings and notes. Trip dates are calendar dates; rescheduling preserves relative activity days.
- **Places** is a reusable collection. Adding a place to a trip copies the activity details into that trip.
- **Memories** contains completed travel records, batch photo import and a reading view. Trip covers may reference album photos independently.
- **Journal** supports standalone or linked entries, rich text, photos and local autosave.
- **Settings** covers language, currency, photo quality, browser storage estimates, ZIP export and restore, offline installation and a separate demo database.

## Local data

Personal information resides in IndexedDB for the current browser profile and origin. An initial online load is needed for the production PWA to cache. Maps links need an internet connection. Export a ZIP to move records to another device or keep a backup. Restore validates the ZIP and replaces the target database in a transaction. Try replacement in an isolated browser profile when checking a backup.

Photo import accepts browser-decodable images and resizes them locally. HEIC compatibility depends on the browser. This version uses a memory-based ZIP processor, which may exceed available memory with a large album. There is no automatic cross-device sync.

The demo is available in Settings or by opening `?demo=1#/`; its IndexedDB database is separate from the personal one.

See [decisions](docs/DECISIONS.md) and [acceptance scenarios](docs/ACCEPTANCE.md). The original architecture proposal in [TECHNICAL.md](docs/TECHNICAL.md) lists candidate technologies. The implementation uses Vite, JavaScript, Dexie, Lucide, JSZip and Workbox.

## GitHub Pages

Set the repository's **Settings → Pages → Build and deployment → Source** to **GitHub Actions**. The Pages workflow builds and deploys on pushes to `main`, and can also be run manually from **Actions**. The deployed PWA supports repository subpaths.

## V1.1 · First delivery

The home dashboard pairs the Little World illustration with Where to next?, visited / saved place counts, and local memory rediscovery. The settings icon opens Settings directly, including Getting started. Memories includes travel statistics, favourite trips and linked journal summaries. Journal remains independently accessible.

The existing database and ZIP format are used. Favourite status and any existing nickname, avatar photo reference or onboarding preference are included in a full backup. The update notice lets users choose when the installed app reloads.
