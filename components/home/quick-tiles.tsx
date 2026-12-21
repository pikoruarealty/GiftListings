import Link from 'next/link';
import {
  Briefcase,
  Building2,
  FileText,
  KeyRound,
  Map,
  Sparkles,
  type LucideIcon,
} from 'lucide-react';
import type { Mode } from '@/data/types';

interface Tile {
  href: string;
  label: string;
  Icon: LucideIcon;
}

/** Four round shortcuts under the search card. SEZ and DTA tiles exist only in Commercial mode. */
const TILES: Record<Mode, Tile[]> = {
  residential: [
    { href: '/listings?mode=residential&stage=new_launch', label: 'New launches', Icon: Sparkles },
    {
      href: '/listings?mode=residential&stage=ready_to_move',
      label: 'Ready to move',
      Icon: KeyRound,
    },
    { href: '/?mode=commercial', label: 'Commercial', Icon: Building2 },
    { href: '/blocks', label: 'Block map', Icon: Map },
  ],
  commercial: [
    { href: '/listings?mode=commercial&zone=sez', label: 'SEZ', Icon: Building2 },
    { href: '/listings?mode=commercial&zone=dta', label: 'DTA', Icon: Briefcase },
    { href: '/listings?mode=commercial&offer=lease', label: 'For lease', Icon: FileText },
    { href: '/blocks?mode=commercial', label: 'Block map', Icon: Map },
  ],
};

export function QuickTiles({ mode }: { mode: Mode }) {
  return (
    <section
      aria-label="Quick categories"
      className="bg-surface-container-lowest px-lg py-md lg:px-8 lg:py-8"
    >
      <div className="mx-auto grid max-w-[880px] grid-cols-4 gap-sm text-center">
        {TILES[mode].map(({ href, label, Icon }) => (
          <Link
            key={label}
            href={href}
            className="flex min-h-[44px] flex-col items-center gap-xs py-xs"
          >
            <span className="inline-flex size-12 items-center justify-center rounded-full bg-primary-tint text-primary">
              <Icon className="size-[22px]" aria-hidden="true" />
            </span>
            <span className="text-label-sm text-on-surface">{label}</span>
          </Link>
        ))}
      </div>
    </section>
  );
}
