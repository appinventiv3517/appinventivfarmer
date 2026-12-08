import type { FarmerLand } from '../../data/farmers';

/**
 * The illustrated aerial map used for land geo-tagging in the prototype. A
 * 1000 × 1000 unit world, 0.6 m per unit, drawn from a fixed seed so it looks
 * the same every time. The real app uses satellite tiles and the phone's GPS.
 */
export const WORLD = 1000;
export const M_PER_UNIT = 0.6;
/** A land's 0–100 drawing units → world units. */
export const LAND_SCALE = 1.3;
/** You must be this close to a land to tag or geo-fence it, in metres. */
export const NEAR_M = 10;
export const GPS_ACCURACY_M = 14;
/** Where the Didi starts: by the village road, away from the fields. */
export const START: [number, number] = [170, 860];

const SPOTS: [number, number][] = [
  [430, 400],
  [640, 540],
  [400, 650],
  [660, 300],
];
export const landCenter = (i: number): [number, number] => SPOTS[i % SPOTS.length];

/** World corners of a land's boundary. */
export const landPolygon = (l: FarmerLand, i: number): [number, number][] => {
  const [cx, cy] = landCenter(i);
  return l.shape.map(([x, y]) => [cx + (x - 50) * LAND_SCALE, cy + (y - 50) * LAND_SCALE]);
};
/** World point → the land's 0–100 drawing units. */
export const toLandUnits = (p: [number, number], i: number): [number, number] => {
  const [cx, cy] = landCenter(i);
  return [Math.round(((p[0] - cx) / LAND_SCALE + 50) * 10) / 10, Math.round(((p[1] - cy) / LAND_SCALE + 50) * 10) / 10];
};
export const metres = (a: [number, number], b: [number, number]) => Math.round(Math.hypot(a[0] - b[0], a[1] - b[1]) * M_PER_UNIT);

/** World point → latitude and longitude around the village. */
export function toLatLng(p: [number, number], base = { lat: 20.5312, lng: 76.1824 }) {
  const dy = (WORLD / 2 - p[1]) * M_PER_UNIT;
  const dx = (p[0] - WORLD / 2) * M_PER_UNIT;
  return { lat: +(base.lat + dy / 111_000).toFixed(5), lng: +(base.lng + dx / (111_000 * Math.cos((base.lat * Math.PI) / 180))).toFixed(5) };
}

function rng(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const FIELD = ['#6f7c4b', '#7c8752', '#8b8c5b', '#9a8b61', '#a99669', '#617043', '#b39f77', '#787048', '#8f9a62', '#a18a5c'];

/** Patchwork fields, houses and trees for the background. */
export function scenery() {
  const r = rng(7);
  const N = 20;
  const step = WORLD / N;
  const v: [number, number][][] = [];
  for (let i = 0; i <= N; i++) {
    v.push([]);
    for (let j = 0; j <= N; j++) {
      const edge = i === 0 || j === 0 || i === N || j === N;
      v[i].push([i * step + (edge ? 0 : (r() - 0.5) * step * 0.5), j * step + (edge ? 0 : (r() - 0.5) * step * 0.5)]);
    }
  }
  const fields: { d: string; fill: string }[] = [];
  for (let i = 0; i < N; i++)
    for (let j = 0; j < N; j++) {
      const p = [v[i][j], v[i + 1][j], v[i + 1][j + 1], v[i][j + 1]];
      fields.push({ d: `M${p.map((q) => q.map((n) => n.toFixed(1)).join(' ')).join('L')}Z`, fill: FIELD[Math.floor(r() * FIELD.length)] });
    }
  const houses: { x: number; y: number; w: number; h: number; a: number; fill: string }[] = [];
  for (let k = 0; k < 70; k++) {
    const x = 90 + r() * 200;
    const y = 120 + r() * 200;
    houses.push({ x, y, w: 10 + r() * 12, h: 8 + r() * 10, a: (r() - 0.5) * 30, fill: ['#d9c9b0', '#c9b393', '#e6dccb', '#b9a284'][Math.floor(r() * 4)] });
  }
  const trees: { x: number; y: number; r: number }[] = [];
  for (let k = 0; k < 140; k++) trees.push({ x: r() * WORLD, y: r() * WORLD, r: 3 + r() * 6 });
  return { fields, houses, trees };
}
