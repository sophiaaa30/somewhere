# UI/UX — Little World Edition

## Visual direction (latest)
User selected the flat geometric homepage wireframe and preferred **C. Little World** icon for its natural feeling. Earlier photographic demo is superseded for brand hero. Use rounded/soft mountain silhouettes, curved waves, warm round sun, gentle low-saturation colors and ample whitespace. No photographic hero, heavy scrapbook textures or overly sharp triangles. Reference `../assets/home-wireframe-reference.png` is the exact user-shared layout reference, before adding ocean. Personal photographs remain allowed and encouraged for actual travel content.

Brand: lowercase `somewhere`; tagline `Places to go. Memories to keep.`; supporting copy `Your journeys, your places, your stories.`

### Palette (proposed hex values)
| Token | Hex | Use |
|---|---|---|
| sky | #D9E5ED | hero sky |
| mist | #B5C8D1 | distant mountains |
| mountain | #93ADB9 | near mountains |
| ocean | #7D9EAF | waves |
| sunlight | #F4E6D5 | sun / warm accent |
| meadow | #A5B69A | nature accent |
| surface | #FAFAF7 | warm white background |
| card | #FFFFFF | card/form |
| primary | #425869 | buttons and brand |
| ink | #27343D | main text |
| secondary | #6B7882 | muted text |
| muted-blue | #8FA5B2 | secondary accents |
| sky-grey | #C9D6DF | borders/selection |
| sand | #E7DDD0 | memory/warm accent |

Fonts proposed Manrope (English) + Noto Sans TC (Traditional Chinese), fallback system sans; bundle locally if offline fonts required, license appropriately. Main title 28–32px, sections 18–22px, body 14–16px, secondary 12–14px. Radius 12–16px cards, 8–12px buttons, 8px spacing base, ≥44px touch targets, little/no shadow, Lucide outline icons. Verify contrast, focus and keyboard interaction; pale colors are backgrounds, not primary text. SVG preferred for built-in illustrations and logo. Final assets not yet produced.

### Little World icon concept
Rounded-square pale blue background with circular miniature world: sky, warm sun in upper right, soft mountain silhouettes and curved ocean foreground. Use icon alone for PWA/favicons and icon + wordmark for brand. Do not confuse the circular logo with the wide hero: hero uses same visual vocabulary without requiring a circular frame.

## Sitemap and routes (proposed)
HashRouter for GitHub Pages (e.g. `/#/trips`).
| Page | Route |
|---|---|
| Home | / |
| Trips list | /trips |
| Create/edit trip | /trips/new, /trips/:id/edit |
| Trip detail | /trips/:id |
| Places list | /places |
| Place detail | /places/:id |
| Add/edit place | /places/new, /places/:id/edit |
| Memories | /memories |
| Memory detail | /memories/:id |
| Add past trip | /memories/new |
| Album | /memories/:id/album |
| Footprint stats | /memories/statistics |
| Journal | /journal |
| Journal detail | /journal/:id |
| Journal editor | /journal/new, /journal/:id/edit |
| Settings | /settings |
| Storage & backup | /settings/storage |
Static routes must resolve before dynamic IDs as appropriate. Forms can reuse components or dialogs. Desktop top nav Home / Trips / Places / Memories / Journal + settings icon; mobile bottom 5 nav, settings top-right. This nav is recommended, not separately confirmed. Desktop ≥1024, tablet 768–1023, mobile <768 (proposed). Responsive single-column mobile, avoid horizontal overflow except intentional date-tab scroller.

## Page specifications
### Home
Top wordmark/nav. Wide hero rounded rectangle: left wordmark, tagline, supporting copy, `+ Plan a trip`; right layered mountain + sea + sun (flat SVG). Keep left legible; illustration behind/right, not photograph. Below four quick cards Trips / Places / Memories / Journal with icon + subtitle. Lower desktop three-column overview: travel stats (2x2), upcoming trip card, recent memories thumbnails. Mobile stacks sections with compact hero; maintain fast access. No booking-style search bar. Empty states prompt first action. Numbers in reference are sample only.

### Trips list and create/edit
Photo/illustration cards, status tabs All / Upcoming / Drafts / Past (traveling/cancelled handling TBD). Card click opens detail; overflow menu edit/duplicate/delete. Cover, name, date, type, destination. Search/filter. Create form progressive disclosure: type half/day/multi, name, destination, optional dates with dates-undecided control; advanced options cover/tags/budget. No mandatory cover upload. Show inline validation and saved feedback.

### Trip cover UI (user confirmed default or user editable)
Automatically assign a built-in illustration when creating; allow change anytime. Built-in gallery ideas: mountains, ocean, mountain & sea, city, nature, sunset, countryside, journey, default. Number of variants TBD (earlier 12–18 proposal; latest 9 concept thumbnails). All in same geometric style. Upload from device or choose existing album photo; preview crop, zoom, position, reset to default; proposed crop tools, not yet approved separately. Avoid filters/brightness editing. Store source reference + focal point/crop, not full duplicate per display. Suggested card aspect 16:10 or 16:9 (final TBD); hero cover wider; mobile crop responsive. Same trip cover across Trips and Memories by default; changing it updates both. User photos may be any style.

### Trip Details — highest priority for next discussion
Compact header with cover, name, dates, destination and edit/overflow. Suggested tabs Itinerary / Budget / Bookings / Notes / Memories (exact grouping TBD; earlier four-tab option merged bookings+notes into Info). Desktop left daily timeline, right unscheduled places (Saved for this trip). Day tabs scroll for many days, date + day number. Time optional. Each compact row: time, category icon, title, optional duration/expense, drag handle, expand for address/maps/transport/notes. Add activity, add from Places, move to another day or inbox. Mobile single column, date tabs and collapsible inbox/bottom sheet; alternative move menu and up/down controls. No checkboxes, strike-through, progress or plan/actual itinerary toggle. Drag updates ordering only, never silently changes times. Clarify how drag across date tabs works before implementation.

### Budget
Within trip details. Total budget, estimated and actual totals, remaining budget; toggle category chart and list by estimated/actual. Add/edit expense, associate optional itinerary item or reservation. Same source data across tabs. Currency label always visible; no fake values when absent. Keep simple.

### Places
Regular photo/illustration grid, name, region, category and status. Search and category/tag/status filters; details include photo, address, source, notes and Add to trip. Minimal create form, name only mandatory. Choose trip then day or inbox. Manual visited state.

### Memories
Year-grouped cover wall, large photos, little metadata (name/date/location), add past memory. Reading-style detail: hero cover, dates and tags, optional summary numbers, album, favourite moment, final itinerary, actual spend, linked journals and rating. Edit via explicit button. No copy of trip record. No photo required; fallback illustration. Album supports batch upload, sorting, captions, deletion and full-screen view. No map embed committed; link to Maps where useful. Basic footprint stats under Memories, summary on Home.

### Journal
Article-style list with optional thumbnail, date, title, snippet, location/mood; search. Editor with basic formatting, photos, optional trip/date link, autosave status. Reading view separate or shared with edit mode. Independent entries allowed. No complex scrapbook editor.

### Settings
Preferences language, currency, quality; storage usage and photo count; last backup/export/restore; local-data warning; PWA install guidance; demo mode. Functional layout, no large images. Stats primarily in Home/Memories; avoid redundant Settings stats unless useful.

## Primary flows
1. Home → New trip → type/name/date optional → detail → add activities/places → direct edit on travel day → mark whole trip completed → Memories.
2. Multi-day trip → dates → day groups → inbox → drag/move → budget/bookings/notes.
3. Places → save name/link → category/tag/status → add to trip/day or inbox.
4. Memories → add past trip OR open completed trip → upload/select photos → caption/order → favourite moment/rating → reading view.
5. Journal → new → standalone or linked → edit photos/text → autosave → publish/save.
6. Settings → export ZIP → user stores externally → restore file → validate/preview/confirm → replace safely.

## Required UI states
Empty, loading, validation failure, storage quota failure, upload in progress/partial batch failure, offline, unsaved/save error, destructive confirmation, invalid backup, demo mode clearly labelled. Show no fabricated personal numbers. All sample trips/photos are illustrative.

The homepage wireframe was provided inline in the design conversation. The attachment set contains the Little World SVG concept, and the implementation's standalone homepage artwork is in `public/landscape.svg`. See the confirmed design review decisions in DECISIONS.md.
