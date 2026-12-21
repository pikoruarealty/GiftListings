'use client';

import Link from 'next/link';
import { LinkProvider } from '@astryxdesign/core/Link';
import { Theme } from '@astryxdesign/core/theme';
import { giftTheme } from '@/theme/gift/gift';
import '@/theme/gift/gift.css';
import { DeviceProvider } from './device-provider';
import { ToastProvider } from './toast-provider';

/** Root client providers. Light mode only: the design has no dark theme. */
export function AppProviders({ children }: { children: React.ReactNode }) {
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
