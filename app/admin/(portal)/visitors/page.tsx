import { Page } from '@/components/admin/page';
import { VisitorsView } from '@/components/admin/visitors-view';
import { visitorFigures } from '@/data/admin/visitors';
import { requireAdmin } from '@/data/auth/session';

export const metadata = { title: 'Visitors' };

const PERIODS = [7, 30, 90];

type Props = { searchParams: Promise<{ days?: string }> };

export default async function VisitorsPage({ searchParams }: Props) {
  await requireAdmin();
  const asked = Number((await searchParams).days);
  const days = PERIODS.includes(asked) ? asked : 30;
  return (
    <Page
      title="Visitors"
      lead="Only people who accepted the browsing record on the cookie banner are counted, and staff signed in here are not."
      width="100%"
    >
      <VisitorsView figures={await visitorFigures(days)} days={days} periods={PERIODS} />
    </Page>
  );
}
