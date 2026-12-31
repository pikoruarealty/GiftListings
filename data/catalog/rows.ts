import type {
  ReraArea,
  NearbyCategory,
  Advisor,
  ConstructionStatus,
  FeaturedSlot,
  FloorGroup,
  Id,
  IsoDate,
  IsoDateTime,
  LandUse,
  MediaItem,
  OfferMode,
  PartAnswer,
  PaymentPlan,
  ProjectCharge,
  ProjectDocument,
  ProjectSource,
  ProjectType,
  RegZone,
  RegZoneConfidence,
  SezSubtype,
  Stage,
  Translations,
  UnitKind,
} from '../types';

/** Row shapes of the catalogue. These mirror DB tables (camelCase), not read models. */

export interface ZoneRow {
  id: Id;
  zoneNo: number;
  name: string;
}
export interface BlockRow {
  id: Id;
  zoneId: Id;
  blockNo: number;
  name: string;
  landUse: LandUse;
  defaultRegZone: RegZone;
}
export interface DeveloperRow {
  id: Id;
  slug: string;
  name: string;
  logoUrl: string | null;
  about: string | null;
  website: string | null;
  translations?: Translations;
  /** The English name, kept beside a translated one so both can be searched. */
  nameEn?: string;
}
export interface ProjectRow {
  id: Id;
  slug: string;
  name: string;
  projectType: ProjectType;
  stage: Stage;
  developerId: Id;
  promoterEntityId: Id | null;
  blockId: Id;
  footprint: string | null;
  addressText: string | null;
  lat: number | null;
  lng: number | null;
  regZone: RegZone;
  sezSubtype: SezSubtype | null;
  regZoneConfidence: RegZoneConfidence;
  regZoneEvidence: string | null;
  launchDate: IsoDate | null;
  possessionDate: IsoDate | null;
  overview: string;
  highlights: string[];
  specifications: { title: string; lines: string[] }[];
  landAreaAcres: number | null;
  totalUnits: number | null;
  /** Absent in the sample files. */
  facts?: Record<string, string>;
  seoTitle: string | null;
  seoDescription: string | null;
  publishStatus: 'draft' | 'in_review' | 'published' | 'archived';
  lastVerifiedAt: IsoDateTime | null;
  /** Absent in the sample files and in copies published before they were kept. */
  sources?: ProjectSource[];
  /** Absent in the sample files and in copies published before charges existed. */
  charges?: ProjectCharge[];
  translations?: Translations;
  /** The English name, kept beside a translated one so both can be searched. */
  nameEn?: string;
  /** Why it may be published with no RERA registration. */
  reraExemption?: 'completed_building' | 'lease_only' | null;
  createdAt: IsoDateTime;
  updatedAt: IsoDateTime;
}
export interface ReraRow {
  id: Id;
  projectId: Id;
  registrationNo: string;
  phaseLabel: string | null;
  approvingAuthority: string | null;
  registeredOn: IsoDate | null;
  declaredCompletionDate: IsoDate | null;
  status: string | null;
  sourceUrl: string | null;
  lastSyncedAt: IsoDateTime | null;
}
export interface TowerRow {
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
export interface ConfigurationRow {
  id: Id;
  projectId: Id;
  towerId: Id | null;
  unitKind: UnitKind;
  label: string;
  bedrooms: number | null;
  carpetAreaSqft: number;
  carpetAreaMaxSqft: number | null;
  /** Absent in the sample files, which give carpet area. */
  areaBasis?: 'carpet' | 'not_stated';
  reraArea?: ReraArea | null;
  builtUpAreaSqft: number | null;
  superBuiltUpAreaSqft: number | null;
  offerModes: OfferMode[];
  priceMinInr: number | null;
  priceMaxInr: number | null;
  priceOnRequest: boolean;
  rentMinInr: number | null;
  rentMaxInr: number | null;
  ratePerSqftInr: number | null;
  unitsTotal: number | null;
  floorPlanMediaId: Id | null;
  sort: number;
}
export interface AmenityRow {
  id: Id;
  name: string;
  category: 'wellness' | 'sports' | 'social' | 'mobility' | 'security' | 'work' | 'other';
  iconKey: string | null;
}
export interface ProjectAmenityRow {
  projectId: Id;
  amenityId: Id | null;
  customLabel: string | null;
  /** Set only in a translated catalogue. */
  shownLabel?: string;
}
export interface NearbyRow {
  id: Id;
  projectId: Id;
  name: string;
  category: NearbyCategory;
  distanceKm: number;
  travelTimeMin: number | null;
  lat: number | null;
  lng: number | null;
  distanceSource: 'openstreetmap' | null;
  measuredOn?: IsoDate | null;
}
/** The owner's answer is the admin's and the matcher's: it is not sent with the open project. */
export type FloorGroupRow = FloorGroup & {
  partAnswer?: PartAnswer | null;
  /** The smallest part the owner agreed to. */
  partMinSqft?: number | null;
  partAnsweredOn?: IsoDate | null;
};
export interface FaqRow {
  id: Id;
  projectId: Id | null;
  question: string;
  answer: string;
  sort: number;
}
export type MediaRow = MediaItem; // seed rows carry the real url for every tier
export type DocumentRow = ProjectDocument;
export type PaymentPlanRow = Omit<PaymentPlan, 'installments'>;
export interface PaymentPlanProjectRow {
  planId: Id;
  projectId: Id;
}
export interface InstallmentRow {
  id: Id;
  planId: Id;
  sort: number;
  milestone: string;
  percent: number;
  dueNote: string | null;
}
export interface FeaturedSlotRow {
  id: Id;
  projectId: Id;
  segment: FeaturedSlot['segment'];
  sort: number;
  startsOn: IsoDate | null;
  endsOn: IsoDate | null;
}
export interface UnlockedSeed {
  projects: Record<
    Id,
    {
      configurationAvailability: Record<Id, number>;
      towerAvailability: Record<Id, number>;
    }
  >;
}
export type AdvisorRow = Advisor;
