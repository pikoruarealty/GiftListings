'use client';

import { useState } from 'react';
import { Search } from 'lucide-react';
import { EmptyState } from '@astryxdesign/core/EmptyState';
import { HStack } from '@astryxdesign/core/HStack';
import { Link } from '@astryxdesign/core/Link';
import { List, ListItem } from '@astryxdesign/core/List';
import { StackItem } from '@astryxdesign/core/Stack';
import { StatusDot } from '@astryxdesign/core/StatusDot';
import { Tab, TabList } from '@astryxdesign/core/TabList';
import { Table } from '@astryxdesign/core/Table';
import { Text } from '@astryxdesign/core/Text';
import { TextInput } from '@astryxdesign/core/TextInput';
import { VStack } from '@astryxdesign/core/VStack';

export interface ProjectLine extends Record<string, unknown> {
  id: string;
  name: string;
  developer: string;
  type: string;
  live: boolean;
  changed: string;
}

export function ProjectsTable({ projects }: { projects: ProjectLine[] }) {
  const [text, setText] = useState('');
  const [show, setShow] = useState('all');
  const q = text.trim().toLowerCase();
  const rows = projects.filter(
    (p) =>
      (show === 'all' || (show === 'live') === p.live) &&
      (!q || `${p.name} ${p.developer}`.toLowerCase().includes(q)),
  );
  const count = (live: boolean) => projects.filter((p) => p.live === live).length;

  return (
    <VStack gap={3}>
      <HStack gap={4} vAlign="end" wrap="wrap">
        <StackItem size="fill">
          <TabList value={show} onChange={setShow}>
            <Tab value="all" label={`All ${projects.length}`} />
            <Tab value="live" label={`On the site ${count(true)}`} />
            <Tab value="draft" label={`Drafts ${count(false)}`} />
          </TabList>
        </StackItem>
        <TextInput
          label="Search projects"
          isLabelHidden
          placeholder="Search by name or developer"
          type="search"
          startIcon={Search}
          value={text}
          onChange={(v) => setText(v)}
          width={320}
        />
      </HStack>
      {/* A table needs width: on a phone the same projects are a list. */}
      <div className="md:hidden">
        {rows.length ? (
          <List hasDividers>
            {rows.map((p) => (
              <ListItem
                key={p.id}
                label={p.name}
                description={`${p.developer} · ${p.type}`}
                href={`/admin/projects/${p.id}`}
                endContent={
                  <HStack gap={2} vAlign="center">
                    <StatusDot
                      variant={p.live ? 'success' : 'neutral'}
                      label={p.live ? 'On the site' : 'Draft'}
                    />
                    <Text type="supporting">{p.live ? 'On the site' : 'Draft'}</Text>
                  </HStack>
                }
              />
            ))}
          </List>
        ) : (
          <EmptyState title="No projects match" />
        )}
      </div>
      <div className="max-md:hidden">
        <Table
          data={rows}
          idKey="id"
          hasHover
          emptyState={<EmptyState title="No projects match" />}
          columns={[
            {
              key: 'name',
              header: 'Project',
              renderCell: (p: ProjectLine) => (
                <Link href={`/admin/projects/${p.id}`}>{p.name}</Link>
              ),
            },
            { key: 'developer', header: 'Developer' },
            { key: 'type', header: 'Type' },
            {
              key: 'live',
              header: 'Status',
              renderCell: (p: ProjectLine) => (
                <HStack gap={2} vAlign="center">
                  <StatusDot
                    variant={p.live ? 'success' : 'neutral'}
                    label={p.live ? 'On the site' : 'Draft'}
                  />
                  <Text>{p.live ? 'On the site' : 'Draft'}</Text>
                </HStack>
              ),
            },
            { key: 'changed', header: 'Changed' },
          ]}
        />
      </div>
    </VStack>
  );
}
