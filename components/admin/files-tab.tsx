'use client';

/** A project's pictures and documents, with a thumbnail for each. */
import { useState } from 'react';
import { FileText } from 'lucide-react';
import { Text } from '@astryxdesign/core/Text';
import { VStack } from '@astryxdesign/core/VStack';
import { deleteMediaAction, saveMediaAction, uploadAction } from '@/data/admin/actions';
import type { AdminProject } from '@/data/admin/projects';
import { pluralise } from '@/lib/format';
import { ActionForm, Field, Pick, Tick, UploadForm } from './form';
import { FILE_OPTIONS } from './options';
import { Fields, Note, OpenLink, Stack } from './page';
import { Records } from './records';

type File = AdminProject['media'][number];
type Unit = AdminProject['configurations'][number];

const kindLabel = (kind: string) => FILE_OPTIONS.find((o) => o.value === kind)?.label ?? kind;
const isPicture = (file: File) => file.accessTier === 'open' && !!file.url;

function Thumbnail({ file }: { file: File }) {
  return (
    <span className="flex h-[56px] w-[84px] items-center justify-center overflow-hidden rounded-sm bg-surface-container-low">
      {isPicture(file) ? (
        // Admin only, already sized for the web; next/image adds nothing here.
        // eslint-disable-next-line @next/next/no-img-element
        <img src={file.url!} alt="" loading="lazy" className="size-full object-cover" />
      ) : (
        <FileText className="size-6 text-on-surface-variant" aria-hidden="true" />
      )}
    </span>
  );
}

function AddFile({
  projectId,
  units,
  onDone,
}: {
  projectId: string;
  units: Unit[];
  onDone: () => void;
}) {
  const [kind, setKind] = useState('photo');
  const document = kind === 'brochure' || kind === 'price_sheet';
  return (
    <UploadForm action={uploadAction.bind(null, projectId)} onDone={onDone}>
      <Fields min={260}>
        <Pick label="What it is" name="kind" options={FILE_OPTIONS} onPick={setKind} />
        <Field label="Title (optional)" name="title" />
        {kind === 'floor_plan' ? (
          <Pick
            label="Floor plan of"
            name="configurationId"
            blank="Not a unit plan"
            options={units.map((c) => ({ value: c.id, label: c.label }))}
          />
        ) : null}
        <Field label="Order (optional)" name="sort" inputMode="numeric" />
      </Fields>
      {document ? (
        <Note>
          A brochure must not carry the developer&apos;s phone or email: remove those pages first.
        </Note>
      ) : (
        <Tick name="artist" label="Artist's impression" />
      )}
    </UploadForm>
  );
}

export function FilesTab({
  projectId,
  files,
  units,
}: {
  projectId: string;
  files: File[];
  units: Unit[];
}) {
  return (
    <Records
      title={files.length ? pluralise(files.length, 'file') : 'Files'}
      addLabel="Add file"
      empty="No pictures or documents yet"
      items={files}
      nameOf={(f) => f.title}
      remove={deleteMediaAction.bind(null, projectId)}
      extra={(f) =>
        f.url?.endsWith('.pdf') ? (
          <OpenLink href={`/admin/projects/${projectId}/brochure/${f.id}`} label="Pages" />
        ) : f.url ? (
          <OpenLink href={f.url} label="View" newTab />
        ) : null
      }
      columns={[
        { key: 'thumb', header: 'Preview', cell: (f) => <Thumbnail file={f} /> },
        {
          key: 'title',
          header: 'Title',
          share: 3,
          cell: (f) => (
            <VStack gap={0}>
              <Text weight="semibold">{f.title}</Text>
              <Text type="supporting">
                {[
                  kindLabel(f.kind),
                  f.category,
                  f.isArtistImpression ? "artist's impression" : null,
                ]
                  .filter(Boolean)
                  .join(' · ')}
              </Text>
            </VStack>
          ),
        },
        { key: 'order', header: 'Order', cell: (f) => f.sort },
      ]}
      form={(file, close) =>
        file ? (
          <Stack>
            <ActionForm
              action={saveMediaAction.bind(null, projectId, file.id)}
              submit="Save file"
              onDone={close}
            >
              <Fields min={260}>
                <Field label="Title" name="title" defaultValue={file.title} required />
                <Field label="Order" name="sort" inputMode="numeric" defaultValue={file.sort} />
              </Fields>
              <Tick
                name="artist"
                label="Artist's impression"
                defaultChecked={file.isArtistImpression}
              />
            </ActionForm>
            <Note>The picture with the lowest order is the project&apos;s cover.</Note>
          </Stack>
        ) : (
          <AddFile projectId={projectId} units={units} onDone={close} />
        )
      }
    />
  );
}
