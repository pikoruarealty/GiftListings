'use client';

/**
 * Admin form fields on Astryx. Astryx inputs are controlled; these keep their own value and put
 * it under `name`, so a form posts straight to a server action.
 */
import { useActionState, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Check, Eye, EyeOff, Upload } from 'lucide-react';
import { Banner } from '@astryxdesign/core/Banner';
import { Button } from '@astryxdesign/core/Button';
import { CheckboxInput } from '@astryxdesign/core/CheckboxInput';
import type { ISODateString } from '@astryxdesign/core/Calendar';
import { DateInput } from '@astryxdesign/core/DateInput';
import { FileInput } from '@astryxdesign/core/FileInput';
import { HStack } from '@astryxdesign/core/HStack';
import { ProgressBar } from '@astryxdesign/core/ProgressBar';
import { Selector } from '@astryxdesign/core/Selector';
import { StackItem } from '@astryxdesign/core/Stack';
import { TextArea } from '@astryxdesign/core/TextArea';
import { TextInput } from '@astryxdesign/core/TextInput';
import { VStack } from '@astryxdesign/core/VStack';
import { MAX_UPLOAD_BYTES, megabytes } from '@/lib/upload-limit';

type Value = string | number | null | undefined;

interface FieldProps {
  label: string;
  name: string;
  hint?: string;
  type?: 'text' | 'email' | 'password' | 'url';
  defaultValue?: Value;
  required?: boolean;
  inputMode?: 'text' | 'numeric' | 'decimal';
  autoComplete?: string;
}

/** A password box always has the eye: what was typed can be checked before sending it. */
export function Field({ label, name, hint, type = 'text', defaultValue, ...props }: FieldProps) {
  const [value, setValue] = useState(String(defaultValue ?? ''));
  const [shown, setShown] = useState(false);
  const secret = type === 'password';
  const input = (
    <TextInput
      label={label}
      htmlName={name}
      description={hint}
      type={secret && shown ? 'text' : type}
      value={value}
      onChange={(v) => setValue(v)}
      isRequired={props.required}
      inputMode={props.inputMode}
      autoComplete={props.autoComplete}
      width="100%"
    />
  );
  if (!secret) return input;
  return (
    <HStack gap={1} vAlign="end">
      <StackItem size="fill">{input}</StackItem>
      <Button
        label={shown ? 'Hide password' : 'Show password'}
        tooltip={shown ? 'Hide password' : 'Show password'}
        variant="ghost"
        isIconOnly
        icon={shown ? <EyeOff aria-hidden="true" /> : <Eye aria-hidden="true" />}
        onClick={() => setShown(!shown)}
      />
    </HStack>
  );
}

export function Area({
  label,
  name,
  hint,
  defaultValue,
  rows = 4,
}: {
  label: string;
  name: string;
  hint?: string;
  defaultValue?: Value;
  rows?: number;
}) {
  const [value, setValue] = useState(String(defaultValue ?? ''));
  return (
    <TextArea
      label={label}
      htmlName={name}
      description={hint}
      rows={rows}
      value={value}
      onChange={(v) => setValue(v)}
      width="100%"
    />
  );
}

export function Pick({
  label,
  name,
  options,
  blank,
  defaultValue,
  onPick,
}: {
  label: string;
  name: string;
  options: readonly { value: string; label: string }[];
  /** A first choice meaning "none". */
  blank?: string;
  defaultValue?: Value;
  /** Told the choice, when the form shows different fields for it. */
  onPick?: (value: string) => void;
}) {
  const choices = blank === undefined ? [...options] : [{ value: '', label: blank }, ...options];
  const [value, setValue] = useState(String(defaultValue ?? choices[0]?.value ?? ''));
  return (
    <Selector
      label={label}
      htmlName={name}
      options={choices}
      value={value}
      onChange={(v) => {
        setValue(v ?? '');
        onPick?.(v ?? '');
      }}
      width="100%"
    />
  );
}

export function DateField({
  label,
  name,
  defaultValue,
}: {
  label: string;
  name: string;
  defaultValue?: string | null;
}) {
  const [value, setValue] = useState<ISODateString | undefined>(
    (defaultValue ?? undefined) as ISODateString | undefined,
  );
  return (
    <>
      <DateInput label={label} value={value} onChange={setValue} hasClear width="100%" />
      <input type="hidden" name={name} value={value ?? ''} />
    </>
  );
}

/** Submits "on" under `name` when ticked: give each box its own name. */
export function Tick({
  label,
  name,
  defaultChecked = false,
}: {
  label: string;
  name: string;
  defaultChecked?: boolean;
}) {
  const [on, setOn] = useState(defaultChecked);
  return <CheckboxInput label={label} htmlName={name} value={on} onChange={(v) => setOn(v)} />;
}

export type ActionState = { error: string | null; done?: string; next?: string };

type Action = (state: ActionState, form: FormData) => Promise<ActionState>;

function Outcome({ state }: { state: ActionState }) {
  if (state.error) return <Banner status="error" title={state.error} />;
  if (state.done) return <Banner status="success" title={state.done} />;
  return null;
}

/** An action's answer, and how many times it has succeeded. */
function useRound(action: Action, onDone?: () => void) {
  const [round, setRound] = useState(0);
  const [state, run, busy] = useActionState(
    async (previous: ActionState, form: FormData) => {
      const next = await action(previous, form);
      // A redirect answers with nothing.
      if (next && !next.error) {
        setRound((n) => n + 1);
        onDone?.();
      }
      return next;
    },
    { error: null },
  );
  return { state: state ?? { error: null }, run, busy, round };
}

/** A form that shows what the server said and waits while it works. */
export function ActionForm({
  action,
  submit,
  children,
  variant = 'primary',
  icon,
  clears = false,
  onDone,
}: {
  action: Action;
  submit: string;
  children?: React.ReactNode;
  variant?: 'primary' | 'secondary' | 'ghost' | 'destructive';
  icon?: React.ReactNode;
  /** For "add" forms: empty the fields once the server has taken them. */
  clears?: boolean;
  /** Called once the server has taken it: a dialog closes itself. */
  onDone?: () => void;
}) {
  const { state, run, busy, round } = useRound(action, onDone);
  return (
    <form action={run}>
      <VStack gap={4}>
        <VStack gap={4} key={clears ? round : 0}>
          {children}
        </VStack>
        <Outcome state={state} />
        <HStack>
          <Button
            type="submit"
            label={submit}
            variant={variant}
            isLoading={busy}
            icon={icon ?? <Check aria-hidden="true" />}
          />
        </HStack>
      </VStack>
    </form>
  );
}

/** What a file form makes: a project's file, a new project, or one from GujRERA. */
export type Upload =
  | { what: 'file'; projectId: string }
  | { what: 'article-photo'; articleId: string }
  /** Empty `adId` adds a banner. */
  | { what: 'ad'; adId: string }
  | { what: 'project' }
  | { what: 'rera' };

/** Sends a form, saying how much of it has gone (0 to 100). */
function send(to: Upload, form: FormData, onSent: (percent: number) => void) {
  return new Promise<ActionState>((resolve) => {
    const query = new URLSearchParams({ what: to.what });
    if (to.what === 'file') query.set('project', to.projectId);
    if (to.what === 'article-photo') query.set('article', to.articleId);
    if (to.what === 'ad') query.set('ad', to.adId);
    const request = new XMLHttpRequest();
    const failed = () =>
      resolve({ error: 'The upload did not finish. Check the connection and try again.' });
    request.open('POST', `/admin/upload?${query}`);
    request.setRequestHeader('x-admin-upload', '1');
    request.responseType = 'json';
    request.upload.onprogress = (e) => {
      if (e.lengthComputable) onSent(Math.floor((e.loaded / e.total) * 100));
    };
    request.upload.onload = () => onSent(100);
    request.onload = () => {
      const state = request.response as ActionState | null;
      if (state) resolve(state);
      else failed();
    };
    request.onerror = request.onabort = failed;
    request.send(form);
  });
}

/** Astryx's file box holds the file itself, so it is added to the form as it is sent. */
export function UploadForm({
  to,
  children,
  label = 'File (25 MB at most)',
  hint,
  accept = 'image/*,application/pdf',
  submit = 'Upload',
  icon,
  onDone,
}: {
  to: Upload;
  children: React.ReactNode;
  label?: string;
  hint?: string;
  accept?: string;
  submit?: string;
  icon?: React.ReactNode;
  onDone?: () => void;
}) {
  const router = useRouter();
  const [state, setState] = useState<ActionState>({ error: null });
  // Null when nothing is being sent.
  const [sent, setSent] = useState<number | null>(null);
  const busy = sent !== null;
  // How many have been taken: the fields start again after each.
  const [round, setRound] = useState(0);
  // Cleared once the server has taken it, and kept when it says no.
  const [held, setHeld] = useState<{ file: File; round: number } | null>(null);
  const file = held?.round === round ? held.file : null;
  // Checked here: past the limit the server drops the connection and the page breaks.
  const tooBig = !!file && file.size > MAX_UPLOAD_BYTES;

  const submitForm = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (busy || tooBig) return;
    const form = new FormData(event.currentTarget);
    if (file) form.set('file', file);
    setState({ error: null });
    setSent(0);
    const next = await send(to, form, setSent);
    setState(next);
    if (next.next) return router.push(next.next);
    setSent(null);
    if (next.error) return;
    setRound((n) => n + 1);
    onDone?.();
    router.refresh();
  };

  return (
    <form onSubmit={submitForm}>
      <VStack gap={4}>
        <FileInput
          label={label}
          description={hint}
          accept={accept}
          value={file}
          onChange={(next) => {
            const one = Array.isArray(next) ? next[0] : next;
            setHeld(one ? { file: one, round } : null);
          }}
          width="100%"
        />
        <VStack gap={4} key={round}>
          {children}
        </VStack>
        <Outcome state={state} />
        {tooBig ? (
          <Banner
            status="error"
            title={`This file is ${megabytes(file.size)}. The limit is ${megabytes(MAX_UPLOAD_BYTES)}.`}
          />
        ) : null}
        {busy && file ? (
          sent < 100 ? (
            <ProgressBar
              label={`Uploading ${megabytes(file.size)}. Keep this window open.`}
              value={sent}
              hasValueLabel
            />
          ) : (
            // All sent: the server is saving it, and may be reading a brochure.
            <ProgressBar label="Uploaded. Saving, keep this window open." isIndeterminate />
          )
        ) : null}
        <HStack>
          <Button
            type="submit"
            label={submit}
            variant="primary"
            isLoading={busy}
            isDisabled={tooBig}
            icon={icon ?? <Upload aria-hidden="true" />}
          />
        </HStack>
      </VStack>
    </form>
  );
}
