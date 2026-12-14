import { addDays, startOfDay, toISODate } from '@/lib/dates';

/*
 * Weather for the Kisani Partner app — the same model as the Kisani Urjaa
 * Farmer App (Ver 3): exactly the fields WeatherAPI.com returns. Today (now and
 * tonight), a 3-day forecast with each day's midday and 9 PM readings, sun
 * hours and precipitation.
 */

/** One reading: now, or tonight. Field names follow what WeatherAPI.com returns. */
export interface WeatherReading {
  tempC: number;
  feelsLikeC: number;
  code: number;
  /** The provider's own words for the condition, e.g. "Sunny". */
  conditionText?: string;
  humidity: number;
  windKph: number;
  rainChance: number;
  visibilityKm?: number;
  uv?: number;
  dewPointC?: number;
  /** Cloud cover, %. */
  cloud?: number;
  /** Wind direction in degrees, and as a compass point (e.g. "WNW"). */
  windDeg?: number;
  windDir?: string;
  gustKph?: number;
}

export interface WeatherDay {
  date: string;
  code: number;
  maxC: number;
  minC: number;
  rainChance: number;
  rainMm?: number;
  snowCm?: number;
  /** That day's midday and 9 PM readings, for the day's details. */
  dayReading?: WeatherReading;
  nightReading?: WeatherReading;
  /** Local times, HH:mm (24 h). */
  sunrise?: string;
  sunset?: string;
}

export interface Weather {
  locationName: string;
  updatedAt: string;
  /** Who supplied the forecast, for the attribution line. */
  provider: 'WeatherAPI.com' | 'Open-Meteo' | 'Sample forecast';
  current: WeatherReading;
  /** Tonight's reading (9 PM), for the Day / Night switch. */
  night?: WeatherReading;
  daily: WeatherDay[];
}

/** WMO weather codes (as used by Open-Meteo) → plain words. */
export function conditionLabel(code: number): string {
  if (code === 0) return 'Clear sky';
  if (code === 1) return 'Mostly clear';
  if (code === 2) return 'Partly cloudy';
  if (code === 3) return 'Overcast';
  if (code === 45 || code === 48) return 'Foggy';
  if (code >= 51 && code <= 57) return 'Drizzle';
  if (code >= 61 && code <= 67) return 'Rain';
  if (code >= 71 && code <= 77) return 'Snow';
  if (code >= 80 && code <= 82) return 'Rain showers';
  if (code >= 95) return 'Thunderstorm';
  return 'Cloudy';
}

export type ConditionIcon = 'sun' | 'cloud-sun' | 'cloud' | 'fog' | 'drizzle' | 'rain' | 'storm';

export function conditionIcon(code: number): ConditionIcon {
  if (code <= 1) return 'sun';
  if (code === 2) return 'cloud-sun';
  if (code === 3) return 'cloud';
  if (code === 45 || code === 48) return 'fog';
  if (code >= 51 && code <= 57) return 'drizzle';
  if (code >= 95) return 'storm';
  if (code >= 61) return 'rain';
  return 'cloud';
}

/** WeatherAPI.com UV scale. */
export function uvLevel(uv: number): 'low' | 'moderate' | 'high' | 'veryHigh' | 'extreme' {
  if (uv < 3) return 'low';
  if (uv < 6) return 'moderate';
  if (uv < 8) return 'high';
  if (uv < 11) return 'veryHigh';
  return 'extreme';
}

const POINTS = ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW'];
/** Degrees to a 16-point compass direction, as WeatherAPI.com gives it. */
export function compass(deg: number): string {
  return POINTS[Math.round((((deg % 360) + 360) % 360) / 22.5) % 16];
}

/** "06:42" + "18:03" → minutes of daylight. */
export function daylightMinutes(sunrise: string, sunset: string): number {
  const m = (t: string) => {
    const [h, mm] = t.split(':').map(Number);
    return h * 60 + mm;
  };
  return Math.max(0, m(sunset) - m(sunrise));
}

/** "06:42 AM" / "6:42 pm" / "18:03" → "HH:mm". */
export function to24h(t: string): string {
  const x = t.trim().match(/^(\d{1,2}):(\d{2})\s*(AM|PM)?$/i);
  if (!x) return t;
  let h = Number(x[1]);
  const ap = x[3]?.toUpperCase();
  if (ap === 'PM' && h < 12) h += 12;
  if (ap === 'AM' && h === 12) h = 0;
  return `${String(h).padStart(2, '0')}:${x[2]}`;
}

/* ---------- WeatherAPI.com (the Kisani Urjaa backend's source) ---------- */

/** WeatherAPI.com condition codes → the WMO codes the app's icons and labels use. */
export function weatherApiToWmo(code: number): number {
  if (code === 1000) return 0;
  if (code === 1003) return 2;
  if (code === 1006 || code === 1009) return 3;
  if (code === 1030 || code === 1135 || code === 1147) return 45;
  if ([1087, 1273, 1276, 1279, 1282].includes(code)) return 95;
  if ([1150, 1153, 1168, 1171, 1072].includes(code)) return 51;
  if ([1240, 1243, 1246].includes(code)) return 80;
  if ([1063, 1180, 1183, 1186, 1189, 1192, 1195, 1198, 1201].includes(code)) return 61;
  if ([1066, 1069, 1114, 1117, 1204, 1207, 1210, 1213, 1216, 1219, 1222, 1225, 1237, 1249, 1252, 1255, 1258, 1261, 1264].includes(code)) return 71;
  return 3;
}

interface WeatherApiReading {
  temp_c: number;
  feelslike_c: number;
  condition: { text: string; code: number };
  humidity: number;
  wind_kph: number;
  wind_degree?: number;
  wind_dir?: string;
  gust_kph?: number;
  vis_km?: number;
  uv?: number;
  cloud?: number;
  dewpoint_c?: number;
  chance_of_rain?: number;
  time?: string;
}
export interface WeatherApiResponse {
  location?: { name: string; region?: string };
  current?: WeatherApiReading;
  forecast?: {
    forecastday: {
      date: string;
      day: { maxtemp_c: number; mintemp_c: number; daily_chance_of_rain: number; totalprecip_mm?: number; totalsnow_cm?: number; condition: { text: string; code: number } };
      astro?: { sunrise: string; sunset: string };
      hour?: WeatherApiReading[];
    }[];
  };
}

function fromWeatherApi(r: WeatherApiReading, rainChance: number): WeatherReading {
  return {
    tempC: Math.round(r.temp_c),
    feelsLikeC: Math.round(r.feelslike_c),
    code: weatherApiToWmo(r.condition.code),
    conditionText: r.condition.text.trim(),
    humidity: Math.round(r.humidity),
    windKph: Math.round(r.wind_kph * 10) / 10,
    rainChance,
    visibilityKm: r.vis_km,
    uv: r.uv,
    dewPointC: r.dewpoint_c != null ? Math.round(r.dewpoint_c) : undefined,
    cloud: r.cloud,
    windDeg: r.wind_degree,
    windDir: r.wind_dir ?? (r.wind_degree != null ? compass(r.wind_degree) : undefined),
    gustKph: r.gust_kph != null ? Math.round(r.gust_kph * 10) / 10 : undefined,
  };
}

/** Parses a WeatherAPI.com forecast.json response (days=3). Throws if the shape is not what we expect. */
export function parseWeatherApi(json: WeatherApiResponse, locationName?: string, now = new Date()): Weather {
  const c = json.current;
  const days = json.forecast?.forecastday;
  if (!c || !days?.length) throw new Error('Unexpected weather response');
  const today = days[0];
  const nightHour = today.hour?.[21];
  return {
    provider: 'WeatherAPI.com',
    locationName: locationName ?? [json.location?.name, json.location?.region].filter(Boolean).join(', '),
    updatedAt: now.toISOString(),
    current: fromWeatherApi(c, today.day.daily_chance_of_rain),
    night: nightHour ? fromWeatherApi(nightHour, nightHour.chance_of_rain ?? 0) : undefined,
    daily: days.map((d) => ({
      date: d.date,
      code: weatherApiToWmo(d.day.condition.code),
      maxC: Math.round(d.day.maxtemp_c),
      minC: Math.round(d.day.mintemp_c),
      rainChance: d.day.daily_chance_of_rain,
      rainMm: d.day.totalprecip_mm,
      snowCm: d.day.totalsnow_cm,
      dayReading: d.hour?.[12] ? fromWeatherApi(d.hour[12], d.day.daily_chance_of_rain) : undefined,
      nightReading: d.hour?.[21] ? fromWeatherApi(d.hour[21], d.hour[21].chance_of_rain ?? 0) : undefined,
      sunrise: d.astro ? to24h(d.astro.sunrise) : undefined,
      sunset: d.astro ? to24h(d.astro.sunset) : undefined,
    })),
  };
}

/* ---------- Open-Meteo (free, no key: used until the backend is connected) ---------- */

interface OpenMeteoResponse {
  current?: {
    temperature_2m: number;
    apparent_temperature: number;
    relative_humidity_2m: number;
    weather_code: number;
    wind_speed_10m: number;
    precipitation_probability?: number;
    visibility?: number;
    uv_index?: number;
    dew_point_2m?: number;
    cloud_cover?: number;
    wind_direction_10m?: number;
    wind_gusts_10m?: number;
  };
  hourly?: {
    time: string[];
    temperature_2m: number[];
    weather_code: number[];
    precipitation_probability: number[];
    apparent_temperature?: number[];
    relative_humidity_2m?: number[];
    wind_speed_10m?: number[];
    visibility?: number[];
    uv_index?: number[];
    dew_point_2m?: number[];
    cloud_cover?: number[];
    wind_direction_10m?: number[];
    wind_gusts_10m?: number[];
  };
  daily?: {
    time: string[];
    weather_code: number[];
    temperature_2m_max: number[];
    temperature_2m_min: number[];
    precipitation_probability_max: number[];
    precipitation_sum?: number[];
    rain_sum?: number[];
    snowfall_sum?: number[];
    sunrise?: string[];
    sunset?: string[];
  };
}

const r1 = (n: number | undefined) => (n == null ? undefined : Math.round(n * 10) / 10);

/** Parses an Open-Meteo forecast into the same fields WeatherAPI.com gives. Throws if the shape is not what we expect. */
export function parseOpenMeteo(json: OpenMeteoResponse, locationName: string, now = new Date()): Weather {
  const c = json.current;
  const h = json.hourly;
  const d = json.daily;
  if (!c || !h || !d) throw new Error('Unexpected weather response');
  const daily: WeatherDay[] = d.time.map((date, i) => ({
    date,
    code: d.weather_code[i],
    maxC: Math.round(d.temperature_2m_max[i]),
    minC: Math.round(d.temperature_2m_min[i]),
    rainChance: d.precipitation_probability_max[i] ?? 0,
    rainMm: r1(d.rain_sum?.[i] ?? d.precipitation_sum?.[i]),
    snowCm: r1(d.snowfall_sum?.[i]),
    sunrise: d.sunrise?.[i]?.slice(11, 16),
    sunset: d.sunset?.[i]?.slice(11, 16),
  }));
  const current: WeatherReading = {
    tempC: Math.round(c.temperature_2m),
    feelsLikeC: Math.round(c.apparent_temperature),
    code: c.weather_code,
    humidity: Math.round(c.relative_humidity_2m),
    windKph: r1(c.wind_speed_10m)!,
    rainChance: d.precipitation_probability_max[0] ?? c.precipitation_probability ?? 0,
    visibilityKm: c.visibility != null ? Math.round(c.visibility / 100) / 10 : undefined,
    uv: r1(c.uv_index),
    dewPointC: c.dew_point_2m != null ? Math.round(c.dew_point_2m) : undefined,
    cloud: c.cloud_cover,
    windDeg: c.wind_direction_10m,
    windDir: c.wind_direction_10m != null ? compass(c.wind_direction_10m) : undefined,
    gustKph: r1(c.wind_gusts_10m),
  };
  const hourAt = (date: string, hh: string) => h.time.findIndex((t) => t.startsWith(date) && t.slice(11, 13) === hh);
  const readingAt = (ni: number, rainChance?: number): WeatherReading | undefined => {
    const at = <T,>(arr: T[] | undefined) => (ni >= 0 ? arr?.[ni] : undefined);
    return ni >= 0
      ? {
          tempC: Math.round(h.temperature_2m[ni]),
          feelsLikeC: Math.round(at(h.apparent_temperature) ?? h.temperature_2m[ni]),
          code: h.weather_code[ni],
          humidity: Math.round(at(h.relative_humidity_2m) ?? current.humidity),
          windKph: r1(at(h.wind_speed_10m)) ?? current.windKph,
          rainChance: rainChance ?? h.precipitation_probability[ni] ?? 0,
          visibilityKm: at(h.visibility) != null ? Math.round(at(h.visibility)! / 100) / 10 : undefined,
          uv: r1(at(h.uv_index)),
          dewPointC: at(h.dew_point_2m) != null ? Math.round(at(h.dew_point_2m)!) : undefined,
          cloud: at(h.cloud_cover),
          windDeg: at(h.wind_direction_10m),
          windDir: at(h.wind_direction_10m) != null ? compass(at(h.wind_direction_10m)!) : undefined,
          gustKph: r1(at(h.wind_gusts_10m)),
        }
      : undefined;
  };
  // Tonight: today's 9 PM hour. Other days: midday and 9 PM.
  daily.forEach((day) => {
    day.dayReading = readingAt(hourAt(day.date, '12'), day.rainChance);
    day.nightReading = readingAt(hourAt(day.date, '21'));
  });
  return {
    provider: 'Open-Meteo',
    locationName,
    updatedAt: now.toISOString(),
    current,
    night: readingAt(hourAt(d.time[0], '21')),
    daily,
  };
}

export function openMeteoUrl(latitude: number, longitude: number): string {
  const reading = 'temperature_2m,apparent_temperature,relative_humidity_2m,weather_code,wind_speed_10m,visibility,uv_index,dew_point_2m,cloud_cover,wind_direction_10m,wind_gusts_10m';
  const p = new URLSearchParams({
    latitude: latitude.toFixed(3),
    longitude: longitude.toFixed(3),
    current: `${reading},precipitation_probability`,
    hourly: `${reading},precipitation_probability`,
    daily: 'weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,precipitation_sum,rain_sum,snowfall_sum,sunrise,sunset',
    timezone: 'auto',
    forecast_days: '3',
    wind_speed_unit: 'kmh',
  });
  return `https://api.open-meteo.com/v1/forecast?${p.toString()}`;
}

/**
 * The shareable preview's stand-in when no weather service can be reached,
 * with the same values as the Farmer App's preview. Labelled "Sample forecast".
 */
export function previewWeather(locationName: string, now = new Date()): Weather {
  const today = startOfDay(now);
  const read = (x: Partial<WeatherReading>): WeatherReading => ({ tempC: 20, feelsLikeC: 16, code: 0, conditionText: 'Sunny', humidity: 36, windKph: 15.5, rainChance: 5, visibilityKm: 10, uv: 3.4, dewPointC: 4, cloud: 0, windDeg: 306, windDir: 'NW', gustKph: 27.4, ...x });
  const night = (x: Partial<WeatherReading>) => read({ tempC: 11, feelsLikeC: 9, code: 0, conditionText: 'Clear', humidity: 58, rainChance: 6, uv: 0, windKph: 11.2, windDeg: 310, gustKph: 23.1, ...x });
  const days: [number, number, number, number, string, string, Partial<WeatherReading>][] = [
    [0, 20, 11, 5, '07:04', '17:25', {}],
    [2, 21, 10, 4, '07:05', '17:25', { tempC: 21, code: 2, conditionText: 'Partly cloudy', humidity: 40, cloud: 30, uv: 3.6, rainChance: 4 }],
    [3, 21, 10, 4, '07:05', '17:26', { tempC: 21, code: 3, conditionText: 'Cloudy', humidity: 44, cloud: 70, uv: 2.8, visibilityKm: 9, rainChance: 4 }],
  ];
  return {
    provider: 'Sample forecast',
    locationName,
    updatedAt: now.toISOString(),
    current: read({}),
    night: night({}),
    daily: days.map(([code, maxC, minC, rainChance, sunrise, sunset, x], i) => ({
      date: toISODate(addDays(today, i)),
      code,
      maxC,
      minC,
      rainChance,
      rainMm: 0,
      snowCm: 0,
      sunrise,
      sunset,
      dayReading: read(x),
      nightReading: night({ tempC: minC + 1, rainChance: rainChance + 2 }),
    })),
  };
}
