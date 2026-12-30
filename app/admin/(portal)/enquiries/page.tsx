import { EnquiriesView } from '@/components/admin/enquiries-view';
import { Page } from '@/components/admin/page';
import { listLeads } from '@/data/admin/enquiries';
import { logAccess } from '@/data/admin/privacy';
import { requireAdmin } from '@/data/auth/session';
import { crmConfig } from '@/lib/crm/client';
import { sendsRealCodes } from '@/lib/session';

export const metadata = { title: 'Enquiries' };

type Props = { searchParams: Promise<{ lead?: string }> };

export default async function EnquiriesPage({ searchParams }: Props) {
  const admin = await requireAdmin();
  const [{ lead }, { leads, total }] = await Promise.all([searchParams, listLeads()]);
  // Who looked at people's details is recorded (DPDP Rules, rule 6).
  if (leads.length) await logAccess(admin.email, 'viewed', lead ?? 'enquiries');
  const crm = crmConfig() ? 'Statuses come from the CRM.' : 'The CRM is not connected yet.';
  return (
    <Page
      title="Enquiries"
      lead={`Quotations, virtual tours, brochure views and site visits, newest first. ${crm}`}
      width="100%"
    >
      <EnquiriesView
        leads={leads}
        total={total}
        initial={lead ?? null}
        testCodes={!sendsRealCodes()}
      />
    </Page>
  );
}
