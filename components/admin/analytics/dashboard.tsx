'use client';

/** How the site is used (ported from PropCompare): traffic, where people stop, what draws them. */
import { useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { Download } from 'lucide-react';
import { Button } from '@astryxdesign/core/Button';
import { EmptyState } from '@astryxdesign/core/EmptyState';
import { Grid } from '@astryxdesign/core/Grid';
import { HStack } from '@astryxdesign/core/HStack';
import { Link } from '@astryxdesign/core/Link';
import { ProgressBar } from '@astryxdesign/core/ProgressBar';
import { SegmentedControl, SegmentedControlItem } from '@astryxdesign/core/SegmentedControl';
import { Text } from '@astryxdesign/core/Text';
import { VStack } from '@astryxdesign/core/VStack';
import type { AnalyticsFigures } from '@/data/admin/analytics';
import { change, PERIODS, type GroupRow, type Period } from '@/lib/analytics/dashboard';
import { duration, percent } from '@/lib/analytics/format';
import { ACTION_LABEL, SCREEN_LABEL } from '@/lib/analytics/visitors';
import { Columns, Figure, Figures, Part, WeekHeat } from './parts';

const PERIOD_LABEL: Record<Period, string> = {
  7: '7 days',
  30: '30 days',
  90: '90 days',
  365: '12 months',
};

const REQUEST: Record<string, string> = {
  brochure: 'Brochure',
  price_details: 'Price sheet',
  units: 'Unit list',
  general: 'Question',
  callback: 'Call back',
  whatsapp: 'WhatsApp',
  quotation: 'Quotation',
  virtual_tour: 'Virtual tour',
  site_visit: 'Site visit',
};

const WORDS: Record<string, string> = {
  phone: 'Phone',
  computer: 'Computer or tablet',
  residential: 'Residential',
  commercial: 'Commercial',
  mixed: 'Mixed use',
  retail: 'Retail',
  hospitality: 'Hospitality',
};

export function AnalyticsDashboard({ data, days }: { data: AnalyticsFigures; days: Period }) {
  const router = useRouter();
  const [busy, start] = useTransition();
  const o = data.overview;
  const was = data.previous;
  const visitors = (query?: string) =>
    `/admin/analytics/visitors?days=${days}${query ? `&${query}` : ''}`;
  const moved = (now: number, before: number) => change(now, before) ?? undefined;

  const groups = (rows: (GroupRow & { projects?: number })[], query?: string) =>
    rows.slice(0, 12).map((r) => ({
      id: r.key,
      label: WORDS[r.key] ?? r.key,
      href: query ? visitors(`${query}=${encodeURIComponent(r.key)}`) : undefined,
      columns: [
        { header: 'Visitors', value: r.visitors },
        { header: 'Requests', value: r.sent },
        ...(r.projects === undefined ? [] : [{ header: 'Projects', value: r.projects }]),
      ],
    }));

  const requests = [...new Set(data.requests.map((r) => r.kind))].map((kind) => {
    const mine = data.requests.filter((r) => r.kind === kind);
    const of = (statuses: string[]) =>
      mine.filter((r) => statuses.includes(r.status)).reduce((sum, r) => sum + r.n, 0);
    return {
      id: kind,
      label: REQUEST[kind] ?? kind,
      columns: [
        { header: 'Asked', value: mine.reduce((sum, r) => sum + r.n, 0) },
        { header: 'New', value: of(['new', 'requested']) },
        { header: 'Cancelled', value: of(['cancelled']) },
      ],
    };
  });

  return (
    <VStack gap={10}>
      <HStack gap={3} vAlign="center" wrap="wrap">
        <div className="relative max-w-full overflow-x-auto">
          <div className="w-max">
            <SegmentedControl
              label="Period"
              value={String(days)}
              onChange={(v) => start(() => router.replace(`/admin/analytics?days=${v}`))}
            >
              {PERIODS.map((p) => (
                <SegmentedControlItem key={p} value={String(p)} label={PERIOD_LABEL[p]} />
              ))}
            </SegmentedControl>
          </div>
        </div>
        <Button
          label="Download CSV"
          variant="secondary"
          href={`/admin/analytics/export?days=${days}`}
          icon={<Download aria-hidden="true" />}
        />
        <Button label="All visitors" variant="secondary" href={visitors()} />
        {busy ? <Text color="secondary">Loading</Text> : null}
        {data.cut ? (
          <Text color="secondary">Too many records: only the newest are counted.</Text>
        ) : null}
      </HStack>

      {!o.visits ? (
        <EmptyState
          title="No visits recorded in this period"
          description="Figures appear as people who accepted the browsing record use the site."
        />
      ) : (
        <>
          <Grid columns={{ minWidth: 150, repeat: 'fill' }} gap={3}>
            <Figure
              label="Visitors"
              value={String(o.visitors)}
              note={moved(o.visitors, was.visitors)}
            />
            <Figure label="Visits" value={String(o.visits)} note={moved(o.visits, was.visits)} />
            <Figure
              label="Came back"
              value={String(o.returning)}
              note={`${percent(o.returning, o.visitors)} came on two or more days`}
            />
            <Figure
              label="Time per visit"
              value={duration(o.medianVisitSeconds)}
              note={`Median. Before: ${duration(was.medianVisitSeconds)}`}
            />
            <Figure
              label="Time per project"
              value={duration(o.medianProjectSeconds)}
              note={`Median. Before: ${duration(was.medianProjectSeconds)}`}
            />
            <Figure
              label="Project views"
              value={String(o.projectViews)}
              note={moved(o.projectViews, was.projectViews)}
            />
            <Figure label="Requests sent" value={String(o.sent)} note={moved(o.sent, was.sent)} />
            <Figure
              label="Call and WhatsApp"
              value={String(o.calls + o.whatsapps)}
              note={`${o.calls} call, ${o.whatsapps} WhatsApp`}
            />
          </Grid>

          {data.insights.length ? (
            <Part title="What stands out">
              <VStack gap={2}>
                {data.insights.map((insight) => (
                  <HStack key={insight.text} gap={2} wrap="wrap">
                    <Text>{insight.text}</Text>
                    {insight.query ? <Link href={visitors(insight.query)}>See them</Link> : null}
                  </HStack>
                ))}
              </VStack>
            </Part>
          ) : null}

          <Part title="Visitors per day">
            <Columns
              values={data.days.map((d) => d.visitors)}
              names={data.days.map((d) => `${d.day.slice(8)}/${d.day.slice(5, 7)}`)}
              unit="visitors"
              every={Math.ceil(data.days.length / 6)}
            />
          </Part>

          <Grid columns={{ minWidth: 320, repeat: 'fit' }} gap={6}>
            <Part title="By hour" note="Visits active in each hour, India time.">
              <Columns
                values={data.hours}
                names={data.hours.map((_, h) => String(h))}
                unit="visits"
                every={3}
              />
            </Part>
            <Part title="Day by hour" note="Darker means more visits: when to be at the phones.">
              <WeekHeat cells={data.week} />
            </Part>
          </Grid>

          <Part title="Where people stop" note="Visitors reaching each step.">
            <VStack gap={3} maxWidth={720}>
              {data.funnel.map((step, i) => (
                <VStack key={step.key} gap={1}>
                  <HStack gap={2} wrap="wrap">
                    <Text>
                      {step.label}: {step.visitors}
                      {i
                        ? `, ${percent(step.visitors, data.funnel[i - 1]!.visitors)} of the step above`
                        : ''}
                    </Text>
                    {step.stopped ? (
                      <Link href={visitors(`stopped=${step.key}`)}>
                        {step.stopped} stopped here
                      </Link>
                    ) : null}
                  </HStack>
                  <ProgressBar
                    label={step.label}
                    isLabelHidden
                    value={step.visitors}
                    max={Math.max(1, data.funnel[0]!.visitors)}
                  />
                </VStack>
              ))}
              <Text color="secondary">
                Visits that asked for a one-time code and sent nothing: {data.codeNotSent}.
              </Text>
            </VStack>
          </Part>

          <Part
            title="Each project"
            note="Time is the median spent on the project within one visit."
          >
            <Figures
              head="Project"
              empty="No project has been opened."
              rows={data.projects.slice(0, 40).map((p) => ({
                id: p.slug,
                label: p.name,
                href: visitors(`project=${p.slug}`),
                columns: [
                  { header: 'Views', value: p.views },
                  { header: 'Visitors', value: p.visitors },
                  { header: 'Time', value: duration(p.medianSeconds) },
                  { header: 'Photos', value: p.photos },
                  { header: 'Files', value: p.brochures },
                  { header: 'Saves', value: p.saves },
                  { header: 'Forms', value: p.forms },
                  { header: 'Sent', value: p.sent },
                ],
              }))}
            />
          </Part>

          <Grid columns={{ minWidth: 320, repeat: 'fit' }} gap={6}>
            <Part title="By developer">
              <Figures
                narrow
                head="Developer"
                empty="Nothing yet."
                rows={groups(data.developers)}
              />
            </Part>
            <Part title="By block">
              <Figures narrow head="Block" empty="Nothing yet." rows={groups(data.blocks)} />
            </Part>
            <Part title="Residential or commercial">
              <Figures narrow head="Use" empty="Nothing yet." rows={groups(data.uses)} />
            </Part>
            <Part title="What people tap">
              <Figures
                narrow
                head="Tapped"
                empty="Nothing yet."
                rows={data.taps.map((t) => ({
                  id: t.action,
                  label: ACTION_LABEL[t.action],
                  columns: [
                    { header: 'Taps', value: t.taps },
                    { header: 'Visitors', value: t.visitors },
                  ],
                }))}
              />
            </Part>
            <Part title="Where they came from" note="Known only with campaign tracking accepted.">
              <Figures
                narrow
                head="Campaign or website"
                empty="Nothing yet."
                rows={groups(data.sources, 'source')}
              />
            </Part>
            <Part title="Devices">
              <Figures
                narrow
                head="Device"
                empty="Nothing yet."
                rows={groups(data.devices, 'device')}
              />
            </Part>
            <Part title="Last screen before leaving" note="Visits that sent no request.">
              <Figures
                narrow
                head="Screen"
                empty="Nothing yet."
                rows={data.leftOn.slice(0, 10).map((r) => ({
                  id: r.key,
                  label: SCREEN_LABEL[r.key],
                  columns: [{ header: 'Visits', value: r.visits }],
                }))}
              />
            </Part>
            <Part title="What they ask for" note="Every request of the period, recorded or not.">
              <Figures narrow head="Request" empty="No requests." rows={requests} />
            </Part>
          </Grid>
        </>
      )}
    </VStack>
  );
}
