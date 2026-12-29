'use client';

import { useState } from 'react';
import { Text } from '@astryxdesign/core/Text';
import { deleteTowerAction, moveTowerAction, saveTowerAction } from '@/data/admin/part-actions';
import type { ProjectParts } from '@/data/admin/projects';
import { formatInteger, formatMonthYear, pluralise } from '@/lib/format';
import { CONSTRUCTION_LABEL } from '@/lib/rules/labels';
import { ActionForm, DateField, Field, Pick } from './form';
import { BUILD_OPTIONS } from './options';
import { Fields, Note, Stack, Status } from './page';
import { Records } from './records';

type Tower = ProjectParts['towers'][number];

const STATE = {
  completed: 'success',
  under_construction: 'warning',
  not_started: 'neutral',
} as const;

const number = (value: number | null) => (value == null ? '–' : formatInteger(value));

function TowerForm({
  projectId,
  tower,
  onDone,
}: {
  projectId: string;
  tower?: Tower;
  onDone: () => void;
}) {
  const [picked, setPicked] = useState<string | null>(null);
  const done = (picked ?? tower?.constructionStatus ?? BUILD_OPTIONS[0]?.value) === 'completed';
  // Picking "Completed" fills 100; a saved figure shows otherwise. Either can be typed over.
  const progress = picked === 'completed' ? 100 : (tower?.progressPct ?? (done ? 100 : undefined));
  return (
    <Stack>
      <Note>Leave a figure empty when it is not known.</Note>
      <ActionForm
        action={saveTowerAction.bind(null, projectId, tower?.id ?? null)}
        submit={tower ? 'Save tower' : 'Add tower'}
        onDone={onDone}
      >
        <Fields min={200}>
          <Field label="Name (e.g. Tower A)" name="name" defaultValue={tower?.name} required />
          <Pick
            label="Status"
            name="constructionStatus"
            options={BUILD_OPTIONS}
            defaultValue={tower?.constructionStatus}
            onPick={setPicked}
          />
          <Field label="Floors" name="floors" inputMode="numeric" defaultValue={tower?.floors} />
          <Field
            // A new key starts the box again with the new default.
            key={done ? 'done' : 'open'}
            label="Progress, %"
            name="progressPct"
            inputMode="decimal"
            defaultValue={progress}
          />
          <Field
            label="Units in total"
            name="unitsTotal"
            inputMode="numeric"
            defaultValue={tower?.unitsTotal}
          />
          <Field
            label="Available (behind the code)"
            name="unitsAvailable"
            inputMode="numeric"
            defaultValue={tower?.unitsAvailable}
          />
          <DateField
            label="Expected or completed on"
            name="expectedCompletion"
            defaultValue={tower?.expectedCompletion}
          />
        </Fields>
      </ActionForm>
    </Stack>
  );
}

export function TowerTab({ projectId, towers }: { projectId: string; towers: Tower[] }) {
  return (
    <Records
      title={towers.length ? pluralise(towers.length, 'tower') : 'Towers'}
      addLabel="Add tower"
      empty="No towers listed yet"
      items={towers}
      nameOf={(w) => w.name}
      move={moveTowerAction.bind(null, projectId)}
      remove={deleteTowerAction.bind(null, projectId)}
      columns={[
        { key: 'name', header: 'Tower', cell: (w) => <Text weight="semibold">{w.name}</Text> },
        {
          key: 'status',
          header: 'Status',
          cell: (w) => (
            <Status
              of={{
                label: CONSTRUCTION_LABEL[w.constructionStatus],
                variant: STATE[w.constructionStatus],
              }}
            />
          ),
        },
        { key: 'floors', header: 'Floors', cell: (w) => number(w.floors) },
        { key: 'units', header: 'Units', cell: (w) => number(w.unitsTotal) },
        { key: 'free', header: 'Available', cell: (w) => number(w.unitsAvailable) },
        {
          key: 'progress',
          header: 'Progress',
          cell: (w) => (w.progressPct == null ? '–' : `${w.progressPct}%`),
        },
        {
          key: 'due',
          header: 'Expected',
          cell: (w) => formatMonthYear(w.expectedCompletion) ?? '–',
        },
      ]}
      form={(tower, close) => <TowerForm projectId={projectId} tower={tower} onDone={close} />}
    />
  );
}
