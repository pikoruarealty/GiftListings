'use client';

import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import type { AreaUnit, Project } from '@/lib/data';
import { getProjectBySlug } from '@/lib/data';

export interface EnquiryRecord {
  id: string;
  projectSlug: string;
  projectName: string;
  dateLabel: string;
  kind: 'lead' | 'visit';
  tags: string[];
  detail?: string;
}

interface PersistedState {
  savedIds: string[];
  recentIds: string[];
  enquiries: EnquiryRecord[];
  recentSearches: string[];
  areaUnit: AreaUnit;
}

const DEFAULT_STATE: PersistedState = {
  savedIds: ['sobha-dream-heights', 'gift-one-tower'],
  recentIds: ['the-address', 'sobha-dream-heights'],
  enquiries: [
    {
      id: 'GL-2026-4108',
      projectSlug: 'sobha-dream-heights',
      projectName: 'Sobha Dream Heights',
      dateLabel: '18 Dec 2026',
      kind: 'lead',
      tags: ['Price sheet', 'Brochure'],
    },
    {
      id: 'SV-2026-2091',
      projectSlug: 'gift-one-tower',
      projectName: 'Gift One Tower',
      dateLabel: '15 Dec 2026',
      kind: 'visit',
      tags: ['Site visit booked'],
      detail: 'Block 14, Zone 1 · 11:30 AM',
    },
  ],
  recentSearches: ['3 BHK Apartments in Block 41', 'Office lease SEZ Zone 1'],
  areaUnit: 'sqft',
};

const STORAGE_KEY = 'giftcitydekho_state_v1';

interface LeadSheetPayload {
  project: Project;
  presetConfig?: string;
  mode?: 'price' | 'brochure' | 'whatsapp';
}

interface SiteVisitSheetPayload {
  project: Project;
}

interface AppContextValue extends PersistedState {
  hydrated: boolean;
  isSaved: (slug: string) => boolean;
  toggleSaved: (slug: string, name?: string) => void;
  addRecent: (slug: string) => void;
  addEnquiry: (record: EnquiryRecord) => void;
  addRecentSearch: (query: string) => void;
  clearRecentSearches: () => void;
  setAreaUnit: (unit: AreaUnit) => void;
  leadSheet: LeadSheetPayload | null;
  openLeadSheet: (projectSlug?: string, options?: { presetConfig?: string; mode?: 'price' | 'brochure' | 'whatsapp' }) => void;
  closeLeadSheet: () => void;
  siteVisitSheet: SiteVisitSheetPayload | null;
  openSiteVisitSheet: (projectSlug?: string) => void;
  closeSiteVisitSheet: () => void;
  toastMessage: string | null;
  showToast: (msg: string) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<PersistedState>(DEFAULT_STATE);
  const [hydrated, setHydrated] = useState(false);
  const [leadSheet, setLeadSheet] = useState<LeadSheetPayload | null>(null);
  const [siteVisitSheet, setSiteVisitSheet] = useState<SiteVisitSheetPayload | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  useEffect(() => {
    const id = window.setTimeout(() => {
      try {
        const raw = window.localStorage.getItem(STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw) as Partial<PersistedState>;
          setState((prev) => ({
            savedIds: Array.isArray(parsed.savedIds) ? parsed.savedIds : prev.savedIds,
            recentIds: Array.isArray(parsed.recentIds) ? parsed.recentIds : prev.recentIds,
            enquiries: Array.isArray(parsed.enquiries) ? parsed.enquiries : prev.enquiries,
            recentSearches: Array.isArray(parsed.recentSearches)
              ? parsed.recentSearches
              : prev.recentSearches,
            areaUnit: parsed.areaUnit === 'sqm' ? 'sqm' : 'sqft',
          }));
        }
      } catch {
        // Ignore storage read errors
      } finally {
        setHydrated(true);
      }
    }, 0);
    return () => window.clearTimeout(id);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage write errors
    }
  }, [state, hydrated]);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
  }, []);

  useEffect(() => {
    if (!toastMessage) return;
    const t = window.setTimeout(() => setToastMessage(null), 2600);
    return () => window.clearTimeout(t);
  }, [toastMessage]);

  const isSaved = useCallback((slug: string) => state.savedIds.includes(slug), [state.savedIds]);

  const toggleSaved = useCallback(
    (slug: string, name?: string) => {
      setState((prev) => {
        const exists = prev.savedIds.includes(slug);
        const nextSaved = exists
          ? prev.savedIds.filter((id) => id !== slug)
          : [slug, ...prev.savedIds];
        showToast(exists ? `Removed ${name ?? 'project'} from saved` : `Saved ${name ?? 'project'}`);
        return { ...prev, savedIds: nextSaved };
      });
    },
    [showToast]
  );

  const addRecent = useCallback((slug: string) => {
    setState((prev) => {
      if (prev.recentIds[0] === slug) return prev;
      return {
        ...prev,
        recentIds: [slug, ...prev.recentIds.filter((id) => id !== slug)].slice(0, 12),
      };
    });
  }, []);

  const addEnquiry = useCallback((record: EnquiryRecord) => {
    setState((prev) => ({
      ...prev,
      enquiries: [record, ...prev.enquiries],
    }));
  }, []);

  const addRecentSearch = useCallback((query: string) => {
    const clean = query.trim();
    if (!clean) return;
    setState((prev) => ({
      ...prev,
      recentSearches: [clean, ...prev.recentSearches.filter((q) => q !== clean)].slice(0, 6),
    }));
  }, []);

  const clearRecentSearches = useCallback(() => {
    setState((prev) => ({ ...prev, recentSearches: [] }));
  }, []);

  const setAreaUnit = useCallback(
    (areaUnit: AreaUnit) => {
      setState((prev) => ({ ...prev, areaUnit }));
      showToast(`Area unit set to ${areaUnit === 'sqm' ? 'sq m' : 'sq ft'}`);
    },
    [showToast]
  );

  const openLeadSheet = useCallback(
    (
      projectSlug = 'sobha-dream-heights',
      options?: { presetConfig?: string; mode?: 'price' | 'brochure' | 'whatsapp' }
    ) => {
      const project = getProjectBySlug(projectSlug) ?? getProjectBySlug('sobha-dream-heights');
      if (!project) return;
      setLeadSheet({ project, presetConfig: options?.presetConfig, mode: options?.mode });
    },
    []
  );

  const closeLeadSheet = useCallback(() => setLeadSheet(null), []);

  const openSiteVisitSheet = useCallback((projectSlug = 'sobha-dream-heights') => {
    const project = getProjectBySlug(projectSlug) ?? getProjectBySlug('sobha-dream-heights');
    if (!project) return;
    setSiteVisitSheet({ project });
  }, []);

  const closeSiteVisitSheet = useCallback(() => setSiteVisitSheet(null), []);

  return (
    <AppContext.Provider
      value={{
        ...state,
        hydrated,
        isSaved,
        toggleSaved,
        addRecent,
        addEnquiry,
        addRecentSearch,
        clearRecentSearches,
        setAreaUnit,
        leadSheet,
        openLeadSheet,
        closeLeadSheet,
        siteVisitSheet,
        openSiteVisitSheet,
        closeSiteVisitSheet,
        toastMessage,
        showToast,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error('useApp must be used inside AppProvider');
  }
  return ctx;
}
