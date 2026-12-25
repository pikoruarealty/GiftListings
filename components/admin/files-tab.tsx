'use client';

/** A project's brochure and price sheet. Pictures have their own tab. */
import { Text } from '@astryxdesign/core/Text';
import { VStack } from '@astryxdesign/core/VStack';
import { deleteMediaAction, saveMediaAction } from '@/data/admin/actions';
import type { AdminProject } from '@/data/admin/projects';
import { pluralise } from '@/lib/format';
import { AddFile } from './add-file';
import { ActionForm, Field } from './form';
import { FILE_OPTIONS } from './options';
import { Fields, OpenLink } from './page';
import { Records } from './records';

type File = AdminProject['media'][number];

const kindLabel = (kind: string) => FILE_OPTIONS.find((o) => o.value === kind)?.label ?? kind;

export function FilesTab({ projectId, files }: { projectId: string; files: File[] }) {
  return (
    <Records
      title={files.length ? pluralise(files.length, 'document') : 'Documents'}
      addLabel="Add document"
      empty="No brochure or price sheet yet"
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
        {
          key: 'title',
          header: 'Title',
          share: 3,
          cell: (f) => (
            <VStack gap={0}>
              <Text weight="semibold">{f.title}</Text>
              <Text type="supporting">{kindLabel(f.kind)}</Text>
            </VStack>
          ),
        },
        { key: 'order', header: 'Order', cell: (f) => f.sort },
      ]}
      form={(file, close) =>
        file ? (
          <ActionForm
            action={saveMediaAction.bind(null, projectId, file.id)}
            submit="Save file"
            onDone={close}
          >
            <Fields min={260}>
              <Field label="Title" name="title" defaultValue={file.title} required />
              <Field label="Order" name="sort" inputMode="numeric" defaultValue={file.sort} />
            </Fields>
          </ActionForm>
        ) : (
          <AddFile projectId={projectId} documents onDone={close} />
        )
      }
    />
  );
}
