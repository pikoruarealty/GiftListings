import { InsightsView } from '@/components/admin/insights-view';
import { Page } from '@/components/admin/page';
import { insightsForAdmin } from '@/data/admin/insights';
import { requireAdmin } from '@/data/auth/session';

export const metadata = { title: 'Insights' };

export default async function InsightsAdminPage() {
  await requireAdmin();
  return (
    <Page
      title="Insights"
      lead="The figures on the Insights page. IFSCA’s are read each week; report figures are typed here. A change shows on the site at once."
      width="100%"
    >
      <InsightsView {...await insightsForAdmin()} />
    </Page>
  );
}
