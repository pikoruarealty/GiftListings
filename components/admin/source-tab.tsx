'use client';

import { Text } from '@astryxdesign/core/Text';
import { VStack } from '@astryxdesign/core/VStack';
import { deleteSourceAction, saveSourceAction } from '@/data/admin/part-actions';
import type { ProjectSource } from '@/data/types';
import { formatDate } from '@/lib/format';
import { COVER_LABEL, SOURCE_COVERS, SOURCE_KINDS, SOURCE_LABEL } from '@/lib/rules/sources';
import { ActionForm, DateField, Field, Pick, Tick } from './form';
import { Records } from './records';

/**
 * Where the public page says the details came from. Readings, imports and saved prices add their
 * own; this is for putting one right. GujRERA's appears by itself from the registration.
 */
export function SourceTab({ projectId, sources }: { projectId: string; sources: ProjectSource[] }) {
  return (
    <Records
      title="Sources shown on the site"
      addLabel="Add source"
      empty="No sources yet"
      items={sources.map((s) => ({ ...s, id: s.kind }))}
      nameOf={(s) => SOURCE_LABEL[s.kind]}
      remove={deleteSourceAction.bind(null, projectId)}
      columns={[
        {
          key: 'source',
          header: 'Source',
          share: 2,
          cell: (s) => (
            <VStack gap={0}>
              <Text weight="semibold">{SOURCE_LABEL[s.kind]}</Text>
              <Text type="supporting">{s.covers.map((c) => COVER_LABEL[c]).join(', ')}</Text>
            </VStack>
          ),
        },
        { key: 'asOf', header: 'As of', cell: (s) => <Text>{formatDate(s.asOf)}</Text> },
      ]}
      form={(source, close) => (
        <ActionForm
          action={saveSourceAction.bind(null, projectId, source?.kind ?? null)}
          submit={source ? 'Save source' : 'Add source'}
          onDone={close}
        >
          <Pick
            label="Source"
            name="kind"
            defaultValue={source?.kind}
            options={SOURCE_KINDS.map((k) => ({ value: k, label: SOURCE_LABEL[k] }))}
          />
          <Text type="label">Used for</Text>
          {SOURCE_COVERS.map((c) => (
            <Tick
              key={c}
              name={`cover-${c}`}
              label={COVER_LABEL[c]}
              defaultChecked={source?.covers.includes(c)}
            />
          ))}
          <DateField label="As of" name="asOf" defaultValue={source?.asOf} />
          <Field label="Address (optional)" name="url" type="url" defaultValue={source?.url} />
        </ActionForm>
      )}
    />
  );
}
