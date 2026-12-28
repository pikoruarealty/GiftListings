import { Link } from '@/i18n/navigation';
import { Building2, ChevronDown, ExternalLink, Eye, FileText } from 'lucide-react';
import { LockedFileRow } from '@/components/lead/locked-file-row';
import { buttonVariants } from '@/components/ui/button';
import { CARD_GRID, CARD_SWIPE, ProjectCard } from '@/components/ui/project-card';
import { cn } from '@/lib/utils';
import { formatDate } from '@/lib/format';
import { asOf } from '@/lib/rules/sources';
import type { Developer, Mode, ProjectDetail, ProjectSummary } from '@/data/types';
import { ProjectSection } from './project-section';
import { useT } from '@/i18n/t';
import { localWords } from '@/i18n/words';

/** Payment and documents, developer, FAQs, similar projects. */

const ROW = 'flex items-center gap-lg py-md';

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
    <ProjectSection id="payment" title={t(hasPlan ? 'Payment plan and documents' : 'Documents')}>
      {project.paymentPlans.map((plan) => (
        <div key={plan.id}>
          <h3 className="text-title-lg text-on-surface">{plan.name}</h3>
          <p className="text-body-sm text-on-surface-variant">
            {[
              plan.asOf
                ? t('as of {date}', { date: localWords(formatDate(plan.asOf), t) ?? '' })
                : null,
              plan.notes,
            ]
              .filter(Boolean)
              .join(', ')}
          </p>
          <ol className="mt-md divide-y divide-outline-variant border-t border-outline-variant">
            {plan.installments.map((step) => (
              <li key={step.id} className="flex items-start justify-between gap-md py-sm">
                <span className="text-body-md text-on-surface">
                  {step.milestone}
                  {step.dueNote ? (
                    <span className="block text-body-sm text-on-surface-variant">
                      {step.dueNote}
                    </span>
                  ) : null}
                </span>
                <span className="text-title-lg text-on-surface tabular-nums">{step.percent}%</span>
              </li>
            ))}
          </ol>
        </div>
      ))}

      <ul className="divide-y divide-outline-variant border-t border-outline-variant">
        {project.reraRegistrations.map((r) => (
          <li key={r.id} className={`${ROW} items-start`}>
            <FileText
              className="mt-[2px] size-5 shrink-0 text-on-surface-variant"
              aria-hidden="true"
            />
            <div className="min-w-0">
              <p className="text-title-lg text-on-surface">
                {t('RERA registration')}
                {r.phaseLabel ? `, ${r.phaseLabel}` : ''}
              </p>
              <p className="text-body-sm break-all text-on-surface">{r.registrationNo}</p>
              <p className="text-body-sm text-on-surface-variant">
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
                  .join(', ')}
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
            <li key={doc.id} className={ROW}>
              <FileText
                className="mt-[2px] size-5 shrink-0 text-on-surface-variant"
                aria-hidden="true"
              />
              <div className="min-w-0 flex-1">
                <p className="text-title-lg text-on-surface">{doc.name}</p>
                {doc.issuer ? (
                  <p className="text-body-sm text-on-surface-variant">{doc.issuer}</p>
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
      <div className="flex flex-col items-start gap-md">
        <h3 className="text-title-md text-on-surface">{developer.name}</h3>
        {developer.about ? (
          <p className="max-w-[44rem] text-body-md text-on-surface-variant">{developer.about}</p>
        ) : null}
        <Link
          href={`/developers/${developer.slug}`}
          className={buttonVariants({ variant: 'secondary' })}
        >
          <Building2 className="size-4" aria-hidden="true" />
          {t('View developer profile')}
        </Link>
      </div>
    </ProjectSection>
  );
}

export function FaqSection({ faqs }: { faqs: ProjectDetail['faqs'] }) {
  const t = useT();
  return (
    <ProjectSection id="faqs" title={t('Frequently asked questions')}>
      <div className="divide-y divide-outline-variant border-t border-outline-variant">
        {faqs.map((faq, i) => (
          <details key={faq.id} open={i === 0} className="group">
            <summary className="flex min-h-[48px] cursor-pointer list-none items-center justify-between gap-sm py-xs text-title-lg text-on-surface">
              {faq.question}
              <ChevronDown
                className="size-5 shrink-0 text-on-surface-variant transition-transform group-open:rotate-180"
                aria-hidden="true"
              />
            </summary>
            <p className="max-w-[44rem] pb-lg text-body-md text-on-surface-variant">{faq.answer}</p>
          </details>
        ))}
      </div>
    </ProjectSection>
  );
}

/** Runs the full width of the page, under everything else. */
export function SimilarSection({ projects, mode }: { projects: ProjectSummary[]; mode: Mode }) {
  const t = useT();
  return (
    <ProjectSection id="similar" title={t('Similar projects')}>
      <div className={cn(CARD_GRID, CARD_SWIPE)}>
        {projects.map((p) => (
          <ProjectCard key={p.id} project={p} mode={mode} />
        ))}
      </div>
    </ProjectSection>
  );
}
