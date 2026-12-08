# Acceptance and delivery plan

All checks below are planned, not passed. Test using isolated sample data, never destructive tests on personal records.

| ID | Acceptance scenario |
|---|---|
| AC01 | Create half/day trip with name and type only, optional date/cover; default illustration displays. |
| AC02 | Multi-day dates generate day groups; invalid date rejected; undated trip supported according to agreed rule. |
| AC03 | Edit, duplicate, delete with confirmation; duplicate excludes actual spend/memories as agreed. |
| AC04 | Reorder items within day and across days/inbox; refresh preserves order; explicit times unchanged. |
| AC05 | Mobile and keyboard alternative move/sort works; no completion checkbox, strike-through, progress or itinerary version comparison. |
| AC06 | Shrinking trip dates preserves removed-day activities in inbox. |
| AC07 | Budget and expense edits recalculate estimated/actual separately, no duplicate count, currency shown. |
| AC08 | Bookings and notes survive refresh; map link opens correct external destination. |
| AC09 | Add/edit/search/filter places; categories/tags and manual status work; add same place to multiple trips. |
| AC10 | Removing collection place does not erase historic itinerary. |
| AC11 | Complete whole trip, see same record in Memories; direct historical trip creation works. |
| AC12 | Default/built-in/user-upload/album cover options; edit/restore default; cover consistent across views. |
| AC13 | Batch photo import, resize, captions, reorder, delete; failures clear; shared references don't break. |
| AC14 | Year grouping, reading view, rating/favourite moment, final itinerary, album, expenses, journals. |
| AC15 | Footprint and Home stats exclude cancelled/uncompleted trips where relevant; no invented data. |
| AC16 | Independent and linked journal; basic text/photos, date/mood/location, search; autosave survives reload. |
| AC17 | English/Traditional Chinese switch; preferences persist; currency and quality changes only affect new records. |
| AC18 | Storage usage/counts displayed; quota/denied persistence handled gracefully. |
| AC19 | ZIP includes all data and images; fresh test database restore matches records/references; invalid/failed restore leaves old data intact. |
| AC20 | Demo mode isolated from personal data, clearly labelled. |
| AC21 | Core CRUD/album viewing works after reload and offline after first successful cache; app updates preserve data. |
| AC22 | PWA installs where supported; iOS guidance; no claim of automatic cross-device sync. |
| AC23 | Desktop/mobile layout usable, keyboard focus/contrast, no unintended horizontal overflow; empty/error states. |
| AC24 | GitHub Pages deployed paths and refresh work; private content never sent to server. |
| AC25 | Homepage matches selected flat mountain/sea/sun reference style, not natural photography; covers remain editable. |

## Delivery stages (proposed)
1. Foundation: confirm open UI decisions, build responsive shell, theme, SVG assets, routes, bilingual strings, DB schema/migrations.
2. Plan: trip CRUD, dates, itinerary/inbox, mobile move controls, budget, bookings, notes.
3. Discover: places CRUD, tags/categories/search, add to trip.
4. Remember: shared completed trip views, albums/photo service, editable covers, journals and stats.
5. Protect: storage dashboard, ZIP backup/restore, demo isolation, PWA offline.
6. Launch: accessibility/device tests, fix defects, deploy and document real results. Keep README and portfolio case study aligned with actual work.

Prefer vertical slices with tests and demo checkpoints; don't present a mockup as working functionality. No time estimates or claims of completed implementation in this handoff.

## Implementation verification

A Chromium smoke run against the production build covered trip creation, date changes preserving relative activity days and times, explicit activity moves, budget totals, saved places, the mobile-width Inbox, completed trips sharing the same record, photo import and cover retention, journal autosave, locale switching, ZIP export and restore, invalid backup protection, demo isolation, and offline reload. The run used a 390 px mobile viewport and a fresh browser profile for the restore.

Safari, iOS and Android real-device installation, memory use with large albums, and a live static deployment still require verification.

## V1.1 stages 0 and A

Chromium tests using isolated data passed the V1 ZIP restore, same-origin V1 database reopening after a hard reload, optional nickname and avatar, dismissed and reopened onboarding, linked journal summary, favourite memory, and V1.1 ZIP round trip into a new browser profile. The restored profile and favourites remained available after an offline reload. A subsequent simulated service-worker release showed the manual update prompt and activated after confirmation.

Date checks covered a multi-day trip crossing New Year, leap-day matching, stable selection and rotation, cancelled/future exclusions, and the month/random/empty fallbacks. The checked mobile viewport was 390 px. Physical iOS/Android and Safari testing remain pending.
