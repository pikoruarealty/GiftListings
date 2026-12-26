'use server';

/** Drafting and saving Hindi and Gujarati. AI only fills boxes: a person saves. */
import { draftTranslations } from '@/lib/ai/translate';
import { InputError } from '@/lib/admin-input';
import { requireAdmin } from '../auth/session';
import type { Translations } from '../types';
import { act, type ActionState } from './act';
import { nameRows, projectLanguages, saveNames, saveProjectLanguages } from './translations';

const ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export type Drafted = { drafts: Record<string, { hi?: string; gu?: string }> } | { error: string };

const problem = (cause: unknown): Drafted => {
  if (cause instanceof InputError) return { error: cause.message };
  console.error('translation draft failed');
  return { error: 'Something went wrong. Nothing was drafted.' };
};

/** Drafts for what has no translation yet. Keys are the English texts. */
export async function draftProjectAction(id: string): Promise<Drafted> {
  await requireAdmin();
  try {
    const found = ID.test(id) ? await projectLanguages(id) : null;
    if (!found) return { error: 'No such project.' };
    const wanted = found.sources.filter((s) => {
      const has = found.translations[s.text];
      return !has?.hi || !has.gu;
    });
    return { drafts: await draftTranslations(wanted) };
  } catch (cause) {
    return problem(cause);
  }
}

/** Drafts for the names without one. Keys are the rows' keys. */
export async function draftNamesAction(): Promise<Drafted> {
  await requireAdmin();
  try {
    const wanted = (await nameRows()).filter((r) => !r.hi || !r.gu);
    const drafts = await draftTranslations(wanted.map((r) => r.source));
    return {
      drafts: Object.fromEntries(
        wanted.flatMap((r) => (drafts[r.source.text] ? [[r.key, drafts[r.source.text]!]] : [])),
      ),
    };
  } catch (cause) {
    return problem(cause);
  }
}

export async function saveProjectLanguagesAction(
  id: string,
  entries: Translations,
): Promise<ActionState> {
  return act(async () => {
    if (!ID.test(id)) throw new InputError('No such project.');
    await saveProjectLanguages(id, entries);
    return 'Saved. A published project shows them after "Publish changes".';
  });
}

export async function saveNamesAction(
  values: { key: string; hi: string; gu: string }[],
): Promise<ActionState> {
  return act(async () => {
    const count = await saveNames(
      values.map((v) => ({
        key: String(v.key),
        hi: String(v.hi).slice(0, 3000),
        gu: String(v.gu).slice(0, 3000),
      })),
    );
    return count
      ? `Saved ${count}. Project names show after "Publish changes" on each published project.`
      : 'Nothing had changed.';
  });
}
