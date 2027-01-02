# GiftCityDekho

GIFT City (Gandhinagar) property listing and discovery site, residential and commercial. Lead generation for PIKORUA Realty (Ahmedabad). The site brand is "GiftCityDekho" (user, 2026-12-25). PIKORUA is the contact behind it: every call, WhatsApp and callback lead goes to PIKORUA.

Mobile first, then desktop. Not an "authority verified" or "trusted" site: no taglines, trust claims, stats, testimonials or "verified" wording. The two stamps (RERA registered, GCD Certified; user, 2026-12-26) say only what is checked: see Rules.

## Start here

If your instructions don't already include the working rules (heading "Working rules"), read `docs/WORKING-RULES.md` first.

Documents: `docs/TASKS.md` (open tasks, where to resume, session log), `docs/db-schema.md`, `docs/ui-data-needs.md`, `docs/search-filters.md`,
`docs/gift-city.md` (facts about GIFT City and the official list of 71 buildings, with sources), `docs/deployment.md`
(server set-up, updates, backups, launch blockers), `docs/whatsapp-templates.md` (what is entered in Meta's WhatsApp
Manager; change it with any change to what a template is sent), `docs/privacy-operations.md`, `docs/legal-review.md`
(everything waiting on a lawyer, kept together; user, 2027-01-02).

Design references: `design/ai-studio/components/` is the base app to port from; `screens/` holds the Stitch designs and the user's screenshots (local only, git-ignored). Take inspiration from screenshots and improve on them; do not copy.

Before calling work done: `bun run typecheck`, `bun run lint`, `bun run test`, a production build (see Learned rules), and a look in the browser at 390px and 1440px.

## Status and scope

- Phases 1 and 2 (frontend) are done. **Phase 3, the backend, was approved on 2026-12-23**; sign-in, leads, admin and ingestion are built (`docs/TASKS.md`). `docs/db-schema.md` is the database design; change it to fit what the site needs (user, 2026-12-23) and keep it matching `data/db/schema.ts`.
- Out of v1: compare, video/reels, reviews, visitor sign-in/accounts, app-install banners. Sponsored
  banners were added on 2026-12-30 (user). Calculators were added on 2026-12-26, unit inventory and past sale rates on 2026-12-29 (user). The insights page (bookings, shortlists, IFSCA and report figures) was removed on 2026-12-30 (user: no point to it): don't bring it back unasked.
- New features were approved on 2026-12-26 (alerts, guide and AI assistant, smart matching, Hindi and
  Gujarati, stamps, events; web app skipped for now). Their phases are in `docs/TASKS.md`. (The admin at `/admin` has its own sign-in; reading a brochure with AI is an admin tool.)
- Work in phases and stop after each for approval. The current phase and next step are in `docs/TASKS.md`.

## Stack

- Next.js 16 App Router (Turbopack), React 19, strict TypeScript. Stay on the Active LTS major. Package manager: **bun** (`bun install`, `bun run <script>`).
- Tailwind 4 with design tokens in one place (`app/globals.css` `@theme`). Our own components live in `components/ui`.
- **Astryx** (`@astryxdesign/core`, StyleX, pre-built CSS) is used in a hybrid way: only for complex primitives (sheets/dialogs, tabs, carousel, form fields) themed to our cobalt (`theme/gift/giftTheme.ts`, rebuild with `bun run theme:build`), wrapped by our own `components/ui` so screens never import Astryx directly. The admin is built wholly on Astryx (user, 2026-12-23: side panel, `AppShell` + `SideNav`): `components/admin` imports it directly, `app/admin` does not. The Astryx Claude skill is installed (project scope). Look things up with `npx @astryxdesign/cli component <Name>` / `docs <topic>`; never use the unscoped `astryx` package name. Keep Tailwind's `@import` and put the `@layer` order line above it; do NOT import Astryx's `tailwind-theme.css` bridge (it would remap our `primary`).
- Fonts: Figtree (user, 2026-12-27: not Anek), self-hosted via `@fontsource-variable/figtree`, Noto Sans for Hindi and Gujarati (no third-party font requests). Images via `next/image` with fixed aspect boxes. Icons: `lucide-react`.
- Maps: Leaflet with OpenStreetMap tiles until the site has its own domain, then Google Maps (user, 2026-12-24). Providers in `lib/config/maps.ts`; screens use `components/ui/map/site-map`. Place search is Photon, travel times the OpenStreetMap routers. Keep the OpenStreetMap credit visible.
- Database: Postgres 17 with Drizzle, run locally by `docker-compose.yml` on port **5434** (5432 and 5433 belong to other things). Without `DATABASE_URL` development serves the sample files (the live site refuses to start). Samples exist for the tests only: `db:seed` loads real data unless `SEED_SAMPLES=1`. `bun run db:up`, `db:generate`, `db:migrate`, `db:seed` (wipes and refills, local only).
- Tests: vitest. Lint: ESLint flat config (`eslint.config.mjs`) + Prettier. Scripts: `dev`, `build`, `lint`, `typecheck`, `test`, `test:db` (needs the database), `format`.

## Structure

```
app/[locale]/        public routes (server components by default); English has no prefix
  (tabs)/            screens WITH the bottom tab bar: Home, Search, Map (/blocks), Saved, Menu
  (plain)/           screens WITHOUT it: Listings, Project detail, Gallery, Developer(s), My space, Legal
  admin/             staff only: sign-in, projects, developers, GujRERA import, brochure pages
components/ui/       shared kit: Button, Chip, Sheet, Field, SectionBand, ProjectCard, ProjectRow, ModeTabs, project-facts, ...
components/<screen>/ screen-specific parts
data/                the ONLY place that knows where data comes from
  types.ts           domain types aligned with docs/db-schema.md (camelCase)
  repositories/      interfaces: ProjectRepository, DeveloperRepository, BlockRepository, LeadService, OtpService, DeviceStore
  mock/              mock implementations (backed by seed/*.json)
  seed/              sample JSON data
  real/              real projects (GujRERA and brochures), loaded next to the samples
  catalog/           the one copy of listing, filtering and assembly logic, over either source
  db/                Drizzle schema, migrations, loader, lead and code storage
  otp/               one-time code rules
  auth/              admin sign-in (Better Auth): config, guard, actions
  admin/             what the admin reads and writes (drafts included)
uploads/             pictures added in the admin, served by app/media (not in git)
private-files/       gated files, served by app/files through signed links
  index.ts           factory: the single place that picks sample files vs database
scripts/             seed-db, test-db, route-metro (`bun run metro:route` after adding a project),
                     gift:import (city list), rera:refresh, drafts:describe
brochures/           brochures as developers send them (not in git, never served)
lib/                 pure helpers: format (Indian numbers, area), rules (SEZ/DTA, gating), config
  rera/ sms/ units/ ops/ security/   copied from PropCompare
  ai/ gift-city/     brochure reader (by property type); GIFT City's building list
lib/config/          site.ts (brand, PIKORUA contact, advisor), consent.ts, legal.ts
docs/                db-schema.md, ui-data-needs.md
public/placeholders/ clearly marked placeholder images
```

## Rules that must hold

**Admin**

- Every admin page, action and route checks the admin itself (`requireAdmin` / `currentAdmin`): a layout or a hidden button is not a guard. No sign-up, no `/api/auth` route; the first admin comes from `bun run admin:create`.
- Imports and AI reading only make drafts or suggestions. A person publishes.
- What GujRERA can fill lives once, in `lib/rera/fill`, used by imports and "Fetch from GujRERA" (user,
  2026-12-29). It fills empty fields only. A new admin field that GujRERA states goes there. The brochure
  and plans a developer filed are linked for the admin to read, never attached.
- A published project shows the copy taken at publish (`project_live`, `data/db/live`): edits, imports
  and refreshes wait until they are published (user, 2026-12-25). A new kind of project data must be added
  to that copy and to its list of changed parts. Developers, Home page choices and general FAQs are live
  at once.
- Publishing needs a RERA registration, or a stated reason why none is needed (completed building, or lease only) that the unit types and stage agree with. The rule lives once, in `lib/rules/publish` (user, 2026-12-23: most commercial property is not on RERA).
- GujRERA rows carry prices, buyer names and phones: copy named fields only (`lib/rera/unit-list`).
  GIFT City's list carries occupant names and developer contacts: same rule (`lib/gift-city`).
- Building facts by property type live once, in `lib/config/project-facts.ts`.
- A new project is uploaded only with a brochure that has floor plans (user, 2027-01-02: "going forward,
  we will only upload projects with brochures which have floorplans in it"). Missing plans are not
  gathered from developers' websites.
- Attach every brochure we have and read, as the developer published it (user, 2026-12-31: "we need to
  provide all the brochures that we already have"). This replaces the earlier rule that a brochure shown to
  visitors carries no developer phone or email. Never replace a brochure a project already has.
- `bun run db:seed` refuses to wipe projects added in the admin. `test:db` uses its own `_test` database.

**Data layer**

- No component, page or hook imports `data/mock`, `data/seed`, `data/real` or `data/db` (enforced by ESLint). Everything goes through typed repositories obtained from `data/index.ts`.
- Gated data (price sheet, brochure URL, exact tower/unit availability) comes only from separate repository methods that need an OTP verification token. Open methods never return it.
- Every form that asks who someone is uses `components/lead/person-fields`.
- One-time codes are checked on the server (`data/otp`, signed session in `lib/session`). Without `SMS_PROVIDER` they are in test mode: nothing sent, sessions prove no number, "My enquiries" stays on the device. `LeadService` stores leads in the database. No CRM calls yet.
- Gated files live in `private-files/` and never leave the server (user, 2026-12-26): a verified visitor
  reads them at `/projects/<slug>/view/<file>` as pictures of the pages, through short-lived signed
  links (`lib/files`, `lib/page-images`). No route serves the file, and there is no download button. "My enquiries" is read by verified phone number (`LeadService.listEnquiriesByPhone`), not by device.
- Matching lives once, in `data/catalog/match`: filters, the typed search (`lib/match`), the popup and
  later alerts and the assistant use it. A price on request stays in budget results, marked (user,
  2026-12-26). The model that reads searches is off unless `OPENROUTER_SEARCH_MODEL` is set.
- Each side counts only its own units (user, 2026-12-23): a card's price, area, unit types and rent or lease, and every filter and sort, ignore a mixed project's other side. The project page shows the whole project.
- Listing rules live once, in `data/catalog`; never write a second copy as SQL. Nothing from an unpublished project is loaded, and availability never travels with open rows (`bun run test:db` checks both).
- A schema change is a new migration (`db:generate`) plus `docs/db-schema.md`. If the UI needs a field the schema lacks (or vice versa), record it in `docs/ui-data-needs.md` under mismatches.

**Large and custom requirements** (user, 2026-12-29)

- `/requirements` is its own page for large offices and custom needs: offices and shops only, no
  Residential side. Home and search stay as they were; its link is small, centred under the Home search (user, 2026-12-29).
  The visitor stays on the site: answers are matches on the same page. No form is sent and nothing is stored.
- Its answers are the listings address (`lib/listings-params`), matched by `data/catalog/match`.
- Its look is its own (user, 2026-12-29: premium, a wow effect, not a form): words on a dark wall beside a
  full-height picture, nothing laid over it; an opening screen, one question to a screen, then a wide spread per building (`components/requirements`). The spread is the one
  exception to the one project card.
- Its headline "Space for your whole team" is the user's choice (2026-12-29) and claims nothing; keep it that way.
- A floor's size adds up its units at their smallest (floor tables). Never word it as free or available.

**Floors and large spaces** (user, 2026-12-30)

- How a size is answered lives once, in `data/catalog/space`, for filters, `/requirements` and the
  assistant, in this order: a space of about that size (up to a quarter over); whole floors together;
  units on one floor; part of a whole floor. From 5,000 sq ft (`lib/space`) floors and units that add
  up count unasked.
- An office, shop or showroom is never split. A whole floor sold as one space may be asked about, from a
  quarter of it and at least 5,000 sq ft, and never where the owner said no.
- Say only that we can ask the owner, never that part is offered or free. The part stays in results,
  marked, and is left out of alerts. Carpet area is never passed off as another kind, or added to
  outside "RERA area".
- **RERA area** (user, 2026-12-30) is our own name for carpet plus GujRERA's exclusive balcony and
  terrace area (`lib/rera/rera-area`). Show it only with those two figures and its (i)
  (`components/ui/rera-area`; user: hover, or a tap on phones), never as "carpet". Carpet stays stored as filed; searches, matching, rates and calculators use carpet.
- The owner's answer is on the floor row and is never sent with the open project.
- A brochure's floors are suggestions (`bun run floors:read` on the server): a person copies them in the
  admin and publishes. A floor larger than its plot is questioned there.
- The assistant is given the matcher's lines on a size and does no area sums of its own.
- A floor table shows floors that say the same on one line, on the project page and in the admin
  (`lib/floors` `sameFloors`; user, 2026-12-30). The stored rows are never joined for it.

**Alerts** (user, 2026-12-26)

- An alert is a listing search. A project is sent once, only when it newly matches; at most one message
  a day; rules in `data/alerts/service`. One alert per number and per address.
- A number is proved by a code, an address by a link. The alert's id is the secret in its link: never
  send it to the browser that set the alert.
- A way of sending shows on the live site only when its keys are set (`lib/alerts/config`). Alert consent
  has its own wording and versions in `lib/config/consent.ts`.

**Project updates** (user, 2026-12-28)

- A visitor follows a project for construction progress, price, and rent or lease (`data/follows`, own
  consent wording). An update is sent once, at most one message a day for a project.
- Nothing shows or is sent until a person publishes the update in the admin. GujRERA checks
  (`data/updates/check`) and project publishes (`data/updates/changes`) only draft. Published updates
  are live at once, apart from `project_live`.
- GujRERA's filing carries names and details: `lib/rera/progress` reads named fields only. Site photos are
  our own copies, credited and dated, never hot-linked; say "as the developer filed", never "verified".
- An update's wording lives once, in `lib/updates/describe`, for the page, email and WhatsApp.

**Unit names** (user, 2026-12-31)

- A home is named by its configuration ("1.5 BHK", "4 BHK Duplex", "Penthouse", "Studio"), its sizes
  beside it, and never by its size (user, 2026-12-31: "as per their configuration and type, not their
  sizes"). GujRERA states no bedrooms, so they come from the brochure or from a person (the Units tab);
  where neither says, the name is "Apartment". Never guess a count from a size. Bedrooms may be counted
  from a home's own plan. The stored count is whole (a 1.5 BHK is filtered as 1); the name says the half.
  The rule lives once, in `lib/units/names` (`asHome`, applied on every save).
- A carpet range a brochure's table gives for a kind of home covers every size inside it, from any of
  the project's readings (`carpetRanges`).
- A key plan that numbers only positions on a floor names a size where every flat of it agrees; two
  sizes and two plans at one position pair in order of size (`matchByPositions`).
- Homes are matched by the flat numbers a plan is marked for, then carpet, then the brochure's "RERA
  carpet + balcony + wash" against GujRERA's carpet plus balcony. An area not called anything that
  meets carpet plus balcony is for a person (it named two Skyview penthouses "2 BHK"). Never estimate
  a home's bedrooms from a saleable size.
- The project page lists only the layouts we have (user, 2027-01-02: "only show the plans that we have"):
  a home with no configuration and no floor plan is not listed, and one line gives the sizes left out and
  asks the visitor to contact us. The rows stay stored, for sizes, counts and searches. The rule lives
  once, in `lib/project` `listedUnits`.
- The admin shows each unit type's RERA area beside its carpet and says it is from GujRERA (user,
  2026-12-31).
- A plan is matched to a filed size by carpet, then carpet plus balcony; one that agrees only on the
  balcony, or whose balcony disagrees, is for a person to tick.
- A source is credited only for what was taken from it: attaching a file credits nothing.
- A brochure's homes are read the way PropCompare does (user, 2026-12-31: "the method should be same"),
  in `lib/ai/homes`: a map of every home and all its floors, one reader per home that must open each of
  its pages, a checker for what was doubted, every answer saved before it is read, a cost cap. Code
  decides each area's kind and converts it. Changing the rulebook's words bumps `RULEBOOK_VERSION`.

**Unit inventory and figures** (user, 2026-12-29)

- Units, booking counts, sale figures and construction progress come from GujRERA by itself in the `jobs`
  service (`data/jobs.ts`), one job on the filing's quarterly cycle (user, 2026-12-29: one return carries
  them all): first look 10 days after a quarter ends, again every 2 days until it is in (weekly after 60),
  once more 20 days after filing for corrections, then nothing till next quarter. Once a quarter after a
  final return or a year of silence; a new registration is read daily until its first. The rule lives once, in
  `lib/rera/filing-schedule`. Units are live at once, apart from `project_live`; a filing that looks wrong
  is held for a person. Show them only for published projects, with the filing's date.
- A filing carries buyers' names and values: `lib/rera/inventory` reads named fields only, and no unit
  value is stored. Money figures are for groups of ten or more, per project and use, never per unit (user,
  2027-01-02; `lib/rera/sales`).
- "Booked" and "not booked", never "sold" or "available". A floor is read from the unit number; where the
  number does not say, show "floor not known", never a guess.
- The project page draws graphs, not rate tables (user, 2027-01-02): units booked over time, and one rate
  graph switched between over time (a smooth line shaded under, no dots) and by size (columns; never a
  scatter), with a point's figures on hover or tap and the same figures as a table for those who ask. Open, per use, never an asking price. A point is a group. The developer's filed estimate is
  not shown (it is not a market price). No fitted line, percentage rise or forecast, always "not investment
  advice". The figures are worked out while a filing is read (`sales` on the reading); raise
  `SALES_VERSION` when what is worked out changes, and the `jobs` service reads every filing again.
- Every figure keeps the date of the filing it was worked out from (`rera_rate.filed_on`), never a newer
  one. Units filed as "Other" count in no rate, and a unit form dated apart from its return is held.
- Counts are open; the unit-by-unit view (`/projects/<slug>/units`) is behind the code, records a
  "Unit list" enquiry and never adds a unit number to an open method (`data/catalog/inventory-repository`,
  the one copy of unit filtering). `/units` searches across projects. Links show only when a published
  project has units.
- A filing over a year old is marked and left out of totals (`lib/inventory`).
- Anything else that keeps itself up to date is a job in `data/jobs.ts`, never a new crontab line.

**Re-checks** (user, 2026-12-29: figures stay up to date, with source and date)

- What a machine can read is a job; what a person types is listed on the admin's opening screen when due:
  calculator rates after six months, published prices after 90 days (`data/admin/due`).

**CRM** (user, 2026-12-26)

- Spec: `GIFT_LISTINGS_API_CRM.md` in the project folder, never committed (the repository is public).
- A lead in the CRM shows the CRM's status and cannot be changed here (`data/crm/sync`). Outside the live
  site only the sandbox address is accepted. Never log a payload.
- A visitor moves or cancels their own visit in "My enquiries"; it is stored, then passed on, and if the
  CRM refuses, the CRM's record wins.
- Visit times and the project page's advisor (name and numbers) come from the CRM (`data/crm/reads`); our
  own hours and `lib/config/site.ts` when it has none. Everywhere else calls go to the main number.
- A Call or WhatsApp tap is reported with no personal data (`components/layout/contact-clicks`). A link on
  a card names its project (`project` on `CallLink`).

**Guide and assistant** (user, 2026-12-26)

- Guide text lives in `lib/config/guide/`, a page per topic, three languages alike (a test compares them),
  each with its sources and the day they were read. It is what the assistant knows (tax pages excepted),
  with the published listings; never add a fact without a source.
  It is also told what screen the visitor is on (`data/assistant-page`: looked up, never the address's
  own words).
- Tax and regulatory explainers carry `review` and stay off the live site until a qualified professional
  is named there (user, 2026-12-28). They name no rate, amount or exemption.
- The assistant answers only about GIFT City, its property and this site (user, 2026-12-29: it once
  wrote C programs). Anything else gets our own refusal, and an answer with code in it is never shown.
- The assistant's answers are checked before they show (`lib/ai/assistant` `unsafe`). Conversations are not
  stored on the server; the visitor's device keeps one for 24 hours after its last message, with
  "New chat" (user, 2026-12-29; `lib/chat-history`). A question can be spoken (user, 2026-12-29):
  the browser's own speech recognition, no audio to our server, no button where it has none. It is off unless `OPENROUTER_ASSISTANT_MODEL` is set.
- The assistant is a round button at the bottom right of every public screen that opens a small chat
  (user, 2026-12-29; `components/assistant`). Anything new fixed to the foot of a screen needs its `lift`.

**Calculators** (user, 2026-12-26)

- Sums live in `lib/calc` (pure, tested); a calculator is a definition there, drawn by one screen
  (`components/calculators`). Government rates come from `lib/config/calc-rates.ts`, changed in the admin
  ("Calculator rates"); never add one without a source and the day it was checked.
- Developer charges are per project (admin "Charges" tab), go live with publish and fill the price sheet.
- An answer says what it leaves out. Never forecast a price rise: buy or rent finds the rise needed, and
  any growth or return figure is the visitor's own.

**Sources, dates and stamps** (user, 2026-12-26)

- A date is shown only when it was recorded: never today's by default. Sources live in
  `project.sources`; readings, imports, uploads and saved prices add their own (`recordSource`).
- A price is credited only to whoever gave it. GujRERA's unit values are never copied to a project's
  price: they show only as the group figures under "Unit inventory and figures".
- "RERA registered" is our mark, never "RERA verified", and carries no government emblem.
- "GCD Certified" is worked out from the listing alone, in `lib/rules/certified`: no manual ticks,
  nobody can buy it, and it says the listing is complete and current, not that the building is good.
  It has no RERA check (user, 2026-12-29: no "read in the last 90 days"); publishing already needs a
  registration or a reason.

**News, rules and events** (user, 2026-12-30)

- Three parts, each with its address: News (`/news`), Rules (`/news/rules`), Events (`/events`). The
  hourly job (`data/news/read`) reads IFSCA, PIB, GIFT City, PropShort and Google Alerts; readers are in
  `lib/news`.
- GIFT City's own list (`api.giftgujarat.in/api/updates`, user, 2027-01-02: "we have to keep it too") is
  public and undocumented. Its headlines are mostly newspapers', so each goes by its link's site, as
  below. A coming event on it is listed at once, and once only.
- Official sources go live by themselves (user, 2026-12-31: "even for the circulars"): government sites,
  GIFT City's own, RBI and Vibrant Gujarat (`lib/news/trust`), with the events they announce. Their words
  are not held for naming a tax. Everything else waits in the admin ("News"); one approval publishes the
  news and its event.
- A Google Alerts item is kept only when its headline names GIFT City, GIFT IFSC, IFSCA or IIBX (user,
  2027-01-02; `lib/news/relevance`). A passing mention further down is not enough.
- The admin lists ten to a page and says what found each item (`news_item.via`). The public lists too.
- Show only the headline, its publisher, date, "as of" and the link (PropShort's own summary too). Never a
  publisher's article text, never a page per news item, no hot-linked pictures.
- From anywhere else, a headline with a word the site never publishes (`lib/rules/wording`) cannot be shown.
- Events come from the news: a model drafts one from the page (`lib/ai/event-reading`), dates only if
  printed there; unless the page is official, a person publishes. A changed date of a listed event always
  waits as a draft. Off unless `OPENROUTER_NEWS_MODEL` is set.
- The calendar fills by itself and picking a day lists that day's events. No "Add to calendar" button or
  file (user, 2026-12-31).
- A link from outside is fetched only through `lib/security/safe-fetch`.

**Articles** (user, 2026-12-30: for search, no filler that Google penalises)

- Written only from official pages (and the PDFs they file) and our own GujRERA counts, never from a
  newspaper's article. A person can type a visitor's question and name official pages to answer it.
- The `jobs` service drafts at most one twice a week, none while two wait, and nothing when there is
  nothing new. By itself only about living, working, building or leasing property in GIFT City (user,
  2026-12-31; `lib/articles/topics` and the model's instruction); other official matter is drafted only
  when a person asks. A topic is used or passed over once. Off unless `OPENROUTER_ARTICLE_MODEL` is set.
- A person edits and publishes; nothing publishes itself. Checks live once, in `lib/articles/checks`:
  thin text, no source, barred words, trust claims, advice, links and repeats block; a figure not in the
  source needs the person's tick.
- English only, one canonical address. Sources are listed; a draft begun by AI says so.
- Pictures are our own copies with credit and licence: uploaded, or from Wikimedia Commons under a free
  licence. No model-made pictures and none from developers' brochures.

**Newsletter** (user, 2026-12-30; by itself, 2027-01-02: no one presses send)

- The `jobs` service decides and sends (`lib/newsletter/rules`, `data/newsletter`): an issue at most every
  14 days, only with a new article or newly listed building, or 3 headlines and events; nothing older than
  30 days, nothing twice; 9 am to 7 pm India time, at most 100 a day. The admin ("Newsletter") can see what
  the next one holds and pause it, no more.
- An issue holds only what is already on the site, as it is there. Own tick, confirm link and stop link;
  offered only where email has keys.

**Sponsored banners** (user, 2026-12-30; places 2027-01-02)

- Our own, managed in the admin ("Ads"): no ad network or outside script. Anyone may advertise.
- Only on news, events and article pages, search results and guide pages (`components/ads/ad-slot`): never
  the Home page, a project page or a form, and never changing a result's order or "GCD Certified".
- On news, rules, events and article pages it sits at the side, after the content on narrow screens, never
  between items (user, 2027-01-02; `components/ads/with-side-ad`).
- A banner is wide, a thin strip, square or tall (user, 2027-01-02; `AD_SIZES` in `lib/ads`). The picture
  is cut to it on upload and its stored width and height say which.
- Always marked "Sponsored" with the advertiser's name; nothing at all where none is running.
- Counts are daily totals of views and taps, with nothing about who (`data/db/ads`). A banner's link is
  marked `data-ad`, so it is not counted as a call or WhatsApp to us.

**Disclaimers** (user, 2026-12-29: "all this is not an investment advice")

- The Disclaimer page is `lib/config/disclaimer.ts`, three languages per line, draft until a lawyer reads
  it. A change to what the site shows or how a figure is made changes it too.
- A screen or message with figures, matches or answers carries its own short line saying it is not
  investment advice (`components/ui/disclaimer-line`).

**Content**

- No developer's own website is linked or sent to a visitor (user, 2027-01-02: "we dont have to give
  that publicly"). The admin keeps it; the developer repository never returns it, and a "Developer's
  website" source is named without its address.
- A project's and developer's own words are translated in the admin (Names screen, project Languages tab),
  keyed by the English text. AI only fills boxes; a person saves. `data/catalog/localize` applies them;
  anything stored or matched uses the English repositories (`getProjectRepository({ english: true })`).
- Screens are in English, Hindi and Gujarati (user, 2026-12-26). Write text as `t('English line')`
  (`i18n/t`, `i18n/server`) and add it to `i18n/lines.ts` with both translations; link with
  `i18n/navigation`, not `next/link`. The admin is English only.
- Images only; use placeholders in `public/placeholders/` that are visibly marked "Placeholder image". No hot-linked third-party photos or hosts.
- Indian number format everywhere (₹ Lac / Cr, `en-IN` grouping). Use `lib/format`, never hand-built strings. Money is rupees, area is stored in sq ft.
- Public prices also show in AED or US dollars (user, 2026-12-25): India ₹, UAE AED, everyone else $, chosen by
  country code or dropdown, else guessed from the device's time zone. Render money only through
  `components/ui/money` or `useCurrency()`. Converted figures are a guide: rupees are what is stored and
  filtered, and pages that show them carry the "Rates By Exchange Rate API" link (its terms).
- Phone numbers carry a country code (`lib/phone`, `components/ui/phone-field`); never assume +91.
- Area shows sq ft with a sq m toggle; the choice persists on the device.
- SEZ/DTA wording appears in Commercial mode on commercial projects. Homes say one thing only, "GIFT SEZ" when they are in it, never DTA (user, 2026-12-23). A Confirmed zone reads just "SEZ", "DTA" or "GIFT SEZ"; Likely and Unverified always say so (`lib/rules`).
- Project pages with homes say "99-year leasehold" and "Who can live here: Ask us" (`lib/config/gift-city`). Never say "freehold", or that anyone can buy and live in a home: see `docs/TASKS.md` data findings.
- Locations are block and zone numbers plus the distance to GIFT City Metro, measured along the roads, never in a straight line (user, 2026-12-23). Don't store Google Maps distances (its terms restrict it): route on OpenStreetMap. No invented area names (none are official).
- Monthly rent and lease amounts are shown and can be filtered (user, 2026-12-22; sample figures until real ones exist). Never publish a stamp-duty exemption, a yield or an appreciation figure. GST, stamp duty, registration and TDS rates show in the calculators only (user, 2026-12-26). Show "Price on request" (user, 2026-12-26) or omit.
- Information tiers: open (all property details), OTP-gated (price sheet, brochure PDF, exact tower/unit availability), advisor (call or WhatsApp).
- Consent checkbox is never pre-ticked. Consent and data-use copy lives only in `lib/config/consent.ts` (legal wording will be reviewed and edited there). Never edit an old wording version: add a new one.
- Privacy (user, 2026-12-25; stricter of DPDP and GDPR): two ticks (contact for this request, required;
  other offers, optional and nothing depends on it); campaign tracking only after "Accept"; enquiries erased
  2 years after last contact, never under 1; nothing optional is stored before a choice. A change to what is
  collected also changes `lib/config/legal.ts`.
- No "Operated by" line in the footer (user decision 2026-12-22). A RERA agent registration number is likely needed somewhere before launch.
- Footer is short (user, 2026-12-26): the indigo advisor band, then Explore, Yours and Legal. No lists of search links. Social links and support email come from `lib/config/site.ts`; never invent them.
- Analytics and lead tiers (user, 2026-12-30: port PropCompare's module; a lead is someone who gave a number
  through a button, its level comes from how much they did and how long they spent): "Accept" covers
  campaign tracking and the browsing record, each switchable in Cookie settings. An event (`lib/analytics`)
  carries a kind of screen, an action from a fixed list, seconds and a public short name, never a page
  address (alert and follow links are secrets), typed or button words, a name or a number; staff signed in
  are not counted. Time counts only while the page is in front and in use. Tiers are points from fixed rules
  in `lib/lead-tier`, worked out when read, shown only in our admin and never sent to the CRM. Someone who
  opted out has none. Alerts and follows are not used for it: their consent covers messages only.
- Saved, Recently viewed and Preferences live on the device (localStorage via `DeviceStore`). No login. No seeded fake saved/recent/enquiry data.
- Contact values (PIKORUA phone/WhatsApp, advisor name) live only in `lib/config/site.ts`.

**UI quality**

- Tab bar only on tab screens (`(tabs)`); none on Project detail, Gallery or sheets.
- Mobile layout first; 44px minimum tap targets; WCAG AA contrast; visible focus; never hide scrollbars globally; lazy-load images below the fold; reserve space for every image (no layout shift); respect `prefers-reduced-motion`.
- Every data route gets `loading.tsx`; project, developer and block pages get `generateMetadata`, breadcrumbs and JSON-LD (never an Offer or price).
- Keep components small. One implementation per UI element (one project card, one back-header, one save button).

## Reference: PropCompare (sibling app)

`D:\Pikorua\PropCompare` is read-only reference for GujRERA ingestion, OTP adapters, SEO helpers, legal config and media handling. Port from it rather than reinventing; never edit it, never read its `.env`. Its product rules (no prices, sign-in gating, terracotta palette) do NOT apply here.

## Housekeeping

- Never commit secrets. `.env*` is git-ignored except `.env.example`. No API keys are needed by this repo.
- **Never credit Claude or any AI in git history** (user, 2026-12-23): no `Co-Authored-By` trailer, no "Generated with" line, no other AI trailer in commits, tags or pull requests. It must never appear as a contributor. `.claude/settings.json` turns the default attribution off.
- Commit and push after each finished phase (user, 2026-12-23: "commit and keep pushing phase wise"). Run the checks first. Deploying still needs asking: a merge or push to `main` deploys to the live
  server (`docs/deployment.md`, user 2026-12-25), so work on a branch.
- Do not touch files outside this project folder.

## Learned rules (do not regress)

- Umang Amrania also works on this repository (user, 2026-12-26: "always check for changes in the git
  branch before pushing"). Before any push: `git fetch`, read what is new, rebase onto it and run the
  checks again. A push to `main` deploys, so push a branch.
- Every link to a project or its gallery uses `components/ui/project-link` (opens a new tab). Search, filters and developer/block links stay in the same tab. Pass it `mode` where the list knows it: a mixed-use project page shows SEZ/DTA only when opened from Commercial.
- A `next dev` server is often running on port 3000. Never `bun run build` into `.next`: use `NEXT_DIST_DIR=.next-verify` for build and start (port 3200), then `git checkout tsconfig.json` and point `next-env.d.ts` back at `./.next/types` (the build rewrites both, or the type check fails on stale routes).
- Load sheets with `next/dynamic` on first open: importing Astryx dialogs or fields eagerly doubled a page's JavaScript.
- Horizontal scroll rows need `relative`, or `sr-only` text inside escapes and widens the page on phones.
- Buttons are icon only, or icon with a short label, never text alone. Filter chips, tabs and toggles are the exception. WhatsApp is its logo (`components/ui/whatsapp-icon`) with a short label, "Chat" or "Chat with us"; logo alone only beside other icon buttons in tight rows (unit cards).
- Every button label is `text-label-lg`. Never enlarge one call to action over its neighbours.
- Anything fake (sample data, placeholder art, draft wording, stand-in service) gets a `MOCK-DATA:` comment and a row in `docs/ui-data-needs.md` ("Replace before real data").
- Designs are UI ideas only. Show an option, column or link only when real data backs it (no "Popular" without popularity data, no empty filters, no links without URLs).
- Before building or changing UI, follow Astryx's guidance (`bunx astryx docs principles`, `docs layout/structure`, `component <Name>`; never run `astryx init`). Never place an element without it: one lead per block; group by spacing, then a rule, then a tint, a border last; no boxes inside boxes; support text is secondary colour, not smaller; counts sit beside their heading.
- Every password box has an eye button to show and hide it (user, 2026-12-23: "always remember"). Admin forms get it from `components/admin/form` `Field`; any other password input needs it too.
- One `<h1>` per page. `BackHeader` shows the title presentationally; the page's own `<h1>` is `sr-only lg:not-sr-only` when the header already shows it.
- Never put a `loading.tsx` above a dynamic `[slug]` route: it streams a 200 before `notFound()` runs, so unknown URLs stop returning 404. Put `loading.tsx` only on list/search routes.
- Every indexable page sets `pageMetadata({ title, description, path })` (canonical + OG).
- Named spacing tokens (`--spacing-xs..2xl`) collide with Tailwind's named sizes: `max-w-sm`, `w-lg`, `size-md` etc. resolve to 4-32px, not container widths. Never use named sizes for width/height; use `max-w-[24rem]` or a number. A test (`lib/tailwind-names.test.ts`) enforces it.
- Scrollbars: the usual grey (not teal), no track or arrows, thin until hovered, then full width. Dropdown lists are drawn by the site, not the operating system. Both are styled once, in `app/globals.css` (the list's own bar in `app/layout.tsx`, because the CSS optimiser drops that selector). Don't set `scrollbar-width` or `scrollbar-color` on an element: it brings back the system bar.
- One job per button: Call (talk now), WhatsApp (ask in writing), Book visit, Request quotation (under the price) and Virtual tour (on the photos; no time asked, PIKORUA calls to fix one; user, 2026-12-30), Brochure / View (opens the file's page in a new tab: number, consent and code). No callback form. One open quotation and one tour per person and project (`REQUEST_KINDS` in `lib/enquiry`); each can be cancelled in "My enquiries". Never add a button that opens the same thing as another.
- Never ask a device twice for a number, name, consent or code (`DeviceStore` contact and verification). The consent wording covers all projects; changing it asks everyone to tick again.
- Astryx's stylesheet is not in `globals.css` (it was 85% of the CSS on every page). Every `components/ui` file that renders an Astryx component must `import './astryx-styles'`, or it shows unstyled. The theme wrapper's few rules are in `globals.css`.
- Home (user, 2026-12-28): a full-width photo of GIFT City (`components/home/hero`), the headline in its sky
  and the search frame over its foot, Residential / Commercial as the frame's header. Then four upright
  photos (the admin's featured projects first), then every building beside the city map. The headline
  makes no claim. The photo is real, licensed, self-hosted and credited.
- Index pages (guide, calculators) use `LinkSection` (`components/ui/link-rows`): the group's name on the left,
  its links in two columns beside it.
- A calculator's answer is one framed panel that stays in view on desktop; on phones a bottom bar carries its
  main figure. Each question is one line, its name on the left and its box
  on the right, and on phones above a full-width box (`components/calculators/field-row`; user,
  2026-12-28); no sliders. A charge's GST and agreement settings sit behind a button on its line. A table too wide for a phone shows its last column,
  the rest under the row's name: never a figure cut in half.
- One project card (`components/ui/project-card`): photo, name, then two groups of text, place and distance,
  then types with size and the price. No frame, no buttons. The wording of each fact lives once, in
  `components/ui/project-facts`. Tables go on the project page, never on a card.
- A missing photo says "No photos yet"; never stand-in art. Form fields and selects are 48px with the `field`
  edge; chips, buttons and selects that share a row are all 44px. Every page keeps one left edge.
- Distance shown is to the nearest well-known place (`LANDMARKS` in `lib/config/gift-city`), not always the
  metro (user, 2026-12-24), still by road on OpenStreetMap. The metro filter stays.
- Developer brochures are attached for visitors as received (user, 2026-12-31; before, they were only read).
- The admin looks like a working tool (user, 2026-12-24: "too childish", "too subtle"): no multicolour
  cards or pill badges. States are a small dot and a word (`Status`), counts on tabs are round marks
  (`TabMarks`), something missing is an amber icon, lists are numbered ("Sr. no."), the side menu is
  dark teal and corners are squarer (`app/admin/admin.css`).
- The build must not read the database (user, 2026-12-25: the image is built on GitHub, not on the VPS).
  `app/layout.tsx` and `app/sitemap.ts` are `force-dynamic`; add no `generateStaticParams` that reads data.
- The blocks map draws GIFT City's boundary (dashed) and the SEZ (shaded) from the city's master plan
  (user, 2027-01-02), traced as our own lines in `lib/geo`, never the plan's picture.
- No plot outlines on any map (user, 2026-12-24): GujRERA's drawings do not match the registered land
  (4 of 29 within 10%). Pins only.
- Brochure pictures (user, 2026-12-25: "right photos in right place, right property"): only from that
  building's own brochure, never stock-looking interiors; a floor plan goes on a unit type only when the
  carpet areas agree closely. After any bulk load, check the stored records, not the input lists.
- Photos and documents are separate tabs in the admin (user, 2026-12-25). Pictures are grouped by
  `lib/gallery`, the same as the public gallery: a stored category must be one it knows, so after any bulk
  load look at the public gallery. New admin screens start from an Astryx template (`astryx build`).
- While background agents run, commit named files, never `git add -A`: one saved a page into the repo
  root and it was pushed (2026-12-25).
