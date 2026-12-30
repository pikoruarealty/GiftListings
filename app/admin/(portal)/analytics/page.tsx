import { AnalyticsDashboard } from '@/components/admin/analytics/dashboard';
import { Page } from '@/components/admin/page';
import { analyticsFigures } from '@/data/admin/analytics';
import { requireAdmin } from '@/data/auth/session';
import { PERIODS } from '@/lib/analytics/dashboard';

export const metadata = { title: 'Analytics' };

type Props = { searchParams: Promise<{ days?: string }> };

export default async function AnalyticsPage({ searchParams }: Props) {
  await requireAdmin();
  const asked = Number((await searchParams).days);
  const days = PERIODS.find((p) => p === asked) ?? 30;
  return (
    <Page
      title="Analytics"
      lead="Only people who accepted the browsing record on the cookie banner are counted, and staff signed in here are not."
      width="100%"
    >
      <AnalyticsDashboard data={await analyticsFigures(days)} days={days} />
    </Page>
  );
}
