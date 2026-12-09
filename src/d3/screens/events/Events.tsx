import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import type { FarmEvent } from '@/types';
import { api } from '@/services/api';
import { usePrime, useQuery } from '@/services/query';
import { eventStatus } from '@/data/events';
import { addDays, isSameDay, startOfDay } from '@/lib/dates';
import { formatDate, monthShort, monthYear, weekdayShort } from '@/lib/format';
import { Screen, PageTitle } from '../../layout/Screen';
import { CalendarRange } from 'lucide-react';
import { useStore } from '@/services/store';
import { Chip, ChipRow, Toggle } from '../../ui/Controls';
import { DateRangeSheet, rangeLabel, type DateRange } from '../../ui/DateRange';
import { Button } from '../../ui/Button';
import { EmptyState, ErrorState, Skel, SkelList, StaleNote } from '../../ui/Blocks';
import { EventLine, EventPoster } from '../../content/Cards';
import { InView } from '../../motion/Reveal';
import s from './Events.module.css';

type Tab = 'upcoming' | 'other';
/** Status filter: when the event is, and the farmer's own reply. */
type StatusFilter = 'all' | 'live' | 'upcoming' | 'completed' | 'interested' | 'not_interested';
const STATUS_LABEL: Record<StatusFilter, string> = { all: 'All', live: 'Happening now', upcoming: 'Upcoming', completed: 'Completed', interested: 'Interested', not_interested: 'Not interested' };
const TAB_STATUSES: Record<Tab, StatusFilter[]> = { upcoming: ['all', 'live', 'upcoming', 'interested', 'not_interested'], other: ['all', 'completed', 'interested', 'not_interested'] };

function byMonth(list: FarmEvent[]) {
  const out: { label: string; items: FarmEvent[] }[] = [];
  list.forEach((e) => {
    const label = monthYear(e.start);
    const g = out.find((x) => x.label === label);
    if (g) g.items.push(e);
    else out.push({ label, items: [e] });
  });
  return out;
}

export default function Events() {
  const [params, setParams] = useSearchParams();
  const tab: Tab = params.get('tab') === 'other' ? 'other' : 'upcoming';
  const [day, setDay] = useState<Date | null>(null);
  const [status, setStatus] = useState<StatusFilter>('all');
  const [range, setRange] = useState<DateRange>({});
  const [dateOpen, setDateOpen] = useState(false);
  const interest = useStore((st) => st.eventInterest);
  const q = useQuery('events', () => api.listEvents());
  usePrime('event:', q.data);
  const all = q.data ?? [];
  const keep = (e: FarmEvent) => {
    if (status === 'interested' || status === 'not_interested') {
      if (interest[e.id] !== status) return false;
    } else if (status !== 'all' && eventStatus(e) !== status) return false;
    const d = e.start.slice(0, 10);
    return !range.from || !range.to || (d >= range.from && d <= range.to);
  };
  const upcoming = all.filter((e) => eventStatus(e) !== 'completed').filter(keep);
  const past = all.filter((e) => eventStatus(e) === 'completed').reverse().filter(keep);
  const filtered = status !== 'all' || !!range.from;
  const days = useMemo(() => Array.from({ length: 21 }, (_, i) => addDays(startOfDay(new Date()), i)), []);
  const has = (d: Date) => upcoming.some((e) => isSameDay(new Date(e.start), d));
  const visible = day ? upcoming.filter((e) => isSameDay(new Date(e.start), day)) : upcoming;
  const featured = !day ? visible[0] : undefined;
  const rest = featured ? visible.slice(1) : visible;

  return (
    <Screen title="Events" backTo="/home">
      <PageTitle title="Events near you" deck="Workshops, camps and field demonstrations around Ratanpur." />
      <div className={s.toggleRow}>
        <Toggle
          label="When"
          value={tab}
          onChange={(v) => {
            setParams(v === 'other' ? { tab: 'other' } : {}, { replace: true });
            setDay(null);
            setStatus('all');
          }}
          options={[
            { value: 'upcoming', label: 'Upcoming' },
            { value: 'other', label: 'Other' },
          ]}
        />
      </div>

      {q.status === 'success' && (
        <ChipRow label="Filter events" className={s.filters}>
          <Chip selected={!!range.from} icon={<CalendarRange aria-hidden />} onClick={() => setDateOpen(true)}>
            {rangeLabel(range) ?? 'Any date'}
          </Chip>
          {TAB_STATUSES[tab].map((v) => (
            <Chip key={v} selected={status === v} onClick={() => setStatus(v)}>
              {STATUS_LABEL[v]}
            </Chip>
          ))}
        </ChipRow>
      )}
      <DateRangeSheet open={dateOpen} onClose={() => setDateOpen(false)} value={range} onApply={(r) => (setRange(r), setDay(null))} title="Events between" allowFuture maxDays={180} />

      {tab === 'upcoming' && q.status === 'success' && !filtered && upcoming.length > 0 && (
        <div className={s.ribbon} role="group" aria-label="Pick a date">
          <button type="button" className={`${s.day} ${s.dayAll} ${!day ? s.daySel : ''}`} aria-pressed={!day} onClick={() => setDay(null)}>
            All
            <br />
            dates
          </button>
          {days.map((d) => {
            const on = !!day && isSameDay(d, day);
            const ev = has(d);
            return (
              <button key={d.toISOString()} type="button" className={`${s.day} ${on ? s.daySel : ''} ${ev ? '' : s.dayNone}`} aria-pressed={on} aria-label={`${formatDate(d, 'long')}${ev ? ', has events' : ', no events'}`} onClick={() => setDay(on ? null : d)}>
                <span className={s.wd}>{isSameDay(d, new Date()) ? 'Today' : weekdayShort(d)}</span>
                <span className={s.num}>{d.getDate()}</span>
                <span className={s.mo}>{monthShort(d)}</span>
                {ev && <span className={s.mark} aria-hidden />}
              </button>
            );
          })}
        </div>
      )}

      <StaleNote error={q.data ? q.error : undefined} />

      <AnimatePresence mode="wait" initial={false}>
        <motion.div key={`${tab}-${day?.toDateString() ?? 'all'}`} className={s.body} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}>
          {q.status === 'loading' && (
            <div className="fj3-stack" style={{ ['--gap' as string]: '20px' }}>
              <Skel h={440} r="var(--r-xl)" />
              <SkelList count={2} thumb={72} />
            </div>
          )}
          {q.status === 'error' && <ErrorState error={q.error} onRetry={q.refetch} />}
          {q.status === 'success' && tab === 'upcoming' && (
            <>
              {visible.length === 0 && (
                <EmptyState
                  animation="calendar"
                  title={day ? `Nothing on ${formatDate(day, 'weekday')}` : filtered ? 'No events match these filters' : 'No upcoming events'}
                  body={day ? 'Pick another date or see all dates.' : filtered ? 'Change the status or date filter.' : 'Your Kisani Didi will post workshops and camps here.'}
                  action={day ? <Button onClick={() => setDay(null)}>Show all dates</Button> : filtered ? <Button onClick={() => (setStatus('all'), setRange({}))}>Clear filters</Button> : undefined}
                />
              )}
              {featured && (
                <div className={s.feature}>
                  <EventPoster event={featured} />
                </div>
              )}
              {byMonth(rest).map((g) => (
                <section key={g.label} className={s.month} aria-label={g.label}>
                  <h2 className={s.monthTitle}>{g.label}</h2>
                  <ol className={s.timeline}>
                    {g.items.map((e) => (
                      <InView key={e.id}>
                        <li className={s.tlItem}>
                          <EventLine event={e} />
                        </li>
                      </InView>
                    ))}
                  </ol>
                </section>
              ))}
            </>
          )}
          {q.status === 'success' && tab === 'other' && (
            <>
              {past.length === 0 && (filtered ? <EmptyState animation="calendar" title="No events match these filters" body="Change the status or date filter." action={<Button onClick={() => (setStatus('all'), setRange({}))}>Clear filters</Button>} /> : <EmptyState animation="calendar" title="No other events" body="Events will be listed here after they end, with their photos." />)}
              <ol className={s.timeline}>
                {past.map((e) => (
                  <li key={e.id} className={s.tlItem}>
                    <EventLine event={e} />
                  </li>
                ))}
              </ol>
            </>
          )}
        </motion.div>
      </AnimatePresence>
    </Screen>
  );
}
