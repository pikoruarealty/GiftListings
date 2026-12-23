'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { LinkProvider } from '@astryxdesign/core/Link';
import { Theme } from '@astryxdesign/core/theme';
import { giftTheme } from '@/theme/gift/gift';
import '@/theme/gift/gift.css';
import { captureAttribution } from '@/lib/attribution';
import { DeviceProvider } from './device-provider';
import { ToastProvider } from './toast-provider';

/** Root client providers. Light mode only: the design has no dark theme. */
export function AppProviders({ children }: { children: React.ReactNode }) {
  // Noted on the first page, before the visitor moves on and the campaign tags are gone.
  useEffect(() => void captureAttribution(), []);
  return (
    <Theme theme={giftTheme} mode="light">
      <LinkProvider component={Link}>
        <DeviceProvider>
          <ToastProvider>{children}</ToastProvider>
        </DeviceProvider>
      </LinkProvider>
    </Theme>
  );
}
