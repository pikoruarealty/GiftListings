/**
 * The home reader on a real brochure: pages drawn by pdf.js, answers kept on disk so nothing paid
 * is paid twice, the model through OpenRouter (paid). Server only.
 */
import 'server-only';
import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { InputError } from '@/lib/admin-input';
import { PRIVATE_DIR } from '@/lib/files';
import { pageCount, pageTextItems, renderPage } from '@/lib/pdf';
import { DEFAULT_MODEL } from '../brochure-reading';
import type { AnswerBook } from './loop';
import { openRouterChat } from './provider';
import { readHomes, type HomesReading } from './read';
import { RULEBOOK_VERSION } from './rulebook';

/** What one brochure may spend, unless BROCHURE_HOMES_CAP_USD says otherwise. */
const CAP_USD = 2;

function answersIn(folder: string): AnswerBook {
  const file = (key: string) => join(folder, `${key.replace(/[^\w-]+/g, '_')}.json`);
  return {
    get: (key) => readFile(file(key), 'utf8').catch(() => null),
    async put(key, raw) {
      // Keeping an answer only saves paying for it again: not being able to is no failure.
      await mkdir(folder, { recursive: true })
        .then(() => writeFile(file(key), raw))
        .catch((cause: Error) => console.error('answer not kept', cause.message));
    },
  };
}

export async function readBrochureHomes(
  pdf: Uint8Array,
  env: NodeJS.ProcessEnv = process.env,
): Promise<HomesReading> {
  if (!env.OPENROUTER_API_KEY) throw new InputError('Set OPENROUTER_API_KEY to read brochures.');
  const model = env.OPENROUTER_BROCHURE_MODEL || DEFAULT_MODEL;
  const hash = createHash('sha256').update(pdf).digest('hex').slice(0, 16);
  const folder = `${hash}-${RULEBOOK_VERSION}-${model.replace(/[^\w-]+/g, '-')}`;
  return readHomes({
    source: {
      pageCount: await pageCount(pdf),
      render: (page, width) => renderPage(pdf, page, width),
      text: (page) => pageTextItems(pdf, page),
    },
    send: openRouterChat(env.OPENROUTER_API_KEY, env.OPENROUTER_ENDPOINT || undefined),
    answers: answersIn(join(PRIVATE_DIR, '.answers', folder)),
    model,
    capUsd: Number(env.BROCHURE_HOMES_CAP_USD) || CAP_USD,
  });
}
