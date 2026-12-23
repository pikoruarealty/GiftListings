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

export const MEDIA_DIR = join(process.cwd(), 'uploads', 'media');
export const MAX_UPLOAD_BYTES = 25 * 1024 * 1024;
const MAX_EDGE = 2400;

const unique = (stem: string, extension: string) =>
  `${stem}-${randomBytes(6).toString('hex')}.${extension}`;

export async function savePicture(data: Buffer, stem: string) {
  const image = sharp(data, { limitInputPixels: 80_000_000 }).rotate();
  const out = await image
    .resize({ width: MAX_EDGE, height: MAX_EDGE, fit: 'inside', withoutEnlargement: true })
    .webp({ quality: 82 })
    .toBuffer({ resolveWithObject: true })
    .catch(() => {
      throw new InputError('That file is not a picture we can read (use JPG, PNG or WebP).');
    });
  const name = unique(stem, 'webp');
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
  const found = url && /^\/(media|private)\/([\w-]+\.(?:webp|pdf))$/.exec(url);
  if (!found) return;
  const dir = found[1] === 'media' ? MEDIA_DIR : PRIVATE_DIR;
  await unlink(join(dir, found[2]!)).catch(() => {});
}
