'use client';

import { Heart } from 'lucide-react';
import { useDevice } from '@/components/providers/device-provider';
import { useToast } from '@/components/providers/toast-provider';
import { cn } from '@/lib/utils';
import { useT } from '@/i18n/t';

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
  const t = useT();
  const { savedIds, store } = useDevice();
  const { showToast } = useToast();
  const saved = savedIds.includes(projectId);

  return (
    <button
      type="button"
      data-track="save"
      aria-pressed={saved}
      aria-label={
        saved
          ? t('Remove {name} from saved', { name: projectName })
          : t('Save {name}', { name: projectName })
      }
      onClick={() => {
        const nowSaved = store.toggleSaved(projectId);
        showToast(
          nowSaved
            ? t('Saved {name}', { name: projectName })
            : t('Removed {name} from saved', { name: projectName }),
        );
      }}
      className={cn(
        'inline-flex size-[44px] items-center justify-center rounded-full',
        tone === 'overlay'
          ? // A 36px disc inside the 44px target.
            'relative isolate text-on-surface before:absolute before:inset-xs before:-z-10 before:rounded-full before:bg-surface-container-lowest before:content-[""] hover:text-primary'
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
