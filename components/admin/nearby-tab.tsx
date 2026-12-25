'use client';

/** Places near a project: two measured automatically, and others found by name. */
import { useMemo, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { Text } from '@astryxdesign/core/Text';
import { Typeahead } from '@astryxdesign/core/Typeahead';
import { VStack } from '@astryxdesign/core/VStack';
import {
  addPlaceAction,
  removePlaceAction,
  searchPlacesAdminAction,
} from '@/data/admin/part-actions';
import type { AdminProject } from '@/data/admin/projects';
import type { PlaceSuggestion } from '@/data/types';
import { formatDistanceKm } from '@/lib/format';
import { NEARBY_LABEL } from '@/lib/rules/labels';
import { ActionForm, Pick } from './form';
import { PLACE_OPTIONS } from './options';
import { Block, Line, Note, OpenLink, Words } from './page';

type Found = { id: string; label: string; auxiliaryData: PlaceSuggestion };

function PlacePicker() {
  const [picked, setPicked] = useState<Found | null>(null);
  const source = useMemo(
    () => ({
      bootstrap: () => [],
      search: async (query: string): Promise<Found[]> =>
        ((await searchPlacesAdminAction(query)) ?? []).map((p) => ({
          id: p.id,
          label: p.detail ? `${p.name} · ${p.detail}` : p.name,
          auxiliaryData: p,
        })),
    }),
    [],
  );
  return (
    <>
      <Typeahead<Found>
        label="Place"
        placeholder="Type a name, such as Ahmedabad airport"
        searchSource={source}
        value={picked}
        onChange={setPicked}
        // The search server is shared: ask late, and only for three letters or more.
        minQueryLength={3}
        debounceMs={500}
        emptySearchText="Nothing found by that name"
        width="100%"
      />
      <input type="hidden" name="placeName" value={picked?.auxiliaryData.name ?? ''} />
      <input type="hidden" name="placeLat" value={picked?.auxiliaryData.lat ?? ''} />
      <input type="hidden" name="placeLng" value={picked?.auxiliaryData.lng ?? ''} />
    </>
  );
}

export function NearbyTab({
  projectId,
  onMap,
  places,
}: {
  projectId: string;
  onMap: boolean;
  places: AdminProject['nearby'];
}) {
  const automatic = places.filter((p) => p.category === 'metro' || p.category === 'landmark');
  const added = places
    .filter((p) => !automatic.includes(p))
    .sort((a, b) => a.distanceKm - b.distanceKm);
  return (
    <>
      <Block title="Measured automatically">
        {automatic.length ? (
          automatic.map((p) => (
            <Line
              key={p.id}
              title={p.name}
              note={`${NEARBY_LABEL[p.category]} · ${formatDistanceKm(p.distanceKm)} on foot`}
            >
              {null}
            </Line>
          ))
        ) : (
          <Words>Nothing yet. Saving the map position under Location measures them.</Words>
        )}
        <Note>The metro and the nearest well-known place follow the map position.</Note>
      </Block>
      {added.length ? (
        <Block title="Added places">
          {added.map((p) => (
            <Line
              key={p.id}
              title={p.name}
              note={`${NEARBY_LABEL[p.category]} · ${formatDistanceKm(p.distanceKm)}${
                p.travelTimeMin ? `, about ${p.travelTimeMin} min by car` : ''
              }`}
            >
              <ActionForm
                action={removePlaceAction.bind(null, projectId, p.id)}
                submit="Remove"
                variant="ghost"
                icon={<Trash2 aria-hidden="true" />}
              />
            </Line>
          ))}
        </Block>
      ) : null}
      <Block title="Add a place">
        {onMap ? (
          <ActionForm
            action={addPlaceAction.bind(null, projectId)}
            submit="Add place"
            icon={<Plus aria-hidden="true" />}
            clears
          >
            <PlacePicker />
            <Pick label="Kind of place" name="category" options={PLACE_OPTIONS} />
          </ActionForm>
        ) : (
          <Words>Set the map position under Location first.</Words>
        )}
        <VStack gap={1}>
          <Note>Distance and time are by car along the roads, and are never typed.</Note>
          <Text type="supporting">
            Places and roads:{' '}
            <OpenLink
              href="https://www.openstreetmap.org/copyright"
              label="© OpenStreetMap contributors"
              newTab
            />
          </Text>
        </VStack>
      </Block>
    </>
  );
}
