import type { Metadata } from 'next';
import Link from 'next/link';
import { AreaUnitToggle } from '@/components/ui/area-unit-toggle';
import { LEGAL_PAGES } from '@/lib/config/legal';

export const metadata: Metadata = { title: 'Menu', robots: { index: false, follow: true } };

// Phase 1 scaffold. The full Menu is built in Phase 2C; the area unit toggle already works.
export default function MenuPage() {
  return (
    <div className="mx-auto flex w-full max-w-[1280px] flex-col gap-lg px-lg py-xl lg:px-8">
      <h1 className="text-headline-lg text-on-surface">Menu</h1>
      <div className="flex flex-col gap-sm">
        <p className="text-title-sm text-on-surface">Area unit</p>
        <AreaUnitToggle className="self-start" />
      </div>
      <ul className="flex flex-col">
        <li>
          <Link
            href="/my-space"
            className="inline-flex min-h-[44px] items-center text-body-md text-primary"
          >
            My space
          </Link>
        </li>
        {LEGAL_PAGES.map((l) => (
          <li key={l.slug}>
            <Link
              href={`/legal/${l.slug}`}
              className="inline-flex min-h-[44px] items-center text-body-md text-primary"
            >
              {l.title}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
