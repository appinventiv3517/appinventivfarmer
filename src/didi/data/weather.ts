import { conditionLabel } from '@/lib/weather';

/*
 * Weather for the Kisani Partner app. It holds only the fields the Kisani app's
 * weather service (WeatherAPI.com) returns, so the screens show nothing the
 * real app can't fill:
 *   now / day / night: temperature, condition, real feel, humidity, rain
 *   probability, UV index, cloud cover, wind speed, wind direction, wind gusts;
 *   3-day forecast: condition, min / max, rain probability;
 *   today: sunrise, sunset, day length, rain (mm), snow (cm).
 * The prototype reads the same fields from Open-Meteo (free, no key).
 */

/** Shown under the temperature. Becomes "WeatherAPI.com" when the app reads from WeatherAPI. */
export const WX_SOURCE = 'Open-Meteo';

export interface WxSlot {
  tempC: number;
  feelsC: number;
  code: number;
  isDay: boolean;
  humidity: number;
  rainChance: number;
  uv: number;
  cloud: number;
  windKph: number;
  windDeg: number;
  gustKph: number;
}

export interface WxDay {
  date: string;
  code: number;
  minC: number;
  maxC: number;
  rainChance: number;
}

export interface DidiWeather {
  locationName: string;
  updatedAt: string;
  /** Daytime conditions: now when it is day, otherwise the warmest daylight hour today. */
  day: WxSlot;
  /** Night conditions: now when it is night, otherwise the coolest hour tonight. */
  night: WxSlot;
  /** Whether it is day now (the tab the screen opens on). */
  isDayNow: boolean;
  forecast: WxDay[];
  sun: { rise: string; set: string; lengthMin: number };
  precip: { rainMm: number; snowCm: number };
}

const HOURLY = ['temperature_2m', 'apparent_temperature', 'relative_humidity_2m', 'weather_code', 'precipitation_probability', 'uv_index', 'cloud_cover', 'wind_speed_10m', 'wind_direction_10m', 'wind_gusts_10m', 'is_day'] as const;
type Hourly = { time: string[] } & Record<(typeof HOURLY)[number], number[]>;

interface OpenMeteo {
  current?: { time: string } & Partial<Record<(typeof HOURLY)[number], number>>;
  hourly?: Hourly;
  daily?: {
    time: string[];
    weather_code: number[];
    temperature_2m_max: number[];
    temperature_2m_min: number[];
    precipitation_probability_max: number[];
    rain_sum: number[];
    snowfall_sum: number[];
    sunrise: string[];
    sunset: string[];
    daylight_duration: number[];
  };
}

export function weatherUrl(latitude: number, longitude: number): string {
  const p = new URLSearchParams({
    latitude: latitude.toFixed(3),
    longitude: longitude.toFixed(3),
    current: HOURLY.filter((k) => k !== 'precipitation_probability').join(','),
    hourly: HOURLY.join(','),
    daily: 'weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,rain_sum,snowfall_sum,sunrise,sunset,daylight_duration',
    timezone: 'auto',
    forecast_days: '3',
    wind_speed_unit: 'kmh',
  });
  return `https://api.open-meteo.com/v1/forecast?${p.toString()}`;
}

const r = (n: number | undefined) => Math.round(n ?? 0);

function hourSlot(h: Hourly, i: number): WxSlot {
  return {
    tempC: r(h.temperature_2m[i]),
    feelsC: r(h.apparent_temperature[i]),
    code: h.weather_code[i] ?? 0,
    isDay: h.is_day[i] === 1,
    humidity: r(h.relative_humidity_2m[i]),
    rainChance: r(h.precipitation_probability[i]),
    uv: Math.round((h.uv_index[i] ?? 0) * 10) / 10,
    cloud: r(h.cloud_cover[i]),
    windKph: Math.round((h.wind_speed_10m[i] ?? 0) * 10) / 10,
    windDeg: r(h.wind_direction_10m[i]),
    gustKph: Math.round((h.wind_gusts_10m[i] ?? 0) * 10) / 10,
  };
}

/** Parses an Open-Meteo forecast into the fields above. Throws if the shape is not what we expect. */
export function parseWeather(json: OpenMeteo, locationName: string, now = new Date()): DidiWeather {
  const { current: c, hourly: h, daily: d } = json;
  if (!c || !h || !d || !d.time.length) throw new Error('Unexpected weather response');
  const at = (t: string) => new Date(t).getTime();
  let nowIdx = 0;
  h.time.forEach((t, i) => {
    if (at(t) <= now.getTime()) nowIdx = i;
  });
  const current: WxSlot = {
    ...hourSlot(h, nowIdx),
    tempC: r(c.temperature_2m),
    feelsC: r(c.apparent_temperature),
    code: c.weather_code ?? 0,
    isDay: c.is_day === 1,
    humidity: r(c.relative_humidity_2m),
    uv: Math.round((c.uv_index ?? 0) * 10) / 10,
    cloud: r(c.cloud_cover),
    windKph: Math.round((c.wind_speed_10m ?? 0) * 10) / 10,
    windDeg: r(c.wind_direction_10m),
    gustKph: Math.round((c.wind_gusts_10m ?? 0) * 10) / 10,
  };
  const pick = (from: number, to: number, better: (a: number, b: number) => boolean) => {
    let best = -1;
    h.time.forEach((t, i) => {
      const x = at(t);
      if (x >= from && x < to && (best < 0 || better(h.temperature_2m[i], h.temperature_2m[best]))) best = i;
    });
    return best;
  };
  const rise0 = at(d.sunrise[0]);
  const set0 = at(d.sunset[0]);
  const rise1 = d.sunrise[1] ? at(d.sunrise[1]) : set0 + 12 * 3_600_000;
  const dayIdx = pick(rise0, set0, (a, b) => a > b);
  const nightIdx = pick(set0, rise1, (a, b) => a < b);
  return {
    locationName,
    updatedAt: now.toISOString(),
    isDayNow: current.isDay,
    day: current.isDay || dayIdx < 0 ? current : hourSlot(h, dayIdx),
    night: !current.isDay || nightIdx < 0 ? current : hourSlot(h, nightIdx),
    forecast: d.time.slice(0, 3).map((date, i) => ({
      date,
      code: d.weather_code[i],
      minC: r(d.temperature_2m_min[i]),
      maxC: r(d.temperature_2m_max[i]),
      rainChance: r(d.precipitation_probability_max[i]),
    })),
    sun: { rise: d.sunrise[0], set: d.sunset[0], lengthMin: Math.round((d.daylight_duration[0] ?? 0) / 60) },
    precip: { rainMm: Math.round((d.rain_sum[0] ?? 0) * 10) / 10, snowCm: Math.round((d.snowfall_sum[0] ?? 0) * 10) / 10 },
  };
}

/** WeatherAPI-style condition text: "Sunny" by day, "Clear" at night. */
export function wxCondition(code: number, isDay: boolean): string {
  if (code === 0) return isDay ? 'Sunny' : 'Clear';
  if (code === 1) return isDay ? 'Mostly sunny' : 'Mostly clear';
  return conditionLabel(code);
}

/** UV index band (WHO): Low, Moderate, High, Very high, Extreme. */
export function uvBand(uv: number): string {
  if (uv < 3) return 'Low';
  if (uv < 6) return 'Moderate';
  if (uv < 8) return 'High';
  if (uv < 11) return 'Very high';
  return 'Extreme';
}

const POINTS = ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW'];
/** 306 → "306° NW" */
export const compass = (deg: number) => `${deg}° ${POINTS[Math.round((((deg % 360) + 360) % 360) / 22.5) % 16]}`;

/** 621 → "10h 21m" */
export const dayLength = (min: number) => `${Math.floor(min / 60)}h ${min % 60}m`;

/** "2026-12-14T07:04" → "7:04 AM" */
export function clockTime(iso: string): string {
  const [hh, mm] = iso.slice(11, 16).split(':').map(Number);
  return `${hh % 12 || 12}:${String(mm).padStart(2, '0')} ${hh < 12 ? 'AM' : 'PM'}`;
}

/** "2026-12-14" → "14/12" */
export const dayMonth = (iso: string) => `${iso.slice(8, 10)}/${iso.slice(5, 7)}`;
