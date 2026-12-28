'use client';

import { draftNamesAction, saveNamesAction } from '@/data/admin/translation-actions';
import type { NameRow } from '@/data/admin/translations';
import { TranslationForm } from './translation-form';

export function NamesView({ rows, canDraft }: { rows: NameRow[]; canDraft: boolean }) {
  return (
    <TranslationForm
      rows={rows.map((r) => ({
        key: r.key,
        group: r.group,
        english: r.source.text,
        hi: r.hi,
        gu: r.gu,
      }))}
      canDraft={canDraft}
      draft={draftNamesAction}
      save={saveNamesAction}
    />
  );
}
