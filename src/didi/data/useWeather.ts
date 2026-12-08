import { useEffect, useState } from 'react';
import type { Weather } from '@/types';
import { HOME_COORDS } from '@/data/people';
import { openMeteoUrl, parseOpenMeteo, sampleWeather } from '@/lib/weather';

let cache: Weather | null = null;
const listeners = new Set<(w: Weather | null) => void>();

/** Drops the cached forecast and asks again; open screens update when it arrives. */
export function refreshWeather() {
  cache = null;
  listeners.forEach((l) => l(null));
  load();
}

async function load() {
  try {
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), 5000);
    const res = await fetch(openMeteoUrl(HOME_COORDS.latitude, HOME_COORDS.longitude), { signal: ctrl.signal });
    clearTimeout(t);
    if (!res.ok) throw new Error('weather');
    cache = parseOpenMeteo(await res.json(), HOME_COORDS.label);
  } catch {
    cache = sampleWeather(HOME_COORDS.label);
  }
  listeners.forEach((l) => l(cache));
}
let loading = false;

/** Live weather for the Didi's cluster (Open-Meteo); a labelled sample forecast if it can't be reached. */
export function useWeather() {
  const [weather, setWeather] = useState<Weather | null>(cache);
  useEffect(() => {
    listeners.add(setWeather);
    if (!cache && !loading) {
      loading = true;
      load().finally(() => (loading = false));
    }
    return () => {
      listeners.delete(setWeather);
    };
  }, []);
  return weather;
}
