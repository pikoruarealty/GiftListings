import type { LatLng } from '@/data/types';

export interface MapPin extends LatLng {
  id: string;
  /** What the pin shows. */
  text: string;
  /** What a screen reader and the hover tip say. */
  title: string;
  /** A block's number, the project itself, or a known place near it. */
  kind: 'block' | 'project' | 'place';
}

/** A shaded area, such as the SEZ, or a boundary. */
export interface MapShape {
  id: string;
  ring: LatLng[];
  /** A dashed line with nothing shaded: where the city ends. */
  boundary?: boolean;
}

export interface MapViewProps {
  pins: MapPin[];
  shapes?: MapShape[];
  /** The points the first view has to show. */
  fit: LatLng[];
  selectedId?: string;
  /** Makes the pins buttons. */
  onPick?: (id: string) => void;
}
