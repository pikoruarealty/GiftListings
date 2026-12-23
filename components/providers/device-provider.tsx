'use client';

import { createContext, useCallback, useContext, useMemo, useSyncExternalStore } from 'react';
import { getDeviceStore } from '@/data/client';
import type { Contact, DeviceSnapshot, DeviceStore } from '@/data/repositories/device-store';
import type { AreaUnit, VerificationToken } from '@/data/types';
import { CONSENT_VERSION } from '@/lib/config/consent';

interface DeviceContextValue extends DeviceSnapshot {
  store: DeviceStore;
}

const DeviceContext = createContext<DeviceContextValue | null>(null);

/** Saved, recently viewed, searches, area unit and the last OTP session: all on this device. */
export function DeviceProvider({ children }: { children: React.ReactNode }) {
  const store = getDeviceStore();
  const snapshot = useSyncExternalStore(
    store.subscribe,
    store.getSnapshot,
    store.getServerSnapshot,
  );
  const value = useMemo(() => ({ ...snapshot, store }), [snapshot, store]);
  return <DeviceContext.Provider value={value}>{children}</DeviceContext.Provider>;
}

export function useDevice(): DeviceContextValue {
  const ctx = useContext(DeviceContext);
  if (!ctx) throw new Error('useDevice must be used inside <DeviceProvider>');
  return ctx;
}

export function useAreaUnit(): [AreaUnit, (unit: AreaUnit) => void] {
  const { areaUnit, store } = useDevice();
  const set = useCallback((unit: AreaUnit) => store.setAreaUnit(unit), [store]);
  return [areaUnit, set];
}

export function useIsSaved(projectId: string): boolean {
  return useDevice().savedIds.includes(projectId);
}

export function useVerification(): [
  VerificationToken | null,
  (t: VerificationToken | null) => void,
] {
  const { verification, store } = useDevice();
  const set = useCallback((t: VerificationToken | null) => store.setVerification(t), [store]);
  return [verification, set];
}

/** What this visitor has already given. null if never, or if the consent wording has changed. */
export function useContact(): [Contact | null, (contact: Contact | null) => void] {
  const { contact, store } = useDevice();
  const set = useCallback((c: Contact | null) => store.setContact(c), [store]);
  return [contact?.consentVersion === CONSENT_VERSION ? contact : null, set];
}
