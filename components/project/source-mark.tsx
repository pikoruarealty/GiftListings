import { ShieldCheck } from 'lucide-react';
import { HoverNote } from '@/components/ui/hover-note';
import { formatDate } from '@/lib/format';
import { COVER_LABEL, SOURCE_LABEL } from '@/lib/rules/sources';
import type { ProjectDetail } from '@/data/types';
import { useT } from '@/i18n/t';
import { localWords } from '@/i18n/words';

/** Where this project's details came from, built only from what was recorded. */
export function SourceMark({ project }: { project: ProjectDetail }) {
  const t = useT();
  const { sources } = project;
  const list = (words: string[]) =>
    words.reduce((all, last, i) =>
      i === words.length - 1 ? t('{list} and {last}', { list: all, last }) : `${all}, ${last}`,
    );
  if (!sources.length) return null;
  const priced = project.priceMinInr != null || Object.keys(project.monthly).length > 0;

  return (
    <HoverNote
      label={t('Where these details come from')}
      trigger={
        <>
          <ShieldCheck className="size-4" aria-hidden="true" />
          {t('Sources')}
        </>
      }
    >
      <p className="text-title-sm text-on-surface">{t('Where these details come from')}</p>
      <ul className="mt-sm flex flex-col gap-sm">
        {sources.map((s) => (
          <li key={s.kind} className="text-body-sm text-on-surface">
            <span className="font-bold">{t(SOURCE_LABEL[s.kind])}</span>
            <span className="block text-on-surface-variant">
              {t('For the {parts}, as of {date}', {
                parts: list(s.covers.map((c) => t(COVER_LABEL[c]))),
                date: localWords(formatDate(s.asOf), t) ?? '',
              })}
            </span>
          </li>
        ))}
      </ul>
      <p className="mt-sm border-t border-outline-variant pt-sm text-label-md text-on-surface-variant">
        {priced ? '' : `${t('No price has been published yet: ask us.')} `}
        {t('Details can change. Confirm them before you pay anything.')}
      </p>
    </HoverNote>
  );
}
