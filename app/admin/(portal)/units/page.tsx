import { Page } from '@/components/admin/page';
import { UnitsView } from '@/components/admin/units-view';
import { unitsForAdmin } from '@/data/admin/inventory';
import { requireAdmin } from '@/data/auth/session';

export const metadata = { title: 'GujRERA units' };

export default async function UnitsPage() {
  await requireAdmin();
  const { readings, jobs } = await unitsForAdmin();
  return (
    <Page
      title="GujRERA units"
      lead="Read by itself after each quarter's return. A filing that looks wrong is held until you accept it."
      width="100%"
    >
      <UnitsView readings={readings} jobs={jobs} />
    </Page>
  );
}
