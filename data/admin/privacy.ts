/** Privacy requests for the admin screen. Server only; every caller has passed `requireAdmin`. */
import 'server-only';

export { listRequests, logAccess, personData } from '../db/privacy';
export type { AdminRequest } from '../db/privacy';
