import type { FarmerLand } from './farmers';

/**
 * A land's tagging status, as in the Kisani Urjaa land geo-tagging design:
 * Geo-fenced (boundary drawn), Geo-tagged (location pinned, no boundary yet)
 * or Not geo-fenced (nothing captured yet).
 */
export type LandStatus = 'fenced' | 'tagged' | 'none';
export const LAND_STATUS: LandStatus[] = ['fenced', 'tagged', 'none'];
export const LAND_STATUS_LABEL: Record<LandStatus, string> = { fenced: 'Geo-fenced', tagged: 'Geo-tagged', none: 'Not geo-fenced' };
export const LAND_STATUS_TONE: Record<LandStatus, 'success' | 'info' | 'warning'> = { fenced: 'success', tagged: 'info', none: 'warning' };

export const landStatus = (l: Pick<FarmerLand, 'geo'>): LandStatus => (l.geo ? (l.geo.points >= 3 ? 'fenced' : 'tagged') : 'none');

/** What the Didi captured on this device for one land. */
export interface LandTag {
  lat: number;
  lng: number;
  taggedOn: string;
  by: string;
  /** Boundary corners in the land's own 0–100 drawing units; empty for a location pin only. */
  shape: [number, number][];
  /** Area worked out from the boundary, in acres. */
  drawnAcres?: number;
}

/** The land with anything tagged on this device applied. */
export function withTag(l: FarmerLand, tag?: LandTag): FarmerLand {
  if (!tag) return l;
  return { ...l, geo: { lat: tag.lat, lng: tag.lng, taggedOn: tag.taggedOn, points: tag.shape.length, by: tag.by }, shape: tag.shape.length >= 3 ? tag.shape : l.shape };
}

export interface LandFilter {
  status: LandStatus | 'all';
  /** Crop names; "none" for land with no crop recorded. Empty means all. */
  crops: string[];
}
export const NO_LAND_FILTER: LandFilter = { status: 'all', crops: [] };
export const NO_CROP = 'none';

export function filterLands(lands: FarmerLand[], f: LandFilter): FarmerLand[] {
  return lands.filter((l) => (f.status === 'all' || landStatus(l) === f.status) && (!f.crops.length || f.crops.includes(l.crop?.name ?? NO_CROP)));
}

/** Area of a polygon given in metres, in acres. */
export function polygonAcres(pts: [number, number][]): number {
  let a = 0;
  for (let i = 0; i < pts.length; i++) {
    const [x1, y1] = pts[i];
    const [x2, y2] = pts[(i + 1) % pts.length];
    a += x1 * y2 - x2 * y1;
  }
  return Math.abs(a) / 2 / 4046.86;
}
