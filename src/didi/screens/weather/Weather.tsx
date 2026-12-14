import { useNavigate, useParams } from 'react-router-dom';
import { RefreshCw } from 'lucide-react';
import { Screen, PageTitle } from '../../layout/Screen';
import { Button } from '../../ui/Button';
import { EmptyState, Skel } from '../../ui/Blocks';
import { to } from '../../paths';
import { useWeather, refreshWeather } from '../../data/useWeather';
import { credit, DayView, Forecast3 } from '../../weather/WeatherUI';
import { wxT as t } from '../../weather/strings';
import s from '../../weather/Weather.module.css';

/**
 * One forecast day on its own page (the Farmer App's weather day page):
 * Day / Night readings, More details, the 3-day forecast, sun hours and
 * precipitation. /weather is today; /weather/:date is that day.
 */
export default function WeatherDay() {
  const { date } = useParams();
  const nav = useNavigate();
  const w = useWeather();
  const live = w && w !== 'unavailable' ? w : undefined;
  const idx = live ? (date ? live.daily.findIndex((d) => d.date === date) : 0) : -1;
  const day = live && idx >= 0 ? live.daily[idx] : undefined;
  const title = day ? (idx === 0 ? t.wx.today : t.weekday(day.date, 'long')) : t.wx.title;
  return (
    <Screen title={title} backTo="/home">
      <PageTitle kicker={day ? `${t.wx.title} · ${day.date.slice(8, 10)}/${day.date.slice(5, 7)}` : t.wx.title} title={title} />
      <div className={`fj3-gutter ${s.sheet}`} lang={t.contentLang} style={{ paddingBottom: 32 }}>
        {!w && <Skel h={420} r="var(--r-xl)" />}
        {live && day && (
          <>
            <DayView
              key={day.date}
              weather={live}
              idx={idx}
              t={t}
              after={<Forecast3 weather={live} t={t} current={idx} onOpenDay={(d) => d !== day.date && nav(to(`/weather/${d}`), { replace: true })} />}
            />
            <p className={s.sourceRow}>{credit(live, t)}</p>
          </>
        )}
        {w && (!live || !day) && (
          <EmptyState title={t.weatherUnavailable} body={t.weatherUnavailableBody} action={<Button variant="secondary" icon={<RefreshCw aria-hidden />} onClick={refreshWeather}>{t.tryAgain}</Button>} />
        )}
      </div>
    </Screen>
  );
}
