import { notFound } from 'next/navigation';
import { DEVELOPERS, getDeveloperBySlug, getProjectsByDeveloper } from '@/lib/data';
import { DeveloperClient } from '@/components/DeveloperClient';

interface PageProps {
  params: Promise<{ slug: string }>;
}

export function generateStaticParams() {
  return DEVELOPERS.map((d) => ({ slug: d.slug }));
}

export default async function DeveloperProfilePage({ params }: PageProps) {
  const { slug } = await params;
  const developer = getDeveloperBySlug(slug);
  if (!developer) notFound();
  const projects = getProjectsByDeveloper(developer.id);
  return <DeveloperClient developer={developer} projects={projects} />;
}
