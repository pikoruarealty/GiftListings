import Link from 'next/link';
import { Phone } from 'lucide-react';
import { CONTACT, SITE, telHref, whatsappHref } from '@/lib/config/site';
import { FOOTER_OPERATOR_LINE, LEGAL_PAGES, SHORT_DISCLAIMER } from '@/lib/config/legal';

const EXPLORE = [
  { href: '/listings?mode=residential', label: 'Residential' },
  { href: '/listings?mode=commercial', label: 'Commercial' },
  { href: '/blocks', label: 'Blocks and zones' },
  { href: '/developers', label: 'Developers' },
] as const;

/** Site footer. The operator line is a marked placeholder until the operator is decided. */
export function SiteFooter() {
  return (
    <footer className="mt-auto border-t border-outline-variant bg-surface-container-lowest">
      <div className="mx-auto grid w-full max-w-[1280px] gap-xl px-lg py-xl lg:grid-cols-[1.4fr_1fr_1fr] lg:px-8 lg:py-10">
        <div className="flex flex-col gap-sm">
          <p className="text-title-md text-primary">{SITE.name}</p>
          <p className="max-w-[24rem] text-body-sm text-on-surface-variant">
            {SITE.shortDescription}
          </p>
          <div className="mt-sm flex flex-wrap gap-sm">
            <a
              href={telHref()}
              className="inline-flex min-h-[44px] items-center gap-sm rounded-md border border-primary px-lg text-label-lg text-primary hover:bg-primary-tint"
            >
              <Phone className="size-4" aria-hidden="true" />
              {CONTACT.phoneDisplay}
            </a>
            <a
              href={whatsappHref(`Hi, I am looking at projects on ${SITE.name}.`)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[44px] items-center rounded-md bg-positive px-lg text-label-lg text-on-positive hover:bg-[#126a32]"
            >
              WhatsApp<span className="sr-only"> (opens in a new tab)</span>
            </a>
          </div>
        </div>

        <nav aria-label="Explore">
          <p className="text-title-sm text-on-surface">Explore</p>
          <ul className="mt-sm flex flex-col">
            {EXPLORE.map((l) => (
              <li key={l.href}>
                <Link
                  href={l.href}
                  className="inline-flex min-h-[44px] items-center text-body-md text-on-surface-variant hover:text-primary"
                >
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <nav aria-label="Legal">
          <p className="text-title-sm text-on-surface">Legal</p>
          <ul className="mt-sm flex flex-col">
            {LEGAL_PAGES.map((l) => (
              <li key={l.slug}>
                <Link
                  href={`/legal/${l.slug}`}
                  className="inline-flex min-h-[44px] items-center text-body-md text-on-surface-variant hover:text-primary"
                >
                  {l.title}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>

      <div className="border-t border-outline-variant">
        <div className="mx-auto flex w-full max-w-[1280px] flex-col gap-sm px-lg py-lg lg:px-8">
          <p className="text-label-md text-on-surface-variant">{SHORT_DISCLAIMER}</p>
          {/* Placeholder: replace via lib/config/legal.ts once the operator is decided. */}
          <p className="text-label-md text-on-surface-variant" data-placeholder="operator-line">
            {FOOTER_OPERATOR_LINE}
          </p>
          <p className="text-label-md text-on-surface-variant">
            © {new Date().getFullYear()} {SITE.name}
          </p>
        </div>
      </div>
    </footer>
  );
}
