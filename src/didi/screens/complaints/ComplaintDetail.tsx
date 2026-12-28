import { useParams } from 'react-router-dom';
import { Clock, MapPin, Navigation } from 'lucide-react';
import { Screen } from '../../layout/Screen';
import { Button } from '../../ui/Button';
import { EmptyState, Note } from '../../ui/Blocks';
import { Section } from '../../ui/Kit';
import { useDidi } from '../../store';
import { mapsUrl } from '../../data/lands';
import { ProofTile } from '../tasks/ProofPicker';
import t from '../tasks/Tasks.module.css';
import { ComplaintCard } from './ComplaintCard';
import s from './Complaints.module.css';

/** Complaint details: what was reported, who is handling it, where, and the photos and videos. */
export default function ComplaintDetail() {
  const { id = '' } = useParams();
  const c = useDidi((st) => st.complaints.find((x) => x.id === id));
  if (!c)
    return (
      <Screen title="Complaint details" backTo="/complaints">
        <EmptyState animation="search" title="Complaint not found" action={<Button to="/complaints">See all complaints</Button>} />
      </Screen>
    );
  return (
    <Screen title="Complaint details" backTo="/complaints">
      <div className={`${s.page} ${s.detail}`}>
        <ComplaintCard c={c} title={<h2>{c.id}</h2>}>
          {c.description && <p>{c.description}</p>}
        </ComplaintCard>
        {!c.omId && c.status === 'open' && (
          <Note tone="info" icon={<Clock aria-hidden />}>
            Kisani Urjaa will assign an O&amp;M person to this complaint.
          </Note>
        )}
        {(c.location || c.mandal) && (
          <div className={s.where}>
            <span aria-hidden>
              <MapPin />
            </span>
            <span>
              <small>Location</small>
              <strong>{c.location}</strong>
              {c.mandal && <small>Mandal: {c.mandal}</small>}
            </span>
            {c.location && (
              <a href={mapsUrl(c.pin ?? c.location)} target="_blank" rel="noreferrer">
                <Navigation aria-hidden /> Open in map
              </a>
            )}
          </div>
        )}
        {c.files.length > 0 && (
          <Section title="Photos & videos" id="cf">
            <ul className={t.proofGrid}>
              {c.files.map((p) => (
                <li key={p.id}>
                  <ProofTile proof={p} />
                </li>
              ))}
            </ul>
          </Section>
        )}
      </div>
    </Screen>
  );
}
