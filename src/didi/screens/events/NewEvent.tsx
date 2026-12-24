import { useState } from 'react';
import { Navigate, useParams } from 'react-router-dom';
import { LocateFixed, MapPin } from 'lucide-react';
import { formatPhone } from '@/lib/format';
import { TextField } from '@/d3/ui/Field';
import { Sheet } from '@/d3/ui/Sheet';
import { useToast } from '@/d3/ui/Toast';
import { Screen, PageTitle } from '../../layout/Screen';
import { Button } from '../../ui/Button';
import { DateField } from '../../ui/DateField';
import { TimeField } from '../../ui/TimeField';
import { MultiPickField } from '../../ui/PickField';
import { didi, useDidi, useFarmers } from '../../store';
import { actionsFor } from '../../data/tasks';
import { eventTimeError } from '../../data/events';
import { isoDay } from '../../data/dates';
import { useReturn } from '../../nav';
import { to } from '../../paths';
import { PinMap } from './PinMap';
import s from './Events.module.css';

type Pin = { lat: number; lng: number };
const pinText = (p: Pin) => `${p.lat.toFixed(4)}° N, ${p.lng.toFixed(4)}° E`;

/**
 * Create event (Kisani Didi), from an event task: title, date and times,
 * villages, the farmers to invite from them, and the place. The location is
 * taken from the phone, so she must be where the event will be held.
 */
export default function NewEvent() {
  const { id = '' } = useParams();
  const task = useDidi((st) => st.tasks.find((t) => t.id === id));
  const farmers = useFarmers();
  const goBack = useReturn();
  const toast = useToast();
  const [title, setTitle] = useState('');
  const [date, setDate] = useState('');
  const [start, setStart] = useState('');
  const [end, setEnd] = useState('');
  const [villages, setVillages] = useState<string[]>([]);
  const [people, setPeople] = useState<string[]>([]);
  const [pin, setPin] = useState<Pin | null>(null);
  const [asking, setAsking] = useState(false);
  const [locating, setLocating] = useState(false);
  const [locError, setLocError] = useState('');
  const [busy, setBusy] = useState(false);
  if (!task || (!actionsFor(task).createEvent && !busy)) return <Navigate to={to(task ? `/tasks/${id}` : '/tasks')} replace />;

  const names = [...new Set(farmers.map((f) => f.village))].sort();
  const invitable = farmers.filter((f) => villages.includes(f.village));
  const timeError = eventTimeError(date, start, end);
  const ready = title.trim() && date && start && end && villages.length && people.length && !timeError;

  const pickVillages = (v: string[]) => {
    setVillages(v);
    // Farmers from a village that was taken off are no longer invited.
    setPeople((p) => p.filter((x) => v.includes(farmers.find((f) => f.id === x)?.village ?? '')));
  };
  const locate = () => {
    setAsking(false);
    setLocError('');
    if (!navigator.geolocation) return setLocError('This device can’t share its location. You can create the event without it.');
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (p) => (setLocating(false), setPin({ lat: p.coords.latitude, lng: p.coords.longitude })),
      (e) => (setLocating(false), setLocError(`${e.code === 1 ? 'Location permission is off.' : 'Location isn’t available right now.'} You can create the event without it.`)),
      { enableHighAccuracy: true, timeout: 8000, maximumAge: 60_000 },
    );
  };
  const create = async () => {
    setBusy(true);
    await new Promise((r) => setTimeout(r, 700));
    didi.createEvent({ taskId: task.id, title: title.trim(), date, start, end, villages, participants: people, location: pin ? pinText(pin) : '', pin: pin ?? undefined });
    toast({ message: 'Event created successfully', tone: 'success', carry: true });
    goBack(`/tasks/${task.id}`);
  };

  return (
    <Screen
      title="Create event"
      backTo={`/tasks/${task.id}`}
      footer={
        <div className={s.foot}>
          <Button size="lg" block variant="secondary" onClick={() => goBack(`/tasks/${task.id}`)}>
            Cancel
          </Button>
          <Button size="lg" block onClick={create} disabled={!ready} loading={busy}>
            Create event
          </Button>
        </div>
      }
    >
      <PageTitle kicker={task.title} title="Create event" />
      <div className={s.form}>
        <TextField label="Title" required placeholder="Enter event title" maxLength={80} value={title} onChange={(e) => setTitle(e.target.value)} />
        <DateField label="Date" required value={date} min={isoDay(new Date())} onChange={setDate} />
        <div>
          <div className={s.times}>
            <TimeField label="Start time" required value={start} onChange={setStart} invalid={!!timeError?.startsWith('Start')} />
            <TimeField label="End time" required value={end} onChange={setEnd} invalid={!!timeError?.startsWith('End')} />
          </div>
          {timeError && (
            <p className={s.timeError} role="alert">
              {timeError}
            </p>
          )}
        </div>
        <MultiPickField label="Villages" required selectAll noun="villages" allLabel="Select" doneLabel="Add" value={villages} onChange={pickVillages} options={names.map((v) => ({ value: v, label: v }))} emptyText="No village found" />
        <MultiPickField label="Add participants" required selectAll noun="farmers" allLabel="Select" doneLabel="Add" value={people} onChange={setPeople} options={invitable.map((f) => ({ value: f.id, label: f.name, meta: formatPhone(f.phone) }))} emptyText={villages.length ? 'No participant found' : 'Select villages first'} />
        <div>
          <p className={s.label}>Location</p>
          {pin ? (
            <>
              <PinMap label={`Event location, ${pinText(pin)}`} />
              <div className={s.place}>
                <span className="didi-num">{pinText(pin)}</span>
                <button type="button" onClick={() => setPin(null)}>
                  Remove
                </button>
              </div>
            </>
          ) : (
            <Button size="lg" block variant="secondary" icon={<MapPin aria-hidden />} onClick={() => setAsking(true)} loading={locating}>
              Add location
            </Button>
          )}
          {locError && (
            <p className={s.locError} role="alert">
              {locError}
            </p>
          )}
        </div>
      </div>
      <Sheet
        open={asking}
        onClose={() => setAsking(false)}
        variant="dialog"
        icon={<LocateFixed aria-hidden />}
        title="Confirm location"
        description="Please make sure you are at the location where you want to hold the event."
        footer={
          <div className="fj3-stack" style={{ ['--gap' as string]: '8px' }}>
            <Button block onClick={locate}>
              Continue
            </Button>
            <Button block variant="ghost" onClick={() => setAsking(false)}>
              Go back
            </Button>
          </div>
        }
      />
    </Screen>
  );
}
