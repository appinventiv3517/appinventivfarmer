import { CalendarDays, Clock, MapPin, Users } from 'lucide-react';
import { formatDate, formatPhone, initials } from '@/lib/format';
import { Accordion, EmptyState, StatusTag } from '../../ui/Blocks';
import { clock } from '../../data/bookings';
import { EVENT_LABEL, EVENT_TONE, type DidiEvent } from '../../data/events';
import { farmerById } from '../../data/farmers';
import { mapsUrl } from '../../data/lands';
import s from './Events.module.css';

function Replies({ title, ids, tone }: { title: string; ids: string[]; tone: 'yes' | 'no' }) {
  const people = ids.map(farmerById).filter((f) => !!f);
  return (
    <Accordion title={title} meta={<span className={`${s.count} ${s[tone]}`}>{people.length}</span>}>
      {people.length ? (
        <ul className={s.people}>
          {people.map((f) => (
            <li key={f.id}>
              <span className={s.avatar} aria-hidden>
                {initials(f.name)}
              </span>
              <span>
                <strong>{f.name}</strong>
                <small className="didi-num">{formatPhone(f.phone)}</small>
              </span>
            </li>
          ))}
        </ul>
      ) : (
        <EmptyState animation="records" title="No farmers yet" body="Replies from invited farmers appear here." compact />
      )}
    </Accordion>
  );
}

/** Event details: where, when, villages, participants and their replies. Shared by the Kisani Didi and the Farm Manager. */
export function EventView({ e }: { e: DidiEvent }) {
  return (
    <>
      <div className={s.card}>
        <div className={s.top}>
          <h2>{e.title}</h2>
          <StatusTag tone={EVENT_TONE[e.status]}>{EVENT_LABEL[e.status]}</StatusTag>
        </div>
        <dl className={s.facts}>
          <div className={s.wide}>
            <dt>
              <MapPin aria-hidden /> Location
            </dt>
            <dd>{e.location || 'Not added'}</dd>
            {(e.pin || e.location) && (
              <a className={s.mapLink} href={mapsUrl(e.pin ?? e.location)} target="_blank" rel="noreferrer">
                Open in Map
              </a>
            )}
          </div>
          <div>
            <dt>
              <CalendarDays aria-hidden /> Date
            </dt>
            <dd>{formatDate(`${e.date}T00:00`, 'medium')}</dd>
          </div>
          <div>
            <dt>
              <Clock aria-hidden /> Timings
            </dt>
            <dd>
              {clock(e.start)} – {clock(e.end)}
            </dd>
          </div>
          <div className={s.wide}>
            <dt>Villages</dt>
            <dd>{e.villages.join(', ')}</dd>
          </div>
        </dl>
      </div>
      {e.participants && (
        <>
          <div className={s.total}>
            <span aria-hidden>
              <Users />
            </span>
            <span>
              <small>Total participants</small>
              <strong className="didi-num">{e.participants.length}</strong>
            </span>
          </div>
          <div className={s.replies}>
            <Replies title="Interested farmers" ids={e.interested ?? []} tone="yes" />
            <Replies title="Not interested farmers" ids={e.notInterested ?? []} tone="no" />
          </div>
        </>
      )}
    </>
  );
}
