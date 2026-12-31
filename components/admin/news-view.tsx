'use client';

import { Check, RefreshCw, Trash2 } from 'lucide-react';
import { Card } from '@astryxdesign/core/Card';
import { EmptyState } from '@astryxdesign/core/EmptyState';
import { Heading } from '@astryxdesign/core/Heading';
import { HStack } from '@astryxdesign/core/HStack';
import { Link } from '@astryxdesign/core/Link';
import { List, ListItem } from '@astryxdesign/core/List';
import { Text } from '@astryxdesign/core/Text';
import { VStack } from '@astryxdesign/core/VStack';
import type { AdminEventDraft, AdminNewsItem } from '@/data/admin/news';
import {
  dismissNewsAction,
  publishEventAction,
  publishNewsAction,
  readNewsAction,
  saveFeedsAction,
} from '@/data/admin/news-actions';
import type { NewsReport, SourceReport } from '@/data/news/read';
import { formatDate, formatDateRange, formatIndiaDateTime } from '@/lib/format';
import { ActionForm, Area } from './form';
import { Status } from './page';
import { Run } from './run';

const SOURCES: Record<SourceReport['source'], string> = {
  ifsca: 'IFSCA',
  pib: 'Press Information Bureau',
  propshort: 'PropShort',
  google: 'Google Alerts',
};

const from = (item: AdminNewsItem) =>
  [
    item.part === 'rules' ? 'Rules' : 'News',
    item.publisher,
    item.publishedOn ? formatDate(item.publishedOn) : null,
    `read ${formatDate(item.readOn)}`,
  ]
    .filter(Boolean)
    .join(' · ');

function EventNote({ event }: { event: AdminEventDraft }) {
  return (
    <VStack gap={0}>
      <Text weight="semibold">
        {event.changes ? 'New dates for an event on the site: ' : 'Event: '}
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

function Waiting({ item }: { item: AdminNewsItem }) {
  return (
    <Card padding={4}>
      <VStack gap={3}>
        <VStack gap={1}>
          <Link href={item.url} isExternalLink>
            {item.title}
          </Link>
          {item.summary ? <Text>{item.summary}</Text> : null}
          <Text type="supporting">{from(item)}</Text>
        </VStack>
        {item.events.map((event) => (
          <EventNote key={event.id} event={event} />
        ))}
        {item.banned ? (
          <Status of={{ label: `Says "${item.banned}": cannot be shown`, variant: 'warning' }} />
        ) : null}
        <HStack gap={2} vAlign="start">
          {item.banned ? null : (
            <Run
              label="Publish"
              icon={<Check aria-hidden="true" />}
              action={() => publishNewsAction(item.id)}
            />
          )}
          <Run
            label="Dismiss"
            icon={<Trash2 aria-hidden="true" />}
            action={() => dismissNewsAction(item.id)}
          />
        </HStack>
      </VStack>
    </Card>
  );
}

export function NewsView({
  waiting,
  shown,
  feeds,
  report,
}: {
  waiting: AdminNewsItem[];
  shown: AdminNewsItem[];
  feeds: string[];
  report: NewsReport | null;
}) {
  // Read from a headline that is already on the site, so approved on its own.
  const later = shown.flatMap((item) => item.events.map((event) => ({ item, event })));
  return (
    <VStack gap={6} maxWidth={960}>
      <VStack gap={3}>
        <HStack gap={4} vAlign="center" wrap="wrap">
          <Heading level={2}>Sources</Heading>
          <Run label="Read now" icon={<RefreshCw aria-hidden="true" />} action={readNewsAction} />
        </HStack>
        {report ? (
          <VStack gap={2}>
            <Text type="supporting">Last read {formatIndiaDateTime(report.at)}.</Text>
            {report.sources.map((s) => (
              <HStack key={s.source} gap={3} wrap="wrap" vAlign="center">
                <Status
                  of={{
                    label: SOURCES[s.source],
                    variant: s.ok === null ? 'neutral' : s.ok ? 'success' : 'error',
                  }}
                />
                <Text type="supporting">{s.ok ? `${s.added} new · ${s.note}` : s.note}</Text>
              </HStack>
            ))}
            {report.eventNote ? <Text type="supporting">{report.eventNote}</Text> : null}
          </VStack>
        ) : (
          <EmptyState title="Not read yet" isCompact />
        )}
      </VStack>

      <VStack gap={3}>
        <Heading level={2}>Waiting for you ({waiting.length})</Heading>
        {waiting.length ? (
          waiting.map((item) => <Waiting key={item.id} item={item} />)
        ) : (
          <EmptyState title="Nothing waiting" isCompact />
        )}
      </VStack>

      {later.length ? (
        <VStack gap={3}>
          <Heading level={2}>Events to approve</Heading>
          {later.map(({ item, event }) => (
            <Card key={event.id} padding={4}>
              <VStack gap={3}>
                <EventNote event={event} />
                <Link href={item.url} isExternalLink>
                  From: {item.title}
                </Link>
                <Run
                  label="Publish event"
                  icon={<Check aria-hidden="true" />}
                  action={() => publishEventAction(event.id)}
                />
              </VStack>
            </Card>
          ))}
          <Text type="supporting">Change or remove a draft event on the Events screen.</Text>
        </VStack>
      ) : null}

      <VStack gap={3}>
        <Heading level={2}>On the site</Heading>
        {shown.length ? (
          <List hasDividers>
            {shown.map((item) => (
              <ListItem
                key={item.id}
                label={item.title}
                description={from(item)}
                endContent={
                  <Run
                    label="Take down"
                    icon={<Trash2 aria-hidden="true" />}
                    action={() => dismissNewsAction(item.id)}
                    confirm={{
                      title: 'Take this off the site?',
                      description: 'It will not be read in again.',
                    }}
                  />
                }
              />
            ))}
          </List>
        ) : (
          <EmptyState title="Nothing on the site yet" isCompact />
        )}
      </VStack>

      <VStack gap={3}>
        <Heading level={2}>Google Alerts feeds</Heading>
        <Card padding={4}>
          <ActionForm action={saveFeedsAction} submit="Save feeds">
            <Area
              label="Feed addresses, one on each line"
              name="feeds"
              hint="In Google Alerts, set Deliver to: RSS feed, then copy the link of the feed icon."
              defaultValue={feeds.join('\n')}
              rows={5}
            />
          </ActionForm>
        </Card>
      </VStack>
    </VStack>
  );
}
