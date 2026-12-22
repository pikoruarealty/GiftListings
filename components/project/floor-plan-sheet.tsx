'use client';

import { ProjectImage } from '@/components/ui/project-image';
import { Sheet } from '@/components/ui/sheet';
import type { MediaItem } from '@/data/types';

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
  return (
    <Sheet
      isOpen={isOpen}
      onOpenChange={(open) => (open ? null : onClose())}
      title={`${title} floor plan`}
      purpose="info"
    >
      <ProjectImage
        media={plan}
        alt={`${title} floor plan`}
        ratio={`${plan.width} / ${plan.height}`}
        sizes="(min-width: 1024px) 480px, 100vw"
        imageClassName="object-contain"
      />
    </Sheet>
  );
}
