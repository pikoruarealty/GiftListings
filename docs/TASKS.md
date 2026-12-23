# Tasks

## Resume here

**Phase 2 is done** (confirmed 2026-12-23: type check, lint, 88 tests, production build, every page and the
main flows at 390px and 1440px). It is **not committed** yet.
Next: agree the data pipeline and area names (3A-0 below), with a trial on one real brochure. No backend code
before that.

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

- [ ] 3A-0 "figure out the data ingestion pipeline ... assume i have the brochure, then how will we get the
      required data"; "there is no blocks mapping in google maps, so how will we map it?"; "people might also
      not be used to block numbers ... we might have to use area names" (proposal below, awaiting answers)
- [ ] 3A-1 Database: Postgres with Drizzle (local in Docker), tables from the schema plus additions, data
      loaded, the site reading it through the existing repositories. Needs `drizzle-orm`, `drizzle-kit`,
      `postgres` (not yet approved).
- [ ] 3A-2 Real one-time codes, verified session, consent log, stored leads, private files. Codes later:
      WhatsApp setup is pending (user, 2026-12-23).
- [ ] 3A-3 Later: send leads to a CRM endpoint. No Adflow (user, 2026-12-23).
- [ ] 3B Admin screens (with sign-in) to add, review and publish projects and upload files.
- [ ] 3C Bulk data: GujRERA import, brochure reading, real photos, plans and maps.
- [ ] Go live (each deploy asked first): PropCompare's Hostinger server ("okay for now"), domain, backups.
- [ ] Later: Google Maps place search (paid key), land-record checks (never private owners' records),
      "Compare" link to PropCompare.

**3A-0 findings (checked 2026-12-23)**

- Data: GujRERA lists at least 29 projects inside GIFT City (13 commercial, 9 mixed, 7 residential), 28 with
  a drawn boundary. Filter by coordinates: 19 more say "GIFT City" but are outside it. Older towers (GIFT
  One, Two) are not listed. Store named fields only (raw responses hold builders' personal ids). Credit
  "Source: GujRERA, checked <date>".
- Order: GujRERA draft, then brochure (waiting for one from the user), then PIKORUA (price, rent, payment
  plan, gated files), then review and publish. Get developers' permission for pictures.
- Areas (user: fine "if they are confirmed"; no official names exist, so these need a yes): West side
  (blocks 10-29, all SEZ), Central (30-39), East Gate side (40-48), GIFT One side (49-58). Block number stays
  visible. Pictures: `screens/research/gift-city-sections.png`, `gift-city-projects.png` (local only).
- SEZ or DTA: GIFTCL's master plan (page 10 of its City Brochure on api.giftgujarat.in) draws the SEZ line.
  Blocks 10-29 are SEZ, 30 and up DTA; check coordinates against the line. Traced area 107.5 ha against the
  notified 105.43 ha; all 11 addresses that name a zone agree. 9 of the 29 are SEZ, 6 with homes.
- SEZ homes: SEZ Rules 2006 rule 11A splits the non-processing area into "dual use" (open beyond the SEZ,
  lease only, no sale) and SEZ-only. Dual use confirmed in SEZ Board papers for Shilp North Sky (25B, 25C),
  Accolade (16C) and Prana (26C). Not found yet: Marina, Shivalik Skyview, Presente. The schema's
  `sez_subtype` needs `dual_use` and `sez_only`.
- Unconfirmed, affects every home: a 2021 Gujarat resolution let people who do not work in GIFT City buy,
  capped at the first 5,000 units or projects started before 31 March 2023 (one third-party page, 1acre.in).
  Ask GIFTCL what applies today. The same page says all land is 99-year leasehold: never say "freehold".
- Brochure trial (2026-12-23; Sobha Dream Heights and Regalia, drafts in `screens/research/*.draft.json`):
  brochures differ (Regalia is images only, floor by floor, no carpet area; Sobha shows 2 plans only), so read
  pages as pictures and check every unit against GujRERA's list (carpet area, count, types, booked). Match the
  RERA number on its code (CAA10420): the authority part differs. Brochures carry the developer's own phone and
  email, which would take leads away from PIKORUA if offered for download. Commercial needs size bands, not one
  row per unit. Sobha: 473 of 474 booked (filing of 2025-09), so resale or rent only. Regalia: 50 of 190
  unbooked (2026-06).
- Decided (user, 2026-12-23): strip developer contacts from brochure downloads "for now" (with their
  permission).
- Commercial units (user: "yes i think, not sure, check other wesites"): project pages show a size range per
  use, then a table by floor group (cityprop.co.in Z2 and Sankalp 480; Adani and regalia.co.in show ranges
  only; 99acres and LoopNet blocked). Proposed: range per use, then floors, use, units per floor, carpet from
  GujRERA; floor plan on tap; super built-up only where the brochure matches the unit. No "half floor" or
  "full floor" names: floors 16, 19 and 25-29 are registered as smaller units. Needs floor ranges in the
  schema and a commercial units table on the project page. User, 2026-12-23: "keep the tables inside ...
  instead of the property card ... that will keep that cards and its size consistent". So tables only on the
  project page; proposed for listing cards: one size line in place of the unit boxes. Awaiting a yes.
- To decide: show SEZ and leasehold on SEZ homes (the rules now keep SEZ wording to commercial).

## Done

- 2026-12-21: Phase 1 foundation; Phase 2A Home, Search and Listings.
- 2026-12-22: Home page bugs fixed (`e0c8c3f`).
- 2026-12-22: search bar with configuration and budget, Magicbricks filter list, commute filter (`3637f5f`).
- 2026-12-22: project page (2B-1), site visit booking, one "Filters" panel, footer, UI audit fixes.
- 2026-12-22: Phase 2B finished: one job per button, downloads with one-time code, new scrollbars (`e08a979`),
  gallery and block map (`98928ad`). Screenshots of the original requests are in `screens/requests/`.
- 2026-12-23: Phase 2 confirmed: search bar and rent budget follow-ups, 2C (Developers, Saved, My space, Menu,
  Legal, desktop pass), "Share list", 2D (data document, accessibility, speed). Not committed.

## Session log

### 2026-12-23

- Phase 2 checked and confirmed; Phase 3 plan written.
- Data sources, map, areas and SEZ/DTA rules researched from GujRERA, GIFTCL and SEZ Board documents.

### 2026-12-22

- Home, Search, Listings, project page, gallery, blocks, developers, Saved, My space, Menu and legal pages all
  work on phone and desktop; downloads and visit booking work with a test code.
