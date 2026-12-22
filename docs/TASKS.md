# Tasks

## Resume here

Phase 2 is **not finished**. **2B-3** (gallery) and **2C-1** (Blocks) are committed. **2C-2 to 2C-4** are being built
together (asked 2026-12-22: "finish those 3 in one go"), then 2D.
**Phase 3** (backend) is listed below but not planned in detail or approved to build.

Needed from the user:

- Real visiting hours (`lib/config/visits.ts` assumes 10 am to 6 pm, every day).
- Keep or remove "Popular searches" on the Search screen (made up; no search data behind it).
- Social media links and a support email for the footer (`lib/config/site.ts`).
- RERA agent registration number, and reviewed legal and consent wording, before launch.

## Open

### Phase 2B: project page and gallery (asked 2026-12-22)

Requirements are quoted as written, keeping the original numbering. Screenshots are in `screens/requests/`
(on this computer only; `screens/` is git-ignored). Take inspiration from them, "not exactly it, but we can
make better than it", and keep the Stitch UI in `screens/` as reference. Ticked items are built; the user
reviewed them in the same chat and changed several (see the session log).

- [x] **2** overview card with photos full width above it (no EMI or loan link)
- [x] **3** sticky side card with a call button
- [x] **4** section bar sticks once scrolled past (fades out after FAQs, asked later)
- [x] **5** square unit cards with a unit-prefilled site visit button
- [x] **6** project overview first, outside to inside to unit
- [x] **7** location just after highlights
- [x] **8** "give a contact form or some highlighted CTA at the end and merge that with that brochrure
      download & site visit section" (visit and brochure buttons; the form was dropped on review)
- [x] **9** looping desktop photos with previous / next and fade; only "view all" opens the gallery
- [x] **10** project and gallery links open a new tab; search stays in the same page

- [x] **2B-1** project page
- [x] **2B-2** lead buttons: brochure and file downloads, site visit
- [x] **2B-3** gallery page: photos by category with a full-screen viewer; floor plans kept separate

### One job per button (asked and approved 2026-12-22; committed)

- [x] "the brochure should just make the user sign in and then let them download, we can just get their
      number from there so its okay, dont make them fill form for downloading brochure"
- [x] "get price btn doesnt make sense in that page then"
- [x] "if all the buttons open the same form ... they are just meaningless and redundant ... we need too
      figure out their uses speifically"
- [x] "list it under documents for now" (price sheet), "brochure and call" (listing cards)
- [x] "make sure it doesnt ask for code or form more than once if filled"
- [x] "the scrollbar shouldnt grow on both sides, only on the left side"

### Later in Phase 2

- [ ] **2C** (asked 2026-12-22; "keep using /astryx:astryx for ui"). Basic versions existed; four stops:
  - [x] 2C-1: Blocks screen with the schematic map, and the block page
  - [ ] 2C-2: Developers directory and developer page
  - [ ] 2C-3: Saved, My space (recently viewed, my enquiries, preferences) and Menu
  - [ ] 2C-4: Legal pages, and a desktop layout pass over every screen
- [ ] 2D: complete `docs/ui-data-needs.md`, accessibility and performance.

### Phase 3: backend and data (added 2026-12-22; plan it and get approval before building)

From the first brief's "NOT NOW" list. Recommended and not yet confirmed: build our own backend in this repo,
reusing PropCompare code (not its API: no prices, sign-in gated, no commercial types).

**Database design: [`docs/db-schema.md`](db-schema.md).** The owner's logical schema v1 from the first brief, and the
only schema in the repo: read it before planning 3A and build from it (places, companies, projects, content,
home, people and leads, data pipeline, and its seven rules, such as server-side OTP gating and drafts until
published). `data/types.ts` and `data/repositories/` are the UI's side of it. `docs/ui-data-needs.md` lists
where the two differ (residential rent, commute places, project advisor, unit type on a site visit, unit
details): settle those with the owner first.

- [ ] 3A: database and API from `docs/db-schema.md`, real one-time codes, lead delivery to the Adflow CRM
- [ ] 3B: the site reads real data; admin screens to publish projects (leads may stay in Adflow)
- [ ] 3C: GujRERA ingestion (by approving authority, acknowledgement prefixes and the Block/Zone/Footprint
      address pattern), brochure extraction through the PropCompare pipeline, real photos, plans and maps
- [ ] Later: project-level land-record checks (Garvi Gujarat / AnyROR, never private owners' records), and a
      "Compare" link to PropCompare for residential projects

To settle when planning: is the schema still current (it says it may change); database and hosting; OTP
provider. Everything to swap out is listed in `docs/ui-data-needs.md` under "Replace before real data".

## Done

- 2026-12-21: Phase 1 foundation; Phase 2A Home, Search and Listings.
- 2026-12-22: Home page bugs fixed (`e0c8c3f`).
- 2026-12-22: search bar with configuration and budget, Magicbricks filter list, commute filter (`3637f5f`).
- 2026-12-22: project page (2B-1), site visit booking, one "Filters" panel, footer, UI audit fixes.

## Session log

### 2026-12-22

- Home page bugs fixed; search bar offers location, configuration and budget; projects open in a new tab.
- Project page built: looping photos, price card, sticky section bar and side card, sections from project to
  unit, unit cards with floor plans, payment plan, documents, FAQs, similar projects, map placeholder.
- Call is the main button; the visit button shows the earliest slot; site visits can be booked, at least an
  hour ahead in India time.
- All listing filters sit behind one "Filters" button with a live count; listing cards show no per-unit price.
- Footer rebuilt, showing only options that have data behind them; no "Operated by" line.
- UI audited with Astryx; desktop grids fixed. Buttons carry icons and one text size.
- Every fake item is tagged `MOCK-DATA` and listed in `docs/ui-data-needs.md`.
- One job per button: Call, WhatsApp, Book visit (the only form) and Brochure. New launch cards show Call.
- Brochure, price sheet and locked documents ask for a mobile number and code the first time on a device,
  then download at one tap. A visit asks only for what is not already known.
- "redesign the scrollbars of the whole site, each and every popup, filter, everything", then "change the
  color of the scrollbar back to the default, and make it a floating scrollbar, so thin before and when using
  it ... normal size": grey, no track or arrows, thin until hovered (mouse screens; phones keep their own).
  Dropdown lists are now drawn in the site's style.
- Gallery page: photos grouped as Exterior, Interiors and Amenities, plans kept apart, full-screen viewer.
- Blocks screen: a schematic map by Residential / Commercial; picking a block lists its projects.
