/** Read for a follow's own page. No number or address leaves here. Server only. */
import 'server-only';
import { createDbFollowStore } from '../db/follows';
import type { FollowTopic } from '../types';

const ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export interface FollowView {
  project: string;
  slug: string;
  published: boolean;
  topics: FollowTopic[];
  confirmed: boolean;
  stopped: boolean;
  /** An email follow with a change (or itself) waiting for the confirm button. */
  waiting: boolean;
}

export async function readFollow(id: string): Promise<FollowView | null> {
  if (!ID.test(id) || !process.env.DATABASE_URL) return null;
  const follow = await createDbFollowStore().get(id);
  if (!follow) return null;
  const confirmed = !!follow.confirmedAt;
  return {
    project: follow.project,
    slug: follow.slug,
    published: follow.published,
    topics: follow.pending?.topics ?? follow.topics,
    confirmed,
    stopped: follow.stopped,
    waiting: follow.channel === 'email' && (!confirmed || !!follow.pending),
  };
}
