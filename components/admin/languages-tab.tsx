'use client';

import { draftProjectAction, saveProjectLanguagesAction } from '@/data/admin/translation-actions';
import type { ProjectLanguages } from '@/data/admin/translations';
import type { StringKind } from '@/lib/translate/strings';
import { TranslationForm } from './translation-form';

const GROUP: Record<StringKind, string> = {
  name: 'Name and address',
  address: 'Name and address',
  overview: 'Description',
  highlight: 'Highlights',
  specification: 'Specifications',
  question: 'Questions and answers',
  amenity: 'Amenities',
  place: 'Nearby places',
};

export function LanguagesTab({
  projectId,
  sources,
  translations,
  canDraft,
}: ProjectLanguages & { projectId: string; canDraft: boolean }) {
  // Keyed by the English text, which is what the translation belongs to.
  const rows = sources.map((s) => ({
    key: s.text,
    group: GROUP[s.kind],
    english: s.text,
    hi: translations[s.text]?.hi ?? '',
    gu: translations[s.text]?.gu ?? '',
  }));
  return (
    <TranslationForm
      rows={rows}
      canDraft={canDraft}
      draft={() => draftProjectAction(projectId)}
      save={(values) =>
        saveProjectLanguagesAction(
          projectId,
          Object.fromEntries(values.map((v) => [v.key, { hi: v.hi, gu: v.gu }])),
        )
      }
    />
  );
}
