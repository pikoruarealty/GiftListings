import { EventsView } from '@/components/admin/events-view';
import { Page } from '@/components/admin/page';
import { listEvents } from '@/data/admin/events';
import { requireAdmin } from '@/data/auth/session';

export const metadata = { title: 'Events' };

export default async function EventsAdminPage() {
  await requireAdmin();
  return (
    <Page title="Events" lead="Events and conferences in GIFT City." width="100%">
      <EventsView events={await listEvents()} />
    </Page>
  );
}
