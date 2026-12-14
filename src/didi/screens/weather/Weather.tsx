import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronDown, CloudRain, Droplet, Droplets, MapPin, RefreshCw, Snowflake, Sun } from 'lucide-react';
import { Toggle } from '@/d3/ui/Controls';
import { WeatherGlyph } from '@/d3/screens/home/Weather';
import { weekdayShort } from '@/lib/format';
import { Screen } from '../../layout/Screen';
import { Button } from '../../ui/Button';
import { EmptyState, Skel } from '../../ui/Blocks';
import { WxIcon } from '../../ui/WxIcon';
import { useWeather, refreshWeather } from '../../data/useWeather';
import { clockTime, compass, dayMonth, dayLength, uvBand, wxCondition, WX_SOURCE, type DidiWeather } from '../../data/weather';
import s from './Weather.module.css';

const dayName = (iso: string, i: number) => (i === 0 ? 'Today' : weekdayShort(`${iso}T12:00`));

/**
 * Weather details. Shows exactly the data the weather service returns:
 * day and night conditions, a 3-day forecast, sun hours and precipitation.
 */
export default function Weather() {
  const weather = useWeather();
  return (
    <Screen title="Weather details" backTo="/home">
      {!weather ? (
        <div className={s.page} aria-busy="true" aria-label="Loading weather">
          <Skel h={300} r="var(--r-xl)" />
          <Skel h={200} r="var(--r-xl)" />
          <Skel h={90} r="var(--r-xl)" />
        </div>
      ) : weather === 'unavailable' ? (
        <EmptyState animation="search" title="Weather isn’t available right now" body="Check your internet connection and try again." action={<Button variant="secondary" icon={<RefreshCw aria-hidden />} onClick={refreshWeather}>Try again</Button>} />
      ) : (
        <WeatherBody weather={weather} />
      )}
    </Screen>
  );
}

function WeatherBody({ weather }: { weather: DidiWeather }) {
  const [part, setPart] = useState<'day' | 'night'>(weather.isDayNow ? 'day' : 'night');
  const [more, setMore] = useState(false);
  const x = weather[part];
  const details = [
    { label: 'Real feel', value: `${x.feelsC} °C` },
    { label: 'UV index', value: `${Math.round(x.uv)} (${uvBand(x.uv)})` },
    { label: 'Cloud cover', value: `${x.cloud}%` },
    { label: 'Wind speed', value: `${x.windKph} km/h` },
    { label: 'Wind direction', value: compass(x.windDeg) },
    { label: 'Wind gusts', value: `${x.gustKph} km/h` },
    { label: 'Wind gusts direction', value: compass(x.windDeg) },
  ];
  return (
    <div className={s.page}>
      <h2 className={s.h}>Today’s weather</h2>
      <section className={s.hero} aria-label="Today’s weather">
        <div className={s.toggle}>
          <Toggle
            label="Day or night"
            value={part}
            onChange={setPart}
            options={[
              { value: 'day', label: 'Day' },
              { value: 'night', label: 'Night' },
            ]}
          />
        </div>
        <div className={s.now}>
          <p className={s.place}>
            <MapPin aria-hidden /> {weather.locationName}
          </p>
          <p className={s.temp}>
            {x.tempC}
            <span> °C</span>
          </p>
          <p className={s.cond}>{wxCondition(x.code, x.isDay)}</p>
          <p className={s.feel}>Real feel {x.feelsC} °C</p>
          <WxIcon code={x.code} isDay={x.isDay} className={s.icon} />
          <p className={s.source}>Powered by {WX_SOURCE}</p>
        </div>
        <div className={s.tiles}>
          <div className={s.tile}>
            <span>
              <Droplets aria-hidden /> Humidity
            </span>
            <strong>{x.humidity}%</strong>
          </div>
          <div className={s.tile}>
            <span>
              <CloudRain aria-hidden /> Rain probability
            </span>
            <strong>{x.rainChance}%</strong>
          </div>
        </div>
        <AnimatePresence initial={false}>
          {more && (
            <motion.dl className={s.list} initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.32, ease: [0.16, 1, 0.3, 1] }}>
              {details.map((d) => (
                <div key={d.label}>
                  <dt>{d.label}</dt>
                  <dd>{d.value}</dd>
                </div>
              ))}
            </motion.dl>
          )}
        </AnimatePresence>
        <button type="button" className={s.more} aria-expanded={more} onClick={() => setMore((m) => !m)}>
          {more ? 'View less' : 'More details'}
          <ChevronDown aria-hidden style={{ transform: more ? 'rotate(180deg)' : undefined }} />
        </button>
      </section>

      <section className={s.block} aria-labelledby="wx-3d">
        <h2 id="wx-3d" className={s.h}>3-day forecast</h2>
        <ul className={s.days}>
          {weather.forecast.map((d, i) => (
            <li key={d.date} className={s.day}>
              <span className={s.dayName}>
                {dayName(d.date, i)} <small>{dayMonth(d.date)}</small>
              </span>
              <span className={s.dayRain} aria-label={`Rain probability ${d.rainChance}%`}>
                <Droplet aria-hidden /> {d.rainChance}%
              </span>
              <WeatherGlyph code={d.code} className={s.dayIcon} />
              <span className={s.dayTemps} aria-label={`Low ${d.minC}°, high ${d.maxC}°`}>
                <span>{d.minC}°</span> {d.maxC}°
              </span>
            </li>
          ))}
        </ul>
      </section>

      <section className={s.block} aria-labelledby="wx-sun">
        <h2 id="wx-sun" className={s.h}>Sun hours</h2>
        <div className={s.pair}>
          <div className={s.sunLen}>
            <Sun aria-hidden /> <strong>{dayLength(weather.sun.lengthMin)}</strong>
          </div>
          <dl className={s.sunTimes}>
            <div>
              <dt>Rise</dt>
              <dd>{clockTime(weather.sun.rise)}</dd>
            </div>
            <div>
              <dt>Set</dt>
              <dd>{clockTime(weather.sun.set)}</dd>
            </div>
          </dl>
        </div>
      </section>

      <section className={s.block} aria-labelledby="wx-pr">
        <h2 id="wx-pr" className={s.h}>Precipitation</h2>
        <div className={`${s.pair} ${s.precip}`}>
          <div>
            <Droplet aria-hidden />
            <span>Rain</span>
            <strong>{weather.precip.rainMm} mm</strong>
          </div>
          <div>
            <Snowflake aria-hidden />
            <span>Snow</span>
            <strong>{weather.precip.snowCm} cm</strong>
          </div>
        </div>
      </section>
    </div>
  );
}
