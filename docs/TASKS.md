# Tasks

## Resume here

**Start here next session:** "Privacy: DPDP and GDPR" below: plan written, waiting for "go" and four
choices. The admin screens are on hold. The enquiries screen is built, for the user to review. After that:
"What is left" (brochure downloads without developer contacts, real one-time codes, going live). 42 real
listings are in the local database (40 drafts, 2 on the site) and 7 brochure readings wait for review.
The user parked the step 1 questions (2026-12-23): don't raise them again for now.

2026-12-25: the code goes to GitHub (pikoruarealty/GiftListings) for a colleague to deploy from
`docs/deployment.md`. The data handover (`handover/`, not in git) has to reach them privately. Next: the
admin screens (on hold lifted), then "Privacy: DPDP and GDPR".

Admin: `ADMIN_EMAIL=... ADMIN_PASSWORD=... bun run admin:create` once, then `/admin` (needs
`BETTER_AUTH_SECRET` in `.env.local`).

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

### CI/CD to the VPS (asked 2026-12-25)

"the image has to be built on github" (the VPS cannot afford the build). Branch `deploy/dynamic-rendering`.

- [x] 1. App changes: render pages per request, so the build needs no database.
- [x] 2. Test locally, with and without Docker Compose (2026-12-25; admin publish checked by the user).
      The image keeps all dependencies (about 2.3 GB) so `bun run` scripts work on the server (user).
- [ ] 3. Workflow files: checks, image to GitHub's registry, deploy over SSH (backup, pull, migrate,
      restart, health check, back to the old image).
- [ ] 4. Deploy on the VPS. Waiting for: VPS details, domain, data handover files, repo secrets.

### Privacy: DPDP and GDPR (asked 2026-12-24; plan waiting for "go")

"see what things we need to make our gift listing platform gdpr and dpdp compliant, include everything like
cookie policy, consent policy, banners, everything also consents at each step where we take data from user"

**The law** (checked 2026-12-24)

- DPDP Act 2023 (MeitY copy) and Rules 2025 (G.S.R. 846(E), read from dpdpa.com's copy of the Gazette):
  notice, consent, security, retention and rights apply 18 months after publication, about 13 May 2027.
  News reports say a cut to 12 months was proposed and not notified. Build it before launch anyway.
- No small-business exemption seen. Penalties up to ₹250 crore (security), ₹200 crore (breach notice,
  children), ₹50 crore (anything else).
- Rule 8(3): keep personal data and processing logs at least one year, even after a delete request. So
  "delete" means stop using and contacting at once, erase when the year is up.
- Act s.7(a) lets a broker use what a person volunteers to answer them; marketing beyond that needs consent.
- GDPR (not re-checked against the text): likely does not apply today, since only +91 numbers are accepted
  and nothing targets the EU or UK. It would if we market to NRIs there, and then an EU representative and a
  UK one are needed.
- Also (not re-checked): TRAI rules for sales calls and messages (DLT, 140 numbers, DND), CERT-In breach
  report within 6 hours, Meta's WhatsApp opt-in rules.

**What we hold today** (from the code)

- Database: name, phone, email field (not asked), visit time and unit, campaign tags, landing page,
  referrer, consent record with browser string, one-time code log (2 days), admin sign-ins with IP.
- Visitor's device (no visitor cookies): saved, recent projects and searches, area unit, verified number
  (1 year), name and consent; campaign tags and referrer (30 days).
- Sent outside: OpenStreetMap tiles (IP, from the browser), Photon and the routers (typed place, from our
  server), WhatsApp or 2Factor (number, code), later the CRM. Hosting and backups.
- Gaps: privacy page is a placeholder; no form links to it; one tick bundles contact with all projects and
  is required to download; "My enquiries" takes a number with no notice; a different number on the download
  sheet is not asked to tick; consent time and version are taken from the browser; no way to withdraw, see
  or delete; no retention, access log, backups, security headers or breach steps.

**P1. Notice and consent at every step** (copy stays in `lib/config/consent.ts`)

- [ ] A short notice on each form: what is taken, why, PIKORUA Realty as the one responsible, how long, and
      links to the privacy policy and "Your data" (withdraw, rights, complain to the Board).
- [ ] Download and site visit: required tick "contact me about this request", 18 or over; separate optional
      tick, never pre-ticked, for other projects and offers. Downloading never depends on the optional one.
- [ ] Returning visitor: not asked again; one line "You agreed on <date>" with Change. A new number is.
- [ ] Code step says who sends the code and how. "My enquiries" gets its own notice. Place search says it
      goes to OpenStreetMap services.
- [ ] Server stamps the time, refuses an old wording version, records each purpose; every wording version is
      kept (needs a migration).

**P2. Cookie and storage banner**

- [ ] Banner with Accept, Reject and Choose, equal weight, nothing optional stored before a choice. Needed
      today only for campaign tracking; analytics and Google Maps go behind it later.
- [ ] "Cookie settings" link in the footer and menu to change the choice; "Clear data on this device".

**P3. Policies and pages** (drafts by us, reviewed by a lawyer)

- [ ] Privacy policy: the list above, purposes, who receives it, where it is stored, retention, rights,
      children, how to complain, contact person, date and version.
- [ ] Cookie and storage policy (each item: name, purpose, how long); consent policy; terms.
- [ ] Contact person for privacy and grievances published (Rule 9), with the response time (90 days at most
      under DPDP, one month under GDPR).
- [ ] Notice and consent wording in English, Hindi and Gujarati.

**P4. Rights**

- [ ] "Your data" page: confirm the number by code, then see, correct, download, delete, withdraw, name a
      nominee, or raise a grievance. Withdrawing is as easy as agreeing.
- [ ] Admin "Privacy requests" with due dates; export and erase a person; a do-not-contact list that enquiry
      screens and the CRM feed respect (opt-out and erasure are already in the CRM brief).

**P5. Behind the site**

- [ ] Retention job: erase leads after the agreed period, never under a year; keep the consent proof.
- [ ] Access log of who viewed or exported leads, one-year logs, encrypted backups, security headers,
      HTTPS-only, encrypted database disk (Rule 6).
- [ ] Breach steps written: Board without delay and in detail within 72 hours, each person without delay,
      CERT-In in 6 hours.
- [ ] Contracts with every processor (hosting, WhatsApp or SMS, CRM); a record of what is processed and why.
- [ ] Staff notice for admin users; wording for calls, WhatsApp chats and in-person visits.

**To decide** (recommendation first)

- Two ticks as in P1 (changes "one tick covers everything"); or keep one.
- Keep campaign tracking with a banner; or drop it, so no banner is needed yet.
- Erase leads 2 years after last contact; or another period (1 year at least).
- Build to the stricter of DPDP and GDPR now, representatives only if we market to the EU or UK; or DPDP only.

**From you:** PIKORUA's legal name and address, privacy email, contact person, where hosting and backups are,
whether NRIs in the EU or UK will be targeted, and a lawyer to review.

**For the lawyer:** DPDP wording and languages (are all 22 needed?); Rule 8(3) against a GDPR delete request;
the MeitY corrigendum of 16 Dec 2025; age check; OpenStreetMap tiles without consent; TRAI rules for calling
leads; whether forwarding enquiries needs a RERA agent number.

### Admin screens not built (asked 2026-12-25: "start with the remaining work of admin panel")

"Editing FAQs, payment plans, towers and nearby places. Choosing which projects are featured on the Home
page." Use Astryx for the UI. No schema change needed.

Phase A, three new tabs on a project:

- [ ] A1. FAQs: add, edit, remove, order.
- [ ] A2. Towers: name, floors, units, available (behind the code), status, progress, expected date, order.
- [ ] A3. Payment plan: name, type, "as of" date, source, notes; steps as rows (percent, milestone, note)
      with a running total that must reach 100 to save. One plan belongs to one project.

Phase B:

- [ ] B1. Nearby places tab: search a place by name; distance and time by road on OpenStreetMap, never
      typed. Metro and landmark stay automatic and are shown read-only.
- [ ] B2. "Home page" screen in the side menu: Residential and Commercial lists of featured projects, drag
      to reorder, add from published ones. Empty list: the banner keeps showing published projects.

To decide (recommendation first):

- Added places: by car, and the site says "by car"; or walking like the metro.
- Featured: no start and end dates; or with dates.
- FAQ answers and plan notes: refuse "freehold", stamp duty, GST, yield and appreciation; or no check.

### Get the 39 listings in (asked 2026-12-24; plan waiting for "go")

"all the data which we can find about them, lets get all that verified data in and make it listable"

- [x] 1. The 30 from GujRERA: all in (ELYSIA block 46, TWIN TOWERS EAST block 15).
- [x] 2. GIFT City import (`bun run gift:import`): 9 office drafts, the official zone mark for them and
      for Pragya, XChange and Rajyash. Their sizes are "Area" (the city does not say carpet). Those three
      keep GujRERA's carpet sizes and booked counts, not the city's.
- [ ] 3. Facts from developers' own websites (bedrooms, amenities), each with its source. Not started.
- [x] 4. Descriptions for all, put together from each record (`bun run drafts:describe`, new imports too).
- [ ] 5. From the user: sale or lease per building, permission for photos.
- [ ] 6. Map position for LIC, Prestige Fintech Tower, FlexOne, Savvy Pragya-2 and the IFSCA building
      (not on OpenStreetMap by name), so they have no metro distance.

### Real data, landmarks and a friendlier admin (asked 2026-12-24)

- [x] 1. Brochures: 9 buildings on file in `brochures/` (developers' own sites and the city's site, no
      portals). List and marks in `brochures/property-list.md`; the admin shows each one's state. They are
      read, not attached for download: developers' files carry phones and emails.
- [x] 2. Cards and the price panel name the nearest well-known place, by road on OpenStreetMap: GIFT One
      Tower, World Trade Center or the metro station (`lib/config/gift-city`).
- [x] 3. Sample projects, developers, prices and popular searches are out of the database. The sample
      files now serve the tests only; a live site without a database refuses to start.
- [x] 4. Admin: counts that filter, progress and missing items per project, a checklist on each project,
      a banner for a brochure waiting to be reviewed. Checked in a browser on a copy of the database.
- [x] 5. Regalia: all its plans are marked SBA only; the carpet figures on the site are GujRERA's.
- [x] 6. "What is left": the list below.

### What is left (asked 2026-12-24: "list all these remaining things in the tasklists")

**A. The user's work on the listings**

- [ ] Review the 7 brochure readings, then review and publish drafts.
- [ ] Say sale, rent or lease per project (the 9 city offices are marked lease, unconfirmed).
- [ ] Prices and rents; photos the site may use; brochures for the 22 still missing.
- [x] Map pins for GIFT City Club and Grand Mercure (2026-12-24).
- [ ] Map pins for LIC, Prestige Fintech Tower, FlexOne,
      Savvy Pragya-2, the IFSCA building and the six unfinished buildings added on 2026-12-24.

**B. Before launch**

- [x] Admin screen for enquiries and visit bookings (`/admin/enquiries`, 2026-12-24).
- [ ] "the enquiries screen should be in sync with the crm" (user, 2026-12-24): with 3A-3, leads go to
      the CRM and its statuses come back. Then show those and drop the interim New / Contacted / Closed.
- [ ] Real one-time codes: WhatsApp or SMS provider, `SMS_PROVIDER`, `SESSION_SECRET`.
- [ ] Legal and consent wording reviewed (see "Privacy: DPDP and GDPR"); RERA agent number; support
      email and social links; real visiting hours.
- [x] Deployment guide and data handover for a colleague (`docs/deployment.md`, 2026-12-25).
- [ ] Hosting, domain, backups of the database, `uploads/`, `private-files/`; copy the local data there.
- [ ] A downloadable brochure per project with no developer phone or email.
- [ ] Found missing on 2026-12-24: security headers (none are set), deploy and backup scripts, and a
      pre-launch security, speed and search-engine review.
- [ ] Suggested, not agreed: visitor analytics and error alerts (the site has neither).

**C. Maps on OpenStreetMap** (user, 2026-12-24: "use the openstreetmap until we buy a domain for it")

Decided 2026-12-24: Leaflet with OpenStreetMap tiles; place suggestions as the visitor types (Photon).
Google Maps later, with a domain: Maps JavaScript, Places (New) and Routes APIs, one key restricted to the
site's address.

- [x] C1. A real map on the project page, with a location pin.
- [x] C2. Block map on real streets, GIFT SEZ shaded, a pin per block; pins too close to show apart are
      grouped and open on tap. Residential says "GIFT SEZ" only.
- [x] C3. Commute filter: any place (suggested as typed) or one of seven, by car or on foot, with time
      and distance by road. No live traffic, so the time-of-day, public transport and two-wheeler choices
      are gone.

**D. Admin, not built**

- [ ] Editing FAQs, payment plans, towers, nearby places and which projects are featured: planned above.
- [ ] A way to make a clean copy of a developer's brochure for download.

**E. Later**

- [ ] Weekly inventory check with dates and changes.
- [ ] CRM sending (waiting for the developer).
- [ ] Popular searches from real searches; a page explaining GIFT City terms and zones.
- [ ] Facts from developers' websites (bedrooms, amenities) where there is no brochure.
- [ ] Short videos (ShortyEdit added to this machine's Claude Code, needs sign-in; needs real photos).
- [ ] PropCompare commercial side: parked.

### Details by property type, brochure reading, enquiries screen (asked 2026-12-24; approved)

- [x] 1. "It has no screen for enquiries and visit bookings add this in the tasklist": an admin screen for
      enquiries and visit bookings.
- [x] 2. "make a structure of details for resedential and commercial projects that we need and show".
- [x] 3. "update that brochure reading module", porting what helps from PropCompare: "we might not need all
      that indepth details".
- [x] 4. Update "rera fetching module according to the property type" (residential / commercial / mixed).
- [x] 5. "start fetching data using it".
- [x] 6. "give me the list of properties so i can try to find the brochures": folder `brochures/` (not in git).
- [ ] 8. Brochures still to come. XChange Plaza and FlexOne are on the city's site: download needs a yes.
- [ ] 9. Check the new admin screens (Details tab, "Read again", review page) in a browser.
- [ ] 7. Later, "can we keep track of inventory of the units from rera or that gift city website?": a weekly
      check that saves counts with each source's date and flags changes. Booked (GujRERA, per filing) and
      vacant (city site, undated) are different things.

### GIFT City official data (asked 2026-12-24)

- [x] 1. "verify by their coordinates ... check if they fall in gift city boundary": checked against the
      OpenStreetMap outline (not an official boundary). All 45 naming GIFT City checked; 30 projects inside
      in all. The wider scan was stopped (user: only the "gift city" search results were needed).
- [x] 2. Official site: 71 buildings (17 residential, 54 commercial). All 15 private residential ones are on
      GujRERA; 42 commercial ones are not. SOBHA ELYSIA is at 46H and I; SHILP TWIN TOWERS is in Block 15.
- [x] 3. "make our knowledge base about gift city stronger": `docs/gift-city.md`.
- [x] 4. Official buildings GujRERA lacks, as drafts: finished offices with space, and unfinished ones
      named by plot (user, 2026-12-24: "we can also include under construction properties, even properties
      whose construction is about to start"). Added 13A, 13C, 14B, 14D & 14E, 15E, 15F (hidden on the
      city's site, so unconfirmed). Unclear use, not added: 14C, 14G, 24B, 38B, 47B. They publish only
      with a RERA number, or as lease only.
- [ ] 5. Later: "add commercial property support on propcompare ... then just pipe those details here".
      Parked (user, 2026-12-24: "keep propcompare commercial side off for now").

### Real properties (asked 2026-12-23; "okay, build it, go ahead")

- [x] 1. "first priorities is to get all the properties of rera, and i think there are about 48 of them":
      "Bring in all" on the Import screen; drafts only, skips what is already a project.
- [x] 2. "like propcompare where i upload a property and its rera number and then the details get extracted and
      fetched": Import (RERA) and New project (no RERA) both take a brochure.
- [x] 3. "most of commercial properties wont be available on rera": publishes without RERA with a reason
      (completed building, or lease only); `lib/rules/publish`.
- [ ] Fill in and publish the drafts: description, bedrooms, offers, prices or rent, amenities, photos,
      brochure. Remove the five sample projects before launch.
- [ ] From the user: block numbers for ELYSIA (likely 46, its plot sits between two Block 46 plots) and
      TWIN TOWERS EAST; the commercial buildings that are not on RERA; an OpenRouter key if brochures
      are to be read by AI (it has never read a real one).
- [ ] Ask: of the 48 the user listed from GujRERA's search for "gift city", 27 are inside GIFT City and 21
      are outside it (Raysan, Randesan, Sargasan, Koba and further). Should the site ever show neighbours?
      They have no block number, so it would need a different location model.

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
      tables, `pdf-lib`, `sharp`, OpenRouter key), file storage in the cloud if one server is not enough.
- [x] Cards and filters count only the current side's units (a mixed project's offices no longer set its
      Residential price), one monthly line per card, size rows restyled
- [x] Home lines, "GIFT SEZ" on SEZ homes, metro distance on cards
- [x] "that x meter from y loc should be accurately counted from maps according to roads" (user, 2026-12-23):
      real projects are routed by `bun run metro:route` and OpenStreetMap is credited. Sample projects keep
      hand-typed figures. It starts from the plot's centre, not its gate; not yet spot-checked on the ground.
- [ ] Later (user, 2026-12-23): "a short explanation page for these terminologie specific to gift city, its
      zones and rules and etc or showing those things in the i btn, but thats for future"
- [x] Step 1, real projects (user, 2026-12-23: "continue with step 1")
  - [x] Load Sobha Dream Heights and Regalia from the drafts and GujRERA, next to the samples
        (`data/real/`; 7 projects now).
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
- [x] 3B Admin (user, 2026-12-23: "email-password with authenticator using better auth, as used in
      popcompare so you can get the admin panel modules from there"; "finish the whole data ingestion
      pipeline and backend before we start uploading actual properties")
  - [x] 3B-1 Sign-in: email and password plus authenticator app, backup codes, no sign-up, first-admin
        script, admin shell
  - [x] Seeding must never wipe hand-added projects; database tests use their own database
  - [x] 3B-2 Projects and developers: add, edit, units, amenities, publish and unpublish
  - [x] 3B-3 Files: brochure and price sheet (private), photos and floor plans
- [x] 3C Ingestion
  - [x] 3C-1 Import a project from GujRERA by registration number (RERA, units, floor table, location,
        metro distance) as a draft
  - [x] 3C-2 Brochure pages: leave out pages, take photos and plans from pages
  - [x] 3C-3 Read a brochure with AI into draft fields for review. Built and tested against a stand-in;
        needs `OPENROUTER_API_KEY` (paid) before it has ever read a real brochure.
- [ ] Go live (each deploy asked first): PropCompare's Hostinger server ("okay for now"), domain,
      backups of the database, `uploads/` and `private-files/`; set `SMS_PROVIDER`, `SESSION_SECRET`,
      `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`, `NEXT_PUBLIC_SITE_URL`.
- [ ] Later: Google Maps place search (paid key), land-record checks (never private owners' records),
      "Compare" link to PropCompare.

**Data findings and decisions (2026-12-23)**

- GujRERA outlines are not plot boundaries (checked 2026-12-24): only 4 of 29 are within 10% of the
  registered land area (Regalia 5,410 vs 2,553 sq m; Stella 223 vs 6,515). Our copy is exact. Cause: drawings nobody checks (phases repeat one site, different developers overlap). Not drawn on
  any map (user, 2026-12-24: "remove it").
- The GIFT SEZ line was placed using those drawings, so it was checked again against OpenStreetMap: on
  its two road sides (north, east) it sits a median 4 to 5 m from the road. West and south not checked.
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

### 2026-12-25

- A colleague can deploy from the repo: `docs/deployment.md`, `README.md`, and a data handover bundle.
  Rehearsed on an empty database: restore, build, all 31 sitemap pages answer.
- Fixed: block pages failed on a site built before it had any blocks.

### 2026-12-24

- Jan-Mangla and Janaadhar Mangala are one estate (GIFTCL filed wings 45Q to 45V), now one draft. Its
  20,820 sq ft "home" row is a GujRERA oddity to check before publishing.
- Six unfinished office buildings from GIFT City's list added as drafts (43 listings). GujRERA has no
  GIFT City project we lack.
- Smart Life I and II are one project, "Smart Life" (two phases, 4 towers, 357 units). Pragya (15A) and
  Savvy Pragya-2 (15C1) stay apart: different plots and companies.
- The two WTC entries are one, "WTC Towers" (4 towers, 1,500 units, both registrations), as the user asked.
- Upgraded to Next.js 16 (the Active LTS; 15 stops getting security fixes on 31 Jan 2027).
- Real maps on the project and block pages, on OpenStreetMap, with GIFT SEZ shaded.
- Visitors can search any place to commute to, and see time and distance by road.
- The admin lists brochure downloads and site visits, with call, WhatsApp and a follow-up tick.
- The admin looks calmer and clearer: dark side menu, tabs with round counts, numbered projects.
- Sample data removed; cards name the nearest landmark; the admin shows what each project lacks.
- 9 buildings have brochures and 9 are read (about $1.22 in all).
- 39 real listings are loaded from GujRERA and the GIFT City site, all with sizes and a description.
- Projects show building facts that suit their type; the brochure reader asks by type and reads
  Regalia and Dream Heights correctly (about $0.10 a brochure).
- The official GIFT City building list, zones and documents are written up in `docs/gift-city.md`.
- GIFT City's GujRERA projects were re-checked by coordinates; the count is still 30.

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
- Both real projects offer their brochure, without developer phone numbers or emails.
- There is an admin: sign in with an authenticator app, add and publish projects, upload files.
- A draft project can be imported from GujRERA; brochure pages become photos and plans.
- The admin has a side panel and was rebuilt with Astryx.
- One button brings in every GIFT City project from GujRERA; 30 found, 26 new drafts beside the 2 already on the site.
- A project not on RERA can be published when it is completed or lease only.
- A brochure can be added while creating a project.

### 2026-12-22

- Home, Search, Listings, project page, gallery, blocks, developers, Saved, My space, Menu and legal pages all
  work on phone and desktop; downloads and visit booking work with a test code.
