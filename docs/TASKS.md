# Tasks

## Resume here

**3A-1 (database) and the card fixes are committed.** Phase 2 is `a69ec14`; Phase 3 so far is the commit
after it. Nothing is pushed.

Next, in order (confirm with the user first):

1. Load Sobha Dream Heights and Regalia as real projects from `screens/research/*.draft.json` (local only)
   plus GujRERA, and build the commercial floor-group table on the project page.
2. 3A-2: stored leads, consent log, verified session, private files (real codes wait for WhatsApp setup).

Open for the user: area names, the SEZ line on flats, ask GIFTCL who can buy homes.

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
- [ ] Commercial project page: floor-group table (floors, use, units per floor, carpet) with plans on tap
- [ ] 3A-2 Real one-time codes, verified session, consent log, stored leads, private files. Codes later:
      WhatsApp setup is pending (user, 2026-12-23).
- [ ] 3A-3 Later: send leads to a CRM endpoint. No Adflow (user, 2026-12-23).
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
- Unconfirmed: whether a 5,000-unit / 31 March 2023 limit still applies to who may buy a home (ask GIFTCL).
  Never say "freehold".
- Areas, awaiting a yes (no official names exist): West side (blocks 10-29), Central (30-39), East Gate side
  (40-48), GIFT One side (49-58). Block number stays visible.
- Commercial units: a range per use, then a table by floor group (floors, use, units per floor, carpet from
  GujRERA; plan on tap), on the project page only. No "half floor" or "full floor" names.
- To decide: show SEZ and leasehold on SEZ homes (today SEZ wording is commercial only).

## Done

- 2026-12-21: Phase 1 foundation; Phase 2A Home, Search and Listings.
- 2026-12-22: Home page bugs fixed (`e0c8c3f`).
- 2026-12-22: search bar with configuration and budget, Magicbricks filter list, commute filter (`3637f5f`).
- 2026-12-22: project page (2B-1), site visit booking, one "Filters" panel, footer, UI audit fixes.
- 2026-12-22: Phase 2B finished: one job per button, downloads with one-time code, new scrollbars (`e08a979`),
  gallery and block map (`98928ad`). Screenshots of the original requests are in `screens/requests/`.
- 2026-12-23: Phase 2 confirmed: search bar and rent budget follow-ups, 2C (Developers, Saved, My space, Menu,
  Legal, desktop pass), "Share list", 2D (data document, accessibility, speed) (`a69ec14`).

## Session log

### 2026-12-23

- Phase 2 checked and confirmed; Phase 3 plan written.
- Data sources, map, areas and SEZ/DTA rules researched from GujRERA, GIFTCL and SEZ Board documents.
- Phase 2 committed. The site now runs on a local database and looks the same; cards are one size.
- Residential and Commercial each show and filter only their own units; rent in one, lease in the other.
- Phase 3 work committed.

### 2026-12-22

- Home, Search, Listings, project page, gallery, blocks, developers, Saved, My space, Menu and legal pages all
  work on phone and desktop; downloads and visit booking work with a test code.
