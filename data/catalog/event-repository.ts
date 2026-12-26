import { todayInIndia } from '@/lib/dates';
import type { EventRepository } from '../repositories/event-repository';
import type { LoadCatalog } from './catalog';

export function createEventRepository(load: LoadCatalog): EventRepository {
  return {
    async listUpcoming(today = todayInIndia()) {
      const c = await load();
      return c.events
        .filter((e) => e.endsOn >= today)
        .sort((a, b) => a.startsOn.localeCompare(b.startsOn) || a.title.localeCompare(b.title));
    },
  };
}
