# GiftCityDekho: logical schema v1 (reference only)

Owner's draft, changed where the site needed it (user, 2026-12-23). The tables that exist are in
`data/db/schema.ts`; keep the two matching.

**Built so far: the catalogue (3A-1), and `customer`, `consent_log`, `enquiry`, `site_visit`,
`otp_challenge` (3A-2), `source_record` (3C).** `otp_challenge` has `used_at` in place of
`verified_at`, and no `ip_hash`. `source_record` holds `project_id`, `source`, `data` (cleaned
fields read from a brochure, never a raw response) and `created_at`. Admin sign-in uses Better
Auth's own tables (`data/db/auth-schema.ts`): `users`, `sessions`, `accounts`, `verifications`,
`two_factors`.

**Changes from the draft below**

- `media` has `width` and `height`.
- `project.facts` (jsonb): building facts by property type, keys in `lib/config/project-facts.ts`.
- `configuration.area_basis`: `carpet`, or `not_stated` when the source gives an area without saying
  it is carpet area (GIFT City's building list). The page then says "Area".
- `offer_modes` is buy, rent, lease; `configuration` has `rent_min_inr`, `rent_max_inr` (rule 6 no
  longer covers rents).
- `sez_subtype` is processing, non_processing, dual_use, sez_only.
- Rule 4: homes in the SEZ also say "GIFT SEZ" in Residential mode (user, 2026-12-23).
- `project.boundary` (GujRERA's outline); `rera_registration.registration_code`; `tower.units_available`;
  `configuration.carpet_area_max_sqft` (a unit type can cover a range of sizes; `carpet_area_sqft`
  is then the smallest).
- `configuration.rera_area` and `floor_group.rera_area` (jsonb, migration `0032`) and
  `rera_unit.balcony_sqft`: **RERA area**, our own name (user, 2026-12-30) for carpet area plus the
  exclusive balcony, veranda and open terrace area GujRERA files beside it (`areaofExBalcony`). The
  RERA Act has no such term and its carpet area leaves both out, so it is never shown without the two
  figures, and carpet is never overwritten. The jsonb holds `balconyMinSqft`, `balconyMaxSqft`,
  `totalMinSqft` and `totalMaxSqft` over the units the row stands for; empty where no balcony is
  filed. Searches, rates and calculators do not use it. Rules in `lib/rera/rera-area`.
- `floor_group` (commercial floor table: `floor_from` and `floor_to` as labels such as "GF" and
  "12A", `unit_kind`, `units_per_floor`, `carpet_min_sqft`, `carpet_max_sqft`,
  `floor_plan_media_id`). It replaces the planned `configuration.floor_from` / `floor_to`.
  Since 2026-12-30 (migration `0029`): `units_per_floor` and the carpet sizes can be empty;
  `floor_sqft` and `floor_area_basis` (carpet, built_up, super_built_up, not_stated) hold a whole
  floor's size as a document prints it; `part_answer` (agrees, refused; empty is not asked),
  `part_min_sqft` and `part_answered_on` hold the owner's answer to taking part of a floor, which
  is never sent with the open project. `unit_kind` also takes `restaurant`.
  A brochure reading in `source_record.data` has `floors`; one of floors alone has no `units`.
- `nearby_place.distance_source` ("openstreetmap" when routed; the page then credits it).
- `popular_search` and `commute_destination` tables.
- Browsing record (2026-12-30, migrations `0030`, `0031`): `browsing_event` (at, visitor_id, visit_id, name:
  view, time, click, form, code, sent, call, whatsapp; screen; item: a project's or page's short name;
  action: what was tapped or which request; seconds on a `time` event; source; device). Written only after
  "Accept"; no address, typed words or browser name; removed after 13 months and with the person.
  `enquiry` and `site_visit` have `visitor_id`, the browser that sent them, never passed to the CRM. A
  lead's tier is worked out when it is read (`lib/lead-tier`), never stored.
- Leads copy the project's id, slug and name and have no constraint to the catalogue, so a reseed
  or a removed project never deletes one. Both lead tables have `number` (the visitor's reference,
  GL-1001 or SV-1001), `configuration_id`, `configuration_label`, the `utm_*` and `crm_*`
  columns. `customer.name` and `phone_verified_at` can be empty. `consent_log` has no `ip_hash` yet.
- Privacy (2026-12-25): `consent_log` has `granted` (false records a withdrawal; the latest row per
  purpose holds) and `language`; its purpose also takes `marketing`; `accepted_at` is the server's time.
  `customer` has `do_not_contact_at` and `erased_at`: erasing keeps the row for the consent proof, with
  name and email empty, the number replaced by a one-way mark, and the leads deleted.
- `privacy_request` (number "PR-1001", customer_id, kind: access, correction, erasure, withdraw,
  nominee, grievance; details, phone_verified, status: open, done, refused; response, due_at,
  resolved_at, created_at).
- `access_log` (actor, action, subject, created_at): which admin saw or changed personal data.
- Translations (2026-12-26): `project.translations` and `developer.translations` (jsonb,
  `{ "<English text>": { hi, gu } }`). Keyed by the English, so an edited sentence loses its translation
  and shows in English. A project's go live with publish; a developer's at once.
- CRM (2026-12-26): both lead tables keep `status` as the CRM reports it, with `crm_error`,
  `crm_status_at` and `crm_advisor` (jsonb); `customer.crm_opt_out_at`; `privacy_request.crm_request_id`,
  `crm_sent_at`, `crm_outcome` (erased, rejected); `crm_event` (ids of reports already applied).
  `site_visit.crm_change` (jsonb `{at, scheduledAt?, cancel?}`): a visitor's new time or cancellation
  not yet passed to the CRM; while set, the CRM's older status does not overwrite the row. Call and
  WhatsApp taps, visit times and advisors are not stored.
- Calculators (2026-12-26): `project.charges` (jsonb list of `{id, label, basis: sqft | percent | fixed,
  amount, tax: unit | service | none, inAgreement}`, live with publish) and the table `site_setting`
  (key, value jsonb, updated_at). Keys: `calc_rates`; `job:<key>` (how each job last ran).
  `ifsca_figures`, `report_figures` and `job:ifsca` are left from the insights page, removed 2026-12-30:
  nothing reads them.
- Alerts (2026-12-26): `alert` (channel: whatsapp or email; `customer_id` or `email`, one each and never
  both; `query` = the listing page's filters; language; `pending` = an email change waiting for its link;
  confirmed_at, consent version, page and browser, consented_at, stopped_at, last_sent_at) and
  `alert_project` (alert_id, project_id, sent_at; a null sent_at matched when the alert was set).
- Project updates (2026-12-28): `rera_progress` (one row per registration number: GujRERA's project
  id, the last `reading` of its quarterly filing, the photo ids already looked at, checked_at);
  `project_update` (project_id, registration_no, `data` jsonb by kind: construction, completion, price,
  rent, lease, ready, note; `photos` jsonb of `{url, width, height, hash, caption}`; as_of; status
  draft, published or dismissed; published_at). Published ones are live at once and are not part of
  `project_live`. `follow` (channel; `customer_id` or `email`; project_id; `topics` construction, price,
  rent; language; pending; consent columns as `alert`; unique per number and project, and per address
  and project) and `follow_sent` (follow_id, update_id, sent_at).
- Unit inventory (2026-12-29), filled by itself from GujRERA's latest quarterly filing and apart from
  `project_live`: `rera_unit_reading` (one per registration number: GujRERA's project id, the filing's
  form id and dates, `quarter` = GujRERA's name of the return ("Q-E" the last), unit and booked counts,
  read_at, checked_at, `values_hidden` = read from the list with no values, `held` jsonb = why a newer filing
  waits); `rera_unit` (registration_no, block, wing, floor and number as read from the unit number,
  unit_kind, carpet_sqft, booked; `sales` jsonb on the reading (2027-01-02, migration `0038`) = per use,
  agreements counted by quarter, and for groups of ten or more the middle rate and the middle half's range by
  quarter, year and size, with the middle agreement value to the lakh, under `filed_on` of the filing they
  came from; `rera_rate` is no longer read or written and is to be dropped); `rera_unit_count` (unit and booked counts per filing date: our own history).
  No buyer, phone or unit value is stored anywhere.
- `enquiry_kind` has `quotation` and `virtual_tour`, and `enquiry.cancelled_at` (2026-12-30, migration `0028`): requests a
  visitor can take back. One open per person, project and kind, kept by the code, not by an index. The CRM has no such
  kinds, so they go as `general`.
- `enquiry_kind` has `units` (2026-12-29): a verified number opened a project's unit list. The CRM has no
  such kind, so it is sent as `general` with the message "Viewed the unit list".
- Both lead tables have `follow_up` (new, contacted, closed): the staff's own tick in the admin. It
  is apart from `status`, which the CRM will set.
- New features (2026-12-26): `project.sources` (jsonb list of `{kind, covers, asOf, url}`, kind gujrera,
  giftcity, developer, brochure or pikorua; GujRERA's is worked out from the registration),
  `nearby_place.measured_on`, and the table `event` (title, summary, starts_on, ends_on, venue,
  organiser, url, source_name, source_url, checked_on, publish_status). The "GCD Certified" stamp is
  worked out (`lib/rules/certified`), never stored.
- News (2026-12-31, migration `0033`): `news_item` (source: ifsca, pib, propshort, google; part: news or
  rules; external_id = PropShort's; url and unique `url_key`; title, summary (PropShort's only),
  publisher, published_on where the source states one, read_on; `via` (migration `0034`: every page, feed or
  alert that named it); status draft, published or archived =
  dismissed or taken back, kept so it is not read again; snippet, never shown; event_checked_at).
  `event.news_id` = the item that announced it; `event.changes_id` = a draft that changes a listed event's
  dates, copied over it on publish. `site_setting` keys `news:google_feeds`, `news:propshort_since`,
  `news:report` (the last read).
- Articles (2026-12-31, migration `0035`): `article` (slug unique, title, summary, body as paragraphs,
  "## " headings and "- " lists, `sources` jsonb of title, publisher, url; `image` jsonb of url, size,
  alt, credit, licence, licence_url, source_url; `material` = what it was written from, never shown;
  `material_keys` = topics used; ai_drafted; status draft, published or archived; published_on,
  updated_on). `site_setting` key `articles:skipped` = topics passed over.
- Newsletter (2027-01-02, migration `0036`): `subscriber` (email unique, language, consent version, page
  and browser, consented_at, confirmed_at, stopped_at; no link to `customer`), `newsletter_issue`
  (`content` jsonb, the issue as made up; `covered` = headline, event and article ids it used or passed
  over; finished_at) and `newsletter_send` (issue, subscriber, tried_at, tries, sent_at). `site_setting`
  keys `newsletter:known_projects` (buildings already told of) and `newsletter:paused`.
- Sponsored banners (2027-01-02, migration `0037`): `ad` (advertiser, caption, url, alt, `image` jsonb of
  url, width, height; `places` jsonb of news, search, guide; starts_on, ends_on, active) and `ad_count`
  (ad, day, views, taps): totals only, nothing about who.
- Not built: `price_min_inr`/`price_max_inr` on `project` (worked out from unit types), `advisor` (site
  config), and every `raw jsonb` (GujRERA responses hold builders' personal ids).
Where the UI needs a field the schema lacks, or the schema has a field no screen uses, see `docs/ui-data-needs.md` (mismatches).

```
Postgres. All ids are uuid.
Money: bigint rupees.
Area: numeric, stored in sq ft.
Times: timestamptz.

=== PLACES ===

zone
  id
  zone_no          int, unique
  name

block
  id
  zone_id          fk zone
  block_no         int
  name             "Block 41, Zone 4"
  land_use         enum: residential,
                   commercial, mixed, other
  default_reg_zone enum (hint only,
                   project tag wins)
  map_geometry     jsonb (block map)
  unique (zone_id, block_no)

=== COMPANIES ===

developer
  id, slug (unique), name
  logo_url, about, website

promoter_entity   (the LLP or SPV)
  id
  developer_id     fk developer
  legal_name
  entity_type      enum: llp,
                   private_limited, other
  gujrera_promoter_ref  nullable

=== PROJECTS ===

project   (was Property)
  id, slug (unique), name
  project_type     enum: residential,
                   commercial, mixed,
                   retail, hospitality
  stage            enum: upcoming,
                   new_launch,
                   under_construction,
                   ready_to_move
  developer_id     fk
  promoter_entity_id  fk, nullable
  block_id         fk block
  footprint        text, nullable
  address_text, lat, lng
  reg_zone         enum: sez, dta, unknown
  sez_subtype      enum: processing,
                   non_processing, null
  reg_zone_confidence  enum: confirmed,
                   likely, unverified
  reg_zone_evidence    text (doc or url)
  launch_date
  possession_date
  overview         text
  highlights       text[]
  specifications   jsonb
  land_area_acres, total_units
  price_min_inr    cached from configs
  price_max_inr    cached from configs
  seo_title, seo_description
  rera_exemption   enum: completed_building,
                   lease_only; nullable. Why it
                   may be published with no
                   rera_registration
  publish_status   enum: draft, in_review,
                   published, archived
  last_verified_at
  created_at, updated_at

rera_registration
  id
  project_id       fk
  registration_no  unique
  phase_label      text, nullable
  approving_authority
  registered_on
  declared_completion_date
  status
  source_url
  raw              jsonb (API payload)
  last_synced_at

tower
  id
  project_id       fk
  name             "Tower A"
  floors, units_total
  construction_status  enum: not_started,
                   under_construction,
                   completed
  progress_pct     nullable
  expected_completion
  rera_registration_id  fk, nullable
  sort

configuration   (one row per unit type)
  id
  project_id       fk
  tower_id         fk, nullable
  unit_kind        enum: apartment,
                   penthouse, office,
                   full_floor_plate,
                   coworking_managed,
                   retail_showroom,
                   hospitality_unit
  label            "3 BHK", "Full floor"
  bedrooms         smallint, nullable
  carpet_area_sqft            required
  built_up_area_sqft          nullable
  super_built_up_area_sqft    nullable
  offer_modes      text[]: buy, lease
  price_min_inr, price_max_inr
  price_on_request bool
  rate_per_sqft_inr  nullable
  units_total
  units_available  OTP-gated
  floor_plan_media_id  fk, nullable
  sort

=== CONTENT ===

amenity
  id, name
  category         enum: wellness, sports,
                   social, mobility,
                   security, work, other
  icon_key

project_amenity
  project_id       fk
  amenity_id       fk, nullable
  custom_label     text, nullable
  (one of the two must be set;
   custom_label covers your
   "additional amenities")

nearby_place      (landmarks, connectivity)
  id
  project_id       fk
  name
  category         enum: metro, airport,
                   school, hospital,
                   mall, office_hub, other
  distance_km
  travel_time_min  nullable
  lat, lng         nullable

faq
  id
  project_id       fk, nullable
                   (null = general GIFT
                   City FAQ)
  question, answer, sort

media   (photos, plans, brochure)
  id
  project_id       fk
  tower_id         fk, nullable
  configuration_id fk, nullable
  kind             enum: photo, floor_plan,
                   master_plan, brochure,
                   price_sheet,
                   construction_update
  category         text: elevation, aerial,
                   entrance, interiors,
                   amenities, lobby, site_plan
  url, title, alt_text, sort
  access_tier      enum: open, otp
  is_artist_impression  bool
  captured_on      date, nullable

project_live       (what the site shows)
  project_id       pk, fk
  data             json: the project and its
                   rows (units, towers,
                   files, FAQs, nearby,
                   payment plans...) as
                   they were at publish
  published_at     timestamptz

project_document   (legal docs)
  id
  project_id       fk
  name             "RERA certificate"
  issuer           text, nullable
  issued_on        date, nullable
  url
  access_tier      enum: open, otp

payment_plan
  id
  name
  plan_type        enum: construction_linked,
                   time_linked,
                   possession_linked, other
  booking_amount_pct  nullable
  notes
  source, as_of

payment_plan_project   (join)
  plan_id, project_id

payment_installment    (the breakup)
  id
  plan_id          fk
  sort
  milestone        text
  percent          numeric
  due_note         text, nullable

=== HOME SCREEN CONTENT ===

featured_slot   (banner carousel)
  id
  project_id       fk
  segment          enum: residential,
                   commercial, both
  sort
  starts_on, ends_on

=== PEOPLE AND LEADS ===

advisor
  id
  name, phone, whatsapp
  photo_url
  active           bool

customer   (created on first
            OTP-verified enquiry)
  id
  name
  phone_e164       unique
  phone_verified_at
  email            nullable
  created_at, last_seen_at

consent_log
  id
  customer_id      fk
  purpose          enum: enquiry,
                   site_visit,
                   whatsapp_updates
  consent_text_version
  accepted_at
  page_url
  ip_hash, user_agent

otp_challenge
  id
  phone_e164
  purpose
  code_hash        never plain text
  expires_at
  attempts
  verified_at      nullable
  ip_hash

enquiry
  id
  customer_id      fk
  project_id       fk
  configuration_id fk, nullable
                   (the picker)
  kind             enum: price_details,
                   brochure, units, callback,
                   whatsapp, general
  message          text, nullable
  status           enum: new, contacted,
                   qualified,
                   visit_scheduled,
                   closed_won, closed_lost,
                   spam
  assigned_advisor_id  fk, nullable
  utm_source, utm_medium,
  utm_campaign, utm_content
  landing_url, referrer
  crm_lead_id      nullable
  crm_sync_status  enum: pending, synced,
                   failed
  crm_synced_at    nullable
  created_at, updated_at

site_visit
  id
  customer_id      fk
  project_id       fk
  enquiry_id       fk, nullable
  scheduled_at
  status           enum: requested,
                   confirmed, completed,
                   cancelled, no_show
  handled_by       fk advisor, nullable
  notes
  created_at

=== DATA PIPELINE ===

source_record   (where data came from)
  id
  source           enum: gujrera, giftcl,
                   brochure, developer,
                   manual
  project_id       fk, nullable
  external_id
  raw              jsonb
  fetched_at
  Project-level evidence only. Never store
  private owners' land records.

=== NOT STORED IN V1 ===
Device only: saved projects, recently
viewed, preferences (area unit).
Derived, not tables: project price range,
New launches list, "Updated N days ago",
project counts per block, related projects,
popular searches.

=== RULES ===
1. Projects from GujRERA start as
   draft. Only published ones show.
   A published one is read from its
   project_live copy, so edits wait
   until they are published. A new
   column needs a default where the
   copy is read: old copies lack it.
2. access_tier = otp is enforced on the
   server. Gated URLs and exact
   units_available are never sent to
   unverified visitors.
3. Residential mode shows project_type
   residential or mixed. Commercial mode
   shows commercial, mixed, retail or
   hospitality.
4. SEZ or DTA wording shows only in
   Commercial mode.
5. My enquiries is read by verified
   phone_e164.
6. Do not store lease rents, stamp duty,
   GST, yield or appreciation figures
   until verified.
7. Phone, name and email are personal
   data. Keep a consent_log row for every
   consent. Erase 24 months after the last
   contact, never under 12
   (lib/config/privacy).
```
