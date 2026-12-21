'use client';

import React, { useState } from 'react';
import { Building2 } from 'lucide-react';
import { cn } from '@/lib/utils';

interface SmartImageProps {
  src: string;
  alt: string;
  className?: string;
  fallbackLabel?: string;
}

export function SmartImage({ src, alt, className, fallbackLabel }: SmartImageProps) {
  const [failed, setFailed] = useState(false);

  if (failed || !src) {
    return (
      <div
        className={cn(
          'flex flex-col items-center justify-center gap-1 bg-gradient-to-br from-primary-tint via-surface-container-low to-primary-container text-primary select-none',
          className
        )}
        role="img"
        aria-label={alt}
      >
        <Building2 className="w-7 h-7 opacity-70" strokeWidth={1.6} aria-hidden="true" />
        {fallbackLabel ? (
          <span className="text-label-sm font-medium text-on-primary-container/80 px-2 text-center truncate max-w-full">
            {fallbackLabel}
          </span>
        ) : null}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
