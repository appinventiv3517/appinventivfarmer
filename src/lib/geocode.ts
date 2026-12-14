/** Address lookups for adding a field: from GPS (reverse geocoding) or from a PIN code. */

export interface FoundAddress {
  village?: string;
  taluka?: string;
  district?: string;
  state?: string;
  pincode?: string;
  /** Post office / locality names for this PIN code, to pick the village from. */
  places?: string[];
}

async function getJson(url: string, ms = 6000): Promise<unknown> {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), ms);
  try {
    const res = await fetch(url, { signal: ctrl.signal, headers: { Accept: 'application/json' } });
    if (!res.ok) throw new Error(String(res.status));
    return await res.json();
  } finally {
    clearTimeout(t);
  }
}

/** OpenStreetMap Nominatim reverse geocoding. */
export async function reverseGeocode(latitude: number, longitude: number): Promise<FoundAddress> {
  const j = (await getJson(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&zoom=14&accept-language=en&lat=${latitude}&lon=${longitude}`)) as { address?: Record<string, string> };
  const a = j.address;
  if (!a) throw new Error('No address');
  return {
    village: a.village ?? a.hamlet ?? a.town ?? a.suburb ?? a.city,
    taluka: a.subdistrict ?? a.county,
    district: (a.state_district ?? a.county ?? '').replace(/ District$/i, '') || undefined,
    state: a.state,
    pincode: a.postcode?.replace(/\s/g, ''),
  };
}

/** India Post PIN code directory. */
export async function lookupPincode(pincode: string): Promise<FoundAddress> {
  const j = (await getJson(`https://api.postalpincode.in/pincode/${pincode}`)) as { Status: string; PostOffice?: { Name: string; Block?: string; District: string; State: string }[] }[];
  const po = j?.[0]?.PostOffice;
  if (j?.[0]?.Status !== 'Success' || !po?.length) throw new Error('Unknown PIN code');
  return {
    district: po[0].District,
    state: po[0].State,
    taluka: po[0].Block && po[0].Block !== 'NA' ? po[0].Block : undefined,
    pincode,
    places: [...new Set(po.map((p) => p.Name))],
  };
}

/** Offline / preview fallback for the demo area (Buldhana). */
export const KNOWN_PINCODES: Record<string, FoundAddress> = {
  '443001': { district: 'Buldhana', state: 'Maharashtra', taluka: 'Buldhana', pincode: '443001', places: ['Ratanpur', 'Buldhana', 'Dhad', 'Sundarkhed'] },
  '443002': { district: 'Buldhana', state: 'Maharashtra', taluka: 'Buldhana', pincode: '443002', places: ['Chikhli Road', 'Malvihir'] },
};

export function currentPosition(): Promise<{ latitude: number; longitude: number }> {
  return new Promise((resolve, reject) => {
    if (!('geolocation' in navigator)) return reject(new Error('unsupported'));
    navigator.geolocation.getCurrentPosition((p) => resolve({ latitude: p.coords.latitude, longitude: p.coords.longitude }), reject, { enableHighAccuracy: true, timeout: 12000, maximumAge: 60000 });
  });
}
