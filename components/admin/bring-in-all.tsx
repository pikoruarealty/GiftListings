'use client';

/**
 * "Bring in all": finds GIFT City's registrations and makes the missing drafts one at a time, so
 * each shows as it arrives and a failure stops nothing. Pressing again carries on: what is
 * already a project is skipped.
 */
import { useRef, useState } from 'react';
import { Download, Square } from 'lucide-react';
import { Banner } from '@astryxdesign/core/Banner';
import { Button } from '@astryxdesign/core/Button';
import { HStack } from '@astryxdesign/core/HStack';
import { ProgressBar } from '@astryxdesign/core/ProgressBar';
import { TextInput } from '@astryxdesign/core/TextInput';
import { VStack } from '@astryxdesign/core/VStack';
import { bringInAction, findGiftAction } from '@/data/admin/actions';
import type { BringInResult, GiftCandidate } from '@/data/admin/import';
import { Line, Note, OpenLink } from './page';

interface Outcome {
  candidate: GiftCandidate;
  result: BringInResult;
}

export function BringInAll() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);
  const [held, setHeld] = useState(0);
  const [outcomes, setOutcomes] = useState<Outcome[]>([]);
  const stop = useRef(false);

  async function bring(candidate: GiftCandidate, blockNo: number | null) {
    const result = await bringInAction(candidate.projectId, candidate.regNo, blockNo).catch(
      (): BringInResult => ({ status: 'failed', message: 'The server did not answer.' }),
    );
    setOutcomes((all) => [
      ...all.filter((o) => o.candidate.regNo !== candidate.regNo),
      { candidate, result },
    ]);
  }

  async function run() {
    stop.current = false;
    setBusy(true);
    setError(null);
    setOutcomes([]);
    setProgress(null);
    const answer = await findGiftAction().catch(() => ({
      error: 'The server did not answer.',
      found: [] as GiftCandidate[],
    }));
    setError(answer.error);
    const todo = answer.found.filter((c) => !c.heldBy);
    setHeld(answer.found.length - todo.length);
    for (const [i, candidate] of todo.entries()) {
      if (stop.current) break;
      setProgress({ done: i, total: todo.length });
      await bring(candidate, null);
      setProgress({ done: i + 1, total: todo.length });
    }
    setBusy(false);
  }

  const of = <S extends BringInResult['status']>(status: S) =>
    outcomes.filter((o) => o.result.status === status);
  const added = of('added');

  return (
    <VStack gap={4}>
      <Note>
        Makes a draft for every registration whose plot is in GIFT City and is not a project yet. It
        takes 15 to 30 minutes the first time: keep this tab open. Nothing is published.
      </Note>
      <HStack gap={3}>
        <Button
          label="Bring in all"
          variant="primary"
          icon={<Download aria-hidden="true" />}
          isLoading={busy}
          onClick={run}
        />
        {busy ? (
          <Button
            label="Stop"
            variant="secondary"
            icon={<Square aria-hidden="true" />}
            onClick={() => (stop.current = true)}
          />
        ) : null}
      </HStack>
      {error ? <Banner status="error" title={error} /> : null}
      {busy && !progress ? <ProgressBar label="Reading GujRERA's list" isIndeterminate /> : null}
      {progress ? (
        <ProgressBar
          label={`Looked at ${progress.done} of ${progress.total}: ${added.length} added`}
          value={progress.done}
          max={progress.total}
        />
      ) : null}
      {progress && !busy ? (
        <Banner
          status="success"
          title={`${added.length} added, ${held} already there, ${of('outside').length} outside GIFT City.`}
        />
      ) : null}

      {added.map(({ candidate, result }) =>
        result.status === 'added' ? (
          <Line key={candidate.regNo} title={candidate.name} note="Added as a draft">
            <OpenLink href={`/admin/projects/${result.id}`} label="Open" newTab />
          </Line>
        ) : null,
      )}
      {of('needs_block').map(({ candidate }) => (
        <NeedsBlock key={candidate.regNo} candidate={candidate} bring={bring} disabled={busy} />
      ))}
      {of('failed').map(({ candidate, result }) => (
        <Line
          key={candidate.regNo}
          title={candidate.name}
          note={result.status === 'failed' ? result.message : undefined}
        >
          <Note>Not added</Note>
        </Line>
      ))}
      {of('no_map').length ? (
        <Note>
          No map on GujRERA, so not known to be in GIFT City:{' '}
          {of('no_map')
            .map((o) => o.candidate.name)
            .join(', ')}
          . Import any of them by number below.
        </Note>
      ) : null}
    </VStack>
  );
}

function NeedsBlock({
  candidate,
  bring,
  disabled,
}: {
  candidate: GiftCandidate;
  bring: (candidate: GiftCandidate, blockNo: number) => Promise<void>;
  disabled: boolean;
}) {
  const [value, setValue] = useState('');
  const [busy, setBusy] = useState(false);
  const blockNo = /^\d\d$/.test(value.trim()) ? Number(value) : null;
  return (
    <Line title={candidate.name} note="GujRERA does not say the block">
      <HStack gap={2} vAlign="end">
        <TextInput label="Block number" value={value} onChange={setValue} width={120} />
        <Button
          label="Bring in"
          variant="secondary"
          icon={<Download aria-hidden="true" />}
          isLoading={busy}
          isDisabled={disabled || blockNo == null}
          onClick={async () => {
            setBusy(true);
            await bring(candidate, blockNo!);
            setBusy(false);
          }}
        />
      </HStack>
    </Line>
  );
}
