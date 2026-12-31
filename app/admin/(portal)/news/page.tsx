import { NewsView } from '@/components/admin/news-view';
import { Page } from '@/components/admin/page';
import { newsScreen } from '@/data/admin/news';
import { requireAdmin } from '@/data/auth/session';

export const metadata = { title: 'News' };

export default async function NewsAdminPage() {
  await requireAdmin();
  return (
    <Page
      title="News"
      lead="Headlines about GIFT City. Official ones, and their events, show by themselves; the rest wait for you."
      width="100%"
    >
      <NewsView {...await newsScreen()} />
    </Page>
  );
}
