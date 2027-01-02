/**
 * Postgres tables for the published catalogue, from docs/db-schema.md. Column names are
 * snake_case in the database (Drizzle's `casing` option). People, leads and one-time codes are
 * added with real lead capture (Phase 3A-2).
 */
import { sql } from 'drizzle-orm';
import {
  bigint,
  boolean,
  check,
  date,
  doublePrecision,
  index,
  integer,
  json,
  jsonb,
  numeric,
  pgEnum,
  pgTable,
  primaryKey,
  smallint,
  text,
  timestamp,
  unique,
  uuid,
} from 'drizzle-orm/pg-core';
import type {
  OtpPurpose,
  ProjectCharge,
  ProjectSource,
  SpecificationGroup,
  Translations,
  ReraArea,
  UpdateData,
  UpdatePhoto,
  FollowTopic,
  ConstructionReading,
  ArticleSource,
  ArticleImage,
  NewsletterContent,
  Advert,
  AdPlace,
} from '../types';
import type { Action, Device, EventName, Screen } from '../../lib/analytics/events';
import type { LiveCopy } from './live';
import type { StoredSales } from '../../lib/rera/sales';
import type { NewsPart, NewsSource } from '../../lib/news/types';

export const landUse = pgEnum('land_use', ['residential', 'commercial', 'mixed', 'other']);
export const regZone = pgEnum('reg_zone', ['sez', 'dta', 'unknown']);
/** `dual_use` can be used by people outside the SEZ (lease only); `sez_only` cannot. */
export const sezSubtype = pgEnum('sez_subtype', [
  'processing',
  'non_processing',
  'dual_use',
  'sez_only',
]);
export const confidence = pgEnum('reg_zone_confidence', ['confirmed', 'likely', 'unverified']);
export const entityType = pgEnum('entity_type', ['llp', 'private_limited', 'other']);
export const projectType = pgEnum('project_type', [
  'residential',
  'commercial',
  'mixed',
  'retail',
  'hospitality',
]);
export const stage = pgEnum('stage', [
  'upcoming',
  'new_launch',
  'under_construction',
  'ready_to_move',
]);
export const publishStatus = pgEnum('publish_status', [
  'draft',
  'in_review',
  'published',
  'archived',
]);
/** Why a project may be on the site with no RERA registration (`lib/rules/publish`). */
export const reraExemption = pgEnum('rera_exemption', ['completed_building', 'lease_only']);
export const constructionStatus = pgEnum('construction_status', [
  'not_started',
  'under_construction',
  'completed',
]);
export const unitKind = pgEnum('unit_kind', [
  'apartment',
  'penthouse',
  'office',
  'full_floor_plate',
  'coworking_managed',
  'retail_showroom',
  'hospitality_unit',
  'restaurant',
]);
export const offerMode = pgEnum('offer_mode', ['buy', 'rent', 'lease']);
export const amenityCategory = pgEnum('amenity_category', [
  'wellness',
  'sports',
  'social',
  'mobility',
  'security',
  'work',
  'other',
]);
export const nearbyCategory = pgEnum('nearby_category', [
  'metro',
  'landmark',
  'airport',
  'school',
  'hospital',
  'mall',
  'office_hub',
  'other',
]);
export const mediaKind = pgEnum('media_kind', [
  'photo',
  'floor_plan',
  'master_plan',
  'brochure',
  'price_sheet',
  'construction_update',
]);
export const accessTier = pgEnum('access_tier', ['open', 'otp']);
export const planType = pgEnum('plan_type', [
  'construction_linked',
  'time_linked',
  'possession_linked',
  'other',
]);
export const segment = pgEnum('segment', ['residential', 'commercial', 'both']);
export const mode = pgEnum('mode', ['residential', 'commercial']);

const id = () => uuid().primaryKey().defaultRandom();
/** Insertion order: lists that have no other order keep the one they were entered in. */
const seq = () => integer().generatedAlwaysAsIdentity();
const rupees = () => bigint({ mode: 'number' });
const area = () => numeric({ mode: 'number' });
const time = () => timestamp({ withTimezone: true, mode: 'date' });

export const zones = pgTable('zone', {
  id: id(),
  seq: seq(),
  zoneNo: integer().notNull().unique(),
  name: text().notNull(),
});

export const blocks = pgTable(
  'block',
  {
    id: id(),
    seq: seq(),
    zoneId: uuid()
      .notNull()
      .references(() => zones.id),
    blockNo: integer().notNull(),
    name: text().notNull(),
    landUse: landUse().notNull(),
    defaultRegZone: regZone().notNull(),
    mapGeometry: jsonb().$type<{
      kind: 'schematic' | 'geojson';
      x?: number;
      y?: number;
      w?: number;
      h?: number;
    } | null>(),
  },
  (t) => [unique().on(t.zoneId, t.blockNo)],
);

export const developers = pgTable('developer', {
  id: id(),
  seq: seq(),
  slug: text().notNull().unique(),
  name: text().notNull(),
  logoUrl: text(),
  about: text(),
  website: text(),
  /** Hindi and Gujarati for the name and the description, keyed by the English. */
  translations: jsonb().$type<Translations>().notNull().default({}),
});

export const promoterEntities = pgTable('promoter_entity', {
  id: id(),
  developerId: uuid()
    .notNull()
    .references(() => developers.id),
  legalName: text().notNull(),
  entityType: entityType().notNull(),
  gujreraPromoterRef: text(),
});

export const projects = pgTable('project', {
  id: id(),
  seq: seq(),
  slug: text().notNull().unique(),
  name: text().notNull(),
  projectType: projectType().notNull(),
  stage: stage().notNull(),
  developerId: uuid()
    .notNull()
    .references(() => developers.id),
  promoterEntityId: uuid().references(() => promoterEntities.id),
  blockId: uuid()
    .notNull()
    .references(() => blocks.id),
  footprint: text(),
  addressText: text(),
  lat: doublePrecision(),
  lng: doublePrecision(),
  /** The outline GujRERA draws for the project, for the map. */
  boundary: jsonb().$type<{ lat: number; lng: number }[]>(),
  regZone: regZone().notNull().default('unknown'),
  sezSubtype: sezSubtype(),
  regZoneConfidence: confidence().notNull().default('unverified'),
  regZoneEvidence: text(),
  launchDate: date(),
  possessionDate: date(),
  overview: text().notNull().default(''),
  highlights: text().array().notNull().default([]),
  specifications: jsonb().$type<SpecificationGroup[]>().notNull().default([]),
  landAreaAcres: area(),
  totalUnits: integer(),
  /** Building facts by type, keyed as in lib/config/project-facts. */
  facts: jsonb().$type<Record<string, string>>().notNull().default({}),
  seoTitle: text(),
  seoDescription: text(),
  reraExemption: reraExemption(),
  /**
   * Hindi and Gujarati for the project's own words, keyed by the English sentence: edit the
   * English and the old translation no longer matches, so English shows.
   */
  translations: jsonb().$type<Translations>().notNull().default({}),
  publishStatus: publishStatus().notNull().default('draft'),
  lastVerifiedAt: time(),
  /** Where the details came from (lib/rules/sources). */
  sources: jsonb().$type<ProjectSource[]>().notNull().default([]),
  /** The developer's charges over the basic rate, for the price sheet calculator. */
  charges: jsonb().$type<ProjectCharge[]>().notNull().default([]),
  createdAt: time().notNull().defaultNow(),
  updatedAt: time().notNull().defaultNow(),
});

const projectId = () =>
  uuid()
    .notNull()
    .references(() => projects.id, { onDelete: 'cascade' });

/** A published project as the site shows it: taken at publish, replaced at the next one. */
export const projectLive = pgTable('project_live', {
  projectId: projectId().primaryKey(),
  /** `json`, not `jsonb`: the order of keys is kept as it was read. */
  data: json().$type<LiveCopy>().notNull(),
  publishedAt: time().notNull().defaultNow(),
});

export const reraRegistrations = pgTable('rera_registration', {
  id: id(),
  seq: seq(),
  projectId: projectId(),
  registrationNo: text().notNull().unique(),
  /** The code at the heart of the number ("CAA10420"): the rest of it can differ by source. */
  registrationCode: text(),
  phaseLabel: text(),
  approvingAuthority: text(),
  registeredOn: date(),
  declaredCompletionDate: date(),
  status: text(),
  sourceUrl: text(),
  lastSyncedAt: time(),
});

export const towers = pgTable('tower', {
  id: id(),
  seq: seq(),
  projectId: projectId(),
  name: text().notNull(),
  floors: integer(),
  unitsTotal: integer(),
  /** OTP-gated. */
  unitsAvailable: integer(),
  constructionStatus: constructionStatus().notNull(),
  progressPct: area(),
  expectedCompletion: date(),
  reraRegistrationId: uuid().references(() => reraRegistrations.id),
  sort: integer().notNull().default(0),
});

export const configurations = pgTable('configuration', {
  id: id(),
  seq: seq(),
  projectId: projectId(),
  towerId: uuid().references(() => towers.id),
  unitKind: unitKind().notNull(),
  label: text().notNull(),
  bedrooms: smallint(),
  /** The smallest, when the unit type covers a range of sizes. */
  carpetAreaSqft: area().notNull(),
  carpetAreaMaxSqft: area(),
  /** 'not_stated' when the source gives an area without saying it is carpet area. */
  areaBasis: text().$type<'carpet' | 'not_stated'>().notNull().default('carpet'),
  /** Carpet plus GujRERA's balcony and terrace area; null where none is filed. */
  reraArea: jsonb().$type<ReraArea>(),
  builtUpAreaSqft: area(),
  superBuiltUpAreaSqft: area(),
  offerModes: offerMode().array().notNull(),
  priceMinInr: rupees(),
  priceMaxInr: rupees(),
  priceOnRequest: boolean().notNull().default(true),
  rentMinInr: rupees(),
  rentMaxInr: rupees(),
  ratePerSqftInr: rupees(),
  unitsTotal: integer(),
  /** OTP-gated. */
  unitsAvailable: integer(),
  /** A media id; no constraint, because media points back at configurations. */
  floorPlanMediaId: uuid(),
  sort: integer().notNull().default(0),
});

/** Commercial floor table: neighbouring floors with one use and the same units per floor. */
export const floorGroups = pgTable('floor_group', {
  id: id(),
  seq: seq(),
  projectId: projectId(),
  /** Labels, not numbers: "GF", "12A". */
  floorFrom: text().notNull(),
  floorTo: text().notNull(),
  unitKind: unitKind().notNull(),
  unitsPerFloor: integer(),
  carpetMinSqft: area(),
  carpetMaxSqft: area(),
  /** As `configuration.rera_area`. */
  reraArea: jsonb().$type<ReraArea>(),
  /** The whole floor, only as a document prints it. */
  floorSqft: area(),
  floorAreaBasis: text().$type<'carpet' | 'built_up' | 'super_built_up' | 'not_stated'>(),
  /** The owner's answer to taking part of the floor; null: not asked. */
  partAnswer: text().$type<'agrees' | 'refused'>(),
  partMinSqft: area(),
  partAnsweredOn: date(),
  /** A media id, like configuration.floor_plan_media_id. */
  floorPlanMediaId: uuid(),
  sort: integer().notNull().default(0),
});

export const amenities = pgTable('amenity', {
  id: id(),
  seq: seq(),
  name: text().notNull(),
  category: amenityCategory().notNull(),
  iconKey: text(),
});

export const projectAmenities = pgTable(
  'project_amenity',
  {
    seq: seq().primaryKey(),
    projectId: projectId(),
    amenityId: uuid().references(() => amenities.id),
    customLabel: text(),
  },
  (t) => [
    check('one_of_amenity_or_label', sql`num_nonnulls(${t.amenityId}, ${t.customLabel}) = 1`),
  ],
);

export const nearbyPlaces = pgTable('nearby_place', {
  id: id(),
  seq: seq(),
  projectId: projectId(),
  name: text().notNull(),
  category: nearbyCategory().notNull(),
  distanceKm: area().notNull(),
  travelTimeMin: integer(),
  lat: doublePrecision(),
  lng: doublePrecision(),
  /** 'openstreetmap' when the distance was routed on its roads; it then needs a credit. */
  distanceSource: text().$type<'openstreetmap'>(),
  /** The day the distance was measured. */
  measuredOn: date(),
});

export const faqs = pgTable('faq', {
  id: id(),
  seq: seq(),
  projectId: uuid().references(() => projects.id, { onDelete: 'cascade' }),
  question: text().notNull(),
  answer: text().notNull(),
  sort: integer().notNull().default(0),
});

export const media = pgTable('media', {
  id: id(),
  seq: seq(),
  projectId: projectId(),
  towerId: uuid().references(() => towers.id),
  configurationId: uuid().references(() => configurations.id),
  kind: mediaKind().notNull(),
  category: text(),
  url: text(),
  title: text().notNull(),
  altText: text().notNull(),
  sort: integer().notNull().default(0),
  accessTier: accessTier().notNull().default('open'),
  isArtistImpression: boolean().notNull().default(false),
  capturedOn: date(),
  width: integer().notNull(),
  height: integer().notNull(),
});

export const documents = pgTable('project_document', {
  id: id(),
  seq: seq(),
  projectId: projectId(),
  name: text().notNull(),
  issuer: text(),
  issuedOn: date(),
  url: text(),
  accessTier: accessTier().notNull().default('open'),
});

export const paymentPlans = pgTable('payment_plan', {
  id: id(),
  seq: seq(),
  name: text().notNull(),
  planType: planType().notNull(),
  bookingAmountPct: area(),
  notes: text(),
  source: text(),
  asOf: date(),
});

export const paymentPlanProjects = pgTable(
  'payment_plan_project',
  {
    seq: seq(),
    planId: uuid()
      .notNull()
      .references(() => paymentPlans.id, { onDelete: 'cascade' }),
    projectId: projectId(),
  },
  (t) => [primaryKey({ columns: [t.planId, t.projectId] })],
);

export const paymentInstallments = pgTable('payment_installment', {
  id: id(),
  seq: seq(),
  planId: uuid()
    .notNull()
    .references(() => paymentPlans.id, { onDelete: 'cascade' }),
  sort: integer().notNull().default(0),
  milestone: text().notNull(),
  percent: area().notNull(),
  dueNote: text(),
});

export const featuredSlots = pgTable('featured_slot', {
  id: id(),
  seq: seq(),
  projectId: projectId(),
  segment: segment().notNull(),
  sort: integer().notNull().default(0),
  startsOn: date(),
  endsOn: date(),
});

export const popularSearches = pgTable('popular_search', {
  id: id(),
  seq: seq(),
  mode: mode().notNull(),
  label: text().notNull(),
  params: jsonb().$type<Record<string, string>>().notNull(),
});

export const commuteDestinations = pgTable('commute_destination', {
  /** A readable id: it appears in listing addresses. */
  id: text().primaryKey(),
  seq: seq(),
  name: text().notNull(),
  lat: doublePrecision().notNull(),
  lng: doublePrecision().notNull(),
});

/**
 * A headline about GIFT City from one of the news sources (`lib/news`). Government ones go live by
 * themselves, papers' wait for a person. `archived` is dismissed or taken back, and is kept so it
 * does not come again.
 */
export const newsItems = pgTable(
  'news_item',
  {
    id: id(),
    seq: seq(),
    source: text().$type<NewsSource>().notNull(),
    part: text().$type<NewsPart>().notNull(),
    /** The source's own id, where its corrections name one (PropShort). */
    externalId: text(),
    url: text().notNull(),
    /** The address without scheme or tracking: one page, one row. */
    urlKey: text().notNull().unique(),
    title: text().notNull(),
    summary: text().notNull().default(''),
    publisher: text().notNull(),
    /** The day the source states; null where it states none. */
    publishedOn: date(),
    /** The day we read it. */
    readOn: date().notNull(),
    status: publishStatus().notNull().default('draft'),
    /** Words around the headline, for judging it. Never shown. */
    snippet: text().notNull().default(''),
    /** Every page, feed or alert that named it, as the admin reads it. */
    via: jsonb().$type<string[]>().notNull().default([]),
    /** Null until it has been looked at for an event. */
    eventCheckedAt: time(),
    createdAt: time().notNull().defaultNow(),
    updatedAt: time().notNull().defaultNow(),
  },
  (t) => [index('news_item_status_part').on(t.status, t.part)],
);

/**
 * The site's own articles. A model may draft one from `material`; only a person publishes.
 * `materialKeys` are the things written about, so none is written about twice.
 */
export const articles = pgTable('article', {
  id: id(),
  seq: seq(),
  slug: text().notNull().unique(),
  title: text().notNull(),
  summary: text().notNull().default(''),
  /** Paragraphs, "## " headings and "- " lists (`lib/articles/format`). */
  body: text().notNull().default(''),
  sources: jsonb().$type<ArticleSource[]>().notNull().default([]),
  image: jsonb().$type<ArticleImage>(),
  /** What the draft was written from: its figures are checked against this. Never shown. */
  material: text().notNull().default(''),
  materialKeys: jsonb().$type<string[]>().notNull().default([]),
  aiDrafted: boolean().notNull().default(false),
  status: publishStatus().notNull().default('draft'),
  /** The day first published, and the day last changed since. */
  publishedOn: date(),
  updatedOn: date(),
  createdAt: time().notNull().defaultNow(),
  updatedAt: time().notNull().defaultNow(),
});

/** Events and conferences in GIFT City. Like developers, they are on the site as soon as published. */
export const events = pgTable('event', {
  id: id(),
  seq: seq(),
  title: text().notNull(),
  summary: text().notNull().default(''),
  startsOn: date().notNull(),
  /** The same day as `startsOn` for a one-day event. */
  endsOn: date().notNull(),
  venue: text(),
  organiser: text(),
  /** The event's own page. */
  url: text(),
  /** Where we learned of it, and the day it was last checked. */
  sourceName: text().notNull(),
  sourceUrl: text(),
  checkedOn: date().notNull(),
  publishStatus: publishStatus().notNull().default('draft'),
  /** The news that announced it, when it was drafted from one. */
  newsId: uuid().references(() => newsItems.id, { onDelete: 'set null' }),
  /** A draft that changes the dates of an event already on the site: publishing copies it over. */
  changesId: uuid(),
  createdAt: time().notNull().defaultNow(),
  updatedAt: time().notNull().defaultNow(),
});

// ---------------------------------------------------------------- people and leads
// Personal data. No constraint ties a lead to a catalogue row: a reseed or a removed project
// must never delete one, so the project's name is copied onto it.

export const consentPurpose = pgEnum('consent_purpose', [
  'enquiry',
  'site_visit',
  'whatsapp_updates',
  /** Other projects and offers: the optional tick. */
  'marketing',
]);
export const privacyRequestKind = pgEnum('privacy_request_kind', [
  'access',
  'correction',
  'erasure',
  'withdraw',
  'nominee',
  'grievance',
]);
export const privacyRequestStatus = pgEnum('privacy_request_status', ['open', 'done', 'refused']);
export const enquiryKind = pgEnum('enquiry_kind', [
  'price_details',
  'brochure',
  'units',
  'callback',
  'whatsapp',
  'general',
  'quotation',
  'virtual_tour',
]);
export const enquiryStatus = pgEnum('enquiry_status', [
  'new',
  'contacted',
  'qualified',
  'visit_scheduled',
  'closed_won',
  'closed_lost',
  'spam',
]);
export const siteVisitStatus = pgEnum('site_visit_status', [
  'requested',
  'confirmed',
  'completed',
  'cancelled',
  'no_show',
]);
export const crmSyncStatus = pgEnum('crm_sync_status', ['pending', 'synced', 'failed']);
/** The staff's own tick in the admin, apart from `status`, which the CRM will set. */
export const followUp = pgEnum('follow_up', ['new', 'contacted', 'closed']);

export const customers = pgTable('customer', {
  id: id(),
  /** Empty for someone who has only downloaded a file: only the number is asked. */
  name: text(),
  // Named by hand: the automatic name would be phone_e_164.
  phoneE164: text('phone_e164').notNull().unique(),
  /** Stays empty while the one-time code is a test code that proves nothing. */
  phoneVerifiedAt: time(),
  email: text(),
  /** Set when the person opts out or asks to be deleted: no call, message or CRM feed after it. */
  doNotContactAt: time(),
  /** The opt-out the CRM has been told of: a newer `doNotContactAt` is sent again. */
  crmOptOutAt: time(),
  /** When name, number and leads were removed; the consent log stays as proof. */
  erasedAt: time(),
  createdAt: time().notNull().defaultNow(),
  lastSeenAt: time().notNull().defaultNow(),
});

const customerId = () =>
  uuid()
    .notNull()
    .references(() => customers.id, { onDelete: 'cascade' });

export const consentLog = pgTable('consent_log', {
  id: id(),
  customerId: customerId(),
  purpose: consentPurpose().notNull(),
  consentTextVersion: text().notNull(),
  /** False records a withdrawal; the latest row for a purpose is what holds. */
  granted: boolean().notNull().default(true),
  /** The language the wording was shown in. */
  language: text().notNull().default('en'),
  /** Stamped by the server. */
  acceptedAt: time().notNull(),
  pageUrl: text().notNull(),
  userAgent: text(),
  createdAt: time().notNull().defaultNow(),
});

/** What both kinds of lead carry: the project as it was, and where CRM delivery stands. */
const leadColumns = () => ({
  id: id(),
  customerId: customerId(),
  projectId: uuid().notNull(),
  projectSlug: text().notNull(),
  projectName: text().notNull(),
  configurationId: uuid(),
  configurationLabel: text(),
  utmSource: text(),
  utmMedium: text(),
  utmCampaign: text(),
  utmContent: text(),
  landingUrl: text(),
  referrer: text(),
  /** The browser that sent it, where its owner accepted the browsing record. Never sent on. */
  visitorId: uuid(),
  crmLeadId: text(),
  crmSyncStatus: crmSyncStatus().notNull().default('pending'),
  crmSyncedAt: time(),
  /** Why the CRM refused it, for the admin. Null while it is waiting or once it is in. */
  crmError: text(),
  /** When the CRM last said what the status is: an older report never overwrites a newer. */
  crmStatusAt: time(),
  crmAdvisor: jsonb().$type<{ name: string; phone: string | null }>(),
  followUp: followUp().notNull().default('new'),
  createdAt: time().notNull().defaultNow(),
  updatedAt: time().notNull().defaultNow(),
});

export const enquiries = pgTable('enquiry', {
  ...leadColumns(),
  /** Numbers the reference shown to the visitor ("GL-1001"). */
  number: integer().generatedAlwaysAsIdentity({ startWith: 1001 }).unique(),
  kind: enquiryKind().notNull(),
  message: text(),
  /** The visitor took a quotation or virtual tour request back. The CRM has no such status. */
  cancelledAt: time(),
  status: enquiryStatus().notNull().default('new'),
});

export type PendingVisitChange = { at: string; scheduledAt?: string; cancel?: boolean };

export const siteVisits = pgTable('site_visit', {
  ...leadColumns(),
  /** "SV-1001". */
  number: integer().generatedAlwaysAsIdentity({ startWith: 1001 }).unique(),
  scheduledAt: time().notNull(),
  status: siteVisitStatus().notNull().default('requested'),
  notes: text(),
  /** The visitor's change still to be passed to the CRM. `at` tells one change from the next. */
  crmChange: jsonb().$type<PendingVisitChange>(),
});

/** A one-time code waiting to be typed. Only a keyed hash of the code is kept. */
export const otpChallenges = pgTable('otp_challenge', {
  id: id(),
  phoneE164: text('phone_e164').notNull(),
  purpose: text().$type<OtpPurpose>().notNull(),
  codeHash: text().notNull(),
  expiresAt: time().notNull(),
  attempts: integer().notNull().default(0),
  usedAt: time(),
  createdAt: time().notNull().defaultNow(),
});

export const alertChannel = pgEnum('alert_channel', ['whatsapp', 'email']);

/**
 * What someone asked to be told about (user, 2026-12-26): one per number and one per address.
 * The id is the secret in the link sent to them, so it never goes back to a browser.
 */
export const alerts = pgTable(
  'alert',
  {
    id: id(),
    channel: alertChannel().notNull(),
    /** WhatsApp alerts: the person whose number was proved by a code. */
    customerId: uuid()
      .unique()
      .references(() => customers.id, { onDelete: 'cascade' }),
    /** Email alerts: the address, which is proved by the link sent to it. */
    email: text().unique(),
    /** The /listings query string: the same filters the page uses. */
    query: text().notNull(),
    language: text().notNull().default('en'),
    /** A change to an email alert, waiting for its link: nobody else can change what you get. */
    pending: jsonb().$type<{ query: string; language: string }>(),
    confirmedAt: time(),
    consentTextVersion: text().notNull(),
    pageUrl: text().notNull(),
    userAgent: text(),
    consentedAt: time().notNull(),
    stoppedAt: time(),
    lastSentAt: time(),
    createdAt: time().notNull().defaultNow(),
  },
  (t) => [check('alert_one_contact', sql`num_nonnulls(${t.customerId}, ${t.email}) = 1`)],
);

/** Projects an alert already knows: matching when it was set, or sent since. Never sent twice. */
export const alertProjects = pgTable(
  'alert_project',
  {
    alertId: uuid()
      .notNull()
      .references(() => alerts.id, { onDelete: 'cascade' }),
    projectId: uuid().notNull(),
    /** Null: it matched already when the alert was set, so it is never sent. */
    sentAt: time(),
  },
  (t) => [primaryKey({ columns: [t.alertId, t.projectId] })],
);

/** A person's request about their own data, with the day an answer is due. */
export const privacyRequests = pgTable('privacy_request', {
  id: id(),
  /** "PR-1001". */
  number: integer().generatedAlwaysAsIdentity({ startWith: 1001 }).unique(),
  customerId: customerId(),
  kind: privacyRequestKind().notNull(),
  /** What the person wrote: a correction, a nominee, a grievance. */
  details: text(),
  /** Asked with a real code. Test-mode requests are unproven. */
  phoneVerified: boolean().notNull().default(false),
  status: privacyRequestStatus().notNull().default('open'),
  response: text(),
  dueAt: time().notNull(),
  resolvedAt: time(),
  /** An erasure passed to the CRM: its request id, when, and what its staff decided. */
  crmRequestId: text(),
  crmSentAt: time(),
  crmOutcome: text().$type<'erased' | 'rejected'>(),
  createdAt: time().notNull().defaultNow(),
});

/** Reports from the CRM already applied: it may send one again. */
export const crmEvents = pgTable('crm_event', {
  id: uuid().primaryKey(),
  receivedAt: time().notNull().defaultNow(),
});

/** Which admin saw, exported, changed or erased personal data. Kept at least a year. */
export const accessLog = pgTable('access_log', {
  id: id(),
  actor: text().notNull(),
  action: text().notNull(),
  /** A request or lead reference, or "all enquiries". */
  subject: text().notNull(),
  createdAt: time().notNull().defaultNow(),
});

/** What was read from a source for a project, waiting for an admin. Never published as it is. */
export const sourceRecords = pgTable('source_record', {
  id: id(),
  projectId: projectId(),
  source: text().notNull(),
  data: jsonb().notNull(),
  createdAt: time().notNull().defaultNow(),
});

/** Site-wide settings the admin edits, one row each: today only the calculators' rates. */
export const siteSettings = pgTable('site_setting', {
  key: text().primaryKey(),
  value: jsonb().notNull(),
  updatedAt: time().notNull().defaultNow(),
});

// ---------------------------------------------------------------- project updates and followers

export const updateStatus = pgEnum('update_status', ['draft', 'published', 'dismissed']);

/** What GujRERA last showed for one registration, to tell what is new (`lib/rera/progress`). */
export const reraProgress = pgTable('rera_progress', {
  registrationNo: text().primaryKey(),
  /** GujRERA's own id of the project, so it need not be searched for again. */
  externalId: text().notNull(),
  reading: jsonb().$type<ConstructionReading>().notNull(),
  /** GujRERA's ids of pictures already looked at. */
  photoUids: jsonb().$type<string[]>().notNull().default([]),
  checkedAt: time().notNull().defaultNow(),
});

/**
 * Something new about a project. A draft until a person publishes it (user, 2026-12-28): only
 * published ones show on the site and reach followers.
 */
export const projectUpdates = pgTable('project_update', {
  id: id(),
  seq: seq(),
  projectId: projectId(),
  /** The registration a construction or completion update comes from. */
  registrationNo: text(),
  data: jsonb().$type<UpdateData>().notNull(),
  photos: jsonb().$type<UpdatePhoto[]>().notNull().default([]),
  asOf: date().notNull(),
  status: updateStatus().notNull().default('draft'),
  createdAt: time().notNull().defaultNow(),
  publishedAt: time(),
});

/**
 * Someone following one project: one per number and project, one per address and project. The id
 * is the secret in the link sent to them, so it never goes back to a browser.
 */
export const follows = pgTable(
  'follow',
  {
    id: id(),
    channel: alertChannel().notNull(),
    customerId: uuid().references(() => customers.id, { onDelete: 'cascade' }),
    email: text(),
    projectId: projectId(),
    topics: jsonb().$type<FollowTopic[]>().notNull(),
    language: text().notNull().default('en'),
    /** A change to an email follow, waiting for its link. */
    pending: jsonb().$type<{ topics: FollowTopic[]; language: string }>(),
    confirmedAt: time(),
    consentTextVersion: text().notNull(),
    pageUrl: text().notNull(),
    userAgent: text(),
    consentedAt: time().notNull(),
    stoppedAt: time(),
    lastSentAt: time(),
    createdAt: time().notNull().defaultNow(),
  },
  (t) => [
    check('follow_one_contact', sql`num_nonnulls(${t.customerId}, ${t.email}) = 1`),
    unique('follow_number_project').on(t.customerId, t.projectId),
    unique('follow_email_project').on(t.email, t.projectId),
  ],
);

export const followSent = pgTable(
  'follow_sent',
  {
    followId: uuid()
      .notNull()
      .references(() => follows.id, { onDelete: 'cascade' }),
    updateId: uuid()
      .notNull()
      .references(() => projectUpdates.id, { onDelete: 'cascade' }),
    sentAt: time().notNull(),
  },
  (t) => [primaryKey({ columns: [t.followId, t.updateId] })],
);

// ---------------------------------------------------------------- unit inventory from GujRERA

/** A reading kept back for a person: why, and what it would have changed to. */
export interface HeldReading {
  reasons: string[];
  filedOn: string;
  units: number;
  booked: number;
}

/**
 * The filing a registration's units come from. It is read and replaced by itself (user,
 * 2026-12-29), apart from `project_live`; a doubtful one is held instead (`lib/rera/inventory`).
 */
export const reraUnitReadings = pgTable('rera_unit_reading', {
  registrationNo: text()
    .primaryKey()
    .references(() => reraRegistrations.registrationNo, { onDelete: 'cascade' }),
  externalId: text().notNull(),
  /** GujRERA's id of the filing's unit form. */
  filingRef: text().notNull(),
  filedOn: date().notNull(),
  periodEndsOn: date(),
  /** GujRERA's name of the return; "Q-E" is the last one (`lib/rera/filing-schedule`). */
  quarter: text(),
  unitCount: integer().notNull(),
  bookedCount: integer().notNull(),
  /** Read from the list that shows no values: the whole form is tried again at the next check. */
  valuesHidden: boolean().notNull().default(false),
  readAt: time().notNull().defaultNow(),
  checkedAt: time().notNull().defaultNow(),
  held: jsonb().$type<HeldReading>(),
  /** Group figures of the agreements (`lib/rera/sales`), under their own filing's date. */
  sales: jsonb().$type<StoredSales>(),
});

const readingNo = () =>
  text()
    .notNull()
    .references(() => reraUnitReadings.registrationNo, { onDelete: 'cascade' });

/** One unit as filed: no buyer and no money. */
export const reraUnits = pgTable(
  'rera_unit',
  {
    id: id(),
    seq: seq(),
    registrationNo: readingNo(),
    block: text().notNull(),
    wing: text(),
    floor: text(),
    number: text().notNull(),
    unitKind: unitKind().notNull(),
    carpetSqft: integer().notNull(),
    /** Exclusive balcony and terrace area as filed. */
    balconySqft: integer(),
    booked: boolean(),
  },
  (t) => [unique('rera_unit_number').on(t.registrationNo, t.block, t.number)],
);

/** No longer read or written (2027-01-02: `sales` on the reading). To be dropped after review. */
export const reraRates = pgTable(
  'rera_rate',
  {
    id: id(),
    registrationNo: readingNo(),
    /** The day of the filing the figure was worked out from: never the reading's, if newer. */
    filedOn: date().notNull(),
    unitKind: unitKind().notNull(),
    kind: text().$type<'booked' | 'estimate'>().notNull(),
    year: smallint(),
    units: integer().notNull(),
    midPerSqftInr: rupees().notNull(),
  },
  (t) => [
    unique('rera_rate_group').on(t.registrationNo, t.unitKind, t.kind, t.year).nullsNotDistinct(),
  ],
);

/** How many were booked at each filing read: our own history, which GujRERA does not offer. */
export const reraUnitCounts = pgTable(
  'rera_unit_count',
  {
    registrationNo: text()
      .notNull()
      .references(() => reraRegistrations.registrationNo, { onDelete: 'cascade' }),
    filedOn: date().notNull(),
    unitCount: integer().notNull(),
    bookedCount: integer().notNull(),
    readAt: time().notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.registrationNo, t.filedOn] })],
);

// ---------------------------------------------------------------- the browsing record

/**
 * What a browser did, only after "Accept" (lib/analytics). No name, number, address
 * of a page, typed words, internet address or browser name. Removed after 13 months, and with
 * the person whose request came from that browser.
 */
export const browsingEvents = pgTable(
  'browsing_event',
  {
    id: id(),
    at: time().notNull().defaultNow(),
    /** A random number the browser keeps; `visitId` changes after 30 quiet minutes. */
    visitorId: uuid().notNull(),
    visitId: uuid().notNull(),
    name: text().$type<EventName>().notNull(),
    screen: text().$type<Screen>().notNull(),
    /** A project, developer, block, calculator or guide topic by its short name. */
    item: text(),
    /** What was tapped, or which request (`ACTIONS`). */
    action: text().$type<Action>(),
    /** Time the screen was in front and in use, on a `time` event. */
    seconds: integer(),
    source: text(),
    device: text().$type<Device>().notNull(),
  },
  (e) => [index().on(e.at), index().on(e.visitorId)],
);

// ---------------------------------------------------------------- the newsletter

/**
 * Who asked for the newsletter (user, 2026-12-30): an address, proved by the link sent to it. The
 * id is the secret in that link, so it never goes back to a browser.
 */
export const subscribers = pgTable('subscriber', {
  id: id(),
  email: text().notNull().unique(),
  language: text().notNull().default('en'),
  consentTextVersion: text().notNull(),
  pageUrl: text().notNull(),
  userAgent: text(),
  consentedAt: time().notNull(),
  confirmedAt: time(),
  stoppedAt: time(),
  createdAt: time().notNull().defaultNow(),
});

/** One issue, as it was made up: every reader gets the same, whichever day theirs is sent. */
export const newsletterIssues = pgTable('newsletter_issue', {
  id: id(),
  seq: seq(),
  content: jsonb().$type<NewsletterContent>().notNull(),
  /** Headlines, events and articles it used or passed over: none goes into a later issue. */
  covered: jsonb().$type<string[]>().notNull().default([]),
  createdAt: time().notNull().defaultNow(),
  /** Null while some readers are still to be sent it. */
  finishedAt: time(),
});

export const newsletterSends = pgTable(
  'newsletter_send',
  {
    issueId: uuid()
      .notNull()
      .references(() => newsletterIssues.id, { onDelete: 'cascade' }),
    subscriberId: uuid()
      .notNull()
      .references(() => subscribers.id, { onDelete: 'cascade' }),
    triedAt: time().notNull(),
    tries: integer().notNull().default(1),
    /** Null: it did not go, and is tried again another day. */
    sentAt: time(),
  },
  (t) => [primaryKey({ columns: [t.issueId, t.subscriberId] })],
);

// ---------------------------------------------------------------- sponsored banners

/** A banner someone pays for (user, 2026-12-30). Added in the admin, live at once within its dates. */
export const ads = pgTable('ad', {
  id: id(),
  seq: seq(),
  advertiser: text().notNull(),
  caption: text().notNull().default(''),
  url: text().notNull(),
  /** What the picture shows, for those who cannot see it. */
  alt: text().notNull(),
  image: jsonb().$type<Advert['image']>().notNull(),
  places: jsonb().$type<AdPlace[]>().notNull(),
  startsOn: date().notNull(),
  endsOn: date().notNull(),
  active: boolean().notNull().default(true),
  createdAt: time().notNull().defaultNow(),
  updatedAt: time().notNull().defaultNow(),
});

/** How often each was seen and tapped, a day to a row. Nothing about who. */
export const adCounts = pgTable(
  'ad_count',
  {
    adId: uuid()
      .notNull()
      .references(() => ads.id, { onDelete: 'cascade' }),
    day: date().notNull(),
    views: integer().notNull().default(0),
    taps: integer().notNull().default(0),
  },
  (t) => [primaryKey({ columns: [t.adId, t.day] })],
);
