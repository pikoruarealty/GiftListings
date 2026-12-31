'use server';

/** The admin's article screens. Each action checks the admin first: a page is not a guard. */
import { redirect } from 'next/navigation';
import { InputError, lines, need, oneOf, text, ticked } from '@/lib/admin-input';
import { checkArticle } from '@/lib/articles/checks';
import { commonsQuery, readCommons, type CommonsPicture } from '@/lib/articles/commons';
import { slugOf } from '@/lib/articles/format';
import { todayInIndia } from '@/lib/dates';
import { fetchPublicBytes, fetchPublicText } from '@/lib/security/safe-fetch';
import { MAX_UPLOAD_BYTES, removeUpload, savePicture } from '@/lib/uploads';
import { articleDeps, draftQuestion, draftTopic, proposeTopics } from '../articles/draft';
import { requireAdmin } from '../auth/session';
import * as store from '../db/articles';
import type { ArticleSource } from '../types';
import { act, type ActionState } from './act';

const edit = (id: string) => `/admin/articles/${id}`;

/** "Title | Publisher | https://…", one to a line. */
function sourcesIn(form: FormData): ArticleSource[] {
  return lines(form, 'sources').map((line) => {
    const [title, publisher, url] = line.split('|').map((part) => part.trim());
    if (!title || !publisher || !url?.startsWith('https://')) {
      throw new InputError(`A source is "Title | Publisher | https://…": ${line.slice(0, 80)}`);
    }
    return { title, publisher, url };
  });
}

export async function saveArticleAction(id: string, _: ActionState, form: FormData) {
  return act(async () => {
    const row = await store.getArticle(id);
    if (!row || row.status === 'archived') throw new InputError('That article is gone.');
    const title = need(form, 'title', 'Title', 120);
    const status = oneOf(form, 'status', ['draft', 'published'] as const, 'state');
    const values = {
      title,
      // A published address stays, so links to it keep working.
      slug: row.publishedOn ? row.slug : slugOf(text(form, 'slug', 90) ?? title),
      summary: text(form, 'summary', 300) ?? '',
      body: String(form.get('body') ?? '')
        .replace(/\r\n/g, '\n')
        .trim()
        .slice(0, 12_000),
      sources: sourcesIn(form),
      image: row.image
        ? { ...row.image, alt: text(form, 'alt', 200) ?? row.image.alt }
        : row.image,
    };
    if (await store.slugTaken(values.slug, id)) {
      throw new InputError('Another article has that address: change it.');
    }
    if (status === 'published') {
      const others = (await store.allArticles()).filter((a) => a.id !== id);
      const problems = checkArticle(values, { material: row.material, others });
      const blocked = problems.filter((p) => p.kind === 'block').map((p) => p.text);
      if (blocked.length) throw new InputError(blocked.join(' '));
      const figures = problems.find((p) => p.kind === 'figure');
      if (figures && !ticked(form, 'figures').length) {
        throw new InputError(`${figures.text} Check them against a source, then tick the box.`);
      }
    }
    const today = todayInIndia();
    await store.updateArticle(id, {
      ...values,
      status,
      publishedOn: status === 'published' ? (row.publishedOn ?? today) : row.publishedOn,
      updatedOn: status === 'published' ? today : row.updatedOn,
    });
    return status === 'published' ? 'On the site.' : 'Saved as a draft.';
  });
}

export async function dismissArticleAction(id: string): Promise<ActionState> {
  return act(async () => {
    await store.updateArticle(id, { status: 'archived' });
    return 'Removed.';
  });
}

/** An empty draft to write by hand. */
export async function newArticleAction(_: ActionState, form: FormData): Promise<ActionState> {
  return act(async () => {
    const title = need(form, 'title', 'Title', 120);
    const id = await store.insertArticle({ slug: slugOf(title), title });
    redirect(edit(id));
  });
}

export async function draftTopicAction(key: string): Promise<ActionState> {
  return act(async () => {
    const deps = articleDeps();
    const topic = (await proposeTopics(deps)).find((t) => t.key === key);
    if (!topic) throw new InputError('That topic is no longer offered.');
    const drafted = await draftTopic(topic, deps).catch((cause: Error) => {
      throw new InputError(`Not written: ${cause.message}`);
    });
    return 'id' in drafted ? 'Drafted. It is under Drafts.' : `Not written: ${drafted.skipped}.`;
  });
}

export async function draftQuestionAction(_: ActionState, form: FormData): Promise<ActionState> {
  return act(async () => {
    const question = need(form, 'question', 'Question', 300);
    const links = lines(form, 'links').slice(0, 4);
    if (!links.length) throw new InputError('Give at least one official page to answer from.');
    const drafted = await draftQuestion(question, links, articleDeps()).catch((cause: Error) => {
      throw new InputError(`Not written: ${cause.message}`);
    });
    if ('skipped' in drafted) throw new InputError(`Not written: ${drafted.skipped}.`);
    redirect(edit(drafted.id));
  });
}

async function setImage(
  id: string,
  data: Buffer,
  details: { alt: string; credit: string; licence: string; licenceUrl: string | null; sourceUrl: string | null },
) {
  const row = await store.getArticle(id);
  if (!row) throw new InputError('That article is gone.');
  const picture = await savePicture(data, 'article', { maxEdge: 1600 });
  await store.updateArticle(id, { image: { ...picture, ...details } });
  await removeUpload(row.image?.url ?? null);
}

export async function uploadArticlePhotoAction(id: string, _: ActionState, form: FormData) {
  return act(async () => {
    const file = form.get('file');
    if (!(file instanceof File) || !file.size) throw new InputError('Choose a picture.');
    if (file.size > MAX_UPLOAD_BYTES) throw new InputError('The file is over 25 MB.');
    const credit = need(form, 'credit', 'Credit (who took it)', 120);
    const licence = need(form, 'licence', 'Licence or permission', 80);
    const alt = need(form, 'alt', 'What it shows', 200);
    await setImage(id, Buffer.from(await file.arrayBuffer()), {
      alt,
      credit,
      licence,
      licenceUrl: null,
      sourceUrl: null,
    });
    return 'Picture added.';
  });
}

export async function removeArticlePhotoAction(id: string): Promise<ActionState> {
  return act(async () => {
    const row = await store.getArticle(id);
    if (!row?.image) return 'No picture.';
    await store.updateArticle(id, { image: null });
    await removeUpload(row.image.url);
    return 'Removed.';
  });
}

export interface FoundPicture extends CommonsPicture {
  /** The thumbnail itself: the admin loads nothing from another site. */
  preview: string;
}

export async function searchPhotosAction(
  search: string,
): Promise<{ error: string | null; pictures: FoundPicture[] }> {
  await requireAdmin();
  const words = search.trim().slice(0, 100);
  if (!words) return { error: 'Type what the picture should show.', pictures: [] };
  try {
    const answer = await fetchPublicText(commonsQuery({ search: words }, 320));
    const pictures = await Promise.all(
      readCommons(JSON.parse(answer))
        .slice(0, 8)
        .map(async (picture) => {
          const bytes = await fetchPublicBytes(picture.thumbUrl);
          return { ...picture, preview: `data:image/jpeg;base64,${bytes.toString('base64')}` };
        }),
    );
    return { error: pictures.length ? null : 'No free pictures found.', pictures };
  } catch (cause) {
    console.error('commons search failed', cause instanceof Error ? cause.message : cause);
    return { error: 'Wikimedia Commons did not answer. Try again.', pictures: [] };
  }
}

/** The file is looked up again by name: no address from the browser is fetched. */
export async function choosePhotoAction(id: string, title: string): Promise<ActionState> {
  return act(async () => {
    const answer = await fetchPublicText(commonsQuery({ title }, 1600));
    const [picture] = readCommons(JSON.parse(answer));
    if (!picture) throw new InputError('That picture is not free to use.');
    await setImage(id, await fetchPublicBytes(picture.thumbUrl, { maxBytes: 12_000_000 }), {
      alt: title.replace(/^File:/, '').replace(/\.\w+$/, ''),
      credit: picture.credit,
      licence: picture.licence,
      licenceUrl: picture.licenceUrl,
      sourceUrl: picture.pageUrl,
    });
    return 'Picture added.';
  });
}
