import { useEffect, useState } from 'react';
import type { Weather } from '@/types';
import { HOME_COORDS } from '@/data/people';
import { openMeteoUrl, parseOpenMeteo } from '@/lib/weather';

/** The forecast, null while loading, or 'unavailable' when it can't be reached. */
export type WeatherState = Weather | null | 'unavailable';

let cache: WeatherState = null;
let loading = false;
const listeners = new Set<(w: WeatherState) => void>();

async function load() {
  loading = true;
  try {
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), 8000);
    const res = await fetch(openMeteoUrl(HOME_COORDS.latitude, HOME_COORDS.longitude), { signal: ctrl.signal });
    clearTimeout(t);
    if (!res.ok) throw new Error('weather');
    cache = parseOpenMeteo(await res.json(), HOME_COORDS.label);
  } catch {
    cache = 'unavailable';
  }
  loading = false;
  listeners.forEach((l) => l(cache));
}

/** Asks for the forecast again; open screens update when it arrives. */
export function refreshWeather() {
  if (loading) return;
  cache = null;
  listeners.forEach((l) => l(null));
  load();
}

/** Weather for the Didi's cluster (Open-Meteo). Never shows a made-up forecast. */
export function useWeather(): WeatherState {
  const [weather, setWeather] = useState<WeatherState>(cache);
  useEffect(() => {
    listeners.add(setWeather);
    if (!cache && !loading) load();
    return () => {
      listeners.delete(setWeather);
    };
  }, []);
  return weather;
}
