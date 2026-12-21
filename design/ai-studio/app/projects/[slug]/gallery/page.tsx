import { notFound } from 'next/navigation';
import { getProjectBySlug, PROJECTS } from '@/lib/data';
import { GalleryClient } from '@/components/GalleryClient';

interface PageProps {
  params: Promise<{ slug: string }>;
}

export function generateStaticParams() {
  return PROJECTS.map((p) => ({ slug: p.slug }));
}

export default async function GalleryPage({ params }: PageProps) {
  const { slug } = await params;
  const project = getProjectBySlug(slug);
  if (!project) notFound();
  return <GalleryClient project={project} />;
}
