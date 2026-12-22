import type { CommuteDestination, TimeOfDay, TravelMode } from '../types';

/**
 * Commute estimates. Server-side only. Real implementation: a maps / routing provider
 * (and geocoding, so visitors can type any address instead of picking from this list).
 */
export interface CommuteService {
  listDestinations(): Promise<CommuteDestination[]>;
  /** Estimated minutes from a point; null when the destination is unknown. */
  estimate(
    from: { lat: number; lng: number },
    destinationId: string,
    travelMode: TravelMode,
    timeOfDay: TimeOfDay,
  ): Promise<number | null>;
}
