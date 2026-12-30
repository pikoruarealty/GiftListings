'use client';

import { Heading } from '@astryxdesign/core/Heading';
import { HStack } from '@astryxdesign/core/HStack';
import { Link } from '@astryxdesign/core/Link';
import { VStack } from '@astryxdesign/core/VStack';
import type { DueItem } from '@/data/admin/due';
import { Status } from './page';

/** Typed figures to check again. Nothing shows while nothing is due. */
export function DueList({ items }: { items: DueItem[] }) {
  if (!items.length) return null;
  return (
    <VStack gap={2}>
      <Heading level={2}>Due for a check</Heading>
      <HStack gap={5} wrap="wrap">
        {items.map((item) => (
          <HStack key={item.id} gap={2} vAlign="center" wrap="wrap">
            <Status of={{ label: item.since, variant: 'warning' }} />
            <Link href={item.href}>{item.what}</Link>
          </HStack>
        ))}
      </HStack>
    </VStack>
  );
}
