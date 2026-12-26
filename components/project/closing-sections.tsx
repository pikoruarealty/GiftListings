import { Link } from '@/i18n/navigation';
import { ChevronRight, ExternalLink, FileText, Eye } from 'lucide-react';
import { ViewFileLink } from '@/components/lead/view-file-link';
import { LockedFileRow } from '@/components/lead/locked-file-row';
import { ProjectCard } from '@/components/ui/project-card';
import { formatDate } from '@/lib/format';
import { asOf } from '@/lib/rules/sources';
import { monogram } from '@/lib/placeholders';
import { cn } from '@/lib/utils';
import type { Developer, Mode, ProjectDetail, ProjectSummary } from '@/data/types';
import { VisitButton } from './lead-button';
import { ProjectSection } from './project-section';
import { useT } from '@/i18n/t';
import { localWords } from '@/i18n/words';

/** Payment and documents, developer, FAQs, similar projects and the closing call to action. */

const ROW = 'flex items-center gap-md rounded-md border border-outline-variant p-md';

export function PaymentSection({ project }: { project: ProjectDetail }) {
  const t = useT();
  const hasPlan = project.paymentPlans.length > 0;
  const lead = { id: project.id, slug: project.slug, name: project.name };
  const files = project.media.flatMap((m) =>
    m.kind === 'brochure' || m.kind === 'price_sheet'
      ? [{ kind: m.kind === 'brochure' ? 'brochure' : 'price', name: m.title } as const]
      : [],
  );
  return (
    <ProjectSection
      id="payment"
      title={t(hasPlan ? 'Payment plan and documents' : 'Documents')}
      tone="tint"
    >
      {project.paymentPlans.map((plan) => (
        <div
          key={plan.id}
          className="rounded-md border border-outline-variant bg-surface-container-lowest p-md"
        >
          <h3 className="text-title-lg text-on-surface">{plan.name}</h3>
          <p className="text-body-sm text-on-surface-variant">
            {[
              plan.asOf
                ? t('as of {date}', { date: localWords(formatDate(plan.asOf), t) ?? '' })
                : null,
              plan.notes,
            ]
              .filter(Boolean)
              .join(' · ')}
          </p>
          <ol className="mt-sm divide-y divide-outline-variant">
            {plan.installments.map((step) => (
              <li key={step.id} className="flex items-start justify-between gap-md py-sm">
                <span className="text-body-md text-on-surface">
                  {step.milestone}
                  {step.dueNote ? (
                    <span className="block text-label-md text-on-surface-variant">
                      {step.dueNote}
                    </span>
                  ) : null}
                </span>
                <span className="text-title-sm text-primary tabular-nums">{step.percent}%</span>
              </li>
            ))}
          </ol>
        </div>
      ))}

      <ul className="grid gap-sm xl:grid-cols-2">
        {project.reraRegistrations.map((r) => (
          <li key={r.id} className={`${ROW} items-start bg-surface-container-lowest`}>
            <FileText className="size-5 shrink-0 text-primary" aria-hidden="true" />
            <div className="min-w-0">
              <p className="text-title-sm text-on-surface">
                {t('RERA registration')}
                {r.phaseLabel ? `, ${r.phaseLabel}` : ''}
              </p>
              <p className="text-label-md break-all text-on-surface-variant">{r.registrationNo}</p>
              <p className="text-label-md text-on-surface-variant">
                {[
                  r.approvingAuthority,
                  r.registeredOn
                    ? t('Registered {date}', {
                        date: localWords(formatDate(r.registeredOn), t) ?? '',
                      })
                    : null,
                  r.lastSyncedAt
                    ? t('Read from GujRERA {date}', {
                        date: localWords(formatDate(r.lastSyncedAt), t) ?? '',
                      })
                    : null,
                ]
                  .filter(Boolean)
                  .join(' · ')}
              </p>
              {r.sourceUrl ? (
                <a
                  href={r.sourceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[44px] items-center gap-xs text-label-lg text-primary hover:underline"
                >
                  <ExternalLink className="size-4" aria-hidden="true" />
                  {t('View on GujRERA')}
                  <span className="sr-only"> ({t('opens in a new tab')})</span>
                </a>
              ) : null}
            </div>
          </li>
        ))}
        {files.map((file) => {
          const date = asOf(
            project.sources.filter((s) => s.kind === 'brochure'),
            'details',
          );
          return (
            <LockedFileRow
              key={file.kind}
              project={lead}
              want={file}
              name={t(file.name)}
              note={
                file.kind === 'brochure' && date
                  ? t('as of {date}', { date: localWords(formatDate(date), t) ?? '' })
                  : undefined
              }
            />
          );
        })}
        {project.documents.map((doc) =>
          doc.url ? (
            <li key={doc.id} className={`${ROW} bg-surface-container-lowest`}>
              <FileText className="size-5 shrink-0 text-primary" aria-hidden="true" />
              <div className="min-w-0 flex-1">
                <p className="text-title-sm text-on-surface">{doc.name}</p>
                {doc.issuer ? (
                  <p className="text-label-md text-on-surface-variant">{doc.issuer}</p>
                ) : null}
              </div>
              <a
                href={doc.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex size-[44px] shrink-0 items-center justify-center rounded-full text-primary hover:bg-primary-tint"
              >
                <Eye className="size-5" aria-hidden="true" />
                <span className="sr-only">
                  {t('View')} {doc.name} ({t('opens in a new tab')})
                </span>
              </a>
            </li>
          ) : (
            <LockedFileRow
              key={doc.id}
              project={lead}
              want={{ kind: 'document', id: doc.id }}
              name={doc.name}
            />
          ),
        )}
      </ul>
    </ProjectSection>
  );
}

export function DeveloperSection({ developer }: { developer: Developer }) {
  const t = useT();
  return (
    <ProjectSection id="developer" title={t('Developer')}>
      <div className="flex items-start gap-md">
        <span className="inline-flex size-[44px] shrink-0 items-center justify-center rounded-full bg-primary-tint text-title-sm text-primary">
          {monogram(developer.name)}
        </span>
        <div className="min-w-0">
          <h3 className="text-title-lg text-on-surface">{developer.name}</h3>
          {developer.about ? (
            <p className="text-body-md text-on-surface-variant">{developer.about}</p>
          ) : null}
          <Link
            href={`/developers/${developer.slug}`}
            className="inline-flex min-h-[44px] items-center gap-xs text-label-lg text-primary hover:underline"
          >
            {t('View developer profile')}
            <ChevronRight className="size-4" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </ProjectSection>
  );
}

export function FaqSection({ faqs }: { faqs: ProjectDetail['faqs'] }) {
  const t = useT();
  return (
    <ProjectSection id="faqs" title={t('Frequently asked questions')}>
      <div className="divide-y divide-outline-variant border-y border-outline-variant">
        {faqs.map((faq, i) => (
          <details key={faq.id} open={i === 0} className="group">
            <summary className="flex min-h-[48px] cursor-pointer list-none items-center justify-between gap-sm py-xs text-title-sm text-on-surface">
              {faq.question}
              <ChevronRight
                className="size-4 shrink-0 transition-transform group-open:rotate-90"
                aria-hidden="true"
              />
            </summary>
            <p className="pb-md text-body-md text-on-surface-variant">{faq.answer}</p>
          </details>
        ))}
      </div>
    </ProjectSection>
  );
}

export function SimilarSection({ projects, mode }: { projects: ProjectSummary[]; mode: Mode }) {
  const t = useT();
  return (
    <ProjectSection id="similar" title={t('Similar projects')} tone="plain">
      <div className="relative -mx-lg no-scrollbar flex gap-md overflow-x-auto px-lg lg:mx-0 lg:grid lg:grid-cols-2 lg:overflow-visible lg:px-0 xl:grid-cols-3">
        {projects.map((p) => (
          <ProjectCard
            key={p.id}
            project={p}
            mode={mode}
            className="w-[280px] shrink-0 lg:w-auto"
          />
        ))}
      </div>
    </ProjectSection>
  );
}

const ON_TEAL = 'border-on-primary bg-transparent text-on-primary hover:bg-[#0b4d5b]';

/** Closing action: see it, or take the brochure. */
export function ClosingSection({ project }: { project: ProjectDetail }) {
  const t = useT();
  const { id, slug, name, hasBrochure } = project;
  return (
    <section
      id="enquire"
      aria-labelledby="enquire-title"
      className="on-dark flex flex-col gap-md bg-primary px-lg py-xl text-on-primary lg:rounded-lg lg:p-xl"
    >
      <div>
        <h2 id="enquire-title" className="text-headline-md">
          {t(hasBrochure ? 'Brochure and site visit' : 'Site visit')}
        </h2>
        <p className="text-body-md">
          {hasBrochure
            ? t('Read the brochure for {name}, or pick a time to see it.', { name })
            : t('Pick a time to see {name}.', { name })}
        </p>
      </div>
      <div className="grid gap-sm sm:auto-cols-fr sm:grid-flow-col">
        <VisitButton />
        {hasBrochure ? (
          <ViewFileLink
            project={{ id, slug, name }}
            want={{ kind: 'brochure' }}
            variant="secondary"
            className={cn(ON_TEAL, 'min-h-[52px]')}
          >
            <FileText className="size-4" aria-hidden="true" />
            {t('Brochure')}
          </ViewFileLink>
        ) : null}
      </div>
    </section>
  );
}
