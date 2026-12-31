/**
 * What there is to write about: something new from an official source, or a fresh set of GujRERA
 * returns. Nothing new, no topic. A topic used or passed over is not offered again.
 */
import { addDays } from '@/lib/dates';
import { formatDate } from '@/lib/format';

export interface Topic {
  key: string;
  kind: 'official' | 'figures';
  /** What it would be about, as the admin reads it. */
  title: string;
  /** The official document, for an official topic. */
  url?: string;
  /** Drafted by itself. The rest wait for someone to ask for them (`IN_SCOPE`). */
  auto: boolean;
}

export interface OfficialItem {
  id: string;
  title: string;
  url: string;
  publisher: string;
  publishedOn: string | null;
  readOn: string;
}

/** How long an announcement stays news. */
const FRESH_DAYS = 30;

/** The likelier to matter to a reader, the higher. Anything else is not offered. */
const WEIGHT: [RegExp, number][] = [
  [/Press Information Bureau/, 4],
  [/Press Release/, 3],
  [/Public Consultation/, 2],
  [/Regulation|Notification|Rules|Act/, 1],
];

const weightOf = (publisher: string) => WEIGHT.find(([p]) => p.test(publisher))?.[1] ?? 0;

/**
 * Living, working, building or leasing property in GIFT City (user, 2026-12-31): what brings a
 * buyer or tenant. Rules for banks, funds and brokers do not. "Leasing" alone is not here: in the
 * IFSC it mostly means aircraft and equipment.
 */
const IN_SCOPE =
  /\b(GIFT City|homes?|housing|residential|residents?|apartments?|property|properties|real estate|office space|offices?|premises|land|tenants?|rent(?:al|s)?|buildings?|construction|developers?|infrastructure|metro|transport|roads?|bridge|airport|district cooling|water supply|schools?|college|university|campus|hospital|hotels?|shops?|restaurants?|liquor|employment|jobs|SEZ)\b/i;

export function topicsFrom(
  items: OfficialItem[],
  /** The newest filing among published projects with counts, when at least two have them. */
  filedOn: string | null,
  used: Set<string>,
  today: string,
): Topic[] {
  const since = addDays(today, -FRESH_DAYS);
  const official = items
    .map((item) => ({
      item,
      weight: weightOf(item.publisher),
      on: item.publishedOn ?? item.readOn,
    }))
    .filter(({ weight, on }) => weight > 0 && on >= since)
    .sort((a, b) => b.weight - a.weight || b.on.localeCompare(a.on))
    .map(({ item }) => ({
      key: `news:${item.id}`,
      kind: 'official' as const,
      title: item.title,
      url: item.url,
      auto: IN_SCOPE.test(item.title),
    }));
  // Returns are quarterly: one article for the quarter they were filed in.
  const figures: Topic[] = filedOn
    ? [
        {
          key: `figures:${filedOn.slice(0, 4)}-${Math.ceil(Number(filedOn.slice(5, 7)) / 3)}`,
          kind: 'figures',
          title: `Booking status in GIFT City projects, returns filed to ${formatDate(filedOn)}`,
          auto: true,
        },
      ]
    : [];
  return [...figures, ...official].filter((topic) => !used.has(topic.key));
}
