'use client';

/** How the site is used: headline figures, where people stop, and what they look at. */
import { useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { Card } from '@astryxdesign/core/Card';
import { EmptyState } from '@astryxdesign/core/EmptyState';
import { Grid } from '@astryxdesign/core/Grid';
import { Heading } from '@astryxdesign/core/Heading';
import { HStack } from '@astryxdesign/core/HStack';
import { List, ListItem } from '@astryxdesign/core/List';
import { ProgressBar } from '@astryxdesign/core/ProgressBar';
import { SegmentedControl, SegmentedControlItem } from '@astryxdesign/core/SegmentedControl';
import { Table } from '@astryxdesign/core/Table';
import { Text } from '@astryxdesign/core/Text';
import { VStack } from '@astryxdesign/core/VStack';
import type { VisitorFigures } from '@/data/admin/visitors';
import type { Screen } from '@/lib/browsing';
import type { Count } from '@/lib/browsing-stats';

const SCREEN: Record<Screen, string> = {
  home: 'Home',
  search: 'Search',
  map: 'Map',
  block: 'A block',
  listings: 'Search results',
  requirements: 'Office requirements',
  units: 'Unit search',
  project: 'A project page',
  gallery: 'Project photos',
  project_units: 'Project units',
  file: 'Brochure or price sheet',
  developer: 'Developers',
  calculator: 'Calculators',
  guide: 'Guide',
  assistant: 'Assistant',
  events: 'Events',
  certified: 'GCD Certified',
  saved: 'Saved',
  my_space: 'My space',
  menu: 'Menu',
  your_data: 'Your data',
  legal: 'Legal pages',
  alerts: 'An alert',
  follow: 'Project updates',
  other: 'Another page',
};

const DEVICE: Record<string, string> = { phone: 'Phone', computer: 'Computer or tablet' };

const share = (part: number, whole: number) => (whole ? Math.round((part / whole) * 100) : 0);

type Row = Record<string, unknown>;

/** A name and how many visits, the longest list cut to its top. */
function Counts({
  title,
  head,
  rows,
  name,
}: {
  title: string;
  head: string;
  rows: Count[];
  name: (key: string) => string;
}) {
  return (
    <VStack gap={2}>
      <Heading level={2}>{title}</Heading>
      <Table
        data={rows.slice(0, 10) as unknown as Row[]}
        idKey="key"
        columns={[
          { key: 'key', header: head, renderCell: (r: Row) => <Text>{name(String(r.key))}</Text> },
          { key: 'visits', header: 'Visits' },
        ]}
        emptyState={<EmptyState title="Nothing yet" />}
      />
    </VStack>
  );
}

export function VisitorsView({
  figures,
  days,
  periods,
}: {
  figures: VisitorFigures;
  days: number;
  periods: number[];
}) {
  const router = useRouter();
  const [busy, start] = useTransition();
  const headline = [
    ['Visitors', figures.visitors],
    ['Visits', figures.visits],
    ['Requests sent', figures.funnel[3]!.visits],
    ['Call taps', figures.taps.call],
    ['WhatsApp taps', figures.taps.whatsapp],
  ] as const;

  return (
    <VStack gap={6}>
      <HStack gap={3} vAlign="center" wrap="wrap">
        <SegmentedControl
          label="Period"
          value={String(days)}
          onChange={(v) => start(() => router.replace(`/admin/visitors?days=${v}`))}
        >
          {periods.map((p) => (
            <SegmentedControlItem key={p} value={String(p)} label={`Last ${p} days`} />
          ))}
        </SegmentedControl>
        {busy ? <Text color="secondary">Loading</Text> : null}
        {figures.cut ? (
          <Text color="secondary">Too many records: only the newest are counted.</Text>
        ) : null}
      </HStack>

      {!figures.visits ? (
        <EmptyState
          title="No visits recorded yet"
          description="Figures appear as people who accepted the browsing record use the site."
        />
      ) : (
        <>
          <Grid columns={{ minWidth: 140, repeat: 'fill' }} gap={3}>
            {headline.map(([label, value]) => (
              <Card key={label} padding={4}>
                <VStack gap={1}>
                  <Text color="secondary">{label}</Text>
                  <Heading level={2}>{value}</Heading>
                </VStack>
              </Card>
            ))}
          </Grid>

          <VStack gap={3} maxWidth={720}>
            <Heading level={2}>Where people stop</Heading>
            {figures.funnel.map((step, i) => (
              <VStack key={step.label} gap={1}>
                <Text>
                  {step.label}: {step.visits} {step.visits === 1 ? 'visit' : 'visits'}
                  {i
                    ? `, ${share(step.visits, figures.funnel[i - 1]!.visits)}% of the step above`
                    : ''}
                </Text>
                <ProgressBar
                  label={step.label}
                  isLabelHidden
                  value={step.visits}
                  max={figures.visits}
                />
              </VStack>
            ))}
            <Text color="secondary">
              Asked for a one-time code and sent nothing: {figures.codeNotSent}.
            </Text>
          </VStack>

          <VStack gap={2}>
            <Heading level={2}>Most viewed projects</Heading>
            {/* A table needs width: on a phone the same figures are a list. */}
            <div className="lg:hidden">
              {figures.projects.length ? (
                <List hasDividers>
                  {figures.projects.slice(0, 20).map((p) => (
                    <ListItem
                      key={p.slug}
                      label={p.name}
                      description={`Page views ${p.views} · Visitors ${p.visitors} · Forms opened ${p.forms} · Sent ${p.sent}`}
                    />
                  ))}
                </List>
              ) : (
                <EmptyState title="No project has been opened" />
              )}
            </div>
            <div className="max-lg:hidden">
              <Table
                data={figures.projects.slice(0, 20) as unknown as Row[]}
                idKey="slug"
                columns={[
                  { key: 'name', header: 'Project' },
                  { key: 'views', header: 'Page views' },
                  { key: 'visitors', header: 'Visitors' },
                  { key: 'forms', header: 'Forms opened' },
                  { key: 'sent', header: 'Requests sent' },
                ]}
                emptyState={<EmptyState title="No project has been opened" />}
              />
            </div>
          </VStack>

          <Grid columns={{ minWidth: 280, repeat: 'fit' }} gap={6}>
            <Counts
              title="Last screen before leaving"
              head="Screen"
              rows={figures.leftOn}
              name={(key) => SCREEN[key as Screen] ?? key}
            />
            <Counts
              title="Where they came from"
              head="Campaign or website"
              rows={figures.sources}
              name={(key) => key}
            />
            <Counts
              title="Devices"
              head="Device"
              rows={figures.devices}
              name={(key) => DEVICE[key] ?? key}
            />
          </Grid>
          <Text color="secondary">
            “Last screen” counts visits that sent no request. Where a visitor came from is known
            only if they also accepted campaign tracking.
          </Text>
        </>
      )}
    </VStack>
  );
}
