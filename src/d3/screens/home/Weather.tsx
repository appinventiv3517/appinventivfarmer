import { AlertTriangle, CheckCircle2, ChevronDown, CloudOff, Cloud, CloudDrizzle, CloudFog, CloudLightning, CloudRain, CloudSnow, CloudSun, Droplets, Eye, Info, MapPin, Moon, RefreshCw, Snowflake, Sun, Sunrise, Sunset, Umbrella } from 'lucide-react';
import { useState } from 'react';
import { motion } from 'framer-motion';
import type { Weather, WeatherReading } from '@/types';
import { compass, conditionIcon, daylightMinutes, sprayKind, uvLevel, type ConditionIcon, type SprayKind } from '@/lib/weather';
import { sprayText, type HomeT } from '@/i18n/home';
import { Sheet } from '../../ui/Sheet';
import { Button } from '../../ui/Button';
import { Note, Skel } from '../../ui/Blocks';
import s from './Weather.module.css';
import { TAP } from '../../motion/tokens';

const ICONS: Record<ConditionIcon | 'snow' | 'moon', typeof Sun> = { snow: CloudSnow, moon: Moon, sun: Sun, 'cloud-sun': CloudSun, cloud: Cloud, fog: CloudFog, drizzle: CloudDrizzle, rain: CloudRain, storm: CloudLightning };
const TONE_ICON = { good: CheckCircle2, caution: Info, warning: AlertTriangle };
const SPRAY_TONE: Record<SprayKind, 'good' | 'caution' | 'warning'> = { good: 'good', heat: 'caution', wind: 'caution', rain: 'warning' };

function spraySummary(weather: Weather, t: HomeT) {
  const rainMax = weather.daily[0]?.rainChance ?? weather.current.rainChance;
  const kind = sprayKind(weather.current, rainMax);
  return { tone: SPRAY_TONE[kind], ...sprayText(t, kind, weather.current, rainMax) };
}

export function WeatherGlyph({ code, className, night }: { code: number; className?: string; night?: boolean }) {
  const kind = code >= 71 && code <= 77 ? 'snow' : night && code <= 1 ? 'moon' : conditionIcon(code);
  const Icon = ICONS[kind];
  return <Icon className={className} aria-hidden />;
}

/** The home "instrument panel": temperature as a large thin numeral, spray advice beside it, then rain, humidity, wind and the next days. */
export function WeatherPanel({ weather, loading, onOpen, onRetry, t }: { weather?: Weather; loading: boolean; onOpen: () => void; onRetry?: () => void; t: HomeT }) {
  // Only live weather is shown. When it can't be loaded, say so and offer a retry.
  if (!loading && weather?.source === 'sample')
    return (
      <div className={`${s.panel} ${s.unavailable}`} role="status">
        <div className={s.full}>
          <p className={s.unTitle}>
            <CloudOff aria-hidden /> {t.weatherUnavailable}
          </p>
          <p className={s.unBody}>{t.weatherUnavailableBody}</p>
          {onRetry && (
            <Button size="sm" variant="secondary" icon={<RefreshCw aria-hidden />} onClick={onRetry}>
              {t.tryAgain}
            </Button>
          )}
        </div>
      </div>
    );
  if (loading || !weather)
    return (
      <div className={s.panel} aria-busy="true" aria-label={t.loadingWeather}>
        <div className={s.left}>
          <Skel w={90} h={12} night />
          <Skel w={110} h={64} night style={{ marginTop: 14 }} />
        </div>
        <div className={s.right}>
          <Skel h={80} night r="var(--r-md)" />
        </div>
        <div className={s.full}>
          <Skel h={44} night r="var(--r-md)" />
        </div>
      </div>
    );
  const spray = spraySummary(weather, t);
  const ToneIcon = TONE_ICON[spray.tone];
  const cond = condName(weather.current, t);
  return (
    <motion.button type="button" whileTap={TAP} className={s.panel} onClick={onOpen} aria-label={t.weatherA11y(weather.current.tempC, cond, spray.title)}>
      <span className={s.left}>
        <span className={s.loc}>
          <MapPin aria-hidden /> {weather.locationName}
        </span>
        <span className={s.temp}>
          {weather.current.tempC}
          <span className={s.deg}>°</span>
        </span>
        <span className={s.cond}>
          <WeatherGlyph code={weather.current.code} className={s.condIcon} />
          {cond}
        </span>
        <span className={s.hilo}>
          {t.wx.realFeel} {weather.current.feelsLikeC}°
        </span>
      </span>
      <span className={s.right}>
        <span className={`${s.advice} ${s[`adv_${spray.tone}`]}`}>
          <span className={s.adviceKicker}>
            <ToneIcon aria-hidden /> {t.sprayKicker}
          </span>
          <strong>{spray.title}</strong>
          <span>{spray.text}</span>
        </span>
      </span>
      <span className={`${s.full} ${s.metrics}`} aria-hidden>
        <span>
          <Droplets />
          <small>{t.wx.humidity}</small>
          <b>{weather.current.humidity}%</b>
        </span>
        <span>
          <Eye />
          <small>{t.wx.visibility}</small>
          <b>{weather.current.visibilityKm != null ? `${weather.current.visibilityKm} km` : '—'}</b>
        </span>
        <span>
          <Sun />
          <small>{t.wx.uvIndex}</small>
          <b>{weather.current.uv != null ? `${weather.current.uv} ${t.wx.uv[uvLevel(weather.current.uv)]}` : '—'}</b>
        </span>
        <span>
          <Umbrella />
          <small>{t.wx.rainProbability}</small>
          <b>{weather.current.rainChance}%</b>
        </span>
      </span>
      <span className={s.source}>{t.wx.poweredBy(weather.provider ?? 'WeatherAPI.com')}</span>
    </motion.button>
  );
}

function Tile({ icon, label, value, sub: subText }: { icon: React.ReactNode; label: string; value: string; sub?: string }) {
  return (
    <div className={s.tile}>
      <dt>
        {icon}
        {label}
      </dt>
      <dd>
        {value}
        {subText && <small>{subText}</small>}
      </dd>
    </div>
  );
}

function fmtTime(hhmm: string, t: HomeT) {
  const [h, m] = hhmm.split(':').map(Number);
  const d = new Date();
  d.setHours(h, m, 0, 0);
  return new Intl.DateTimeFormat(t.locale, { hour: 'numeric', minute: '2-digit', numberingSystem: 'latn' } as Intl.DateTimeFormatOptions).format(d);
}

/** In English, the provider's own words ("Sunny"); in other languages, our translation of the condition. */
function condName(r: WeatherReading, t: HomeT) {
  return t.contentLang === 'en' && r.conditionText ? r.conditionText : t.condition(r.code);
}

/** Weather details: exactly what WeatherAPI.com returns — today (day or night), 3 days, sun hours and precipitation. */
export function WeatherSheet({ open, onClose, weather, t, tokens }: { open: boolean; onClose: () => void; weather?: Weather; onRetry: () => void; t: HomeT; tokens: string }) {
  const [mode, setMode] = useState<'day' | 'night'>('day');
  const [more, setMore] = useState(false);
  if (!weather || weather.source !== 'live') return <Sheet open={open} onClose={onClose} title={t.wx.title} />;
  const w = t.wx;
  const r: WeatherReading = mode === 'night' && weather.night ? weather.night : weather.current;
  const isNight = mode === 'night' && !!weather.night;
  const spray = spraySummary(weather, t);
  const today = weather.daily[0];
  const dir = r.windDir ?? (r.windDeg != null ? compass(r.windDeg) : undefined);
  const dirText = r.windDeg != null ? `${Math.round(r.windDeg)}° ${dir ?? ''}`.trim() : dir ?? '—';
  const sunMin = today?.sunrise && today.sunset ? daylightMinutes(today.sunrise, today.sunset) : null;
  const rows = [
    { label: w.realFeel, value: `${r.feelsLikeC} °C` },
    { label: w.humidity, value: `${r.humidity}%` },
    { label: w.dewPoint, value: r.dewPointC != null ? `${r.dewPointC} °C` : '—' },
    { label: w.cloudCover, value: r.cloud != null ? `${r.cloud}%` : '—' },
    { label: w.uvIndex, value: r.uv != null ? `${r.uv} (${w.uv[uvLevel(r.uv)]})` : '—' },
    { label: w.windSpeed, value: t.kph(r.windKph) },
    { label: w.windDirection, value: dirText },
    { label: w.windGusts, value: r.gustKph != null ? t.kph(r.gustKph) : '—' },
    { label: w.gustsDirection, value: dirText },
  ];
  return (
    <Sheet open={open} onClose={onClose} kicker={`${t.live} · ${t.updated(t.ago(weather.updatedAt))}`} title={w.title}>
      <div className={`${s.sheet} ${tokens}`} lang={t.contentLang}>
        <section className={s.todayCard} aria-label={w.today}>
          <div className={s.todayHead}>
            <h3 className={s.h3}>{w.today}</h3>
            {weather.night && (
              <div className={s.dn} role="group" aria-label={w.today}>
                <button type="button" aria-pressed={mode === 'day'} onClick={() => setMode('day')}>
                  <Sun aria-hidden /> {w.day}
                </button>
                <button type="button" aria-pressed={mode === 'night'} onClick={() => setMode('night')}>
                  <Moon aria-hidden /> {w.night}
                </button>
              </div>
            )}
          </div>
          <p className={s.todayLoc}>
            <MapPin aria-hidden /> {weather.locationName}
          </p>
          <div className={s.now}>
            <span className={s.nowTemp}>
              {r.tempC}
              <span className={s.deg}>°C</span>
            </span>
            <WeatherGlyph code={r.code} night={isNight} className={s.nowIcon} />
          </div>
          <p className={s.nowCond}>{condName(r, t)}</p>
          <p className={s.nowFeel}>
            {w.realFeel} {r.feelsLikeC} °C
          </p>
          <dl className={s.tiles}>
            <Tile icon={<Droplets aria-hidden />} label={w.humidity} value={`${r.humidity}%`} />
            <Tile icon={<Eye aria-hidden />} label={w.visibility} value={r.visibilityKm != null ? `${r.visibilityKm} km` : '—'} />
            <Tile icon={<Sun aria-hidden />} label={w.uvIndex} value={r.uv != null ? String(r.uv) : '—'} sub={r.uv != null ? w.uv[uvLevel(r.uv)] : undefined} />
            <Tile icon={<Umbrella aria-hidden />} label={w.rainProbability} value={`${r.rainChance}%`} />
          </dl>
          {more && (
            <dl className={s.details}>
              {rows.map((x) => (
                <div key={x.label}>
                  <dt>{x.label}</dt>
                  <dd>{x.value}</dd>
                </div>
              ))}
            </dl>
          )}
          <button type="button" className={s.moreBtn} aria-expanded={more} onClick={() => setMore(!more)}>
            {more ? w.viewLess : w.moreDetails} <ChevronDown aria-hidden className={more ? s.flip : ''} />
          </button>
        </section>

        <Note tone={spray.tone === 'good' ? 'success' : spray.tone === 'caution' ? 'info' : 'warning'} title={spray.title}>
          {spray.text}
        </Note>

        <section>
          <h3 className={s.h3}>{w.forecast3}</h3>
          <ul className={s.days3}>
            {weather.daily.slice(0, 3).map((d, i) => (
              <li key={d.date}>
                <span className={s.d3Name}>
                  <strong>{i === 0 ? w.todayShort : t.weekday(d.date, 'short')}</strong>
                  <small>{`${d.date.slice(8, 10)}/${d.date.slice(5, 7)}`}</small>
                </span>
                <span className={s.d3Rain}>
                  <Droplets aria-hidden /> {d.rainChance}%
                </span>
                <WeatherGlyph code={d.code} className={s.d3Icon} />
                <span className={s.d3Temps}>
                  <span>{d.minC}°</span>
                  <strong>{d.maxC}°</strong>
                </span>
                <span className="sr-only">{t.dayA11y(t.weekday(d.date, 'long'), t.condition(d.code), d.minC, d.maxC, d.rainChance)}</span>
              </li>
            ))}
          </ul>
        </section>

        {today?.sunrise && today.sunset && (
          <section>
            <h3 className={s.h3}>{w.sunHours}</h3>
            <div className={s.sun}>
              <span className={s.sunTotal}>
                <Sun aria-hidden /> {sunMin != null ? w.hm(Math.floor(sunMin / 60), sunMin % 60) : '—'}
              </span>
              <span className={s.sunTimes}>
                <span>
                  <Sunrise aria-hidden /> {w.sunrise}: <strong>{fmtTime(today.sunrise, t)}</strong>
                </span>
                <span>
                  <Sunset aria-hidden /> {w.sunset}: <strong>{fmtTime(today.sunset, t)}</strong>
                </span>
              </span>
            </div>
          </section>
        )}

        {today && (
          <section>
            <h3 className={s.h3}>{w.precipitation}</h3>
            <div className={s.precip}>
              <span>
                <CloudRain aria-hidden />
                <small>{w.rain}</small>
                <strong>{today.rainMm ?? 0} mm</strong>
              </span>
              <span>
                <Snowflake aria-hidden />
                <small>{w.snow}</small>
                <strong>{today.snowCm ?? 0} cm</strong>
              </span>
            </div>
          </section>
        )}

        <p className={s.sourceRow}>{w.poweredBy(weather.provider ?? 'WeatherAPI.com')}</p>
      </div>
    </Sheet>
  );
}
