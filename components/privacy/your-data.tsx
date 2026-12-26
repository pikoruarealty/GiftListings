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
  const rows = [
    ['Name', data.name ?? 'Not given'],
    ['Phone', formatPhone(data.phone)],
    ['Email', data.email ?? 'Not given'],
    ['Brochure requests', String(data.enquiries.length)],
    ['Site visits', String(data.visits.length)],
    ['Last contact', formatDate(data.lastContact.slice(0, 10))],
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
        Download all of it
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
        <p className="text-body-md text-on-surface-variant">For {formatPhone(token.phoneE164)}</p>
        <Button variant="tertiary" className="px-sm" onClick={onForget}>
          <UserX className="size-4" aria-hidden="true" />
          Use another number
        </Button>
      </div>

      <section aria-labelledby="held" className="flex flex-col gap-md">
        <h2 id="held" className="text-headline-md text-on-surface">
          What we hold
        </h2>
        {data === undefined ? (
          <Skeleton className="h-[134px]" />
        ) : data ? (
          <Held data={data} />
        ) : (
          <p className="text-body-md text-on-surface-variant">
            We cannot show data here for this number: either nothing is held, or codes are still in
            test mode. Send “See my data” below and we will confirm it is you and reply.
          </p>
        )}
      </section>

      <section aria-labelledby="ask" className="flex flex-col gap-md">
        <h2 id="ask" className="text-headline-md text-on-surface">
          Ask for something
        </h2>
        {sent ? (
          <p role="status" className="text-body-md text-on-surface">
            {sent.status === 'done'
              ? 'Done: we will not contact you again.'
              : `Received. We answer by ${formatDate(sent.dueAt.slice(0, 10))}.`}{' '}
            Reference {sent.reference}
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
            Your requests
          </h2>
          <ul className="divide-y divide-outline-variant border-y border-outline-variant">
            {data.requests.map((r) => (
              <li key={r.id} className="py-sm">
                <p className="text-title-sm text-on-surface">
                  {KIND_LABEL[r.kind]}: {STATUS[r.status]}
                </p>
                <p className="text-label-md text-on-surface-variant">
                  {r.reference}, asked {formatDate(r.createdAt.slice(0, 10))}
                  {r.status === 'open' ? `, due ${formatDate(r.dueAt.slice(0, 10))}` : ''}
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
  const hydrated = useHydrated();
  const [verification, setVerification] = useVerification();
  const [, setContact] = useContact();

  if (!hydrated) return <Skeleton className="h-[134px]" />;
  if (!verification) {
    return (
      <div className="flex flex-col gap-md">
        <p className="text-body-md text-on-surface">
          Confirm your mobile number to see, correct or delete your data, withdraw consent or
          complain. We answer within {PRIVACY.responseDays} days.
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
