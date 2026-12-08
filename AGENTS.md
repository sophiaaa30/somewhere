# Somewhere — Codex project instructions

Read `README.md`, `docs/PRD.md`, `docs/UI-UX.md`, `docs/TECHNICAL.md`, `docs/ACCEPTANCE.md` and `docs/DECISIONS.md` before proposing or writing code. The repository is a planning handoff, not an implemented app. User wants to continue discussing UI/UX and implementation in Codex; do not assume permission to implement everything immediately.

## Non-negotiable requirements
- Product: Somewhere, personal trip planning and memory collection; half-day, day and multi-day trips.
- No original itinerary vs actual itinerary comparison, itinerary version history, per-activity completion checkbox, strike-through, progress bar or task-style travel mode. Editing the current itinerary directly is the intended workflow. Estimated vs actual **expenses** remain required.
- Visual direction: Little World (C), soft flat geometric mountain/sea/sun illustration, muted blue-grey and warm white; NOT a photographic homepage hero. Reference `assets/home-wireframe-reference.png` shows the intended layout and original mountain illustration; extend it with soft waves and mountains. User photographs are welcome in trip covers, places, memories and journals.
- Travel covers: default illustration, selectable built-in illustration, user-uploaded image; may reuse existing album photo. Never require photo upload to create a trip.
- Six modules Home, Trips, Places, Memories, Journal, Settings. Journal is independent and optionally linked to a trip. Trips and Memories represent the same trip record, not copies.
- Target zero recurring cost, no mandatory account or backend, local-first IndexedDB, export and restore ZIP including images. Never silently upload personal content to a server. No promise of permanent browser storage or automatic device sync.
- Preserve existing data on updates; avoid destructive operations without confirmation. Demo data must be isolated from personal data.
- English and Traditional Chinese UI; default language is a proposal pending confirmation. Use accessible controls and mobile-friendly alternatives to drag/drop.

## Working approach
- Separate confirmed user decisions from proposed defaults. See `docs/DECISIONS.md`.
- First discuss and validate the UI/UX flow and storage edge cases; then build in small vertical slices. If asked to implement, inspect existing repo first and do not overwrite existing work blindly.
- Update documentation when a decision changes. Use requirement IDs and acceptance tests. Report what was actually implemented/tested and remaining limitations.
- Do not introduce paid APIs, authentication, AI planning, live traffic, automatic cloud sync, collaborative editing or interactive world maps without user approval.
