/** What the admin's News screen reads. Server only; the page has passed `requireAdmin`. */
import 'server-only';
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
  url: string;
  title: string;
  summary: string;
  publisher: string;
  publishedOn: string | null;
  readOn: string;
  /** A word the site never publishes: the item cannot be shown. */
  banned: string | null;
  events: AdminEventDraft[];
}

export async function newsScreen() {
  const [{ waiting, shown, drafts }, report, feeds] = await Promise.all([
    newsForReview(),
    readSetting(REPORT_KEY),
    googleFeeds(),
  ]);
  const view = (row: NewsRow): AdminNewsItem => ({
    id: row.id,
    part: row.part,
    url: row.url,
    title: row.title,
    summary: row.summary,
    publisher: row.publisher,
    publishedOn: row.publishedOn,
    readOn: row.readOn,
    banned: bannedWord(row.title, row.summary),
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
  });
  return {
    report: report as NewsReport | null,
    feeds,
    waiting: waiting.map(view),
    shown: shown.map(view),
  };
}
