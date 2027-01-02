'use client';

import { Pause, Play } from 'lucide-react';
import { pixel, proportional, Table } from '@astryxdesign/core/Table';
import type { AdminIssue, NewsletterScreen } from '@/data/admin/newsletter';
import { pauseNewsletterAction } from '@/data/admin/newsletter-actions';
import { formatDate, formatDateRange, formatIndiaDateTime } from '@/lib/format';
import { Block, Line, Note, Stack, Status, Words } from './page';
import { Run } from './run';

export function NewsletterView({
  emailOn,
  paused,
  readers,
  waiting,
  next,
  issues,
}: NewsletterScreen) {
  const { content } = next;
  const groups = [
    {
      title: 'Newly listed',
      lines: content.projects.map((p) => ({ title: p.name, note: p.developer })),
    },
    { title: 'Articles', lines: content.articles.map((a) => ({ title: a.title, note: '' })) },
    {
      title: 'Events',
      lines: content.events.map((e) => ({
        title: e.title,
        note: formatDateRange(e.startsOn, e.endsOn),
      })),
    },
    {
      title: 'News',
      lines: content.news.map((n) => ({
        title: n.title,
        note: `${n.publisher} · ${formatDate(n.date)}`,
      })),
    },
    {
      title: 'Rules',
      lines: content.rules.map((n) => ({
        title: n.title,
        note: `${n.publisher} · ${formatDate(n.date)}`,
      })),
    },
  ].filter((g) => g.lines.length);

  return (
    <Stack gap={6}>
      {emailOn ? null : (
        <Status
          of={{
            label: 'Email is not set up: nobody can subscribe and nothing is sent',
            variant: 'warning',
          }}
        />
      )}
      <Block title="Next issue">
        <Status
          of={
            paused
              ? { label: 'Paused', variant: 'warning' }
              : next.send
                ? { label: 'Ready', variant: 'success' }
                : { label: 'Waiting', variant: 'neutral' }
          }
        />
        <Words>{next.reason}</Words>
        <Words>
          {readers} subscribed{waiting ? `, ${waiting} yet to confirm` : ''}
        </Words>
        <Run
          label={paused ? 'Resume sending' : 'Pause sending'}
          icon={paused ? <Play aria-hidden="true" /> : <Pause aria-hidden="true" />}
          action={() => pauseNewsletterAction(!paused)}
        />
        {groups.length ? (
          groups.map((group) => (
            <Stack key={group.title} gap={2}>
              <Words>
                {group.title} ({group.lines.length})
              </Words>
              {group.lines.map((line, i) => (
                <Line key={i} title={line.title} note={line.note}>
                  {null}
                </Line>
              ))}
            </Stack>
          ))
        ) : (
          <Note>Nothing new since the last issue.</Note>
        )}
      </Block>
      <Block title="Issues">
        {issues.length ? (
          <Table
            data={issues as (AdminIssue & Record<string, unknown>)[]}
            idKey="id"
            columns={[
              { key: 'number', header: 'Sr. no.', width: pixel(80) },
              {
                key: 'madeAt',
                header: 'Date',
                width: proportional(2),
                renderCell: (i) => formatIndiaDateTime(i.madeAt),
              },
              { key: 'items', header: 'Items', width: proportional(1) },
              { key: 'sent', header: 'Sent to', width: proportional(1) },
              {
                key: 'finished',
                header: 'State',
                width: proportional(1),
                renderCell: (i) => (
                  <Status
                    of={
                      i.finished
                        ? { label: 'Sent', variant: 'success' }
                        : { label: 'Sending', variant: 'accent' }
                    }
                  />
                ),
              },
            ]}
          />
        ) : (
          <Note>None has gone yet.</Note>
        )}
      </Block>
    </Stack>
  );
}
