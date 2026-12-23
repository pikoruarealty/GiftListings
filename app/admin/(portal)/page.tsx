import Link from 'next/link';
import { Plus } from 'lucide-react';
import { LinkButton } from '@/components/ui/button';
import { listProjects } from '@/data/admin/projects';
import { requireAdmin } from '@/data/auth/session';
import { formatDate } from '@/lib/format';
import { PROJECT_TYPE_LABEL } from '@/lib/rules';

export const metadata = { title: 'Projects' };

export default async function AdminHomePage() {
  await requireAdmin();
  const projects = await listProjects();
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-md">
        <h1 className="text-headline-lg text-on-surface">Projects</h1>
        <LinkButton href="/admin/projects/new">
          <Plus className="size-4" aria-hidden="true" />
          New project
        </LinkButton>
      </div>
      <ul className="divide-y divide-outline-variant border-y border-outline-variant">
        {projects.map((p) => (
          <li key={p.id}>
            <Link
              href={`/admin/projects/${p.id}`}
              className="flex min-h-[56px] flex-wrap items-center justify-between gap-x-lg py-sm hover:bg-primary-tint"
            >
              <span>
                <span className="block text-title-sm text-on-surface">{p.name}</span>
                <span className="text-label-md text-on-surface-variant">
                  {p.developer} · {PROJECT_TYPE_LABEL[p.type]} · changed{' '}
                  {formatDate(p.updatedAt.toISOString())}
                </span>
              </span>
              <span className="text-label-md text-on-surface-variant">
                {p.status === 'published' ? 'On the site' : 'Draft'}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}
