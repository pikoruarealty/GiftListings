/** What the admin's events screen reads. Server only; the page has passed `requireAdmin`. */
import 'server-only';
import { listEvents } from '../db/events';

export { listEvents };
export type AdminEvent = Awaited<ReturnType<typeof listEvents>>[number];
