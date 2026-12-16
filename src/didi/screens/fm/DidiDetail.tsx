import { useParams } from 'react-router-dom';
import { CalendarDays, Clock, MapPin, MessageCircle, Phone } from 'lucide-react';
import { formatDate, formatPhone, initials } from '@/lib/format';
import { Screen, PageTitle } from '../../layout/Screen';
import { Button } from '../../ui/Button';
import { EmptyState, StatusTag } from '../../ui/Blocks';
import { Bar, Facts, Section } from '../../ui/Kit';
import { EVENT_LABEL, EVENT_TONE, MANAGED_DIDIS } from '../../data/fm';
import s from './Fm.module.css';

const mapUrl = (q: string) => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}`;
/** "16:59" → "4:59 PM" */
const clock = (hhmm: string) => {
  const [h, m] = hhmm.split(':').map(Number);
  return `${h % 12 || 12}:${String(m).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`;
};

/** A Kisani Didi who reports to the Farm Manager: contact, profile, location, address and events. */
export default function DidiDetail() {
  const { id } = useParams();
  const d = MANAGED_DIDIS.find((x) => x.id === id);
  if (!d)
    return (
      <Screen title="Kisani Didi details" backTo="/home">
        <EmptyState title="Kisani Didi not found" body="She may have moved to another farm manager." action={<Button to="/home">Back to Home</Button>} />
      </Screen>
    );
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
              <a className={s.mapLink} href={mapUrl(`${d.pin.lat},${d.pin.lng}`)} target="_blank" rel="noreferrer">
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

        <Section title="Events" id="kd-ev">
          {d.events.length === 0 ? (
            <div className={s.card}>
              <p className={s.muted}>No events yet.</p>
            </div>
          ) : (
            <ul className={s.events}>
              {d.events.map((e) => (
                <li key={e.id} className={s.card}>
                  <div className={s.evTop}>
                    <strong>{e.title}</strong>
                    <StatusTag tone={EVENT_TONE[e.status]}>{EVENT_LABEL[e.status]}</StatusTag>
                  </div>
                  <div className={s.evRow}>
                    <MapPin aria-hidden />
                    <span>{e.location}</span>
                    <a className={s.mapLink} href={mapUrl(e.location)} target="_blank" rel="noreferrer">
                      Open in Map
                    </a>
                  </div>
                  <div className={s.evGrid}>
                    <span>
                      <small>
                        <CalendarDays aria-hidden /> Date
                      </small>
                      <strong>{formatDate(e.date)}</strong>
                    </span>
                    <span>
                      <small>
                        <Clock aria-hidden /> Timings
                      </small>
                      <strong>
                        {clock(e.start)} – {clock(e.end)}
                      </strong>
                    </span>
                  </div>
                  <div className={s.evVillages}>
                    <small>Villages</small>
                    <span>{e.villages.join(', ')}</span>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Section>
      </div>
    </Screen>
  );
}
