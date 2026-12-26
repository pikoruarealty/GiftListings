import { AlertsView } from '@/components/admin/alerts-view';
import { Page } from '@/components/admin/page';
import { listAlerts } from '@/data/admin/alerts';
import { logAccess } from '@/data/admin/privacy';
import { requireAdmin } from '@/data/auth/session';
import { emailAccount, whatsAppAlerts } from '@/lib/alerts/config';
import { sendsRealCodes } from '@/lib/session';

export const metadata = { title: 'Alerts' };

export default async function AlertsPage() {
  const admin = await requireAdmin();
  const alerts = await listAlerts();
  // Who looked at people's details is recorded (DPDP Rules, rule 6).
  if (alerts.length) await logAccess(admin.email, 'viewed', 'alerts');
  const missing = [
    !(whatsAppAlerts() && sendsRealCodes()) && 'WhatsApp',
    !emailAccount() && 'email',
  ].filter((x): x is string => !!x);
  return (
    <Page title="Alerts" lead="What buyers asked to be told about." width="100%">
      <AlertsView alerts={alerts} missing={missing} />
    </Page>
  );
}
