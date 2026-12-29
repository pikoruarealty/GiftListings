'use client';

import { Check, RefreshCw } from 'lucide-react';
import { Card } from '@astryxdesign/core/Card';
import { EmptyState } from '@astryxdesign/core/EmptyState';
import { Heading } from '@astryxdesign/core/Heading';
import { HStack } from '@astryxdesign/core/HStack';
import { proportional, Table } from '@astryxdesign/core/Table';
import { Text } from '@astryxdesign/core/Text';
import { VStack } from '@astryxdesign/core/VStack';
import type { AdminJob, AdminUnitReading } from '@/data/admin/inventory';
import { acceptReadingAction, checkUnitsAction } from '@/data/admin/inventory-actions';
import { formatDate, formatIndiaDateTime, formatInteger } from '@/lib/format';
import { Status } from './page';
import { Run } from './run';

const STATE = {
  held: { label: 'Held', variant: 'warning' },
  awaited: { label: 'Return awaited', variant: 'warning' },
  stopped: { label: 'Stopped filing', variant: 'neutral' },
  read: { label: 'Up to date', variant: 'success' },
  none: { label: 'Not read', variant: 'neutral' },
} as const;

const stateOf = (r: AdminUnitReading) =>
  STATE[r.held ? 'held' : (r.missing ?? (r.units ? 'read' : 'none'))];

type Row = AdminUnitReading & Record<string, unknown> & { no: number };

const count = (value: number | null) => <Text>{value === null ? '–' : formatInteger(value)}</Text>;

export function Job({ job }: { job: AdminJob }) {
  return (
    <HStack gap={3} vAlign="center" wrap="wrap">
      <Status
        of={
          !job.state
            ? { label: 'Not run yet', variant: 'neutral' }
            : job.overdue
              ? { label: 'Overdue', variant: 'error' }
              : job.state.ok
                ? { label: 'Ran', variant: 'success' }
                : { label: 'Failed', variant: 'error' }
        }
      />
      <Text weight="semibold">{job.label}</Text>
      {job.state ? (
        <Text type="supporting">
          {formatIndiaDateTime(job.state.ranAt)}. {job.state.summary}
          {job.overdue ? ' Check that the jobs service is running (docs/deployment.md).' : ''}
        </Text>
      ) : null}
    </HStack>
  );
}

export function UnitsView({ readings, jobs }: { readings: AdminUnitReading[]; jobs: AdminJob[] }) {
  const held = readings.filter((r) => r.held);
  const rows = readings.map((r, i) => ({ ...r, no: i + 1 }) as Row);
  return (
    <VStack gap={6}>
      <VStack gap={2}>
        <Heading level={2}>Run by itself</Heading>
        {jobs.map((job) => (
          <Job key={job.label} job={job} />
        ))}
        <Run
          label="Check units now"
          icon={<RefreshCw aria-hidden="true" />}
          action={checkUnitsAction}
        />
      </VStack>

      {held.length ? (
        <VStack gap={3}>
          <Heading level={2}>Held for you</Heading>
          {held.map((r) => (
            <Card key={r.id} padding={4}>
              <VStack gap={2}>
                <Heading level={3}>{r.project}</Heading>
                <Text>{r.held!.reasons.join(' ')}</Text>
                <Text type="supporting">
                  The filing of {formatDate(r.held!.filedOn)} has {formatInteger(r.held!.units)}{' '}
                  units, {formatInteger(r.held!.booked)} booked.
                </Text>
                <Run
                  label="Use the new filing"
                  icon={<Check aria-hidden="true" />}
                  action={() => acceptReadingAction(r.id)}
                  confirm={{
                    title: `Use the new filing for ${r.project}?`,
                    description: 'Its units replace the ones on the site.',
                  }}
                />
              </VStack>
            </Card>
          ))}
        </VStack>
      ) : null}

      <VStack gap={3}>
        <Heading level={2}>Registrations</Heading>
        {rows.length ? (
          <Card padding={5}>
            <Table
              data={rows}
              idKey="id"
              hasHover
              columns={[
                { key: 'no', header: 'Sr. no.', renderCell: (r: Row) => <Text>{r.no}</Text> },
                {
                  key: 'project',
                  header: 'Project',
                  width: proportional(2, { minWidth: 220 }),
                  renderCell: (r: Row) => (
                    <VStack gap={0}>
                      <Text weight="semibold">{r.project}</Text>
                      <Text type="supporting">
                        {r.code}
                        {r.published ? '' : ', draft'}
                      </Text>
                    </VStack>
                  ),
                },
                {
                  key: 'filedOn',
                  header: 'Filed on',
                  renderCell: (r: Row) => <Text>{r.filedOn ? formatDate(r.filedOn) : '–'}</Text>,
                },
                { key: 'units', header: 'Units', renderCell: (r: Row) => count(r.units) },
                { key: 'booked', header: 'Booked', renderCell: (r: Row) => count(r.booked) },
                {
                  key: 'open',
                  header: 'Not booked',
                  renderCell: (r: Row) =>
                    count(r.units === null ? null : r.units - (r.booked ?? 0)),
                },
                {
                  key: 'state',
                  header: 'State',
                  renderCell: (r: Row) => <Status of={stateOf(r)} />,
                },
              ]}
            />
          </Card>
        ) : (
          <EmptyState title="No project has a registration yet" isCompact />
        )}
      </VStack>
    </VStack>
  );
}
