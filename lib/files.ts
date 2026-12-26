/**
 * Gated files live outside `public/` and are never handed out as files. A verified visitor gets
 * signed links to pictures of their pages, which stop working, so an address passed around is
 * soon useless. Server only.
 *
 * In the catalogue a gated file's address is "/private/<name>"; nothing is served at that path.
 */
import { join } from 'node:path';
import { hmac, sameText } from '@/lib/session';

const PREFIX = '/private/';
const NAME = /^[\w-]+(\.[\w-]+)+$/;
const LINK_MS = 30 * 60_000;

export const PRIVATE_DIR = join(process.cwd(), 'private-files');

const sign = (name: string, page: number, expires: number, secret: string) =>
  hmac(`page:${name}:${page}:${expires}`, secret);

/** The stored file's name behind a catalogue address; null for a public address. */
export const privateName = (url: string): string | null => {
  const name = url.startsWith(PREFIX) ? url.slice(PREFIX.length) : null;
  return name && NAME.test(name) ? name : null;
};

/** The address of one page's picture, good for a short while. Pages count from 1. */
export function pageLink(name: string, page: number, secret: string, now = Date.now()): string {
  const expires = now + LINK_MS;
  return `/files/${name}/${page}?e=${expires}&s=${sign(name, page, expires, secret)}`;
}

export function isGoodPageLink(
  name: string,
  page: number,
  expires: string | null,
  signature: string | null,
  secret: string,
  now = Date.now(),
): boolean {
  const until = Number(expires);
  if (!NAME.test(name) || !Number.isInteger(page) || page < 1) return false;
  if (!signature || !Number.isFinite(until) || until <= now) return false;
  return sameText(signature, sign(name, page, until, secret));
}
