import { NewsletterView } from '@/components/admin/newsletter-view';
import { Page } from '@/components/admin/page';
import { newsletterScreen } from '@/data/admin/newsletter';
import { requireAdmin } from '@/data/auth/session';

export const metadata = { title: 'Newsletter' };

export default async function NewsletterAdminPage() {
  await requireAdmin();
  return (
    <Page
      title="Newsletter"
      lead="Goes by itself, at most once a fortnight, when there is enough that is new. Everything in it is already on the site."
      width="100%"
    >
      <NewsletterView {...await newsletterScreen()} />
    </Page>
  );
}
