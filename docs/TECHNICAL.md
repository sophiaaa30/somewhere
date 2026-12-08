# Technical architecture (proposal, not implementation)

## Stack
React + TypeScript + Vite + Tailwind CSS; React Router HashRouter; Lucide icons; IndexedDB via Dexie; dnd kit for drag/drop; Recharts for charts; Canvas API for image processing; TipTap Core or equivalent basic rich-text editor; JSZip for backups; i18next for bilingual UI; Vite PWA Plugin; GitHub Pages static hosting. Verify current versions, licenses, browser compatibility before choosing dependencies. No backend or mandatory account. No paid API required. External Google Maps links require network. Use locally bundled assets where offline access is required.

Suggested structure: `src/components/{layout,ui,shared}`, `src/features/{home,trips,places,memories,journal,settings}`, `src/pages`, `src/database/{schema,migrations,repositories}`, `src/services/{photoService,backupService,statisticsService}`, `src/locales/{en,zh-TW}.json`, `src/types`, `src/hooks`, `src/utils`, `src/styles`, `public/{icons,images}`, `docs`. Keep views separated from storage logic. Configure Vite base and service worker scope to actual deployment path. Isolate DB names for app/demo and other apps sharing the same origin.

## Conceptual data model
All entities use unique IDs; add createdAt/updatedAt to relevant records. Final TypeScript schema/indexes still pending.
| Store | Fields / meaning |
|---|---|
| trips | id, title, type, status, startDate, endDate, destinations (country/city), cover reference, currency, budget, tagIds, notes, rating, favouriteMoment |
| tripDays | id, tripId, date (nullable if undated), dayNumber |
| itineraryItems | id, tripId, dayId (null=inbox), placeId optional, title, categoryId, startTime, endTime, duration, transport, transportDuration, address, mapUrl, sourceUrl, sortOrder, notes |
| places | id, name, country, city, address, sourceUrl, categoryId, tagIds, status, photoId, notes |
| expenses | id, tripId, itemId optional, reservationId optional, categoryId, title, estimatedAmount, actualAmount, date |
| reservations | id, tripId, type, name, address, start/end date/time, referenceNumber, url, notes |
| photos | id, blob, mimeType, size, width, height, thumbnail reference/blob if used, createdAt |
| photoLinks (proposed refinement) | id, photoId, ownerType, ownerId, caption, sortOrder; supports shared images without duplicating bytes |
| journals | id, tripId optional, tripDayId optional, title, content, date, location, mood, status |
| categories | id, name, type, icon |
| tags | id, name |
| settings | language, defaultCurrency, photoQuality, lastBackupAt, schemaVersion |

Trip → many days/items/expenses/reservations/journals; itinerary item may reference place; a photo may be referenced from multiple entities. Trips and Memories are views of the same trip. Cover proposed discriminated union: `{kind:'builtin', assetId, focalPoint}` or `{kind:'photo', photoId, focalPoint}`. Built-in asset IDs stable across versions. Use local dates (`YYYY-MM-DD`) for itinerary dates and local wall-clock time for activity times rather than converting to UTC indiscriminately. Store money using integer minor units or validated decimal arithmetic; currency precision differs. Never sum across different currencies without explicit conversion.

Use transactions for multi-record changes, date changes, reorder and restore. Explicitly handle dangling photo references, orphan cleanup, category/tag deletion, and migration. No silent deletion of user content. Rich-text content must be sanitized/validated; external URLs restricted to safe schemes; do not store credentials or secret keys in frontend.

## Local-first storage and privacy
- GitHub Pages hosts source/build/static illustrations only. Personal records/images stored in IndexedDB of each browser profile/origin/device; not GitHub repository. Service worker Cache Storage holds static app assets separately. No automatic cross-device sync; browser storage may be removed manually or evicted, and Safari/PWA storage behavior can differ. Do not treat quotas as guaranteed space or PWA as permanent backup.
- Selecting a device photo imports a separate compressed copy; source photo untouched. Deleting source does not delete imported copy; compressed copy cannot recover original resolution. Use Somewhere for curated memories, not sole original photo archive.
- Built-in SVG covers referenced by ID, reused across trips, no per-trip full copy. User cover can reference album photo; save crop/focal position separately. Avoid deleting blob while another live reference exists. Thumbnail overhead separate.
- Proposed default compression longest edge 1920px, WebP with JPEG fallback, target 200–500 KB (not guaranteed); saver 1280px 100–200 KB, high 2560px 500 KB–1.5 MB. Optional original quality and per-image overrides discussed but not confirmed. Never upscale. Preserve orientation, handle unsupported formats (including HEIC with clear error/fallback), alpha where appropriate. Batch process with bounded concurrency, clear partial failure and quota errors. Use thumbnails/lazy loading and release object URLs. No fixed photo-count limit proposed. Real storage depends on device/browser and content.
- Example 24 trips/year × 30 photos × 5 years × 300 KB ≈ 1.08 GB compressed photos alone (excludes thumbnail/cache/database overhead). 1,000 photos × 300 KB ≈ 300 MB. Same photos at 5 MB ≈ 5 GB. 100 independently uploaded covers at 300 KB ≈ 30 MB. These are estimates, decimal units.
- Show photo count, byte sums and estimated browser usage/quota via `navigator.storage.estimate()` when available; origin-wide estimate may include other apps/cache. Request `navigator.storage.persist()` where supported; denial does not prevent use. Warn about local-only data and recommend external backup (30-day reminder proposed, only while app is used; no promise of background notifications).

## Backup / restore
ZIP with versioned manifest + JSON records + binary photos. Include ID references, settings, schema version, photo metadata and all user records; validate filenames, sizes, record shape, links and supported version before restore. Suggested manifest includes counts/checksums. User manually saves ZIP to device/Google Drive/iCloud; no Google OAuth/API in V1.0. Backup contains private content, not encrypted by default; warn user to store safely. Restore proposed replacement with explicit preview/counts/confirmation; no silent merge. Stage/validate before replacing and preserve original if failure; test interrupted/invalid restore. Large ZIP generation can exceed memory on mobile; use limits/streaming or clear errors, test actual devices. Keep last successful export time; no false claim that file was uploaded to cloud. Single-trip export and recompression management are optional later features.

## PWA and deployment
Manifest, icons, service worker and offline app shell. First load needs network; thereafter core CRUD and viewing local data should work offline. External links unavailable offline. Test app updates and migrations without losing data. iOS add-to-home-screen guidance; storage may differ from browser session, so recommend installing before creating records or exporting/importing to migrate. No promise that all browsers expose install prompts. Use same deployed origin for normal updates; changing origin requires export/import. GitHub Pages public code does not publish local personal content. No telemetry of personal content by default.

## Nonfunctional requirements
Zero recurring cost target; local privacy; persistence after refresh; offline core; responsive desktop/tablet/mobile; Chrome/Safari/iOS/Android test targets; accessible focus/contrast and non-drag controls; localized interface; clear errors; migrations; isolated demo data; image performance. Actual implementation and browser testing remain outstanding.

## V1.1 first delivery implementation

The app remains a static Vite JavaScript site. IndexedDB retains the V1 database names, version and five object stores. Optional Settings fields are `nickname`, `avatarPhotoId` and `introSeen`. A trip may carry `isFavourite`, which resets on duplication. The avatar is resized locally to a maximum edge of 256 px and uses the existing Photos store. A settings reference participates in orphan cleanup and archive validation.

The ZIP manifest remains version 1 because the optional fields use the existing record arrays and binary photos layout. Restoring a V1 ZIP leaves optional features unset. Restore continues to replace data in a transaction after validation and confirmation.

Workbox registers in prompt mode. After the new version is active, subsequent updates show a confirmation before reloading the requesting tab. The first upgrade from V1 can require a hard reload or closing and reopening the installed app, as the old app has no update prompt.
