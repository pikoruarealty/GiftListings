'use client';

/** A brochure's pages: click one to see it large, and tick those to act on. */
import { useState } from 'react';
import { createPortal } from 'react-dom';
import { ClickableCard } from '@astryxdesign/core/ClickableCard';
import { Lightbox } from '@astryxdesign/core/Lightbox';
import { Tick } from './form';
import { Fields, Stack } from './page';

export function BrochurePages({
  mediaId,
  count,
  version,
}: {
  mediaId: string;
  count: number;
  /** Changes with the file, so a removed page's old picture is not shown. */
  version: number;
}) {
  const [viewing, setViewing] = useState<number | null>(null);
  const pages = Array.from({ length: count }, (_, i) => i + 1);
  const picture = (n: number) => `/admin/brochure/${mediaId}/${n}?v=${version}`;

  return (
    <>
      <Fields min={200}>
        {pages.map((n, i) => (
          <Stack key={n} gap={2}>
            <ClickableCard label={`See page ${n} large`} padding={0} onClick={() => setViewing(i)}>
              {/* Drawn on demand for signed-in admins; next/image would fetch it without the session. */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={picture(n)} alt="" loading="lazy" className="w-full" />
            </ClickableCard>
            <Tick name={`page-${n}`} label={`Page ${n}`} />
          </Stack>
        ))}
      </Fields>
      {/* Outside the form: nothing pressed in the viewer may submit it. */}
      {viewing === null
        ? null
        : createPortal(
            <Lightbox
              isOpen
              onOpenChange={(open) => !open && setViewing(null)}
              media={pages.map((n) => ({
                src: `${picture(n)}&large=1`,
                alt: `Page ${n}`,
                caption: `Page ${n} of ${count}`,
              }))}
              index={viewing}
              onIndexChange={setViewing}
              hasZoom
            />,
            document.body,
          )}
    </>
  );
}
