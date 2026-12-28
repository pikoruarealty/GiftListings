import type { Metadata } from 'next';
import { Link } from '@/i18n/navigation';
import { notFound } from 'next/navigation';
import { ChevronLeft } from 'lucide-react';
import { getProjectRepository } from '@/data';
import { FileViewer } from '@/components/lead/file-viewer';
import type { FileWant } from '@/components/lead/open-file';
import type { ProjectDetail } from '@/data/types';
import { getT } from '@/i18n/server';

type Props = { params: Promise<{ slug: string; file: string }> };

/** The gated file the address names, or null when the project has none such. */
function fileOf(project: ProjectDetail, file: string): { want: FileWant; name: string } | null {
  const has = (kind: 'brochure' | 'price_sheet') => project.media.some((m) => m.kind === kind);
  if (file === 'brochure' && has('brochure')) {
    return { want: { kind: 'brochure' }, name: 'Brochure' };
  }
  if (file === 'price' && has('price_sheet')) {
    return { want: { kind: 'price' }, name: 'Price sheet' };
  }
  const document = project.documents.find((d) => d.id === file && d.accessTier === 'otp');
  return document ? { want: { kind: 'document', id: document.id }, name: document.name } : null;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug, file } = await params;
  const project = await getProjectRepository().getBySlug(slug);
  const found = project && fileOf(project, file);
  return found
    ? { title: `${found.name}: ${project.name}`, robots: { index: false, follow: false } }
    : {};
}

export default async function FilePage({ params }: Props) {
  const { slug, file } = await params;
  const project = await getProjectRepository().getBySlug(slug);
  const found = project && fileOf(project, file);
  if (!found) notFound();

  const t = await getT();
  return (
    <div className="mx-auto flex w-full max-w-[900px] flex-col gap-lg px-5 pt-lg pb-16 lg:pt-8 lg:pb-24">
      <div className="flex flex-col gap-xs">
        <Link
          href={`/projects/${project.slug}`}
          className="inline-flex min-h-[44px] items-center gap-xs self-start text-label-lg text-primary hover:underline"
        >
          <ChevronLeft className="size-4" aria-hidden="true" />
          {project.name}
        </Link>
        <h1 className="text-headline-lg text-on-surface">{t(found.name)}</h1>
      </div>
      <FileViewer
        project={{ id: project.id, slug: project.slug, name: project.name }}
        want={found.want}
      />
    </div>
  );
}
