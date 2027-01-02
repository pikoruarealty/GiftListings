'use client';

/** The Leaflet map itself. Loaded through `SiteMap` only: Leaflet needs the browser. */
import { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import './map.css';
import { MAP_TILES } from '@/lib/config/maps';
import type { MapPin, MapViewProps } from './types';
import { useT } from '@/i18n/t';

const bounds = (points: { lat: number; lng: number }[]) =>
  L.latLngBounds(points.map((p) => [p.lat, p.lng]));

/** Where a group of pins sits: the mean of its members. */
const middle = (points: { lat: number; lng: number }[]): [number, number] => [
  points.reduce((sum, p) => sum + p.lat, 0) / points.length,
  points.reduce((sum, p) => sum + p.lng, 0) / points.length,
];

/** The familiar teardrop location pin; its tip is the spot. A fixed drawing, never data. */
const LOCATION_PIN =
  '<svg class="map-pin-drop" viewBox="0 0 24 32" width="30" height="40" aria-hidden="true">' +
  '<path d="M12 1C5.9 1 1 5.9 1 12c0 8.3 11 19 11 19s11-10.7 11-19C23 5.9 18.1 1 12 1Z"/>' +
  '<circle cx="12" cy="12" r="4.5"/></svg>';

/** Room a pin needs on screen: a block's number, or the wider "8 blocks". */
const ONE_PX = 40;
const MANY_PX = 84;

/**
 * Merges the block pins that would cover each other at this zoom, closest pair first. Other
 * pins stay single.
 */
function groupPins(map: L.Map, pins: MapPin[]): MapPin[][] {
  const groups = pins.map((pin) => ({
    at: map.project([pin.lat, pin.lng], map.getZoom()),
    members: [pin],
  }));
  const width = (g: (typeof groups)[number]) => (g.members.length > 1 ? MANY_PX : ONE_PX);

  for (;;) {
    let best: { a: number; b: number; apart: number } | null = null;
    for (let a = 0; a < groups.length; a++) {
      for (let b = a + 1; b < groups.length; b++) {
        const one = groups[a]!;
        const two = groups[b]!;
        if (one.members[0]!.kind !== 'block' || two.members[0]!.kind !== 'block') continue;
        const apart = one.at.distanceTo(two.at);
        if (apart < (width(one) + width(two)) / 2 && (!best || apart < best.apart)) {
          best = { a, b, apart };
        }
      }
    }
    if (!best) return groups.map((g) => g.members);
    const one = groups[best.a]!;
    const [two] = groups.splice(best.b, 1) as [(typeof groups)[number]];
    const n = one.members.length + two.members.length;
    one.at = one.at
      .multiplyBy(one.members.length)
      .add(two.at.multiplyBy(two.members.length))
      .divideBy(n);
    one.members.push(...two.members);
  }
}

export default function LeafletMap({ pins, shapes, fit, selectedId, onPick }: MapViewProps) {
  const box = useRef<HTMLDivElement>(null);
  const map = useRef<L.Map | null>(null);
  const drawn = useRef<{ ids: string[]; element: () => Element | undefined }[]>([]);
  const pick = useRef(onPick);
  const pickable = !!onPick;
  // Kept in a ref: the map is drawn once, and the page is one language until it is reloaded.
  const t = useT();
  const words = useRef(t);

  useEffect(() => {
    pick.current = onPick;
  });

  useEffect(() => {
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const say = words.current;
    const m = L.map(box.current!, {
      zoomControl: false,
      // The page keeps the scroll wheel, and on phones one finger: two move and zoom the map.
      scrollWheelZoom: false,
      dragging: !L.Browser.mobile,
      zoomAnimation: !still,
      fadeAnimation: !still,
      markerZoomAnimation: !still,
    });
    m.attributionControl.setPrefix(false);
    L.control.zoom({ zoomInTitle: say('Zoom in'), zoomOutTitle: say('Zoom out') }).addTo(m);
    L.tileLayer(MAP_TILES.url, {
      maxZoom: MAP_TILES.maxZoom,
      attribution: MAP_TILES.attribution,
    }).addTo(m);
    map.current = m;
    return () => {
      m.remove();
      map.current = null;
    };
  }, []);

  // Only when the points change: picking a block must not move the visitor's view.
  const view = fit.map((p) => `${p.lat},${p.lng}`).join(';');
  const points = useRef(fit);
  useEffect(() => {
    points.current = fit;
  });
  // A named place's label is wide and sits below its spot, over the map credit.
  const named = pins.some((p) => p.kind === 'place');
  useEffect(() => {
    // Pins stand above their spots, so more room is left at the top.
    map.current?.fitBounds(bounds(points.current), {
      paddingTopLeft: [named ? 56 : 32, 72],
      paddingBottomRight: named ? [56, 64] : [32, 28],
      maxZoom: 17,
    });
  }, [view, named]);

  const picked = useRef(selectedId);
  /** Marked in place, not redrawn, so a picked pin keeps keyboard focus. */
  const mark = () => {
    for (const item of drawn.current) {
      item.element()?.classList.toggle('is-selected', item.ids.includes(picked.current ?? ''));
    }
  };

  useEffect(() => {
    const m = map.current;
    if (!m) return;
    const layer = L.layerGroup().addTo(m);
    for (const shape of shapes ?? []) {
      L.polygon(
        shape.ring.map((p) => [p.lat, p.lng]),
        { className: shape.boundary ? 'map-boundary' : 'map-area', interactive: false },
      ).addTo(layer);
    }
    const pinLayer = L.layerGroup().addTo(layer);
    let grouped = '';
    /** The pin to focus once its group has been zoomed into. */
    let focusNext: string | null = null;

    const drawPins = () => {
      const groups = groupPins(m, pins);
      const key = groups.map((g) => g.map((p) => p.id).join(',')).join('|');
      if (key === grouped) return;
      grouped = key;
      pinLayer.clearLayers();
      const items = groups.map((members) => {
        const [first] = members as [MapPin, ...MapPin[]];
        const many = members.length > 1;
        const count = words.current('{count} blocks', { count: members.length });
        const title = many
          ? words.current('Zoom in on {names}: {count}', {
              names: members.map((p) => p.text).join(', '),
              count,
            })
          : first.title;
        // Built as an element so a project's name is never read as HTML.
        const tag = document.createElement('span');
        tag.className = `map-pin map-pin-${many ? 'group' : first.kind}`;
        if (first.kind === 'project') {
          const name = document.createElement('span');
          name.className = 'map-pin-name';
          name.textContent = first.text;
          tag.append(name);
          tag.insertAdjacentHTML('beforeend', LOCATION_PIN);
        } else {
          tag.textContent = many ? count : first.text;
        }
        const marker = L.marker(many ? middle(members) : [first.lat, first.lng], {
          icon: L.divIcon({ html: tag, className: 'map-anchor', iconSize: [0, 0] }),
          title,
          interactive: pickable,
          keyboard: pickable,
          zIndexOffset: first.kind === 'project' ? 1000 : 0,
        }).addTo(pinLayer);
        marker.getElement()?.setAttribute('aria-label', title);
        if (pickable) {
          const activate = () => {
            if (!many) return pick.current?.(first.id);
            focusNext = first.id;
            // Always closer than before: a wide group can already fill the view.
            const area = bounds(members);
            const fits = m.getBoundsZoom(area, false, L.point(64, 64));
            m.setView(
              area.getCenter(),
              Math.min(Math.max(fits, m.getZoom() + 1), MAP_TILES.maxZoom),
            );
          };
          marker.on('click', activate);
          // Leaflet makes the pin a button but does not press it from the keyboard.
          marker.getElement()?.addEventListener('keydown', (e) => {
            if (e.key !== 'Enter' && e.key !== ' ') return;
            e.preventDefault();
            activate();
          });
        }
        return { ids: members.map((p) => p.id), element: () => marker.getElement() };
      });
      drawn.current = items;
      mark();
      const next = items.find((item) => item.ids.includes(focusNext ?? ''));
      if (next) (next.element() as HTMLElement | undefined)?.focus({ preventScroll: true });
      focusNext = null;
    };

    drawPins();
    m.on('zoomend', drawPins);
    return () => {
      m.off('zoomend', drawPins);
      layer.remove();
    };
  }, [pins, shapes, pickable]);

  useEffect(() => {
    picked.current = selectedId;
    mark();
  }, [selectedId]);

  return <div ref={box} className="size-full" />;
}
