/** What the admin's News screen reads. Server only; the page has passed `requireAdmin`. */
import 'server-only';
import { GIFT_CITY_PAGE, IFSCA_PAGE, PIB_FEED } from '@/lib/news/sources';
import { isOfficial } from '@/lib/news/trust';
import { VIA, type NewsSource } from '@/lib/news/types';
import { bannedWord } from '@/lib/rules/wording';
import { newsForReview, type NewsRow } from '../db/news';
import { readSetting } from '../db/settings';
import { REPORT_KEY, googleFeeds, type NewsReport } from '../news/read';

export interface AdminEventDraft {
  id: string;
  title: string;
  startsOn: string;
  endsOn: string;
  venue: string | null;
  website: string | null;
  /** Changes the dates of an event already on the site. */
  changes: boolean;
}

export interface AdminNewsItem {
  id: string;
  part: string;
  status: 'waiting' | 'shown' | 'removed';
  url: string;
  title: string;
  summary: string;
  publisher: string;
  publishedOn: string | null;
  readOn: string;
  /** Every page, feed or alert that named it. */
  via: string[];
  /** A word the site never publishes, on an item that is not official: it cannot be shown. */
  banned: string | null;
  events: AdminEventDraft[];
}

export interface AdminNewsSource {
  /** What items found through it carry. */
  name: string;
  address: string;
  /** Null: not read yet, or nothing set up. */
  ok: boolean | null;
  last: string;
  shown: number;
  waiting: number;
  removed: number;
}

const view = (row: NewsRow): Omit<AdminNewsItem, 'events'> => {
  const status =
    row.status === 'published' ? 'shown' : row.status === 'archived' ? 'removed' : 'waiting';
  return {
    id: row.id,
    part: row.part,
    status,
    url: row.url,
    title: row.title,
    summary: row.summary,
    publisher: row.publisher,
    publishedOn: row.publishedOn,
    readOn: row.readOn,
    via: row.via,
    banned: isOfficial(row.url) ? null : bannedWord(row.title, row.summary),
  };
};

/** One line for each place news comes from, with what came of its items. */
function sourceLines(
  report: NewsReport | null,
  feeds: string[],
  items: AdminNewsItem[],
): AdminNewsSource[] {
  const of = (source: NewsSource) => report?.sources.find((s) => s.source === source);
  const line = (
    name: string,
    address: string,
    ok: boolean | null,
    last: string,
  ): AdminNewsSource => {
    const mine = items.filter((i) => i.via.includes(name));
    const count = (status: AdminNewsItem['status']) =>
      mine.filter((i) => i.status === status).length;
    return {
      name,
      address,
      ok,
      last,
      shown: count('shown'),
      waiting: count('waiting'),
      removed: count('removed'),
    };
  };
  const fixed = (['ifsca', 'pib', 'giftcity', 'propshort'] as const).map((source) =>
    line(
      VIA[source],
      {
        ifsca: IFSCA_PAGE,
        pib: PIB_FEED,
        giftcity: GIFT_CITY_PAGE,
        propshort: 'https://api.propshort.com/partner/v1/stories?topic=gift-city',
      }[source],
      of(source)?.ok ?? null,
      of(source)?.note ?? 'Not read yet',
    ),
  );
  const alerts = feeds.map((url) => {
    const read = of('google')?.feeds?.find((f) => f.url === url);
    return line(
      read?.name ? `Google Alert: ${read.name}` : 'Google Alert: not read yet',
      url,
      read?.ok ?? null,
      !read ? 'Not read yet' : read.ok ? `${read.found} in the feed` : 'Not read',
    );
  });
  const known = new Set([...fixed, ...alerts].map((s) => s.name));
  // Items whose feed has since been removed, or that came in some other way.
  const others = [...new Set(items.flatMap((i) => i.via))]
    .filter((name) => !known.has(name))
    .map((name) => line(name, '', null, 'No longer read'));
  return [...fixed, ...alerts, ...others];
}

export async function newsScreen() {
  const [{ items: rows, drafts }, report, feeds] = await Promise.all([
    newsForReview(),
    readSetting(REPORT_KEY) as Promise<NewsReport | null>,
    googleFeeds(),
  ]);
  const items: AdminNewsItem[] = rows.map((row) => ({
    ...view(row),
    events: drafts
      .filter((e) => e.newsId === row.id)
      .map((e) => ({
        id: e.id,
        title: e.title,
        startsOn: e.startsOn,
        endsOn: e.endsOn,
        venue: e.venue,
        website: e.url !== row.url ? e.url : null,
        changes: !!e.changesId,
      })),
  }));
  return { report, feeds, items, sources: sourceLines(report, feeds, items) };
}
