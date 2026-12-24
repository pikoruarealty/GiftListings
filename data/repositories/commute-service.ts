import type { CommuteDestination, PlaceSuggestion } from '../types';

/** Places to commute to. Server-side only. Travel times are asked for with the project list. */
export interface CommuteService {
  listDestinations(): Promise<CommuteDestination[]>;
  /** Places matching the text; null when the search does not answer. */
  search(text: string): Promise<PlaceSuggestion[] | null>;
}
