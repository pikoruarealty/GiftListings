// MOCK-DATA: builds read models from seed rows. The real repositories replace it.
import { ADVISOR } from '@/lib/config/site';
import { isProjectInMode } from '@/lib/rules/mode';
import type {
  Advisor,
  Block,
  BlockRef,
  BlockSummary,
  Configuration,
  Mode,
  OfferMode,
  PaymentPlan,
  ProjectDetail,
  ProjectDocument,
  ProjectSummary,
  MediaItem,
} from '../types';
import { db, index } from './db';
import type { BlockRow, ConfigurationRow, ProjectRow } from './seed-types';

/** Slug for a block: "block-41-zone-4". */
export function blockSlug(row: BlockRow): string {
  const zone = index.zone.get(row.zoneId);
  return `block-${row.blockNo}-zone-${zone?.zoneNo ?? 0}`;
}

export function toBlock(row: BlockRow): Block {
  const zone = index.zone.get(row.zoneId);
  return {
    id: row.id,
    slug: blockSlug(row),
    zoneId: row.zoneId,
    zoneNo: zone?.zoneNo ?? 0,
    blockNo: row.blockNo,
    name: row.name,
    landUse: row.landUse,
    defaultRegZone: row.defaultRegZone,
    mapGeometry: row.mapGeometry,
  };
}

export function toBlockRef(row: BlockRow): BlockRef {
  const b = toBlock(row);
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

export function configsOf(projectId: string): ConfigurationRow[] {
  return db.configurations.filter((c) => c.projectId === projectId).sort((a, b) => a.sort - b.sort);
}

export function toConfiguration(c: ConfigurationRow): Configuration {
  // `unitsAvailable` is intentionally not copied: it is OTP-gated.
  return {
    id: c.id,
    projectId: c.projectId,
    towerId: c.towerId,
    unitKind: c.unitKind,
    label: c.label,
    bedrooms: c.bedrooms,
    carpetAreaSqft: c.carpetAreaSqft,
    builtUpAreaSqft: c.builtUpAreaSqft,
    superBuiltUpAreaSqft: c.superBuiltUpAreaSqft,
    offerModes: c.offerModes,
    priceMinInr: c.priceOnRequest ? null : c.priceMinInr,
    priceMaxInr: c.priceOnRequest ? null : c.priceMaxInr,
    priceOnRequest: c.priceOnRequest,
    rentMinInr: c.rentMinInr,
    rentMaxInr: c.rentMaxInr,
    ratePerSqftInr: c.priceOnRequest ? null : c.ratePerSqftInr,
    unitsTotal: c.unitsTotal,
    floorPlanMediaId: c.floorPlanMediaId,
    sort: c.sort,
  };
}

/** Gated media keep their row but lose the URL unless the caller is verified. */
export function toMedia(m: (typeof db.media)[number], verified: boolean): MediaItem {
  const locked = m.accessTier === 'otp' && !verified;
  return { ...m, url: locked ? null : m.url };
}

export function toDocument(d: (typeof db.documents)[number], verified: boolean): ProjectDocument {
  const locked = d.accessTier === 'otp' && !verified;
  return { ...d, url: locked ? null : d.url };
}

export function openMediaOf(projectId: string): MediaItem[] {
  return db.media
    .filter((m) => m.projectId === projectId)
    .sort((a, b) => a.sort - b.sort)
    .map((m) => toMedia(m, false));
}

export function toSummary(p: ProjectRow): ProjectSummary {
  const block = index.block.get(p.blockId)!;
  const developer = index.developer.get(p.developerId)!;
  const configs = configsOf(p.id);
  const priced = configs.filter(
    (c) =>
      c.offerModes.includes('buy') &&
      !c.priceOnRequest &&
      c.priceMinInr != null &&
      c.priceMaxInr != null,
  );
  const modes = new Set<OfferMode>();
  configs.forEach((c) => c.offerModes.forEach((m) => modes.add(m)));
  const photos = openMediaOf(p.id).filter((m) => m.kind === 'photo');
  const rera = db.rera.find((r) => r.projectId === p.id);

  return {
    id: p.id,
    slug: p.slug,
    name: p.name,
    projectType: p.projectType,
    stage: p.stage,
    developer: { id: developer.id, slug: developer.slug, name: developer.name },
    block: toBlockRef(block),
    footprint: p.footprint,
    addressText: p.addressText,
    lat: p.lat,
    lng: p.lng,
    regZone: { regZone: p.regZone, sezSubtype: p.sezSubtype, confidence: p.regZoneConfidence },
    launchDate: p.launchDate,
    possessionDate: p.possessionDate,
    totalUnits: p.totalUnits,
    priceMinInr: priced.length ? Math.min(...priced.map((c) => c.priceMinInr!)) : null,
    priceMaxInr: priced.length ? Math.max(...priced.map((c) => c.priceMaxInr!)) : null,
    offerModes: [...modes],
    monthly: monthlyRanges(configs),
    configurationLabels: configs.map((c) => c.label),
    areaMinSqft: configs.length ? Math.min(...configs.map((c) => c.carpetAreaSqft)) : null,
    areaMaxSqft: configs.length ? Math.max(...configs.map((c) => c.carpetAreaSqft)) : null,
    unitPreview: configs.slice(0, 3).map((c) => ({
      label: c.label,
      carpetAreaSqft: c.carpetAreaSqft,
      priceOnRequest: c.priceOnRequest || !c.offerModes.includes('buy'),
      priceMinInr: c.priceOnRequest || !c.offerModes.includes('buy') ? null : c.priceMinInr,
      priceMaxInr: c.priceOnRequest || !c.offerModes.includes('buy') ? null : c.priceMaxInr,
    })),
    ratePerSqftMinInr: priced.some((c) => c.ratePerSqftInr)
      ? Math.min(...priced.filter((c) => c.ratePerSqftInr).map((c) => c.ratePerSqftInr!))
      : null,
    reraRegistrationNo: rera?.registrationNo ?? null,
    heroImage: photos[0] ?? null,
    photoCount: photos.length,
    hasBrochure: db.media.some((m) => m.projectId === p.id && m.kind === 'brochure'),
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

export function toDetail(p: ProjectRow): ProjectDetail {
  const summary = toSummary(p);
  const amenities = db.projectAmenities
    .filter((a) => a.projectId === p.id)
    .map((a) => {
      if (a.amenityId) {
        const am = index.amenity.get(a.amenityId)!;
        return { amenityId: am.id, label: am.name, category: am.category, iconKey: am.iconKey };
      }
      return {
        amenityId: null,
        label: a.customLabel ?? '',
        category: 'other' as const,
        iconKey: null,
      };
    });

  const plans: PaymentPlan[] = db.paymentPlanProjects
    .filter((j) => j.projectId === p.id)
    .map((j) => db.paymentPlans.find((pl) => pl.id === j.planId))
    .filter((pl): pl is NonNullable<typeof pl> => !!pl)
    .map((pl) => ({
      ...pl,
      installments: db.installments
        .filter((i) => i.planId === pl.id)
        .sort((a, b) => a.sort - b.sort),
    }));

  return {
    ...summary,
    overview: p.overview,
    highlights: p.highlights,
    specifications: p.specifications,
    landAreaAcres: p.landAreaAcres,
    reraRegistrations: db.rera.filter((r) => r.projectId === p.id),
    towers: db.towers.filter((t) => t.projectId === p.id).sort((a, b) => a.sort - b.sort),
    configurations: configsOf(p.id).map(toConfiguration),
    amenities,
    nearbyPlaces: db.nearby
      .filter((n) => n.projectId === p.id)
      .sort((a, b) => a.distanceKm - b.distanceKm),
    faqs: db.faqs.filter((f) => f.projectId === p.id).sort((a, b) => a.sort - b.sort),
    media: openMediaOf(p.id),
    documents: db.documents.filter((d) => d.projectId === p.id).map((d) => toDocument(d, false)),
    paymentPlans: plans,
    advisor: toAdvisor(),
    seoTitle: p.seoTitle,
    seoDescription: p.seoDescription,
    regZoneEvidence: p.regZoneEvidence,
  };
}

export function projectsInMode(mode: Mode): ProjectRow[] {
  return db.projects.filter((p) => isProjectInMode(p.projectType, mode));
}

export function toBlockSummary(row: BlockRow, mode: Mode): BlockSummary {
  const inBlock = projectsInMode(mode).filter((p) => p.blockId === row.id);
  const rates = inBlock.flatMap((p) =>
    configsOf(p.id)
      .filter((c) => c.offerModes.includes('buy') && !c.priceOnRequest && c.ratePerSqftInr)
      .map((c) => c.ratePerSqftInr!),
  );
  return {
    ...toBlock(row),
    projectCount: inBlock.length,
    avgRatePerSqftInr: rates.length
      ? Math.round(rates.reduce((a, b) => a + b, 0) / rates.length / 50) * 50
      : null,
  };
}
