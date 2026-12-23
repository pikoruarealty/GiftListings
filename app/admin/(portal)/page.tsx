import { Plus } from 'lucide-react';
import { Page, PageLink } from '@/components/admin/page';
import { ProjectsTable } from '@/components/admin/projects-table';
import { listProjects } from '@/data/admin/projects';
import { requireAdmin } from '@/data/auth/session';
import { formatDate } from '@/lib/format';
import { PROJECT_TYPE_LABEL } from '@/lib/rules';

export const metadata = { title: 'Projects' };

export default async function AdminHomePage() {
  await requireAdmin();
  const projects = await listProjects();
  return (
    <Page
      title="Projects"
      width="100%"
      actions={
        <PageLink
          href="/admin/projects/new"
          label="New project"
          icon={<Plus aria-hidden="true" />}
        />
      }
    >
      <ProjectsTable
        projects={projects.map((p) => ({
          id: p.id,
          name: p.name,
          developer: p.developer,
          type: PROJECT_TYPE_LABEL[p.type],
          live: p.status === 'published',
          changed: formatDate(p.updatedAt.toISOString()) ?? '',
        }))}
      />
    </Page>
  );
}
