'use client';

import { ProjectImage } from '@/components/ui/project-image';
import { Sheet } from '@/components/ui/sheet';
import type { MediaItem } from '@/data/types';
import { useT } from '@/i18n/t';

/** Loaded with next/dynamic on first open (see the units section). */
export default function FloorPlanSheet({
  plan,
  title,
  isOpen,
  onClose,
}: {
  plan: MediaItem;
  title: string;
  isOpen: boolean;
  onClose: () => void;
}) {
  const t = useT();
  return (
    <Sheet
      isOpen={isOpen}
      onOpenChange={(open) => (open ? null : onClose())}
      title={t('{name} floor plan', { name: title })}
      purpose="info"
    >
      <ProjectImage
        media={plan}
        alt={t('{name} floor plan', { name: title })}
        ratio={`${plan.width} / ${plan.height}`}
        sizes="(min-width: 1024px) 480px, 100vw"
        imageClassName="object-contain"
      />
    </Sheet>
  );
}
