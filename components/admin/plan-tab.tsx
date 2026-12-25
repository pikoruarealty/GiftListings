'use client';

/** Payment plans: the plan, then its steps as rows that must add up to 100%. */
import { useRef, useState } from 'react';
import { Plus, Trash2, X } from 'lucide-react';
import { Button } from '@astryxdesign/core/Button';
import { HStack } from '@astryxdesign/core/HStack';
import { StackItem } from '@astryxdesign/core/Stack';
import { Text } from '@astryxdesign/core/Text';
import { TextInput } from '@astryxdesign/core/TextInput';
import { VStack } from '@astryxdesign/core/VStack';
import { deletePlanAction, savePlanAction } from '@/data/admin/part-actions';
import type { ProjectParts } from '@/data/admin/projects';
import { stepsTotal } from '@/lib/payment-steps';
import { ActionForm, Area, DateField, Field, Pick } from './form';
import { PLAN_OPTIONS } from './options';
import { Block, Fields, Fold, Note } from './page';

type Plan = ProjectParts['plans'][number];

interface Row {
  key: number;
  percent: string;
  milestone: string;
  note: string;
}

const blank = (key: number): Row => ({ key, percent: '', milestone: '', note: '' });

function Steps({ plan }: { plan?: Plan }) {
  const [rows, setRows] = useState<Row[]>(() =>
    plan?.steps.length
      ? plan.steps.map((s, key) => ({
          key,
          percent: String(s.percent),
          milestone: s.milestone,
          note: s.dueNote ?? '',
        }))
      : [blank(0)],
  );
  const nextKey = useRef(rows.length);
  const set = (key: number, change: Partial<Row>) =>
    setRows((now) => now.map((r) => (r.key === key ? { ...r, ...change } : r)));
  const total = stepsTotal(rows.map((r) => r.percent));

  return (
    <VStack gap={3}>
      {rows.map((row, i) => {
        // The first row shows what the columns are; later rows keep the names for screen readers.
        const quiet = i > 0;
        const name = (column: string) => (quiet ? `${column}, step ${i + 1}` : column);
        return (
          <HStack key={row.key} gap={2} vAlign="end" wrap="wrap">
            <TextInput
              label={name('Percent')}
              isLabelHidden={quiet}
              htmlName="percent"
              inputMode="decimal"
              value={row.percent}
              onChange={(percent) => set(row.key, { percent })}
              width={90}
            />
            <StackItem size="fill">
              <TextInput
                label={name('Paid at')}
                isLabelHidden={quiet}
                htmlName="milestone"
                value={row.milestone}
                onChange={(milestone) => set(row.key, { milestone })}
                width="100%"
              />
            </StackItem>
            <StackItem size="fill">
              <TextInput
                label={name('Note (optional)')}
                isLabelHidden={quiet}
                htmlName="note"
                value={row.note}
                onChange={(note) => set(row.key, { note })}
                width="100%"
              />
            </StackItem>
            <Button
              label={`Remove step ${i + 1}`}
              tooltip="Remove step"
              variant="ghost"
              isIconOnly
              icon={<X aria-hidden="true" />}
              isDisabled={rows.length === 1}
              onClick={() => setRows((now) => now.filter((r) => r.key !== row.key))}
            />
          </HStack>
        );
      })}
      <HStack gap={4} vAlign="center" wrap="wrap">
        <Button
          label="Add step"
          variant="secondary"
          icon={<Plus aria-hidden="true" />}
          onClick={() => setRows((now) => [...now, blank(nextKey.current++)])}
        />
        <Text weight="semibold" hasTabularNumbers>
          {total === 100 ? 'Total 100%' : `Total ${total}% of 100%`}
        </Text>
      </HStack>
    </VStack>
  );
}

function PlanForm({ projectId, plan }: { projectId: string; plan?: Plan }) {
  return (
    <ActionForm
      action={savePlanAction.bind(null, projectId, plan?.id ?? null)}
      submit={plan ? 'Save plan' : 'Add plan'}
      icon={plan ? undefined : <Plus aria-hidden="true" />}
      clears={!plan}
    >
      <Fields>
        <Field label="Name" name="name" defaultValue={plan?.name} required />
        <Pick label="Type" name="planType" options={PLAN_OPTIONS} defaultValue={plan?.planType} />
        <DateField label="As of" name="asOf" defaultValue={plan?.asOf} />
        <Field
          label="Source"
          name="source"
          hint="Not shown on the site."
          defaultValue={plan?.source}
        />
      </Fields>
      <Area label="Notes (optional)" name="notes" rows={2} defaultValue={plan?.notes} />
      <Steps plan={plan} />
    </ActionForm>
  );
}

export function PlanTab({ projectId, plans }: { projectId: string; plans: Plan[] }) {
  return (
    <>
      {plans.length ? (
        <Block>
          {plans.map((plan) => (
            <Fold key={plan.id} title={plan.name} open={plans.length === 1}>
              <PlanForm projectId={projectId} plan={plan} />
              <ActionForm
                action={deletePlanAction.bind(null, projectId, plan.id)}
                submit="Remove plan"
                variant="ghost"
                icon={<Trash2 aria-hidden="true" />}
              />
            </Fold>
          ))}
        </Block>
      ) : null}
      <Block title="Add a payment plan">
        <Note>Shown on the project page as it is typed here.</Note>
        <PlanForm projectId={projectId} />
      </Block>
    </>
  );
}
