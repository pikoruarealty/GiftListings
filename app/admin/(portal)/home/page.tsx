import { HomeView } from '@/components/admin/home-view';
import { Page } from '@/components/admin/page';
import { getFeaturedLists } from '@/data/admin/projects';
import { requireAdmin } from '@/data/auth/session';

export const metadata = { title: 'Home page' };

export default async function HomeAdminPage() {
  await requireAdmin();
  const lists = await getFeaturedLists();
  return (
    <Page
      title="Home page"
      lead="The featured projects in the banner at the top of the Home page. Drag to reorder."
    >
      <HomeView lists={lists} />
    </Page>
  );
}
