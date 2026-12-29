import { Page } from '@/components/admin/page';
import { UpdatesView } from '@/components/admin/updates-view';
import { logAccess } from '@/data/admin/privacy';
import { listFollowers, listUpdatesForAdmin, projectsForNotes } from '@/data/admin/updates';
import { requireAdmin } from '@/data/auth/session';
import { emailAccount } from '@/lib/alerts/config';
import { sendsRealCodes } from '@/lib/session';
import { whatsAppFollows } from '@/lib/updates/config';

export const metadata = { title: 'Updates' };

export default async function UpdatesPage() {
  const admin = await requireAdmin();
  const [updates, followers, projects] = await Promise.all([
    listUpdatesForAdmin(),
    listFollowers(),
    projectsForNotes(),
  ]);
  // Who looked at people's details is recorded (DPDP Rules, rule 6).
  if (followers.length) await logAccess(admin.email, 'viewed', 'followers');
  const missing = [
    !(whatsAppFollows() && sendsRealCodes()) && 'WhatsApp',
    !emailAccount() && 'email',
  ].filter((x): x is string => !!x);
  return (
    <Page
      title="Updates"
      lead="News for a project and the people following it. Nothing shows or is sent until you publish it."
      width="100%"
    >
      <UpdatesView updates={updates} followers={followers} projects={projects} missing={missing} />
    </Page>
  );
}
