import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { CalendarDays, ChevronRight, MapPin, MessageCircle, Phone } from 'lucide-react';
import { formatDate, formatPhone, initials } from '@/lib/format';
import { Screen, PageTitle } from '../../layout/Screen';
import { Button } from '../../ui/Button';
import { EmptyState, StatusTag } from '../../ui/Blocks';
import { Bar, Facts, Section } from '../../ui/Kit';
import { DateRangeGroup, FilterButton, FilterChip, FilterGroup, FilterSheet } from '../../ui/Filters';
import { MANAGED_DIDIS } from '../../data/fm';
import { EVENT_LABEL, EVENT_TONE, NO_EVENT_FILTER, filterEvents, type EventFilter } from '../../data/events';
import { useEventsOf } from '../../store';
import { clock } from '../../data/bookings';
import { mapsUrl } from '../../data/lands';
import { to } from '../../paths';
import s from './Fm.module.css';

/** A Kisani Didi who reports to the Farm Manager: contact, profile, location, address and events. */
export default function DidiDetail() {
  const { id } = useParams();
  const d = MANAGED_DIDIS.find((x) => x.id === id);
  const allEvents = useEventsOf(id ?? '');
  const [filter, setFilter] = useState<EventFilter>(NO_EVENT_FILTER);
  const [open, setOpen] = useState(false);
  if (!d)
    return (
      <Screen title="Kisani Didi details" backTo="/home">
        <EmptyState title="Kisani Didi not found" body="She may have moved to another farm manager." action={<Button to="/home">Back to Home</Button>} />
      </Screen>
    );
  const events = filterEvents(allEvents, filter);
  const nFilters = (filter.status !== 'all' ? 1 : 0) + (filter.from || filter.to ? 1 : 0);
  return (
    <Screen title="Kisani Didi details" backTo="/home">
      <PageTitle kicker="Kisani Didi details" title={d.name} />
      <div className={s.page}>
        <div className={s.head}>
          <span className={s.avatar}>{initials(d.name)}</span>
          <span className={s.headText}>
            <span className={s.idTag}>{d.id}</span>
            <span className={s.meta}>
              <Phone aria-hidden /> <span className="didi-num">{formatPhone(d.phone)}</span>
            </span>
            <span className={s.meta}>
              <MapPin aria-hidden /> {d.village}
            </span>
          </span>
          <div className={s.headActions}>
            <Button size="sm" variant="secondary" href={`tel:${d.phone}`} icon={<Phone aria-hidden />}>
              Call
            </Button>
            <Button size="sm" variant="secondary" href={`https://wa.me/91${d.phone}`} icon={<MessageCircle aria-hidden />}>
              WhatsApp
            </Button>
          </div>
        </div>

        <Section title="Profile completion" id="kd-pc">
          <div className={s.card}>
            <p className={s.pct}>
              <strong className="didi-num">{d.completion}%</strong> completed
            </p>
            <Bar value={d.completion} label={`Profile ${d.completion}% complete`} tone={d.completion === 100 ? 'green' : 'clay'} />
          </div>
        </Section>

        <Section title="Location pin" id="kd-pin">
          <div className={`${s.card} ${s.pin}`}>
            <MapPin aria-hidden />
            {d.pin ? (
              <span>
                <strong className="didi-num">
                  {d.pin.lat.toFixed(6)}° N, {d.pin.lng.toFixed(6)}° E
                </strong>
                <small>Kisani Didi’s location</small>
              </span>
            ) : (
              <span>
                <strong>Not shared yet</strong>
                <small>Her location pin appears here once she shares it.</small>
              </span>
            )}
            {d.pin && (
              <a className={s.mapLink} href={mapsUrl(d.pin)} target="_blank" rel="noreferrer">
                Open in Map
              </a>
            )}
          </div>
        </Section>

        <Section title="Additional details" id="kd-add">
          <Facts
            items={[
              { label: 'Complete address', value: d.address },
              { label: 'State', value: d.state },
              { label: 'Mandal', value: d.mandal },
              { label: 'District', value: d.district },
              { label: 'Village', value: d.village },
              { label: 'Pincode', value: d.pincode },
            ]}
          />
        </Section>

        <Section title="Events" id="kd-ev" aside={allEvents.length > 0 ? <span className={s.evTools}><FilterButton count={nFilters} onClick={() => setOpen(true)} /></span> : undefined}>
          {allEvents.length === 0 ? (
            <div className={s.card}>
              <p className={s.muted}>No events yet.</p>
            </div>
          ) : events.length === 0 ? (
            <EmptyState animation="search" title="No events match" body="Try another status or date range." action={<Button variant="secondary" onClick={() => setFilter(NO_EVENT_FILTER)}>Clear filters</Button>} compact />
          ) : (
            <ul className={s.events}>
              {events.map((e) => (
                <li key={e.id}>
                  <Link to={to(`/didis/${d.id}/events/${e.id}`)} className={`${s.card} ${s.evLink}`}>
                    <span className={s.evTop}>
                      <strong>{e.title}</strong>
                      <StatusTag tone={EVENT_TONE[e.status]}>{EVENT_LABEL[e.status]}</StatusTag>
                    </span>
                    <span className={s.evRow}>
                      <CalendarDays aria-hidden />
                      <span>
                        {formatDate(e.date)} · {clock(e.start)} – {clock(e.end)}
                      </span>
                    </span>
                    <span className={s.evRow}>
                      <MapPin aria-hidden />
                      <span>{e.location || 'Location not added'}</span>
                    </span>
                    <span className={s.evMore}>
                      View event <ChevronRight aria-hidden />
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
          <FilterSheet open={open} onClose={() => setOpen(false)} title="Filter events" value={filter} empty={NO_EVENT_FILTER} onApply={setFilter}>
            {(x, set) => (
              <>
                <FilterGroup label="Status">
                  <FilterChip on={x.status === 'all'} onClick={() => set({ ...x, status: 'all' })}>
                    All
                  </FilterChip>
                  {(['upcoming', 'completed', 'lapsed', 'cancelled'] as const).map((st) => (
                    <FilterChip key={st} on={x.status === st} onClick={() => set({ ...x, status: st })} count={allEvents.filter((e) => e.status === st).length}>
                      {EVENT_LABEL[st]}
                    </FilterChip>
                  ))}
                </FilterGroup>
                <DateRangeGroup label="Event date" value={{ from: x.from, to: x.to }} onChange={(r) => set({ ...x, from: r.from, to: r.to })} presets="both" />
              </>
            )}
          </FilterSheet>
        </Section>
      </div>
    </Screen>
  );
}
