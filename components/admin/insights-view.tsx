'use client';

import { Check, RefreshCw } from 'lucide-react';
import { Card } from '@astryxdesign/core/Card';
import { EmptyState } from '@astryxdesign/core/EmptyState';
import { Heading } from '@astryxdesign/core/Heading';
import { HStack } from '@astryxdesign/core/HStack';
import { Link } from '@astryxdesign/core/Link';
import { proportional, Table } from '@astryxdesign/core/Table';
import { Text } from '@astryxdesign/core/Text';
import { VStack } from '@astryxdesign/core/VStack';
import {
  deleteFigureAction,
  readIfscaAction,
  saveFigureAction,
} from '@/data/admin/insight-actions';
import type { AdminInsights, DueItem } from '@/data/admin/insights';
import { formatDate } from '@/lib/format';
import { IFSCA_FIGURES, IFSCA_URL, type IfscaFigure } from '@/lib/ifsca';
import { ActionForm, DateField, Field, Pick } from './form';
import { Status } from './page';
import { Records } from './records';
import { Run } from './run';
import { Job } from './units-view';

type Figure = AdminInsights['figures'][number];

const SIDES = [
  { value: 'both', label: 'Residential and Commercial' },
  { value: 'residential', label: 'Residential only' },
  { value: 'commercial', label: 'Commercial only' },
];
type IfscaRow = IfscaFigure & { id: string } & Record<string, unknown>;

function Due({ items }: { items: DueItem[] }) {
  return (
    <VStack gap={2}>
      <Heading level={2}>Due for a check</Heading>
      {items.length ? (
        items.map((item) => (
          <HStack key={item.id} gap={3} vAlign="center" wrap="wrap">
            <Status of={{ label: item.since, variant: 'warning' }} />
            <Link href={item.href}>{item.what}</Link>
          </HStack>
        ))
      ) : (
        <Text type="supporting">
          Nothing. Report figures and calculator rates come up after six months, prices after 90
          days.
        </Text>
      )}
    </VStack>
  );
}

function FigureForm({ figure, close }: { figure: Figure | undefined; close: () => void }) {
  return (
    <ActionForm
      action={saveFigureAction.bind(null, figure?.id ?? null)}
      submit={figure ? 'Save figure' : 'Add figure'}
      onDone={close}
    >
      <Field
        label="The figure, as the report writes it"
        name="value"
        defaultValue={figure?.value}
        required
      />
      <Field
        label="What it counts, in English"
        name="en"
        defaultValue={figure?.label.en}
        required
      />
      <Field label="The same in Hindi (optional)" name="hi" defaultValue={figure?.label.hi} />
      <Field label="The same in Gujarati (optional)" name="gu" defaultValue={figure?.label.gu} />
      <Field label="The report" name="sourceName" defaultValue={figure?.sourceName} required />
      <Field
        label="The report's address"
        name="sourceUrl"
        type="url"
        defaultValue={figure?.sourceUrl}
        required
      />
      <DateField label="The report's date" name="asOf" defaultValue={figure?.asOf} />
      <DateField label="Checked on (today if empty)" name="checkedOn" />
      <Pick label="Shows on" name="side" options={SIDES} defaultValue={figure?.side} />
    </ActionForm>
  );
}

export function InsightsView({ job, ifsca, figures, due }: AdminInsights) {
  const rows = (ifsca?.figures ?? []).map((f) => ({ ...f, id: f.key }) as IfscaRow);
  return (
    <VStack gap={6}>
      <Due items={due} />

      <Records
        title="From published reports"
        addLabel="Add figure"
        empty="No figures yet"
        removeNote="It is taken off the Insights page at once. This cannot be undone."
        items={figures}
        nameOf={(f) => f.label.en}
        remove={deleteFigureAction}
        columns={[
          {
            key: 'label',
            header: 'Figure',
            share: 2,
            cell: (f) => (
              <VStack gap={0}>
                <Text weight="semibold">{f.value}</Text>
                <Text type="supporting">{f.label.en}</Text>
              </VStack>
            ),
          },
          { key: 'source', header: 'Report', cell: (f) => <Text>{f.sourceName}</Text> },
          {
            key: 'side',
            header: 'Shows on',
            cell: (f) => <Text>{SIDES.find((s) => s.value === f.side)?.label}</Text>,
          },
          { key: 'asOf', header: 'Dated', cell: (f) => <Text>{formatDate(f.asOf)}</Text> },
          {
            key: 'checked',
            header: 'Checked',
            cell: (f) => (
              <Status
                of={{
                  label: formatDate(f.checkedOn) ?? '',
                  variant: f.due ? 'warning' : 'success',
                }}
              />
            ),
          },
        ]}
        form={(figure, close) => <FigureForm figure={figure} close={close} />}
      />

      <VStack gap={3}>
        <Heading level={2}>IFSCA, read by itself</Heading>
        {job ? <Job job={job} /> : null}
        <Link href={IFSCA_URL} isExternalLink>
          Open IFSCA’s page
        </Link>
        <HStack gap={3} vAlign="start" wrap="wrap">
          <Run
            label="Read now"
            icon={<RefreshCw aria-hidden="true" />}
            action={() => readIfscaAction(false)}
          />
          <Run
            label="Use what IFSCA shows now"
            icon={<Check aria-hidden="true" />}
            action={() => readIfscaAction(true)}
            confirm={{
              title: 'Use what IFSCA shows now?',
              description: 'For a change the check held back. Compare with IFSCA’s page first.',
            }}
          />
        </HStack>
        {ifsca && rows.length ? (
          <Card padding={5}>
            <VStack gap={3}>
              <Text type="supporting">Read on {formatDate(ifsca.readOn)}.</Text>
              <Table
                data={rows}
                idKey="id"
                hasHover
                columns={[
                  {
                    key: 'label',
                    header: 'Figure',
                    width: proportional(2, { minWidth: 220 }),
                    renderCell: (r: IfscaRow) => <Text>{IFSCA_FIGURES[r.key].label}</Text>,
                  },
                  {
                    key: 'value',
                    header: 'Value',
                    renderCell: (r: IfscaRow) => <Text weight="semibold">{r.value}</Text>,
                  },
                  {
                    key: 'period',
                    header: 'IFSCA’s period',
                    renderCell: (r: IfscaRow) => <Text>{r.period}</Text>,
                  },
                ]}
              />
            </VStack>
          </Card>
        ) : (
          <EmptyState title="Nothing read yet" isCompact />
        )}
      </VStack>
    </VStack>
  );
}
