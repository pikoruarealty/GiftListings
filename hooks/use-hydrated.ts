'use client';

import { useSyncExternalStore } from 'react';

const never = () => () => {};

/** False on the server and first paint, when what is on the device is not yet known. */
export function useHydrated(): boolean {
  return useSyncExternalStore(
    never,
    () => true,
    () => false,
  );
}
