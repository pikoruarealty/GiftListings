'use client';

import { useState, useTransition } from 'react';
import { BellOff } from 'lucide-react';
import { Banner } from '@astryxdesign/core/Banner';
import { Button } from '@astryxdesign/core/Button';
import { EmptyState } from '@astryxdesign/core/EmptyState';
import { Heading } from '@astryxdesign/core/Heading';
import { HStack } from '@astryxdesign/core/HStack';
import { List, ListItem } from '@astryxdesign/core/List';
import { StatusDot } from '@astryxdesign/core/StatusDot';
import { Table } from '@astryxdesign/core/Table';
import { Text } from '@astryxdesign/core/Text';
import { VStack } from '@astryxdesign/core/VStack';
import type { AdminAlert } from '@/data/admin/alerts';
import { stopAlertAsAdminAction } from '@/data/admin/alert-actions';
import { formatIndiaDateTime } from '@/lib/format';
import { formatPhone } from '@/lib/phone';
import { Status } from './page';

const STATE = {
  on: { label: 'On', variant: 'success' },
  waiting: { label: 'Not confirmed', variant: 'warning' },
  off: { label: 'Off', variant: 'neutral' },
} as const;

type Row = AdminAlert & Record<string, unknown>;

const contact = (a: AdminAlert) => (a.channel === 'whatsapp' ? formatPhone(a.contact) : a.contact);
const by = (a: AdminAlert) => (a.channel === 'whatsapp' ? 'WhatsApp' : 'Email');

/** What is asked for most, among the alerts that are running. */
function popular(alerts: AdminAlert[]): [string, number][] {
  const counts = new Map<string, number>();
  for (const a of alerts) {
    if (a.state !== 'on') continue;
    for (const want of a.wants) counts.set(want, (counts.get(want) ?? 0) + 1);
  }
  return [...counts].sort((a, b) => b[1] - a[1]).slice(0, 8);
}

function Stop({ alert, onError }: { alert: AdminAlert; onError: (e: string | null) => void }) {
  const [busy, start] = useTransition();
  if (alert.state === 'off') return null;
  return (
    <Button
      label="Stop"
      size="sm"
      icon={<BellOff aria-hidden="true" />}
      isDisabled={busy}
      onClick={() => start(async () => onError((await stopAlertAsAdminAction(alert.id)).error))}
    />
  );
}

export function AlertsView({ alerts, missing }: { alerts: AdminAlert[]; missing: string[] }) {
  const [error, setError] = useState<string | null>(null);
  const top = popular(alerts);
  const rows = alerts as Row[];

  return (
    <VStack gap={5}>
      {missing.length ? (
        <HStack gap={2} vAlign="center">
          <StatusDot variant="warning" label="Not set up" />
          <Text color="secondary">
            Not set up yet, so nothing is sent on the live site: {missing.join(' and ')}. The keys
            are listed in docs/deployment.md.
          </Text>
        </HStack>
      ) : null}
      {error ? <Banner status="error" title={error} /> : null}
      {!alerts.length ? (
        <EmptyState
          title="No alerts yet"
          description="When a visitor asks to be told about new projects, it appears here."
        />
      ) : (
        <>
          {top.length ? (
            <VStack gap={2}>
              <Heading level={2}>Asked for most</Heading>
              <HStack gap={4} wrap="wrap">
                {top.map(([want, count]) => (
                  <Text key={want}>
                    {want} <Text color="secondary">× {count}</Text>
                  </Text>
                ))}
              </HStack>
            </VStack>
          ) : null}
          {/* A table needs width: on a phone the same alerts are a list. */}
          <div className="lg:hidden">
            <List hasDividers>
              {alerts.map((a) => (
                <ListItem
                  key={a.id}
                  label={contact(a)}
                  description={`${by(a)} · ${a.wants.join(', ')} · ${STATE[a.state].label}`}
                  endContent={<Stop alert={a} onError={setError} />}
                />
              ))}
            </List>
          </div>
          <div className="max-lg:hidden">
            <Table
              data={rows}
              idKey="id"
              hasHover
              verticalAlign="top"
              columns={[
                {
                  key: 'contact',
                  header: 'Person',
                  renderCell: (a: Row) => (
                    <VStack gap={0}>
                      <Text>{contact(a)}</Text>
                      <Text type="supporting">{by(a)}</Text>
                    </VStack>
                  ),
                },
                {
                  key: 'wants',
                  header: 'Asked for',
                  renderCell: (a: Row) => (
                    <VStack gap={0}>
                      <Text>{a.wants.join(', ')}</Text>
                      <Text type="supporting">{a.matching} match now</Text>
                    </VStack>
                  ),
                },
                {
                  key: 'setAt',
                  header: 'Set on',
                  renderCell: (a: Row) => <Text>{formatIndiaDateTime(a.setAt)}</Text>,
                },
                {
                  key: 'lastSentAt',
                  header: 'Last message',
                  renderCell: (a: Row) => (
                    <Text>{a.lastSentAt ? formatIndiaDateTime(a.lastSentAt) : 'None yet'}</Text>
                  ),
                },
                {
                  key: 'state',
                  header: 'State',
                  renderCell: (a: Row) => <Status of={STATE[a.state]} />,
                },
                {
                  key: 'stop',
                  header: '',
                  renderCell: (a: Row) => <Stop alert={a} onError={setError} />,
                },
              ]}
            />
          </div>
        </>
      )}
    </VStack>
  );
}
