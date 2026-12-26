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
 * Up to four shortcuts under the search card. They never repeat what the card already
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
      className="bg-surface-container-lowest px-5 pt-xl lg:px-8 lg:pt-8"
    >
      <div className="mx-auto flex max-w-[1040px] flex-wrap justify-center gap-md">
        {tiles.map(({ href, label, Icon }) => (
          <Link
            key={label}
            href={href}
            className="inline-flex min-h-[44px] items-center gap-sm rounded-full border border-outline-variant bg-surface-container-lowest py-xs pr-lg pl-md text-label-lg text-on-surface hover:border-primary/40 hover:bg-primary-tint"
          >
            <Icon className="size-[18px] text-primary" aria-hidden="true" />
            {t(label)}
          </Link>
        ))}
      </div>
    </section>
  );
}
