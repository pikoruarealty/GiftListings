'use client';

/** The visitors behind a figure, and one visitor's history in words. */
import { HStack } from '@astryxdesign/core/HStack';
import { List, ListItem } from '@astryxdesign/core/List';
import { MetadataList, MetadataListItem } from '@astryxdesign/core/MetadataList';
import { Link } from '@astryxdesign/core/Link';
import { Text } from '@astryxdesign/core/Text';
import { VStack } from '@astryxdesign/core/VStack';
import type { VisitorJourney, VisitorList } from '@/data/admin/analytics';
import { duration } from '@/lib/analytics/format';
import { STEPS, visitorLabel } from '@/lib/analytics/visitors';
import { formatIndiaDateTime } from '@/lib/format';
import { Figures, Part } from './parts';

const who = (id: string, sent: { name: string | null }[]) =>
  sent.find((s) => s.name)?.name ?? visitorLabel(id);

export function VisitorsTable({ list }: { list: VisitorList }) {
  return (
    <VStack gap={3}>
      <Figures
        head="Visitor"
        empty="No visitor matches."
        rows={list.rows.map((r) => ({
          id: r.id,
          label: who(r.id, r.sent),
          href: `/admin/analytics/visitors/${r.id}`,
          columns: [
            { header: 'Last seen', value: formatIndiaDateTime(r.lastSeen.toISOString()) },
            { header: 'Visits', value: r.visits },
            { header: 'Time', value: duration(r.seconds) },
            { header: 'Taps', value: r.taps },
            { header: 'Got to', value: STEPS[r.step]!.label },
            { header: 'Looked at', value: r.viewed.slice(0, 3).join(', ') || 'no project' },
          ],
        }))}
      />
      {list.total > list.rows.length ? (
        <Text color="secondary">
          Showing the {list.rows.length} most recent of {list.total}.
        </Text>
      ) : null}
    </VStack>
  );
}

export function Journey({ journey }: { journey: VisitorJourney }) {
  const { row, visits, sent } = journey;
  return (
    <VStack gap={8}>
      <MetadataList>
        <MetadataListItem label="Visits">
          {row.visits} on {row.days} {row.days === 1 ? 'day' : 'days'}
        </MetadataListItem>
        <MetadataListItem label="Time on the site">{duration(row.seconds)}</MetadataListItem>
        <MetadataListItem label="Taps">{row.taps}</MetadataListItem>
        <MetadataListItem label="Got to">{STEPS[row.step]!.label}</MetadataListItem>
        <MetadataListItem label="Device">
          {row.device === 'phone' ? 'Phone' : 'Computer or tablet'}
        </MetadataListItem>
        <MetadataListItem label="Came from">{row.source}</MetadataListItem>
        <MetadataListItem label="Requests">
          {sent.length ? (
            <HStack gap={3} wrap="wrap">
              {sent.map((s) => (
                <Link key={s.reference} href={`/admin/enquiries?lead=${s.reference}`}>
                  {s.reference}
                </Link>
              ))}
            </HStack>
          ) : (
            'None sent: this is not a lead'
          )}
        </MetadataListItem>
      </MetadataList>

      {visits.map((visit, i) => (
        <Part
          key={visit.id}
          title={`Visit ${i + 1}`}
          note={`${formatIndiaDateTime(visit.startedAt.toISOString())}, ${duration(visit.seconds)}`}
        >
          <List hasDividers>
            {visit.events.map((event, at) => (
              <ListItem
                key={at}
                label={event.text}
                description={formatIndiaDateTime(event.at.toISOString())}
              />
            ))}
          </List>
        </Part>
      ))}
    </VStack>
  );
}
