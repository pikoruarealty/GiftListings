'use client';

/** Each request with its due date and what can be done about the person. */
import { Ban, Download, Trash2 } from 'lucide-react';
import { EmptyState } from '@astryxdesign/core/EmptyState';
import {
  answerRequestAction,
  eraseAction,
  stopContactingAction,
} from '@/data/admin/privacy-actions';
import type { AdminRequest } from '@/data/admin/privacy';
import type { PrivacyKind } from '@/data/types';
import { formatDate } from '@/lib/format';
import { formatPhone } from '@/lib/phone';
import { ActionForm, Area, Pick, Tick } from './form';
import { Block, Fold, Note, OpenLink, Status, Words } from './page';

const KIND: Record<PrivacyKind, string> = {
  access: 'Wants their data',
  correction: 'Correction',
  erasure: 'Deletion',
  withdraw: 'Withdrawal',
  nominee: 'Nominee',
  grievance: 'Complaint',
};

const day = (iso: string) => formatDate(iso.slice(0, 10))!;

function state(r: AdminRequest) {
  if (r.status === 'done')
    return { label: `Done ${day(r.resolvedAt!)}`, variant: 'success' } as const;
  if (r.status === 'refused') return { label: 'Refused', variant: 'neutral' } as const;
  const late = r.dueAt < new Date().toISOString();
  return late
    ? ({ label: `Overdue since ${day(r.dueAt)}`, variant: 'error' } as const)
    : ({ label: `Due ${day(r.dueAt)}`, variant: 'warning' } as const);
}

const who = (r: AdminRequest) =>
  r.erased ? 'Erased' : [r.name, r.phone && formatPhone(r.phone)].filter(Boolean).join(', ');

function Request({ r }: { r: AdminRequest }) {
  const mayErase = !r.erased && r.erasableFrom <= new Date().toISOString();
  return (
    <>
      <Status of={state(r)} />
      {r.details ? <Words>{r.details}</Words> : null}
      {r.response ? <Note>Answer: {r.response}</Note> : null}
      {r.phoneVerified ? null : (
        <Note>Not proven by a real code: confirm it is them before sharing or changing data.</Note>
      )}
      {r.status === 'open' ? (
        <ActionForm action={answerRequestAction.bind(null, r.id, r.reference)} submit="Save answer">
          <Pick
            label="Result"
            name="status"
            options={[
              { value: 'done', label: 'Done' },
              { value: 'refused', label: 'Not accepted' },
            ]}
          />
          <Area label="What was done, or why not" name="response" rows={3} />
        </ActionForm>
      ) : null}
      {r.erased ? null : (
        <>
          <OpenLink href={`/admin/privacy/export/${r.customerId}`} label="Download their data" />
          {r.doNotContact ? (
            <Note>Marked do not contact.</Note>
          ) : (
            <ActionForm
              action={stopContactingAction.bind(null, r.customerId, r.reference)}
              submit="Stop contacting"
              variant="secondary"
              icon={<Ban aria-hidden="true" />}
            />
          )}
          {mayErase ? (
            <ActionForm
              action={eraseAction.bind(null, r.customerId, r.reference)}
              submit="Erase"
              variant="destructive"
              icon={<Trash2 aria-hidden="true" />}
            >
              <Tick
                name="sure"
                label="Remove their name, number and enquiries. This cannot be undone."
              />
            </ActionForm>
          ) : (
            <Note>Can be erased from {day(r.erasableFrom)} (a year after the last contact).</Note>
          )}
        </>
      )}
    </>
  );
}

export function PrivacyView({ requests }: { requests: AdminRequest[] }) {
  if (!requests.length) {
    return (
      <EmptyState
        title="No requests"
        description="Requests sent from the Your data page appear here."
        icon={<Download aria-hidden="true" />}
      />
    );
  }
  return (
    <Block>
      {requests.map((r) => (
        <Fold key={r.id} title={`${r.reference} · ${KIND[r.kind]} · ${who(r)}`}>
          <Request r={r} />
        </Fold>
      ))}
    </Block>
  );
}
