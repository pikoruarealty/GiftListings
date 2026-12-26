import { NamesView } from '@/components/admin/names-view';
import { Page } from '@/components/admin/page';
import { nameRows } from '@/data/admin/translations';
import { requireAdmin } from '@/data/auth/session';
import { translationOn } from '@/lib/ai/translate';

export const metadata = { title: 'Names' };

export default async function NamesPage() {
  await requireAdmin();
  return (
    <Page
      title="Names"
      lead="Projects and developers in Hindi and Gujarati. Each project's own text is under its Languages tab."
      width={1100}
    >
      <NamesView rows={await nameRows()} canDraft={translationOn()} />
    </Page>
  );
}
