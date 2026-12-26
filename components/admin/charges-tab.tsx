'use client';

import { Text } from '@astryxdesign/core/Text';
import { VStack } from '@astryxdesign/core/VStack';
import { deleteChargeAction, saveChargeAction } from '@/data/admin/part-actions';
import type { ProjectCharge } from '@/data/types';
import { BASIS_LABEL, TAX_LABEL } from '@/lib/calc/project-charges';
import { formatNumber } from '@/lib/format';
import { ActionForm, Field, Pick, Tick } from './form';
import { Records } from './records';

const choices = (labels: Record<string, string>) =>
  Object.entries(labels).map(([value, label]) => ({ value, label }));

/**
 * The developer's charges over the basic rate. The price sheet calculator fills itself with
 * these; GST, stamp duty and registration are not entered here (Calculator rates).
 */
export function ChargesTab({
  projectId,
  charges,
}: {
  projectId: string;
  charges: ProjectCharge[];
}) {
  return (
    <Records
      title="Charges over the basic rate"
      addLabel="Add charge"
      empty="No charges yet"
      items={charges}
      nameOf={(c) => c.label}
      remove={deleteChargeAction.bind(null, projectId)}
      columns={[
        {
          key: 'label',
          header: 'Charge',
          share: 2,
          cell: (c) => (
            <VStack gap={0}>
              <Text weight="semibold">{c.label}</Text>
              <Text type="supporting">
                GST: {TAX_LABEL[c.tax].toLowerCase()}
                {c.inAgreement ? ' · in the agreement' : ''}
              </Text>
            </VStack>
          ),
        },
        {
          key: 'amount',
          header: 'Amount',
          cell: (c) => (
            <Text>
              {c.amount == null
                ? 'Not known'
                : `${formatNumber(c.amount)} (${BASIS_LABEL[c.basis]})`}
            </Text>
          ),
        },
      ]}
      form={(charge, close) => (
        <ActionForm
          action={saveChargeAction.bind(null, projectId, charge?.id ?? null)}
          submit={charge ? 'Save charge' : 'Add charge'}
          onDone={close}
        >
          <Field label="Charge" name="label" defaultValue={charge?.label} required />
          <Field
            label="Amount"
            name="amount"
            inputMode="decimal"
            hint="Leave empty if the figure is not known."
            defaultValue={charge?.amount}
          />
          <Pick
            label="Charged"
            name="basis"
            defaultValue={charge?.basis ?? 'fixed'}
            options={choices(BASIS_LABEL)}
          />
          <Pick label="GST" name="tax" defaultValue={charge?.tax} options={choices(TAX_LABEL)} />
          <Tick
            name="inAgreement"
            label="Part of the price in the sale agreement"
            defaultChecked={charge?.inAgreement ?? true}
          />
        </ActionForm>
      )}
    />
  );
}
