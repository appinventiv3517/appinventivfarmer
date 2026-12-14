import { useParams } from 'react-router-dom';
import { CloudOff } from 'lucide-react';
import { api } from '@/services/api';
import { useQuery } from '@/services/query';
import { useHomeT } from '@/i18n/home';
import { Screen, PageTitle } from '../../layout/Screen';
import { EmptyState, Skel } from '../../ui/Blocks';
import { Button } from '../../ui/Button';
import { useNav } from '../../nav';
import { DayView, Forecast3 } from './Weather';
import s from './Weather.module.css';
import h from './Home.module.css';

/** One forecast day on its own page: Day / Night readings, More details, sun hours and precipitation. */
export default function WeatherDay() {
  const { date = '' } = useParams();
  const t = useHomeT();
  const nav = useNav();
  const q = useQuery('weather', () => api.getWeather());
  const w = q.data;
  const idx = w ? w.daily.findIndex((d) => d.date === date) : -1;
  const day = idx >= 0 ? w!.daily[idx] : undefined;
  const title = day ? (idx === 0 ? t.wx.today : t.weekday(day.date, 'long')) : t.wx.title;
  return (
    <Screen title={title} backTo="/home">
      <PageTitle kicker={day ? `${t.wx.title} · ${day.date.slice(8, 10)}/${day.date.slice(5, 7)}` : t.wx.title} title={title} />
      <div className={`fj3-gutter ${s.sheet} ${h.tokens}`} lang={t.contentLang} style={{ paddingBottom: 32 }}>
        {q.status === 'loading' && <Skel h={420} r="var(--r-xl)" />}
        {w && w.source === 'live' && day && (
          <>
            <DayView key={date} weather={w} idx={idx} t={t} after={<Forecast3 weather={w} t={t} current={idx} onOpenDay={(d) => d !== date && nav(`/weather/${d}`, { replace: true })} />} />
            <p className={s.sourceRow}>{t.wx.poweredBy(w.provider ?? 'WeatherAPI.com')}</p>
          </>
        )}
        {q.status !== 'loading' && (!w || w.source !== 'live' || !day) && (
          <EmptyState title={t.weatherUnavailable} body={t.weatherUnavailableBody} action={<Button icon={<CloudOff aria-hidden />} onClick={q.refetch}>{t.tryAgain}</Button>} />
        )}
      </div>
    </Screen>
  );
}
