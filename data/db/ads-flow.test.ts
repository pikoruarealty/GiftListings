/** A banner from saving to counting, on the test database (`bun run test:db`). */
import { beforeAll, describe, expect, it } from 'vitest';
import { addDays, todayInIndia } from '@/lib/dates';
import { advertFor, countAd, deleteAd, listAds, saveAd, type AdValues } from './ads';
import { getDb } from './client';
import * as t from './schema';

const today = () => todayInIndia();

const banner = (change: Partial<AdValues> = {}): AdValues => ({
  advertiser: 'A Furniture Shop',
  url: 'https://shop.example',
  alt: 'A desk',
  image: { url: '/media/ad-test.webp', width: 1200, height: 400 },
  places: ['news'],
  startsOn: today(),
  endsOn: today(),
  active: true,
  ...change,
});

describe.skipIf(!process.env.DATABASE_URL)('sponsored banners', () => {
  beforeAll(async () => {
    await getDb().db.delete(t.ads);
  });

  it('shows one only in its places, within its dates, while on', async () => {
    await saveAd(null, banner());
    expect((await advertFor('news'))?.advertiser).toBe('A Furniture Shop');
    expect(await advertFor('search')).toBeNull();
    const [saved] = await listAds();
    await saveAd(saved!.id, banner({ active: false }));
    expect(await advertFor('news')).toBeNull();
    await saveAd(saved!.id, banner({ startsOn: addDays(today(), 1), endsOn: addDays(today(), 2) }));
    expect(await advertFor('news')).toBeNull();
  });

  it('adds up views and taps only while it is showing', async () => {
    const [saved] = await listAds();
    await countAd(saved!.id, 'view');
    expect((await listAds())[0]).toMatchObject({ views: 0, taps: 0 });
    await saveAd(saved!.id, banner());
    await countAd(saved!.id, 'view');
    await countAd(saved!.id, 'view');
    await countAd(saved!.id, 'tap');
    expect((await listAds())[0]).toMatchObject({ views: 2, taps: 1 });
    await deleteAd(saved!.id);
    expect(await getDb().db.select().from(t.adCounts)).toEqual([]);
  });
});
