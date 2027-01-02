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

/**
 * A banner: cut from the middle to one shape, so every page can keep its room for it. A picture
 * too small to fill it is refused, not stretched.
 */
export async function saveBanner(
  data: Buffer,
  stem: string,
  size: { width: number; height: number; minWidth: number; minHeight: number },
) {
  const out = await sharp(data, { limitInputPixels: 80_000_000 })
    .rotate()
    .toBuffer({ resolveWithObject: true })
    .catch(() => {
      throw new InputError('That file is not a picture we can read (use JPG, PNG or WebP).');
    });
  if (out.info.width < size.minWidth || out.info.height < size.minHeight) {
    throw new InputError(
      `The picture is too small: at least ${size.minWidth} × ${size.minHeight} pixels.`,
    );
  }
  const banner = await sharp(out.data)
    .resize({ width: size.width, height: size.height, fit: 'cover', withoutEnlargement: false })
    .webp({ quality: 82 })
    .toBuffer();
  const name = unique(stem, 'webp');
  await mkdir(MEDIA_DIR, { recursive: true });
  await writeFile(join(MEDIA_DIR, name), banner);
  return { url: `/media/${name}`, width: size.width, height: size.height };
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
