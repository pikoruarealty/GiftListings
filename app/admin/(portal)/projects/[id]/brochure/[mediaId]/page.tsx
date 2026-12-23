import { notFound } from 'next/navigation';
import { Sparkles } from 'lucide-react';
import { ActionForm, Pick, Tick } from '@/components/admin/form';
import { Block, Fields, Note, Page, Stack } from '@/components/admin/page';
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
    <Page
      title={`${found.media.title}: pages`}
      lead="Remove any page with the developer's phone or email, or with tax, return or 'upcoming' claims. Removing cannot be undone: upload the file again to get a page back."
      back={{ href: `/admin/projects/${id}?tab=files`, label: 'Files' }}
      width="100%"
    >
      {readingAvailable() ? (
        <ActionForm
          action={readBrochureAction.bind(null, id, mediaId)}
          submit="Read with AI (paid, about a minute)"
          variant="secondary"
          icon={<Sparkles aria-hidden="true" />}
        />
      ) : (
        <Note>Reading a brochure with AI is off: set OPENROUTER_API_KEY (a paid service).</Note>
      )}
      <ActionForm action={brochurePagesAction.bind(null, id, mediaId)} submit="Do it">
        <Block>
          <Fields min={260}>
            <Pick label="With the ticked pages" name="todo" options={CHOICES} />
          </Fields>
          <Tick name="artist" label="Artist's impressions" />
        </Block>
        <Fields min={200}>
          {pages.map((n) => (
            <Stack key={n} gap={2}>
              {/* Drawn on demand for signed-in admins; next/image would fetch it without the session. */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={`/admin/brochure/${mediaId}/${n}?v=${found.bytes.length}`}
                alt={`Page ${n}`}
                loading="lazy"
                className="w-full border border-outline-variant bg-surface-container-low"
              />
              <Tick name={`page-${n}`} label={`Page ${n}`} />
            </Stack>
          ))}
        </Fields>
      </ActionForm>
    </Page>
  );
}
