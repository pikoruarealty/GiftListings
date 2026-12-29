import type { Language } from '@/lib/config/consent';
import type { Currency } from '@/lib/money';
import type { RecentSearch } from '@/lib/recent-searches';
import type { AreaUnit, IsoDateTime, VerificationToken } from '../types';

/** What a visitor has already told us, so no form asks for it twice. */
export interface Contact {
  /** null until a form that needs a name has been filled in. */
  name: string | null;
  consentVersion: string;
  consentAt: IsoDateTime;
  consentPageUrl: string;
  language: Language;
  /** The optional tick for other projects and offers. */
  offers: boolean;
}

/**
 * Everything that lives on the visitor's device. No login, no server copy.
 * Synchronous reads, change notification for useSyncExternalStore.
 */
export interface DeviceSnapshot {
  savedIds: string[];
  recentIds: string[];
  recentSearches: RecentSearch[];
  areaUnit: AreaUnit;
  /** null until chosen: then the device's time zone suggests one. */
  currency: Currency | null;
  /** Last verified session, so a visitor is not asked for an OTP on every action. */
  verification: VerificationToken | null;
  contact: Contact | null;
  /** When the requirement questions were last offered or opened, so they are not pressed again. */
  finderAskedAt: IsoDateTime | null;
  /** When the note about the assistant was last shown. */
  assistantToldAt: IsoDateTime | null;
}

export interface DeviceStore {
  getSnapshot(): DeviceSnapshot;
  /** Stable server snapshot (empty) for hydration. */
  getServerSnapshot(): DeviceSnapshot;
  subscribe(listener: () => void): () => void;
  toggleSaved(projectId: string): boolean;
  addRecent(projectId: string): void;
  clearRecent(): void;
  addRecentSearch(search: Omit<RecentSearch, 'at'>): void;
  removeRecentSearch(search: RecentSearch): void;
  clearRecentSearches(): void;
  setAreaUnit(unit: AreaUnit): void;
  setCurrency(currency: Currency): void;
  setVerification(token: VerificationToken | null): void;
  setContact(contact: Contact | null): void;
  noteFinderAsked(): void;
  noteAssistantTold(): void;
}
