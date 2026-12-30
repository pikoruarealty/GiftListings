import { Download, Plus } from 'lucide-react';
import { DueList } from '@/components/admin/due-list';
import { Page, PageLink } from '@/components/admin/page';
import { ProjectsTable } from '@/components/admin/projects-table';
import { dueForCheck } from '@/data/admin/due';
import { listForReview } from '@/data/admin/projects';
import { requireAdmin } from '@/data/auth/session';
import { progressOf } from '@/lib/admin-checklist';
import { PROJECT_TYPE_LABEL } from '@/lib/rules';

export const metadata = { title: 'Projects' };

export default async function AdminHomePage() {
  await requireAdmin();
  const [projects, due] = await Promise.all([listForReview(), dueForCheck()]);
  return (
    <Page
      title="Projects"
      lead="Open a draft, fill what is missing, then publish."
      width="100%"
      actions={
        <>
          <PageLink
            href="/admin/import"
            label="Import"
            icon={<Download aria-hidden="true" />}
            quiet
          />
          <PageLink
            href="/admin/projects/new"
            label="New project"
            icon={<Plus aria-hidden="true" />}
          />
        </>
      }
    >
      <DueList items={due} />
      <ProjectsTable
        projects={projects.map((p) => ({
          id: p.id,
          name: p.name,
          developer: p.developer,
          blockNo: p.blockNo,
          type: p.type,
          typeLabel: PROJECT_TYPE_LABEL[p.type],
          live: p.status === 'published',
          changed: p.pending,
          brochure: p.brochure,
          ...progressOf(p.items),
          missing: p.items.filter((i) => !i.done).map((i) => i.short),
        }))}
      />
    </Page>
  );
}
