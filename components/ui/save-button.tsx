'use client';

import { Heart } from 'lucide-react';
import { useDevice } from '@/components/providers/device-provider';
import { useToast } from '@/components/providers/toast-provider';
import { cn } from '@/lib/utils';

/** Save to this device (no login). 44px tap target. */
export function SaveButton({
  projectId,
  projectName,
  tone = 'overlay',
  className,
}: {
  projectId: string;
  projectName: string;
  /** `overlay` sits on a photo; `plain` sits on a page surface. */
  tone?: 'overlay' | 'plain';
  className?: string;
}) {
  const { savedIds, store } = useDevice();
  const { showToast } = useToast();
  const saved = savedIds.includes(projectId);

  return (
    <button
      type="button"
      aria-pressed={saved}
      aria-label={saved ? `Remove ${projectName} from saved` : `Save ${projectName}`}
      onClick={() => {
        const nowSaved = store.toggleSaved(projectId);
        showToast(nowSaved ? `Saved ${projectName}` : `Removed ${projectName} from saved`);
      }}
      className={cn(
        'inline-flex size-[44px] items-center justify-center rounded-full',
        tone === 'overlay'
          ? 'bg-surface-container-lowest/90 text-on-surface hover:bg-surface-container-lowest'
          : 'text-on-surface hover:bg-surface-container-low',
        className,
      )}
    >
      <Heart
        className={cn('size-5', saved ? 'fill-primary text-primary' : '')}
        aria-hidden="true"
      />
    </button>
  );
}
