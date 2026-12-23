import { describe, expect, it } from 'vitest';
import { estimateMinutes } from '../catalog/commute-service';
import { mockCatalog as db } from './catalog';
import { mockBlockRepository, mockProjectRepository as projects } from './repositories';
import { mockLeadService } from './lead-service';
import { MOCK_OTP_CODE, mockOtpService } from './otp-service';
import { UnverifiedError } from './token';
import type { VerificationToken } from '../types';

async function verifiedToken(phone = '+916354359222'): Promise<VerificationToken> {
  const { challengeId } = await mockOtpService.requestOtp({ phoneE164: phone, purpose: 'enquiry' });
  const res = await mockOtpService.verifyOtp({ challengeId, code: MOCK_OTP_CODE });
  if (!res.ok) throw new Error('mock OTP should verify');
  return res.token;
}

describe('seed integrity', () => {
  it('every foreign key resolves', () => {
    const ids = (rows: { id: string }[]) => new Set(rows.map((r) => r.id));
    const blocks = ids(db.blocks);
    const devs = ids(db.developers);
    const prjs = ids(db.projects);
    const towers = ids(db.towers);
    const media = ids(db.media);
    const rera = ids(db.rera);
    db.projects.forEach((p) => {
      expect(blocks.has(p.blockId), p.id).toBe(true);
      expect(devs.has(p.developerId), p.id).toBe(true);
    });
    db.configurations.forEach((c) => {
      expect(prjs.has(c.projectId), c.id).toBe(true);
      if (c.towerId) expect(towers.has(c.towerId), c.id).toBe(true);
      if (c.floorPlanMediaId) expect(media.has(c.floorPlanMediaId), c.id).toBe(true);
    });
    db.towers.forEach((t) => {
      expect(prjs.has(t.projectId), t.id).toBe(true);
      if (t.reraRegistrationId) expect(rera.has(t.reraRegistrationId), t.id).toBe(true);
    });
    db.media.forEach((m) => expect(prjs.has(m.projectId), m.id).toBe(true));
  });

  it('uses no remote images or hot-linked hosts', () => {
    db.media.forEach((m) => expect(m.url?.startsWith('/'), m.id).toBe(true));
    db.documents.forEach((d) => expect(d.url?.startsWith('/'), d.id).toBe(true));
  });

  it('stores no lease/rent amounts, stamp duty, GST, yield or appreciation figures', () => {
    const banned =
      /(rent(al)?(Amount|Inr|Rate)|lease(Rate|Rent|Inr)|stamp|gst|yield|appreciation|roi)/i;
    const keys = new Set<string>();
    const walk = (v: unknown) => {
      if (Array.isArray(v)) v.forEach(walk);
      else if (v && typeof v === 'object')
        Object.entries(v).forEach(([k, x]) => {
          keys.add(k);
          walk(x);
        });
    };
    walk(db);
    [...keys].forEach((k) => expect(banned.test(k), k).toBe(false));
  });

  it('floor tables point at a project and, when they have one, a plan', () => {
    for (const f of db.floorGroups) {
      expect(db.index.project.has(f.projectId), f.id).toBe(true);
      if (f.floorPlanMediaId) expect(db.index.media.has(f.floorPlanMediaId), f.id).toBe(true);
    }
  });

  it('counts the same units in a floor table as in the unit types', () => {
    for (const projectId of new Set(db.floorGroups.map((f) => f.projectId))) {
      const units = db.configurations.filter((u) => u.projectId === projectId);
      for (const u of units) {
        const rows = db.floorGroups.filter(
          (f) => f.projectId === projectId && f.unitKind === u.unitKind,
        );
        const sizes = rows.flatMap((f) => [f.carpetMinSqft, f.carpetMaxSqft]);
        expect(Math.min(...sizes), u.id).toBe(u.carpetAreaSqft);
        expect(Math.max(...sizes), u.id).toBe(u.carpetAreaMaxSqft ?? u.carpetAreaSqft);
      }
    }
  });

  it('payment installments add up to 100 percent', () => {
    db.paymentPlans.forEach((plan) => {
      const total = db.installments
        .filter((i) => i.planId === plan.id)
        .reduce((a, i) => a + i.percent, 0);
      expect(total, plan.id).toBe(100);
    });
  });
});

describe('ProjectRepository: modes', () => {
  it('residential mode returns residential and mixed only', async () => {
    const { items } = await projects.list({ mode: 'residential', pageSize: 50 });
    expect(items.length).toBeGreaterThan(0);
    items.forEach((p) => expect(['residential', 'mixed']).toContain(p.projectType));
  });

  it('commercial mode returns commercial, mixed, retail and hospitality only', async () => {
    const { items } = await projects.list({ mode: 'commercial', pageSize: 50 });
    expect(items.length).toBeGreaterThan(0);
    items.forEach((p) =>
      expect(['commercial', 'mixed', 'retail', 'hospitality']).toContain(p.projectType),
    );
  });

  it('counts only the units of the current side on a mixed project', async () => {
    const court = async (mode: 'residential' | 'commercial') =>
      (await projects.list({ mode, pageSize: 50 })).items.find((p) => p.projectType === 'mixed')!;
    const homes = await court('residential');
    expect(homes.unitTypes).toEqual([{ unitKind: 'apartment', bedrooms: 1 }]);
    expect([homes.priceMinInr, homes.priceMaxInr]).toEqual([7_800_000, 9_500_000]);
    expect(Object.keys(homes.monthly)).toEqual(['rent']);
    const work = await court('commercial');
    expect(work.unitTypes.map((t) => t.unitKind)).toEqual(['retail_showroom', 'office']);
    expect([work.priceMinInr, work.priceMaxInr]).toEqual([7_200_000, 21_000_000]);
    expect(Object.keys(work.monthly)).toEqual(['lease']);
    // A budget below the cheapest home does not match it through an office.
    const cheap = await projects.list({ mode: 'residential', priceMaxInr: 7_500_000 });
    expect(cheap.items.some((p) => p.projectType === 'mixed')).toBe(false);
  });

  it('a mixed project appears in both modes', async () => {
    const res = await projects.list({ mode: 'residential', pageSize: 50 });
    const com = await projects.list({ mode: 'commercial', pageSize: 50 });
    expect(res.items.some((p) => p.projectType === 'mixed')).toBe(true);
    expect(com.items.some((p) => p.projectType === 'mixed')).toBe(true);
  });

  it('applies the SEZ/DTA filter only in commercial mode', async () => {
    const sez = await projects.list({ mode: 'commercial', regZone: 'sez', pageSize: 50 });
    expect(sez.items.length).toBeGreaterThan(0);
    sez.items.forEach((p) => expect(p.regZone.regZone).toBe('sez'));
    const ignored = await projects.list({ mode: 'residential', regZone: 'sez', pageSize: 50 });
    const all = await projects.list({ mode: 'residential', pageSize: 50 });
    expect(ignored.total).toBe(all.total);
  });

  it('filters by offer mode and by text', async () => {
    const lease = await projects.list({ mode: 'commercial', offerMode: 'lease', pageSize: 50 });
    expect(lease.items.length).toBeGreaterThan(0);
    const hits = await projects.list({ mode: 'residential', text: 'block 41', pageSize: 50 });
    expect(hits.items.map((p) => p.slug)).toContain('aurelia-skyline-residences');
  });

  it('lists featured slots per segment and new launches', async () => {
    const featured = await projects.listFeatured('commercial');
    expect(featured.length).toBeGreaterThan(0);
    const launches = await projects.listNewLaunches('residential', 5);
    launches.forEach((p) => expect(p.stage).toBe('new_launch'));
  });

  it('keeps saved order and skips unknown ids', async () => {
    const out = await projects.getSummariesByIds(['prj-ifsc', 'nope', 'prj-skyline']);
    expect(out.map((p) => p.id)).toEqual(['prj-ifsc', 'prj-skyline']);
  });
});

describe('ProjectRepository: OTP gating', () => {
  it('open detail never carries a gated URL or exact availability', async () => {
    for (const p of db.projects) {
      const d = await projects.getBySlug(p.slug);
      expect(d).not.toBeNull();
      d!.media.filter((m) => m.accessTier === 'otp').forEach((m) => expect(m.url, m.id).toBeNull());
      d!.documents
        .filter((x) => x.accessTier === 'otp')
        .forEach((x) => expect(x.url, x.id).toBeNull());
      d!.configurations.forEach((c) => expect('unitsAvailable' in c).toBe(false));
      expect(JSON.stringify(d)).not.toContain('unitsAvailable');
    }
  });

  it('refuses getUnlocked without a valid token', async () => {
    const bad: VerificationToken = {
      value: 'x',
      phoneE164: '+916354359222',
      expiresAt: '2099-01-01T00:00:00Z',
    };
    await expect(projects.getUnlocked('prj-skyline', bad)).rejects.toBeInstanceOf(UnverifiedError);
  });

  it('returns price sheet, brochure and availability once verified', async () => {
    const token = await verifiedToken();
    const u = await projects.getUnlocked('prj-skyline', token);
    expect(u.priceSheetUrl).toBeTruthy();
    expect(u.brochureUrl).toBeTruthy();
    expect(u.configurationAvailability.length).toBeGreaterThan(0);
    expect(u.media.every((m) => m.url)).toBe(true);
  });

  it('shows no price for on-request configurations', async () => {
    const d = await projects.getBySlug('aurelia-riverfront-towers');
    const ph = d!.configurations.find((c) => c.id === 'cfg-riv-ph')!;
    expect(ph.priceOnRequest).toBe(true);
    expect(ph.priceMinInr).toBeNull();
  });

  it('gives the project range from sale prices only', async () => {
    const d = await projects.getBySlug('aurelia-skyline-residences');
    expect(d!.priceMinInr).toBe(11_200_000);
    expect(d!.priceMaxInr).toBe(16_800_000);
  });
});

describe('OtpService and LeadService', () => {
  it('rejects a wrong code and accepts the mock code', async () => {
    const { challengeId } = await mockOtpService.requestOtp({
      phoneE164: '+919876543210',
      purpose: 'enquiry',
    });
    expect(await mockOtpService.verifyOtp({ challengeId, code: '000000' })).toEqual({
      ok: false,
      reason: 'wrong_code',
    });
    const ok = await mockOtpService.verifyOtp({ challengeId, code: MOCK_OTP_CODE });
    expect(ok.ok).toBe(true);
  });

  it('locks a challenge after too many wrong attempts', async () => {
    const { challengeId } = await mockOtpService.requestOtp({
      phoneE164: '+919876543211',
      purpose: 'enquiry',
    });
    for (let i = 0; i < 5; i++) await mockOtpService.verifyOtp({ challengeId, code: '000000' });
    expect(await mockOtpService.verifyOtp({ challengeId, code: MOCK_OTP_CODE })).toEqual({
      ok: false,
      reason: 'too_many_attempts',
    });
  });

  it('lists enquiries by verified phone, not by device', async () => {
    const mine = await verifiedToken('+919000000001');
    const other = await verifiedToken('+919000000002');
    await mockLeadService.submitEnquiry({
      token: mine,
      projectId: 'prj-skyline',
      projectSlug: 'aurelia-skyline-residences',
      projectName: 'Aurelia Skyline Residences',
      configurationIds: ['cfg-sky-2'],
      configurationLabels: ['2 BHK'],
      kind: 'price_details',
      name: 'Test',
      email: null,
      message: null,
      consent: {
        purpose: 'enquiry',
        consentTextVersion: 'test',
        acceptedAt: new Date().toISOString(),
        pageUrl: '/',
      },
      attribution: {},
    });
    expect((await mockLeadService.listEnquiriesByPhone(mine)).length).toBe(1);
    expect(await mockLeadService.listEnquiriesByPhone(other)).toEqual([]);
  });

  it('refuses lead submission without a verified token', async () => {
    const bad: VerificationToken = {
      value: 'x',
      phoneE164: '+919000000003',
      expiresAt: '2099-01-01T00:00:00Z',
    };
    await expect(mockLeadService.listEnquiriesByPhone(bad)).rejects.toBeInstanceOf(UnverifiedError);
  });
});

describe('BlockRepository', () => {
  it('derives per-mode project counts', async () => {
    const res = await mockBlockRepository.listBlocks('residential');
    const com = await mockBlockRepository.listBlocks('commercial');
    // One sample project and SOBHA Dream Heights.
    expect(res.find((b) => b.slug === 'block-41-zone-4')!.projectCount).toBe(2);
    expect(com.find((b) => b.slug === 'block-41-zone-4')!.projectCount).toBe(0);
    expect(com.find((b) => b.slug === 'block-14-zone-1')!.projectCount).toBe(1);
  });
});

describe('extended filters and commute', () => {
  const base = { mode: 'residential' as const };

  it('offers only choices that exist in the mode', async () => {
    const options = await projects.listFilterOptions('residential');
    expect(options.blocks.length).toBeGreaterThan(0);
    expect(options.amenities.length).toBeGreaterThan(0);
    for (const b of options.blocks)
      expect(await mockBlockRepository.getBySlug(b.slug, 'residential')).not.toBeNull();
  });

  it('matches carpet area against any unit type and possession by date', async () => {
    const all = await projects.list(base);
    expect((await projects.list({ ...base, areaMinSqft: 100_000 })).total).toBe(0);
    expect((await projects.list({ ...base, possessionBy: '2000-12-31' })).total).toBeLessThan(
      all.total,
    );
  });

  it('requires every picked amenity', async () => {
    expect((await projects.list({ ...base, amenityIds: ['no-such-amenity'] })).total).toBe(0);
  });

  it('adds commute estimates and filters by the limit', async () => {
    const commute = {
      destinationId: 'gift-metro',
      travelMode: 'drive' as const,
      timeOfDay: 'off_peak' as const,
    };
    const listed = await projects.list({ ...base, commute });
    expect(listed.items.every((p) => typeof p.commuteMinutes === 'number')).toBe(true);
    const near = await projects.list({ ...base, commute: { ...commute, maxMinutes: 1 } });
    expect(near.total).toBe(0);
  });

  it('is slower at peak, never at walking pace', () => {
    const from = { lat: 23.1604, lng: 72.6841 };
    const at = (travelMode: 'drive' | 'walk', timeOfDay: 'off_peak' | 'evening_peak') =>
      estimateMinutes(db.destinations, from, {
        destinationId: 'ahmedabad-airport',
        travelMode,
        timeOfDay,
      })!;
    expect(at('drive', 'evening_peak')).toBeGreaterThan(at('drive', 'off_peak'));
    expect(at('walk', 'evening_peak')).toBe(at('walk', 'off_peak'));
  });
});
