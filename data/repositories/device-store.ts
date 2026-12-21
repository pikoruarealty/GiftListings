import type { AreaUnit, VerificationToken } from '../types';

/**
 * Everything that lives on the visitor's device. No login, no server copy.
 * Synchronous reads, change notification for useSyncExternalStore.
 */
export interface DeviceSnapshot {
  savedIds: string[];
  recentIds: string[];
  recentSearches: string[];
  areaUnit: AreaUnit;
  /** Last verified session, so a visitor is not asked for an OTP on every action. */
  verification: VerificationToken | null;
}

export interface DeviceStore {
  getSnapshot(): DeviceSnapshot;
  /** Stable server snapshot (empty) for hydration. */
  getServerSnapshot(): DeviceSnapshot;
  subscribe(listener: () => void): () => void;
  toggleSaved(projectId: string): boolean;
  addRecent(projectId: string): void;
  clearRecent(): void;
  addRecentSearch(query: string): void;
  clearRecentSearches(): void;
  setAreaUnit(unit: AreaUnit): void;
  setVerification(token: VerificationToken | null): void;
}
