import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, Sparkles } from 'lucide-react';
import { ActionForm, Pick, Tick } from '@/components/admin/form';
import { brochurePagesAction, readBrochureAction } from '@/data/admin/actions';
import { getBrochure } from '@/data/admin/brochure';
import { requireAdmin } from '@/data/auth/session';
import { readingAvailable } from '@/lib/ai/brochure-reading';
import { pageCount } from '@/lib/pdf';

export const metadata = { title: 'Brochure pages' };

const CHOICES = [
  { value: 'photo', label: 'Add them as photos' },
  { value: 'floor_plan', label: 'Add them as floor plans' },
  { value: 'master_plan', label: 'Add them as site plans' },
  { value: 'remove', label: 'Remove them from the download' },
];

type Props = { params: Promise<{ id: string; mediaId: string }> };

export default async function BrochurePage({ params }: Props) {
  await requireAdmin();
  const { id, mediaId } = await params;
  const found = await getBrochure(mediaId);
  if (!found || found.media.projectId !== id) notFound();
  const pages = Array.from({ length: await pageCount(found.bytes) }, (_, i) => i + 1);

  return (
    <>
      <Link
        href={`/admin/projects/${id}`}
        className="inline-flex items-center gap-xs text-label-lg text-primary"
      >
        <ArrowLeft className="size-4" aria-hidden="true" />
        Back to the project
      </Link>
      <h1 className="text-headline-lg text-on-surface">{found.media.title}: pages</h1>
      <p className="max-w-[40rem] text-body-md text-on-surface-variant">
        Remove any page with the developer&apos;s phone or email, or with tax, return or
        &quot;upcoming&quot; claims. Removing cannot be undone: upload the file again to get a page
        back.
      </p>
      {readingAvailable() ? (
        <ActionForm
          action={readBrochureAction.bind(null, id, mediaId)}
          submit="Read with AI (paid, about a minute)"
          variant="secondary"
          icon={<Sparkles className="size-4" aria-hidden="true" />}
        />
      ) : (
        <p className="text-body-md text-on-surface-variant">
          Reading a brochure with AI is off: set OPENROUTER_API_KEY (a paid service).
        </p>
      )}
      <ActionForm action={brochurePagesAction.bind(null, id, mediaId)} submit="Do it">
        <div className="flex flex-wrap items-end gap-lg">
          <Pick label="With the ticked pages" name="todo" options={CHOICES} className="w-[18rem]" />
          <Tick name="artist" label="Artist's impressions" />
        </div>
        <ul className="grid grid-cols-2 gap-md sm:grid-cols-3 lg:grid-cols-4">
          {pages.map((n) => (
            <li key={n} className="flex flex-col gap-xs">
              {/* Drawn on demand for signed-in admins; next/image would fetch it without the session. */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={`/admin/brochure/${mediaId}/${n}?v=${found.bytes.length}`}
                alt={`Page ${n}`}
                loading="lazy"
                className="w-full border border-outline-variant bg-surface-container-low"
              />
              <Tick name="page" value={n} label={`Page ${n}`} />
            </li>
          ))}
        </ul>
      </ActionForm>
    </>
  );
}
