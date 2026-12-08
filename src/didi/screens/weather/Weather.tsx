import { motion } from 'framer-motion';
import { CloudRain, Droplets, MapPin, RefreshCw, ThermometerSun, Wind } from 'lucide-react';
import { conditionLabel, sprayAdvisory } from '@/lib/weather';
import { formatRelative, weekdayShort } from '@/lib/format';
import { WeatherGlyph } from '@/d3/screens/home/Weather';
import w from '@/d3/screens/home/Weather.module.css';
import { Screen, PageTitle } from '../../layout/Screen';
import { Button } from '../../ui/Button';
import { Note, Skel } from '../../ui/Blocks';
import { useWeather, refreshWeather } from '../../data/useWeather';
import s from './Weather.module.css';

/** 13:00 → 1 PM */
const hourLabel = (iso: string) => {
  const h = new Date(iso).getHours();
  return `${h % 12 || 12} ${h < 12 ? 'AM' : 'PM'}`;
};
const dayLabel = (iso: string, i: number) => (i === 0 ? 'Today' : i === 1 ? 'Tmrw' : weekdayShort(`${iso}T12:00`));

/** Weather in the Didi's area: now, the advice to share with farmers, the next hours and the week. Same layout as the Farmer App's weather. */
export default function Weather() {
  const weather = useWeather();
  return (
    <Screen title="Weather" backTo="/home">
      <PageTitle kicker="Weather in your area" title="Weather" />
      {!weather ? (
        <div className={s.page} aria-busy="true" aria-label="Loading weather">
          <Skel h={120} r="var(--r-xl)" />
          <Skel h={80} r="var(--r-lg)" />
          <Skel h={260} r="var(--r-xl)" />
        </div>
      ) : (
        <WeatherBody weather={weather} />
      )}
    </Screen>
  );
}

function WeatherBody({ weather }: { weather: NonNullable<ReturnType<typeof useWeather>> }) {
  const rainMax = Math.max(0, ...weather.hourly.map((h) => h.rainChance));
  const tip = sprayAdvisory(weather.current, rainMax);
  const max = Math.max(...weather.daily.map((d) => d.maxC));
  const min = Math.min(...weather.daily.map((d) => d.minC));
  return (
    <div className={`${s.page} ${w.sheet}`}>
      <div className={s.card}>
        <p className={s.place}>
          <MapPin aria-hidden /> {weather.locationName}
          <span>{weather.source === 'live' ? `Live · updated ${formatRelative(weather.updatedAt).toLowerCase()}` : 'Sample forecast'}</span>
        </p>
        <div className={w.now}>
          <span className={w.nowTemp}>
            {Math.round(weather.current.tempC)}
            <span className={w.deg}>°</span>
          </span>
          <div>
            <WeatherGlyph code={weather.current.code} className={w.nowIcon} />
            <p className={w.nowCond}>{conditionLabel(weather.current.code)}</p>
          </div>
        </div>
        <dl className={w.stats}>
          {[
            { icon: <ThermometerSun aria-hidden />, label: 'Feels like', value: `${Math.round(weather.current.feelsLikeC)}°` },
            { icon: <Droplets aria-hidden />, label: 'Humidity', value: `${weather.current.humidity}%` },
            { icon: <Wind aria-hidden />, label: 'Wind', value: `${Math.round(weather.current.windKph)} km/h` },
            { icon: <CloudRain aria-hidden />, label: 'Rain', value: `${weather.current.rainChance}%` },
          ].map((x) => (
            <div key={x.label} className={w.stat}>
              <dt>
                {x.icon}
                {x.label}
              </dt>
              <dd>{x.value}</dd>
            </div>
          ))}
        </dl>
      </div>

      <Note tone={tip.tone === 'good' ? 'success' : tip.tone === 'caution' ? 'info' : 'warning'} title={`Tip for your farmers · ${tip.title}`}>
        {tip.text}
      </Note>

      <section className={s.card}>
        <h2 className={w.h3}>Next 12 hours</h2>
        <div className={`${w.hourRail} ${s.rail}`}>
          {weather.hourly.map((h, i) => (
            <div key={h.time} className={w.hourCell}>
              <span>{i === 0 ? 'Now' : hourLabel(h.time)}</span>
              <WeatherGlyph code={h.code} className={w.hourIcon} />
              <strong>{Math.round(h.tempC)}°</strong>
              <span className={w.rain}>{h.rainChance}%</span>
            </div>
          ))}
        </div>
      </section>

      <section className={s.card}>
        <h2 className={w.h3}>Next 7 days</h2>
        <ul className={w.days}>
          {weather.daily.map((d, i) => {
            const left = ((d.minC - min) / Math.max(1, max - min)) * 100;
            const width = ((d.maxC - d.minC) / Math.max(1, max - min)) * 100;
            return (
              <li key={d.date} className={w.day}>
                <span className={w.dayName}>{dayLabel(d.date, i)}</span>
                <WeatherGlyph code={d.code} className={w.dayIcon} />
                <span className={w.dayRain}>{d.rainChance >= 20 ? `${d.rainChance}%` : ''}</span>
                <span className={w.dayMin}>{Math.round(d.minC)}°</span>
                <span className={w.range} aria-hidden>
                  <motion.span initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} transition={{ delay: 0.2 + i * 0.05, duration: 0.6, ease: [0.16, 1, 0.3, 1] }} style={{ left: `${left}%`, width: `${Math.max(width, 8)}%` }} />
                </span>
                <span className={w.dayMax}>{Math.round(d.maxC)}°</span>
              </li>
            );
          })}
        </ul>
      </section>

      {weather.source === 'sample' ? (
        <div className={s.source}>
          <p>Live weather couldn’t be reached, so this is a sample forecast.</p>
          <Button variant="secondary" size="sm" icon={<RefreshCw aria-hidden />} onClick={refreshWeather}>
            Try again
          </Button>
        </div>
      ) : (
        <p className={s.source}>Forecast from Open-Meteo.</p>
      )}
    </div>
  );
}
