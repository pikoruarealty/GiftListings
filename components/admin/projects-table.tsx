'use client';

import { useState } from 'react';
import { Search } from 'lucide-react';
import { EmptyState } from '@astryxdesign/core/EmptyState';
import { HStack } from '@astryxdesign/core/HStack';
import { Link } from '@astryxdesign/core/Link';
import { List, ListItem } from '@astryxdesign/core/List';
import { ProgressBar } from '@astryxdesign/core/ProgressBar';
import { SegmentedControl, SegmentedControlItem } from '@astryxdesign/core/SegmentedControl';
import { StackItem } from '@astryxdesign/core/Stack';
import { pixel, proportional, Table } from '@astryxdesign/core/Table';
import { Tab, TabList } from '@astryxdesign/core/TabList';
import { Text } from '@astryxdesign/core/Text';
import { TextInput } from '@astryxdesign/core/TextInput';
import { VStack } from '@astryxdesign/core/VStack';
import { TabMarks } from './marks';
import { Status } from './page';

export interface ProjectLine extends Record<string, unknown> {
  id: string;
  name: string;
  developer: string;
  blockNo: number;
  type: 'residential' | 'commercial' | 'mixed' | 'retail' | 'hospitality';
  typeLabel: string;
  live: boolean;
  /** Parts edited since it was last published: on the site, with a draft waiting. */
  changed: string[];
  brochure: 'attached' | 'review' | 'none';
  done: number;
  total: number;
  /** Short names of what is missing. */
  missing: string[];
}

/** The row as shown: numbered in the order on screen. */
type Row = ProjectLine & { no: number };

const BROCHURE = {
  attached: { label: 'Attached', variant: 'success' },
  review: { label: 'To review', variant: 'accent' },
  none: { label: 'Needed', variant: 'error' },
} as const;

const waiting = (p: ProjectLine) => p.changed.length > 0;

const stateOf = (p: ProjectLine) =>
  waiting(p)
    ? ({ label: 'Changes waiting', variant: 'accent' } as const)
    : p.live
      ? ({ label: 'On the site', variant: 'success' } as const)
      : ({ label: 'Draft', variant: 'warning' } as const);

/** The lists a person works through, each a tab with its count. */
const VIEWS = [
  { value: 'all', label: 'All', is: () => true },
  // A published project with unpublished edits has a draft too.
  { value: 'drafts', label: 'Drafts', is: (p: ProjectLine) => !p.live || waiting(p) },
  { value: 'live', label: 'On the site', is: (p: ProjectLine) => p.live },
  { value: 'review', label: 'Brochure to review', is: (p: ProjectLine) => p.brochure === 'review' },
  { value: 'brochure', label: 'No brochure', is: (p: ProjectLine) => p.brochure === 'none' },
  { value: 'photos', label: 'No photos', is: (p: ProjectLine) => p.missing.includes('Photos') },
];

const TYPES = [
  { value: 'all', label: 'All types' },
  { value: 'residential', label: 'Homes' },
  { value: 'commercial', label: 'Offices' },
  { value: 'mixed', label: 'Mixed' },
];

function Progress({ project: p }: { project: ProjectLine }) {
  return (
    <VStack gap={1}>
      <Text>
        {p.done} of {p.total}
      </Text>
      <ProgressBar
        label={`${p.name}: ${p.done} of ${p.total} filled in`}
        isLabelHidden
        value={p.done}
        max={p.total}
        variant="accent"
      />
    </VStack>
  );
}

export function ProjectsTable({ projects }: { projects: ProjectLine[] }) {
  const [text, setText] = useState('');
  const [view, setView] = useState('all');
  const [type, setType] = useState('all');
  const q = text.trim().toLowerCase();
  const inView = VIEWS.find((v) => v.value === view) ?? VIEWS[0]!;
  const rows: Row[] = projects
    .filter(
      (p) =>
        inView.is(p) &&
        (type === 'all' || p.type === type) &&
        (!q || `${p.name} ${p.developer} block ${p.blockNo}`.toLowerCase().includes(q)),
    )
    // Unpublished changes first, then nearest to finished: the quickest ones to publish.
    .sort(
      (a, b) =>
        Number(waiting(b)) - Number(waiting(a)) ||
        b.done / b.total - a.done / a.total ||
        a.name.localeCompare(b.name),
    )
    .map((p, i) => ({ ...p, no: i + 1 }));
  const empty = <EmptyState title="No projects match" />;

  return (
    <VStack gap={4}>
      <TabList value={view} onChange={setView} hasDivider>
        {VIEWS.map((v) => (
          <Tab
            key={v.value}
            value={v.value}
            label={v.label}
            endContent={
              <TabMarks count={projects.filter(v.is).length} selected={view === v.value} />
            }
          />
        ))}
      </TabList>

      <HStack gap={3} vAlign="center" wrap="wrap">
        <SegmentedControl label="Property type" value={type} onChange={setType}>
          {TYPES.map((t) => (
            <SegmentedControlItem key={t.value} value={t.value} label={t.label} />
          ))}
        </SegmentedControl>
        <StackItem size="fill">
          <Text color="secondary">
            {rows.length} of {projects.length} projects
          </Text>
        </StackItem>
        <TextInput
          label="Search projects"
          isLabelHidden
          placeholder="Name, developer or block"
          type="search"
          startIcon={Search}
          value={text}
          onChange={(v) => setText(v)}
          width={300}
        />
      </HStack>

      {/* A table needs width: on a phone the same projects are a list. */}
      <div className="lg:hidden">
        {rows.length ? (
          <List hasDividers>
            {rows.map((p) => (
              <ListItem
                key={p.id}
                label={p.name}
                description={
                  waiting(p)
                    ? `Not published yet: ${p.changed.join(', ')}`
                    : `${p.typeLabel} · Block ${p.blockNo} · ${p.done} of ${p.total} filled in`
                }
                href={`/admin/projects/${p.id}`}
                startContent={<Text color="secondary">{p.no}</Text>}
                endContent={<Status of={stateOf(p)} />}
              />
            ))}
          </List>
        ) : (
          empty
        )}
      </div>
      <div className="max-lg:hidden">
        <Table
          data={rows}
          idKey="id"
          hasHover
          emptyState={empty}
          columns={[
            {
              key: 'no',
              header: 'Sr. no.',
              width: pixel(80),
              renderCell: (p: Row) => <Text color="secondary">{p.no}</Text>,
            },
            {
              key: 'name',
              header: 'Project',
              width: proportional(3, { minWidth: 220 }),
              renderCell: (p: Row) => (
                <VStack gap={0}>
                  <Link href={`/admin/projects/${p.id}`}>{p.name}</Link>
                  <Text type="supporting">
                    Block {p.blockNo} · {p.developer}
                  </Text>
                </VStack>
              ),
            },
            {
              key: 'live',
              header: 'Status',
              width: proportional(1.5, { minWidth: 170 }),
              renderCell: (p: Row) => (
                <VStack gap={0}>
                  <Status of={stateOf(p)} />
                  {waiting(p) ? <Text type="supporting">{p.changed.join(', ')}</Text> : null}
                </VStack>
              ),
            },
            {
              key: 'type',
              header: 'Type',
              width: proportional(1, { minWidth: 110 }),
              renderCell: (p: Row) => <Text>{p.typeLabel}</Text>,
            },
            {
              key: 'done',
              header: 'Filled in',
              width: proportional(1, { minWidth: 100 }),
              renderCell: (p: Row) => <Progress project={p} />,
            },
            {
              key: 'missing',
              header: 'Still missing',
              width: proportional(1.5, { minWidth: 150 }),
              renderCell: (p: Row) => (
                <Text color="secondary">{p.missing.length ? p.missing.join(', ') : 'Nothing'}</Text>
              ),
            },
            {
              key: 'brochure',
              header: 'Brochure',
              width: proportional(1, { minWidth: 120 }),
              renderCell: (p: Row) => <Status of={BROCHURE[p.brochure]} />,
            },
          ]}
        />
      </div>
    </VStack>
  );
}
