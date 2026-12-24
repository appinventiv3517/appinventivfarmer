import { useParams } from 'react-router-dom';
import { Screen } from '../../layout/Screen';
import { Button } from '../../ui/Button';
import { EmptyState } from '../../ui/Blocks';
import { useEventsOf } from '../../store';
import { MANAGED_DIDIS } from '../../data/fm';
import { EventView } from '../events/EventView';
import ev from '../events/Events.module.css';
import { DidiRow } from './DidiRow';
import f from '../home/FmHome.module.css';
import s from './Fm.module.css';

/** One event held by a Kisani Didi, as the Farm Manager sees it (view only). */
export default function EventDetail() {
  const { id = '', event } = useParams();
  const d = MANAGED_DIDIS.find((x) => x.id === id);
  const e = useEventsOf(id).find((x) => x.id === event);
  if (!d || !e)
    return (
      <Screen title="Event details" backTo={d ? `/didis/${d.id}` : '/didis'}>
        <EmptyState animation="search" title="Event not found" action={<Button to={d ? `/didis/${d.id}` : '/didis'}>Back</Button>} />
      </Screen>
    );
  return (
    <Screen title="Event details" backTo={`/didis/${d.id}`}>
      <div className={ev.page}>
        <EventView e={e} />
      </div>
      <section aria-label="Held by">
        <p className={s.heldBy}>Held by</p>
        <ul className={f.didis}>
          <DidiRow d={d} />
        </ul>
      </section>
    </Screen>
  );
}
