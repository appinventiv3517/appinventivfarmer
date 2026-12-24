import { useState } from 'react';
import { Navigate } from 'react-router-dom';
import { Info, Send } from 'lucide-react';
import { formatDate } from '@/lib/format';
import { TextArea, TextField } from '@/d3/ui/Field';
import { Sheet } from '@/d3/ui/Sheet';
import { useToast } from '@/d3/ui/Toast';
import { validateAcres } from '@/lib/validation';
import { Screen, PageTitle } from '../../layout/Screen';
import { Button } from '../../ui/Button';
import { Note } from '../../ui/Blocks';
import { Facts } from '../../ui/Kit';
import { PickField } from '../../ui/PickField';
import { DateField } from '../../ui/DateField';
import { SuccessMark } from '../../ui/SuccessMark';
import { didi, useAccount, useFarmers } from '../../store';
import { MANAGED_DIDIS, didiOf } from '../../data/fm';
import { cropNames } from '../../data/lands';
import { currentAcres } from '../../data/farmers';
import { BOOKING_SLOTS, acres as acresText, slotRange } from '../../data/bookings';
import { isoDay } from '../../data/dates';
import { useNav } from '../../nav';
import { to } from '../../paths';
import s from './Bookings.module.css';

const inDays = (n: number) => {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return isoDay(d);
};
const range = (slot: string) => slotRange({ slot, slotEnd: `${String(+slot.slice(0, 2) + 3).padStart(2, '0')}:00` });

type Form = { kd: string; farmer: string; land: string; crop: string; acres: string; date: string; slot: string; notes: string };
const EMPTY: Form = { kd: '', farmer: '', land: '', crop: '', acres: '', date: '', slot: '', notes: '' };

/**
 * New booking (Farm Manager): choose the Kisani Didi, then one of her farmers,
 * then the land, crop, area, date and time. Sent to Kisani Urjaa for approval
 * like every other booking.
 */
export default function NewBooking() {
  const nav = useNav();
  const toast = useToast();
  const fm = useAccount() === 'farm-manager';
  const farmers = useFarmers();
  const [x, setX] = useState<Form>(EMPTY);
  const [err, setErr] = useState<Partial<Record<keyof Form, string | null>>>({});
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState<string | null>(null);
  if (!fm) return <Navigate to={to('/bookings')} replace />;

  const set = (patch: Partial<Form>) => {
    setX((f) => ({ ...f, ...patch }));
    setErr((e) => ({ ...e, ...Object.fromEntries(Object.keys(patch).map((k) => [k, null])) }));
  };
  const kd = MANAGED_DIDIS.find((d) => d.id === x.kd);
  const hers = farmers.filter((f) => didiOf(f).id === x.kd);
  const farmer = hers.find((f) => f.id === x.farmer);
  const land = farmer?.lands.find((l) => l.id === x.land);
  const crops = land ? cropNames(land) : [];

  // Each choice clears the ones that depended on the old one; a single option is filled in.
  const pickLand = (id: string, f = farmer) => {
    const l = f?.lands.find((k) => k.id === id);
    set({ land: id, crop: l && cropNames(l).length === 1 ? cropNames(l)[0] : '', acres: l ? String(currentAcres(l)) : '' });
  };
  const pickFarmer = (id: string) => {
    const f = hers.find((k) => k.id === id);
    set({ farmer: id });
    pickLand(f?.lands.length === 1 ? f.lands[0].id : '', f);
  };

  const review = () => {
    const e: typeof err = {
      kd: x.kd ? null : 'Select a Kisani Didi.',
      farmer: x.farmer ? null : 'Select a farmer.',
      land: x.land ? null : 'Select the land.',
      crop: x.crop ? null : 'Select the crop.',
      acres: land ? validateAcres(x.acres, currentAcres(land)) : null,
      date: x.date ? null : 'Pick a date.',
      slot: x.slot ? null : 'Select a time.',
    };
    setErr(e);
    if (Object.values(e).some(Boolean)) return toast({ message: 'Check the highlighted fields.', tone: 'error' });
    setConfirm(true);
  };
  const send = async () => {
    setBusy(true);
    await new Promise((r) => setTimeout(r, 700));
    const id = didi.createBooking({ farmerId: x.farmer, landName: land!.name, crop: x.crop, acres: Number(x.acres), date: x.date, slot: x.slot, sowingDate: land!.crop?.name === x.crop ? land!.crop.sown : '', notes: x.notes });
    setBusy(false);
    setSent(id);
  };

  return (
    <Screen
      title="New booking"
      backTo="/bookings"
      footer={
        <Button size="lg" block icon={<Send aria-hidden />} onClick={review}>
          Create booking
        </Button>
      }
    >
      <PageTitle title="New booking" />
      <div className={s.form}>
        <PickField label="Select KD" required searchable value={x.kd} onChange={(v) => set({ ...EMPTY, notes: x.notes, date: x.date, slot: x.slot, kd: v })} options={MANAGED_DIDIS.map((d) => ({ value: d.id, label: d.name, meta: `${d.id} · ${d.village}` }))} placeholder="Select Kisani Didi" error={err.kd} emptyText="No Kisani Didi found" />
        <PickField label="Select Farmer" required searchable disabled={!kd} value={x.farmer} onChange={pickFarmer} options={hers.map((f) => ({ value: f.id, label: f.name, meta: `${f.id} · ${f.village}` }))} placeholder={kd ? 'Select farmer' : 'Select a KD first'} error={err.farmer} emptyText={kd ? `${kd.name.split(' ')[0]} has no farmers yet` : 'No farmer found'} />
        {farmer && !farmer.lands.length ? (
          <Note tone="warning" icon={<Info aria-hidden />}>
            {farmer.name.split(' ')[0]} has no registered land. Add the land first, then book.
          </Note>
        ) : (
          <>
            <PickField label="Land" required disabled={!farmer} value={x.land} onChange={(v) => pickLand(v)} options={(farmer?.lands ?? []).map((l) => ({ value: l.id, label: l.name, meta: `${acresText(currentAcres(l))} · ${cropNames(l).slice(0, 2).join(', ') || 'No crop recorded'}` }))} placeholder={farmer ? 'Select land' : 'Select a farmer first'} error={err.land} />
            <PickField label="Crop" required disabled={!land} value={x.crop} onChange={(v) => set({ crop: v })} options={[...crops, 'Other'].map((c) => ({ value: c, label: c }))} placeholder={land ? 'Select crop' : 'Select land first'} error={err.crop} />
            <TextField label="Area to clear" required inputMode="decimal" suffix="acres" disabled={!land} value={x.acres} onChange={(e) => set({ acres: e.target.value.replace(/[^\d.]/g, '') })} error={err.acres} hint={land ? `${land.name} is ${acresText(currentAcres(land))}.` : undefined} />
          </>
        )}
        <DateField label="Slot date" required value={x.date} min={inDays(1)} max={inDays(60)} onChange={(v) => set({ date: v })} error={err.date} />
        <PickField label="Slot time" required value={x.slot} onChange={(v) => set({ slot: v })} options={BOOKING_SLOTS.map((t) => ({ value: t, label: range(t) }))} placeholder="Select time" error={err.slot} />
        <TextArea label="Notes" optional placeholder="Anything the operator should know" maxLength={300} value={x.notes} onChange={(e) => set({ notes: e.target.value })} />
      </div>

      <Sheet
        open={confirm}
        onClose={() => (sent ? nav(`/bookings/${sent}`, { replace: true }) : !busy && setConfirm(false))}
        kicker={sent ? undefined : 'New booking'}
        title={sent ? 'Booking created' : 'Check the details'}
        footer={
          <div className="fj3-stack" style={{ ['--gap' as string]: '8px' }}>
            {sent ? (
              <>
                <Button block onClick={() => nav(`/bookings/${sent}`, { replace: true })}>
                  View booking
                </Button>
                <Button block variant="ghost" onClick={() => nav('/bookings', { replace: true })}>
                  Back to bookings
                </Button>
              </>
            ) : (
              <>
                <Button block onClick={send} loading={busy}>
                  Confirm booking
                </Button>
                <Button block variant="ghost" onClick={() => setConfirm(false)} disabled={busy}>
                  Keep editing
                </Button>
              </>
            )}
          </div>
        }
      >
        {sent ? (
          <div className={s.sent}>
            <SuccessMark size={80} label="Booking created" />
            <p>Booking #{sent} is awaiting approval from Kisani Urjaa.</p>
          </div>
        ) : (
          farmer &&
          land &&
          x.date &&
          x.slot && (
            <Facts
              items={[
                { label: 'Kisani Didi', value: kd?.name },
                { label: 'Farmer', value: farmer.name },
                { label: 'Land', value: land.name },
                { label: 'Crop', value: x.crop },
                { label: 'Area', value: acresText(Number(x.acres)) },
                { label: 'Date', value: formatDate(x.date, 'medium') },
                { label: 'Time', value: range(x.slot) },
              ]}
            />
          )
        )}
      </Sheet>
    </Screen>
  );
}
