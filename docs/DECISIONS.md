# Decision log / open questions

## Confirmed by user
- Product name Somewhere; goal travel planning plus long-term travel memories, supports small day trips as well as multi-day travel; free/lifestyle portfolio project.
- V1.0 scope explicitly listed on Dec 5: six modules, 41 requirements in PRD. Independent Journal and Settings are included (do not substitute Profile or merge Journal away).
- Explicitly removed plan-vs-actual itinerary adjustment and per-activity checkbox/strike-through interaction. Actual vs estimated spending stays.
- Latest visual reference: user shared `assets/home-wireframe-reference.png` and clarified it is the desired visual, NOT natural photography. Wants mountain and ocean elements. Preferred **C. Little World** icon version as more natural. Treat as latest design direction, replacing earlier selected photographic demo for the hero.
- Trips thumbnails can be system default or user edited/uploaded.

## Discussed / recommended, not separately confirmed
- React/TS/Vite/Tailwind + IndexedDB/Dexie + PWA + GitHub Pages, no backend; local-first and ZIP backup. User asked storage questions and has not explicitly selected a cloud alternative; continue using this as working assumption.
- Standard image 1920px WebP, 200–500 KB; three quality options; persistence request, 30-day backup reminder, photo references; original quality/individual override optional. No auto cloud sync in V1.
- Desktop top nav + mobile bottom nav; English default, bilingual toggle; daily tabs; time optional; card trip list; magazine reading view; proposed theme tokens and fonts.
- Little World icon geometry, exact SVG paths, built-in cover count, crop/zoom/focal positioning, default cover assignment; album cover reuse. Final design assets not yet created.
- Single currency per trip; whole-trip completed manual confirmation; cancelled status; date-shrink moves items into inbox; clone excludes actual records; restore replacement after confirmation; demo separate DB.
- Suggested acceptance targets and architecture are not proven results.

## Open questions to discuss before coding
1. Trip Details: exact tab grouping (Itinerary/Budget/Bookings/Notes/Memories vs combined Info), desktop panel widths, mobile inbox bottom sheet vs collapsible area, drag across date tabs vs explicit move, untimed activities ordering, date-not-decided multi-day groups, time conflicts (no automatic changes).
2. Home: refine Little World SVG hero and icon, mobile layout, quick actions (new item vs navigate to list), empty state. Finalize typography/spacing/color contrast. Reference image is a wireframe, not final artwork.
3. Trips: status filter mapping, cancelled trips display, cover crop/aspect ratios, default gallery size, copy behavior including booking references, deletion impact and independent journal retention.
4. Memories: year for cross-year/undated trip, album captions shared or per-use, stats counting for half days and duplicate locations, whether map view is deferred (interactive maps not part of confirmed V1 scope).
5. Storage: final quality options, original image handling, HEIC support, backups for large albums, restore replacement vs future merge, migration between browser and installed PWA, personal vs demo separation. Confirm local-only limitation accepted before building.
6. Localization: default English vs browser language, date/number/currency format, whether user-created content is never translated automatically (recommended).
7. Implementation: inspect actual repository, dependency versions and test tooling; no code exists in this handoff. Confirm before installing dependencies or deploying.

## Prior discussion that is superseded
- Natural-photography Santorini hero and photographic built-in cover library: replaced by flat geometric illustration direction (personal images remain allowed).
- Separate original vs actual itinerary snapshots and task-style travel mode: explicitly removed.
- Earlier conceptual Profile navigation or combined Memories/Journal alternatives: latest explicit scope includes separate Journal and Settings.

## Decisions confirmed during design review

- Home has one creation button, `Plan a trip`, and three content cards: upcoming trip, recent memories, recently saved place. It also shows `Your travel at a glance`.
- Trips uses All / Upcoming / Drafts. Completed trips are discoverable in All and in Memories. No Past filter.
- Trip Details uses Itinerary / Budget / Info / Memories. Info contains Bookings and Notes.
- Mobile Inbox collapses, cross-day moves use an explicit menu, and manual activity order takes precedence over times.
- Moving the trip date range keeps activities assigned by day number. Booking dates are independently edited. Shortening a trip moves affected activities to Inbox after confirmation.
- Removing an album entry preserves a photo still used as the cover.
- V1 stores data locally. Manual ZIP replacement works across devices. Cross-device sync is a future option.

## Travel form refinements

- Half-day and day trips open a single itinerary without a Day 1 tab. Multi-day trips retain day navigation.
- Activity start time is optional. End time, duration and transportation time are available under Timing and other details.
- Built-in covers use distinct illustrations with visual selection. Existing illustration IDs and uploaded covers are retained.
- Tags are user-defined, with previous tags available as suggestions. Travel party is optional and can be Solo or With others.
- With others supports optional companion names or nicknames on the trip, shown in Trips and Memories.

## V1.1 first delivery · ENH-03, ENH-06, ENH-07, ENH-08

- Home keeps Little World and one Plan a trip button. On mobile the upcoming trip precedes the overview. Trips counts completed trips; Places counts visited and saved, with Visit again included in visited.
- Annual stats count dated completed trips that overlap the current calendar year. Travel days count only the portion inside that year. Half-day travel counts as half a day. Undated trips remain in lifetime totals where applicable.
- On This Day matches prior-year travel dates, including each day of a multi-day trip. The fallback is a completed trip that spanned this month in an earlier year, then a completed trip including undated memories. The automatic choice is stable on a given day and Rediscover can rotate multiple matches.
- Profile is local and optional. Existing Settings is still directly reachable, and the right-hand navigation entry leads to Profile. A completed trip can be saved to favourites. The onboarding guide can be dismissed and reopened.
- Linked journal previews use a short plain-text excerpt and the first existing photo. The full entry and independent Journal are retained.

## Homepage and navigation follow-up

- The homepage heading is Where to next? and the overview remains Your travel at a glance. The standalone annual statistics panel is removed.
- The settings icon opens Settings directly. The previous Profile route forwards to Settings; previously saved optional profile data remains compatible with backups.
- Getting started is a collapsible guide in Settings. Favourite memories and the travel footprint are available in Memories.
