import { Page } from '@/components/admin/page';
import { PrivacyView } from '@/components/admin/privacy-view';
import { listRequests, logAccess } from '@/data/admin/privacy';
import { requireAdmin } from '@/data/auth/session';
import { PRIVACY } from '@/lib/config/privacy';

export const metadata = { title: 'Privacy requests' };

export default async function PrivacyPage() {
  const admin = await requireAdmin();
  const requests = await listRequests();
  if (requests.length) await logAccess(admin.email, 'viewed', 'privacy requests');
  return (
    <Page
      title="Privacy requests"
      lead={`Answer each within ${PRIVACY.responseDays} days of the day it was asked.`}
    >
      <PrivacyView requests={requests} />
    </Page>
  );
}
