'use client';

import { useState } from 'react';
import { BookOpen, FileQuestion, Globe, ImageOff, PencilLine, Search } from 'lucide-react';
import { Badge } from '@astryxdesign/core/Badge';
import { ClickableCard } from '@astryxdesign/core/ClickableCard';
import { EmptyState } from '@astryxdesign/core/EmptyState';
import { Grid } from '@astryxdesign/core/Grid';
import { Heading } from '@astryxdesign/core/Heading';
import { HStack } from '@astryxdesign/core/HStack';
import { Link } from '@astryxdesign/core/Link';
import { List, ListItem } from '@astryxdesign/core/List';
import { ProgressBar } from '@astryxdesign/core/ProgressBar';
import { SegmentedControl, SegmentedControlItem } from '@astryxdesign/core/SegmentedControl';
import { StackItem } from '@astryxdesign/core/Stack';
import { Table } from '@astryxdesign/core/Table';
import { Text } from '@astryxdesign/core/Text';
import { TextInput } from '@astryxdesign/core/TextInput';
import { VStack } from '@astryxdesign/core/VStack';

export interface ProjectLine extends Record<string, unknown> {
  id: string;
  name: string;
  developer: string;
  blockNo: number;
  type: 'residential' | 'commercial' | 'mixed' | 'retail' | 'hospitality';
  typeLabel: string;
  live: boolean;
  brochure: 'attached' | 'review' | 'none';
  done: number;
  total: number;
  /** Short names of what is missing. */
  missing: string[];
}

/** Homes, business and both are told apart at a glance. */
const TYPE_COLOUR = {
  residential: 'blue',
  commercial: 'purple',
  mixed: 'teal',
  retail: 'purple',
  hospitality: 'orange',
} as const;

const BROCHURE = {
  attached: { label: 'Attached', variant: 'success' },
  review: { label: 'Read, to review', variant: 'warning' },
  none: { label: 'Needed', variant: 'neutral' },
} as const;

/** The counts at the top: each is also a filter. */
const VIEWS = [
  {
    value: 'drafts',
    label: 'Drafts to review',
    icon: PencilLine,
    colour: 'orange',
    is: (p: ProjectLine) => !p.live,
  },
  {
    value: 'live',
    label: 'On the site',
    icon: Globe,
    colour: 'green',
    is: (p: ProjectLine) => p.live,
  },
  {
    value: 'review',
    label: 'Brochure to review',
    icon: BookOpen,
    colour: 'blue',
    is: (p: ProjectLine) => p.brochure === 'review',
  },
  {
    value: 'brochure',
    label: 'No brochure yet',
    icon: FileQuestion,
    colour: 'purple',
    is: (p: ProjectLine) => p.brochure === 'none',
  },
  {
    value: 'photos',
    label: 'No photos',
    icon: ImageOff,
    colour: 'pink',
    is: (p: ProjectLine) => p.missing.includes('Photos'),
  },
] as const;

const TYPES = [
  { value: 'all', label: 'All' },
  { value: 'residential', label: 'Homes' },
  { value: 'commercial', label: 'Offices' },
  { value: 'mixed', label: 'Mixed' },
];

function Progress({ project: p }: { project: ProjectLine }) {
  return (
    <ProgressBar
      label={`${p.name}: ${p.done} of ${p.total} filled in`}
      isLabelHidden
      value={p.done}
      max={p.total}
      variant={p.done === p.total ? 'success' : p.done >= p.total / 2 ? 'accent' : 'warning'}
      hasValueLabel
      formatValueLabel={(value, max) => `${value}/${max}`}
    />
  );
}

function Missing({ items }: { items: string[] }) {
  if (!items.length) return <Badge variant="success" label="Complete" />;
  return (
    <HStack gap={1} wrap="wrap">
      {items.slice(0, 4).map((item) => (
        <Badge key={item} label={item} />
      ))}
      {items.length > 4 ? <Badge label={`+${items.length - 4}`} /> : null}
    </HStack>
  );
}

export function ProjectsTable({ projects }: { projects: ProjectLine[] }) {
  const [text, setText] = useState('');
  const [view, setView] = useState('all');
  const [type, setType] = useState('all');
  const q = text.trim().toLowerCase();
  const filter = VIEWS.find((v) => v.value === view);
  const rows = projects
    .filter(
      (p) =>
        (!filter || filter.is(p)) &&
        (type === 'all' || p.type === type) &&
        (!q || `${p.name} ${p.developer} block ${p.blockNo}`.toLowerCase().includes(q)),
    )
    // Nearest to finished first: the quickest ones to publish.
    .sort((a, b) => b.done / b.total - a.done / a.total || a.name.localeCompare(b.name));
  const empty = <EmptyState title="No projects match" />;

  return (
    <VStack gap={5}>
      <Grid columns={{ minWidth: 150, repeat: 'fill' }} gap={3}>
        {VIEWS.map((v) => (
          <ClickableCard
            key={v.value}
            label={`${v.label}: ${projects.filter(v.is).length}. Show these`}
            variant={v.colour}
            elevation={view === v.value ? 'med' : 'none'}
            onClick={() => setView(view === v.value ? 'all' : v.value)}
          >
            <VStack gap={1}>
              <HStack gap={2} vAlign="center">
                <v.icon size={18} aria-hidden="true" />
                <Text type="supporting">{v.label}</Text>
              </HStack>
              <Heading level={2}>{String(projects.filter(v.is).length)}</Heading>
              <Text type="supporting">{view === v.value ? 'Showing, press to clear' : ' '}</Text>
            </VStack>
          </ClickableCard>
        ))}
      </Grid>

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
                description={`${p.typeLabel} · Block ${p.blockNo} · ${p.done} of ${p.total} filled in`}
                href={`/admin/projects/${p.id}`}
                endContent={
                  <Badge
                    variant={p.live ? 'success' : 'orange'}
                    label={p.live ? 'Live' : 'Draft'}
                  />
                }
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
              key: 'name',
              header: 'Project',
              renderCell: (p: ProjectLine) => (
                <VStack gap={0}>
                  <Link href={`/admin/projects/${p.id}`}>{p.name}</Link>
                  <Text type="supporting">
                    Block {p.blockNo} · {p.developer}
                  </Text>
                </VStack>
              ),
            },
            {
              key: 'type',
              header: 'Type',
              renderCell: (p: ProjectLine) => (
                <Badge variant={TYPE_COLOUR[p.type]} label={p.typeLabel} />
              ),
            },
            {
              key: 'done',
              header: 'Filled in',
              renderCell: (p: ProjectLine) => <Progress project={p} />,
            },
            {
              key: 'missing',
              header: 'Still missing',
              renderCell: (p: ProjectLine) => <Missing items={p.missing} />,
            },
            {
              key: 'brochure',
              header: 'Brochure',
              renderCell: (p: ProjectLine) => (
                <Badge variant={BROCHURE[p.brochure].variant} label={BROCHURE[p.brochure].label} />
              ),
            },
            {
              key: 'live',
              header: 'Status',
              renderCell: (p: ProjectLine) => (
                <Badge
                  variant={p.live ? 'success' : 'orange'}
                  label={p.live ? 'On the site' : 'Draft'}
                />
              ),
            },
          ]}
        />
      </div>
    </VStack>
  );
}
