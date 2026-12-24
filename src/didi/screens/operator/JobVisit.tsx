import { useState } from 'react';
import { Navigate, useParams } from 'react-router-dom';
import { Check, LogIn, LogOut } from 'lucide-react';
import { formatTime } from '@/lib/format';
import { TextArea, TextField } from '@/d3/ui/Field';
import { useToast } from '@/d3/ui/Toast';
import { Screen } from '../../layout/Screen';
import { Button } from '../../ui/Button';
import { Bar, Section } from '../../ui/Kit';
import { PickField } from '../../ui/PickField';
import pf from '../../ui/PickField.module.css';
import { didi, getDidi, useJobs } from '../../store';
import { acres } from '../../data/bookings';
import { farmerById } from '../../data/farmers';
import { acresLeft, jobStatus, openProcesses, openVisit, workErrors, workProgress, type OperatorJob, type WorkForm } from '../../data/operator';
import type { Proof } from '../../data/tasks';
import { useReturn } from '../../nav';
import { to } from '../../paths';
import { PinMap } from '../events/PinMap';
import { PhotoPicker } from '../tasks/ProofPicker';
import { JobHead } from './OpBookingDetail';
import s from './Operator.module.css';

/** Check in at the field, or record the work and check out, on the same page as in the live app. */
export default function JobVisit() {
  const { id = '' } = useParams();
  const j = useJobs().find((x) => x.id === id);
  // Kept while the save is finishing, so the page doesn't switch to check-in just before it closes.
  const [mode] = useState(() => (j && openVisit(j) ? 'out' : 'in'));
  const [leaving, setLeaving] = useState(false);
  const st = j && jobStatus(j);
  if (!j || (!leaving && st !== 'pending' && st !== 'in_progress')) return <Navigate to={to(j ? `/bookings/${j.id}` : '/bookings')} replace />;
  return mode === 'out' ? <CheckOut j={j} onLeave={() => setLeaving(true)} /> : <CheckIn j={j} />;
}

function Where({ j }: { j: OperatorJob }) {
  const f = farmerById(j.farmerId);
  const v = openVisit(j);
  return (
    <>
      <JobHead j={j} />
      <PinMap label={`${j.landName}, ${f?.village}`} />
      <div className={s.times}>
        <span>
          Check-in <strong>{v ? formatTime(v.in) : '--:--'}</strong>
        </span>
        <span>
          Check-out <strong>--:--</strong>
        </span>
      </div>
    </>
  );
}

function CheckIn({ j }: { j: OperatorJob }) {
  const goBack = useReturn();
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const checkIn = async () => {
    setBusy(true);
    await new Promise((r) => setTimeout(r, 500));
    didi.checkInJob(j.id);
    toast({ message: `Checked in at ${formatTime(new Date())}`, tone: 'success', carry: true });
    goBack(`/bookings/${j.id}`);
  };
  return (
    <Screen
      title="Check in"
      backTo={`/bookings/${j.id}`}
      footer={
        <Button size="lg" block icon={<LogIn aria-hidden />} onClick={checkIn} loading={busy}>
          Check in
        </Button>
      }
    >
      <div className={s.detail}>
        <Where j={j} />
        <p className={s.none}>Check in when you’re at the field and ready to start.</p>
      </div>
    </Screen>
  );
}

function CheckOut({ j, onLeave }: { j: OperatorJob; onLeave: () => void }) {
  const goBack = useReturn();
  const toast = useToast();
  const [f, setF] = useState<WorkForm>({ process: openProcesses(j)[0], already: false, hours: '', acres: '', fuel: '', bales: '', tons: '' });
  const [notes, setNotes] = useState('');
  const [vehicle, setVehicle] = useState('');
  const [equipment, setEquipment] = useState('');
  const [photos, setPhotos] = useState<Proof[]>([]);
  const [busy, setBusy] = useState(false);
  const [progress] = useState(() => workProgress(j));
  const [choices] = useState(() => openProcesses(j));
  const errors = workErrors(j, f);
  const ready = !Object.keys(errors).length;
  const put = (x: Partial<WorkForm>) => setF((v) => ({ ...v, ...x }));
  const num = (k: 'hours' | 'acres' | 'fuel' | 'bales' | 'tons', label: string, placeholder: string, hint?: string) => (
    <TextField label={label} required inputMode="decimal" placeholder={placeholder} hint={hint} value={f[k]} onChange={(e) => put({ [k]: e.target.value.replace(/[^\d.]/g, '').slice(0, 6) })} error={busy ? null : errors[k] || null} />
  );

  const save = async () => {
    setBusy(true);
    onLeave();
    await new Promise((r) => setTimeout(r, 600));
    const n = (v: string) => (f.already ? 0 : Number(v));
    didi.checkOutJob(j.id, {
      process: f.process,
      ...(f.already ? { already: true } : {}),
      hours: n(f.hours),
      acres: n(f.acres),
      fuel: n(f.fuel),
      ...(!f.already && f.process === 'Baling' ? { bales: n(f.bales) } : {}),
      ...(!f.already && f.process === 'Trolley' ? { tons: n(f.tons) } : {}),
      notes: notes.trim() || undefined,
      vehicle: vehicle.trim() || undefined,
      equipment: equipment.trim() || undefined,
      photos,
    });
    const now = getDidi().jobs.find((x) => x.id === j.id)!;
    toast({ message: jobStatus(now) === 'completed' ? 'Checked out. This booking is completed.' : 'Progress saved. You’re checked out.', tone: 'success', carry: true });
    goBack(`/bookings/${j.id}`);
  };

  return (
    <Screen
      title="Check out"
      backTo={`/bookings/${j.id}`}
      footer={
        <Button size="lg" block icon={<LogOut aria-hidden />} onClick={save} disabled={!ready} loading={busy}>
          Save progress &amp; check out
        </Button>
      }
    >
      <div className={s.detail}>
        <Where j={j} />
        <Section title="Task progress" id="tp">
          <div className={s.form}>
            <p className={s.size}>
              Booked land size <strong>{acres(j.acres)}</strong>
            </p>
            <div className={s.progress}>
              <strong>Land work progress</strong>
              <small>{progress}% completed</small>
              <Bar value={progress} label={`${progress}% completed`} />
            </div>
            <PickField label="Process type" required value={f.process} onChange={(v) => put({ process: v as WorkForm['process'] })} options={choices.map((p) => ({ value: p, label: p, meta: `${acres(acresLeft(j, p))} left` }))} />
            <button type="button" role="checkbox" aria-checked={f.already} className={`${pf.checkRow} ${s.already} ${f.already ? pf.checkOn : ''}`} onClick={() => put({ already: !f.already })}>
              <span className={pf.box} aria-hidden>
                {f.already && <Check />}
              </span>
              <span className={pf.rowText}>
                <strong>Already completed</strong>
              </span>
            </button>
            {!f.already && (
              <>
                {num('hours', 'Hours spent', 'Enter hours spent')}
                {num('acres', 'Acres worked', 'Enter acres worked', `${acres(acresLeft(j, f.process))} left for ${f.process.toLowerCase()}`)}
                {num('fuel', 'Fuel consumed (litres)', 'Enter fuel consumed')}
                {f.process === 'Baling' && num('bales', 'Bales collected', 'Enter number of bales')}
                {f.process === 'Trolley' && num('tons', 'Stock collected (tons)', 'Enter stock collected')}
              </>
            )}
            <TextArea label="Notes" optional placeholder="Add note" maxLength={500} value={notes} onChange={(e) => setNotes(e.target.value)} />
            <TextField label="Tractor or vehicle number" optional placeholder="Enter tractor or vehicle number" maxLength={50} value={vehicle} onChange={(e) => setVehicle(e.target.value)} />
            <TextField label="Equipment number" optional placeholder="Enter equipment number" maxLength={50} value={equipment} onChange={(e) => setEquipment(e.target.value)} />
            <div>
              <p className={s.label}>
                Upload photos <span>Optional</span>
              </p>
              <PhotoPicker value={photos} onChange={setPhotos} />
            </div>
          </div>
        </Section>
      </div>
    </Screen>
  );
}
