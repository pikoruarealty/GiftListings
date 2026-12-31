'use client';

import { useState } from 'react';
import { Check, RefreshCw, Search, Trash2 } from 'lucide-react';
import { EmptyState } from '@astryxdesign/core/EmptyState';
import { Heading } from '@astryxdesign/core/Heading';
import { HStack } from '@astryxdesign/core/HStack';
import { Link } from '@astryxdesign/core/Link';
import { Pagination } from '@astryxdesign/core/Pagination';
import { SegmentedControl, SegmentedControlItem } from '@astryxdesign/core/SegmentedControl';
import { Selector } from '@astryxdesign/core/Selector';
import { StackItem } from '@astryxdesign/core/Stack';
import { pixel, proportional, Table } from '@astryxdesign/core/Table';
import { Tab, TabList } from '@astryxdesign/core/TabList';
import { Text } from '@astryxdesign/core/Text';
import { TextInput } from '@astryxdesign/core/TextInput';
import { VStack } from '@astryxdesign/core/VStack';
import type { AdminEventDraft, AdminNewsItem, AdminNewsSource } from '@/data/admin/news';
import {
  dismissNewsAction,
  publishEventAction,
  publishNewsAction,
  readNewsAction,
  saveFeedsAction,
} from '@/data/admin/news-actions';
import type { NewsReport } from '@/data/news/read';
import { formatDate, formatDateRange, formatIndiaDateTime } from '@/lib/format';
import { ActionForm, Area } from './form';
import { TabMarks } from './marks';
import { Status } from './page';
import { Run } from './run';

const PER_PAGE = 10;

const STATE = {
  waiting: { label: 'Waiting', variant: 'warning' },
  shown: { label: 'On the site', variant: 'success' },
  removed: { label: 'Removed', variant: 'neutral' },
} as const;

/** An item waits while it, or an event read from it, needs a yes. */
const needsYou = (i: AdminNewsItem) =>
  i.status === 'waiting' || (i.status === 'shown' && i.events.length > 0);

const LISTS = [
  { value: 'waiting', label: 'Waiting', is: needsYou },
  { value: 'shown', label: 'On the site', is: (i: AdminNewsItem) => i.status === 'shown' },
  { value: 'all', label: 'All', is: () => true },
];

const dated = (i: AdminNewsItem) => formatDate(i.publishedOn ?? i.readOn);

function EventNote({ event }: { event: AdminEventDraft }) {
  return (
    <VStack gap={0}>
      <Text weight="semibold">
        {event.changes ? 'New dates for a listed event: ' : 'Event: '}
        {event.title}
      </Text>
      <Text type="supporting">
        {[formatDateRange(event.startsOn, event.endsOn), event.venue ?? 'Venue not given'].join(
          ' · ',
        )}
      </Text>
      {event.website ? (
        <Link href={event.website} isExternalLink>
          Event site
        </Link>
      ) : null}
    </VStack>
  );
}

function Headline({ item }: { item: AdminNewsItem }) {
  return (
    <VStack gap={1}>
      <Link href={item.url} isExternalLink>
        {item.title}
      </Link>
      <Text type="supporting">
        {item.part === 'rules' ? 'Rules' : 'News'} · {item.publisher}
      </Text>
      {item.events.map((event) => (
        <EventNote key={event.id} event={event} />
      ))}
      {item.banned ? (
        <Status of={{ label: `Says "${item.banned}": cannot be shown`, variant: 'warning' }} />
      ) : null}
    </VStack>
  );
}

function Actions({ item }: { item: AdminNewsItem }) {
  return (
    <HStack gap={2} vAlign="start" wrap="wrap">
      {item.status === 'shown'
        ? item.events.map((event) => (
            <Run
              key={event.id}
              label="Publish event"
              icon={<Check aria-hidden="true" />}
              action={() => publishEventAction(event.id)}
            />
          ))
        : null}
      {item.status !== 'shown' && !item.banned ? (
        <Run
          label="Publish"
          icon={<Check aria-hidden="true" />}
          action={() => publishNewsAction(item.id)}
        />
      ) : null}
      {item.status !== 'removed' ? (
        <Run
          label={item.status === 'shown' ? 'Take down' : 'Dismiss'}
          icon={<Trash2 aria-hidden="true" />}
          action={() => dismissNewsAction(item.id)}
          confirm={
            item.status === 'shown'
              ? { title: 'Take this off the site?', description: 'It will not be read in again.' }
              : undefined
          }
        />
      ) : null}
    </HStack>
  );
}

function Items({
  items,
  showState,
  empty,
}: {
  items: AdminNewsItem[];
  showState: boolean;
  empty: string;
}) {
  const [page, setPage] = useState(1);
  // Taking the last one off a page leaves the page before.
  const at = Math.min(page, Math.max(1, Math.ceil(items.length / PER_PAGE)));
  const rows = items.slice((at - 1) * PER_PAGE, at * PER_PAGE);
  if (!rows.length) return <EmptyState title={empty} isCompact />;

  return (
    <VStack gap={4}>
      {/* A table needs width: on a phone the same items are stacked. */}
      <div className="divide-y divide-[var(--color-border)] lg:hidden">
        {rows.map((item) => (
          <div key={item.id} className="py-md">
            <VStack gap={2}>
              <Headline item={item} />
              <Text type="supporting">
                {dated(item)} · Found through {item.via.join(', ')}
              </Text>
              {showState ? <Status of={STATE[item.status]} /> : null}
              <Actions item={item} />
            </VStack>
          </div>
        ))}
      </div>
      <div className="max-lg:hidden">
        <Table
          data={rows as unknown as (AdminNewsItem & Record<string, unknown>)[]}
          idKey="id"
          hasHover
          verticalAlign="top"
          columns={[
            {
              key: 'title',
              header: 'Headline',
              width: proportional(3, { minWidth: 280 }),
              renderCell: (i: AdminNewsItem) => <Headline item={i} />,
            },
            {
              key: 'via',
              header: 'Found through',
              width: proportional(1, { minWidth: 140 }),
              renderCell: (i: AdminNewsItem) => <Text>{i.via.join(', ')}</Text>,
            },
            {
              key: 'date',
              header: 'Date',
              width: pixel(120),
              renderCell: (i: AdminNewsItem) => <Text>{dated(i)}</Text>,
            },
            ...(showState
              ? [
                  {
                    key: 'state',
                    header: 'State',
                    width: pixel(130),
                    renderCell: (i: AdminNewsItem) => <Status of={STATE[i.status]} />,
                  },
                ]
              : []),
            {
              key: 'actions',
              header: '',
              width: pixel(240),
              renderCell: (i: AdminNewsItem) => <Actions item={i} />,
            },
          ]}
        />
      </div>
      <Pagination page={at} onChange={setPage} totalItems={items.length} pageSize={PER_PAGE} />
    </VStack>
  );
}

function Sources({
  sources,
  feeds,
  onOpen,
}: {
  sources: AdminNewsSource[];
  feeds: string[];
  onOpen: (name: string) => void;
}) {
  return (
    <VStack gap={6}>
      <div className="divide-y divide-[var(--color-border)]">
        {sources.map((s) => (
          <div key={`${s.name} ${s.address}`} className="py-md">
            <HStack gap={4} vAlign="start" wrap="wrap">
              <StackItem size="fill">
                <VStack gap={1}>
                  <Status
                    of={{
                      label: s.name,
                      variant: s.ok === null ? 'neutral' : s.ok ? 'success' : 'error',
                    }}
                  />
                  <Text type="supporting">
                    {s.last} · {s.shown} on the site · {s.waiting} waiting · {s.removed} removed
                  </Text>
                  {s.address ? (
                    <span className="break-all">
                      <Link href={s.address} isExternalLink>
                        {s.address}
                      </Link>
                    </span>
                  ) : null}
                </VStack>
              </StackItem>
              {s.shown + s.waiting + s.removed ? (
                <Link onClick={() => onOpen(s.name)} href="#items">
                  See its items
                </Link>
              ) : null}
            </HStack>
          </div>
        ))}
      </div>
      <VStack gap={3} maxWidth={720}>
        <Heading level={2}>Google Alerts feeds</Heading>
        <ActionForm action={saveFeedsAction} submit="Save feeds">
          <Area
            label="Feed addresses, one on each line"
            name="feeds"
            hint="In Google Alerts, set Deliver to: RSS feed, then copy the link of the feed icon."
            defaultValue={feeds.join('\n')}
            rows={5}
          />
        </ActionForm>
      </VStack>
    </VStack>
  );
}

export function NewsView({
  items,
  sources,
  feeds,
  report,
}: {
  items: AdminNewsItem[];
  sources: AdminNewsSource[];
  feeds: string[];
  report: NewsReport | null;
}) {
  const [tab, setTab] = useState(() => (items.some(needsYou) ? 'waiting' : 'shown'));
  const [part, setPart] = useState('all');
  const [via, setVia] = useState('all');
  const [text, setText] = useState('');
  const q = text.trim().toLowerCase();
  const list = LISTS.find((l) => l.value === tab);
  const found = items.filter(
    (i) =>
      (list?.is(i) ?? true) &&
      (part === 'all' || i.part === part) &&
      (via === 'all' || i.via.includes(via)) &&
      (!q || `${i.title} ${i.publisher}`.toLowerCase().includes(q)),
  );
  const names = [...new Set(items.flatMap((i) => i.via))].sort();

  return (
    <VStack gap={4}>
      <HStack gap={4} vAlign="center" wrap="wrap">
        <StackItem size="fill">
          <Text type="supporting">
            {report
              ? `Last read ${formatIndiaDateTime(report.at)}.${report.eventNote ? ` ${report.eventNote}` : ''}`
              : 'Not read yet.'}
          </Text>
        </StackItem>
        <Run label="Read now" icon={<RefreshCw aria-hidden="true" />} action={readNewsAction} />
      </HStack>

      <TabList value={tab} onChange={setTab} hasDivider>
        {LISTS.map((l) => (
          <Tab
            key={l.value}
            value={l.value}
            label={l.label}
            endContent={<TabMarks count={items.filter(l.is).length} selected={tab === l.value} />}
          />
        ))}
        <Tab value="sources" label="Sources" />
      </TabList>

      {tab === 'sources' ? (
        <Sources
          sources={sources}
          feeds={feeds}
          onOpen={(name) => {
            setVia(name);
            setTab('all');
          }}
        />
      ) : (
        <>
          <HStack gap={3} vAlign="center" wrap="wrap">
            <SegmentedControl label="News or rules" value={part} onChange={setPart}>
              <SegmentedControlItem value="all" label="Both" />
              <SegmentedControlItem value="news" label="News" />
              <SegmentedControlItem value="rules" label="Rules" />
            </SegmentedControl>
            <Selector
              label="Found through"
              isLabelHidden
              options={[
                { value: 'all', label: 'Found anywhere' },
                ...names.map((name) => ({ value: name, label: name })),
              ]}
              value={via}
              onChange={(v) => setVia(v ?? 'all')}
              width={260}
            />
            <StackItem size="fill">
              <Text color="secondary">{found.length} items</Text>
            </StackItem>
            <TextInput
              label="Search headlines"
              isLabelHidden
              placeholder="Headline or publisher"
              type="search"
              startIcon={Search}
              value={text}
              onChange={(v) => setText(v)}
              width={260}
            />
          </HStack>
          {/* A new filter starts again at its first page. */}
          <Items
            key={`${tab} ${part} ${via} ${q}`}
            items={found}
            showState={tab === 'all'}
            empty={tab === 'waiting' ? 'Nothing waiting' : 'Nothing here'}
          />
        </>
      )}
    </VStack>
  );
}
