'use client';

import { BottomSheet } from '@astryxdesign/core/BottomSheet';
import { Dialog, DialogHeader } from '@astryxdesign/core/Dialog';
import './astryx-styles';
import { useIsDesktop } from '@/hooks/use-media-query';

/**
 * One responsive sheet for every form-like overlay (lead sheet, site visit, filters):
 * a bottom sheet on phones, a centred dialog on desktop. Backed by Astryx for focus
 * trapping, Escape, scrim and drag-to-dismiss, and themed to our cobalt.
 *
 * Sheets live outside the tab bar: they never render it.
 * `purpose="form"` keeps a half-filled form from closing on a stray backdrop tap.
 */
export function Sheet({
  isOpen,
  onOpenChange,
  title,
  subtitle,
  purpose = 'form',
  width = 520,
  short = false,
  children,
}: {
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
  title: string;
  subtitle?: string;
  purpose?: 'required' | 'form' | 'info';
  /** Desktop dialog width in pixels. */
  width?: number;
  /** As tall as its content on phones. Only for sheets with nothing to type: the keyboard would cover it. */
  short?: boolean;
  children: React.ReactNode;
}) {
  const isDesktop = useIsDesktop();

  if (isDesktop) {
    return (
      <Dialog
        isOpen={isOpen}
        onOpenChange={onOpenChange}
        width={width}
        purpose={purpose}
        padding={4}
      >
        <DialogHeader title={title} subtitle={subtitle} onOpenChange={onOpenChange} hasDivider />
        <div className="max-h-[70dvh] overflow-y-auto px-lg pt-lg pb-[2px]">{children}</div>
      </Dialog>
    );
  }

  return (
    <BottomSheet
      isOpen={isOpen}
      onOpenChange={onOpenChange}
      label={title}
      purpose={purpose}
      height={short ? 'fit-content' : 'tall'}
      padding={4}
    >
      <h2 className="text-headline-md text-on-surface">{title}</h2>
      {subtitle ? <p className="mt-xs text-body-sm text-on-surface-variant">{subtitle}</p> : null}
      <div className="mt-lg">{children}</div>
    </BottomSheet>
  );
}
