import { Link } from '@/i18n/navigation';
import { HardHat, KeyRound, Map, Sparkles, TrainFront, type LucideIcon } from 'lucide-react';
import type { Mode, Stage } from '@/data/types';
import { useT } from '@/i18n/t';

interface Tile {
  href: string;
  label: string;
  Icon: LucideIcon;
}

const STAGE_TILES: { stage: Stage; label: string; Icon: LucideIcon }[] = [
  { stage: 'new_launch', label: 'New launches', Icon: Sparkles },
  { stage: 'ready_to_move', label: 'Ready to move', Icon: KeyRound },
  { stage: 'under_construction', label: 'Under construction', Icon: HardHat },
];

/** Walking distance to the metro, in km, for the "Near metro" shortcut. */
export const NEAR_METRO_KM = 1;

/**
 * Up to four round shortcuts under the search card. They never repeat what the card already
 * does (mode, buy or lease, zone), and one with no results is left out.
 */
export function QuickTiles({
  mode,
  stages,
  nearMetro,
}: {
  mode: Mode;
  /** Stages that some project in this mode is in. */
  stages: Stage[];
  nearMetro: boolean;
}) {
  const t = useT();
  const listings = `/listings?mode=${mode}`;
  const filters: Tile[] = [
    ...STAGE_TILES.filter((tile) => stages.includes(tile.stage)).map(({ stage, label, Icon }) => ({
      href: `${listings}&stage=${stage}`,
      label,
      Icon,
    })),
    ...(nearMetro
      ? [{ href: `${listings}&metro=${NEAR_METRO_KM}`, label: 'Near metro', Icon: TrainFront }]
      : []),
  ];
  // Three filters at most, keeping "Near metro" when there is one, then the map.
  const picked =
    filters.length > 3 ? [...filters.slice(0, 2), filters[filters.length - 1]] : filters;
  const tiles: Tile[] = [
    ...picked,
    {
      href: mode === 'commercial' ? '/blocks?mode=commercial' : '/blocks',
      label: 'Block map',
      Icon: Map,
    },
  ];

  return (
    <section
      aria-label={t('Quick categories')}
      className="bg-surface-container-lowest px-lg py-md lg:px-8 lg:py-8"
    >
      <div className="mx-auto grid max-w-[880px] auto-cols-fr grid-flow-col gap-sm text-center">
        {tiles.map(({ href, label, Icon }) => (
          <Link
            key={label}
            href={href}
            className="flex min-h-[44px] flex-col items-center gap-xs py-xs"
          >
            <span className="inline-flex size-12 items-center justify-center rounded-full bg-primary-tint text-primary">
              <Icon className="size-[22px]" aria-hidden="true" />
            </span>
            <span className="text-label-sm text-on-surface">{t(label)}</span>
          </Link>
        ))}
      </div>
    </section>
  );
}
