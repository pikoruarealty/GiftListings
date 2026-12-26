'use client';

import { useEffect } from 'react';
import { Link } from '@/i18n/navigation';
import { LinkProvider } from '@astryxdesign/core/Link';
import { Theme } from '@astryxdesign/core/theme';
import { giftTheme } from '@/theme/gift/gift';
import '@/theme/gift/gift.css';
import { FinderProvider } from '@/components/match/finder-provider';
import { PrivacyProvider } from '@/components/privacy/privacy-provider';
import { captureAttribution } from '@/lib/attribution';
import { subscribeChoice } from '@/lib/privacy-choice';
import type { Rates } from '@/lib/money';
import { CurrencyProvider } from './currency-provider';
import { DeviceProvider } from './device-provider';
import { ToastProvider } from './toast-provider';

/** Root client providers. Light mode only: the design has no dark theme. */
export function AppProviders({
  rates,
  children,
}: {
  rates: Rates | null;
  children: React.ReactNode;
}) {
  // Noted on the first page, before the visitor moves on and the campaign tags are gone.
  useEffect(() => {
    captureAttribution();
    // Accepting on the banner stores what this visit has seen; rejecting removes it.
    return subscribeChoice(() => void captureAttribution());
  }, []);
  return (
    <Theme theme={giftTheme} mode="light">
      <LinkProvider component={Link}>
        <DeviceProvider>
          <CurrencyProvider rates={rates}>
            <ToastProvider>
              <PrivacyProvider>
                <FinderProvider>{children}</FinderProvider>
              </PrivacyProvider>
            </ToastProvider>
          </CurrencyProvider>
        </DeviceProvider>
      </LinkProvider>
    </Theme>
  );
}
