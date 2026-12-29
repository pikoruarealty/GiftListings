/**
 * Files added in the admin. Pictures are re-encoded (which also drops camera and location data)
 * and served from /media; brochures and price sheets go to the private folder.
 */
import { randomBytes } from 'node:crypto';
import { mkdir, unlink, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import sharp from 'sharp';
import { InputError } from './admin-input';
import { PRIVATE_DIR } from './files';
import { MAX_UPLOAD_BYTES } from './upload-limit';

export { MAX_UPLOAD_BYTES };

export const MEDIA_DIR = join(process.cwd(), 'uploads', 'media');
const MAX_EDGE = 2400;

const unique = (stem: string, extension: string) =>
  `${stem}-${randomBytes(6).toString('hex')}.${extension}`;

/** `jpeg` is for pictures that are also sent by WhatsApp or email, which cannot show WebP. */
export async function savePicture(
  data: Buffer,
  stem: string,
  { format = 'webp', maxEdge = MAX_EDGE }: { format?: 'webp' | 'jpeg'; maxEdge?: number } = {},
) {
  const image = sharp(data, { limitInputPixels: 80_000_000 }).rotate();
  const resized = image.resize({
    width: maxEdge,
    height: maxEdge,
    fit: 'inside',
    withoutEnlargement: true,
  });
  const out = await (
    format === 'jpeg' ? resized.jpeg({ quality: 80 }) : resized.webp({ quality: 82 })
  )
    .toBuffer({ resolveWithObject: true })
    .catch(() => {
      throw new InputError('That file is not a picture we can read (use JPG, PNG or WebP).');
    });
  const name = unique(stem, format === 'jpeg' ? 'jpg' : 'webp');
  await mkdir(MEDIA_DIR, { recursive: true });
  await writeFile(join(MEDIA_DIR, name), out.data);
  return { url: `/media/${name}`, width: out.info.width, height: out.info.height };
}

export async function savePrivatePdf(data: Buffer, stem: string) {
  if (data.subarray(0, 5).toString('latin1') !== '%PDF-') {
    throw new InputError('Brochures and price sheets must be PDF files.');
  }
  const name = unique(stem, 'pdf');
  await mkdir(PRIVATE_DIR, { recursive: true });
  await writeFile(join(PRIVATE_DIR, name), data);
  return { url: `/private/${name}`, width: 595, height: 842 };
}

/** Removes an uploaded file. Sample and placeholder addresses are left alone. */
export async function removeUpload(url: string | null) {
  const found = url && /^\/(media|private)\/([\w-]+\.(?:webp|jpg|pdf))$/.exec(url);
  if (!found) return;
  const dir = found[1] === 'media' ? MEDIA_DIR : PRIVATE_DIR;
  await unlink(join(dir, found[2]!)).catch(() => {});
}
