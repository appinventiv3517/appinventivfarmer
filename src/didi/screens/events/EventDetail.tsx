import { useState } from 'react';
import { useParams } from 'react-router-dom';
import { CalendarX } from 'lucide-react';
import { Sheet } from '@/d3/ui/Sheet';
import { useToast } from '@/d3/ui/Toast';
import { Screen } from '../../layout/Screen';
import { Button } from '../../ui/Button';
import { EmptyState } from '../../ui/Blocks';
import { didi, useDidi } from '../../store';
import { EventView } from './EventView';
import s from './Events.module.css';

/** The Kisani Didi's own event. An upcoming one can be cancelled. */
export default function EventDetail() {
  const { id = '', event } = useParams();
  const toast = useToast();
  const e = useDidi((st) => st.events.find((x) => x.id === event && x.taskId === id));
  const [asking, setAsking] = useState(false);
  if (!e)
    return (
      <Screen title="Event details" backTo={`/tasks/${id}`}>
        <EmptyState animation="search" title="Event not found" action={<Button to={`/tasks/${id}`}>Back to task</Button>} />
      </Screen>
    );
  return (
    <Screen
      title="Event details"
      backTo={`/tasks/${id}`}
      footer={
        e.status === 'upcoming' ? (
          <Button size="lg" block variant="secondary" onClick={() => setAsking(true)}>
            Cancel event
          </Button>
        ) : undefined
      }
    >
      <div className={s.page}>
        <EventView e={e} />
      </div>
      <Sheet
        open={asking}
        onClose={() => setAsking(false)}
        variant="dialog"
        tone="danger"
        icon={<CalendarX aria-hidden />}
        title="Cancel this event?"
        description={`${e.title} will be marked as cancelled. This can’t be undone.`}
        footer={
          <div className="fj3-stack" style={{ ['--gap' as string]: '8px' }}>
            <Button block variant="danger" onClick={() => (didi.cancelEvent(e.id), setAsking(false), toast({ message: 'Event cancelled', tone: 'info' }))}>
              Cancel event
            </Button>
            <Button block variant="ghost" onClick={() => setAsking(false)}>
              Keep event
            </Button>
          </div>
        }
      />
    </Screen>
  );
}
