import { ArticlesView } from '@/components/admin/articles-view';
import { Page } from '@/components/admin/page';
import { articlesScreen } from '@/data/admin/articles';
import { requireAdmin } from '@/data/auth/session';

export const metadata = { title: 'Articles' };
// Writing a draft asks a model, which can take a while.
export const maxDuration = 180;

export default async function ArticlesAdminPage() {
  await requireAdmin();
  return (
    <Page
      title="Articles"
      lead="Drafted by itself only about living, working, building or leasing in GIFT City, one or two a week at most. Nothing shows until you publish it."
      width="100%"
    >
      <ArticlesView {...await articlesScreen()} />
    </Page>
  );
}
