'use client';

import { CircleAlert, CircleCheck, CircleDashed } from 'lucide-react';
import { Card } from '@astryxdesign/core/Card';
import { Heading } from '@astryxdesign/core/Heading';
import { List, ListItem } from '@astryxdesign/core/List';
import { ProgressBar } from '@astryxdesign/core/ProgressBar';
import { Text } from '@astryxdesign/core/Text';
import { VStack } from '@astryxdesign/core/VStack';
import type { ChecklistItem } from '@/lib/admin-checklist';

/** Green when done; amber for what is missing, solid where publishing waits on it. */
function Mark({ item }: { item: ChecklistItem }) {
  if (item.done) return <CircleCheck size={20} className="text-positive" aria-hidden="true" />;
  const Icon = item.needed ? CircleAlert : CircleDashed;
  return <Icon size={20} className="text-caution" aria-hidden="true" />;
}

/** What is filled in and what is not, each line a way to the tab where it is added. */
export function Checklist({ base, items }: { base: string; items: ChecklistItem[] }) {
  const done = items.filter((i) => i.done).length;
  const groups = [
    { title: 'Needed to publish', rows: items.filter((i) => i.needed) },
    { title: 'Makes a better page', rows: items.filter((i) => !i.needed) },
  ];

  return (
    <Card padding={4}>
      <VStack gap={4}>
        <VStack gap={2}>
          <Heading level={2}>Checklist</Heading>
          <ProgressBar
            label={`${done} of ${items.length} filled in`}
            value={done}
            max={items.length}
            variant="accent"
          />
        </VStack>
        {groups.map((group) => (
          <List
            key={group.title}
            density="compact"
            hasDividers
            header={<Heading level={3}>{group.title}</Heading>}
          >
            {group.rows.map((item) => (
              <ListItem
                key={item.key}
                label={<Text>{item.label}</Text>}
                description={item.done ? 'Done' : 'Missing'}
                href={`${base}?tab=${item.tab}`}
                startContent={<Mark item={item} />}
                endContent={
                  item.done ? undefined : (
                    <Text color="accent" weight="semibold">
                      Add
                    </Text>
                  )
                }
              />
            ))}
          </List>
        ))}
      </VStack>
    </Card>
  );
}
