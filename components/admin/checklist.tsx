'use client';

import { CircleCheck, Circle, CircleAlert } from 'lucide-react';
import { Card } from '@astryxdesign/core/Card';
import { Heading } from '@astryxdesign/core/Heading';
import { List, ListItem } from '@astryxdesign/core/List';
import { ProgressBar } from '@astryxdesign/core/ProgressBar';
import { VStack } from '@astryxdesign/core/VStack';
import type { ChecklistItem } from '@/lib/admin-checklist';

/** What is filled in and what is not, each line a way to the tab where it is added. */
export function Checklist({ base, items }: { base: string; items: ChecklistItem[] }) {
  const done = items.filter((i) => i.done).length;
  const groups = [
    { title: 'Needed to publish', rows: items.filter((i) => i.needed) },
    { title: 'Makes a better page', rows: items.filter((i) => !i.needed) },
  ];

  return (
    <Card padding={4} variant="muted">
      <VStack gap={4}>
        <VStack gap={2}>
          <Heading level={2}>Checklist</Heading>
          <ProgressBar
            label={`${done} of ${items.length} filled in`}
            value={done}
            max={items.length}
            variant={done === items.length ? 'success' : 'accent'}
          />
        </VStack>
        {groups.map((group) => (
          <List
            key={group.title}
            density="compact"
            header={<Heading level={3}>{group.title}</Heading>}
          >
            {group.rows.map((item) => {
              const Icon = item.done ? CircleCheck : item.needed ? CircleAlert : Circle;
              return (
                <ListItem
                  key={item.key}
                  label={item.label}
                  description={item.done ? 'Done' : 'Add it'}
                  href={`${base}?tab=${item.tab}`}
                  startContent={<Icon size={18} aria-hidden="true" />}
                />
              );
            })}
          </List>
        ))}
      </VStack>
    </Card>
  );
}
