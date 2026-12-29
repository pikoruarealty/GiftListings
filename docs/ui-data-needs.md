# UI data needs

What the site reads and writes, screen by screen, and where it differs from
[`db-schema.md`](db-schema.md). Use it to finish the database design and to build Phase 3.
Field names are those in `data/types.ts`; the methods are in `data/repositories/`.

## Decide before building the database

The catalogue tables were built on 2026-12-23 with rents, picture sizes and the SEZ sub-types added
(`docs/db-schema.md`, "Changes from the draft"). The rows about visitors, leads and codes are still open.

### The site needs it, the schema lacks it

| Need                                                                         | Used by                            | Note                                                                                       |
| ---------------------------------------------------------------------------- | ---------------------------------- | ------------------------------------------------------------------------------------------ |
| Picture width and height (`media`)                                           | Every picture and floor plan       | Without them the page jumps while pictures load. Store at upload                           |
| Verified session, lasting about a year                                       | Downloads, visits, My enquiries    | Only `otp_challenge` exists. A visitor is asked for a code once per device                 |
| Reference shown to the visitor (`GL-4108`, `SV-2041`)                        | Visit confirmation, My enquiries   | Neither `enquiry` nor `site_visit` has one                                                 |
| Customer with no name                                                        | Brochure and price sheet downloads | Only the number is asked, so `customer.name` must be nullable                              |
| Unit type on a site visit                                                    | "Book visit" on a unit             | `site_visit` has no `configuration_id`                                                     |
| Residential `rent` offer mode                                                | Search, Listings, project page     | `offer_modes` has only `buy` and `lease`                                                   |
| Monthly rent and lease range per unit type (`rentMinInr`, `rentMaxInr`)      | Search, Listings, project page     | Schema has none, and its rule 6 says not to store rents until verified. Needs real figures |
| Commute destinations (name, lat, lng)                                        | Listings filters                   | Offered before typing; any other place is searched (Photon). Google Places later.          |
| Search activity                                                              | "Popular searches" on Search       | Listed as derived, but nothing records searches. Made up today                             |
| Advisor per project                                                          | Side card, footer                  | No link. One advisor comes from `lib/config/site.ts`                                       |
| Furnishing, bathrooms, balconies, parking, facing, floor, new or resale, age | Wanted in filters and unit cards   | Not in the schema, so not shown                                                            |
| Social links, support email                                                  | Footer                             | Site config, not the database. Hidden until provided                                       |

### The schema has it, no screen shows it

| Stored                                                                      | Note                                                     |
| --------------------------------------------------------------------------- | -------------------------------------------------------- |
| `project.reg_zone_evidence`, `last_verified_at`                             | Returned, not shown. The site never says "verified"      |
| `rera_registration.declared_completion_date`, `status`, `source_url`, `raw` | Only number, phase, authority and registration date show |
| `promoter_entity`                                                           | Not shown                                                |
| `developer.logo_url`, `advisor.photo_url`, `advisor.active`                 | Initials are shown instead                               |
| General FAQs (`faq.project_id` null)                                        | `listGeneralFaqs` exists. No screen uses it              |
| `enquiry.status`, `assigned_advisor_id`, `crm_*`, `site_visit.handled_by`   | For the CRM and admin, not the site                      |
| `tower.rera_registration_id`, `payment_plan.booking_amount_pct`, `source`   | Not shown                                                |

### Differences in shape

- The enquiry form type carries a list of unit types; `enquiry` holds one. Downloads send none.
- A document download is recorded as kind `general`, with no record of which document.
- One consent tick covers downloads and visits for every project. Each lead still records a
  `consent_log` row with the time and page of the original tick.
- One-time codes are also used for `my_enquiries`, which is not a consent purpose.
- `project.sources`, `nearby_place.measured_on` and `event` were added for the site (2026-12-26).
  `project.last_verified_at` is still shown nowhere: the stamps do not use it.
- Distances measured before 2026-12-26 have no date, so none is shown until they are measured again.

## Shared shapes

**Project summary** (`ProjectSummary`, used by every card, row and list)

`id`, `slug`, `name`, `projectType`, `stage`, `developer {id, slug, name}`,
`block {id, slug, name, zoneNo, blockNo}`, `footprint`, `addressText`, `metroKm` (nearest listed metro), `lat`, `lng`,
`regZone {regZone, sezSubtype, confidence}`, `launchDate`, `possessionDate`, `totalUnits`,
`updatedAt`, `lastVerifiedAt`, `journey` (only for a commute search).

Worked out from other tables, not stored on the project:

| Field                                                   | From                                                      |
| ------------------------------------------------------- | --------------------------------------------------------- |
| `priceMinInr`, `priceMaxInr`                            | Sale prices of its unit types; empty when on request      |
| `offerModes`, `unitTypes`, `areaMinSqft`, `areaMaxSqft` | Its unit types                                            |
| `monthly`                                               | Lowest and highest rent, and lease, across its unit types |
| `ratePerSqftMinInr`                                     | Lowest sale rate across unit types                        |
| `reraRegistrationNo`                                    | First RERA registration                                   |
| `heroImage`, `photoCount`                               | Open photos                                               |
| `hasBrochure`                                           | A brochure exists (its address is gated)                  |

## What each screen reads

| Screen                 | Reads                                                                                                                                         | Shows                                                                                                                  |
| ---------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| Home                   | `listFeatured`, `listNewLaunches`, `list` (ready to move, commercial), `listBlocks`, developer `list` and `listProjects`, `listFilterOptions` | Banner, new launches, block cards, commercial towers, ready to move, developers                                        |
| Search                 | `listPopularSearches`, `list`, developer `list`, `listBlocks`, `suggest`                                                                      | Suggestions: kind, label, sublabel, address. Recent searches from the device                                           |
| Listings and filters   | `list`, `listFilterOptions`, `listDestinations`, block and developer `getBySlug`                                                              | Project summaries. Only filter values that some project has                                                            |
| Project page           | `getBySlug` (`ProjectDetail`), developer `getBySlug`, `listRelated`                                                                           | See below                                                                                                              |
| Gallery                | `getBySlug`                                                                                                                                   | `media` with a URL: kind, category, title, alt text, size, artist impression, date taken                               |
| Blocks                 | `listBlocks`, `listProjects` per block                                                                                                        | Block number, name, map position (mean of its projects), project count, average sale rate, zone agreed by its projects |
| Block page             | `getBySlug` (both modes), `listProjects`, `listBlocks`                                                                                        | The same, plus project cards                                                                                           |
| Developers             | `list`, `listProjects`                                                                                                                        | Name, project count, project names                                                                                     |
| Developer page         | `getBySlug`, `listProjects`                                                                                                                   | Name, about, website, project cards grouped by type                                                                    |
| Saved, Recently viewed | `getSummariesByIds`                                                                                                                           | Project summaries, ids from the device                                                                                 |
| My enquiries           | `listEnquiriesByPhone` (needs a verified number)                                                                                              | Project name and link, what was asked, date or visit time, reference                                                   |
| Sitemap                | the three `listAllSlugs`                                                                                                                      | `slug`, `updatedAt`                                                                                                    |

### Project page detail

| Section               | Fields                                                                                                                                             |
| --------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| Price card            | price range, offer modes, stage, carpet and super built-up range, base rate, unit count, RERA number, nearest metro (name, distance)               |
| Overview              | `overview`, `landAreaAcres`, `totalUnits`, towers and floors, launch and possession, type, zone                                                    |
| Highlights            | `highlights[]`                                                                                                                                     |
| Location              | `addressText`, `footprint`, nearby places (name, category, distance, travel time). The map places `lat`, `lng`. `boundary` is stored but not drawn |
| Towers                | name, construction status, floors, units, progress, expected completion                                                                            |
| Amenities             | label, category, icon key; `specifications[]` (title, lines)                                                                                       |
| Units                 | label, kind, bedrooms, carpet (or its range) and super built-up area, sale price, rate, offer modes, floor plan                                    |
| Floor table           | `floorGroups`: floors, use, units per floor, carpet range, plan                                                                                    |
| Payment and documents | plans (name, date, notes, milestones with percent and due note), RERA rows, documents (name, issuer, open or gated)                                |
| Developer             | name, about                                                                                                                                        |
| FAQs                  | question, answer                                                                                                                                   |

**Gated** (`getUnlocked`, needs a verified number): price sheet URL, brochure URL, gated document
URLs, units available per unit type and tower. Availability is returned but no screen shows it yet.

## What the site writes

| Action                                     | Call                                      | Sends                                                                              |
| ------------------------------------------ | ----------------------------------------- | ---------------------------------------------------------------------------------- |
| Ask for or check a code                    | `requestOtp`, `verifyOtp`, `checkSession` | phone, purpose; challenge id, code                                                 |
| Brochure, price sheet or document download | `submitEnquiry`                           | project, kind, name if known, consent, campaign details. Once per project and kind |
| Site visit                                 | `requestSiteVisit`                        | project, unit type, name, time (India), consent, campaign details                  |

Consent: purpose, wording version, time and page. Campaign details: UTM source, medium, campaign
and content, landing page and referrer. The real service should add the IP hash and browser.

With a database, each lead is also stored there (`customer`, `consent_log`, `enquiry`,
`site_visit`) with `crm_sync_status` "pending" until there is a CRM to send it to. "My enquiries"
reads the database only for a number a real code has proved; in test mode it reads this device's
copy, or anyone could see anyone's enquiries.

## Kept on the visitor's device only

Saved and recently viewed project ids, recent searches, area unit, the verified session, and the
name and consent already given. Nothing is stored about a visitor who has not sent a form.

## Real projects (`data/real/projects.json`)

SOBHA Dream Heights and Regalia, from GujRERA and the developers' brochures (2026-12-23). Still
missing, and shown as "On request" or left out: prices and monthly amounts, photos, floor plans,
brochure downloads, payment plans, FAQs. PIKORUA has not reviewed them yet. Assumed, to confirm:
offered for sale and rent (SOBHA) or sale and lease (Regalia); SOBHA ready to move; Regalia under
construction until December 2028, although its filing reports 100% progress.

## Admin

The admin (`/admin`) writes the same tables the site reads, plus drafts. Publishing needs a
description, a unit type and a RERA registration, and refreshes the public pages at once. Pictures
go to `uploads/media`, brochures and price sheets to `private-files/`; both need backing up and
neither is in git. Reading a brochure with AI needs `OPENROUTER_API_KEY` (paid).

## Replace before real data

Every item carries `MOCK-DATA:` in the code (search for it). `lib/mock-data.test.ts` fails if a
mock file or placeholder is unmarked, or a marked file is missing from this list.

| Where                                          | What is fake now                                                                                                                  | Replace with                                                            |
| ---------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------- |
| `data/otp/service.ts`, `lib/session.ts`        | Test mode: nothing sent, code 123456, a fixed signing key, sessions that prove no number                                          | `SMS_PROVIDER` and `SESSION_SECRET` on the server. Needed before launch |
| `private-files/`                               | A placeholder brochure and price sheet                                                                                            | The real files                                                          |
| `data/index.ts`, `data/client.ts`              | Sample files without `DATABASE_URL`; mock codes and leads either way                                                              | Database everywhere; real OTP and lead services                         |
| `data/mock/`                                   | The sample files as a catalogue                                                                                                   | Real data in the database                                               |
| `data/mock/`                                   | The visitor's list of enquiries (kept in the browser); unsigned token used by tests                                               | Lead delivery to the CRM. Needed before launch                          |
| `data/seed/`                                   | Test fixtures only since 2026-12-24: every project, developer, price, RERA number, amenity, FAQ and payment plan; metro distances | Real data (started in `data/real/`), then delete the folder             |
| `public/placeholders/`                         | All pictures, floor plans, brochure and price sheet                                                                               | Real media                                                              |
| `lib/config/visits.ts`                         | Site visit hours (assumed 10 am to 6 pm, every day)                                                                               | PIKORUA's real visiting hours                                           |
| `lib/placeholders.ts`                          | Marked placeholder pictures of the sample projects                                                                                | Real media                                                              |
| `components/ui/project-image.tsx`              | Artwork for a missing photo                                                                                                       | Final "no photo" artwork                                                |
| `lib/config/site.ts`                           | Brand name, site address, social links, support email                                                                             | Real values. Advisor and phone numbers are already real                 |
| `lib/config/legal.ts`, `lib/config/consent.ts` | Draft policies, disclaimer and consent wording; Hindi and Gujarati not checked by a native reader                                 | Counsel-reviewed text                                                   |
| `lib/config/disclaimer.ts`                     | The Disclaimer page, draft in three languages; Hindi and Gujarati not checked by a native reader                                  | Counsel-reviewed text                                                   |
| `lib/config/guide/index.ts`                    | Guide text written from official sources; Hindi and Gujarati not checked by a native reader; tax pages not reviewed (hidden live) | A native reader; re-read the sources before launch                      |
| `lib/config/privacy.ts`                        | PIKORUA's legal name, address, privacy email, contact person and hosting place are not filled in                                  | The real details, before launch                                         |

## Requirements page (2026-12-29)

No new columns. Two things are read from data not shaped for it: the handover condition from the free
text `project.facts.fit_out` (`lib/match/handover`; words it does not know count as not stated), and a
floor's size from `floor_group` (units per floor x smallest carpet). A space over several floors cannot be
answered: the floor tables do not say what is free. The "typical floor plate" fact is free text and is not used.

Schema column the UI no longer reads (2026-12-24): `block.map_geometry` (the drawn block map).
A block now sits where its projects are.
