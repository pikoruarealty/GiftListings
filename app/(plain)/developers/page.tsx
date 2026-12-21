import type { Metadata } from 'next';
import Link from 'next/link';
import { getDeveloperRepository } from '@/data';
import { BackHeader } from '@/components/layout/back-header';
import { pageMetadata } from '@/lib/seo/metadata';
import { pluralise } from '@/lib/format';

export const metadata: Metadata = pageMetadata({
  title: 'Developers in GIFT City',
  description: 'Developers with residential and commercial projects in GIFT City, Gandhinagar.',
  path: '/developers',
});

// Phase 1 scaffold. Developer directory polish is Phase 2C.
export default async function DevelopersPage() {
  const developers = await getDeveloperRepository().list();
  return (
    <>
      <BackHeader title="Developers" backHref="/menu" />
      <div className="mx-auto w-full max-w-[1280px] px-lg py-xl lg:px-8">
        <h1 className="hidden text-headline-lg text-on-surface lg:block">Developers</h1>
        <ul className="mt-lg grid gap-sm lg:grid-cols-2">
          {developers.map((d) => (
            <li key={d.id}>
              <Link
                href={`/developers/${d.slug}`}
                className="flex min-h-[44px] flex-col rounded-lg border border-outline-variant p-md hover:border-primary"
              >
                <span className="text-title-lg text-on-surface">{d.name}</span>
                <span className="text-body-sm text-on-surface-variant">
                  {pluralise(d.publishedProjectCount, 'project')}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </>
  );
}
