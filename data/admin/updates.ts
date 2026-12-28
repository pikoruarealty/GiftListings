/** Updates and followers for the admin. Server only, after `requireAdmin`. */
import 'server-only';
import { formatInr } from '@/lib/format';
import { english } from '@/i18n/key';
import { describeUpdate } from '@/lib/updates/describe';
import { TOPIC_NAME } from '@/lib/updates/message';
import { createDbFollowStore } from '../db/follows';
import { listAllUpdates, publishedRegistrations } from '../db/updates';
import type { UpdatePhoto } from '../types';

export interface AdminUpdate {
  id: string;
  project: string;
  slug: string;
  title: string;
  body: string;
  /** Block by block, for construction. */
  detail: string[];
  asOf: string;
  published: boolean;
  publishedAt: string | null;
  followers: number;
  photos: UpdatePhoto[];
}

export interface AdminFollower {
  id: string;
  channel: 'whatsapp' | 'email';
  /** The number or address. Personal data: only ever sent to a signed-in admin. */
  contact: string;
  project: string;
  about: string;
  state: 'on' | 'waiting' | 'off';
  setAt: string;
  lastSentAt: string | null;
}

export async function listUpdatesForAdmin(): Promise<AdminUpdate[]> {
  return (await listAllUpdates()).map((u) => {
    const { title, body } = describeUpdate(u.data, english, formatInr);
    const detail =
      u.data.kind === 'construction'
        ? u.data.blocks.map(
            (b) => `${b.name}: ${b.percent === null ? 'no figure' : `${b.percent}%`}`,
          )
        : [];
    return {
      id: u.id,
      project: u.project,
      slug: u.slug,
      title,
      body,
      detail,
      asOf: u.asOf,
      published: u.status === 'published',
      publishedAt: u.publishedAt,
      followers: u.followers,
      photos: u.photos,
    };
  });
}

export async function listFollowers(): Promise<AdminFollower[]> {
  return (await createDbFollowStore().list()).map((f) => ({
    id: f.id,
    channel: f.channel,
    contact: f.to,
    project: f.project,
    about: f.topics.map((topic) => TOPIC_NAME[topic]).join(', '),
    state: f.stopped ? 'off' : f.confirmedAt ? 'on' : 'waiting',
    setAt: f.createdAt.toISOString(),
    lastSentAt: f.lastSentAt?.toISOString() ?? null,
  }));
}

/** Published projects, to write a note about. */
export async function projectsForNotes(): Promise<{ value: string; label: string }[]> {
  const rows = await publishedRegistrations();
  return [...new Map(rows.map((r) => [r.projectId, r.name]))].map(([value, label]) => ({
    value,
    label,
  }));
}
