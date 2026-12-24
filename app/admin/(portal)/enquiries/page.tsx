import { EnquiriesView } from '@/components/admin/enquiries-view';
import { Page } from '@/components/admin/page';
import { listLeads } from '@/data/admin/enquiries';
import { requireAdmin } from '@/data/auth/session';
import { sendsRealCodes } from '@/lib/session';

export const metadata = { title: 'Enquiries' };

type Props = { searchParams: Promise<{ lead?: string }> };

export default async function EnquiriesPage({ searchParams }: Props) {
  await requireAdmin();
  const [{ lead }, { leads, total }] = await Promise.all([searchParams, listLeads()]);
  return (
    <Page title="Enquiries" lead="Downloads and site visits, newest first." width="100%">
      <EnquiriesView
        leads={leads}
        total={total}
        initial={lead ?? null}
        testCodes={!sendsRealCodes()}
      />
    </Page>
  );
}
