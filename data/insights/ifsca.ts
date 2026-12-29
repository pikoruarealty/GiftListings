/** Reads IFSCA's highlights. A read that looks wrong keeps the last good one. */
import { todayInIndia } from '@/lib/dates';
import { IFSCA_URL, doubtsAbout, parseHighlights } from '@/lib/ifsca';
import { readIfsca, writeIfsca } from '../db/insights';

async function fetchPage(): Promise<string> {
  const response = await fetch(IFSCA_URL, {
    headers: { 'user-agent': 'Mozilla/5.0 (compatible; site-reader)' },
    signal: AbortSignal.timeout(90_000),
    cache: 'no-store',
  });
  if (!response.ok) throw new Error(`IFSCA answered ${response.status}.`);
  return response.text();
}

/** `accept`: a person has looked and says to use what IFSCA shows now, however different. */
export async function checkIfsca({ accept = false, page = fetchPage } = {}): Promise<{
  ok: boolean;
  summary: string;
}> {
  const [figures, before] = await Promise.all([page().then(parseHighlights), readIfsca()]);
  // Even a person cannot accept nothing.
  const doubts = accept ? [] : doubtsAbout(before?.figures ?? [], figures);
  if (doubts.length || !figures.length) {
    const why = doubts.length ? doubts.join(' ') : 'No figures were found.';
    return { ok: false, summary: `Kept the last figures. ${why}` };
  }
  await writeIfsca({ readOn: todayInIndia(), figures });
  return { ok: true, summary: `${figures.length} figures read.` };
}
