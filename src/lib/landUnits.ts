import type { AreaUnit } from '@/types';

/** Acres in one unit. Bigha differs by state; this is the common Maharashtra value. */
export const ACRES_PER: Record<AreaUnit, number> = { acre: 1, hectare: 2.471, guntha: 0.025, bigha: 0.625 };
export const UNIT_LABEL: Record<AreaUnit, { one: string; many: string }> = {
  acre: { one: 'acre', many: 'acres' },
  hectare: { one: 'hectare', many: 'hectares' },
  guntha: { one: 'guntha', many: 'guntha' },
  bigha: { one: 'bigha', many: 'bigha' },
};
export const UNIT_HINT: Record<AreaUnit, string> = {
  acre: '1 acre = 40 guntha = 0.405 hectare',
  hectare: '1 hectare = 2.47 acres',
  guntha: '40 guntha = 1 acre',
  bigha: '1 bigha ≈ 0.625 acre (varies by state)',
};

export function toAcres(value: number, unit: AreaUnit): number {
  return Math.round(value * ACRES_PER[unit] * 100) / 100;
}

export function unitText(n: number, unit: AreaUnit) {
  return `${n} ${n === 1 ? UNIT_LABEL[unit].one : UNIT_LABEL[unit].many}`;
}

/** "2 hectares (4.94 acres)", or just "5 acres". */
export function areaText(land: { areaAcres: number; areaValue?: number; areaUnit?: AreaUnit }) {
  if (!land.areaUnit || land.areaUnit === 'acre' || land.areaValue == null) return unitText(land.areaAcres, 'acre');
  return `${unitText(land.areaValue, land.areaUnit)} (${land.areaAcres} acres)`;
}
