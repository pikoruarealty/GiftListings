'use client';

/**
 * One graph: bars, or a smooth line shaded under, with each point's figures on hover, tap or the
 * arrow keys.
 * Values arrive already in the units shown; the caller words the ticks and the figures.
 */
import { useEffect, useId, useRef, useState } from 'react';
import { smoothPath } from '@/lib/chart';
import { cn } from '@/lib/utils';

export interface PlotMark {
  x: number;
  y: number;
  title: string;
  figures: [string, string][];
}

export interface Tick {
  at: number;
  label: string;
}

const HEIGHT = 220;
const EDGE = { left: 52, right: 12, top: 12, bottom: 28 };
/** Room a label along the foot needs before its neighbour. */
const LABEL_ROOM = 36;
const TIP_WIDTH = 270;
const WIDEST_BAR = 40;

function useWidth() {
  const ref = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  useEffect(() => {
    const box = ref.current;
    if (!box) return;
    const watch = new ResizeObserver(([entry]) => setWidth(entry!.contentRect.width));
    watch.observe(box);
    return () => watch.disconnect();
  }, []);
  return [ref, width] as const;
}

export function Plot({
  label,
  kind,
  marks,
  xDomain,
  xTicks,
  yTicks,
  barWidth = 0,
}: {
  /** What the graph shows, for a screen reader. */
  label: string;
  kind: 'bars' | 'area';
  /** In the order along the foot: the arrow keys step through them. */
  marks: PlotMark[];
  xDomain: [number, number];
  xTicks: Tick[];
  /** From the foot of the graph to its head. */
  yTicks: Tick[];
  /** A bar's width, in the units along the foot. */
  barWidth?: number;
}) {
  const [ref, width] = useWidth();
  const shade = useId();
  const [active, setActive] = useState<number | null>(null);
  const yMin = yTicks[0]!.at;
  const yMax = yTicks.at(-1)!.at;
  const inner = Math.max(0, width - EDGE.left - EDGE.right);
  const foot = HEIGHT - EDGE.bottom;
  const px = (x: number) => EDGE.left + ((x - xDomain[0]) / (xDomain[1] - xDomain[0])) * inner;
  const py = (y: number) => foot - ((y - yMin) / (yMax - yMin)) * (foot - EDGE.top);

  const nearest = (event: React.PointerEvent<SVGSVGElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    const at = { x: event.clientX - box.left };
    const away = (m: PlotMark) => Math.abs(px(m.x) - at.x);
    let best = 0;
    marks.forEach((m, i) => {
      if (away(m) < away(marks[best]!)) best = i;
    });
    setActive(best);
  };

  const onKeyDown = (event: React.KeyboardEvent) => {
    const last = marks.length - 1;
    const to: Record<string, number | null> = {
      ArrowLeft: Math.max(0, (active ?? marks.length) - 1),
      ArrowRight: Math.min(last, (active ?? -1) + 1),
      Home: 0,
      End: last,
      Escape: null,
    };
    if (!(event.key in to)) return;
    event.preventDefault();
    setActive(to[event.key]!);
  };

  const shown = active === null ? null : (marks[active] ?? null);
  const line = kind === 'area' ? smoothPath(marks.map((m) => [px(m.x), py(m.y)])) : '';
  const labelled = xTicks.filter(
    (_, i) => i % Math.max(1, Math.ceil((xTicks.length * LABEL_ROOM) / (inner || 1))) === 0,
  );

  return (
    <div ref={ref} className="relative" style={{ height: HEIGHT }}>
      {width ? (
        <svg
          width={width}
          height={HEIGHT}
          role="img"
          aria-label={label}
          tabIndex={0}
          className="block touch-pan-y"
          onKeyDown={onKeyDown}
          onBlur={() => setActive(null)}
          onPointerMove={nearest}
          onPointerDown={nearest}
          // A finger lifting leaves the figures up, so they can be read.
          onPointerLeave={(e) => e.pointerType === 'mouse' && setActive(null)}
        >
          {yTicks.map((tick) => (
            <g key={tick.at}>
              <line
                x1={EDGE.left}
                x2={width - EDGE.right}
                y1={py(tick.at)}
                y2={py(tick.at)}
                className="stroke-outline-variant"
              />
              <text
                x={EDGE.left - 8}
                y={py(tick.at) + 4}
                textAnchor="end"
                className="fill-on-surface-variant text-label-md"
              >
                {tick.label}
              </text>
            </g>
          ))}
          {labelled.map((tick) => (
            <text
              key={tick.at}
              x={px(tick.at)}
              y={HEIGHT - 8}
              textAnchor="middle"
              className="fill-on-surface-variant text-label-md"
            >
              {tick.label}
            </text>
          ))}
          {kind === 'bars'
            ? marks.map((m, i) => {
                const wide = Math.max(2, Math.min(WIDEST_BAR, px(m.x + barWidth) - px(m.x) - 2));
                const tall = foot - py(m.y);
                const round = Math.min(4, wide / 2, tall);
                return tall > 0 ? (
                  <path
                    key={m.x}
                    d={`M${px(m.x) - wide / 2},${foot}v${round - tall}q0,${-round} ${round},${-round}h${wide - 2 * round}q${round},0 ${round},${round}v${tall - round}z`}
                    className={cn('fill-primary', active !== null && active !== i && 'opacity-50')}
                  />
                ) : null;
              })
            : null}
          {kind === 'area' && marks.length ? (
            <>
              <defs>
                <linearGradient id={shade} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0" stopColor="var(--color-primary)" stopOpacity="0.28" />
                  <stop offset="1" stopColor="var(--color-primary)" stopOpacity="0" />
                </linearGradient>
              </defs>
              <path d={`${line}V${foot}H${px(marks[0]!.x)}Z`} fill={`url(#${shade})`} />
              <path
                d={line}
                fill="none"
                strokeWidth={2.5}
                strokeLinecap="round"
                className="stroke-primary"
              />
            </>
          ) : null}
          {/* Only the point being read is marked: the line itself stays clean. */}
          {shown && kind === 'area' ? (
            <circle
              cx={px(shown.x)}
              cy={py(shown.y)}
              r={5}
              strokeWidth={2}
              className="fill-primary stroke-surface-container-lowest"
            />
          ) : null}
        </svg>
      ) : null}
      <div aria-live="polite">
        {shown ? (
          <div
            className="pointer-events-none absolute z-10 rounded-md border border-outline-variant bg-surface-container-lowest p-md text-body-sm shadow-md"
            style={{
              width: Math.min(TIP_WIDTH, width),
              // Beside the point, on whichever side has room.
              left: Math.max(
                0,
                Math.min(
                  width - Math.min(TIP_WIDTH, width),
                  px(shown.x) > width / 2 ? px(shown.x) - TIP_WIDTH - 12 : px(shown.x) + 12,
                ),
              ),
              top: EDGE.top,
            }}
          >
            <p className="font-semibold text-on-surface">{shown.title}</p>
            <dl>
              {shown.figures.map(([name, value]) => (
                <div key={name} className="flex justify-between gap-md">
                  <dt className="whitespace-nowrap text-on-surface-variant">{name}</dt>
                  <dd className="text-right text-on-surface tabular-nums">{value}</dd>
                </div>
              ))}
            </dl>
          </div>
        ) : null}
      </div>
    </div>
  );
}
