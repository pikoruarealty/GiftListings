/** Where visitors commute to: a few fixed places, and any place found by name. */
import { searchPlaces } from '@/lib/geo/places';
import type { CommuteService } from '../repositories/commute-service';
import type { LoadCatalog } from './catalog';

export function createCommuteService(
  load: LoadCatalog,
  search: CommuteService['search'] = searchPlaces,
): CommuteService {
  return {
    async listDestinations() {
      return (await load()).destinations;
    },
    search: (text) => search(text),
  };
}
