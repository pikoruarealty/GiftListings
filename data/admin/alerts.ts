/** Alerts for the admin screen. Server only, and every caller has already passed `requireAdmin`. */
import 'server-only';
import { activeFilters } from '@/lib/active-filters';
import { createAlertDeps } from '../alerts';

export interface AdminAlert {
  id: string;
  channel: 'whatsapp' | 'email';
  /** The number or address. Personal data: only ever sent to a signed-in admin. */
  contact: string;
  /** What is asked for, one entry per filter. */
  wants: string[];
  matching: number;
  state: 'on' | 'waiting' | 'off';
  setAt: string;
  lastSentAt: string | null;
}

export async function listAlerts(): Promise<AdminAlert[]> {
  const { store, search } = createAlertDeps();
  const alerts = await store.list();
  return Promise.all(
    alerts.map(async (a) => {
      const { params, names, projects } = await search(a.query);
      return {
        id: a.id,
        channel: a.channel,
        contact: a.to,
        wants: [
          params.mode === 'residential' ? 'Homes' : 'Offices and shops',
          ...activeFilters(params, names).map((f) => f.label),
        ],
        matching: projects.length,
        state: a.stopped ? 'off' : a.confirmed ? 'on' : 'waiting',
        setAt: a.createdAt.toISOString(),
        lastSentAt: a.lastSentAt?.toISOString() ?? null,
      } satisfies AdminAlert;
    }),
  );
}
