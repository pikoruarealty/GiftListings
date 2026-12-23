'use client';

import { useState } from 'react';
import { Lightbox } from '@astryxdesign/core/Lightbox';
import './astryx-styles';

export interface ViewerImage {
  src: string;
  alt: string;
  caption: string;
}

/**
 * Full-screen viewer with previous / next, swipe, zoom and keyboard control, from Astryx.
 * Load it with next/dynamic on first open.
 */
export default function PhotoViewer({
  images,
  startAt,
  onClose,
}: {
  images: ViewerImage[];
  startAt: number;
  onClose: () => void;
}) {
  const [index, setIndex] = useState(startAt);
  return (
    <Lightbox
      isOpen
      onOpenChange={(open) => (open ? null : onClose())}
      media={images}
      index={index}
      onIndexChange={setIndex}
      hasZoom
    />
  );
}
