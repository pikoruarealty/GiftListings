'use client';

/** Records kept in an order the person sets: each folds open, with arrows to move it. */
import { useState, useTransition } from 'react';
import { ArrowDown, ArrowUp } from 'lucide-react';
import { Banner } from '@astryxdesign/core/Banner';
import { Button } from '@astryxdesign/core/Button';
import { HStack } from '@astryxdesign/core/HStack';
import { StackItem } from '@astryxdesign/core/Stack';
import { VStack } from '@astryxdesign/core/VStack';
import type { ActionState } from './form';
import { Block, Fold } from './page';

export function Ordered({
  title,
  items,
  move,
}: {
  title: string;
  items: { id: string; title: string; body: React.ReactNode }[];
  move: (id: string, direction: -1 | 1) => Promise<ActionState>;
}) {
  const [busy, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const go = (id: string, direction: -1 | 1) =>
    start(async () => setError((await move(id, direction)).error));

  return (
    <Block title={title}>
      {error ? <Banner status="error" title={error} /> : null}
      <VStack gap={2}>
        {items.map((item, i) => (
          <HStack key={item.id} gap={1} vAlign="start">
            <StackItem size="fill">
              {/* The padding lines the title up with the arrows beside it. */}
              <VStack paddingBlock={2}>
                <Fold title={item.title}>{item.body}</Fold>
              </VStack>
            </StackItem>
            {(
              [
                [-1, 'up', ArrowUp, i === 0],
                [1, 'down', ArrowDown, i === items.length - 1],
              ] as const
            ).map(([direction, word, Arrow, atEnd]) => (
              <Button
                key={word}
                label={`Move ${item.title} ${word}`}
                tooltip={`Move ${word}`}
                variant="ghost"
                isIconOnly
                icon={<Arrow aria-hidden="true" />}
                isDisabled={atEnd || busy}
                onClick={() => go(item.id, direction)}
              />
            ))}
          </HStack>
        ))}
      </VStack>
    </Block>
  );
}
