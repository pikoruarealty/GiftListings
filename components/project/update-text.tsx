'use client';

/** One update in words, its amounts in the visitor's currency. */
import { useCurrency } from '@/components/providers/currency-provider';
import { useT } from '@/i18n/t';
import type { UpdateData } from '@/data/types';
import { describeUpdate } from '@/lib/updates/describe';

export function UpdateText({ data }: { data: UpdateData }) {
  const t = useT();
  const { money } = useCurrency();
  const { title, body } = describeUpdate(data, t, money);
  return (
    <>
      <span className="block text-title-sm text-on-surface">{title}</span>
      <span className="block text-body-md whitespace-pre-line text-on-surface">{body}</span>
    </>
  );
}
