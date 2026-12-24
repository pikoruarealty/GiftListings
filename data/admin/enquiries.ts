/** Leads for the admin screen. Server only, and every caller has already passed `requireAdmin`. */
import 'server-only';

export { listLeads } from '../db/lead-admin';
