'use client';

import { useMemo, useState } from 'react';
import { Typeahead } from '@astryxdesign/core/Typeahead';
import type { SearchableItem, SearchSource } from '@astryxdesign/core/Typeahead';
import './astryx-styles';
import type { Place, PlaceSuggestion } from '@/data/types';
import { useT } from '@/i18n/t';

type Item = SearchableItem<Place & { detail: string | null }>;

const toItem = (p: Place & { id: string; detail?: string | null }): Item => ({
  id: p.id,
  label: p.name,
  auxiliaryData: { name: p.name, lat: p.lat, lng: p.lng, detail: p.detail ?? null },
});

/**
 * A place, picked from a few fixed ones or found by typing its name. Matches appear as the
 * visitor types, after a pause.
 */
export function PlaceField({
  label,
  places,
  value,
  search,
  onChange,
}: {
  label: string;
  /** Offered before anything is typed. */
  places: (Place & { id: string })[];
  value: Place | null;
  /** Null when the search does not answer. */
  search: (text: string) => Promise<PlaceSuggestion[] | null>;
  onChange: (place: Place | null) => void;
}) {
  const t = useT();
  const [failed, setFailed] = useState(false);
  const source = useMemo<SearchSource<Item>>(() => {
    const fixed = places.map(toItem);
    return {
      bootstrap: () => fixed,
      search: async (query, context) => {
        const text = query.trim().toLowerCase();
        const own = fixed.filter((i) => i.label.toLowerCase().includes(text));
        if (text.length < 3) return own;
        context?.update(own);
        const found = await search(text);
        setFailed(found === null);
        // A listed place found again by name is not offered twice (within about 300 m).
        const listed = (p: PlaceSuggestion) =>
          own.some((i) => {
            const at = i.auxiliaryData!;
            return Math.abs(at.lat - p.lat) < 0.003 && Math.abs(at.lng - p.lng) < 0.003;
          });
        return [...own, ...(found ?? []).filter((p) => !listed(p)).map(toItem)];
      },
    };
  }, [places, search]);

  return (
    <div className="site-field">
      <Typeahead<Item>
        label={label}
        placeholder={t('Type a place, or pick one')}
        description={t('What you type is sent to OpenStreetMap services to find the place.')}
        searchSource={source}
        value={value ? toItem({ ...value, id: 'chosen' }) : null}
        onChange={(item) => {
          const picked = item?.auxiliaryData;
          onChange(picked ? { name: picked.name, lat: picked.lat, lng: picked.lng } : null);
        }}
        renderItem={(item) => (
          <span className="flex min-w-0 flex-col">
            <span className="text-body-md text-on-surface">{item.label}</span>
            {item.auxiliaryData?.detail ? (
              <span className="text-label-md text-on-surface-variant">
                {item.auxiliaryData.detail}
              </span>
            ) : null}
          </span>
        )}
        hasEntriesOnFocus
        maxMenuItems={12}
        debounceMs={500}
        emptySearchText={t('No place found')}
        startIcon="search"
        size="lg"
        width="100%"
        status={
          failed
            ? {
                type: 'warning',
                message: t('Search is not answering. Pick one of the listed places.'),
              }
            : undefined
        }
      />
    </div>
  );
}
