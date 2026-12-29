'use client';

import { useEffect, useRef, useState } from 'react';
import type { ViewableFile } from '@/app/actions';
import { useContact, useVerification } from '@/components/providers/device-provider';
import { getOtpService } from '@/data/client';
import { useHydrated } from '@/hooks/use-hydrated';
import { LeadGate } from './lead-gate';
import type { LeadProject } from './lead-record';
import { openFile, type FileWant } from './open-file';
import { useT } from '@/i18n/t';

/**
 * A gated file, read on the page. A number, consent and code once per device; after that the
 * pages show at once. Only pictures of the pages are loaded: there is no file to save.
 */
export function FileViewer({ project, want }: { project: LeadProject; want: FileWant }) {
  const t = useT();
  const onDevice = useHydrated();
  const [verification, setVerification] = useVerification();
  const [contact] = useContact();
  const [file, setFile] = useState<ViewableFile | null>(null);
  const [failed, setFailed] = useState<string | null>(null);
  /** The form is shown to someone not yet known, or whose session the server refused. */
  const [asking, setAsking] = useState(false);
  /** Goes up when the page links have run out and are wanted again. */
  const [round, setRound] = useState(0);
  const fetched = useRef({ round: -1, at: 0 });
  // Whether the session still holds is the server's answer, asked below.
  const known = !!verification && !!contact;

  useEffect(() => {
    if (!onDevice || asking || !verification || !contact || fetched.current.round === round) return;
    fetched.current = { round, at: Date.now() };
    void (async () => {
      try {
        if (!(await getOtpService().checkSession(verification))) {
          fetched.current.round = -1;
          setVerification(null);
          return;
        }
        const found = await openFile(project, want, verification, contact);
        if (found) setFile(found);
        else setFailed('This file is not available yet.');
      } catch {
        setFailed('The file could not be opened. Reload the page to try again.');
      }
    })();
  }, [onDevice, asking, round, verification, contact, project, want, setVerification]);

  /** Asked for again when a page will not load, but not over and over for a broken one. */
  function renew() {
    if (Date.now() - fetched.current.at > 60_000) setRound((n) => n + 1);
  }

  if (!onDevice) return null;
  if (failed) return <p className="text-body-md text-on-surface">{t(failed)}</p>;
  if (file) return <Pages file={file} onExpired={renew} />;
  if (known && !asking)
    return <p className="text-body-md text-on-surface-variant">{t('Opening…')}</p>;
  return (
    <LeadGate
      submitLabel="Verify and view"
      onStart={() => setAsking(true)}
      open={async (token, given, marketing) => {
        const found = await openFile(project, want, token, given, marketing);
        if (found) setFile(found);
        else setFailed('This file is not available yet.');
      }}
    />
  );
}

/** The pages, one under another. Saving and printing are switched off as far as a page can. */
function Pages({ file, onExpired }: { file: ViewableFile; onExpired: () => void }) {
  const t = useT();
  return (
    <>
      <ol
        aria-label={`${t(file.name)}, ${t('{count} pages', { count: file.pages.length })}`}
        onContextMenu={(e) => e.preventDefault()}
        className="flex flex-col gap-md select-none [-webkit-touch-callout:none] print:hidden"
      >
        {file.pages.map((page, i) => (
          <li
            key={page.url}
            className="overflow-hidden rounded-md border border-outline-variant bg-surface-container-lowest"
          >
            {/* A signed, short-lived address: the image optimiser must not fetch or keep it. */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={page.url}
              width={page.width}
              height={page.height}
              alt={`${t(file.name)}, ${t('Page {page} of {pages}', { page: i + 1, pages: file.pages.length })}`}
              loading={i < 2 ? 'eager' : 'lazy'}
              draggable={false}
              onError={onExpired}
              className="pointer-events-none h-auto w-full"
            />
          </li>
        ))}
      </ol>
      <p className="hidden print:block">{t('This document can be viewed on the website only.')}</p>
    </>
  );
}
