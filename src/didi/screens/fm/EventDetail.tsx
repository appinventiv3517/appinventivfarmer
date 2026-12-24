import { useParams } from 'react-router-dom';
import { Navigation } from 'lucide-react';
import { formatDate } from '@/lib/format';
import { Screen, PageTitle } from '../../layout/Screen';
import { Button } from '../../ui/Button';
import { EmptyState, StatusTag } from '../../ui/Blocks';
import { Facts, Section } from '../../ui/Kit';
import { EVENT_LABEL, EVENT_TONE, MANAGED_DIDIS } from '../../data/fm';
import { clock } from '../../data/bookings';
import { mapsUrl } from '../../data/lands';
import { DidiRow } from './DidiRow';
import f from '../home/FmHome.module.css';
import s from './Fm.module.css';

/** One event held by a Kisani Didi, as the Farm Manager sees it (view only). */
export default function EventDetail() {
  const { id, event } = useParams();
  const d = MANAGED_DIDIS.find((x) => x.id === id);
  const e = d?.events.find((x) => x.id === event);
  if (!d || !e)
    return (
      <Screen title="Event details" backTo={d ? `/didis/${d.id}` : '/didis'}>
        <EmptyState animation="search" title="Event not found" action={<Button to={d ? `/didis/${d.id}` : '/didis'}>Back</Button>} />
      </Screen>
    );
  return (
    <Screen title="Event details" backTo={`/didis/${d.id}`}>
      <PageTitle kicker="Event details" title={e.title} />
      <div className={s.page}>
        <Section title="Date and place" id="ev-dp">
          <Facts
            items={[
              { label: 'Status', value: <StatusTag tone={EVENT_TONE[e.status]}>{EVENT_LABEL[e.status]}</StatusTag> },
              { label: 'Date', value: formatDate(e.date) },
              { label: 'Timings', value: `${clock(e.start)} – ${clock(e.end)}` },
              { label: 'Location', value: e.location },
              { label: 'Villages', value: e.villages.join(', ') },
            ]}
          />
          <div className={s.evMap}>
            <Button size="sm" variant="secondary" icon={<Navigation aria-hidden />} href={mapsUrl(e.location)}>
              Open in Map
            </Button>
          </div>
        </Section>
        <section aria-label="Held by">
          <p className={s.heldBy}>Held by</p>
          <ul className={f.didis}>
            <DidiRow d={d} />
          </ul>
        </section>
      </div>
    </Screen>
  );
}
