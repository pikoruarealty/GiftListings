import { BedDouble, HardHat, MapPin, ReceiptText, Scale, Tag, FileText } from 'lucide-react';
import { ViewFileLink } from '@/components/lead/view-file-link';
import { AreaRange, Rate } from '@/components/ui/area-text';
import { AreaUnitToggle } from '@/components/ui/area-unit-toggle';
import { CurrencySelect } from '@/components/ui/currency-select';
import { LinkButton } from '@/components/ui/button';
import { MoneyRange, RateNote } from '@/components/ui/money';
import { CONTACT } from '@/lib/config/site';
import { PRICE_ON_REQUEST, formatDate, formatDistanceKm } from '@/lib/format';
import { monogram } from '@/lib/placeholders';
import { formatPhone } from '@/lib/phone';
import { minMax, offerModesOf, projectHeadline, unitGroup } from '@/lib/project';
import { OFFER_MODE_LABEL, STAGE_LABEL } from '@/lib/rules';
import { HOME_ELIGIBILITY, HOME_TENURE } from '@/lib/config/gift-city';
import { MODE_UNIT_KINDS } from '@/lib/search-options';
import type { Advisor, MonthlyOffer, ProjectDetail } from '@/data/types';
import { CallLink, WhatsAppLink } from './contact-links';
import { VisitButton } from './lead-button';
import { useT } from '@/i18n/t';
import { localWords } from '@/i18n/words';

/** The price summary (first card), the desktop side card with the actions, and the phone bar. */

function Fact({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className="text-body-sm text-on-surface-variant">{label}</dt>
      <dd className="text-title-sm break-words text-on-surface tabular-nums">{children}</dd>
    </div>
  );
}

function BrochureButton({ project }: { project: ProjectDetail }) {
  const t = useT();
  return (
    <ViewFileLink
      project={{ id: project.id, slug: project.slug, name: project.name }}
      want={{ kind: 'brochure' }}
      variant="secondary"
      fullWidth
    >
      <FileText className="size-4" aria-hidden="true" />
      {t('Brochure')}
    </ViewFileLink>
  );
}

export function SummaryCard({ project }: { project: ProjectDetail }) {
  const t = useT();
  const units = project.configurations;
  const carpet = minMax(units.flatMap((u) => [u.carpetAreaSqft, u.carpetAreaMaxSqft]));
  const superBuilt = minMax(units.map((u) => u.superBuiltUpAreaSqft));
  const offers = offerModesOf(units);
  const notForSale = offers.filter((m): m is MonthlyOffer => m !== 'buy');
  const near =
    project.nearbyPlaces.find((n) => n.category === 'landmark') ??
    project.nearbyPlaces.find((n) => n.category === 'metro');
  const groups = [...new Set(units.map((u) => unitGroup(u, t)))];
  const hasHomes = units.some((u) => MODE_UNIT_KINDS.residential.includes(u.unitKind));

  return (
    <section
      aria-label={t('Price and key facts')}
      className="flex flex-col gap-md border-y border-outline-variant bg-surface-container-lowest p-lg lg:rounded-lg lg:border lg:p-xl"
    >
      <div className="flex flex-wrap items-start justify-between gap-md">
        <div>
          <p className="text-label-md text-on-surface-variant">
            {t(project.priceMinInr == null ? 'Price' : 'Indicative price range')}
          </p>
          <p className="text-headline-lg text-on-surface tabular-nums">
            <MoneyRange min={project.priceMinInr} max={project.priceMaxInr} />
          </p>
          {project.priceAsOf &&
          (project.priceMinInr != null || notForSale.some((m) => project.monthly[m])) ? (
            <p className="text-label-md text-on-surface-variant">
              {t('as of {date}', { date: localWords(formatDate(project.priceAsOf), t) ?? '' })}
            </p>
          ) : null}
        </div>
        <div className="flex flex-wrap items-center gap-sm">
          <CurrencySelect />
          <AreaUnitToggle />
        </div>
      </div>
      <RateNote />

      <p className="text-title-sm text-on-surface">
        {projectHeadline(
          units,
          t('Block {block}, Zone {zone}', {
            block: project.block.blockNo,
            zone: project.block.zoneNo,
          }),
          t,
        )}
      </p>

      <ul className="flex flex-wrap gap-x-xl gap-y-sm rounded-md bg-surface-container-low px-md py-md text-body-md text-on-surface">
        {groups.length ? (
          <li className="flex items-center gap-sm">
            <BedDouble className="size-4 text-on-surface-variant" aria-hidden="true" />
            {groups.join(', ')}
          </li>
        ) : null}
        {offers.length ? (
          <li className="flex items-center gap-sm">
            <Tag className="size-4 text-on-surface-variant" aria-hidden="true" />
            {offers.map((m) => t(OFFER_MODE_LABEL[m])).join(' / ')}
          </li>
        ) : null}
        <li className="flex items-center gap-sm">
          <HardHat className="size-4 text-on-surface-variant" aria-hidden="true" />
          {t(STAGE_LABEL[project.stage])}
        </li>
      </ul>

      <dl className="grid grid-cols-2 gap-lg border-t border-outline-variant pt-md lg:grid-cols-3">
        {carpet.min != null ? (
          <Fact label={t(units.every((u) => u.areaIsCarpet) ? 'Carpet area' : 'Area')}>
            <AreaRange min={carpet.min} max={carpet.max} />
          </Fact>
        ) : null}
        {superBuilt.min != null ? (
          <Fact label={t('Super built-up area')}>
            <AreaRange min={superBuilt.min} max={superBuilt.max} />
          </Fact>
        ) : null}
        <Fact label={t('Base rate')}>
          {project.ratePerSqftMinInr ? (
            <>
              {t('From')} <Rate ratePerSqftInr={project.ratePerSqftMinInr} />
            </>
          ) : (
            t(PRICE_ON_REQUEST)
          )}
        </Fact>
        <Fact label={t('Unit types')}>{units.length}</Fact>
        {hasHomes ? (
          <>
            <Fact label={t('Tenure')}>{t(HOME_TENURE)}</Fact>
            <Fact label={t('Who can live here')}>{t(HOME_ELIGIBILITY)}</Fact>
          </>
        ) : null}
        {notForSale.map((offer) => {
          const range = project.monthly[offer];
          return (
            <Fact key={offer} label={t('{offer} per month', { offer: t(OFFER_MODE_LABEL[offer]) })}>
              <MoneyRange min={range?.minInr ?? null} max={range?.maxInr ?? null} />
            </Fact>
          );
        })}
        {project.reraRegistrationNo ? (
          <Fact label={t('RERA registration')}>
            <span className="text-label-md">{project.reraRegistrationNo}</span>
          </Fact>
        ) : null}
      </dl>

      {near ? (
        <p className="flex items-center gap-sm border-t border-outline-variant pt-md text-body-md text-on-surface">
          <MapPin className="size-4 shrink-0 text-primary" aria-hidden="true" />
          {t('{distance} from {place}', {
            distance: localWords(formatDistanceKm(near.distanceKm), t),
            place: t(near.name),
          })}
        </p>
      ) : null}

      <div className="flex flex-wrap gap-sm border-t border-outline-variant pt-md">
        <LinkButton href={`/calculators/price-sheet?project=${project.slug}`} variant="secondary">
          <ReceiptText className="size-4" aria-hidden="true" />
          {t('Work out the full price')}
        </LinkButton>
        {project.priceMinInr != null && project.monthly.rent ? (
          <LinkButton href={`/calculators/buy-or-rent?project=${project.slug}`} variant="secondary">
            <Scale className="size-4" aria-hidden="true" />
            {t('Buy or rent?')}
          </LinkButton>
        ) : null}
      </div>

      {/* Visit and call are in the bottom bar here; on desktop all of it is in the side card. */}
      {project.hasBrochure ? (
        <div className="border-t border-outline-variant pt-md lg:hidden">
          <BrochureButton project={project} />
        </div>
      ) : null}
    </section>
  );
}

export function SideCard({
  project,
  message,
  advisor,
}: {
  project: ProjectDetail;
  message: string;
  advisor: Advisor;
}) {
  const t = useT();
  const phone =
    advisor.phoneE164 === CONTACT.phoneE164 ? CONTACT.phoneDisplay : formatPhone(advisor.phoneE164);
  return (
    <aside
      aria-label={t('Contact and enquiry')}
      className="hidden lg:sticky lg:top-[76px] lg:flex lg:max-h-[calc(100dvh-100px)] lg:flex-col lg:gap-md lg:self-start lg:overflow-y-auto lg:rounded-lg lg:border lg:border-outline-variant lg:bg-surface-container-lowest lg:p-xl"
    >
      <div className="flex items-center gap-md rounded-md border border-outline-variant bg-primary-tint p-md">
        <span className="inline-flex size-[44px] shrink-0 items-center justify-center rounded-full bg-primary text-title-sm text-on-primary">
          {monogram(advisor.name)}
        </span>
        <div className="min-w-0">
          <p className="truncate text-title-sm text-on-surface">{advisor.name}</p>
          <p className="text-label-md text-on-surface-variant">
            {t('Project advisor')} · {phone}
          </p>
        </div>
      </div>

      <div className="flex flex-col gap-sm">
        <CallLink
          label="Call now"
          accessibleName={`${t('Call now')} ${phone}`}
          to={advisor}
          variant="primary"
          className="min-h-[52px] w-full"
        />
        <VisitButton />
        {project.hasBrochure ? <BrochureButton project={project} /> : null}
        <WhatsAppLink message={message} label="Chat with us" to={advisor} />
      </div>
    </aside>
  );
}

/** Phone bottom bar. Sticks while the page content is on screen, then scrolls away. */
export function ActionBar({ message, advisor }: { message: string; advisor: Advisor }) {
  const t = useT();
  return (
    <div className="sticky bottom-0 z-30 flex gap-sm border-t border-outline-variant bg-surface-container-lowest px-md py-sm pb-[max(env(safe-area-inset-bottom),8px)] lg:hidden">
      <WhatsAppLink message={message} to={advisor} />
      <VisitButton compact className="flex-1" />
      {/* Shorter on 320px phones, to leave room for the visit time. */}
      <CallLink
        label={
          <span>
            <span className="max-[359px]:hidden">{t('Call now')}</span>
            <span className="min-[360px]:hidden">{t('Call')}</span>
          </span>
        }
        variant="primary"
        className="min-h-[52px] px-md"
        to={advisor}
      />
    </div>
  );
}
