'use client';

import { Plus, Trash2 } from 'lucide-react';
import { VStack } from '@astryxdesign/core/VStack';
import { deleteTowerAction, moveTowerAction, saveTowerAction } from '@/data/admin/part-actions';
import type { ProjectParts } from '@/data/admin/projects';
import { pluralise } from '@/lib/format';
import { ActionForm, DateField, Field, Pick } from './form';
import { BUILD_OPTIONS } from './options';
import { Ordered } from './ordered';
import { Block, Fields, Note } from './page';

function TowerForm({
  projectId,
  tower,
}: {
  projectId: string;
  tower?: ProjectParts['towers'][number];
}) {
  return (
    <ActionForm
      action={saveTowerAction.bind(null, projectId, tower?.id ?? null)}
      submit={tower ? 'Save tower' : 'Add tower'}
      icon={tower ? undefined : <Plus aria-hidden="true" />}
      clears={!tower}
    >
      <Fields min={200}>
        <Field label="Name (e.g. Tower A)" name="name" defaultValue={tower?.name} required />
        <Field label="Floors" name="floors" inputMode="numeric" defaultValue={tower?.floors} />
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
        <Pick
          label="Status"
          name="constructionStatus"
          options={BUILD_OPTIONS}
          defaultValue={tower?.constructionStatus}
        />
        <Field
          label="Progress, %"
          name="progressPct"
          inputMode="decimal"
          defaultValue={tower?.progressPct}
        />
        <DateField
          label="Expected or completed on"
          name="expectedCompletion"
          defaultValue={tower?.expectedCompletion}
        />
      </Fields>
    </ActionForm>
  );
}

export function TowerTab({
  projectId,
  towers,
}: {
  projectId: string;
  towers: ProjectParts['towers'];
}) {
  return (
    <>
      {towers.length ? (
        <Ordered
          title={pluralise(towers.length, 'tower')}
          move={moveTowerAction.bind(null, projectId)}
          items={towers.map((tower) => ({
            id: tower.id,
            title: tower.name,
            body: (
              <VStack gap={2}>
                <TowerForm projectId={projectId} tower={tower} />
                <ActionForm
                  action={deleteTowerAction.bind(null, projectId, tower.id)}
                  submit="Remove tower"
                  variant="ghost"
                  icon={<Trash2 aria-hidden="true" />}
                />
              </VStack>
            ),
          }))}
        />
      ) : null}
      <Block title="Add a tower">
        <Note>Leave a figure empty when it is not known.</Note>
        <TowerForm projectId={projectId} />
      </Block>
    </>
  );
}
