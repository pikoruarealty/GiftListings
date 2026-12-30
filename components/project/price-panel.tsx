import { FileText, ReceiptText, Scale } from 'lucide-react';
import { ViewFileLink } from '@/components/lead/view-file-link';
import { Rate } from '@/components/ui/area-text';
import { CurrencySelect } from '@/components/ui/currency-select';
import { LinkButton } from '@/components/ui/button';
import { MoneyRange, RateNote } from '@/components/ui/money';
import { CONTACT } from '@/lib/config/site';
import { formatDate } from '@/lib/format';
import { formatPhone } from '@/lib/phone';
import { offerModesOf, projectHeadline } from '@/lib/project';
import { OFFER_MODE_LABEL } from '@/lib/rules';
import { cn } from '@/lib/utils';
import type { Advisor, MonthlyOffer, ProjectDetail } from '@/data/types';
import { CallLink, WhatsAppLink } from './contact-links';
import { QuotationButton, VisitButton } from './lead-button';
import { useT } from '@/i18n/t';
import { localWords } from '@/i18n/words';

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

/** What it costs, to buy and by the month, and what is on offer. */
function Price({ project }: { project: ProjectDetail }) {
  const t = useT();
  const units = project.configurations;
  const monthly = offerModesOf(units).filter((m): m is MonthlyOffer => m !== 'buy');
  const priced = project.priceMinInr != null || monthly.some((m) => project.monthly[m]);
  return (
    <div className="flex flex-col gap-sm">
      <p className="text-headline-md text-on-surface tabular-nums">
        <MoneyRange min={project.priceMinInr} max={project.priceMaxInr} />
      </p>
      {project.ratePerSqftMinInr ? (
        <p className="text-body-sm text-on-surface-variant tabular-nums">
          {t('From')} <Rate ratePerSqftInr={project.ratePerSqftMinInr} />
        </p>
      ) : null}
      {monthly.map((offer) => {
        const range = project.monthly[offer];
        return range ? (
          <p key={offer} className="text-body-md text-on-surface tabular-nums">
            {t('{offer} per month', { offer: t(OFFER_MODE_LABEL[offer]) })}{' '}
            <MoneyRange min={range.minInr} max={range.maxInr} />
          </p>
        ) : null;
      })}
      <p className="text-body-sm text-on-surface-variant">
        {projectHeadline(
          units,
          t('Block {block}, Zone {zone}', {
            block: project.block.blockNo,
            zone: project.block.zoneNo,
          }),
          t,
        )}
      </p>
      {priced ? (
        <>
          <div className="flex items-center justify-between gap-sm text-label-md text-on-surface-variant">
            {project.priceAsOf
              ? t('as of {date}', { date: localWords(formatDate(project.priceAsOf), t) ?? '' })
              : null}
            <CurrencySelect className="ml-auto" />
          </div>
          <RateNote />
        </>
      ) : null}
    </div>
  );
}

/** The calculators this project can fill in. */
function WorkItOut({ project }: { project: ProjectDetail }) {
  const t = useT();
  return (
    <div className="-ml-sm flex flex-col items-start">
      <LinkButton
        href={`/calculators/price-sheet?project=${project.slug}`}
        variant="tertiary"
        className="px-sm"
      >
        <ReceiptText className="size-4" aria-hidden="true" />
        {t('Work out the full price')}
      </LinkButton>
      {project.priceMinInr != null && project.monthly.rent ? (
        <LinkButton
          href={`/calculators/buy-or-rent?project=${project.slug}`}
          variant="tertiary"
          className="px-sm"
        >
          <Scale className="size-4" aria-hidden="true" />
          {t('Buy or rent?')}
        </LinkButton>
      ) : null}
    </div>
  );
}

/** Phones: the price and the brochure, under the name. Call, chat and visit are in the bar. */
export function PricePanel({ project }: { project: ProjectDetail }) {
  const t = useT();
  return (
    <section
      aria-label={t('Price')}
      className="flex flex-col gap-lg border-t border-outline-variant py-xl lg:hidden"
    >
      <Price project={project} />
      <WorkItOut project={project} />
      <QuotationButton />
      {project.hasBrochure ? <BrochureButton project={project} /> : null}
    </section>
  );
}

/** Desktop: the price and every way to reach us, beside the page as it scrolls. */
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
      className={cn(
        'hidden self-start rounded-lg border border-outline-variant p-6',
        'lg:sticky lg:top-[92px] lg:flex lg:max-h-[calc(100dvh-108px)] lg:flex-col lg:gap-lg lg:overflow-y-auto',
      )}
    >
      <div className="flex flex-col gap-md">
        <Price project={project} />
        <WorkItOut project={project} />
        <QuotationButton />
      </div>
      {/* Who answers, then the ways to reach them: talk or write side by side, a visit below. */}
      <div className="flex flex-col gap-md border-t border-outline-variant pt-lg">
        <div className="flex items-center gap-md">
          <span
            aria-hidden="true"
            className="flex size-[48px] shrink-0 items-center justify-center rounded-full bg-primary-container text-title-md text-on-primary-container"
          >
            {advisor.name.charAt(0)}
          </span>
          <p className="min-w-0 text-body-sm text-on-surface-variant">
            <span className="block text-title-sm text-on-surface">{advisor.name}</span>
            {t('Project advisor')}
            <span className="block text-on-surface tabular-nums">{phone}</span>
          </p>
        </div>
        <div className="mt-xs grid grid-cols-2 gap-sm">
          <CallLink
            label="Call now"
            accessibleName={`${t('Call now')} ${phone}`}
            to={advisor}
            variant="primary"
            className="min-h-[52px] px-sm"
          />
          <WhatsAppLink message={message} to={advisor} className="min-h-[52px] px-sm" />
          <div className="col-span-2">
            <VisitButton />
          </div>
          {project.hasBrochure ? (
            <div className="col-span-2">
              <BrochureButton project={project} />
            </div>
          ) : null}
        </div>
      </div>
    </aside>
  );
}

/** Phone bottom bar. Sticks while the page content is on screen, then scrolls away. */
export function ActionBar({ message, advisor }: { message: string; advisor: Advisor }) {
  const t = useT();
  return (
    <div className="sticky bottom-0 z-30 flex gap-sm border-t border-outline-variant bg-surface-container-lowest px-lg py-sm pb-[max(env(safe-area-inset-bottom),8px)] lg:hidden">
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
