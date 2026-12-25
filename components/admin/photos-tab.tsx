'use client';

/**
 * A project's photos and plans, in the same sections as the public gallery: show all of them or
 * one section, and click a picture to see it large. Follows Astryx's gallery templates.
 */
import { useState, useTransition } from 'react';
import { FileImage, Pencil, Plus, Trash2 } from 'lucide-react';
import { AspectRatio } from '@astryxdesign/core/AspectRatio';
import { Banner } from '@astryxdesign/core/Banner';
import { Button } from '@astryxdesign/core/Button';
import { Card } from '@astryxdesign/core/Card';
import { ClickableCard } from '@astryxdesign/core/ClickableCard';
import { EmptyState } from '@astryxdesign/core/EmptyState';
import { Grid } from '@astryxdesign/core/Grid';
import { Heading } from '@astryxdesign/core/Heading';
import { HStack } from '@astryxdesign/core/HStack';
import { Lightbox } from '@astryxdesign/core/Lightbox';
import { StackItem } from '@astryxdesign/core/Stack';
import { Text } from '@astryxdesign/core/Text';
import { ToggleButton, ToggleButtonGroup } from '@astryxdesign/core/ToggleButton';
import { VStack } from '@astryxdesign/core/VStack';
import { deleteMediaAction, saveMediaAction } from '@/data/admin/actions';
import type { AdminProject } from '@/data/admin/projects';
import { pluralise } from '@/lib/format';
import { galleryGroups, PHOTO_SECTIONS, sectionOf } from '@/lib/gallery';
import { cn } from '@/lib/utils';
import { AddFile } from './add-file';
import { ActionForm, Field, Pick, Tick } from './form';
import { Fields, Note, Stack } from './page';
import { RecordDialogs } from './records';

type Picture = AdminProject['media'][number];

export function PhotosTab({
  projectId,
  pictures,
  units,
  brochureId,
}: {
  projectId: string;
  pictures: Picture[];
  units: AdminProject['configurations'];
  /** A brochure whose pages can be turned into pictures. */
  brochureId?: string;
}) {
  // null: closed. '': adding. Otherwise the picture being changed.
  const [editing, setEditing] = useState<string | null>(null);
  const [leaving, setLeaving] = useState<Picture | null>(null);
  const [viewing, setViewing] = useState<number | null>(null);
  const [only, setOnly] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, start] = useTransition();
  const close = () => setEditing(null);

  const groups = galleryGroups(pictures);
  const all = groups.flatMap((g) => g.items);
  // The cover is the first photo by order, whichever section it is in.
  const cover = pictures.filter((p) => p.kind === 'photo').sort((a, b) => a.sort - b.sort)[0];
  const open = all.find((p) => p.id === editing);
  // A section emptied by a removal gives way to all of them.
  const section = groups.some((g) => g.id === only) ? only! : 'all';
  const shown = section === 'all' ? groups : groups.filter((g) => g.id === section);

  /** What the picture is, so a wrong one stands out. */
  const about = (p: Picture) => {
    const unit = units.find((u) => u.id === p.configurationId);
    return [
      p.id === cover?.id ? 'Cover' : null,
      unit ? `Plan of ${unit.label}` : null,
      p.isArtistImpression ? "Artist's impression" : null,
    ]
      .filter(Boolean)
      .join(' · ');
  };

  return (
    <Card padding={5}>
      <VStack gap={6}>
        <HStack gap={3} vAlign="center" wrap="wrap">
          <StackItem size="fill">
            <Heading level={2}>
              {all.length ? pluralise(all.length, 'picture') : 'Pictures'}
            </Heading>
          </StackItem>
          {brochureId ? (
            <Button
              label="From the brochure"
              icon={<FileImage aria-hidden="true" />}
              href={`/admin/projects/${projectId}/brochure/${brochureId}`}
            />
          ) : null}
          <Button
            label="Add picture"
            variant="primary"
            icon={<Plus aria-hidden="true" />}
            onClick={() => setEditing('')}
          />
        </HStack>
        {error ? <Banner status="error" title={error} /> : null}
        {all.length ? null : <EmptyState title="No photos or plans yet" isCompact />}

        {groups.length > 1 ? (
          <ToggleButtonGroup
            label="Show"
            className="flex-wrap"
            value={section}
            onChange={(v) => setOnly(v as string | null)}
          >
            <ToggleButton value="all" label={`All (${all.length})`} />
            {groups.map((g) => (
              <ToggleButton key={g.id} value={g.id} label={`${g.label} (${g.items.length})`} />
            ))}
          </ToggleButtonGroup>
        ) : null}

        {shown.map((group) => (
          <VStack key={group.id} gap={3}>
            <Heading level={3}>{`${group.label} (${group.items.length})`}</Heading>
            <Grid columns={{ minWidth: 220, repeat: 'fill' }} gap={4}>
              {group.items.map((p, i) => (
                <VStack key={p.id} gap={1}>
                  <ClickableCard
                    label={`See ${p.title} large`}
                    padding={0}
                    onClick={() => setViewing(all.indexOf(p))}
                  >
                    <AspectRatio ratio={4 / 3}>
                      {/* Admin only, already sized for the web; next/image adds nothing here. */}
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={p.url!}
                        alt=""
                        loading="lazy"
                        // A plan is read whole; a photo fills its box.
                        className={cn(
                          'size-full',
                          group.isPlan ? 'object-contain' : 'object-cover',
                        )}
                      />
                    </AspectRatio>
                  </ClickableCard>
                  <HStack gap={1} vAlign="start">
                    <StackItem size="fill">
                      <VStack gap={0}>
                        <Text weight="semibold">{`${i + 1}. ${p.title}`}</Text>
                        <Text type="supporting">{about(p)}</Text>
                      </VStack>
                    </StackItem>
                    <Button
                      label={`Edit ${p.title}`}
                      tooltip="Edit"
                      variant="ghost"
                      isIconOnly
                      icon={<Pencil aria-hidden="true" />}
                      onClick={() => setEditing(p.id)}
                    />
                    <Button
                      label={`Remove ${p.title}`}
                      tooltip="Remove"
                      variant="ghost"
                      isIconOnly
                      icon={<Trash2 aria-hidden="true" />}
                      isDisabled={busy}
                      onClick={() => setLeaving(p)}
                    />
                  </HStack>
                </VStack>
              ))}
            </Grid>
          </VStack>
        ))}
      </VStack>

      {viewing !== null && all.length ? (
        <Lightbox
          isOpen
          onOpenChange={(o) => !o && setViewing(null)}
          media={all.map((p) => ({ src: p.url!, alt: p.title, caption: p.title }))}
          index={viewing}
          onIndexChange={setViewing}
          hasZoom
        />
      ) : null}

      <RecordDialogs
        editing={editing}
        title={open ? `Edit ${open.title}` : 'Add picture'}
        onClose={close}
        form={() =>
          open ? (
            <Stack>
              <ActionForm
                action={saveMediaAction.bind(null, projectId, open.id)}
                submit="Save picture"
                onDone={close}
              >
                <Fields min={260}>
                  <Field label="Title" name="title" defaultValue={open.title} required />
                  <Field label="Order" name="sort" inputMode="numeric" defaultValue={open.sort} />
                  {open.kind === 'photo' ? (
                    <Pick
                      label="Section"
                      name="category"
                      blank="Not sorted"
                      options={PHOTO_SECTIONS}
                      defaultValue={sectionOf(open.category)}
                    />
                  ) : null}
                </Fields>
                <Tick
                  name="artist"
                  label="Artist's impression"
                  defaultChecked={open.isArtistImpression}
                />
              </ActionForm>
              <Note>The photo with the lowest order is the project&apos;s cover.</Note>
            </Stack>
          ) : (
            <AddFile projectId={projectId} units={units} onDone={close} />
          )
        }
        leaving={leaving?.title ?? null}
        onKeep={() => setLeaving(null)}
        onRemove={() => {
          const id = leaving!.id;
          setLeaving(null);
          start(async () => setError((await deleteMediaAction(projectId, id)).error));
        }}
      />
    </Card>
  );
}
