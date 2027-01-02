'use server';

/** Adding, changing and removing sponsored banners. */
import { date, InputError, need, text, ticked } from '@/lib/admin-input';
import { adProblem, adSizeOf, AD_PLACES, AD_SIZES, isAdSize } from '@/lib/ads';
import { MAX_UPLOAD_BYTES } from '@/lib/upload-limit';
import { removeUpload, saveBanner } from '@/lib/uploads';
import { deleteAd, getAd, saveAd } from '../db/ads';
import { act, type ActionState } from './act';

/** Empty `id` adds one. The picture is needed then, and replaces the old one when given. */
export async function saveAdAction(
  id: string,
  _: ActionState,
  form: FormData,
): Promise<ActionState> {
  return act(async () => {
    const old = id ? await getAd(id) : null;
    if (id && !old) throw new InputError('That banner is gone.');
    const chosen = ticked(form, 'place_');
    const values = {
      advertiser: need(form, 'advertiser', 'Advertiser', 80),
      caption: text(form, 'caption', 160) ?? '',
      alt: need(form, 'alt', 'What the picture shows', 200),
      url: need(form, 'url', 'Link', 500),
      places: AD_PLACES.map((p) => p.value).filter((p) => chosen.includes(p)),
      startsOn: date(form, 'startsOn', 'Starts on') ?? '',
      endsOn: date(form, 'endsOn', 'Ends on') ?? '',
      active: form.get('active') === 'on',
    };
    if (!values.startsOn || !values.endsOn) throw new InputError('Both dates are needed.');
    const problem = adProblem(values);
    if (problem) throw new InputError(problem);

    const file = form.get('file');
    const fresh = file instanceof File && file.size ? file : null;
    if (!fresh && !old) throw new InputError('Choose a picture.');
    if (fresh && fresh.size > MAX_UPLOAD_BYTES) throw new InputError('The file is over 25 MB.');
    const asked = form.get('size');
    const size = isAdSize(asked) ? asked : 'wide';
    // Only the cut picture is kept, so another shape needs the picture again.
    if (!fresh && old && adSizeOf(old.image) !== size) {
      throw new InputError('Choose the picture again to change its size.');
    }
    const image = fresh
      ? await saveBanner(Buffer.from(await fresh.arrayBuffer()), 'ad', AD_SIZES[size])
      : old!.image;
    await saveAd(id || null, { ...values, image });
    if (fresh && old) await removeUpload(old.image.url);
    return 'Saved.';
  });
}

export async function removeAdAction(id: string): Promise<ActionState> {
  return act(async () => {
    const old = await getAd(id);
    if (!old) return 'Already gone.';
    await deleteAd(id);
    await removeUpload(old.image.url);
    return 'Removed.';
  });
}
