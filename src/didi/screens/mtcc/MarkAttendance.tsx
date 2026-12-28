import { useRef, useState, type ChangeEvent } from 'react';
import { Camera, Info, LogIn, LogOut, MapPinOff, Pencil } from 'lucide-react';
import { formatDate, formatTime } from '@/lib/format';
import { TextField } from '@/d3/ui/Field';
import fs from '@/d3/ui/Field.module.css';
import { useToast } from '@/d3/ui/Toast';
import { Screen } from '../../layout/Screen';
import { Button } from '../../ui/Button';
import { Note, SectionHead } from '../../ui/Blocks';
import { PickField } from '../../ui/PickField';
import { didi, useDidi, useToday } from '../../store';
import { MTCC_WORK, needsKm, validKm, type MtccWork } from '../../data/mtcc';
import { shrinkSelfie, useLocation } from '../attendance/CheckSheet';
import { PinMap } from '../events/PinMap';
import { DayList, useDays } from './parts';
import s from './Mtcc.module.css';

/** A photo taken with the camera. Tap the pencil to take it again. */
function PhotoField({ label, prompt, front, value, onChange }: { label: string; prompt: string; front?: boolean; value: string | null; onChange: (v: string) => void }) {
  const input = useRef<HTMLInputElement>(null);
  const toast = useToast();
  const pick = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) return toast({ message: 'That isn’t a photo. Use the camera.', tone: 'error' });
    try {
      onChange(await shrinkSelfie(file, 480));
    } catch {
      toast({ message: 'The photo couldn’t be read. Take it again.', tone: 'error' });
    }
  };
  return (
    <div>
      <p className={s.label}>
        {label}
        <span className={fs.req} aria-hidden>
          {' '}*
        </span>
      </p>
      <input ref={input} type="file" accept="image/*" capture={front ? 'user' : 'environment'} hidden onChange={pick} />
      {value ? (
        <div className={s.photo}>
          <img src={value} alt={label} />
          <button type="button" onClick={() => input.current?.click()} aria-label={`Retake ${label.toLowerCase()}`}>
            <Pencil aria-hidden />
          </button>
        </div>
      ) : (
        <button type="button" className={s.capture} onClick={() => input.current?.click()}>
          <Camera aria-hidden /> {prompt}
        </button>
      )}
    </div>
  );
}

/** The check-in or check-out form. It starts empty for each. */
function CheckForm({ kind, work: todayWork }: { kind: 'in' | 'out'; work?: MtccWork }) {
  const toast = useToast();
  const { loc, retry } = useLocation(true);
  const [picked, setPicked] = useState<MtccWork | ''>('');
  const [selfie, setSelfie] = useState<string | null>(null);
  const [fuel, setFuel] = useState<string | null>(null);
  const [km, setKm] = useState('');
  const startKm = useToday()?.km;
  const work = todayWork ?? picked;
  const travel = needsKm(work);
  const kmLow = kind === 'out' && startKm !== undefined && validKm(km) && Number(km) < startKm;
  const word = kind === 'in' ? 'check-in' : 'check-out';
  const ready = !!work && loc.state === 'found' && !!selfie && (!travel || (validKm(km) && !kmLow && (kind === 'out' || !!fuel)));

  const submit = () => {
    if (!ready || loc.state !== 'found' || !selfie || !work) return;
    const proof = { selfie, lat: loc.lat, lng: loc.lng, ...(travel ? { km: Number(km), ...(fuel ? { fuelPhoto: fuel } : {}) } : {}) };
    if (kind === 'in') didi.checkInMtcc(work, proof);
    else didi.checkOut(proof);
    toast({ message: `Checked ${kind} at ${formatTime(new Date())}`, tone: 'success' });
  };

  return (
    <>
      {todayWork ? <WorkType work={todayWork} /> : <PickField label="Work type for today" required value={picked} onChange={(v) => setPicked(v as MtccWork)} options={MTCC_WORK.map((x) => ({ value: x, label: x }))} placeholder="Select location" />}
      <div>
        {loc.state === 'found' ? (
          <PinMap label="Your location" />
        ) : (
          <div className={s.noMap} aria-live="polite">
            {loc.state === 'finding' ? (
              <p>Finding your location…</p>
            ) : (
              <>
                <MapPinOff aria-hidden />
                <strong>Location permission required</strong>
                <p>Location is needed to mark your {word}. {loc.reason}</p>
                <Button size="sm" onClick={retry}>
                  Allow location
                </Button>
              </>
            )}
          </div>
        )}
        <p className={s.site}>
          <Info aria-hidden /> You must be at your assigned site to mark attendance.
        </p>
      </div>
      <PhotoField label={kind === 'in' ? 'Check-in selfie' : 'Check-out selfie'} prompt={`Take your ${word} selfie`} front value={selfie} onChange={setSelfie} />
      {travel && kind === 'in' && <PhotoField label="Fuel meter photo" prompt="Take a photo of the fuel meter" value={fuel} onChange={setFuel} />}
      {travel && <TextField label="KM reading" required inputMode="decimal" placeholder="Enter KM reading" value={km} onChange={(e) => setKm(e.target.value.replace(/[^\d.]/g, '').slice(0, 9))} error={km && !validKm(km) ? 'Enter a number, like 122622.1.' : kmLow ? `This is less than your check-in reading, ${startKm}.` : null} />}
      <Times />
      <Button size="lg" block icon={kind === 'in' ? <LogIn aria-hidden /> : <LogOut aria-hidden />} onClick={submit} disabled={!ready}>
        {kind === 'in' ? 'Check in' : 'Check out'}
      </Button>
    </>
  );
}

function WorkType({ work }: { work: string }) {
  return (
    <div>
      <p className={s.label}>Work type for today</p>
      <p className={s.fixed}>{work}</p>
    </div>
  );
}

function Times() {
  const today = useToday();
  return (
    <div>
      <p className={s.label}>Today’s attendance</p>
      <div className={s.times}>
        <span>
          Check in <strong>{today?.in ? formatTime(today.in) : '--:--'}</strong>
        </span>
        <span>
          Check out <strong>{today?.out ? formatTime(today.out) : '--:--'}</strong>
        </span>
      </div>
    </div>
  );
}

/** Mark attendance (MTCC): the form is on the page itself, with the latest days below. */
export default function MarkAttendance() {
  const today = useToday();
  const all = useDays();
  const days = useDidi((st) => st.demo.empty) ? [] : all;
  const work = today?.workType as MtccWork | undefined;
  return (
    <Screen title="Attendance" variant="masthead" tabRoot kicker={formatDate(new Date(), 'weekday')} deck="Mark your daily attendance.">
      <div className={s.form}>
        {today?.out ? (
          <>
            <WorkType work={work ?? ''} />
            <Times />
            <Note tone="success" title="You’re done for today">
              Your attendance is waiting for approval.
            </Note>
          </>
        ) : (
          <CheckForm key={today?.in ? 'out' : 'in'} kind={today?.in ? 'out' : 'in'} work={work} />
        )}
      </div>
      {days.length > 0 && (
        <section className={s.logs} aria-labelledby="al-h">
          <SectionHead id="al-h" title="Attendance logs" to="/attendance/history" action="See all" inset={false} />
          <DayList days={days.slice(0, 2)} />
        </section>
      )}
    </Screen>
  );
}
