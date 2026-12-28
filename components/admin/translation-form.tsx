'use client';

/**
 * English beside Hindi and Gujarati, one row a sentence. "Draft" fills the empty boxes; nothing
 * is kept until Save.
 */
import { useState, useTransition } from 'react';
import { Check, Sparkles, TriangleAlert } from 'lucide-react';
import { Banner } from '@astryxdesign/core/Banner';
import { Button } from '@astryxdesign/core/Button';
import { Divider } from '@astryxdesign/core/Divider';
import { EmptyState } from '@astryxdesign/core/EmptyState';
import { Grid } from '@astryxdesign/core/Grid';
import { Heading } from '@astryxdesign/core/Heading';
import { HStack } from '@astryxdesign/core/HStack';
import { StackItem } from '@astryxdesign/core/Stack';
import { Text } from '@astryxdesign/core/Text';
import { TextArea } from '@astryxdesign/core/TextArea';
import { VStack } from '@astryxdesign/core/VStack';
import type { ActionState } from '@/data/admin/act';
import type { Drafted } from '@/data/admin/translation-actions';
import { missingFigures } from '@/lib/translate/strings';

export interface TranslationRow {
  key: string;
  /** A heading over the rows that share it. */
  group: string;
  english: string;
  hi: string;
  gu: string;
}

type Values = Record<string, { hi: string; gu: string }>;

export function TranslationForm({
  rows,
  draft,
  save,
  canDraft,
}: {
  rows: TranslationRow[];
  draft: () => Promise<Drafted>;
  save: (values: { key: string; hi: string; gu: string }[]) => Promise<ActionState>;
  canDraft: boolean;
}) {
  const [values, setValues] = useState<Values>(() =>
    Object.fromEntries(rows.map((r) => [r.key, { hi: r.hi, gu: r.gu }])),
  );
  const [message, setMessage] = useState<{ status: 'success' | 'error' | 'info'; title: string }>();
  const [drafting, startDraft] = useTransition();
  const [saving, startSave] = useTransition();

  if (!rows.length) return <EmptyState title="Nothing to translate yet" />;

  const set = (key: string, language: 'hi' | 'gu', value: string) =>
    setValues((all) => ({ ...all, [key]: { ...all[key]!, [language]: value } }));
  const done = rows.filter((r) => values[r.key]?.hi.trim() && values[r.key]?.gu.trim()).length;
  const groups = [...new Set(rows.map((r) => r.group))];

  const fill = () =>
    startDraft(async () => {
      const result = await draft();
      if ('error' in result) return setMessage({ status: 'error', title: result.error });
      // Counted from what came back: the update below runs later.
      const found = Object.entries(result.drafts).filter(([key]) => key in values);
      setValues((all) => {
        const next = { ...all };
        for (const [key, draft] of found) {
          const held = next[key]!;
          // What someone already typed is never overwritten.
          next[key] = { hi: held.hi || draft.hi || '', gu: held.gu || draft.gu || '' };
        }
        return next;
      });
      setMessage({
        status: 'info',
        title: found.length
          ? 'Drafted. Read them, correct what is wrong, then Save: nothing is kept until then.'
          : 'Nothing was left to draft.',
      });
    });

  const keep = () =>
    startSave(async () => {
      const result = await save(rows.map((r) => ({ key: r.key, ...values[r.key]! })));
      setMessage(
        result.error
          ? { status: 'error', title: result.error }
          : { status: 'success', title: result.done ?? 'Saved.' },
      );
    });

  return (
    <VStack gap={5}>
      <HStack gap={3} vAlign="center" wrap="wrap">
        <StackItem size="fill">
          <Text color="secondary">
            {done} of {rows.length} have both languages. Empty ones show in English.
          </Text>
        </StackItem>
        {canDraft ? (
          <Button
            label="Draft empty ones with AI"
            icon={<Sparkles aria-hidden="true" />}
            isLoading={drafting}
            onClick={fill}
          />
        ) : null}
        <Button
          label="Save"
          variant="primary"
          icon={<Check aria-hidden="true" />}
          isLoading={saving}
          onClick={keep}
        />
      </HStack>
      {canDraft ? null : (
        <Text type="supporting">
          Drafting with AI is off: set OPENROUTER_API_KEY and OPENROUTER_TRANSLATE_MODEL.
        </Text>
      )}
      {message ? <Banner status={message.status} title={message.title} /> : null}

      {groups.map((group) => (
        <VStack key={group} gap={4}>
          <Heading level={2}>{group}</Heading>
          {rows
            .filter((r) => r.group === group)
            .map((r) => {
              const rowsHigh = r.english.length > 120 ? 4 : 1;
              const value = values[r.key]!;
              const off = [value.hi, value.gu]
                .filter(Boolean)
                .flatMap((text) => missingFigures(r.english, text));
              return (
                <VStack key={r.key} gap={2}>
                  <Text weight="semibold">{r.english}</Text>
                  <Grid columns={{ minWidth: 280, repeat: 'fit' }} gap={3}>
                    <TextArea
                      label={`Hindi for: ${r.english.slice(0, 40)}`}
                      isLabelHidden
                      placeholder="Hindi"
                      rows={rowsHigh}
                      value={value.hi}
                      onChange={(v) => set(r.key, 'hi', v)}
                      width="100%"
                    />
                    <TextArea
                      label={`Gujarati for: ${r.english.slice(0, 40)}`}
                      isLabelHidden
                      placeholder="Gujarati"
                      rows={rowsHigh}
                      value={value.gu}
                      onChange={(v) => set(r.key, 'gu', v)}
                      width="100%"
                    />
                  </Grid>
                  {off.length ? (
                    <HStack gap={2} vAlign="center">
                      <TriangleAlert
                        size={16}
                        aria-hidden="true"
                        className="text-[var(--color-data-categorical-orange)]"
                      />
                      <Text type="supporting">
                        Check the numbers: {[...new Set(off)].join(', ')}
                      </Text>
                    </HStack>
                  ) : null}
                  <Divider />
                </VStack>
              );
            })}
        </VStack>
      ))}
    </VStack>
  );
}
