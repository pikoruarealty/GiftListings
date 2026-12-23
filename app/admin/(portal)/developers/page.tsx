import { Plus } from 'lucide-react';
import { DevelopersView } from '@/components/admin/developers-view';
import { Page, PageLink } from '@/components/admin/page';
import { listDevelopers, listProjects } from '@/data/admin/projects';
import { requireAdmin } from '@/data/auth/session';

export const metadata = { title: 'Developers' };

type Props = { searchParams: Promise<{ edit?: string }> };

export default async function DevelopersPage({ searchParams }: Props) {
  await requireAdmin();
  const [{ edit }, developers, projects] = await Promise.all([
    searchParams,
    listDevelopers(),
    listProjects(),
  ]);
  const picked = developers.find((d) => d.id === edit) ?? null;
  return (
    <Page
      title="Developers"
      width="100%"
      actions={
        <PageLink
          href="/admin/developers"
          label="New developer"
          icon={<Plus aria-hidden="true" />}
        />
      }
    >
      <DevelopersView
        developers={developers.map((d) => ({
          id: d.id,
          name: d.name,
          projects: projects.filter((p) => p.developer === d.name).length,
        }))}
        picked={
          picked && {
            id: picked.id,
            name: picked.name,
            about: picked.about,
            website: picked.website,
          }
        }
      />
    </Page>
  );
}
