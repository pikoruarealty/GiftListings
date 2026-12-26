'use client';

import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { Eye } from 'lucide-react';
import type { ViewableFile } from '@/app/actions';
import { useContact, useVerification } from '@/components/providers/device-provider';
import { Button } from '@/components/ui/button';
import { PhoneField, usePhone } from '@/components/ui/phone-field';
import { getOtpService } from '@/data/client';
import type { VerificationToken } from '@/data/types';
import { formatPhone } from '@/lib/phone';
import { AgreedLine, ConsentFields, useConsent } from './consent-fields';
import { newContact, type LeadProject } from './lead-record';
import { CodeStep, LeadError } from './lead-steps';
import { openFile, type FileWant } from './open-file';
import { useVerifiedLead } from './use-verified-lead';
import { useT } from '@/i18n/t';

const never = () => () => {};
/** False while the page is still the server's: the device's memory is not read yet. */
const useOnDevice = () =>
  useSyncExternalStore(
    never,
    () => true,
    () => false,
  );

/**
 * A gated file, read on the page. A number, consent and code once per device; after that the
 * pages show at once. Only pictures of the pages are loaded: there is no file to save.
 */
export function FileViewer({ project, want }: { project: LeadProject; want: FileWant }) {
  const t = useT();
  const onDevice = useOnDevice();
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
    <Gate
      project={project}
      want={want}
      onStart={() => setAsking(true)}
      onOpened={(found) => {
        if (found) setFile(found);
        else setFailed('This file is not available yet.');
      }}
    />
  );
}

/** Mobile number, consent and code, then the file. No other fields. */
function Gate({
  project,
  want,
  onStart,
  onOpened,
}: {
  project: LeadProject;
  want: FileWant;
  /** The form is in use: it must stay until it is done. */
  onStart: () => void;
  onOpened: (file: ViewableFile | null) => void;
}) {
  const t = useT();
  const [verification] = useVerification();
  const [contact, setContact] = useContact();
  const lead = useVerifiedLead('enquiry');
  const phone = usePhone();
  const consent = useConsent(contact);
  const [editing, setEditing] = useState(false);
  const [tried, setTried] = useState(false);
  // Not asked again for the same number; a new number is asked.
  const known = !editing && contact && verification?.phoneE164 === phone.e164 ? contact : null;

  function submit(e: React.FormEvent) {
    e.preventDefault();
    setTried(true);
    if (!phone.valid || !(known || consent.agreed)) return;
    onStart();
    const given =
      known ??
      newContact(contact?.name ?? null, { language: consent.language, offers: consent.offers });
    const marketing = known ? undefined : consent.marketing();
    lead.send(phone.e164, async (token: VerificationToken) => {
      const found = await openFile(project, want, token, given, marketing);
      setContact(given);
      onOpened(found);
      return null;
    });
  }

  return (
    <div className="mx-auto w-full max-w-[28rem] rounded-lg border border-outline-variant bg-surface-container-lowest p-lg">
      {lead.step === 'code' ? (
        <CodeStep lead={lead} phone={formatPhone(phone.e164)} submitLabel={t('Verify and view')} />
      ) : (
        <form onSubmit={submit} noValidate className="flex flex-col gap-md">
          <PhoneField phone={phone} tried={tried} />
          {known ? (
            <AgreedLine
              contact={known}
              onChange={() => {
                consent.revisit();
                setEditing(true);
              }}
            />
          ) : (
            <ConsentFields consent={consent} tried={tried} />
          )}
          <LeadError message={lead.error} />
          <Button type="submit" size="lg" fullWidth disabled={lead.busy}>
            <Eye className="size-4" aria-hidden="true" />
            {t(lead.busy ? 'Please wait' : 'View')}
          </Button>
        </form>
      )}
    </div>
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
