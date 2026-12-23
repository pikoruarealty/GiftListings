/**
 * Gated files live outside `public/` and are handed out by signed links that stop working, so an
 * address passed around is soon useless. Server only.
 *
 * In the catalogue a gated file's address is "/private/<name>"; nothing is served at that path.
 */
import { join } from 'node:path';
import { hmac, sameText } from '@/lib/session';

const PREFIX = '/private/';
const NAME = /^[\w-]+(\.[\w-]+)+$/;
const LINK_MS = 10 * 60_000;

export const PRIVATE_DIR = join(process.cwd(), 'private-files');

const sign = (name: string, expires: number, secret: string) =>
  hmac(`file:${name}:${expires}`, secret);

/** The address to give a verified visitor for a catalogue address. Public ones pass unchanged. */
export function fileLink(url: string, secret: string, now = Date.now()): string {
  if (!url.startsWith(PREFIX)) return url;
  const name = url.slice(PREFIX.length);
  const expires = now + LINK_MS;
  return `/files/${name}?e=${expires}&s=${sign(name, expires, secret)}`;
}

export function isGoodFileLink(
  name: string,
  expires: string | null,
  signature: string | null,
  secret: string,
  now = Date.now(),
): boolean {
  const until = Number(expires);
  if (!NAME.test(name) || !signature || !Number.isFinite(until) || until <= now) return false;
  return sameText(signature, sign(name, until, secret));
}
