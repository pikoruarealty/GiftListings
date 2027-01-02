import { AdsView } from '@/components/admin/ads-view';
import { Page } from '@/components/admin/page';
import { adsScreen } from '@/data/admin/ads';
import { requireAdmin } from '@/data/auth/session';

export const metadata = { title: 'Ads' };

export default async function AdsAdminPage() {
  await requireAdmin();
  return (
    <Page
      title="Ads"
      lead="Sponsored banners on news, events and article pages, search results and guide pages. Never on a project page or a form, and they change no ranking."
      width="100%"
    >
      <AdsView {...await adsScreen()} />
    </Page>
  );
}
