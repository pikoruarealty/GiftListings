import { VisitorsTable } from '@/components/admin/analytics/visitors';
import { Page } from '@/components/admin/page';
import { visitorList } from '@/data/admin/analytics';
import { logAccess } from '@/data/admin/privacy';
import { requireAdmin } from '@/data/auth/session';
import { PERIODS } from '@/lib/analytics/dashboard';
import { readFilter, STEPS, type VisitorFilter } from '@/lib/analytics/visitors';

export const metadata = { title: 'Visitors' };

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

/** What the list is narrowed to, in a sentence. */
function describe(filter: VisitorFilter): string {
  const step = (key: string) => STEPS.find((s) => s.key === key)!.label;
  const parts = [
    filter.reached && `got as far as “${step(filter.reached)}”`,
    filter.stopped && `stopped at “${step(filter.stopped)}”`,
    filter.project && `looked at ${filter.project}`,
    filter.source && `came from ${filter.source}`,
    filter.device && `used a ${filter.device}`,
  ].filter(Boolean);
  return parts.length ? `Visitors who ${parts.join(' and ')}.` : 'Every visitor of the period.';
}

export default async function VisitorsPage({ searchParams }: Props) {
  const admin = await requireAdmin();
  const query = await searchParams;
  const days = PERIODS.find((p) => p === Number(query.days)) ?? 30;
  const filter = readFilter(query);
  const list = await visitorList(days, filter);
  // Some have sent a request, so names show here (DPDP Rules, rule 6).
  if (list.rows.some((r) => r.sent.length)) await logAccess(admin.email, 'viewed', 'visitors');
  return (
    <Page
      title="Visitors"
      lead={`${describe(filter)} ${list.total} in the last ${days} days. A visitor is one browser, under a random number, until it sends a request.`}
      back={{ href: `/admin/analytics?days=${days}`, label: 'Analytics' }}
      width="100%"
    >
      <VisitorsTable list={list} />
    </Page>
  );
}
