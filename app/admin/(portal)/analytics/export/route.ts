/** The period's figures as a spreadsheet file. For a signed-in admin only. */
import { analyticsFigures } from '@/data/admin/analytics';
import { currentAdmin } from '@/data/auth/session';
import { PERIODS } from '@/lib/analytics/dashboard';
import { toCsv, type Cell } from '@/lib/analytics/csv';
import { SCREEN_LABEL } from '@/lib/analytics/visitors';

export async function GET(request: Request) {
  const admin = await currentAdmin();
  if (!admin?.twoFactorEnabled) return new Response('Not found', { status: 404 });
  const asked = Number(new URL(request.url).searchParams.get('days'));
  const days = PERIODS.find((p) => p === asked) ?? 30;
  const data = await analyticsFigures(days);

  const table = (title: string, header: string[], rows: Cell[][]): Cell[][] => [
    [title],
    header,
    ...rows,
    [],
  ];
  const rows = [
    ...table(
      `Overview, last ${days} days`,
      ['Figure', 'This period', 'Before'],
      Object.entries(data.overview).map(([key, value]) => [
        key,
        value,
        data.previous[key as keyof typeof data.previous],
      ]),
    ),
    ...table(
      'Per day',
      ['Day', 'Visitors', 'Visits', 'Requests'],
      data.days.map((d) => [d.day, d.visitors, d.visits, d.sent]),
    ),
    ...table(
      'Where people stop',
      ['Step', 'Visitors', 'Stopped here'],
      data.funnel.map((s) => [s.label, s.visitors, s.stopped]),
    ),
    ...table(
      'Projects',
      [
        'Project',
        'Views',
        'Visitors',
        'Median seconds',
        'Photos',
        'Files',
        'Saves',
        'Forms',
        'Sent',
      ],
      data.projects.map((p) => [
        p.name,
        p.views,
        p.visitors,
        p.medianSeconds,
        p.photos,
        p.brochures,
        p.saves,
        p.forms,
        p.sent,
      ]),
    ),
    ...table(
      'Sources',
      ['Source', 'Visitors', 'Requests'],
      data.sources.map((s) => [s.key, s.visitors, s.sent]),
    ),
    ...table(
      'Last screen before leaving',
      ['Screen', 'Visits'],
      data.leftOn.map((r) => [SCREEN_LABEL[r.key], r.visits]),
    ),
  ];

  const day = new Date().toISOString().slice(0, 10);
  return new Response(toCsv(rows), {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="analytics-${days}d-${day}.csv"`,
      'Cache-Control': 'private, no-store',
    },
  });
}
