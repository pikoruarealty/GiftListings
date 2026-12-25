'use client';

/** The Home banner's projects, one list a side: add, remove and drag into order. */
import { useMemo, useState, useTransition } from 'react';
import { createReorderable } from '@astryxdesign/core';
import { Plus, X } from 'lucide-react';
import { Banner } from '@astryxdesign/core/Banner';
import { Button } from '@astryxdesign/core/Button';
import { Grid } from '@astryxdesign/core/Grid';
import { HStack } from '@astryxdesign/core/HStack';
import { List, ListItem } from '@astryxdesign/core/List';
import { Selector } from '@astryxdesign/core/Selector';
import { StackItem } from '@astryxdesign/core/Stack';
import { setFeaturedAction } from '@/data/admin/part-actions';
import type { Mode } from '@/data/types';
import { Block, Words } from './page';

interface Choice {
  id: string;
  name: string;
  developer: string;
}

interface Side {
  featured: Choice[];
  others: Choice[];
}

/** Each change is saved at once; a refusal puts the list back as it was. */
function Featured({ mode, title, side }: { mode: Mode; title: string; side: Side }) {
  const all = useMemo(() => [...side.featured, ...side.others], [side]);
  const [ids, setIds] = useState(() => side.featured.map((p) => p.id));
  const [adding, setAdding] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, start] = useTransition();

  const save = (next: string[]) => {
    const before = ids;
    setIds(next);
    start(async () => {
      const result = await setFeaturedAction(mode, next);
      setError(result.error);
      if (result.error) setIds(before);
    });
  };
  const reorderable = createReorderable({
    onReorder: ({ key, to }) => {
      const next = ids.filter((id) => id !== key);
      next.splice(to, 0, String(key));
      save(next);
    },
  });

  const chosen = ids.flatMap((id) => all.find((p) => p.id === id) ?? []);
  const others = all
    .filter((p) => !ids.includes(p.id))
    .sort((a, b) => a.name.localeCompare(b.name));

  return (
    <Block title={title}>
      {error ? <Banner status="error" title={error} /> : null}
      {chosen.length ? (
        <List hasDividers reorderable={reorderable}>
          {chosen.map((p) => (
            <ListItem
              key={p.id}
              itemKey={p.id}
              label={p.name}
              description={p.developer}
              endContent={
                <Button
                  label={`Remove ${p.name}`}
                  tooltip="Remove"
                  variant="ghost"
                  isIconOnly
                  icon={<X aria-hidden="true" />}
                  isDisabled={busy}
                  onClick={() => save(ids.filter((id) => id !== p.id))}
                />
              }
            />
          ))}
        </List>
      ) : (
        <Words>None chosen: the banner shows published projects.</Words>
      )}
      {others.length ? (
        <HStack gap={2} vAlign="end" wrap="wrap">
          <StackItem size="fill">
            <Selector
              label="Add a published project"
              placeholder="Choose a project"
              options={others.map((p) => ({ value: p.id, label: p.name }))}
              value={adding}
              onChange={(v) => setAdding(v ?? '')}
              width="100%"
            />
          </StackItem>
          <Button
            label="Add"
            variant="primary"
            icon={<Plus aria-hidden="true" />}
            isDisabled={!adding || busy}
            onClick={() => {
              save([...ids, adding]);
              setAdding('');
            }}
          />
        </HStack>
      ) : null}
    </Block>
  );
}

export function HomeView({ lists }: { lists: Record<Mode, Side> }) {
  return (
    <Grid columns={{ minWidth: 340, repeat: 'fit' }} gap={6}>
      <Featured mode="residential" title="Residential" side={lists.residential} />
      <Featured mode="commercial" title="Commercial" side={lists.commercial} />
    </Grid>
  );
}
