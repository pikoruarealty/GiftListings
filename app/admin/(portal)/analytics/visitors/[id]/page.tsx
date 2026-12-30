import { notFound } from 'next/navigation';
import { Journey } from '@/components/admin/analytics/visitors';
import { Page } from '@/components/admin/page';
import { visitorJourney } from '@/data/admin/analytics';
import { logAccess } from '@/data/admin/privacy';
import { requireAdmin } from '@/data/auth/session';
import { visitorLabel } from '@/lib/analytics/visitors';

export const metadata = { title: 'Visitor' };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default async function VisitorPage({ params }: { params: Promise<{ id: string }> }) {
  const admin = await requireAdmin();
  const { id } = await params;
  const journey = UUID.test(id) ? await visitorJourney(id.toLowerCase()) : null;
  if (!journey) notFound();
  if (journey.sent.length) {
    await logAccess(admin.email, 'viewed visits', journey.sent[0]!.reference);
  }
  return (
    <Page
      title={journey.sent.find((s) => s.name)?.name ?? visitorLabel(id)}
      lead="Everything this browser did that was recorded, oldest first."
      back={{ href: '/admin/analytics/visitors', label: 'Visitors' }}
    >
      <Journey journey={journey} />
    </Page>
  );
}
