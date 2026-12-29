/** IFSCA's figures on a real database: a read that looks wrong keeps the last good one. */
import { eq } from 'drizzle-orm';
import { describe, expect, it, vi } from 'vitest';
import { checkIfsca } from '../insights/ifsca';
import { getDb } from './client';
import { readIfsca } from './insights';
import * as t from './schema';

vi.mock('server-only', () => ({}));

const CAPTIONS = [
  'IFSCA Registrations/ Authorisations',
  'Total Banking Asset Size',
  'Avg. Monthly Turnover of IFSC Exchanges',
  'Debt Listing on IFSC Exchanges',
  'Total No. of Aviation and Ship Assets Leased',
  'Cumulative Commitments Raised by Funds in IFSC',
];
const page = (value: number) => async () =>
  `<h2>KEY HIGHLIGHTS</h2>${CAPTIONS.map(
    (caption) => `<h3>${value}</h3><p>${caption}<br>(As on Sep 2026)</p>`,
  ).join('')}`;

describe.skipIf(!process.env.DATABASE_URL)('IFSCA figures', () => {
  it('stores a good read, holds a wild one and takes it once accepted', async () => {
    // Left by an earlier run on the same test database.
    await getDb().db.delete(t.siteSettings).where(eq(t.siteSettings.key, 'ifsca_figures'));

    expect(await checkIfsca({ page: page(100) })).toEqual({ ok: true, summary: '6 figures read.' });
    expect((await checkIfsca({ page: page(5) })).ok).toBe(false);
    expect((await checkIfsca({ page: async () => '<html>moved</html>' })).ok).toBe(false);
    expect((await checkIfsca({ accept: true, page: async () => '' })).ok).toBe(false);
    expect((await readIfsca())?.figures[0]?.amount).toBe(100);

    expect((await checkIfsca({ accept: true, page: page(5) })).ok).toBe(true);
    expect((await readIfsca())?.figures[0]?.amount).toBe(5);
  });
});
