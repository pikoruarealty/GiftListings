'use client';

import { useEffect } from 'react';
import { usePathname } from '@/i18n/navigation';
import { subscribeChoice } from '@/lib/privacy-choice';
import { track } from '@/lib/track';

/** Notes each screen opened, for those who accepted the browsing record. */
export function PageViews() {
  const path = usePathname();
  useEffect(() => {
    track('view');
    // Accepting on the banner counts the screen it was accepted on.
    return subscribeChoice(() => track('view'));
  }, [path]);
  return null;
}
