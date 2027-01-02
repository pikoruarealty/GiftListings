/**
 * Domain types for the UI, aligned with docs/db-schema.md (camelCase).
 *
 * Conventions (same as the schema):
 *  - ids are opaque strings (uuid in the real DB),
 *  - money is whole rupees (`...Inr`), never paise, never formatted,
 *  - area is square feet (`...Sqft`); the sq m toggle is display-only,
 *  - times are ISO-8601 strings.
 *
 * These are the shapes repositories RETURN to the UI (read models). They are not
 * table rows: joined names, counts and derived values are included where a screen
 * needs them. Anything gated behind OTP is NOT in these types; it lives in the
 * `*Unlocked` types and comes only from methods that take a VerificationToken.
 */

import type { Tier } from '@/lib/lead-tier';
import type { ProjectFacts } from '@/lib/config/project-facts';
import type { Feature } from '@/lib/match/features';
import type { Handover } from '@/lib/match/handover';

import type { Language } from '@/lib/config/consent';

export type Id = string;
export type IsoDate = string;
export type IsoDateTime = string;

/** Hindi and Gujarati for a record's own words, keyed by the English text. */
export type Translations = Record<string, { hi?: string; gu?: string }>;

// ---------------------------------------------------------------- enums

/** The Home / Listings toggle. Not a DB column: it selects which project types show. */
export type Mode = 'residential' | 'commercial';

export type ProjectType = 'residential' | 'commercial' | 'mixed' | 'retail' | 'hospitality';
export type Stage = 'upcoming' | 'new_launch' | 'under_construction' | 'ready_to_move';
export type LandUse = 'residential' | 'commercial' | 'mixed' | 'other';
export type RegZone = 'sez' | 'dta' | 'unknown';
export type SezSubtype = 'processing' | 'non_processing' | 'dual_use' | 'sez_only';
export type RegZoneConfidence = 'confirmed' | 'likely' | 'unverified';
export type ConstructionStatus = 'not_started' | 'under_construction' | 'completed';
export type UnitKind =
  | 'apartment'
  | 'penthouse'
  | 'office'
  | 'full_floor_plate'
  | 'coworking_managed'
  | 'retail_showroom'
  | 'restaurant'
  | 'hospitality_unit';

/**
 * What a visitor can do with a unit. The schema has buy and lease. The UI also
 * offers residential `rent` (user decision 2026-12-21); logged as a mismatch in
 * docs/ui-data-needs.md until the DB adds it.
 */
export type OfferMode = 'buy' | 'rent' | 'lease';

export type AmenityCategory =
  'wellness' | 'sports' | 'social' | 'mobility' | 'security' | 'work' | 'other';
export type NearbyCategory =
  'metro' | 'landmark' | 'airport' | 'school' | 'hospital' | 'mall' | 'office_hub' | 'other';
export type MediaKind =
  'photo' | 'floor_plan' | 'master_plan' | 'brochure' | 'price_sheet' | 'construction_update';
export type AccessTier = 'open' | 'otp';
export type PaymentPlanType = 'construction_linked' | 'time_linked' | 'possession_linked' | 'other';

/** What a visitor asks PIKORUA for with a form of its own, and can take back. */
export type RequestKind = 'quotation' | 'virtual_tour';
export type EnquiryKind =
  'price_details' | 'brochure' | 'units' | 'callback' | 'whatsapp' | 'general' | RequestKind;
export type EnquiryStatus =
  'new' | 'contacted' | 'qualified' | 'visit_scheduled' | 'closed_won' | 'closed_lost' | 'spam';
export type SiteVisitStatus = 'requested' | 'confirmed' | 'completed' | 'cancelled' | 'no_show';
export type ConsentPurpose = 'enquiry' | 'site_visit' | 'whatsapp_updates' | 'marketing';
/** Where the staff are with a lead. */
export type FollowUp = 'new' | 'contacted' | 'closed';
export type OtpPurpose = ConsentPurpose | 'my_enquiries';

export type AreaUnit = 'sqft' | 'sqm';

// ---------------------------------------------------------------- sources and checks

export type SourceKind = 'gujrera' | 'giftcity' | 'developer' | 'brochure' | 'pikorua';
/** What a source was used for. */
export type SourceCover = 'details' | 'sizes' | 'price' | 'construction';

/** A developer's charge over the basic rate, e.g. parking. Entered in the admin. */
export interface ProjectCharge {
  id: Id;
  label: string;
  basis: 'sqft' | 'percent' | 'fixed';
  /** Null: charged, but the figure is not known. */
  amount: number | null;
  /** Whether GST is as on the unit, at the service rate, or none. */
  tax: 'unit' | 'service' | 'none';
  /** Part of the sale agreement's price, which duty and TDS are charged on. */
  inAgreement: boolean;
}

export interface ProjectSource {
  kind: SourceKind;
  covers: SourceCover[];
  /** The day it was read or given. */
  asOf: IsoDate;
  url: string | null;
}

/** One line of the certification: whether it holds, and the date it rests on. */
export interface CriterionResult {
  key: string;
  title: string;
  met: boolean;
  asOf: IsoDate | null;
}

// ---------------------------------------------------------------- events

export interface GiftEvent {
  id: Id;
  title: string;
  summary: string;
  startsOn: IsoDate;
  /** The same day as `startsOn` for a one-day event. */
  endsOn: IsoDate;
  venue: string | null;
  organiser: string | null;
  /** The event's own page. */
  url: string | null;
  /** Where we learned of it, and the day it was last checked. */
  sourceName: string;
  sourceUrl: string | null;
  checkedOn: IsoDate;
}

// ---------------------------------------------------------------- places

export interface Zone {
  id: Id;
  zoneNo: number;
  name: string;
}

export interface Block {
  id: Id;
  /** URL slug, e.g. "block-41-zone-4". Derived from zone/block numbers. */
  slug: string;
  zoneId: Id;
  zoneNo: number;
  blockNo: number;
  /** "Block 41, Zone 4" */
  name: string;
  landUse: LandUse;
  /** Hint only; the project's own tag wins. */
  defaultRegZone: RegZone;
}

/** A point on the map, in degrees. */
export interface LatLng {
  lat: number;
  lng: number;
}

// ---------------------------------------------------------------- companies

export interface DeveloperRef {
  id: Id;
  slug: string;
  name: string;
}

export interface Developer extends DeveloperRef {
  logoUrl: string | null;
  about: string | null;
}

/** Developer plus derived counts for list pages. */
export interface DeveloperSummary extends Developer {
  publishedProjectCount: number;
}

// ---------------------------------------------------------------- media

export interface MediaItem {
  id: Id;
  projectId: Id;
  towerId: Id | null;
  configurationId: Id | null;
  kind: MediaKind;
  /** elevation, aerial, entrance, interiors, amenities, site_plan, ... */
  category: string | null;
  /** null when the item is OTP-gated and the caller has no verification token. */
  url: string | null;
  title: string;
  altText: string;
  sort: number;
  accessTier: AccessTier;
  isArtistImpression: boolean;
  capturedOn: IsoDate | null;
  /** Intrinsic size so the UI can reserve space (no layout shift). */
  width: number;
  height: number;
}

export interface ProjectDocument {
  id: Id;
  projectId: Id;
  name: string;
  issuer: string | null;
  issuedOn: IsoDate | null;
  /** null when OTP-gated and the caller is unverified. */
  url: string | null;
  accessTier: AccessTier;
}

// ---------------------------------------------------------------- project parts

export interface ReraRegistrationOpen {
  id: Id;
  registrationNo: string;
  phaseLabel: string | null;
  approvingAuthority: string | null;
  registeredOn: IsoDate | null;
  declaredCompletionDate: IsoDate | null;
  status: string | null;
  sourceUrl: string | null;
  lastSyncedAt: IsoDateTime | null;
}

export interface Tower {
  id: Id;
  projectId: Id;
  name: string;
  floors: number | null;
  unitsTotal: number | null;
  constructionStatus: ConstructionStatus;
  progressPct: number | null;
  expectedCompletion: IsoDate | null;
  reraRegistrationId: Id | null;
  sort: number;
}

/** A unit type. `unitsAvailable` is deliberately absent (OTP-gated, see ProjectUnlocked). */
/**
 * "RERA area": carpet plus the exclusive balcony and terrace area GujRERA files beside it
 * (`lib/rera/rera-area`), in sq ft, over the units a row stands for.
 */
export interface ReraArea {
  balconyMinSqft: number;
  balconyMaxSqft: number;
  totalMinSqft: number;
  totalMaxSqft: number;
}

export interface Configuration {
  id: Id;
  projectId: Id;
  towerId: Id | null;
  unitKind: UnitKind;
  /** "3 BHK", "Full floor" */
  label: string;
  bedrooms: number | null;
  /** The smallest, when the unit type covers a range of sizes. */
  carpetAreaSqft: number;
  /** The largest; null when the unit type is one size. */
  carpetAreaMaxSqft: number | null;
  /** False when the source gives an area without saying it is carpet area. */
  areaIsCarpet: boolean;
  /** Carpet with GujRERA's balcony and terrace area added; absent where none is filed. */
  reraArea?: ReraArea | null;
  builtUpAreaSqft: number | null;
  superBuiltUpAreaSqft: number | null;
  offerModes: OfferMode[];
  /** Sale price range. */
  priceMinInr: number | null;
  priceMaxInr: number | null;
  priceOnRequest: boolean;
  /** Monthly rent or lease range in rupees, for units offered that way. null: on request. */
  rentMinInr: number | null;
  rentMaxInr: number | null;
  ratePerSqftInr: number | null;
  unitsTotal: number | null;
  floorPlanMediaId: Id | null;
  sort: number;
}

/**
 * A run of neighbouring floors with one use and the same number of units on each, for the
 * floor table of a commercial project. Floors are labels ("GF", "12A"), as GujRERA lists them.
 */
export interface FloorGroup {
  id: Id;
  projectId: Id;
  floorFrom: string;
  floorTo: string;
  unitKind: UnitKind;
  /** Null, with the carpet sizes, where a document gives only the floor's size. */
  unitsPerFloor: number | null;
  carpetMinSqft: number | null;
  carpetMaxSqft: number | null;
  reraArea?: ReraArea | null;
  /** The whole floor's size, only as a document prints it, with the kind of area it is. */
  floorSqft?: number | null;
  floorAreaBasis?: FloorAreaBasis | null;
  floorPlanMediaId: Id | null;
  sort: number;
}

export type FloorAreaBasis = 'carpet' | 'built_up' | 'super_built_up' | 'not_stated';

/** What an owner said when asked about taking part of a whole floor. None: not asked. */
export type PartAnswer = 'agrees' | 'refused';

/**
 * How a project's space answers a large ask (`data/catalog/space`). `part` is only a suggestion
 * to ask the owner: nobody has offered to split anything.
 */
export type SpaceFit =
  /** One unit of about the size asked. */
  | { kind: 'space' }
  | { kind: 'floors'; floors: number; sqft: number }
  | { kind: 'units'; units: number; sqft: number }
  | {
      kind: 'part';
      /** "5", "2 – 9": the floors it may be asked about. */
      floors: string;
      floorSqft: number;
      basis: FloorAreaBasis;
      /** The size the visitor asked for. */
      wantedSqft: number;
    }
  /** One unit, more than was asked. Units are never split. */
  | { kind: 'larger'; sqft: number };

export interface ProjectAmenity {
  /** Catalogue id, or null for a free-text "additional amenity". */
  amenityId: Id | null;
  /** In English: the icon and the amenity filters are worked out from it. */
  label: string;
  /** In the page's language, when it has been translated. */
  shown?: string;
  category: AmenityCategory;
  iconKey: string | null;
}

export interface NearbyPlace {
  id: Id;
  name: string;
  category: NearbyCategory;
  distanceKm: number;
  travelTimeMin: number | null;
  lat: number | null;
  lng: number | null;
  /** Set when the distance was routed along roads on map data, which has to be credited. */
  distanceSource: 'openstreetmap' | null;
  /** The day the distance was measured; null when it was not noted. */
  measuredOn: IsoDate | null;
}

export interface Faq {
  id: Id;
  /** null = general GIFT City FAQ. */
  projectId: Id | null;
  question: string;
  answer: string;
  sort: number;
}

export interface PaymentInstallment {
  id: Id;
  sort: number;
  milestone: string;
  percent: number;
  dueNote: string | null;
}

export interface PaymentPlan {
  id: Id;
  name: string;
  planType: PaymentPlanType;
  bookingAmountPct: number | null;
  notes: string | null;
  source: string | null;
  asOf: IsoDate | null;
  installments: PaymentInstallment[];
}

export interface Advisor {
  id: Id;
  name: string;
  phoneE164: string;
  whatsappE164: string;
  photoUrl: string | null;
}

// ---------------------------------------------------------------- projects

export interface BlockRef {
  id: Id;
  slug: string;
  name: string;
  zoneNo: number;
  blockNo: number;
}

export interface RegZoneInfo {
  regZone: RegZone;
  sezSubtype: SezSubtype | null;
  confidence: RegZoneConfidence;
}

/** A kind of unit a project has, for the one-line summary on cards. */
export interface UnitType {
  unitKind: UnitKind;
  bedrooms: number | null;
}

export type MonthlyOffer = Exclude<OfferMode, 'buy'>;

export interface MonthlyRange {
  minInr: number;
  maxInr: number;
}

/** Everything a card, list row or map pin needs. Open data only. */
export interface ProjectSummary {
  id: Id;
  slug: string;
  name: string;
  projectType: ProjectType;
  stage: Stage;
  developer: DeveloperRef;
  block: BlockRef;
  footprint: string | null;
  addressText: string | null;
  /** Distance to the nearest metro station listed for the project. */
  metroKm: number | null;
  /** The nearest well-known place, by road; null until the project is on the map. */
  landmark: { name: string; distanceKm: number } | null;
  lat: number | null;
  lng: number | null;
  regZone: RegZoneInfo;
  launchDate: IsoDate | null;
  possessionDate: IsoDate | null;
  totalUnits: number | null;
  /** Cached from configurations (sale prices only). null when price is on request. */
  priceMinInr: number | null;
  priceMaxInr: number | null;
  /** Derived from configurations. */
  offerModes: OfferMode[];
  /** Monthly rent and lease ranges across configurations. Absent: on request. */
  monthly: Partial<Record<MonthlyOffer, MonthlyRange>>;
  /** Distinct kinds of unit, one entry per bedroom count for homes. */
  unitTypes: UnitType[];
  /** Smallest and largest carpet area across all units. */
  areaMinSqft: number | null;
  areaMaxSqft: number | null;
  /** False when any of those areas is not stated to be carpet area. */
  areaIsCarpet: boolean;
  /** Lowest sale rate per sq ft across configurations (derived; null when on request). */
  ratePerSqftMinInr: number | null;
  /** Primary RERA registration number, shown on cards and the legal block. */
  reraRegistrationNo: string | null;
  heroImage: MediaItem | null;
  photoCount: number;
  /** A brochure exists. Its URL is gated. */
  hasBrochure: boolean;
  lastVerifiedAt: IsoDateTime | null;
  updatedAt: IsoDateTime;
  /** Meets every criterion of the certified stamp today (lib/rules/certified). */
  certified: boolean;
  /** The day the price or monthly amounts were entered or last saved. */
  priceAsOf: IsoDate | null;
  /** Only set when the list was queried with a commute destination. */
  journey?: Journey | null;
  /** Only set when the list was queried with something to match: how this project answers it. */
  match?: MatchPoint[];
}

/**
 * One thing a search asked for, as one project answers it. `met` null: the listing does not say
 * (a price on request, a home whose bedrooms are not listed).
 */
export type MatchPoint = { met: boolean | null } & (
  | { ask: 'offer'; offer: OfferMode }
  | { ask: 'bedrooms'; wanted: number[]; have: number[] }
  | { ask: 'kind'; wanted: UnitKind[]; have: UnitKind[] }
  | { ask: 'budget'; monthly: boolean; fromInr: number | null }
  | {
      ask: 'area';
      fromSqft: number | null;
      /** The least asked for, and the most any unit or one floor's units come to. */
      wantedSqft: number | null;
      largestSqft: number | null;
      floorSqft: number | null;
      /** Null: nothing here answers it. */
      fit: SpaceFit | null;
    }
  | { ask: 'handover'; wanted: Handover; have: Handover[] }
  | { ask: 'stage'; stage: Stage }
  | { ask: 'block'; block: string }
  | { ask: 'developer'; developer: string }
  | { ask: 'zone'; zone: RegZone }
  | { ask: 'possession'; date: IsoDate | null }
  | { ask: 'amenity'; name: string }
  | { ask: 'feature'; feature: Feature }
  | { ask: 'metro'; km: number | null; withinKm: number }
  | { ask: 'rera' }
  | { ask: 'photos' }
);

/** The open project page. Gated fields are not here. */
export interface ProjectDetail extends ProjectSummary {
  overview: string;
  highlights: string[];
  /** jsonb in the DB: titled groups of specification lines. */
  specifications: SpecificationGroup[];
  landAreaAcres: number | null;
  facts: ProjectFacts;
  reraRegistrations: ReraRegistrationOpen[];
  towers: Tower[];
  configurations: Configuration[];
  floorGroups: FloorGroup[];
  amenities: ProjectAmenity[];
  nearbyPlaces: NearbyPlace[];
  faqs: Faq[];
  /** Photos, plans, construction updates. Gated items have url = null. */
  media: MediaItem[];
  documents: ProjectDocument[];
  paymentPlans: PaymentPlan[];
  charges: ProjectCharge[];
  /** The advisor shown on the lead sheet. (No project-advisor link exists in the schema: mismatch.) */
  advisor: Advisor;
  seoTitle: string | null;
  seoDescription: string | null;
  regZoneEvidence: string | null;
  sources: ProjectSource[];
  criteria: CriterionResult[];
}

export interface SpecificationGroup {
  title: string;
  lines: string[];
}

// ---------------------------------------------------------------- OTP-gated data

/** Obtained from OtpService.verifyOtp. Sent with every gated call. */
export interface VerificationToken {
  value: string;
  phoneE164: string;
  expiresAt: IsoDateTime;
}

export interface ConfigurationAvailability {
  configurationId: Id;
  unitsTotal: number | null;
  unitsAvailable: number;
}

export interface TowerAvailability {
  towerId: Id;
  unitsAvailable: number;
}

/** Everything behind the OTP. Returned only by ProjectRepository.getUnlocked. */
export interface ProjectUnlocked {
  projectId: Id;
  priceSheetUrl: string | null;
  brochureUrl: string | null;
  configurationAvailability: ConfigurationAvailability[];
  towerAvailability: TowerAvailability[];
  /** Gated media and documents with real URLs. */
  media: MediaItem[];
  documents: ProjectDocument[];
}

// ---------------------------------------------------------------- unit inventory (GujRERA)

/** One unit as the developer's filing lists it. Behind the code. */
export interface InventoryUnit {
  block: string;
  number: string;
  /** The tower or wing written before the number, when there is one. */
  wing: string | null;
  /** "GF", "4", "12A"; null when the number does not say. */
  floor: string | null;
  unitKind: UnitKind;
  carpetSqft: number;
  /** Exclusive balcony and terrace area as filed; absent where none is. */
  balconySqft?: number | null;
  /** Null when the filing does not say. */
  booked: boolean | null;
}

export type BookingFilter = 'not_booked' | 'booked' | 'all';

/** Which units to count. Residential counts homes; Commercial counts offices and shops. */
export interface InventoryQuery {
  mode: Mode;
  status: BookingFilter;
  minSqft?: number;
  maxSqft?: number;
  /** Ground is 0. A unit whose number states no floor never matches a floor filter. */
  minFloor?: number;
  maxFloor?: number;
  projectSlug?: string;
  developerSlug?: string;
  blockSlug?: string;
  stage?: Stage;
  /** Due by the end of this year. */
  completionBy?: number;
}

/** When the figures are from. */
export interface FilingDates {
  /** The oldest filing behind them, when a project has more than one registration. */
  filedOn: IsoDate;
  checkedOn: IsoDate;
  /** Filed over a year ago: bookings may well have changed since. */
  old: boolean;
}

/** One project's counts for a query. Never a unit number. */
export interface InventoryRow extends FilingDates {
  project: ProjectSummary;
  total: number;
  booked: number;
  matching: number;
  matchingMinSqft: number;
  matchingMaxSqft: number;
}

export type InventoryUse = 'home' | 'office' | 'shop';

/** Units of one use in a range of carpet sizes. `maxSqft` is null for "and above". */
export interface SizeBandCount {
  use: InventoryUse;
  minSqft: number;
  maxSqft: number | null;
  total: number;
  notBooked: number;
}

export interface ProjectInventory extends FilingDates {
  total: number;
  booked: number;
  bands: SizeBandCount[];
}

/**
 * Figures for ten or more booked units, per sq ft of carpet area: the middle one, and the range
 * the middle half fell in. Never one unit's value.
 */
export interface RatePoint {
  units: number;
  midPerSqftInr: number;
  lowPerSqftInr: number;
  highPerSqftInr: number;
}

/** `period` is a year ("2025") or a quarter of one ("2025-3"). */
export interface PeriodRate extends RatePoint {
  period: string;
}

export interface SizeRate extends RatePoint {
  minSqft: number;
  maxSqft: number;
  /** The middle agreement value. */
  midTotalInr: number;
}

/** What one use's agreements show, by the date of each agreement. */
export interface UseSales {
  use: InventoryUse;
  booked: { quarter: string; units: number }[];
  /** Booked units the filing gives no usable date for. */
  undated: number;
  quarterly: PeriodRate[];
  yearly: PeriodRate[];
  sizes: SizeRate[];
  /** The two years the sizes are taken from. */
  sizeYears: [number, number] | null;
}

/** One registration's agreements, with the date of the filing they came from. */
export interface FiledFigures extends FilingDates {
  registrationNo: string;
  uses: UseSales[];
}

/** One tower or wing, or what of a block belongs to none. */
export interface InventoryBuilding {
  key: string;
  /** The wing's letter, or the block's name as filed. */
  name: string;
  /** `rest`: a block's units outside its towers. */
  kind: 'tower' | 'block' | 'rest';
  units: InventoryUnit[];
}

export interface UnitList extends FilingDates {
  buildings: InventoryBuilding[];
}

/** What the unit filters can offer on one side: only what some listed project has. */
export interface InventoryOptions {
  projects: { slug: string; name: string }[];
  developers: { slug: string; name: string }[];
  blocks: { slug: string; name: string }[];
  stages: Stage[];
  completionYears: number[];
}

// ---------------------------------------------------------------- blocks, home

export interface BlockSummary extends Block {
  /** Derived: published projects in this block for the requested mode. */
  projectCount: number;
  /** Derived and optional: shown only when there is enough data. */
  avgRatePerSqftInr: number | null;
  /** The middle of the block's published projects; null when none is on the map. */
  centre: LatLng | null;
}

export interface FeaturedSlot {
  id: Id;
  segment: Mode | 'both';
  sort: number;
  startsOn: IsoDate | null;
  endsOn: IsoDate | null;
  project: ProjectSummary;
}

// ---------------------------------------------------------------- commute

export type TravelMode = 'drive' | 'walk';

export interface Place extends LatLng {
  name: string;
}

/** A place visitors commute to, offered before they type. (Not in the DB schema: a mismatch.) */
export interface CommuteDestination extends Place {
  id: Id;
}

/** A place found by searching. */
export interface PlaceSuggestion extends Place {
  id: string;
  /** Street or area, to tell places of one name apart. */
  detail: string | null;
}

export interface CommuteQuery {
  to: Place;
  travelMode: TravelMode;
  /** Leave out to show travel times without filtering. */
  maxMinutes?: number;
}

/** By road, without live traffic. */
export interface Journey {
  minutes: number;
  distanceKm: number;
}

/** Choices for the filter sheet, derived from published projects in the mode. */
export interface FilterOptions {
  amenities: { id: Id; name: string }[];
  blocks: { slug: string; name: string }[];
  developers: { slug: string; name: string }[];
  possessionYears: number[];
  /** Only values that at least one project in the mode has, so no option can come up empty. */
  offerModes: OfferMode[];
  stages: Stage[];
  bedrooms: number[];
  unitKinds: UnitKind[];
  /** Features at least one project in the mode has. */
  features: Feature[];
  /** Handover conditions some project in the mode states. */
  handovers: Handover[];
  /** SEZ / DTA values present. Always empty in Residential mode. */
  zones: Exclude<RegZone, 'unknown'>[];
  hasSalePrices: boolean;
  /** Some unit in the mode has a monthly rent or lease amount. */
  hasMonthlyPrices: boolean;
}

// ---------------------------------------------------------------- search

export type SortKey = 'relevance' | 'newest' | 'price_asc' | 'price_desc' | 'possession';

export interface ProjectQuery {
  mode: Mode;
  offerMode?: OfferMode;
  text?: string;
  blockIds?: Id[];
  developerId?: Id;
  stages?: Stage[];
  /** Match configurations with these bedroom counts (residential). */
  bedrooms?: number[];
  unitKinds?: UnitKind[];
  priceMinInr?: number;
  priceMaxInr?: number;
  /** Commercial mode only; ignored in residential mode. */
  regZone?: Exclude<RegZone, 'unknown'>;
  /** Carpet area range; a project matches when any of its unit types falls inside. */
  areaMinSqft?: number;
  areaMaxSqft?: number;
  /** The size may be made up of units on one floor, not one unit alone. */
  areaAcrossFloor?: boolean;
  handover?: Handover;
  /** Possession on or before this date. Ready-to-move projects always match. */
  possessionBy?: IsoDate;
  /** Every listed amenity (catalogue id) must be present. */
  amenityIds?: Id[];
  /** Every listed feature (lib/match/features) must be present. */
  features?: Feature[];
  reraOnly?: boolean;
  withPhotos?: boolean;
  /** Straight distance to the nearest metro station listed for the project. */
  maxMetroKm?: number;
  commute?: CommuteQuery;
  sort?: SortKey;
  page?: number;
  pageSize?: number;
}

export interface Page<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
  /** A commute was asked for but travel times could not be had, so no time limit was applied. */
  journeysUnavailable?: boolean;
  /** Nothing matched everything: what comes nearest, best first. Never counted in `total`. */
  closest?: T[];
  /** The words searched for name nothing: `closest` was chosen without them. */
  textUnmatched?: boolean;
}

/** A popular search: a label plus the /listings URL params it applies. */
export interface PopularSearch {
  label: string;
  params: Record<string, string>;
}

export interface SearchSuggestion {
  kind: 'project' | 'developer' | 'block';
  label: string;
  sublabel: string | null;
  href: string;
}

// ---------------------------------------------------------------- leads

export interface ConsentRecord {
  purpose: ConsentPurpose;
  /** Version string of the consent copy that was shown (lib/config/consent.ts). */
  consentTextVersion: string;
  acceptedAt: IsoDateTime;
  pageUrl: string;
  /** The language the wording was shown in. */
  language: Language;
  /** The optional tick, only when it was just given or just taken back. */
  marketing?: 'granted' | 'withdrawn';
}

export interface Attribution {
  utmSource?: string;
  utmMedium?: string;
  utmCampaign?: string;
  utmContent?: string;
  landingUrl?: string;
  referrer?: string;
}

export interface EnquiryInput {
  token: VerificationToken;
  projectId: Id;
  /** Snapshot for the "My enquiries" list; the DB derives it from projectId. */
  projectSlug: string;
  projectName: string;
  configurationIds: Id[];
  /** Snapshot of the picked unit-type labels for "My enquiries" (the DB derives them). */
  configurationLabels: string[];
  kind: EnquiryKind;
  /** null for a download, where only the number is asked. */
  name: string | null;
  email: string | null;
  message: string | null;
  consent: ConsentRecord;
  attribution: Attribution;
}

export interface SiteVisitInput {
  token: VerificationToken;
  projectId: Id;
  projectSlug: string;
  projectName: string;
  /** Unit types the visitor wants to see. (site_visit has no such column yet: logged mismatch.) */
  configurationIds: Id[];
  configurationLabels: string[];
  name: string;
  email: string | null;
  /** Requested slot. */
  scheduledAt: IsoDateTime;
  notes: string | null;
  consent: ConsentRecord;
  attribution: Attribution;
}

export interface SavedEnquiry {
  id: Id;
  reference: string;
  /** Asked for before and still open: this is that request, and nothing new was stored. */
  already?: boolean;
}

/** A visitor's new time for a visit, or calling it off. */
export type VisitChange = { scheduledAt: IsoDateTime } | { cancel: true };

export interface EnquiryRecord {
  id: Id;
  /** Human reference shown to the visitor, e.g. "GL-4108". */
  reference: string;
  type: 'enquiry' | 'site_visit';
  projectId: Id;
  projectSlug: string;
  projectName: string;
  kind: EnquiryKind | null;
  status: EnquiryStatus | SiteVisitStatus;
  configurationLabels: string[];
  scheduledAt: IsoDateTime | null;
  createdAt: IsoDateTime;
}

/** A lead as the admin sees it. Personal data: only ever sent to a signed-in admin. */
export interface AdminLead {
  id: Id;
  /** "GL-1001" for a download, "SV-1001" for a visit. */
  reference: string;
  type: EnquiryRecord['type'];
  /** Null for a visit. */
  kind: EnquiryKind | null;
  /** Null for a download, where only the number is asked. */
  name: string | null;
  phone: string;
  email: string | null;
  /** A real one-time code reached this number. Never true while codes are in test mode. */
  phoneVerified: boolean;
  projectSlug: string;
  projectName: string;
  configurationLabel: string | null;
  /** A visitor's message, or notes on a visit. */
  note: string | null;
  scheduledAt: IsoDateTime | null;
  createdAt: IsoDateTime;
  followUp: FollowUp;
  crm: 'pending' | 'synced' | 'failed';
  /** The CRM's status, once the lead is in it. */
  status: EnquiryStatus | SiteVisitStatus;
  advisor: { name: string; phone: string | null } | null;
  /** Why the CRM refused it. */
  crmError: string | null;
  /** How ready this person looks (lib/lead-tier). Null once they opted out. */
  tier: Tier | null;
  tierPoints: number;
  tierReasons: string[];
  /** Projects they looked at in the last 30 days, where they accepted the browsing record. */
  looked: { name: string; views: number; seconds: number }[];
  /** Time on the site in those days; null without a record. */
  spentSeconds: number | null;
  /** The browser this request came from, to read its visits. */
  visitorId: string | null;
  attribution: Attribution;
  consents: {
    purpose: ConsentPurpose;
    version: string;
    acceptedAt: IsoDateTime;
    granted: boolean;
  }[];
  /** Opted out, or asked to be deleted: no call or message. */
  doNotContact: boolean;
}

export interface OtpChallenge {
  challengeId: Id;
  expiresAt: IsoDateTime;
  resendAfterSec: number;
}

export type VerifyOtpResult =
  | { ok: true; token: VerificationToken }
  | { ok: false; reason: 'wrong_code' | 'expired' | 'too_many_attempts' };

// ---------------------------------------------------------------- privacy requests

export type PrivacyKind =
  'access' | 'correction' | 'erasure' | 'withdraw' | 'nominee' | 'grievance';
export type PrivacyStatus = 'open' | 'done' | 'refused';

export interface PrivacyRequest {
  id: Id;
  /** "PR-1001". */
  reference: string;
  kind: PrivacyKind;
  details: string | null;
  status: PrivacyStatus;
  response: string | null;
  /** Asked with a real code. */
  phoneVerified: boolean;
  createdAt: IsoDateTime;
  dueAt: IsoDateTime;
  resolvedAt: IsoDateTime | null;
}

// ---------------------------------------------------------------- project updates

export type StageKey =
  | 'excavation'
  | 'plinth'
  | 'podium'
  | 'stilt'
  | 'slabs'
  | 'internal'
  | 'plumbing'
  | 'plaster'
  | 'sanitary'
  | 'staircases'
  | 'external'
  | 'terrace'
  | 'lifts'
  | 'installations';

/** One block as the developer's latest GujRERA filing states it. */
export interface BuildBlock {
  name: string;
  percent: number | null;
  floors: number | null;
  stages: { key: StageKey; percent: number }[];
}

export interface ConstructionReading {
  /** "Q-12": the filing the figures come from. */
  quarter: string | null;
  periodEndsOn: IsoDate | null;
  filedOn: IsoDate | null;
  percent: number | null;
  blocks: BuildBlock[];
  /** Overall percentage at earlier filings, oldest first; months as "2026-10". */
  history: { month: string; percent: number }[];
  /** The completion date the registration declares. */
  completionDate: IsoDate | null;
}

export interface AmountRange {
  minInr: number;
  maxInr: number;
}

export type UpdateData =
  | ({ kind: 'construction'; previousPercent: number | null } & ConstructionReading)
  | { kind: 'completion'; from: IsoDate | null; to: IsoDate }
  /** Sale price, monthly rent or monthly lease listed or changed. */
  | { kind: 'price' | 'rent' | 'lease'; from: AmountRange | null; to: AmountRange }
  | { kind: 'ready' }
  | { kind: 'note'; title: string; body: string };

export type UpdateKind = UpdateData['kind'];

export interface UpdatePhoto {
  url: string;
  width: number;
  height: number;
  /** Of the file as filed, so the same picture is never offered twice. */
  hash: string;
  caption: string | null;
}

export interface ProjectUpdate {
  id: Id;
  projectId: Id;
  data: UpdateData;
  photos: UpdatePhoto[];
  /** The day the figures are from. */
  asOf: IsoDate;
  publishedAt: IsoDateTime | null;
}

/** What a follower chooses to hear about. PIKORUA's notes reach everyone following. */
export type FollowTopic = 'construction' | 'price' | 'rent';

/** A headline on the news or rules page: whose it is, when, and the way to read it. */
export interface NewsItem {
  id: Id;
  part: 'news' | 'rules';
  source: 'ifsca' | 'pib' | 'giftcity' | 'propshort' | 'google';
  url: string;
  title: string;
  /** PropShort's own summary; empty for the rest. */
  summary: string;
  publisher: string;
  /** The source's day; null where it gives none. */
  publishedOn: IsoDate | null;
  /** The day we read it. */
  readOn: IsoDate;
}

/** Where an article's facts came from. */
export interface ArticleSource {
  title: string;
  publisher: string;
  url: string;
}

/** An article's picture: our own copy, with its credit and licence. */
export interface ArticleImage {
  url: string;
  width: number;
  height: number;
  alt: string;
  credit: string;
  licence: string;
  licenceUrl: string | null;
  /** Where it was taken from. */
  sourceUrl: string | null;
}

export interface ArticleCard {
  id: Id;
  slug: string;
  title: string;
  summary: string;
  image: ArticleImage | null;
  publishedOn: IsoDate;
  updatedOn: IsoDate;
}

export interface Article extends ArticleCard {
  body: string;
  sources: ArticleSource[];
  /** A model wrote the first draft; a person edited and published it. */
  aiDrafted: boolean;
}

/** A headline as the newsletter carries it: its publisher's words, date and link. */
export interface NewsletterStory {
  title: string;
  publisher: string;
  url: string;
  date: IsoDate;
}

/** What one issue of the newsletter holds. Everything in it is already on the site. */
export interface NewsletterContent {
  projects: { name: string; slug: string; developer: string; blockNo: number; zoneNo: number }[];
  articles: { title: string; summary: string; slug: string }[];
  events: {
    title: string;
    startsOn: IsoDate;
    endsOn: IsoDate;
    venue: string | null;
    url: string | null;
  }[];
  news: NewsletterStory[];
  rules: NewsletterStory[];
}

/** Where a sponsored banner may show. Never a project page or a form. */
export type AdPlace = 'news' | 'search' | 'guide';

export interface Advert {
  id: Id;
  /** Who pays for it, as shown beside "Sponsored". */
  advertiser: string;
  caption: string;
  url: string;
  alt: string;
  image: { url: string; width: number; height: number };
}
