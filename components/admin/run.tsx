'use client';

import { useState, useTransition } from 'react';
import { AlertDialog } from '@astryxdesign/core/AlertDialog';
import { Banner } from '@astryxdesign/core/Banner';
import { Button } from '@astryxdesign/core/Button';
import { HStack } from '@astryxdesign/core/HStack';
import { Text } from '@astryxdesign/core/Text';
import { VStack } from '@astryxdesign/core/VStack';
import type { ActionState } from './form';

/** A button that runs one action and says what came of it. */
export function Run({
  label,
  icon,
  action,
  confirm,
}: {
  label: string;
  icon: React.ReactNode;
  action: () => Promise<ActionState>;
  /** A question to answer first. */
  confirm?: { title: string; description: string };
}) {
  const [busy, start] = useTransition();
  const [result, setResult] = useState<ActionState | null>(null);
  const [asking, setAsking] = useState(false);
  const run = () => start(async () => setResult(await action()));
  return (
    <VStack gap={2}>
      <HStack>
        <Button
          label={label}
          size="sm"
          icon={icon}
          isLoading={busy}
          onClick={() => (confirm ? setAsking(true) : run())}
        />
      </HStack>
      {result?.error ? <Banner status="error" title={result.error} /> : null}
      {result?.done && !confirm ? <Text type="supporting">{result.done}</Text> : null}
      {confirm ? (
        <AlertDialog
          isOpen={asking}
          onOpenChange={setAsking}
          title={confirm.title}
          description={confirm.description}
          actionLabel={label}
          onAction={() => {
            setAsking(false);
            run();
          }}
        />
      ) : null}
    </VStack>
  );
}
