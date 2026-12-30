'use client';

/**
 * A person's requests about their own data. The number is confirmed by code first; only a number
 * a real code proved sees or changes data, otherwise the request waits for a person to check it.
 */
import { useEffect, useState } from 'react';
import dynamic from 'next/dynamic';
import { Download, UserX } from 'lucide-react';
import { useContact, useVerification } from '@/components/providers/device-provider';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { getOtpService, getPrivacyService } from '@/data/client';
import type { PrivacyKind, PrivacyRequest, VerificationToken } from '@/data/types';
import { useHydrated } from '@/hooks/use-hydrated';
import { PRIVACY } from '@/lib/config/privacy';
import { formatDate } from '@/lib/format';
import { formatPhone } from '@/lib/phone';
import { useT } from '@/i18n/t';
import { localWords } from '@/i18n/words';

const loading = () => <Skeleton className="h-[134px] max-w-[24rem]" />;
// The form library loads only where a form is shown.
const VerifyNumber = dynamic(() => import('@/components/my-space/verify-number'), { loading });
const RequestForm = dynamic(() => import('./request-form'), { loading });

export const KIND_LABEL: Record<PrivacyKind, string> = {
  access: 'See my data',
  correction: 'Correct my data',
  erasure: 'Delete my data',
  withdraw: 'Withdraw my consent',
  nominee: 'Name a nominee',
  grievance: 'Raise a complaint',
};

const STATUS = { open: 'Being looked at', done: 'Done', refused: 'Not accepted' } as const;

type Data = NonNullable<Awaited<ReturnType<ReturnType<typeof getPrivacyService>['myData']>>>;

/** The person's own copy, as a file. */
function save(data: Data) {
  const url = URL.createObjectURL(
    new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }),
  );
  const a = document.createElement('a');
  a.href = url;
  a.download = 'my-data.json';
  document.body.append(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

function Held({ data }: { data: Data }) {
  const t = useT();
  const rows = [
    [t('Name'), data.name ?? t('Not given')],
    [t('Phone'), formatPhone(data.phone)],
    [t('Email'), data.email ?? t('Not given')],
    [t('Brochure requests'), String(data.enquiries.length)],
    [t('Site visits'), String(data.visits.length)],
    [t('WhatsApp alerts'), t(data.alerts.some((a) => a.on) ? 'On' : 'Off')],
    [t('Project updates'), t(data.following.some((f) => f.on) ? 'On' : 'Off')],
    [t('Browsing record entries'), String(data.browsing.length)],
    [t('Last contact'), localWords(formatDate(data.lastContact.slice(0, 10)), t)],
  ];
  return (
    <div className="flex flex-col gap-sm">
      <dl className="divide-y divide-outline-variant border-y border-outline-variant">
        {rows.map(([label, value]) => (
          <div key={label} className="flex justify-between gap-md py-sm">
            <dt className="text-body-md text-on-surface-variant">{label}</dt>
            <dd className="text-right text-title-sm break-all text-on-surface">{value}</dd>
          </div>
        ))}
      </dl>
      <Button variant="secondary" className="self-start" onClick={() => save(data)}>
        <Download className="size-4" aria-hidden="true" />
        {t('Download all of it')}
      </Button>
    </div>
  );
}

function Signed({
  token,
  onForget,
  onExpired,
}: {
  token: VerificationToken;
  onForget: () => void;
  onExpired: () => void;
}) {
  const t = useT();
  // undefined while it loads; null when this number is not proven.
  const [data, setData] = useState<Data | null | undefined>(undefined);
  const [round, setRound] = useState(0);
  const [sent, setSent] = useState<PrivacyRequest | null>(null);

  useEffect(() => {
    let live = true;
    getOtpService()
      .checkSession(token)
      .then(async (ok) => {
        if (!live) return;
        if (!ok) return onExpired();
        const found = await getPrivacyService().myData(token);
        if (live) setData(found);
      })
      .catch(() => live && setData(null));
    return () => {
      live = false;
    };
    // `onExpired` only clears the session, which unmounts this.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token, round]);

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-sm">
        <p className="text-body-md text-on-surface-variant">
          {t('For {phone}', { phone: formatPhone(token.phoneE164) })}
        </p>
        <Button variant="tertiary" className="px-sm" onClick={onForget}>
          <UserX className="size-4" aria-hidden="true" />
          {t('Use another number')}
        </Button>
      </div>

      <section aria-labelledby="held" className="flex flex-col gap-md">
        <h2 id="held" className="text-headline-md text-on-surface">
          {t('What we hold')}
        </h2>
        {data === undefined ? (
          <Skeleton className="h-[134px]" />
        ) : data ? (
          <Held data={data} />
        ) : (
          <p className="text-body-md text-on-surface-variant">
            {t(
              'We cannot show data here for this number: either nothing is held, or codes are still in test mode. Send “See my data” below and we will confirm it is you and reply.',
            )}
          </p>
        )}
      </section>

      <section aria-labelledby="ask" className="flex flex-col gap-md">
        <h2 id="ask" className="text-headline-md text-on-surface">
          {t('Ask for something')}
        </h2>
        {sent ? (
          <p role="status" className="text-body-md text-on-surface">
            {sent.status === 'done'
              ? t('Done: we will not contact you again.')
              : t('Received. We answer by {date}.', {
                  date: localWords(formatDate(sent.dueAt.slice(0, 10)), t) ?? '',
                })}{' '}
            {t('Reference {code}', { code: sent.reference })}
          </p>
        ) : null}
        <RequestForm
          token={token}
          data={data ?? null}
          onSent={(request) => {
            setSent(request);
            setRound((n) => n + 1);
          }}
        />
      </section>

      {data?.requests.length ? (
        <section aria-labelledby="asked" className="flex flex-col gap-sm">
          <h2 id="asked" className="text-headline-md text-on-surface">
            {t('Your requests')}
          </h2>
          <ul className="divide-y divide-outline-variant border-y border-outline-variant">
            {data.requests.map((r) => (
              <li key={r.id} className="py-sm">
                <p className="text-title-sm text-on-surface">
                  {t(KIND_LABEL[r.kind])}: {t(STATUS[r.status])}
                </p>
                <p className="text-label-md text-on-surface-variant">
                  {r.reference},{' '}
                  {t('asked {date}', {
                    date: localWords(formatDate(r.createdAt.slice(0, 10)), t) ?? '',
                  })}
                  {r.status === 'open'
                    ? `, ${t('due {date}', { date: localWords(formatDate(r.dueAt.slice(0, 10)), t) ?? '' })}`
                    : ''}
                </p>
                {r.response ? <p className="text-body-sm text-on-surface">{r.response}</p> : null}
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </>
  );
}

export function YourData() {
  const t = useT();
  const hydrated = useHydrated();
  const [verification, setVerification] = useVerification();
  const [, setContact] = useContact();

  if (!hydrated) return <Skeleton className="h-[134px]" />;
  if (!verification) {
    return (
      <div className="flex flex-col gap-md">
        <p className="text-body-md text-on-surface">
          {t(
            'Confirm your mobile number to see, correct or delete your data, withdraw consent or complain. We answer within {days} days.',
            { days: PRIVACY.responseDays },
          )}
        </p>
        <VerifyNumber
          submit="Continue"
          verify="Verify"
          note="We use your number only to send the code and to find your data."
        />
      </div>
    );
  }
  return (
    <Signed
      key={verification.phoneE164}
      token={verification}
      onExpired={() => setVerification(null)}
      onForget={() => {
        setVerification(null);
        setContact(null);
      }}
    />
  );
}
