import { FARMERS } from './farmers';

/**
 * Sample place data for the sign-up address step: a pincode prefix gives the
 * state and its districts; each district has mandals, each mandal villages.
 * The real app looks these up from Kisani Urjaa; "Other" lets a Didi type one.
 */
const PIN_PREFIX: Record<string, { state: string; districts: string[] }> = {
  '443': { state: 'Maharashtra', districts: ['Buldhana'] },
  '444': { state: 'Maharashtra', districts: ['Akola', 'Amravati', 'Washim'] },
};

const MANDALS: Record<string, string[]> = {
  Buldhana: [...new Set(FARMERS.map((f) => f.mandal))].sort(),
  Akola: ['Akola', 'Akot', 'Balapur', 'Murtizapur'],
  Amravati: ['Amravati', 'Achalpur', 'Daryapur', 'Morshi'],
  Washim: ['Washim', 'Karanja', 'Malegaon', 'Risod'],
};

export const OTHER = 'Other';

export function placeForPincode(pin: string): { state: string; districts: string[] } | null {
  return /^\d{6}$/.test(pin) ? PIN_PREFIX[pin.slice(0, 3)] ?? null : null;
}

export const mandalsOf = (district: string) => [...(MANDALS[district] ?? []), OTHER];

export function villagesOf(mandal: string): string[] {
  const known = [...new Set(FARMERS.filter((f) => f.mandal === mandal).map((f) => f.village))].sort();
  return [...(known.length ? known : [mandal]), OTHER];
}

export const KYC_DOCS = ['Voter ID', 'Driving Licence', 'Kisan Card', 'Ration Card'] as const;
export const EDUCATION = ['No formal education', 'Primary education', 'Middle school', 'High school', 'Diploma', 'Bachelor’s degree', 'Master’s degree'] as const;

/** Profile completion shown in the setup header, per the design (step 1 → 20%, step 2 → 45%, step 3 → 75%, all filled → 100%). */
export const SETUP_PCT = [20, 45, 75, 100] as const;
