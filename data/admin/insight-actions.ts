'use server';

/** The admin's insights forms. `act` checks the admin first: a page is not a guard. */
import { InputError, date, need, oneOf, text } from '@/lib/admin-input';
import { todayInIndia } from '@/lib/dates';
import { bannedWord } from '@/lib/rules/wording';
import { readReportFigures, writeReportFigures } from '../db/insights';
import { checkIfsca } from '../insights/ifsca';
import { JOBS, runJob } from '../jobs';
import { act, type ActionState } from './act';

export async function saveFigureAction(id: string | null, _: ActionState, form: FormData) {
  return act(async () => {
    const label = {
      en: need(form, 'en', 'What it counts, in English', 120),
      hi: text(form, 'hi', 160),
      gu: text(form, 'gu', 160),
    };
    const value = need(form, 'value', 'The figure', 40);
    const sourceName = need(form, 'sourceName', 'The report', 120);
    const sourceUrl = need(form, 'sourceUrl', "The report's address", 500);
    if (!/^https:\/\//.test(sourceUrl))
      throw new InputError("The report's address starts with https://.");
    const asOf = date(form, 'asOf', "The report's date");
    if (!asOf) throw new InputError("The report's date is needed.");
    const checkedOn = date(form, 'checkedOn', 'Checked on') ?? todayInIndia();
    if (asOf > todayInIndia() || checkedOn > todayInIndia()) {
      throw new InputError('A date cannot be in the future.');
    }
    const word = bannedWord(label.en, label.hi, label.gu, value, sourceName);
    if (word) throw new InputError(`Take out "${word}": the site never says it.`);

    const side = oneOf(form, 'side', ['both', 'residential', 'commercial'] as const, 'side');
    const figure = { label, value, sourceName, sourceUrl, asOf, checkedOn, side };
    const figures = await readReportFigures();
    await writeReportFigures(
      id
        ? figures.map((f) => (f.id === id ? { id, ...figure } : f))
        : [...figures, { id: crypto.randomUUID(), ...figure }],
    );
  });
}

export async function deleteFigureAction(id: string) {
  return act(async () =>
    writeReportFigures((await readReportFigures()).filter((f) => f.id !== id)),
  );
}

/** `accept`: the admin has looked at IFSCA's page and says to use what it shows now. */
export async function readIfscaAction(accept: boolean) {
  return act(async () => {
    const job = JOBS.find((j) => j.key === 'ifsca')!;
    const result = await runJob(job, () => checkIfsca({ accept: accept === true }));
    if (!result.ok) throw new InputError(result.summary);
    return result.summary;
  });
}
