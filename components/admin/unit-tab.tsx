'use client';

import { Text } from '@astryxdesign/core/Text';
import { VStack } from '@astryxdesign/core/VStack';
import { deleteUnitAction } from '@/data/admin/actions';
import type { AdminProject } from '@/data/admin/projects';
import { formatAreaRange, formatInrRange, formatInteger, pluralise } from '@/lib/format';
import { OFFER_MODE_LABEL } from '@/lib/rules';
import { UNIT_KIND_LABEL } from '@/lib/rules/labels';
import { Records } from './records';
import { UnitForm } from './unit-form';

type Unit = AdminProject['configurations'][number];

function Two({ top, under }: { top: React.ReactNode; under?: React.ReactNode }) {
  return (
    <VStack gap={0} className="whitespace-nowrap">
      <Text>{top}</Text>
      {under ? <Text type="supporting">{under}</Text> : null}
    </VStack>
  );
}

export function UnitTab({ projectId, units }: { projectId: string; units: Unit[] }) {
  return (
    <Records
      title={units.length ? pluralise(units.length, 'unit type') : 'Unit types'}
      addLabel="Add unit type"
      empty="No unit types yet. One is needed to publish."
      items={units}
      width={840}
      nameOf={(u) => u.label}
      remove={deleteUnitAction.bind(null, projectId)}
      columns={[
        {
          key: 'label',
          header: 'Type',
          share: 2,
          cell: (u) => (
            <Two
              top={<Text weight="semibold">{u.label}</Text>}
              under={[
                UNIT_KIND_LABEL[u.unitKind],
                u.bedrooms ? pluralise(u.bedrooms, 'bedroom') : null,
              ]
                .filter(Boolean)
                .join(' · ')}
            />
          ),
        },
        {
          key: 'size',
          header: 'Size',
          cell: (u) => (
            <Two
              top={formatAreaRange(u.carpetAreaSqft, u.carpetAreaMaxSqft, 'sqft')}
              under={
                u.reraArea ? (
                  // Short, on its own line: this column keeps each line whole.
                  <>
                    Carpet
                    <br />
                    RERA {formatInteger(u.reraArea.totalMinSqft)}
                    {u.reraArea.totalMaxSqft > u.reraArea.totalMinSqft
                      ? ` – ${formatInteger(u.reraArea.totalMaxSqft)}`
                      : ''}
                  </>
                ) : u.areaBasis === 'carpet' ? (
                  'Carpet'
                ) : (
                  'Area, kind not stated'
                )
              }
            />
          ),
        },
        {
          key: 'price',
          header: 'Price',
          cell: (u) => (
            <Two
              top={formatInrRange(u.priceMinInr, u.priceMaxInr)}
              under={u.offerModes.map((m) => OFFER_MODE_LABEL[m]).join(', ')}
            />
          ),
        },
        {
          key: 'monthly',
          header: 'A month',
          cell: (u) => (u.rentMinInr == null ? '–' : formatInrRange(u.rentMinInr, u.rentMaxInr)),
        },
        {
          key: 'count',
          header: 'Units',
          cell: (u) => (u.unitsTotal == null ? '–' : formatInteger(u.unitsTotal)),
        },
      ]}
      form={(unit, close) => <UnitForm projectId={projectId} unit={unit} onDone={close} />}
    />
  );
}
