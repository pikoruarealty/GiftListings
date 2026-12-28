'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { PlaceText, WhenText } from '@/components/ui/project-facts';
import { ProjectImage } from '@/components/ui/project-image';
import { ProjectLink } from '@/components/ui/project-link';
import {
  fitPlan,
  GIFT_METRO,
  PLAN_BOX,
  PLAN_IMAGE,
  spread,
  toPlan,
  type PlanPoint,
} from '@/lib/geo/city-plan';
import { cn } from '@/lib/utils';
import type { Mode } from '@/data/types';
import type { Building } from './building';
import { useT } from '@/i18n/t';

/** Pins are 14px across and are pushed apart until they stand clear of each other. */
const APART = 17;

/**
 * GIFT City drawn from OpenStreetMap, with a pin on every building that is on the map: filled when
 * it is ready to move into, a ring while it is being built. Picking a pin shows the building.
 */
export function CityMap({ buildings, mode }: { buildings: Building[]; mode: Mode }) {
  const t = useT();
  const box = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState<{ width: number; height: number } | null>(null);
  const mapped = useMemo(
    () => buildings.filter((b) => b.lat != null && b.lng != null),
    [buildings],
  );
  const [pickedId, setPicked] = useState<string | null>(null);
  const picked = mapped.find((b) => b.id === pickedId) ?? mapped.find((b) => b.photo) ?? mapped[0];

  useEffect(() => {
    const watch = new ResizeObserver(([entry]) => {
      const { width, height } = entry!.contentRect;
      setSize({ width, height });
    });
    watch.observe(box.current!);
    return () => watch.disconnect();
  }, []);

  const drawn = useMemo(() => {
    if (!size?.width) return null;
    const wide = size.width >= 560;
    const homes = mapped.map((b) => toPlan({ lat: b.lat!, lng: b.lng! }));
    const metro = toPlan(GIFT_METRO);
    const view = fitPlan(
      [...homes, metro],
      size,
      wide
        ? { top: 84, right: 72, bottom: 176, left: 56 }
        : { top: 72, right: 28, bottom: 150, left: 28 },
    );
    const at = (p: PlanPoint) => ({
      x: (p.x - view.left) * view.scale,
      y: (p.y - view.top) * view.scale,
    });
    const zones = new Map<number, PlanPoint[]>();
    homes.map(at).forEach((p, i) => {
      const zone = mapped[i]!.block.zoneNo;
      zones.set(zone, [...(zones.get(zone) ?? []), p]);
    });
    const pins = spread(homes.map(at), APART);
    // Each zone's name goes above its pins, or left, right or below, where it covers nothing.
    const names: { zone: number; x: number; y: number }[] = [];
    for (const [zone, points] of zones) {
      const xs = points.map((p) => p.x);
      const ys = points.map((p) => p.y);
      const x = xs.reduce((sum, v) => sum + v, 0) / xs.length;
      const y = ys.reduce((sum, v) => sum + v, 0) / ys.length;
      const [left, right] = [Math.min(...xs) - 44, Math.max(...xs) + 44];
      const [above, below] = [Math.min(...ys) - 24, Math.max(...ys) + 24];
      const free = (p: PlanPoint) =>
        p.x > 30 &&
        p.x < size.width - 30 &&
        p.y > 60 &&
        !pins.some((q) => Math.abs(q.x - p.x) < 34 && Math.abs(q.y - p.y) < 18) &&
        !names.some((q) => Math.abs(q.x - p.x) < 64 && Math.abs(q.y - p.y) < 20);
      const spots = [
        { x, y: above },
        { x, y: above - 14 },
        { x: left, y },
        { x, y: below },
        { x: right, y },
        { x: right, y: above },
        { x: left, y: above },
      ];
      names.push({ zone, ...(spots.find(free) ?? spots[0]!) });
    }
    return {
      image: {
        ...at({ x: PLAN_BOX.x, y: PLAN_BOX.y }),
        width: PLAN_BOX.width * view.scale,
        height: PLAN_BOX.height * view.scale,
      },
      pins,
      metro: at(metro),
      zones: names,
    };
  }, [mapped, size]);

  const missing = buildings.length - mapped.length;

  return (
    <div className="relative">
      <div
        ref={box}
        role="group"
        aria-label={t('Map of GIFT City buildings')}
        className="on-dark relative h-[420px] overflow-hidden rounded-lg bg-indigo text-on-primary lg:h-[min(640px,calc(100dvh-140px))]"
      >
        {drawn ? (
          <>
            {/* A drawing cropped by position, not a photo: next/image would only add a request. */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={PLAN_IMAGE}
              alt=""
              className="absolute max-w-none select-none"
              style={{
                left: drawn.image.x,
                top: drawn.image.y,
                width: drawn.image.width,
                height: drawn.image.height,
              }}
            />
            {drawn.zones.map(({ zone, x, y }) => (
              <span
                key={zone}
                className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 text-label-md font-semibold whitespace-nowrap text-on-indigo-variant"
                style={{ left: x, top: y }}
              >
                {t('Zone {zone}', { zone })}
              </span>
            ))}
            <span
              className="pointer-events-none absolute flex -translate-x-[9px] -translate-y-1/2 items-center gap-xs text-label-md font-semibold whitespace-nowrap"
              style={{ left: drawn.metro.x, top: drawn.metro.y }}
            >
              <span
                aria-hidden="true"
                className="inline-flex size-[18px] items-center justify-center rounded-sm bg-on-primary text-[11px] text-indigo"
              >
                M
              </span>
              {t('GIFT City Metro')}
            </span>
            {mapped.map((b, i) => {
              const on = b.id === picked?.id;
              const ready = b.stage === 'ready_to_move';
              return (
                <button
                  key={b.id}
                  type="button"
                  aria-pressed={on}
                  aria-label={`${b.name}, ${t('Block {block}, Zone {zone}', { block: b.block.blockNo, zone: b.block.zoneNo })}`}
                  title={b.name}
                  onClick={() => setPicked(b.id)}
                  onPointerEnter={(e) => e.pointerType === 'mouse' && setPicked(b.id)}
                  className={cn(
                    'group/pin absolute inline-flex size-8 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full',
                    on && 'z-10',
                  )}
                  style={{ left: drawn.pins[i]!.x, top: drawn.pins[i]!.y }}
                >
                  <span
                    className={cn(
                      'size-[13px] rounded-full border-[2.5px] border-marigold ring-2 ring-indigo transition-transform duration-150 group-hover/pin:scale-125',
                      on ? 'scale-150 bg-on-primary' : ready ? 'bg-marigold' : 'bg-indigo',
                    )}
                  />
                </button>
              );
            })}
          </>
        ) : null}

        <p className="absolute top-md left-md flex gap-lg rounded-md bg-indigo/85 px-md py-sm text-label-md">
          <span className="flex items-center gap-sm">
            <span
              aria-hidden="true"
              className="size-[11px] rounded-full border-2 border-marigold bg-marigold"
            />
            {t('Ready to move')}
          </span>
          <span className="flex items-center gap-sm">
            <span
              aria-hidden="true"
              className="size-[11px] rounded-full border-2 border-marigold"
            />
            {t('Being built')}
          </span>
        </p>
        <p className="absolute right-sm bottom-xs text-right text-[11px] leading-[16px] text-on-indigo-variant">
          {missing ? (
            <span className="block">{t('{count} not on the map yet', { count: missing })}</span>
          ) : null}
          <a
            href="https://www.openstreetmap.org/copyright"
            target="_blank"
            rel="noopener noreferrer"
            className="hover:underline"
          >
            ©&nbsp;OpenStreetMap contributors
          </a>
        </p>
      </div>

      {picked ? (
        <div
          aria-live="polite"
          className="group absolute inset-x-md bottom-8 flex items-center gap-lg rounded-md bg-surface p-md shadow-raised lg:right-auto lg:left-6 lg:w-[24rem]"
        >
          <ProjectImage
            key={picked.id}
            media={picked.photo}
            alt={picked.name}
            sizes="104px"
            small
            className="w-[104px] shrink-0 rounded-sm"
          />
          <div className="min-w-0 flex-1 text-body-sm text-on-surface-variant">
            <h2 className="text-title-lg text-on-surface group-hover:text-primary">
              <ProjectLink
                slug={picked.slug}
                mode={mode}
                className="line-clamp-2 rounded-lg after:absolute after:inset-0 after:content-['']"
              >
                {picked.name}
              </ProjectLink>
            </h2>
            <p className="truncate">
              <PlaceText project={picked} mode={mode} />
            </p>
            <p className="truncate">
              <WhenText project={picked} />
            </p>
          </div>
        </div>
      ) : null}
    </div>
  );
}
