import { isCurrency, type Currency } from '@/lib/money';
import { addSearch, readSearches, type RecentSearch } from '@/lib/recent-searches';
import type { Contact, DeviceSnapshot, DeviceStore } from '../repositories/device-store';
import type { AreaUnit, VerificationToken } from '../types';

const KEY = 'giftcitydekho_device_v1';
const MAX_RECENT = 12;

/** What a first-time visitor has: nothing. No fake saved items, no fake history. */
const EMPTY: DeviceSnapshot = Object.freeze({
  savedIds: [],
  recentIds: [],
  recentSearches: [],
  areaUnit: 'sqft',
  currency: null,
  verification: null,
  contact: null,
  finderAskedAt: null,
  assistantToldAt: null,
}) as DeviceSnapshot;

function parse(raw: string | null): DeviceSnapshot {
  if (!raw) return EMPTY;
  try {
    const v = JSON.parse(raw) as Partial<DeviceSnapshot>;
    const token = v.verification;
    const verification =
      token &&
      typeof token.value === 'string' &&
      // Unsigned tokens from before the server signed them: ask for a code again.
      !token.value.startsWith('mock.') &&
      new Date(token.expiresAt).getTime() > Date.now()
        ? token
        : null;
    return {
      savedIds: Array.isArray(v.savedIds) ? v.savedIds.filter((x) => typeof x === 'string') : [],
      recentIds: Array.isArray(v.recentIds) ? v.recentIds.filter((x) => typeof x === 'string') : [],
      recentSearches: readSearches(v.recentSearches),
      areaUnit: v.areaUnit === 'sqm' ? 'sqm' : 'sqft',
      currency: isCurrency(v.currency) ? v.currency : null,
      verification,
      contact:
        v.contact && typeof v.contact.consentVersion === 'string' ? (v.contact as Contact) : null,
      finderAskedAt: typeof v.finderAskedAt === 'string' ? v.finderAskedAt : null,
      assistantToldAt: typeof v.assistantToldAt === 'string' ? v.assistantToldAt : null,
    };
  } catch {
    return EMPTY;
  }
}

/** localStorage-backed store with a stable snapshot (safe for useSyncExternalStore). */
export function createLocalStorageDeviceStore(): DeviceStore {
  let snapshot: DeviceSnapshot = EMPTY;
  let loaded = false;
  const listeners = new Set<() => void>();

  function load() {
    if (loaded || typeof window === 'undefined') return;
    loaded = true;
    try {
      snapshot = parse(window.localStorage.getItem(KEY));
    } catch {
      snapshot = EMPTY;
    }
    window.addEventListener('storage', (e) => {
      if (e.key !== KEY) return;
      snapshot = parse(e.newValue);
      listeners.forEach((l) => l());
    });
  }

  function commit(next: DeviceSnapshot) {
    snapshot = next;
    try {
      window.localStorage.setItem(KEY, JSON.stringify(next));
    } catch {
      /* private mode or full: keep in memory only */
    }
    listeners.forEach((l) => l());
  }

  return {
    getSnapshot() {
      load();
      return snapshot;
    },
    getServerSnapshot: () => EMPTY,
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    toggleSaved(projectId) {
      load();
      const has = snapshot.savedIds.includes(projectId);
      commit({
        ...snapshot,
        savedIds: has
          ? snapshot.savedIds.filter((id) => id !== projectId)
          : [projectId, ...snapshot.savedIds],
      });
      return !has;
    },
    addRecent(projectId) {
      load();
      if (snapshot.recentIds[0] === projectId) return;
      commit({
        ...snapshot,
        recentIds: [projectId, ...snapshot.recentIds.filter((id) => id !== projectId)].slice(
          0,
          MAX_RECENT,
        ),
      });
    },
    clearRecent() {
      load();
      commit({ ...snapshot, recentIds: [] });
    },
    addRecentSearch(search) {
      load();
      commit({
        ...snapshot,
        recentSearches: addSearch(snapshot.recentSearches, {
          ...search,
          at: new Date().toISOString(),
        }),
      });
    },
    removeRecentSearch(search: RecentSearch) {
      load();
      commit({
        ...snapshot,
        recentSearches: snapshot.recentSearches.filter(
          (s) => s.query !== search.query || s.text !== search.text,
        ),
      });
    },
    clearRecentSearches() {
      load();
      commit({ ...snapshot, recentSearches: [] });
    },
    setAreaUnit(unit: AreaUnit) {
      load();
      commit({ ...snapshot, areaUnit: unit });
    },
    setCurrency(currency: Currency) {
      load();
      commit({ ...snapshot, currency });
    },
    setVerification(token: VerificationToken | null) {
      load();
      commit({ ...snapshot, verification: token });
    },
    setContact(contact: Contact | null) {
      load();
      commit({ ...snapshot, contact });
    },
    noteFinderAsked() {
      load();
      commit({ ...snapshot, finderAskedAt: new Date().toISOString() });
    },
    noteAssistantTold() {
      load();
      commit({ ...snapshot, assistantToldAt: new Date().toISOString() });
    },
  };
}
