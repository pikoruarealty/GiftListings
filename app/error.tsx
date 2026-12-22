'use client';

import { RotateCw } from 'lucide-react';
import { Button } from '@/components/ui/button';

export default function GlobalError({ reset }: { error: Error; reset: () => void }) {
  return (
    <main
      id="main"
      className="flex min-h-dvh flex-col items-center justify-center gap-md px-lg text-center"
    >
      <h1 className="text-headline-lg text-on-surface">Something went wrong</h1>
      <p className="max-w-[24rem] text-body-md text-on-surface-variant">
        We could not load this page. Please try again.
      </p>
      <Button onClick={reset}>
        <RotateCw className="size-4" aria-hidden="true" />
        Try again
      </Button>
    </main>
  );
}
