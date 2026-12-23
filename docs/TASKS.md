# Tasks

## Resume here

**Start here next session:** 3A-2 is done. Next is 3B (admin screens): ask how PIKORUA signs in.
Step 1 ("real projects") still has questions for the user (under step 1 below).

Everything is committed with no AI credit; push after each phase once the repo has a remote.
Open for the user: ask Sobha or GIFTCL whether the 2021 buyer relaxation was extended (findings below).

To run: start Docker Desktop, `bun run db:up` (first time also `db:migrate`, `db:seed`), then `bun run dev`.
Check with `typecheck`, `lint`, `test`, `test:db` and a build (`NEXT_DIST_DIR=.next-verify`).

Needed from the user (before launch):

- Real visiting hours (`lib/config/visits.ts` assumes 10 am to 6 pm, every day).
- Real popular searches: the list is made up, and also shows in the Home search bar.
- Real monthly rent and lease figures (today's are samples).
- Social media links and a support email for the footer (`lib/config/site.ts`).
- RERA agent registration number, and reviewed legal and consent wording.

## Open

### Phase 3: backend and data (user, 2026-12-23: "lets start phase 3")

Build our own backend in this repo, reusing PropCompare code. Database design:
[`docs/db-schema.md`](db-schema.md), which may be changed to fit the site's needs (user, 2026-12-23;
differences in [`docs/ui-data-needs.md`](ui-data-needs.md)). Stop after each step for review.

- [x] 3A-0 Data pipeline, map, areas and SEZ/DTA worked out (findings below; area names still need a yes)
- [x] 3A-1 Database: Postgres with Drizzle, catalogue tables, sample data loaded, site reading it through the
      same repositories; returns exactly what the sample files did
- [x] Cards one size: two fixed rows for sizes in place of unit boxes
- [x] Standalone PropCompare modules copied with their tests: GujRERA reader, SMS and WhatsApp sending, log
      redaction, rate limit, units (not wired up). Still to port with their step: brochure reader (needs its
      tables, `pdf-lib`, `sharp`, OpenRouter key), private file storage (needs the S3 package), code limits
      stored in the database.
- [x] Cards and filters count only the current side's units (a mixed project's offices no longer set its
      Residential price), one monthly line per card, size rows restyled
- [x] Home lines, "GIFT SEZ" on SEZ homes, metro distance on cards
- [ ] "that x meter from y loc should be accurately counted from maps according to roads" (user, 2026-12-23).
      Today's distances are hand-typed samples. Route each project once on OpenStreetMap roads (walking), store
      the result, credit OpenStreetMap, and spot-check a few by hand. Tested 2026-12-23 with
      `routing.openstreetmap.de` (fair-use server, fine for a few one-off calls): Presente 377 m straight,
      1,000 m by road; Sobha Dream Heights 1.3 km, 1.6 km. It starts from the plot's centre, not its gate.
      Script: `screens/research/scripts/route.mjs`.
- [ ] Later (user, 2026-12-23): "a short explanation page for these terminologie specific to gift city, its
      zones and rules and etc or showing those things in the i btn, but thats for future"
- [ ] Step 1, real projects (user, 2026-12-23: "continue with step 1")
  - [x] Load Sobha Dream Heights and Regalia from the drafts and GujRERA, next to the samples
        (`data/real/`; 7 projects now). Not committed.
  - [x] Metro distance along the roads for both (1.6 km and 2.2 km), `bun run metro:route`,
        OpenStreetMap credited on the project page
  - [x] Commercial project page: floor-group table (floors, use, units per floor, carpet) with plans on tap
        (Regalia has no plan images yet; a sample tower shows the tap with a placeholder)
  - [ ] User to confirm: offers (sale and rent / lease), Regalia "under construction" (its filing says
        100% built), and whether brochure floor plans may be shown
- [x] 3A-2 Server-checked codes, signed session, consent log, stored leads, private files. Real codes wait:
      WhatsApp setup is pending (user, 2026-12-23); then set `SMS_PROVIDER` and `SESSION_SECRET`.
  - [x] Store leads and consent in the database (user, 2026-12-23: "rn only store them in db")
  - [x] Campaign tags kept while the visitor moves between pages and tabs
  - [x] One-time codes checked on the server, signed session; "My enquiries" read from the database only
        for numbers proved by a real code (test codes prove nothing)
  - [x] Brochure and price sheet served from a private folder (`private-files/`) by 10-minute signed links
  - [x] Section bar on the project page no longer collides with the content under it
- [ ] 3A-3 Later: send leads to a CRM endpoint (user, 2026-12-23: "crm would be preferrable"). No Adflow.
      Send the stored "pending" leads first. Brief for the CRM developer given in chat 2026-12-23:
      POST leads, POST site visits, status webhook back, lead search, opt-out, erasure, health; later
      visit change, call/WhatsApp taps, visit slots, advisors, inventory and prices.
      The format follows the CRM's schema where it differs (user, 2026-12-23): map in the sending step.
      Waiting: brief sent; the user will say when the endpoints are live.
- [ ] 3B Admin screens (with sign-in) to add, review and publish projects and upload files.
- [ ] 3C Bulk data: GujRERA import, brochure reading, real photos, plans and maps.
- [ ] Go live (each deploy asked first): PropCompare's Hostinger server ("okay for now"), domain, backups.
- [ ] Later: Google Maps place search (paid key), land-record checks (never private owners' records),
      "Compare" link to PropCompare.

**Data findings and decisions (2026-12-23)**

- Sources, in order: GujRERA (29+ projects in GIFT City, with outlines; filter by coordinates, store named
  fields only, credit it), then brochure, then PIKORUA (price, rent, payment plan, gated files), then a person
  approves. Trial drafts for Sobha Dream Heights and Regalia: `screens/research/*.draft.json` (local only).
- Brochures differ: read every page as a picture and check units against GujRERA. Match the RERA number on
  its code (CAA10420). Downloads carry no developer phone or email (user, "for now", with their permission).
- SEZ or DTA: GIFTCL's master plan; blocks 10-29 SEZ, 30 and up DTA; check coordinates against the line.
  SEZ homes are "dual use" (open to outsiders, lease only) or SEZ-only; dual use seen in SEZ Board papers for
  Shilp North Sky, Accolade and Prana, not yet for Marina, Shivalik Skyview or Presente.
- Who can buy a home (searched 2026-12-23): GIFTCL's tender for 46K/46L quotes the GR of 8 March 2021:
  the first 5,000 units may be bought and used by anyone, only for units started by 31 March 2023; an
  extension was applied for and none is announced. A Sobha draft agreement for later-allotted land (likely
  Elysia, uploaded 2025) still says only people working in GIFT City may live there (GR of 18 Oct 2017).
  Started after the cut-off: Sobha Elysia, Siban, Prana, Presente. Never publish "anyone can buy and live".
- Tenure (GIFTCL policy, Sept 2024): all land is 99-year leasehold, counted from the developer's agreement,
  so it applies to every home, not only SEZ ones. Never say "freehold".
- Areas: searched; no official or common names exist. The user accepts the four (West 10-29, Central 30-39,
  East Gate 40-48, GIFT One 49-58) only "if they are confirmed", so show block, zone and distance to a
  landmark unless the user says otherwise.
- Commercial units: a range per use, then a table by floor group (floors, use, units per floor, carpet from
  GujRERA; plan on tap), on the project page only. No "half floor" or "full floor" names.
- Decided (user, 2026-12-23, "go ahead with these options for now"): home project pages show "99-year
  leasehold" and "Who can live here: Ask us"; SEZ homes say "GIFT SEZ"; locations are block, zone and metro
  distance, no area names.

## Done

- 2026-12-21: Phase 1 foundation; Phase 2A Home, Search and Listings.
- 2026-12-22: Home page bugs fixed (`a9bdf52`).
- 2026-12-22: search bar with configuration and budget, Magicbricks filter list, commute filter (`d25d8be`).
- 2026-12-22: project page (2B-1), site visit booking, one "Filters" panel, footer, UI audit fixes.
- 2026-12-22: Phase 2B finished: one job per button, downloads with one-time code, new scrollbars (`5e5f4f6`),
  gallery and block map (`a3dea36`). Screenshots of the original requests are in `screens/requests/`.
- 2026-12-23: Phase 2 confirmed: search bar and rent budget follow-ups, 2C (Developers, Saved, My space, Menu,
  Legal, desktop pass), "Share list", 2D (data document, accessibility, speed) (`b4a72fc`).

## Session log

### 2026-12-23

- Phase 2 checked and confirmed; Phase 3 plan written.
- Data sources, map, areas and SEZ/DTA rules researched from GujRERA, GIFTCL and SEZ Board documents.
- Phase 2 committed. The site now runs on a local database and looks the same; cards are one size.
- Residential and Commercial each show and filter only their own units; rent in one, lease in the other.
- Phase 3 work committed.
- SOBHA Dream Heights and Regalia show as real projects, with walking distance to the metro and a
  floor-by-floor table for Regalia. Not committed.
- Fixed: a running dev server failed on every page after a database column was added.
- Cards outline and lift on hover; Listings has a Residential / Commercial switch.
- Visit bookings and downloads are saved in the database with the consent given.
- One-time codes are checked on the server; brochures come only through links that expire.
- A lead now carries the campaign it came from, even after moving between pages.
- The project page's section bar reads cleanly while scrolling.
- Commits carry no AI credit; the earlier commits were cleaned before any push.

### 2026-12-22

- Home, Search, Listings, project page, gallery, blocks, developers, Saved, My space, Menu and legal pages all
  work on phone and desktop; downloads and visit booking work with a test code.
