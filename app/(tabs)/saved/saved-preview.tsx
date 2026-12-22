'use client';

import { Building2 } from 'lucide-react';
import { LinkButton } from '@/components/ui/button';
import { useDevice } from '@/components/providers/device-provider';
import { EmptyState } from '@/components/ui/empty-state';

/** Proves the on-device store: a new visitor has nothing saved (no seeded fake data). */
export function SavedPreview() {
  const { savedIds } = useDevice();
  if (savedIds.length === 0) {
    return (
      <EmptyState
        className="mt-lg"
        title="Nothing saved yet"
        description="Tap the heart on a project to keep it here. Saved projects stay on this device."
        action={
          <LinkButton href="/listings">
            <Building2 className="size-4" aria-hidden="true" />
            Browse projects
          </LinkButton>
        }
      />
    );
  }
  return (
    <p className="mt-lg text-body-md text-on-surface-variant">
      {savedIds.length} saved on this device.
    </p>
  );
}
