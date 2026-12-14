import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import type { FarmEvent } from '@/types';
import { api } from '@/services/api';
import { usePrime, useQuery } from '@/services/query';
import { isPastOrCancelled } from '@/data/events';
import { addDays, isSameDay, startOfDay } from '@/lib/dates';
import { formatDate, monthShort, monthYear, weekdayShort } from '@/lib/format';
import { Screen, PageTitle } from '../../layout/Screen';
import { SlidersHorizontal } from 'lucide-react';
import { useStore } from '@/services/store';
import { Toggle } from '../../ui/Controls';
import { Button } from '../../ui/Button';
import { EmptyState, ErrorState, Skel, SkelList, StaleNote } from '../../ui/Blocks';
import { EventLine, EventPoster } from '../../content/Cards';
import { InView } from '../../motion/Reveal';
import { EventFilterSheet, NO_EVENT_FILTER, TAB_FILTER_STATUSES, applyEventFilter, countEventFilters, type EventFilter } from './EventFilters';
import o from '../orders/Orders.module.css';
import s from './Events.module.css';

type Tab = 'upcoming' | 'other';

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
  const [filter, setFilter] = useState<EventFilter>(NO_EVENT_FILTER);
  const [filterOpen, setFilterOpen] = useState(false);
  useEffect(() => setFilter(NO_EVENT_FILTER), [tab]);
  const interest = useStore((st) => st.eventInterest);
  const q = useQuery('events', () => api.listEvents());
  usePrime('event:', q.data);
  const all = q.data ?? [];
  const upcoming = applyEventFilter(all.filter((e) => !isPastOrCancelled(e)), filter, interest);
  const past = applyEventFilter(all.filter((e) => isPastOrCancelled(e)).sort((a, b) => b.start.localeCompare(a.start)), filter, interest);
  const nFilters = countEventFilters(filter);
  const filtered = nFilters > 0;
  const clear = () => setFilter(NO_EVENT_FILTER);
  const days = useMemo(() => Array.from({ length: 21 }, (_, i) => addDays(startOfDay(new Date()), i)), []);
  const has = (d: Date) => upcoming.some((e) => isSameDay(new Date(e.start), d));
  const visible = day ? upcoming.filter((e) => isSameDay(new Date(e.start), day)) : upcoming;
  const featured = !day ? visible[0] : undefined;
  const rest = featured ? visible.slice(1) : visible;

  return (
    <Screen title="Events" backTo="/home">
      <PageTitle kicker="Field events" title="Events near you" deck="Workshops, camps and field demonstrations around Ratanpur." />
      <div className={s.toggleRow}>
        <Toggle
          label="When"
          value={tab}
          onChange={(v) => {
            setParams(v === 'other' ? { tab: 'other' } : {}, { replace: true });
            setDay(null);
            setFilter(NO_EVENT_FILTER);
          }}
          options={[
            { value: 'upcoming', label: 'Upcoming' },
            { value: 'other', label: 'Other' },
          ]}
        />
      </div>

      {q.status === 'success' && (
        <div className={o.filterBar}>
          <span aria-live="polite">
            {(() => {
              const n = tab === 'upcoming' ? upcoming.length : past.length;
              return `${n} ${n === 1 ? 'event' : 'events'}`;
            })()}
          </span>
          {filtered && (
            <Button size="sm" variant="ghost" onClick={clear}>
              Clear
            </Button>
          )}
          <button type="button" className={o.filterBtn} onClick={() => setFilterOpen(true)} aria-haspopup="dialog">
            <SlidersHorizontal aria-hidden /> Filter
            {nFilters > 0 && <b>{nFilters}</b>}
          </button>
        </div>
      )}
      <EventFilterSheet open={filterOpen} onClose={() => setFilterOpen(false)} value={filter} onApply={(f) => (setFilter(f), setDay(null))} statuses={TAB_FILTER_STATUSES[tab]} />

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
                  action={day ? <Button onClick={() => setDay(null)}>Show all dates</Button> : filtered ? <Button onClick={clear}>Clear filters</Button> : undefined}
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
              {past.length === 0 && (filtered ? <EmptyState animation="calendar" title="No events match these filters" body="Change the status or date filter." action={<Button onClick={clear}>Clear filters</Button>} /> : <EmptyState animation="calendar" title="No other events" body="Events will be listed here after they end, with their photos." />)}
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
