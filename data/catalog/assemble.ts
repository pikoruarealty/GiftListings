/** Builds the UI's read models from catalogue rows. */
import { ADVISOR } from '@/lib/config/site';
import { todayInIndia } from '@/lib/dates';
import { unitTypesOf } from '@/lib/project';
import { certification, certificationFacts, isCertified } from '@/lib/rules/certified';
import { isProjectInMode, projectPageMode } from '@/lib/rules/mode';
import { asOf, projectSources } from '@/lib/rules/sources';
import { MODE_UNIT_KINDS } from '@/lib/search-options';
import type {
  Advisor,
  Block,
  BlockRef,
  BlockSummary,
  Configuration,
  FloorGroup,
  Mode,
  OfferMode,
  PaymentPlan,
  ProjectDetail,
  ProjectDocument,
  ProjectSummary,
  MediaItem,
} from '../types';
import type { Catalog } from './catalog';
import type {
  BlockRow,
  ConfigurationRow,
  DocumentRow,
  FloorGroupRow,
  MediaRow,
  ProjectRow,
} from './rows';

/** Slug for a block: "block-41-zone-4". */
export function blockSlug(c: Catalog, row: BlockRow): string {
  const zone = c.index.zone.get(row.zoneId);
  return `block-${row.blockNo}-zone-${zone?.zoneNo ?? 0}`;
}

export function toBlock(c: Catalog, row: BlockRow): Block {
  const zone = c.index.zone.get(row.zoneId);
  return {
    id: row.id,
    slug: blockSlug(c, row),
    zoneId: row.zoneId,
    zoneNo: zone?.zoneNo ?? 0,
    blockNo: row.blockNo,
    name: row.name,
    landUse: row.landUse,
    defaultRegZone: row.defaultRegZone,
  };
}

export function toBlockRef(c: Catalog, row: BlockRow): BlockRef {
  const b = toBlock(c, row);
  return { id: b.id, slug: b.slug, name: b.name, zoneNo: b.zoneNo, blockNo: b.blockNo };
}

function monthlyRanges(configs: ConfigurationRow[]): ProjectSummary['monthly'] {
  const out: ProjectSummary['monthly'] = {};
  for (const offer of ['rent', 'lease'] as const) {
    const priced = configs.filter((c) => c.offerModes.includes(offer) && c.rentMinInr != null);
    if (priced.length) {
      out[offer] = {
        minInr: Math.min(...priced.map((c) => c.rentMinInr!)),
        maxInr: Math.max(...priced.map((c) => c.rentMaxInr!)),
      };
    }
  }
  return out;
}

/**
 * A project's unit types. With a mode, only the ones that belong to that side: a mixed
 * project's offices never count towards what Residential shows, nor its homes in Commercial.
 */
export function configsOf(c: Catalog, projectId: string, mode?: Mode): ConfigurationRow[] {
  return c.configurations
    .filter(
      (u) => u.projectId === projectId && (!mode || MODE_UNIT_KINDS[mode].includes(u.unitKind)),
    )
    .sort((a, b) => a.sort - b.sort);
}

/** The owner's answer about taking part of a floor stays on the server. */
function toFloorGroup(f: FloorGroupRow): FloorGroup {
  const { partAnswer, partMinSqft, partAnsweredOn, floorSqft, floorAreaBasis, reraArea, ...rest } =
    f;
  void partAnswer;
  void partMinSqft;
  void partAnsweredOn;
  const open = reraArea ? { ...rest, reraArea } : rest;
  // Only where a document gave the floor's size.
  return floorSqft ? { ...open, floorSqft, floorAreaBasis } : open;
}

export function toConfiguration(u: ConfigurationRow): Configuration {
  // `unitsAvailable` is intentionally not copied: it is OTP-gated.
  return {
    id: u.id,
    projectId: u.projectId,
    towerId: u.towerId,
    unitKind: u.unitKind,
    label: u.label,
    bedrooms: u.bedrooms,
    carpetAreaSqft: u.carpetAreaSqft,
    carpetAreaMaxSqft: u.carpetAreaMaxSqft,
    areaIsCarpet: u.areaBasis !== 'not_stated',
    ...(u.reraArea ? { reraArea: u.reraArea } : {}),
    builtUpAreaSqft: u.builtUpAreaSqft,
    superBuiltUpAreaSqft: u.superBuiltUpAreaSqft,
    offerModes: u.offerModes,
    priceMinInr: u.priceOnRequest ? null : u.priceMinInr,
    priceMaxInr: u.priceOnRequest ? null : u.priceMaxInr,
    priceOnRequest: u.priceOnRequest,
    rentMinInr: u.rentMinInr,
    rentMaxInr: u.rentMaxInr,
    ratePerSqftInr: u.priceOnRequest ? null : u.ratePerSqftInr,
    unitsTotal: u.unitsTotal,
    floorPlanMediaId: u.floorPlanMediaId,
    sort: u.sort,
  };
}

/** Gated media keep their row but lose the URL unless the caller is verified. */
export function toMedia(m: MediaRow, verified: boolean): MediaItem {
  const locked = m.accessTier === 'otp' && !verified;
  return { ...m, url: locked ? null : m.url };
}

export function toDocument(d: DocumentRow, verified: boolean): ProjectDocument {
  const locked = d.accessTier === 'otp' && !verified;
  return { ...d, url: locked ? null : d.url };
}

export function openMediaOf(c: Catalog, projectId: string): MediaItem[] {
  return c.media
    .filter((m) => m.projectId === projectId)
    .sort((a, b) => a.sort - b.sort)
    .map((m) => toMedia(m, false));
}

const landmarkOf = (c: Catalog, projectId: string) => {
  const found = c.nearby.find((n) => n.projectId === projectId && n.category === 'landmark');
  return found ? { name: found.name, distanceKm: found.distanceKm } : null;
};

const sourcesOf = (c: Catalog, p: ProjectRow) =>
  projectSources(
    p.sources ?? [],
    c.rera.filter((r) => r.projectId === p.id),
    // A developer is named as a source, but the address of their website stays with us.
  ).map((s) => (s.kind === 'developer' ? { ...s, url: null } : s));

const priceAsOf = (c: Catalog, p: ProjectRow) => asOf(sourcesOf(c, p), 'price');

/** The stamp is for the whole project: every unit type, whichever side is being shown. */
const criteriaOf = (c: Catalog, p: ProjectRow) =>
  certification(
    certificationFacts(
      p,
      c.rera.filter((r) => r.projectId === p.id),
      configsOf(c, p.id),
      c.media.filter((m) => m.projectId === p.id),
      priceAsOf(c, p),
    ),
    todayInIndia(),
  );

/**
 * A project's card figures, worked out from the units of one side. Callers without a side (saved
 * lists, developer pages) get the side the project's own page opens in; 'all' is the whole project.
 */
export function toSummary(
  c: Catalog,
  p: ProjectRow,
  mode: Mode | 'all' = projectPageMode(p.projectType),
): ProjectSummary {
  const block = c.index.block.get(p.blockId)!;
  const developer = c.index.developer.get(p.developerId)!;
  const configs = configsOf(c, p.id, mode === 'all' ? undefined : mode);
  const priced = configs.filter(
    (u) =>
      u.offerModes.includes('buy') &&
      !u.priceOnRequest &&
      u.priceMinInr != null &&
      u.priceMaxInr != null,
  );
  const modes = new Set<OfferMode>();
  configs.forEach((u) => u.offerModes.forEach((m) => modes.add(m)));
  const photos = openMediaOf(c, p.id).filter((m) => m.kind === 'photo');
  const rera = c.rera.find((r) => r.projectId === p.id);
  const metroKm = c.nearby
    .filter((n) => n.projectId === p.id && n.category === 'metro')
    .map((n) => n.distanceKm);

  return {
    id: p.id,
    slug: p.slug,
    name: p.name,
    projectType: p.projectType,
    stage: p.stage,
    developer: { id: developer.id, slug: developer.slug, name: developer.name },
    block: toBlockRef(c, block),
    footprint: p.footprint,
    addressText: p.addressText,
    metroKm: metroKm.length ? Math.min(...metroKm) : null,
    landmark: landmarkOf(c, p.id),
    lat: p.lat,
    lng: p.lng,
    regZone: { regZone: p.regZone, sezSubtype: p.sezSubtype, confidence: p.regZoneConfidence },
    launchDate: p.launchDate,
    possessionDate: p.possessionDate,
    totalUnits: p.totalUnits,
    priceMinInr: priced.length ? Math.min(...priced.map((u) => u.priceMinInr!)) : null,
    priceMaxInr: priced.length ? Math.max(...priced.map((u) => u.priceMaxInr!)) : null,
    offerModes: [...modes],
    monthly: monthlyRanges(configs),
    unitTypes: unitTypesOf(configs),
    areaMinSqft: configs.length ? Math.min(...configs.map((u) => u.carpetAreaSqft)) : null,
    areaMaxSqft: configs.length
      ? Math.max(...configs.map((u) => u.carpetAreaMaxSqft ?? u.carpetAreaSqft))
      : null,
    areaIsCarpet: configs.every((u) => u.areaBasis !== 'not_stated'),
    ratePerSqftMinInr: priced.some((u) => u.ratePerSqftInr)
      ? Math.min(...priced.filter((u) => u.ratePerSqftInr).map((u) => u.ratePerSqftInr!))
      : null,
    reraRegistrationNo: rera?.registrationNo ?? null,
    heroImage: photos[0] ?? null,
    photoCount: photos.length,
    hasBrochure: c.media.some((m) => m.projectId === p.id && m.kind === 'brochure'),
    certified: isCertified(criteriaOf(c, p)),
    priceAsOf: priceAsOf(c, p),
    lastVerifiedAt: p.lastVerifiedAt,
    updatedAt: p.updatedAt,
  };
}

export function toAdvisor(): Advisor {
  return {
    id: ADVISOR.id,
    name: ADVISOR.name,
    phoneE164: ADVISOR.phoneE164,
    whatsappE164: ADVISOR.whatsappE164,
    photoUrl: ADVISOR.photoUrl,
  };
}

export function toDetail(c: Catalog, p: ProjectRow): ProjectDetail {
  const summary = toSummary(c, p, 'all');
  const amenities = c.projectAmenities
    .filter((a) => a.projectId === p.id)
    .map((a) => {
      if (a.amenityId) {
        const am = c.index.amenity.get(a.amenityId)!;
        return {
          amenityId: am.id,
          label: am.name,
          shown: a.shownLabel,
          category: am.category,
          iconKey: am.iconKey,
        };
      }
      return {
        amenityId: null,
        label: a.customLabel ?? '',
        shown: a.shownLabel,
        category: 'other' as const,
        iconKey: null,
      };
    });

  const plans: PaymentPlan[] = c.paymentPlanProjects
    .filter((j) => j.projectId === p.id)
    .map((j) => c.paymentPlans.find((pl) => pl.id === j.planId))
    .filter((pl): pl is NonNullable<typeof pl> => !!pl)
    .map((pl) => ({
      ...pl,
      installments: c.installments
        .filter((i) => i.planId === pl.id)
        .sort((a, b) => a.sort - b.sort),
    }));

  return {
    ...summary,
    overview: p.overview,
    highlights: p.highlights,
    specifications: p.specifications,
    landAreaAcres: p.landAreaAcres,
    facts: p.facts ?? {},
    reraRegistrations: c.rera.filter((r) => r.projectId === p.id),
    towers: c.towers.filter((t) => t.projectId === p.id).sort((a, b) => a.sort - b.sort),
    configurations: configsOf(c, p.id).map(toConfiguration),
    floorGroups: c.floorGroups
      .filter((f) => f.projectId === p.id)
      .sort((a, b) => a.sort - b.sort)
      .map(toFloorGroup),
    amenities,
    nearbyPlaces: c.nearby
      .filter((n) => n.projectId === p.id)
      .sort((a, b) => a.distanceKm - b.distanceKm)
      .map((n) => ({ ...n, measuredOn: n.measuredOn ?? null })),
    faqs: c.faqs.filter((f) => f.projectId === p.id).sort((a, b) => a.sort - b.sort),
    media: openMediaOf(c, p.id),
    documents: c.documents.filter((d) => d.projectId === p.id).map((d) => toDocument(d, false)),
    paymentPlans: plans,
    charges: p.charges ?? [],
    advisor: toAdvisor(),
    seoTitle: p.seoTitle,
    seoDescription: p.seoDescription,
    regZoneEvidence: p.regZoneEvidence,
    sources: sourcesOf(c, p),
    criteria: criteriaOf(c, p),
  };
}

/** Projects of a matching type with units for this side (or with no units listed yet). */
export function projectsInMode(c: Catalog, mode: Mode): ProjectRow[] {
  return c.projects.filter(
    (p) =>
      isProjectInMode(p.projectType, mode) &&
      (configsOf(c, p.id, mode).length > 0 || configsOf(c, p.id).length === 0),
  );
}

export function toBlockSummary(c: Catalog, row: BlockRow, mode: Mode): BlockSummary {
  const inBlock = projectsInMode(c, mode).filter((p) => p.blockId === row.id);
  const rates = inBlock.flatMap((p) =>
    configsOf(c, p.id, mode)
      .filter((u) => u.offerModes.includes('buy') && !u.priceOnRequest && u.ratePerSqftInr)
      .map((u) => u.ratePerSqftInr!),
  );
  // Every project in the block, whatever the side, so a block does not move between the two.
  const placed = c.projects.filter((p) => p.blockId === row.id && p.lat != null && p.lng != null);
  const mean = (values: number[]) => values.reduce((a, b) => a + b, 0) / values.length;
  return {
    ...toBlock(c, row),
    centre: placed.length
      ? { lat: mean(placed.map((p) => p.lat!)), lng: mean(placed.map((p) => p.lng!)) }
      : null,
    projectCount: inBlock.length,
    avgRatePerSqftInr: rates.length
      ? Math.round(rates.reduce((a, b) => a + b, 0) / rates.length / 50) * 50
      : null,
  };
}
